import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SLUGS, categoryName } from "@/lib/constants";
import { cityFromSlug, districtFromSlug } from "@/lib/locations";
import { SeoListingPage, seoHasListings } from "@/components/SeoListingPage";

type P = Promise<{ kategori: string; il: string; ilce: string }>;

async function resolve(params: P) {
  const { kategori, il, ilce } = await params;
  const city = cityFromSlug(il);
  const district = city ? districtFromSlug(city, ilce) : undefined;
  if (!(CATEGORY_SLUGS as readonly string[]).includes(kategori) || !city || !district) return null;
  return { kategori, il, ilce, city, district };
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return { title: "Bulunamadı" };
  const n = categoryName(r.kategori);
  return {
    title: `${r.district} ${n} — ${r.city}`,
    description: `${r.city} ${r.district} ${n.toLocaleLowerCase("tr-TR")} ilanları: usta, hamal ve iş ilanları, güncel fiyatlar.`,
    alternates: { canonical: `/hizmet/${r.kategori}/${r.il}/${r.ilce}` },
    robots: (await seoHasListings(r.kategori, r.city, r.district)) ? undefined : { index: false, follow: true },
  };
}

export default async function Page({ params }: { params: P }) {
  const r = await resolve(params);
  if (!r) notFound();
  return <SeoListingPage category={r.kategori} city={r.city} district={r.district} />;
}
