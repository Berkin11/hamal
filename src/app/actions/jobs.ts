"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { offerSchema, firstError, formObject } from "@/lib/validation";
import { partiesFor } from "@/lib/reviews";
import { publicWhere } from "@/lib/queries";
import { sendPush } from "@/lib/notify";
import { formatTL } from "@/lib/format";
import { displayName } from "@/lib/users";
import type { FormState } from "./types";

const idStr = z.string().min(1).max(40);
const idNum = z.coerce.number().int().positive().max(2_000_000_000);

const bg = (p: Promise<unknown>) => p.catch((e) => console.error("[push]", e));

// ---------- Anlaşma / iş tamamlandı ----------

/** İşveren, bir konuşmadaki kişiyle "anlaştık" der */
export async function markAgreedAction(fd: FormData) {
  const me = await requireUser();
  const cid = idStr.parse(fd.get("conversationId"));
  const conv = await db.conversation.findUnique({
    where: { id: cid },
    select: { id: true, starterId: true, ownerId: true, listing: { select: { id: true, type: true, ownerId: true, title: true } } },
  });
  if (!conv || (conv.starterId !== me.id && conv.ownerId !== me.id)) return;
  const { employerId, workerId } = partiesFor(conv.listing, conv.starterId);
  if (employerId !== me.id) return; // yalnızca işveren taraf anlaşma başlatır
  await db.engagement.upsert({
    where: { listingId_employerId_workerId: { listingId: conv.listing.id, employerId, workerId } },
    create: { listingId: conv.listing.id, employerId, workerId },
    update: { status: "AGREED", completedAt: null },
  });
  bg(sendPush(workerId, { title: "Anlaşma yapıldı", body: conv.listing.title, url: `/mesajlar/${conv.id}` }));
  revalidatePath(`/mesajlar/${cid}`);
  revalidatePath("/hesabim/isler");
}

/** İşveren işi tamamlandı olarak işaretler → iki taraf da değerlendirme yapabilir */
export async function completeJobAction(fd: FormData) {
  const me = await requireUser();
  const id = idStr.parse(fd.get("id"));
  const job = await db.engagement.findUnique({ where: { id }, select: { employerId: true, workerId: true, status: true, listing: { select: { title: true } } } });
  if (!job || job.employerId !== me.id || job.status !== "AGREED") return;
  await db.engagement.update({ where: { id }, data: { status: "COMPLETED", completedAt: new Date() } });
  bg(sendPush(job.workerId, { title: "İş tamamlandı", body: `${job.listing.title} — işvereni değerlendirebilirsiniz.`, url: `/kullanici/${job.employerId}#degerlendir` }));
  revalidatePath("/hesabim/isler");
  revalidatePath("/mesajlar", "layout");
}

/** Taraflardan biri, henüz tamamlanmamış anlaşmayı iptal eder */
export async function cancelJobAction(fd: FormData) {
  const me = await requireUser();
  const id = idStr.parse(fd.get("id"));
  await db.engagement.updateMany({
    where: { id, status: "AGREED", OR: [{ employerId: me.id }, { workerId: me.id }] },
    data: { status: "CANCELLED" },
  });
  revalidatePath("/hesabim/isler");
  revalidatePath("/mesajlar", "layout");
}

// ---------- Teklifler ----------

