"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, type CurrentUser } from "@/lib/auth";
import { deleteImage } from "@/lib/storage";
import { profileSchema, fieldErrors, formObject } from "@/lib/validation";
import type { FormState } from "./types";

const listingId = z.coerce.number().int().positive().max(2_000_000_000);
const userIdSchema = z.string().min(1).max(40);
const DAYS = 30;

/** Her yönetici işlemini kaydeder (yönetici silinse bile adı kalır) */
async function log(me: CurrentUser, action: string, targetType: string, targetId: string | number, detail?: string) {
  await db.adminLog
    .create({ data: { adminId: me.id, adminName: me.name, action, targetType, targetId: String(targetId), detail: detail?.slice(0, 500) } })
    .catch((e) => console.error("[adminlog]", e));
}

// ---------- İlanlar ----------

export async function adminSetListingStatus(fd: FormData) {
  const me = await requireAdmin();
  const id = listingId.parse(fd.get("id"));
  const status = z.enum(["ACTIVE", "REMOVED"]).parse(fd.get("status"));
  const l = await db.listing.update({ where: { id }, data: { status }, select: { title: true } });
  if (status === "REMOVED") {
    await db.report.updateMany({ where: { listingId: id, status: "OPEN" }, data: { status: "RESOLVED" } });
  }
  await log(me, status === "REMOVED" ? "listing.remove" : "listing.restore", "listing", id, l.title);
  revalidatePath("/admin", "layout");
  revalidatePath(`/ilan/${id}`);
}

export async function adminExtendListing(fd: FormData) {
  const me = await requireAdmin();
  const id = listingId.parse(fd.get("id"));
  const l = await db.listing.update({
    where: { id },
    data: { expiresAt: new Date(Date.now() + DAYS * 86400_000) },
    select: { title: true },
  });
  await log(me, "listing.extend", "listing", id, `${l.title} — ${DAYS} gün uzatıldı`);
  revalidatePath("/admin", "layout");
  revalidatePath(`/ilan/${id}`);
}

export async function adminDeleteListing(fd: FormData) {
  const me = await requireAdmin();
  const id = listingId.parse(fd.get("id"));
  const l = await db.listing.findUnique({ where: { id }, include: { images: true } });
  if (!l) return;
  await db.listing.delete({ where: { id } });
  await Promise.all(l.images.map((i) => deleteImage(i.key)));
  await log(me, "listing.delete", "listing", id, l.title);
  revalidatePath("/admin", "layout");
  if (fd.get("back") === "listing") redirect("/admin/ilanlar?silindi=1");
}

// ---------- Şikayetler ----------

export async function adminSetReportStatus(fd: FormData) {
  const me = await requireAdmin();
  const reportId = z.string().max(40).parse(fd.get("id"));
  const status = z.enum(["RESOLVED", "DISMISSED", "OPEN"]).parse(fd.get("status"));
  const r = await db.report.update({ where: { id: reportId }, data: { status }, select: { listingId: true } });
  await log(me, `report.${status.toLowerCase()}`, "report", reportId, `İlan #${r.listingId}`);
  revalidatePath("/admin", "layout");
}

// ---------- Kullanıcılar ----------

async function targetUser(id: string) {
  return db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, isAdmin: true, bannedAt: true } });
}

export async function adminSetUserBan(fd: FormData) {
  const me = await requireAdmin();
  const id = userIdSchema.parse(fd.get("id"));
  const ban = fd.get("ban") === "1";
  if (id === me.id) return;
  const t = await targetUser(id);
  if (!t || t.isAdmin) return; // yöneticiler engellenemez; önce yönetici yetkisi alınmalı
  await db.$transaction([
    db.user.update({ where: { id }, data: { bannedAt: ban ? new Date() : null } }),
    ...(ban ? [db.session.deleteMany({ where: { userId: id } }), db.pushSubscription.deleteMany({ where: { userId: id } })] : []),
  ]);
  await log(me, ban ? "user.ban" : "user.unban", "user", id, t.email);
  revalidatePath("/admin", "layout");
  revalidatePath(`/kullanici/${id}`);
}

export async function adminVerifyCompany(fd: FormData) {
  const me = await requireAdmin();
  const id = userIdSchema.parse(fd.get("id"));
  const verify = fd.get("verify") === "1";
  const r = await db.user.updateMany({ where: { id, isCompany: true }, data: { companyVerifiedAt: verify ? new Date() : null } });
  if (r.count) await log(me, verify ? "company.verify" : "company.unverify", "user", id);
  revalidatePath("/admin", "layout");
  revalidatePath(`/kullanici/${id}`);
}

export async function adminUpdateUser(userId: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const id = userIdSchema.parse(userId);
  const values = formObject(fd);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const before = await db.user.findUnique({ where: { id }, select: { name: true, phone: true, city: true, bio: true } });
  if (!before) return { error: "Kullanıcı bulunamadı." };
  await db.user.update({ where: { id }, data: parsed.data });
  const changed = (Object.keys(parsed.data) as (keyof typeof parsed.data)[]).filter((k) => (before[k] ?? null) !== (parsed.data[k] ?? null));
  await log(me, "user.update", "user", id, changed.length ? `Değişen: ${changed.join(", ")}` : "Değişiklik yok");
  revalidatePath(`/admin/kullanicilar/${id}`);
  revalidatePath(`/kullanici/${id}`);
  return { ok: "Kullanıcı bilgileri kaydedildi." };
}

export async function adminVerifyEmail(fd: FormData) {
  const me = await requireAdmin();
  const id = userIdSchema.parse(fd.get("id"));
  const r = await db.user.updateMany({ where: { id, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
  if (r.count) await log(me, "user.verify_email", "user", id);
  revalidatePath(`/admin/kullanicilar/${id}`);
  revalidatePath("/admin/kullanicilar");
}

export async function adminSetAdmin(fd: FormData) {
  const me = await requireAdmin();
  const id = userIdSchema.parse(fd.get("id"));
  const make = fd.get("admin") === "1";
  if (id === me.id) return; // kendi yetkini kaldıramazsın (panelden kilitlenmeyi önler)
  const t = await targetUser(id);
  if (!t || t.bannedAt) return;
  await db.user.update({ where: { id }, data: { isAdmin: make } });
  await log(me, make ? "user.make_admin" : "user.remove_admin", "user", id, t.email);
  revalidatePath(`/admin/kullanicilar/${id}`);
  revalidatePath("/admin/kullanicilar");
}

export async function adminDeleteUser(fd: FormData) {
  const me = await requireAdmin();
  const id = userIdSchema.parse(fd.get("id"));
  if (id === me.id) return;
  const t = await targetUser(id);
  if (!t || t.isAdmin) return; // önce yönetici yetkisi alınmalı
  const [images, portfolio, logo] = await Promise.all([
    db.listingImage.findMany({ where: { listing: { ownerId: id } }, select: { key: true } }),
    db.portfolioImage.findMany({ where: { userId: id }, select: { key: true } }),
    db.user.findUnique({ where: { id }, select: { companyLogoKey: true } }),
  ]);
  await db.user.delete({ where: { id } });
  const keys = [...images.map((i) => i.key), ...portfolio.map((p) => p.key), ...(logo?.companyLogoKey ? [logo.companyLogoKey] : [])];
  await Promise.all(keys.map(deleteImage));
  await log(me, "user.delete", "user", id, `${t.name} <${t.email}>`);
  revalidatePath("/admin", "layout");
  redirect("/admin/kullanicilar?silindi=1");
}
