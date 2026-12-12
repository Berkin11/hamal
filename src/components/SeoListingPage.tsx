import Link from "next/link";
import { db } from "@/lib/db";
import { categoryName, groupOf, PAGE_SIZE } from "@/lib/constants";
import { listingCardSelect, publicWhere, searchHref } from "@/lib/queries";
import { districtsOf, slugify } from "@/lib/locations";
import { ListingTable } from "./ListingTable";
import { PriceHint } from "./PriceHint";

/** /hizmet/[kategori](/[il](/[ilce])) sayfalarının ortak gövdesi */
export async function SeoListingPage({ category, city, district }: { category: string; city?: string; district?: string }) {
  const where = { ...publicWhere(), category, ...(city ? { city } : {}), ...(district ? { district } : {}) };
  const [total, items, jobCount, byPlace] = await Promise.all([
    db.listing.count({ where }),
    db.listing.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE_SIZE, select: listingCardSelect }),
    db.listing.count({ where: { ...where, type: "JOB" } }),
    city
      ? db.listing.groupBy({ by: ["district"], where: { ...publicWhere(), category, city }, _count: true })
      : db.listing.groupBy({ by: ["city"], where: { ...publicWhere(), category }, _count: true }),
  ]);
  const name = categoryName(category);
  const place = district ? `${city} ${district}` : city ?? "Türkiye";
  const group = groupOf(category);
  const counts = new Map(byPlace.map((r) => [("district" in r ? r.district : r.city) as string, r._count]));
  const siblings = group?.items.filter((c) => c.slug !== category) ?? [];
  const base = `/hizmet/${category}`;

  return (
    <div className="wrap page">
      <nav className="crumbs" aria-label="Konum">
        <Link href="/">Ana sayfa</Link><span aria-hidden>›</span>
        {group && <><Link href={`/ilanlar?grup=${group.id}`}>{group.name}</Link><span aria-hidden>›</span></>}
        <Link href={base}>{name}</Link>
        {city && <><span aria-hidden>›</span><Link href={`${base}/${slugify(city)}`}>{city}</Link></>}
        {district && <><span aria-hidden>›</span><span>{district}</span></>}
      </nav>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="seo-intro">
          <h1 className="page-title" style={{ marginBottom: 8 }}>{place} {name} ilanları</h1>
          <p>
            {total > 0
              ? <>{place} bölgesinde şu an <strong>{total}</strong> güncel {name.toLocaleLowerCase("tr-TR")} ilanı var: {jobCount} iş ilanı (eleman aranıyor) ve {total - jobCount} usta / hamal ilanı.</>
              : <>{place} bölgesinde şu an yayında {name.toLocaleLowerCase("tr-TR")} ilanı yok.</>}{" "}
            {name} işiniz için ücretsiz ilan verebilir, ustalardan fiyat teklifi alabilir ya da hizmetinizi ilan edip iş bulabilirsiniz.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <Link href="/ilan/ver" className="btn btn-primary btn-sm">Ücretsiz ilan ver</Link>
            <Link href={searchHref({ kategori: category as never, il: city as never, ilce: district }, {})} className="btn btn-sm">Filtreleyerek ara</Link>
          </div>
        </div>
        <div className="box-b"><PriceHint category={category} city={city} /></div>
      </section>

      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Son ilanlar</h2>{total > PAGE_SIZE && <Link href={searchHref({ kategori: category as never, il: city as never, ilce: district }, {})} className="small">Tümünü gör ({total}) ›</Link>}</div>
        {items.length ? <ListingTable items={items} /> : <div className="empty"><strong>Henüz ilan yok</strong><Link href="/ilan/ver">İlk ilanı siz verin</Link></div>}
      </section>

      {!district && (
        <section className="box" style={{ marginBottom: 16 }}>
          <div className="box-h"><h2>{city ? `${city} ilçeleri` : "İllere göre"} {name}</h2></div>
          <div className="seo-links">
            {(city ? districtsOf(city) : [...counts.keys()].sort((a, b) => a.localeCompare(b, "tr")))
              .filter((p) => !city || counts.get(p))
              .map((p) => (
                <Link key={p} href={city ? `${base}/${slugify(city)}/${slugify(p)}` : `${base}/${slugify(p)}`}>
                  {p} <span className="muted">({counts.get(p) ?? 0})</span>
                </Link>
              ))}
            {counts.size === 0 && <span className="muted small">Henüz ilan yok.</span>}
          </div>
        </section>
      )}

      {siblings.length > 0 && (
        <section className="box">
          <div className="box-h"><h2>{group?.name}: diğer hizmetler{city ? ` (${city})` : ""}</h2></div>
          <div className="seo-links">
            {siblings.map((c) => <Link key={c.slug} href={city ? `/hizmet/${c.slug}/${slugify(city)}` : `/hizmet/${c.slug}`}>{c.name}</Link>)}
          </div>
        </section>
      )}
    </div>
  );
}

export async function seoHasListings(category: string, city?: string, district?: string) {
  return (await db.listing.count({ where: { ...publicWhere(), category, ...(city ? { city } : {}), ...(district ? { district } : {}) } })) > 0;
}
