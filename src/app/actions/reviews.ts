"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { reviewSchema, firstError, formObject } from "@/lib/validation";
import { pendingReviewJob } from "@/lib/reviews";
import type { FormState } from "./types";

export async function saveReviewAction(revieweeId: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const uid = z.string().max(40).parse(revieweeId);
  if (!(await rateLimit(`review:${me.id}`, 20, 86400))) return { error: "Günlük değerlendirme sınırına ulaştınız." };
  const parsed = reviewSchema.safeParse(formObject(fd));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const job = await pendingReviewJob(me.id, uid);
  if (job) {
    await db.review.create({ data: { reviewerId: me.id, revieweeId: uid, engagementId: job.id, ...parsed.data } });
  } else {
    // Bekleyen iş yoksa, bu kişiye yaptığı son değerlendirmeyi güncelleyebilir
    const last = await db.review.findFirst({
      where: { reviewerId: me.id, revieweeId: uid },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (!last) return { error: "Yalnızca birlikte tamamladığınız işler için değerlendirme yapabilirsiniz." };
    await db.review.update({ where: { id: last.id }, data: parsed.data });
  }
  revalidatePath(`/kullanici/${uid}`);
  return { ok: "Değerlendirmeniz kaydedildi." };
}

export async function deleteReviewAction(fd: FormData) {
  const me = await requireUser();
  const id = z.string().max(40).parse(fd.get("reviewId"));
  const r = await db.review.findFirst({ where: { id, reviewerId: me.id }, select: { revieweeId: true } });
  if (!r) return;
  await db.review.delete({ where: { id } });
  revalidatePath(`/kullanici/${r.revieweeId}`);
}
