"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveUploadedImage, deleteImage, ImageError } from "@/lib/storage";
import { companySchema, fieldErrors, formObject } from "@/lib/validation";
import { parseQueryString, queryToString, nearPoint } from "@/lib/queries";
import { CATEGORY_GROUPS, MAX_PORTFOLIO, MAX_SAVED_SEARCHES, categoryName } from "@/lib/constants";
import type { FormState } from "./types";

const firstFile = (fd: FormData, name: string) => {
  const f = fd.get(name);
  return typeof f === "object" && f !== null && "size" in f && f.size > 0 ? (f as File) : null;
};

// ---------- Firma bilgileri ----------

export async function updateCompanyAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const values = formObject(fd);
  if (!(await rateLimit(`company:${me.id}`, 20, 3600))) return { error: "Çok fazla deneme. Daha sonra tekrar deneyin.", values };
  const parsed = companySchema.safeParse(values);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const d = parsed.data;

  let logoKey: string | undefined;
  const logo = firstFile(fd, "logo");
  if (logo && d.isCompany) {
    try {
      logoKey = await saveUploadedImage(logo);
    } catch (e) {
      return { fields: { logo: e instanceof ImageError ? e.message : "Logo yüklenemedi." }, values };
    }
  }
  const current = await db.user.findUniqueOrThrow({ where: { id: me.id }, select: { companyName: true, taxNumber: true, companyLogoKey: true, companyVerifiedAt: true } });
  // Firma adı ya da vergi no değişirse doğrulama rozeti kalkar, yönetici yeniden onaylar
  const identityChanged = current.companyName !== d.companyName || (current.taxNumber ?? "") !== d.taxNumber || !d.isCompany;
  await db.user.update({
    where: { id: me.id },
    data: {
      isCompany: d.isCompany,
      companyName: d.isCompany ? d.companyName : current.companyName,
      taxNumber: d.isCompany ? d.taxNumber || null : current.taxNumber,
      teamSize: d.isCompany ? d.teamSize : null,
      ...(logoKey ? { companyLogoKey: logoKey } : {}),
      ...(identityChanged ? { companyVerifiedAt: null } : {}),
    },
  });
  if (logoKey && current.companyLogoKey) await deleteImage(current.companyLogoKey);
  revalidatePath("/", "layout");
  return {
    ok: d.isCompany
      ? identityChanged && current.companyVerifiedAt
        ? "Firma bilgileriniz kaydedildi. Bilgiler değiştiği için doğrulama rozeti yeniden incelemeye alındı."
        : "Firma bilgileriniz kaydedildi. Vergi numaranız yönetici tarafından incelendikten sonra \"Doğrulanmış firma\" rozeti eklenecek."
      : "Bireysel hesap olarak kaydedildi.",
  };
}

// ---------- Portfolyo ----------

export async function addPortfolioAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!(await rateLimit(`portfolio:${me.id}`, 40, 86400))) return { error: "Günlük yükleme sınırına ulaştınız." };
  const files = fd.getAll("images").filter((f): f is File => typeof f === "object" && f !== null && "size" in f && f.size > 0);
  if (!files.length) return { error: "Fotoğraf seçin." };
  const kind = z.enum(["normal", "once", "sonra"]).catch("normal").parse(fd.get("kind"));
  const caption = String(fd.get("caption") ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 120) || null;
  const count = await db.portfolioImage.count({ where: { userId: me.id } });
  if (count + files.length > MAX_PORTFOLIO) return { error: `Portfolyoda en fazla ${MAX_PORTFOLIO} fotoğraf olabilir (şu an ${count}).` };
  const keys: string[] = [];
  try {
    for (const f of files) keys.push(await saveUploadedImage(f));
  } catch (e) {
    await Promise.all(keys.map(deleteImage));
    return { error: e instanceof ImageError ? e.message : "Fotoğraflar yüklenemedi." };
  }
  await db.portfolioImage.createMany({ data: keys.map((key, i) => ({ userId: me.id, key, kind, caption, position: count + i })) });
  revalidatePath("/hesabim/portfolyo");
  revalidatePath(`/kullanici/${me.id}`);
  return { ok: `${keys.length} fotoğraf eklendi.` };
}

