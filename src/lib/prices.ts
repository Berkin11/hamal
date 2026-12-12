import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "./db";

/** İstatistik göstermek için gereken en az ilan sayısı (az veriyle yanıltıcı rakam vermemek için) */
export const MIN_SAMPLE = 5;

export type PriceStat = { priceType: "HOURLY" | "DAILY" | "PER_JOB"; count: number; median: number; p25: number; p75: number };

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo));
}

function summarize(rows: { priceType: string; price: number | null }[]): PriceStat[] {
  const out: PriceStat[] = [];
  for (const pt of ["DAILY", "PER_JOB", "HOURLY"] as const) {
    let v = rows.filter((r) => r.priceType === pt && r.price != null).map((r) => r.price!).sort((a, b) => a - b);
    // Çok veri varsa uç değerleri (en alt / en üst %5) at
    if (v.length >= 20) v = v.slice(Math.floor(v.length * 0.05), Math.ceil(v.length * 0.95));
    if (v.length >= MIN_SAMPLE) out.push({ priceType: pt, count: v.length, median: quantile(v, 0.5), p25: quantile(v, 0.25), p75: quantile(v, 0.75) });
  }
  return out;
}

const since = () => new Date(Date.now() - 365 * 86400_000);

async function rowsFor(where: { category?: string; city?: string }) {
  return db.listing.findMany({
    where: { ...where, status: { not: "REMOVED" }, price: { not: null }, priceType: { not: "NEGOTIABLE" }, createdAt: { gt: since() } },
    select: { priceType: true, price: true, city: true, category: true },
    take: 20000,
  });
}

/** Kategori (ve isteğe bağlı il) için son 12 ayın fiyat özeti — 1 saat önbellekli */
export const getPriceStats = unstable_cache(
  async (category: string, city?: string) => summarize(await rowsFor({ category, ...(city ? { city } : {}) })),
  ["price-stats-v1"],
  { revalidate: 3600 },
);

/** Tüm kategoriler için özet (fiyat rehberi ana sayfası) */
export const getAllCategoryStats = unstable_cache(
  async () => {
    const rows = await rowsFor({});
    const byCat = new Map<string, typeof rows>();
    for (const r of rows) byCat.set(r.category, [...(byCat.get(r.category) ?? []), r]);
    return Object.fromEntries([...byCat].map(([k, v]) => [k, summarize(v)]));
  },
  ["price-stats-all-v1"],
  { revalidate: 3600 },
);

/** Bir kategori için il bazında özet (yalnızca yeterli verisi olan iller) */
export const getCityStats = unstable_cache(
  async (category: string) => {
    const rows = await rowsFor({ category });
    const byCity = new Map<string, typeof rows>();
    for (const r of rows) byCity.set(r.city, [...(byCity.get(r.city) ?? []), r]);
    return [...byCity]
      .map(([city, v]) => ({ city, stats: summarize(v) }))
      .filter((x) => x.stats.length > 0)
      .sort((a, b) => a.city.localeCompare(b.city, "tr"));
  },
  ["price-stats-city-v1"],
  { revalidate: 3600 },
);

export const PRICE_UNIT = { DAILY: "günlük", PER_JOB: "iş başı", HOURLY: "saatlik" } as const;
