"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { messageSchema, firstError } from "@/lib/validation";
import type { FormState } from "./types";

async function messageLimits(userId: string) {
  return (await rateLimit(`msg:min:${userId}`, 20, 60)) && (await rateLimit(`msg:day:${userId}`, 400, 86400));
}

/** İlan sayfasından ilk mesaj: konuşmayı bulur/oluşturur, mesajı ekler. */
export async function startConversationAction(listingId: number, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const id = z.coerce.number().int().positive().parse(listingId);
  const body = messageSchema.safeParse(fd.get("body"));
  if (!body.success) return { error: firstError(body.error), values: { body: String(fd.get("body") ?? "") } };

  const listing = await db.listing.findFirst({
    where: { id, status: "ACTIVE", owner: { bannedAt: null } },
    select: { id: true, ownerId: true, type: true },
  });
  if (!listing) return { error: "Bu ilan artık yayında değil." };
  if (listing.ownerId === me.id) return { error: "Kendi ilanınıza mesaj gönderemezsiniz." };
  // Hamal ilanlarıyla işverenler, iş ilanlarıyla hamallar iletişime geçer
  const allowedRole = listing.type === "JOB" ? "WORKER" : "EMPLOYER";
  if (me.role !== allowedRole) {
    return { error: listing.type === "JOB" ? "İş ilanlarına yalnızca usta / hamal hesapları mesaj gönderebilir." : "Hizmet ilanlarına yalnızca işveren hesapları mesaj gönderebilir." };
  }
  if (!(await messageLimits(me.id))) return { error: "Çok hızlı mesaj gönderiyorsunuz. Biraz bekleyin." };
  if (!(await rateLimit(`conv:new:${me.id}`, 40, 86400))) return { error: "Bugün çok fazla yeni konuşma başlattınız." };

  const now = new Date();
  const conv = await db.conversation.upsert({
    where: { listingId_starterId: { listingId: id, starterId: me.id } },
    create: { listingId: id, starterId: me.id, ownerId: listing.ownerId, lastMessageAt: now, starterReadAt: now },
    update: { lastMessageAt: now, starterReadAt: now },
  });
  await db.message.create({ data: { conversationId: conv.id, senderId: me.id, body: body.data } });
  redirect(`/mesajlar/${conv.id}`);
}

export async function sendMessageAction(conversationId: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const cid = z.string().max(40).parse(conversationId);
  const body = messageSchema.safeParse(fd.get("body"));
  if (!body.success) return { error: firstError(body.error) };

  const conv = await db.conversation.findUnique({
    where: { id: cid },
    select: { id: true, starterId: true, ownerId: true, starter: { select: { bannedAt: true } }, owner: { select: { bannedAt: true } } },
  });
  if (!conv || (conv.starterId !== me.id && conv.ownerId !== me.id)) return { error: "Konuşma bulunamadı." };
  const other = conv.starterId === me.id ? conv.owner : conv.starter;
  if (other.bannedAt) return { error: "Bu kullanıcı askıya alındığı için mesaj gönderilemiyor." };
  if (!(await messageLimits(me.id))) return { error: "Çok hızlı mesaj gönderiyorsunuz. Biraz bekleyin." };

  const now = new Date();
  await db.$transaction([
    db.message.create({ data: { conversationId: cid, senderId: me.id, body: body.data } }),
    db.conversation.update({
      where: { id: cid },
      data: { lastMessageAt: now, ...(conv.starterId === me.id ? { starterReadAt: now } : { ownerReadAt: now }) },
    }),
  ]);
  revalidatePath(`/mesajlar/${cid}`);
  return { ok: "sent" };
}
