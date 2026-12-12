import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SLUGS, categoryName } from "@/lib/constants";
import { SeoListingPage, seoHasListings } from "@/components/SeoListingPage";

type P = Promise<{ kategori: string }>;
const valid = (k: string) => (CATEGORY_SLUGS as readonly string[]).includes(k);

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { kategori } = await params;
  if (!valid(kategori)) return { title: "Bulunamadı" };
  const n = categoryName(kategori);
  return {
    title: `${n} İlanları — Usta, Hamal ve İş İlanları`,
    description: `Türkiye genelinde ${n.toLocaleLowerCase("tr-TR")} iş ilanları ve hizmet veren ustalar. Ücretsiz ilan ver, fiyat teklifi al.`,
    alternates: { canonical: `/hizmet/${kategori}` },
    robots: (await seoHasListings(kategori)) ? undefined : { index: false, follow: true },
  };
}

export default async function Page({ params }: { params: P }) {
  const { kategori } = await params;
  if (!valid(kategori)) notFound();
  return <SeoListingPage category={kategori} />;
}
