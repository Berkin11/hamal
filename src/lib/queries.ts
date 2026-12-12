import "server-only";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { CATEGORY_GROUPS, CATEGORY_SLUGS, CITIES, GROUP_IDS, PAGE_SIZE, TYPE_PARAM } from "./constants";
import { boundingBox, distanceKm, NEAR_RADII } from "./locations";

export const listingCardSelect = {
  id: true, type: true, title: true, category: true, city: true, district: true,
  priceType: true, price: true, createdAt: true, workersNeeded: true, hasVehicle: true, status: true,
  lat: true, lng: true, acceptsOffers: true,
  images: { select: { key: true }, orderBy: { position: "asc" }, take: 1 },
} satisfies Prisma.ListingSelect;

export type ListingCard = Prisma.ListingGetPayload<{ select: typeof listingCardSelect }>;

/** Herkese açık ilan koşulu: yayında, süresi dolmamış, sahibi engelli değil */
export function publicWhere(): Prisma.ListingWhereInput {
  return { status: "ACTIVE", expiresAt: { gt: new Date() }, owner: { bannedAt: null } };
}

export function isPublicListing(l: { status: string; expiresAt: Date; owner: { bannedAt: Date | null } }) {
  return l.status === "ACTIVE" && l.expiresAt > new Date() && !l.owner.bannedAt;
}

const optStr = (max: number) => z.string().max(max).optional().catch(undefined);
const optNum = z.coerce.number().int().min(0).max(1_000_000).optional().catch(undefined);

export const searchParamsSchema = z.object({
  tip: z.enum(["is", "hamal"]).optional().catch(undefined),
  kategori: z.enum(CATEGORY_SLUGS).optional().catch(undefined),
  grup: z.enum(GROUP_IDS).optional().catch(undefined),
  il: z.enum(CITIES).optional().catch(undefined),
  ilce: optStr(40),
  q: optStr(80),
  min: optNum,
  max: optNum,
  ucret: z.enum(["HOURLY", "DAILY", "PER_JOB", "NEGOTIABLE"]).optional().catch(undefined),
  sirala: z.enum(["yeni", "eski", "ucuz", "pahali", "yakin"]).optional().catch(undefined),
  // "Yakınımdaki ilanlar": konum 2 ondalığa yuvarlanır (~1 km), gizlilik için daha hassası kabul edilmez
  yakin: z
    .string()
    .regex(/^-?\d{1,2}\.\d{1,2},-?\d{1,3}\.\d{1,2}$/)
    .optional()
    .catch(undefined),
  km: z.coerce.number().refine((n) => (NEAR_RADII as readonly number[]).includes(n)).optional().catch(undefined),
  sayfa: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
});
export type SearchQuery = z.infer<typeof searchParamsSchema>;

export function parseSearch(raw: Record<string, string | string[] | undefined>): SearchQuery {
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s != null && s !== "") flat[k] = s;
  }
  return searchParamsSchema.parse(flat);
}

export function nearPoint(q: SearchQuery): { lat: number; lng: number; km: number } | null {
  if (!q.yakin) return null;
  const [lat, lng] = q.yakin.split(",").map(Number);
  if (!(lat > 35 && lat < 43 && lng > 25 && lng < 45.5)) return null; // Türkiye sınırları
  return { lat, lng, km: q.km ?? 10 };
}

export function buildWhere(q: SearchQuery): Prisma.ListingWhereInput {
  const and: Prisma.ListingWhereInput[] = [publicWhere()];
  if (q.tip) and.push({ type: TYPE_PARAM[q.tip] });
  if (q.kategori) and.push({ category: q.kategori });
  else if (q.grup) {
    const g = CATEGORY_GROUPS.find((x) => x.id === q.grup)!;
    and.push({ category: { in: g.items.map((c) => c.slug) } });
  }
  if (q.il) and.push({ city: q.il });
  if (q.ilce) and.push({ district: { contains: q.ilce.trim(), mode: "insensitive" } });
  if (q.ucret) and.push({ priceType: q.ucret });
  if (q.min != null) and.push({ price: { gte: q.min } });
  if (q.max != null) and.push({ price: { lte: q.max } });
  if (q.q?.trim()) {
    const term = q.q.trim();
    const or: Prisma.ListingWhereInput[] = [
      { title: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { district: { contains: term, mode: "insensitive" } },
      { city: { contains: term, mode: "insensitive" } },
    ];
    const asId = term.replace(/^#/, "");
    if (/^\d{1,9}$/.test(asId)) or.push({ id: Number(asId) });
    and.push({ OR: or });
  }
  const near = nearPoint(q);
  if (near) {
    const bb = boundingBox(near.lat, near.lng, near.km);
    and.push({ lat: { gte: bb.minLat, lte: bb.maxLat }, lng: { gte: bb.minLng, lte: bb.maxLng } });
  }
  return { AND: and };
}

export type SearchItem = ListingCard & { distance?: number };

export async function searchListings(q: SearchQuery) {
  const where = buildWhere(q);
  const page = q.sayfa ?? 1;
  const near = nearPoint(q);

  if (near) {
    // Sınır kutusundaki adaylar alınır, gerçek mesafe hesaplanıp süzülür
    const candidates = await db.listing.findMany({ where, orderBy: { createdAt: "desc" }, take: 2000, select: listingCardSelect });
    let items: SearchItem[] = candidates
      .map((l) => ({ ...l, distance: l.lat != null && l.lng != null ? distanceKm(near, { lat: l.lat, lng: l.lng }) : Infinity }))
      .filter((l) => l.distance <= near.km);
    const sort = q.sirala ?? "yakin";
    if (sort === "yakin") items.sort((a, b) => a.distance! - b.distance!);
    else if (sort === "eski") items.sort((a, b) => +a.createdAt - +b.createdAt);
    else if (sort === "ucuz") items.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    else if (sort === "pahali") items.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    const total = items.length;
    items = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return { total, items, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), near };
  }

  const orderBy: Prisma.ListingOrderByWithRelationInput[] =
    q.sirala === "eski" ? [{ createdAt: "asc" }]
    : q.sirala === "ucuz" ? [{ price: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }]
    : q.sirala === "pahali" ? [{ price: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }]
    : [{ createdAt: "desc" }];
  const [total, items] = await Promise.all([
    db.listing.count({ where }),
    db.listing.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: listingCardSelect }),
  ]);
  return { total, items: items as SearchItem[], page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), near: null };
}

/** Kayıtlı aramanın sorgu metnini (URL query) çözer */
export function parseQueryString(qs: string): SearchQuery {
  const params = new URLSearchParams(qs);
  const raw: Record<string, string> = {};
  params.forEach((v, k) => (raw[k] = v));
  return parseSearch(raw);
}

export function queryToString(q: SearchQuery): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v != null && v !== "" && k !== "sayfa" && k !== "sirala") p.set(k, String(v));
  return p.toString();
}

export function searchHref(q: SearchQuery, patch: Partial<Record<keyof SearchQuery, string | number | undefined>>) {
  const p = new URLSearchParams();
  const merged = { ...q, ...patch } as Record<string, unknown>;
  if (!("sayfa" in patch)) delete merged.sayfa;
  for (const [k, v] of Object.entries(merged)) if (v != null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `/ilanlar?${s}` : "/ilanlar";
}

export async function userRating(userId: string) {
  const agg = await db.review.aggregate({ where: { revieweeId: userId }, _avg: { rating: true }, _count: true });
  return { avg: agg._avg.rating, count: agg._count };
}
