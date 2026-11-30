import "server-only";
import { db } from "./db";

/**
 * İki kullanıcı birbirini yalnızca karşılıklı mesajlaştılarsa değerlendirebilir.
 * (Sahte puanlamayı zorlaştırır.)
 */
export async function canReview(meId: string, otherId: string): Promise<boolean> {
  if (meId === otherId) return false;
  const conv = await db.conversation.findFirst({
    where: {
      OR: [
        { starterId: meId, ownerId: otherId },
        { starterId: otherId, ownerId: meId },
      ],
      AND: [{ messages: { some: { senderId: meId } } }, { messages: { some: { senderId: otherId } } }],
    },
    select: { id: true },
  });
  return !!conv;
}

