import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatShortDate, formatTL } from "@/lib/format";
import { displayName } from "@/lib/users";
import { completeJobAction, cancelJobAction } from "@/app/actions/jobs";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";

export const metadata = { title: "İşlerim" };

const STATUS = { AGREED: ["Anlaşıldı", "tag-job"], COMPLETED: ["Tamamlandı", "tag-svc"], CANCELLED: ["İptal", "tag-muted"] } as const;
const userSel = { select: { id: true, name: true, isCompany: true, companyName: true } };

export default async function Jobs() {
  const me = await requireUser();
  const jobs = await db.engagement.findMany({
    where: { OR: [{ employerId: me.id }, { workerId: me.id }] },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      listing: { select: { id: true, title: true } },
      employer: userSel,
      worker: userSel,
      reviews: { where: { reviewerId: me.id }, select: { id: true } },
    },
  });
  return (
    <>
      <h1 className="page-title">İşlerim</h1>
      <p className="small muted" style={{ marginTop: -6 }}>
        Mesajlaşmada &quot;Anlaştık&quot; dediğiniz ya da teklifini kabul ettiğiniz işler burada listelenir. İş bitince işveren &quot;Tamamlandı&quot; olarak işaretler; ardından iki taraf da birbirini değerlendirebilir.
      </p>
      <div className="box">
        {jobs.length === 0 ? (
          <div className="empty"><strong>Henüz anlaşmanız yok</strong><Link href="/ilanlar">İlanlara göz atın</Link></div>
        ) : (
          <table className="table">
            <thead><tr><th>İş</th><th>Karşı taraf</th><th className="hide-sm">Tutar</th><th>Durum</th><th /></tr></thead>
            <tbody>
              {jobs.map((j) => {
                const iEmployer = j.employerId === me.id;
                const other = iEmployer ? j.worker : j.employer;
                return (
                  <tr key={j.id}>
                    <td><Link href={`/ilan/${j.listing.id}`}>{j.listing.title}</Link><div className="small muted">{iEmployer ? "İşveren sizsiniz" : "İşi siz yapıyorsunuz"} · {formatShortDate(j.createdAt)}</div></td>
                    <td><Link href={`/kullanici/${other.id}`}>{displayName(other)}</Link></td>
                    <td className="hide-sm num">{j.price != null ? formatTL(j.price) : "—"}</td>
                    <td><span className={`tag ${STATUS[j.status][1]}`}>{STATUS[j.status][0]}</span></td>
                    <td>
                      <div className="actions">
                        {j.status === "AGREED" && iEmployer && (
                          <form action={completeJobAction}><input type="hidden" name="id" value={j.id} /><SubmitButton className="btn btn-sm btn-primary">Tamamlandı</SubmitButton></form>
                        )}
                        {j.status === "AGREED" && (
                          <form action={cancelJobAction}><input type="hidden" name="id" value={j.id} /><ConfirmSubmit message="Anlaşmayı iptal et" confirmLabel="Evet, iptal et">İptal</ConfirmSubmit></form>
                        )}
                        {j.status === "COMPLETED" && (j.reviews.length ? <span className="small muted">Değerlendirdiniz</span> : (
                          <Link href={`/kullanici/${other.id}#degerlendir`} className="btn btn-sm btn-primary">Değerlendir</Link>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
