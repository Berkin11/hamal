import Link from "next/link";
import { db } from "@/lib/db";
import { formatDateTime, formatTL } from "@/lib/format";
import { displayName, publicUserSelect } from "@/lib/users";
import { acceptOfferAction, rejectOfferAction, contactOfferAction } from "@/app/actions/jobs";
import { SubmitButton } from "./SubmitButton";
import { Stars } from "./Stars";

const STATUS = { PENDING: ["Bekliyor", "tag-muted"], ACCEPTED: ["Kabul edildi", "tag-svc"], REJECTED: ["Reddedildi", "tag-danger"], WITHDRAWN: ["Geri çekildi", "tag-muted"] } as const;

/** İlan sahibine gelen teklifler (yalnızca ilan sahibi görür) */
export async function OffersPanel({ listingId }: { listingId: number }) {
  const offers = await db.offer.findMany({
    where: { listingId, status: { not: "WITHDRAWN" } },
    orderBy: [{ status: "asc" }, { price: "asc" }],
    include: { worker: { select: { ...publicUserSelect } } },
    take: 100,
  });
  const ids = offers.map((o) => o.workerId);
  const [ratings, jobs] = await Promise.all([
    db.review.groupBy({ by: ["revieweeId"], where: { revieweeId: { in: ids } }, _avg: { rating: true }, _count: true }),
    db.engagement.groupBy({ by: ["workerId"], where: { workerId: { in: ids }, status: "COMPLETED" }, _count: true }),
  ]);
  const rmap = new Map(ratings.map((r) => [r.revieweeId, r]));
  const jmap = new Map(jobs.map((j) => [j.workerId, j._count]));

  return (
    <section className="desc" id="teklifler">
      <h2>Gelen teklifler ({offers.length})</h2>
      {offers.length === 0 ? (
        <p className="muted small" style={{ margin: 0 }}>Henüz teklif gelmedi. Teklifler geldikçe size bildirim gönderilir.</p>
      ) : (
        <table className="table">
          <thead><tr><th>Teklif veren</th><th style={{ textAlign: "right" }}>Tutar</th><th className="hide-sm">Not</th><th>Durum</th><th /></tr></thead>
          <tbody>
            {offers.map((o) => {
              const r = rmap.get(o.workerId);
              return (
                <tr key={o.id}>
                  <td>
                    <Link href={`/kullanici/${o.workerId}`}><strong>{displayName(o.worker)}</strong></Link>
                    {o.worker.companyVerifiedAt && <span className="tag tag-svc" style={{ marginLeft: 4 }}>✓ Firma</span>}
                    <div><Stars value={r?._avg.rating ?? null} count={r?._count ?? 0} /></div>
                    <div className="small muted">{jmap.get(o.workerId) ?? 0} tamamlanmış iş · {formatDateTime(o.updatedAt)}</div>
                  </td>
                  <td className="num" style={{ textAlign: "right", fontWeight: 600, whiteSpace: "nowrap" }}>{formatTL(o.price)}</td>
                  <td className="hide-sm small" style={{ maxWidth: 280, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{o.note}</td>
                  <td><span className={`tag ${STATUS[o.status][1]}`}>{STATUS[o.status][0]}</span></td>
                  <td>
                    <div className="actions">
                      {o.status === "PENDING" && (
                        <>
                          <form action={acceptOfferAction}><input type="hidden" name="id" value={o.id} /><SubmitButton className="btn btn-sm btn-primary">Kabul et</SubmitButton></form>
                          <form action={rejectOfferAction}><input type="hidden" name="id" value={o.id} /><SubmitButton className="btn btn-sm">Reddet</SubmitButton></form>
                        </>
                      )}
                      <form action={contactOfferAction}><input type="hidden" name="id" value={o.id} /><SubmitButton className="btn btn-sm">Mesaj</SubmitButton></form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
