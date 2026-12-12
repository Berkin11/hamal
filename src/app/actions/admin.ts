"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

const id = z.coerce.number().int().positive();

export async function adminSetListingStatus(fd: FormData) {
  await requireAdmin();
  const listingId = id.parse(fd.get("id"));
  const status = z.enum(["ACTIVE", "REMOVED"]).parse(fd.get("status"));
  await db.listing.update({ where: { id: listingId }, data: { status } });
  if (status === "REMOVED") {
    await db.report.updateMany({ where: { listingId, status: "OPEN" }, data: { status: "RESOLVED" } });
  }
  revalidatePath("/admin", "layout");
  revalidatePath(`/ilan/${listingId}`);
}

export async function adminSetReportStatus(fd: FormData) {
  await requireAdmin();
  const reportId = z.string().max(40).parse(fd.get("id"));
  const status = z.enum(["RESOLVED", "DISMISSED", "OPEN"]).parse(fd.get("status"));
  await db.report.update({ where: { id: reportId }, data: { status } });
  revalidatePath("/admin", "layout");
}

export async function adminSetUserBan(fd: FormData) {
  const me = await requireAdmin();
  const userId = z.string().max(40).parse(fd.get("id"));
  const ban = fd.get("ban") === "1";
  if (userId === me.id) return;
  const target = await db.user.findUnique({ where: { id: userId }, select: { isAdmin: true } });
  if (!target || target.isAdmin) return; // yöneticiler panelden engellenemez
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { bannedAt: ban ? new Date() : null } }),
    ...(ban ? [db.session.deleteMany({ where: { userId } })] : []),
  ]);
  revalidatePath("/admin", "layout");
}

export async function adminVerifyCompany(fd: FormData) {
  await requireAdmin();
  const userId = z.string().max(40).parse(fd.get("id"));
  const verify = fd.get("verify") === "1";
  await db.user.updateMany({
    where: { id: userId, isCompany: true },
    data: { companyVerifiedAt: verify ? new Date() : null },
  });
  revalidatePath("/admin", "layout");
  revalidatePath(`/kullanici/${userId}`);
}
