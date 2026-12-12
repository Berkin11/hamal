import { categoryName } from "./constants";
import { displayName, type PublicUserLike } from "./users";

export function siteUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** JSON-LD'yi <script> içine güvenle gömmek için (</script> kaçışı) */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

type L = {
  id: number; type: "JOB" | "SERVICE"; title: string; description: string; category: string; city: string; district: string | null;
  priceType: string; price: number | null; createdAt: Date; expiresAt: Date; images: { key: string }[];
};

export function listingJsonLd(l: L, owner: PublicUserLike, imageUrls: string[]) {
  const url = `${siteUrl()}/ilan/${l.id}`;
  const address = { "@type": "PostalAddress", addressLocality: l.district ?? l.city, addressRegion: l.city, addressCountry: "TR" };
  const unit = l.priceType === "HOURLY" ? "HOUR" : l.priceType === "DAILY" ? "DAY" : undefined;
  if (l.type === "JOB") {
    return {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: l.title,
      description: l.description,
      datePosted: l.createdAt.toISOString(),
      validThrough: l.expiresAt.toISOString(),
      employmentType: "TEMPORARY",
      hiringOrganization: { "@type": owner.isCompany ? "Organization" : "Person", name: displayName(owner) },
      jobLocation: { "@type": "Place", address },
      occupationalCategory: categoryName(l.category),
      url,
      ...(l.price != null && unit
        ? { baseSalary: { "@type": "MonetaryAmount", currency: "TRY", value: { "@type": "QuantitativeValue", value: l.price, unitText: unit } } }
        : {}),
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: l.title,
    description: l.description,
    serviceType: categoryName(l.category),
    areaServed: { "@type": "City", name: l.district ? `${l.district}, ${l.city}` : l.city },
    provider: { "@type": owner.isCompany ? "LocalBusiness" : "Person", name: displayName(owner), address },
    url,
    ...(imageUrls.length ? { image: imageUrls } : {}),
    ...(l.price != null ? { offers: { "@type": "Offer", priceCurrency: "TRY", price: l.price } } : {}),
  };
}
