import "server-only";
import { db } from "./db";

/** Okunmamış mesaj bulunan konuşma sayısı */
export async function unreadCount(userId: string): Promise<number> {
  const rows = await db.$queryRaw<{ n: bigint }[]>`
    SELECT count(*)::bigint AS n FROM "Conversation" c
    WHERE (c."starterId" = ${userId} AND EXISTS (
        SELECT 1 FROM "Message" m WHERE m."conversationId" = c.id AND m."senderId" <> ${userId}
        AND m."createdAt" > COALESCE(c."starterReadAt", 'epoch'::timestamp)))
       OR (c."ownerId" = ${userId} AND EXISTS (
        SELECT 1 FROM "Message" m WHERE m."conversationId" = c.id AND m."senderId" <> ${userId}
        AND m."createdAt" > COALESCE(c."ownerReadAt", 'epoch'::timestamp)))`;
  return Number(rows[0]?.n ?? 0);
}

export async function markRead(conv: { id: string; starterId: string }, userId: string) {
  await db.conversation.update({
    where: { id: conv.id },
    data: conv.starterId === userId ? { starterReadAt: new Date() } : { ownerReadAt: new Date() },
  });
}
