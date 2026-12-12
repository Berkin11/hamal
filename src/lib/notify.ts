import "server-only";
import * as webpush from "web-push";
import { db } from "./db";
import { CATEGORY_GROUPS, TYPE_PARAM } from "./constants";
import { distanceKm } from "./locations";
import { nearPoint, parseQueryString, type SearchQuery } from "./queries";

const vapid =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ? { pub: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv: process.env.VAPID_PRIVATE_KEY }
    : null;
if (vapid) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:bildirim@hamalbul.invalid", vapid.pub, vapid.priv);
}

export type PushPayload = { title: string; body: string; url: string; tag?: string };

/** Kullanıcının tüm cihazlarına bildirim gönderir; geçersiz abonelikleri siler. */
export async function sendPush(userId: string, payload: PushPayload) {
  if (!vapid) return;
  const subs = await db.pushSubscription.findMany({ where: { userId }, take: 10 });
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ ...payload, title: payload.title.slice(0, 80), body: payload.body.slice(0, 160) }),
          { TTL: 86400, urgency: "normal" },
        );
      } catch (e: unknown) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        else console.error("[push]", code ?? e);
      }
    }),
  );
}

const lc = (s: string) => s.toLocaleLowerCase("tr-TR");

type Matchable = {
  id: number; type: "JOB" | "SERVICE"; category: string; city: string; district: string | null;
  priceType: string; price: number | null; title: string; description: string; lat: number | null; lng: number | null;
};

/** Bir ilanın kayıtlı arama ölçütlerine uyup uymadığını (veritabanı sorgusuyla aynı mantıkla) kontrol eder */
export function listingMatches(q: SearchQuery, l: Matchable): boolean {
  if (q.tip && TYPE_PARAM[q.tip] !== l.type) return false;
  if (q.kategori && q.kategori !== l.category) return false;
  if (!q.kategori && q.grup) {
    const g = CATEGORY_GROUPS.find((x) => x.id === q.grup);
    if (!g || !g.items.some((c) => c.slug === l.category)) return false;
  }
  if (q.il && q.il !== l.city) return false;
  if (q.ilce && !lc(l.district ?? "").includes(lc(q.ilce.trim()))) return false;
  if (q.ucret && q.ucret !== l.priceType) return false;
  if (q.min != null && (l.price == null || l.price < q.min)) return false;
  if (q.max != null && (l.price == null || l.price > q.max)) return false;
  if (q.q?.trim()) {
    const t = lc(q.q.trim());
    const hay = lc(`${l.title} ${l.description} ${l.district ?? ""} ${l.city}`);
    if (!hay.includes(t) && String(l.id) !== t.replace(/^#/, "")) return false;
  }
  const near = nearPoint(q);
  if (near) {
    if (l.lat == null || l.lng == null || distanceKm(near, { lat: l.lat, lng: l.lng }) > near.km) return false;
  }
  return true;
}

/** Yeni ilan yayınlanınca eşleşen kayıtlı aramaların sahiplerine anında telefon bildirimi gönderir */
export async function notifySavedSearches(listingId: number) {
  if (!vapid) return;
  const l = await db.listing.findUnique({ where: { id: listingId } });
  if (!l) return;
  const searches = await db.savedSearch.findMany({
    where: { pushEnabled: true, userId: { not: l.ownerId }, user: { bannedAt: null, pushSubs: { some: {} } } },
    select: { userId: true, name: true, query: true },
    take: 5000,
  });
  const hit = new Map<string, string>();
  for (const s of searches) {
    if (!hit.has(s.userId) && listingMatches(parseQueryString(s.query), l)) hit.set(s.userId, s.name);
  }
  const targets = [...hit.entries()].slice(0, 300);
  for (let i = 0; i < targets.length; i += 20) {
    await Promise.all(
      targets.slice(i, i + 20).map(([userId, name]) =>
        sendPush(userId, { title: `Yeni ilan: ${name}`, body: l.title, url: `/ilan/${l.id}`, tag: `ilan-${l.id}` }),
      ),
    );
  }
}
