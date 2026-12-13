"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveUploadedImage, deleteImage, ImageError } from "@/lib/storage";
import { listingSchema, fieldErrors, formObject } from "@/lib/validation";
import { MAX_IMAGES, REPORT_REASONS } from "@/lib/constants";
import { coordsFor } from "@/lib/locations";
import { notifySavedSearches } from "@/lib/notify";
import type { FormState } from "./types";
import { publicWhere } from "@/lib/queries";

const idSchema = z.coerce.number().int().positive().max(2_000_000_000);

function uploadedFiles(fd: FormData): File[] {
  return fd.getAll("images").filter((f): f is File => typeof f === "object" && f !== null && "size" in f && f.size > 0);
}

async function storeImages(files: File[]): Promise<{ keys: string[]; error?: string }> {
  const keys: string[] = [];
  try {
    for (const f of files) keys.push(await saveUploadedImage(f));
    return { keys };
  } catch (e) {
    await Promise.all(keys.map(deleteImage));
    if (e instanceof ImageError) return { keys: [], error: e.message };
    console.error("[upload]", e);
    return { keys: [], error: "Fotoğraflar yüklenemedi. Lütfen tekrar deneyin." };
  }
}

const LISTING_DAYS = 30;
const expiry = () => new Date(Date.now() + LISTING_DAYS * 86400_000);

function listingData(d: z.infer<typeof listingSchema>, type: "JOB" | "SERVICE") {
  const isJob = type === "JOB";
  const pos = coordsFor(d.city, d.district);
  return {
    lat: pos?.lat ?? null,
    lng: pos?.lng ?? null,
    acceptsOffers: isJob ? d.acceptsOffers : false,
    title: d.title,
    description: d.description,
    category: d.category,
    city: d.city,
    district: d.district,
    priceType: d.priceType,
    price: d.priceType === "NEGOTIABLE" ? null : d.price,
    showPhone: d.showPhone,
    workDate: isJob ? d.workDate : null,
    workersNeeded: isJob ? d.workersNeeded : null,
    floor: isJob ? d.floor : null,
    hasElevator: isJob ? d.hasElevator : null,
    experience: isJob ? null : d.experience,
    hasVehicle: isJob ? null : d.hasVehicle,
    availability: isJob ? null : d.availability,
  };
}

export async function createListingAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser("/ilan/ver");
  const values = formObject(fd);
  if (!(await rateLimit(`listing:create:${me.id}`, 10, 86400))) {
    return { error: "Günlük ilan verme sınırına ulaştınız (10). Yarın tekrar deneyin.", values };
  }
  const parsed = listingSchema.safeParse(values);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };

  const files = uploadedFiles(fd);
  if (files.length > MAX_IMAGES) return { fields: { images: `En fazla ${MAX_IMAGES} fotoğraf yükleyebilirsiniz.` }, values };
  const { keys, error } = await storeImages(files);
  if (error) return { fields: { images: error }, values };

  const type = parsed.data.type;
  const listing = await db.listing.create({
    data: {
      ...listingData(parsed.data, type),
      type,
      expiresAt: expiry(),
      ownerId: me.id,
      images: { create: keys.map((key, position) => ({ key, position })) },
    },
  });
  revalidatePath("/");
  // Kayıtlı aramalara anında telefon bildirimi (hata olursa ilan yine yayında kalır)
  await notifySavedSearches(listing.id).catch((e) => console.error("[notify]", e));
  redirect(`/ilan/${listing.id}?yeni=1`);
}

export async function updateListingAction(listingId: number, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const id = idSchema.parse(listingId);
  const listing = await db.listing.findUnique({ where: { id }, include: { images: true } });
  const asAdmin = !!listing && listing.ownerId !== me.id && me.isAdmin;
  if (!listing || (listing.ownerId !== me.id && !asAdmin)) return { error: "İlan bulunamadı." };

  const values = formObject(fd);
  if (!(await rateLimit(`listing:update:${me.id}`, 60, 3600))) return { error: "Çok fazla düzenleme. Daha sonra tekrar deneyin.", values };
  // İlan türü oluşturulduktan sonra değişmez
  const parsed = listingSchema.safeParse({ ...values, type: listing.type });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };

  const removeKeys = new Set(fd.getAll("removeImage").map(String));
  const toRemove = listing.images.filter((i) => removeKeys.has(i.key));
  const remaining = listing.images.length - toRemove.length;
  const files = uploadedFiles(fd);
  if (remaining + files.length > MAX_IMAGES) {
    return { fields: { images: `Toplam en fazla ${MAX_IMAGES} fotoğraf olabilir.` }, values };
  }
  const { keys, error } = await storeImages(files);
  if (error) return { fields: { images: error }, values };

  const start = Math.max(0, ...listing.images.map((i) => i.position)) + 1;
  await db.$transaction([
    db.listingImage.deleteMany({ where: { listingId: id, key: { in: toRemove.map((i) => i.key) } } }),
    db.listing.update({
      where: { id },
      data: {
        ...listingData(parsed.data, listing.type),
        images: { create: keys.map((key, i) => ({ key, position: start + i })) },
      },
    }),
  ]);
  await Promise.all(toRemove.map((i) => deleteImage(i.key)));
  if (asAdmin) {
    await db.adminLog
      .create({ data: { adminId: me.id, adminName: me.name, action: "listing.edit", targetType: "listing", targetId: String(id), detail: parsed.data.title } })
      .catch(() => {});
  }
  revalidatePath(`/ilan/${id}`);
  redirect(`/ilan/${id}?guncellendi=1`);
}

