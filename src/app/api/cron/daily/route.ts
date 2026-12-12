import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { coordsFor } from "@/lib/locations";
import { runSavedSearchDigest } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

/**
 * Vercel Cron her sabah çağırır (vercel.json). Görevler:
 *  1. Veritabanına sorgu atarak Supabase ücretsiz projesinin uykuya geçmesini önler
 *  2. Konumu eksik ilanlara ilçe merkezi koordinatı ekler
 *  3. Kayıtlı aramalar için günlük e-posta özetini gönderir
 *  4. Süresi dolmuş oturum, jeton ve hız sınırı kayıtlarını temizler
 */
export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const now = new Date();
  const report: Record<string, unknown> = {};

  report.users = await db.user.count();

  const missing = await db.listing.findMany({ where: { lat: null }, select: { id: true, city: true, district: true }, take: 1000 });
  for (const l of missing) {
    const p = coordsFor(l.city, l.district);
    if (p) await db.listing.update({ where: { id: l.id }, data: { lat: p.lat, lng: p.lng } });
  }
  report.geocoded = missing.length;

  try {
    report.digest = await runSavedSearchDigest();
  } catch (e) {
    console.error("[cron] digest", e);
    report.digest = "error";
  }

  const [s, t, r] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.authToken.deleteMany({ where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] } }),
    db.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }),
  ]);
  report.cleaned = { sessions: s.count, tokens: t.count, rateLimits: r.count };

  console.log("[cron] daily", JSON.stringify(report));
  return NextResponse.json({ ok: true, ...report }, { headers: { "Cache-Control": "no-store" } });
}
