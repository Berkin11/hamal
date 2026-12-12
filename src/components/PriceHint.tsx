import Link from "next/link";
import { getPriceStats, PRICE_UNIT } from "@/lib/prices";
import { formatTL } from "@/lib/format";
import { categoryName } from "@/lib/constants";

/** Kategori (ve il) için son 12 ayın fiyat aralığı; yeterli veri yoksa hiçbir şey göstermez */
export async function PriceHint({ category, city }: { category: string; city?: string }) {
  let stats = city ? await getPriceStats(category, city) : [];
  let scope = city;
  if (!stats.length) {
    stats = await getPriceStats(category);
    scope = undefined;
  }
  if (!stats.length) return null;
  return (
    <div className="pricehint">
      <strong>{categoryName(category)}</strong> için {scope ? `${scope} genelinde` : "Türkiye genelinde"} son 12 ayın ilanlarına göre:
      <ul>
        {stats.map((s) => (
          <li key={s.priceType}>
            {PRICE_UNIT[s.priceType]}: genellikle <strong className="num">{formatTL(s.p25)} – {formatTL(s.p75)}</strong>{" "}
            <span className="muted">(ortanca {formatTL(s.median)}, {s.count} ilan)</span>
          </li>
        ))}
      </ul>
      <Link href={`/fiyat-rehberi/${category}`} className="small">Fiyat rehberi ›</Link>
    </div>
  );
}
