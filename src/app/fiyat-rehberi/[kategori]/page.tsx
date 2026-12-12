import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORY_SLUGS, categoryName } from "@/lib/constants";
import { getCityStats, getPriceStats, MIN_SAMPLE, PRICE_UNIT } from "@/lib/prices";
import { formatTL } from "@/lib/format";
import { slugify } from "@/lib/locations";

type P = Promise<{ kategori: string }>;
const valid = (k: string) => (CATEGORY_SLUGS as readonly string[]).includes(k);

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { kategori } = await params;
  if (!valid(kategori)) return { title: "Bulunamadı" };
  const n = categoryName(kategori);
  const st = await getPriceStats(kategori);
  return {
    title: `${n} Fiyatları ${new Date().getFullYear()} — Ne Kadar?`,
    description: st.length
      ? `${n} ücretleri: ${st.map((s) => `${PRICE_UNIT[s.priceType]} ${formatTL(s.p25)}–${formatTL(s.p75)}`).join(", ")}. HamalBul ilanlarından hesaplanmıştır.`
      : `${n} ücretleri ve iller bazında fiyat aralıkları.`,
    alternates: { canonical: `/fiyat-rehberi/${kategori}` },
    robots: st.length ? undefined : { index: false, follow: true },
  };
}

export default async function CategoryPrices({ params }: { params: P }) {
  const { kategori } = await params;
  if (!valid(kategori)) notFound();
  const n = categoryName(kategori);
  const [overall, cities] = await Promise.all([getPriceStats(kategori), getCityStats(kategori)]);
  return (
    <div className="wrap page">
      <nav className="crumbs"><Link href="/">Ana sayfa</Link><span aria-hidden>›</span><Link href="/fiyat-rehberi">Fiyat rehberi</Link><span aria-hidden>›</span><span>{n}</span></nav>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="seo-intro">
          <h1 className="page-title" style={{ marginBottom: 8 }}>{n} fiyatları</h1>
          {overall.length ? (
            <>
              <p>HamalBul&apos;da son 12 ayda verilen {n.toLocaleLowerCase("tr-TR")} ilanlarına göre Türkiye genelinde ücretler:</p>
              <ul>
                {overall.map((s) => (
                  <li key={s.priceType}><strong>{PRICE_UNIT[s.priceType]}:</strong> <span className="num">{formatTL(s.p25)} – {formatTL(s.p75)}</span> (ortanca <span className="num">{formatTL(s.median)}</span>, {s.count} ilan)</li>
                ))}
              </ul>
            </>
          ) : (
            <p>Bu kategoride henüz güvenilir bir fiyat aralığı hesaplamaya yetecek ({MIN_SAMPLE}+) ücretli ilan yok.</p>
          )}
          <p className="small muted">Fiyatlar işin büyüklüğüne, malzemeye ve bölgeye göre değişir. Kesin fiyat için ücretsiz ilan verip ustalardan teklif alabilirsiniz.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href="/ilan/ver" className="btn btn-primary btn-sm">İlan ver, teklif al</Link>
            <Link href={`/hizmet/${kategori}`} className="btn btn-sm">{n} ilanları</Link>
          </div>
        </div>
      </section>
      {cities.length > 0 && (
        <section className="box">
          <div className="box-h"><h2>İllere göre {n.toLocaleLowerCase("tr-TR")} ücretleri</h2></div>
          <table className="table">
            <thead><tr><th>İl</th><th>Ücret aralığı</th><th className="hide-sm">Ortanca</th></tr></thead>
            <tbody>
              {cities.map((c) => (
                <tr key={c.city}>
                  <td><Link href={`/hizmet/${kategori}/${slugify(c.city)}`}>{c.city}</Link></td>
                  <td>{c.stats.map((s) => <div key={s.priceType} className="num">{formatTL(s.p25)} – {formatTL(s.p75)} <span className="muted small">{PRICE_UNIT[s.priceType]}</span></div>)}</td>
                  <td className="hide-sm">{c.stats.map((s) => <div key={s.priceType} className="num small">{formatTL(s.median)} <span className="muted">({s.count})</span></div>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
