import Link from "next/link";
import { ListingThumb } from "./ListingThumb";
import { TypeTag } from "./TypeTag";
import { categoryName } from "@/lib/constants";
import { formatPrice, formatShortDate } from "@/lib/format";
import type { SearchItem as ListingCard } from "@/lib/queries";

export function ListingTable({ items, showType = true }: { items: ListingCard[]; showType?: boolean }) {
  return (
    <table className="rtable">
      <thead>
        <tr>
          <th className="c-img"><span className="sr-only">Fotoğraf</span></th>
          <th>İlan başlığı</th>
          <th style={{ textAlign: "right" }}>Ücret</th>
          <th>Tarih</th>
          <th>İl / İlçe</th>
        </tr>
      </thead>
      <tbody>
        {items.map((l) => (
          <tr key={l.id}>
            <td className="c-img">
              <Link href={`/ilan/${l.id}`} tabIndex={-1} aria-hidden="true">
                <ListingThumb imageKey={l.images[0]?.key} alt="" label={categoryName(l.category)} />
              </Link>
            </td>
            <td className="c-title">
              <Link href={`/ilan/${l.id}`}>{l.title}</Link>
              <div className="meta">
                {showType && <TypeTag type={l.type} />}
                <span>{categoryName(l.category)}</span>
                {l.type === "JOB" && l.workersNeeded ? <span>· {l.workersNeeded} kişi</span> : null}
                {l.type === "SERVICE" && l.hasVehicle ? <span>· Araçlı</span> : null}
                {l.type === "JOB" && l.acceptsOffers ? <span className="tag tag-muted">Teklif alıyor</span> : null}
                {l.distance != null && Number.isFinite(l.distance) ? <span>· ~{l.distance < 1 ? "1" : Math.round(l.distance)} km</span> : null}
              </div>
            </td>
            <td className="c-price num">{formatPrice(l.priceType, l.price, l.acceptsOffers)}</td>
            <td className="c-date">{formatShortDate(l.createdAt)}</td>
            <td className="c-loc">{l.city}{l.district ? <><br /><span className="muted">{l.district}</span></> : null}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ListingTiles({ items }: { items: ListingCard[] }) {
  return (
    <div className="tiles">
      {items.map((l) => (
        <Link key={l.id} href={`/ilan/${l.id}`} className="tile">
          <ListingThumb imageKey={l.images[0]?.key} alt="" label={categoryName(l.category)} />
          <span className="tile-t">{l.title}</span>
          <span className="tile-p num">{formatPrice(l.priceType, l.price, l.acceptsOffers)}</span>
          <span className="tile-m">{l.city}{l.district ? ` / ${l.district}` : ""}</span>
        </Link>
      ))}
    </div>
  );
}
