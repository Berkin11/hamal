import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SLUGS, categoryName } from "@/lib/constants";
import { cityFromSlug } from "@/lib/locations";
import { SeoListingPage, seoHasListings } from "@/components/SeoListingPage";

type P = Promise<{ kategori: string; il: string }>;

async function resolve(params: P) {
  const { kategori, il } = await params;
  const city = cityFromSlug(il);
  if (!(CATEGORY_SLUGS as readonly string[]).includes(kategori) || !city) return null;
  return { kategori, il, city };
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return { title: "Bulunamadı" };
  const n = categoryName(r.kategori);
  return {
    title: `${r.city} ${n} İlanları`,
    description: `${r.city} ${n.toLocaleLowerCase("tr-TR")} ustaları, hamallar ve iş ilanları. Fiyatları karşılaştırın, ücretsiz ilan verin.`,
    alternates: { canonical: `/hizmet/${r.kategori}/${r.il}` },
    robots: (await seoHasListings(r.kategori, r.city)) ? undefined : { index: false, follow: true },
  };
}

export default async function Page({ params }: { params: P }) {
  const r = await resolve(params);
  if (!r) notFound();
  return <SeoListingPage category={r.kategori} city={r.city} />;
}
