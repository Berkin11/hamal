"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { reviewSchema, firstError, formObject } from "@/lib/validation";
import type { FormState } from "./types";
import { canReview } from "@/lib/reviews";

export async function saveReviewAction(revieweeId: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const uid = z.string().max(40).parse(revieweeId);
  if (!(await rateLimit(`review:${me.id}`, 20, 86400))) return { error: "Günlük değerlendirme sınırına ulaştınız." };
  const parsed = reviewSchema.safeParse(formObject(fd));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const other = await db.user.findUnique({ where: { id: uid }, select: { id: true, role: true } });
  if (!other) return { error: "Kullanıcı bulunamadı." };
  if (!(await canReview(me.id, uid))) {
    return { error: "Yalnızca karşılıklı mesajlaştığınız kişileri değerlendirebilirsiniz." };
  }
  await db.review.upsert({
    where: { reviewerId_revieweeId: { reviewerId: me.id, revieweeId: uid } },
    create: { reviewerId: me.id, revieweeId: uid, ...parsed.data },
    update: parsed.data,
  });
  revalidatePath(`/kullanici/${uid}`);
  return { ok: "Değerlendirmeniz kaydedildi." };
}

export async function deleteReviewAction(fd: FormData) {
  const me = await requireUser();
  const uid = z.string().max(40).parse(fd.get("revieweeId"));
  await db.review.deleteMany({ where: { reviewerId: me.id, revieweeId: uid } });
  revalidatePath(`/kullanici/${uid}`);
}
