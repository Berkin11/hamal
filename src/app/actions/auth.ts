"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword, burnPasswordCheck, randomToken, sha256 } from "@/lib/crypto";
import { createSession, destroySession, getCurrentUser, requireUser, safeNext } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { sendVerificationEmail, sendAlreadyRegisteredEmail, sendPasswordResetEmail } from "@/lib/mail";
import { deleteImage } from "@/lib/storage";
import {
  registerSchema, emailSchema, passwordSchema, profileSchema, fieldErrors, firstError, formObject,
} from "@/lib/validation";
import type { FormState } from "./types";
import type { TokenType } from "@prisma/client";

async function issueToken(userId: string, type: TokenType, ttlMs: number) {
  const token = randomToken(32);
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, type, usedAt: null } }),
    db.authToken.create({ data: { id: sha256(token), userId, type, expiresAt: new Date(Date.now() + ttlMs) } }),
  ]);
  return token;
}

/** Tek kullanımlık jetonu atomik olarak tüketir; geçerliyse userId döner. */
async function consumeToken(token: string, type: TokenType): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const id = sha256(token);
  const res = await db.authToken.updateMany({
    where: { id, type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (res.count !== 1) return null;
  const t = await db.authToken.findUnique({ where: { id }, select: { userId: true } });
  return t?.userId ?? null;
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const values = formObject(fd);
  delete values.password;
  const ip = await clientIp();
  if (!(await rateLimit(`register:${ip}`, 5, 3600))) {
    return { error: "Çok fazla kayıt denemesi. Lütfen bir saat sonra tekrar deneyin.", values };
  }
  const parsed = registerSchema.safeParse(formObject(fd));
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const d = parsed.data;

  const existing = await db.user.findUnique({ where: { email: d.email }, select: { id: true, emailVerifiedAt: true, name: true } });
  if (existing) {
    // E-posta adresinin kayıtlı olup olmadığını sızdırmamak için aynı sonucu göster
    if (existing.emailVerifiedAt) {
      await sendAlreadyRegisteredEmail(d.email).catch((e) => console.error("[mail]", e));
    } else {
      const token = await issueToken(existing.id, "VERIFY_EMAIL", 24 * 3600_000);
      await sendVerificationEmail(d.email, existing.name, token).catch((e) => console.error("[mail]", e));
    }
    redirect("/kayit/tamam");
  }

  const user = await db.user.create({
    data: {
      email: d.email,
      passwordHash: await hashPassword(d.password),
      name: d.name,
      phone: d.phone,
      city: d.city,
    },
  });
  const token = await issueToken(user.id, "VERIFY_EMAIL", 24 * 3600_000);
  await sendVerificationEmail(user.email, user.name, token).catch((e) => console.error("[mail]", e));
  redirect("/kayit/tamam");
}

export async function verifyEmailAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await rateLimit(`verify:${ip}`, 20, 3600))) return { error: "Çok fazla deneme. Daha sonra tekrar deneyin." };
  const userId = await consumeToken(String(fd.get("token") ?? ""), "VERIFY_EMAIL");
  if (!userId) return { error: "Doğrulama linki geçersiz ya da süresi dolmuş. Giriş sayfasından yeni link isteyebilirsiniz." };
  const user = await db.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  if (user.bannedAt) return { error: "Hesabınız askıya alınmış." };
  await createSession(user.id);
  redirect("/hesabim/ilanlarim?hosgeldin=1");
}

export async function resendVerificationAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const parsed = emailSchema.safeParse(fd.get("email"));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const email = parsed.data;
  if (!(await rateLimit(`resend:${ip}`, 5, 3600)) || !(await rateLimit(`resend:${email}`, 3, 3600))) {
    return { error: "Çok fazla istek. Lütfen daha sonra tekrar deneyin." };
  }
  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.emailVerifiedAt && !user.bannedAt) {
    const token = await issueToken(user.id, "VERIFY_EMAIL", 24 * 3600_000);
    await sendVerificationEmail(user.email, user.name, token).catch((e) => console.error("[mail]", e));
  }
  return { ok: "Adres kayıtlı ve doğrulanmamışsa yeni doğrulama linki gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin." };
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const emailRaw = String(fd.get("email") ?? "");
  const values = { email: emailRaw };
  const parsedEmail = emailSchema.safeParse(emailRaw);
  const password = String(fd.get("password") ?? "");
  if (!parsedEmail.success || !password || password.length > 128) {
    return { error: "E-posta veya şifre hatalı.", values };
  }
  const email = parsedEmail.data;
  if (!(await rateLimit(`login:ip:${ip}`, 20, 900)) || !(await rateLimit(`login:email:${email}`, 8, 900))) {
    return { error: "Çok fazla başarısız deneme. 15 dakika sonra tekrar deneyin.", values };
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    await burnPasswordCheck(password);
    return { error: "E-posta veya şifre hatalı.", values };
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    return { error: "E-posta veya şifre hatalı.", values };
  }
  if (user.bannedAt) return { error: "Hesabınız kurallara aykırılık nedeniyle askıya alınmıştır.", values };
  if (!user.emailVerifiedAt) {
    return { error: "E-posta adresiniz henüz doğrulanmadı. Gelen kutunuzdaki linke tıklayın.", values, unverified: true };
  }
  await createSession(user.id);
  redirect(safeNext(fd.get("next"), "/"));
}

