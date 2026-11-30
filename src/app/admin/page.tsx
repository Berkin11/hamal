import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { REPORT_REASONS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { adminSetReportStatus, adminSetListingStatus } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = sp.durum === "kapali" ? { not: "OPEN" as const } : ("OPEN" as const);
  const dayAgo = new Date(Date.now() - 86400_000);
  const [users, listings, newUsers, newListings, reports] = await Promise.all([
    db.user.count(), db.listing.count({ where: { status: "ACTIVE" } }),
    db.user.count({ where: { createdAt: { gt: dayAgo } } }), db.listing.count({ where: { createdAt: { gt: dayAgo } } }),
    db.report.findMany({
      where: { status }, orderBy: { createdAt: "desc" }, take: 100,
      include: { listing: { select: { id: true, title: true, status: true, owner: { select: { id: true, name: true } } } }, reporter: { select: { id: true, name: true } } },
    }),
  ]);
  const reason = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;
  return (
    <>
      <h1 className="page-title">Yönetim paneli</h1>
      <div className="stat">
        <div><strong className="num">{users}</strong><span>Kullanıcı</span></div>
        <div><strong className="num">{listings}</strong><span>Yayındaki ilan</span></div>
        <div><strong className="num">{newUsers}</strong><span>Son 24 saat üye</span></div>
        <div><strong className="num">{newListings}</strong><span>Son 24 saat ilan</span></div>
      </div>
      <section className="box">
        <div className="box-h">
          <h2>Şikayetler</h2>
          <span className="small"><Link href="/admin">Açık</Link> · <Link href="/admin?durum=kapali">Kapanmış</Link></span>
        </div>
        {reports.length === 0 ? <div className="empty">Şikayet yok.</div> : (
          <table className="table">
            <thead><tr><th>İlan</th><th>Neden</th><th className="hide-sm">Şikayet eden</th><th className="hide-sm">Tarih</th><th /></tr></thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/ilan/${r.listing.id}`}>#{r.listing.id} {r.listing.title}</Link>
                    <div className="small muted">Sahibi: <Link href={`/kullanici/${r.listing.owner.id}`}>{r.listing.owner.name}</Link> · {r.listing.status}</div>
                  </td>
                  <td>{reason(r.reason)}{r.details && <div className="small muted" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.details}</div>}</td>
                  <td className="hide-sm"><Link href={`/kullanici/${r.reporter.id}`}>{r.reporter.name}</Link></td>
                  <td className="hide-sm small">{formatDateTime(r.createdAt)}</td>
                  <td>
                    <div className="actions">
                      {r.status === "OPEN" ? (
                        <>
                          {r.listing.status !== "REMOVED" && (
                            <form action={adminSetListingStatus}>
                              <input type="hidden" name="id" value={r.listing.id} /><input type="hidden" name="status" value="REMOVED" />
                              <SubmitButton className="btn btn-sm btn-danger">İlanı kaldır</SubmitButton>
                            </form>
                          )}
                          <form action={adminSetReportStatus}>
                            <input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="DISMISSED" />
                            <SubmitButton className="btn btn-sm">Reddet</SubmitButton>
                          </form>
                        </>
                      ) : (
                        <form action={adminSetReportStatus}>
                          <input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="OPEN" />
                          <SubmitButton className="btn btn-sm">Yeniden aç</SubmitButton>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
