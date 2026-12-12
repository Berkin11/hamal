import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_GROUPS } from "@/lib/constants";
import { getAllCategoryStats, MIN_SAMPLE, PRICE_UNIT } from "@/lib/prices";
import { formatTL } from "@/lib/format";

export const metadata: Metadata = {
  title: "Fiyat Rehberi — Boya Badana, Taşıma, Tadilat Ücretleri",
  description: "Ev taşıma, hamal, boya badana, parke, seramik ve tadilat işleri için HamalBul ilanlarından hesaplanan güncel ücret aralıkları.",
  alternates: { canonical: "/fiyat-rehberi" },
};

export default async function PriceGuide() {
  const all = await getAllCategoryStats();
  const year = new Date().getFullYear();
  return (
    <div className="wrap page">
      <nav className="crumbs"><Link href="/">Ana sayfa</Link><span aria-hidden>›</span><span>Fiyat rehberi</span></nav>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="seo-intro">
          <h1 className="page-title" style={{ marginBottom: 8 }}>{year} usta ve hamal ücretleri</h1>
          <p>Aşağıdaki aralıklar HamalBul&apos;da son 12 ayda verilen ilanlardaki ücretlerden hesaplanır. Her kategori için ilanların ortadaki yarısının düştüğü aralık (alt çeyrek – üst çeyrek) ve ortanca değer gösterilir.</p>
          <p className="small muted">Bir kategoride {MIN_SAMPLE}&apos;ten az ilan varsa yanıltıcı olmaması için rakam gösterilmez. Ücretler işin kapsamına, malzemeye, kata ve bölgeye göre değişir; kesin fiyat için ilan verip teklif alın.</p>
        </div>
      </section>
      {CATEGORY_GROUPS.map((g) => (
        <section key={g.id} className="box" style={{ marginBottom: 16 }}>
          <div className="box-h"><h2>{g.name}</h2></div>
          <table className="table">
            <thead><tr><th>Hizmet</th><th>Ücret aralığı</th><th className="hide-sm">Ortanca</th></tr></thead>
            <tbody>
              {g.items.map((c) => {
                const st = all[c.slug] ?? [];
                return (
                  <tr key={c.slug}>
                    <td><Link href={`/fiyat-rehberi/${c.slug}`}>{c.name}</Link></td>
                    <td>
                      {st.length ? st.map((s) => (
                        <div key={s.priceType} className="num">{formatTL(s.p25)} – {formatTL(s.p75)} <span className="muted small">{PRICE_UNIT[s.priceType]}</span></div>
                      )) : <span className="muted small">Yeterli veri yok</span>}
                    </td>
                    <td className="hide-sm">
                      {st.map((s) => <div key={s.priceType} className="num small">{formatTL(s.median)} <span className="muted">({s.count} ilan)</span></div>)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