export async function logoutAction(fd?: FormData) {
  // Bu cihazın bildirim aboneliği varsa sil (ortak cihazda başkasının bildirimi görünmesin)
  const endpoint = fd?.get("pushEndpoint");
  if (typeof endpoint === "string" && endpoint) {
    const me = await getCurrentUser();
    if (me) await db.pushSubscription.deleteMany({ where: { endpoint: endpoint.slice(0, 1000), userId: me.id } });
  }
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const parsed = emailSchema.safeParse(fd.get("email"));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const email = parsed.data;
  if (!(await rateLimit(`forgot:${ip}`, 5, 3600)) || !(await rateLimit(`forgot:${email}`, 3, 3600))) {
    return { error: "Çok fazla istek. Lütfen daha sonra tekrar deneyin." };
  }
  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.bannedAt) {
    const token = await issueToken(user.id, "RESET_PASSWORD", 3600_000);
    await sendPasswordResetEmail(user.email, user.name, token).catch((e) => console.error("[mail]", e));
  }
  return { ok: "Bu adres kayıtlıysa şifre sıfırlama linki gönderildi. Link 1 saat geçerlidir." };
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await rateLimit(`reset:${ip}`, 10, 3600))) return { error: "Çok fazla deneme. Daha sonra tekrar deneyin." };
  const pw = passwordSchema.safeParse(fd.get("password"));
  if (!pw.success) return { fields: { password: firstError(pw.error) } };
  if (fd.get("password") !== fd.get("password2")) return { fields: { password2: "Şifreler eşleşmiyor." } };
  const userId = await consumeToken(String(fd.get("token") ?? ""), "RESET_PASSWORD");
  if (!userId) return { error: "Link geçersiz ya da süresi dolmuş. Yeniden şifre sıfırlama isteyin." };
  await db.$transaction([
    db.user.update({
      // Şifre sıfırlama linki e-postaya ulaştığını kanıtladığı için e-postayı da doğrulanmış say
      where: { id: userId },
      data: { passwordHash: await hashPassword(pw.data), emailVerifiedAt: new Date() },
    }),
    db.session.deleteMany({ where: { userId } }),
  ]);
  redirect("/giris?sifirlandi=1");
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!(await rateLimit(`chpw:${me.id}`, 5, 900))) return { error: "Çok fazla deneme. Daha sonra tekrar deneyin." };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(String(fd.get("current") ?? ""), user.passwordHash))) {
    return { fields: { current: "Mevcut şifre hatalı." } };
  }
  const pw = passwordSchema.safeParse(fd.get("password"));
  if (!pw.success) return { fields: { password: firstError(pw.error) } };
  if (fd.get("password") !== fd.get("password2")) return { fields: { password2: "Şifreler eşleşmiyor." } };
  await db.$transaction([
    db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(pw.data) } }),
    db.session.deleteMany({ where: { userId: me.id } }),
  ]);
  await createSession(me.id);
  return { ok: "Şifreniz değiştirildi. Diğer cihazlardaki oturumlar kapatıldı." };
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const values = formObject(fd);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  await db.user.update({ where: { id: me.id }, data: parsed.data });
  revalidatePath("/", "layout");
  return { ok: "Profiliniz güncellendi." };
}

export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (fd.get("confirm") !== "on") return { error: "Silme işlemini onaylamak için kutucuğu işaretleyin." };
  if (!(await rateLimit(`delacc:${me.id}`, 5, 900))) return { error: "Çok fazla deneme." };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(String(fd.get("password") ?? ""), user.passwordHash))) {
    return { error: "Şifre hatalı." };
  }
  const images = await db.listingImage.findMany({ where: { listing: { ownerId: me.id } }, select: { key: true } });
  await db.user.delete({ where: { id: me.id } });
  await Promise.all(images.map((i) => deleteImage(i.key)));
  await destroySession();
  redirect("/?hesap-silindi=1");
}
