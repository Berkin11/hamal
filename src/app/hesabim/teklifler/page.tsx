import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatShortDate, formatTL } from "@/lib/format";
import { withdrawOfferAction } from "@/app/actions/jobs";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Tekliflerim" };

const STATUS = { PENDING: ["Bekliyor", "tag-muted"], ACCEPTED: ["Kabul edildi", "tag-svc"], REJECTED: ["Reddedildi", "tag-danger"], WITHDRAWN: ["Geri çekildi", "tag-muted"] } as const;

export default async function MyOffers() {
  const me = await requireUser();
  const offers = await db.offer.findMany({
    where: { workerId: me.id },
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: { listing: { select: { id: true, title: true, city: true, district: true } } },
  });
  return (
    <>
      <h1 className="page-title">Verdiğim teklifler</h1>
      <div className="box">
        {offers.length === 0 ? (
          <div className="empty"><strong>Henüz teklif vermediniz</strong><Link href="/ilanlar?tip=is">Teklif alan iş ilanlarına göz atın</Link></div>
        ) : (
          <table className="table">
            <thead><tr><th>İlan</th><th style={{ textAlign: "right" }}>Teklif</th><th className="hide-sm">Tarih</th><th>Durum</th><th /></tr></thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/ilan/${o.listing.id}`}>{o.listing.title}</Link><div className="small muted">{o.listing.city}{o.listing.district ? ` / ${o.listing.district}` : ""}</div></td>
                  <td className="num" style={{ textAlign: "right", fontWeight: 600 }}>{formatTL(o.price)}</td>
                  <td className="hide-sm">{formatShortDate(o.updatedAt)}</td>
                  <td><span className={`tag ${STATUS[o.status][1]}`}>{STATUS[o.status][0]}</span></td>
                  <td>
                    {o.status === "PENDING" && (
                      <form action={withdrawOfferAction} className="actions"><input type="hidden" name="id" value={o.id} /><SubmitButton className="btn btn-sm">Geri çek</SubmitButton></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