export async function deletePortfolioAction(fd: FormData) {
  const me = await requireUser();
  const id = z.string().max(40).parse(fd.get("id"));
  const img = await db.portfolioImage.findFirst({ where: { id, userId: me.id } });
  if (!img) return;
  await db.portfolioImage.delete({ where: { id } });
  await deleteImage(img.key);
  revalidatePath("/hesabim/portfolyo");
  revalidatePath(`/kullanici/${me.id}`);
}

// ---------- Kayıtlı aramalar ----------

function searchName(qs: string): string {
  const q = parseQueryString(qs);
  const parts: string[] = [];
  if (q.kategori) parts.push(categoryName(q.kategori));
  else if (q.grup) parts.push(CATEGORY_GROUPS.find((g) => g.id === q.grup)?.name ?? "");
  if (q.q) parts.push(`"${q.q}"`);
  const near = nearPoint(q);
  if (near) parts.push(`yakınımda ${near.km} km`);
  else if (q.il) parts.push(q.ilce ? `${q.il} / ${q.ilce}` : q.il);
  if (q.tip === "is") parts.push("iş ilanları");
  if (q.tip === "hamal") parts.push("usta & hamal ilanları");
  return (parts.filter(Boolean).join(", ") || "Tüm ilanlar").slice(0, 100);
}

export async function saveSearchAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (!(await rateLimit(`savedsearch:${me.id}`, 30, 86400))) return { error: "Çok fazla deneme." };
  const qs = queryToString(parseQueryString(String(fd.get("qs") ?? "").slice(0, 500)));
  const existing = await db.savedSearch.findMany({ where: { userId: me.id }, select: { query: true } });
  if (existing.some((e) => e.query === qs)) return { ok: "Bu arama zaten kayıtlı." };
  if (existing.length >= MAX_SAVED_SEARCHES) return { error: `En fazla ${MAX_SAVED_SEARCHES} arama kaydedebilirsiniz. Hesabım > Kayıtlı aramalar'dan silebilirsiniz.` };
  await db.savedSearch.create({ data: { userId: me.id, query: qs, name: searchName(qs) } });
  revalidatePath("/hesabim/aramalar");
  return { ok: "Arama kaydedildi. Uygun yeni ilanlar size bildirilecek." };
}

export async function updateSavedSearchAction(fd: FormData) {
  const me = await requireUser();
  const id = z.string().max(40).parse(fd.get("id"));
  const field = z.enum(["emailEnabled", "pushEnabled"]).parse(fd.get("field"));
  const value = fd.get("value") === "1";
  await db.savedSearch.updateMany({ where: { id, userId: me.id }, data: { [field]: value } });
  revalidatePath("/hesabim/aramalar");
}

export async function deleteSavedSearchAction(fd: FormData) {
  const me = await requireUser();
  const id = z.string().max(40).parse(fd.get("id"));
  await db.savedSearch.deleteMany({ where: { id, userId: me.id } });
  revalidatePath("/hesabim/aramalar");
}

// ---------- Telefon bildirimleri (Web Push) ----------

const subSchema = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith("https://"), "Geçersiz uç nokta"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

export async function savePushSubscriptionAction(sub: unknown): Promise<{ ok: boolean }> {
  const me = await requireUser();
  if (!(await rateLimit(`pushsub:${me.id}`, 20, 3600))) return { ok: false };
  const p = subSchema.safeParse(sub);
  if (!p.success) return { ok: false };
  const { endpoint, keys } = p.data;
  await db.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: me.id, endpoint, p256dh: keys.p256dh, auth: keys.auth },
    update: { userId: me.id, p256dh: keys.p256dh, auth: keys.auth },
  });
  return { ok: true };
}

export async function removePushSubscriptionAction(endpoint: unknown): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const e = z.string().max(1000).safeParse(endpoint);
  if (!e.success) return { ok: false };
  await db.pushSubscription.deleteMany({ where: { endpoint: e.data, userId: me.id } });
  return { ok: true };
}
