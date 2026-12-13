import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

const LABEL: Record<string, string> = {
  "listing.remove": "İlanı kaldırdı", "listing.restore": "İlanı yayına aldı", "listing.extend": "İlan süresini uzattı",
  "listing.delete": "İlanı kalıcı sildi", "listing.edit": "İlanı düzenledi",
  "report.resolved": "Şikayeti kapattı", "report.dismissed": "Şikayeti reddetti", "report.open": "Şikayeti yeniden açtı",
  "user.ban": "Kullanıcıyı engelledi", "user.unban": "Engeli kaldırdı", "user.update": "Kullanıcıyı düzenledi",
  "user.verify_email": "E-postayı doğruladı", "user.make_admin": "Yönetici yaptı", "user.remove_admin": "Yönetici yetkisini aldı",
  "user.delete": "Hesabı sildi", "company.verify": "Firmayı doğruladı", "company.unverify": "Firma onayını kaldırdı",
};

export default async function AdminLogs({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = Math.min(200, Math.max(1, Number(sp.sayfa) || 1));
  const logs = await db.adminLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * 100, take: 101 });
  const hasNext = logs.length > 100;
  const target = (t: string, id: string) =>
    t === "listing" ? <Link href={`/ilan/${id}`}>İlan #{id}</Link> : t === "user" ? <Link href={`/admin/kullanicilar/${id}`}>Kullanıcı</Link> : <span>Şikayet</span>;
  return (
    <>
      <h1 className="page-title">İşlem kaydı</h1>
      <p className="small muted" style={{ marginTop: -6 }}>Yöneticilerin yaptığı tüm işlemler. Silinen kullanıcı ve ilanların bağlantıları artık açılmaz ama kayıt durur.</p>
      <div className="box">
        {logs.length === 0 ? <div className="empty">Henüz işlem yok.</div> : (
          <table className="table">
            <thead><tr><th>Zaman</th><th>Yönetici</th><th>İşlem</th><th className="hide-sm">Hedef</th><th className="hide-sm">Ayrıntı</th></tr></thead>
            <tbody>
              {logs.slice(0, 100).map((g) => (
                <tr key={g.id}>
                  <td className="small" style={{ whiteSpace: "nowrap" }}>{formatDateTime(g.createdAt)}</td>
                  <td>{g.adminName}</td>
                  <td>{LABEL[g.action] ?? g.action}</td>
                  <td className="hide-sm">{target(g.targetType, g.targetId)}</td>
                  <td className="hide-sm small muted" style={{ overflowWrap: "anywhere" }}>{g.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="pager">
        {page > 1 && <Link href={`/admin/kayitlar?sayfa=${page - 1}`}>‹ Yeni kayıtlar</Link>}
        {hasNext && <Link href={`/admin/kayitlar?sayfa=${page + 1}`}>Eski kayıtlar ›</Link>}
      </div>
    </>
  );
}