export async function submitOfferAction(listingId: number, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const id = idNum.parse(listingId);
  const values = formObject(fd);
  const parsed = offerSchema.safeParse(values);
  if (!parsed.success) return { error: firstError(parsed.error), values };
  if (!(await rateLimit(`offer:${me.id}`, 30, 86400))) return { error: "Günlük teklif sınırına ulaştınız.", values };

  const listing = await db.listing.findFirst({
    where: { id, ...publicWhere(), type: "JOB", acceptsOffers: true },
    select: { id: true, ownerId: true, title: true },
  });
  if (!listing) return { error: "Bu ilan artık teklif kabul etmiyor." };
  if (listing.ownerId === me.id) return { error: "Kendi ilanınıza teklif veremezsiniz." };

  const existing = await db.offer.findUnique({ where: { listingId_workerId: { listingId: id, workerId: me.id } } });
  if (existing?.status === "ACCEPTED") return { error: "Teklifiniz zaten kabul edildi." };
  await db.offer.upsert({
    where: { listingId_workerId: { listingId: id, workerId: me.id } },
    create: { listingId: id, workerId: me.id, ...parsed.data },
    update: { ...parsed.data, status: "PENDING" },
  });
  bg(sendPush(listing.ownerId, {
    title: existing ? "Teklif güncellendi" : "Yeni teklif",
    body: `${displayName(me)}: ${formatTL(parsed.data.price)} — ${listing.title}`,
    url: `/ilan/${id}#teklifler`,
  }));
  revalidatePath(`/ilan/${id}`);
  return { ok: existing ? "Teklifiniz güncellendi." : "Teklifiniz iletildi. İlan sahibi kabul ederse size haber verilecek." };
}

export async function withdrawOfferAction(fd: FormData) {
  const me = await requireUser();
  const id = idStr.parse(fd.get("id"));
  const o = await db.offer.findFirst({ where: { id, workerId: me.id, status: "PENDING" }, select: { listingId: true } });
  if (!o) return;
  await db.offer.update({ where: { id }, data: { status: "WITHDRAWN" } });
  revalidatePath(`/ilan/${o.listingId}`);
  revalidatePath("/hesabim/teklifler");
}

async function ownOffer(meId: string, offerId: string) {
  const o = await db.offer.findUnique({
    where: { id: offerId },
    include: { listing: { select: { id: true, ownerId: true, title: true } } },
  });
  return o && o.listing.ownerId === meId ? o : null;
}

async function ensureConversation(listingId: number, workerId: string, ownerId: string) {
  return db.conversation.upsert({
    where: { listingId_starterId: { listingId, starterId: workerId } },
    create: { listingId, starterId: workerId, ownerId, lastMessageAt: new Date(), ownerReadAt: new Date() },
    update: {},
  });
}

export async function acceptOfferAction(fd: FormData) {
  const me = await requireUser();
  const o = await ownOffer(me.id, idStr.parse(fd.get("id")));
  if (!o || o.status !== "PENDING") return;
  const conv = await ensureConversation(o.listingId, o.workerId, me.id);
  const now = new Date();
  await db.$transaction([
    db.offer.update({ where: { id: o.id }, data: { status: "ACCEPTED" } }),
    db.engagement.upsert({
      where: { listingId_employerId_workerId: { listingId: o.listingId, employerId: me.id, workerId: o.workerId } },
      create: { listingId: o.listingId, employerId: me.id, workerId: o.workerId, offerId: o.id, price: o.price },
      update: { offerId: o.id, price: o.price, status: "AGREED", completedAt: null },
    }),
    db.message.create({
      data: { conversationId: conv.id, senderId: me.id, body: `Teklifinizi kabul ettim (${formatTL(o.price)}). Detayları buradan konuşalım.` },
    }),
    db.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: now, ownerReadAt: now } }),
  ]);
  bg(sendPush(o.workerId, { title: "Teklifiniz kabul edildi", body: o.listing.title, url: `/mesajlar/${conv.id}` }));
  redirect(`/mesajlar/${conv.id}`);
}

export async function rejectOfferAction(fd: FormData) {
  const me = await requireUser();
  const o = await ownOffer(me.id, idStr.parse(fd.get("id")));
  if (!o || o.status !== "PENDING") return;
  await db.offer.update({ where: { id: o.id }, data: { status: "REJECTED" } });
  revalidatePath(`/ilan/${o.listingId}`);
}

/** İlan sahibi, teklif veren kişiyle mesajlaşmayı açar */
export async function contactOfferAction(fd: FormData) {
  const me = await requireUser();
  const o = await ownOffer(me.id, idStr.parse(fd.get("id")));
  if (!o) return;
  const conv = await ensureConversation(o.listingId, o.workerId, me.id);
  redirect(`/mesajlar/${conv.id}`);
}
