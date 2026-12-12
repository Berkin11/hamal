import "server-only";
import { db } from "./db";

/**
 * Değerlendirme yalnızca TAMAMLANMIŞ bir iş üzerinden yapılabilir.
 * İki kullanıcı arasında, bu kullanıcının henüz değerlendirmediği en son tamamlanmış işi döner.
 */
export async function pendingReviewJob(meId: string, otherId: string) {
  if (meId === otherId) return null;
  return db.engagement.findFirst({
    where: {
      status: "COMPLETED",
      OR: [
        { employerId: meId, workerId: otherId },
        { employerId: otherId, workerId: meId },
      ],
      reviews: { none: { reviewerId: meId } },
    },
    orderBy: { completedAt: "desc" },
    select: { id: true, listing: { select: { id: true, title: true } } },
  });
}

/** Profil istatistikleri: puan ortalaması ve tamamlanan iş sayıları */
export async function userStats(userId: string) {
  const [agg, asWorker, asEmployer] = await Promise.all([
    db.review.aggregate({ where: { revieweeId: userId }, _avg: { rating: true }, _count: true }),
    db.engagement.count({ where: { workerId: userId, status: "COMPLETED" } }),
    db.engagement.count({ where: { employerId: userId, status: "COMPLETED" } }),
  ]);
  return { avg: agg._avg.rating, count: agg._count, completedAsWorker: asWorker, completedAsEmployer: asEmployer };
}

/** Bir ilan ve karşı taraf için işveren / usta rollerini belirler */
export function partiesFor(listing: { type: "JOB" | "SERVICE"; ownerId: string }, counterpartId: string) {
  return listing.type === "JOB"
    ? { employerId: listing.ownerId, workerId: counterpartId }
    : { employerId: counterpartId, workerId: listing.ownerId };
}