export async function setListingStatusAction(fd: FormData) {
  const me = await requireUser();
  const id = idSchema.parse(fd.get("id"));
  const status = z.enum(["ACTIVE", "PASSIVE"]).parse(fd.get("status"));
  const l = await db.listing.findFirst({ where: { id, ownerId: me.id, status: { not: "REMOVED" } }, select: { expiresAt: true } });
  if (!l) return;
  await db.listing.update({
    where: { id },
    data: { status, ...(status === "ACTIVE" && l.expiresAt < new Date() ? { expiresAt: expiry() } : {}) },
  });
  revalidatePath("/hesabim/ilanlarim");
  revalidatePath(`/ilan/${id}`);
}

/** Süresi dolan ya da dolmak üzere olan (son 7 gün) ilanı 30 gün uzatır */
export async function renewListingAction(fd: FormData) {
  const me = await requireUser();
  const id = idSchema.parse(fd.get("id"));
  if (!(await rateLimit(`listing:renew:${me.id}`, 60, 86400))) return;
  const soon = new Date(Date.now() + 7 * 86400_000);
  await db.listing.updateMany({
    where: { id, ownerId: me.id, status: { not: "REMOVED" }, expiresAt: { lt: soon } },
    data: { expiresAt: expiry(), status: "ACTIVE" },
  });
  revalidatePath("/hesabim/ilanlarim");
  revalidatePath(`/ilan/${id}`);
}

export async function deleteListingAction(fd: FormData) {
  const me = await requireUser();
  const id = idSchema.parse(fd.get("id"));
  const listing = await db.listing.findUnique({ where: { id }, include: { images: true } });
  if (!listing || listing.ownerId !== me.id) return;
  await db.listing.delete({ where: { id } });
  await Promise.all(listing.images.map((i) => deleteImage(i.key)));
  revalidatePath("/hesabim/ilanlarim");
  redirect("/hesabim/ilanlarim?silindi=1");
}

export async function toggleFavoriteAction(fd: FormData) {
  const me = await requireUser();
  const id = idSchema.parse(fd.get("id"));
  if (!(await rateLimit(`fav:${me.id}`, 120, 3600))) return;
  const existing = await db.favorite.findUnique({ where: { userId_listingId: { userId: me.id, listingId: id } } });
  if (existing) {
    await db.favorite.delete({ where: { userId_listingId: { userId: me.id, listingId: id } } });
  } else {
    const listing = await db.listing.findFirst({ where: { id, ...publicWhere() }, select: { id: true } });
    if (listing) await db.favorite.create({ data: { userId: me.id, listingId: id } });
  }
  revalidatePath(`/ilan/${id}`);
  revalidatePath("/hesabim/favoriler");
}

export async function revealPhoneAction(listingId: number): Promise<{ phone?: string; error?: string }> {
  const me = await getCurrentUser();
  if (!me) return { error: "Numarayı görmek için giriş yapın." };
  const id = idSchema.safeParse(listingId);
  if (!id.success) return { error: "İlan bulunamadı." };
  if (!(await rateLimit(`phone:${me.id}`, 30, 3600))) return { error: "Çok fazla istek. Lütfen daha sonra deneyin." };
  const listing = await db.listing.findFirst({
    where: { id: id.data, ...publicWhere(), showPhone: true },
    select: { owner: { select: { phone: true } } },
  });
  if (!listing?.owner.phone) return { error: "Bu ilan için telefon numarası paylaşılmıyor." };
  return { phone: listing.owner.phone };
}

const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS.map((r) => r.value) as [string, ...string[]], { errorMap: () => ({ message: "Şikayet nedenini seçin." }) }),
  details: z.string().max(1000, "Açıklama en fazla 1000 karakter olabilir.").optional(),
});

export async function reportListingAction(listingId: number, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const id = idSchema.parse(listingId);
  if (!(await rateLimit(`report:${me.id}`, 20, 86400))) return { error: "Günlük şikayet sınırına ulaştınız." };
  const parsed = reportSchema.safeParse(formObject(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const listing = await db.listing.findUnique({ where: { id }, select: { ownerId: true } });
  if (!listing) return { error: "İlan bulunamadı." };
  if (listing.ownerId === me.id) return { error: "Kendi ilanınızı şikayet edemezsiniz." };
  await db.report.upsert({
    where: { listingId_reporterId: { listingId: id, reporterId: me.id } },
    create: { listingId: id, reporterId: me.id, reason: parsed.data.reason, details: parsed.data.details?.trim() || null },
    update: { reason: parsed.data.reason, details: parsed.data.details?.trim() || null, status: "OPEN" },
  });
  return { ok: "Şikayetiniz alındı. İncelendikten sonra gerekli işlem yapılacaktır." };
}
