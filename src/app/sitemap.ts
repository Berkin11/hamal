import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { publicWhere } from "@/lib/queries";
import { slugify } from "@/lib/locations";
import { siteUrl } from "@/lib/seo";

// Derleme sırasında veritabanına bağlanmasın diye istek anında üretilir
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const [listings, combos] = await Promise.all([
    db.listing.findMany({ where: publicWhere(), select: { id: true, updatedAt: true }, orderBy: { createdAt: "desc" }, take: 20000 }),
    db.listing.groupBy({ by: ["category", "city", "district"], where: publicWhere(), _count: true }),
  ]);
  const cats = new Set<string>();
  const catCity = new Set<string>();
  const catCityDist = new Set<string>();
  for (const c of combos) {
    cats.add(c.category);
    catCity.add(`${c.category}/${slugify(c.city)}`);
    if (c.district) catCityDist.add(`${c.category}/${slugify(c.city)}/${slugify(c.district)}`);
  }
  const page = (path: string, priority: number, freq: MetadataRoute.Sitemap[number]["changeFrequency"] = "daily") => ({
    url: `${base}${path}`, lastModified: now, changeFrequency: freq, priority,
  });
  return [
    page("/", 1),
    page("/ilanlar", 0.9),
    page("/fiyat-rehberi", 0.7, "weekly"),
    ...CATEGORIES.map((c) => page(`/fiyat-rehberi/${c.slug}`, 0.5, "weekly")),
    ...[...cats].map((c) => page(`/hizmet/${c}`, 0.8)),
    ...[...catCity].map((p) => page(`/hizmet/${p}`, 0.7)),
    ...[...catCityDist].map((p) => page(`/hizmet/${p}`, 0.6)),
    ...listings.map((l) => ({ url: `${base}/ilan/${l.id}`, lastModified: l.updatedAt, changeFrequency: "weekly" as const, priority: 0.6 })),
    page("/kurallar", 0.2, "yearly"),
    page("/guvenli-is", 0.3, "yearly"),
  ];
}
