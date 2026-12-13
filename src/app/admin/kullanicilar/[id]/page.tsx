import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { accountKind } from "@/lib/users";
import { adminSetUserBan, adminVerifyEmail, adminSetAdmin, adminDeleteUser, adminVerifyCompany } from "@/app/actions/admin";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";
import { AdminUserForm } from "@/components/forms/AdminUserForm";

const STATUS = { ACTIVE: ["Yayında", "tag-svc"], PASSIVE: ["Pasif", "tag-muted"], REMOVED: ["Kaldırıldı", "tag-danger"] } as const;

export default async function AdminUser({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  if (id.length > 40) notFound();
  const u = await db.user.findUnique({
    where: { id },
    include: {
      listings: { orderBy: { createdAt: "desc" }, take: 100, select: { id: true, title: true, status: true, createdAt: true, expiresAt: true } },
      _count: { select: { reviewsReceived: true, reports: true, messages: true } },
    },
  });
  if (!u) notFound();
  const logs = await db.adminLog.findMany({ where: { targetType: "user", targetId: id }, orderBy: { createdAt: "desc" }, take: 20 });
  const self = u.id === me.id;

  return (
    <>
      <nav className="crumbs"><Link href="/admin/kullanicilar">Kullanıcılar</Link><span aria-hidden>›</span><span>{u.name}</span></nav>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>{u.name}</h1>
          <div className="small muted">
            {u.email} · {accountKind(u)}{u.companyName ? ` (${u.companyName})` : ""} · Kayıt: {formatShortDate(u.createdAt)}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            {u.isAdmin && <span className="tag tag-job">Yönetici</span>}
            {u.bannedAt ? <span className="tag tag-danger">Engelli</span> : <span className="tag tag-svc">Aktif</span>}
            {!u.emailVerifiedAt && <span className="tag tag-muted">E-posta doğrulanmadı</span>}
            {u.companyVerifiedAt && <span className="verified">✓ Doğrulanmış firma</span>}
          </div>
        </div>
        <Link href={`/kullanici/${u.id}`} className="btn btn-sm">Herkese açık profil ›</Link>
      </div>

      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Bilgileri düzenle</h2></div>
        <AdminUserForm userId={u.id} initial={{ name: u.name, phone: u.phone ? `0${u.phone}` : "", city: u.city ?? "İstanbul", bio: u.bio ?? "" }} />
      </section>

      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Hesap işlemleri</h2></div>
        <div className="box-b" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {!u.emailVerifiedAt && (
            <form action={adminVerifyEmail}><input type="hidden" name="id" value={u.id} /><SubmitButton className="btn btn-sm">E-postayı doğrulanmış say</SubmitButton></form>
          )}
          {!self && !u.bannedAt && (
            <form action={adminSetAdmin}>
              <input type="hidden" name="id" value={u.id} /><input type="hidden" name="admin" value={u.isAdmin ? "0" : "1"} />
              {u.isAdmin
                ? <ConfirmSubmit message="Yönetici yetkisini kaldır" confirmLabel="Evet, yetkiyi kaldır" className="btn btn-sm">Yönetici yetkisini kaldır</ConfirmSubmit>
                : <ConfirmSubmit message="Yönetici yap" confirmLabel="Evet, yönetici yap" className="btn btn-sm">Yönetici yap</ConfirmSubmit>}
            </form>
          )}
          {u.isCompany && (
            <form action={adminVerifyCompany}>
              <input type="hidden" name="id" value={u.id} /><input type="hidden" name="verify" value={u.companyVerifiedAt ? "0" : "1"} />
              <SubmitButton className="btn btn-sm">{u.companyVerifiedAt ? "Firma onayını kaldır" : "Firmayı doğrula"}</SubmitButton>
            </form>
          )}
          {!self && !u.isAdmin && (
            <>
              <form action={adminSetUserBan}>
                <input type="hidden" name="id" value={u.id} /><input type="hidden" name="ban" value={u.bannedAt ? "0" : "1"} />
                {u.bannedAt
                  ? <SubmitButton className="btn btn-sm">Engeli kaldır</SubmitButton>
                  : <ConfirmSubmit message="Kullanıcıyı engelle" confirmLabel="Evet, engelle">Engelle</ConfirmSubmit>}
              </form>
              <form action={adminDeleteUser}>
                <input type="hidden" name="id" value={u.id} />
                <ConfirmSubmit message="Hesabı ve tüm verilerini kalıcı olarak sil" confirmLabel="Kalıcı silinsin mi? Evet">Hesabı kalıcı sil</ConfirmSubmit>
              </form>
            </>
          )}
          {self && <span className="small muted">Kendi hesabınızın yetkisini kaldıramaz, kendinizi engelleyemez ya da silemezsiniz.</span>}
          {!self && u.isAdmin && <span className="small muted">Yöneticiler engellenemez ve silinemez; önce yönetici yetkisini kaldırın.</span>}
        </div>
        <div className="box-b small muted" style={{ borderTop: "1px solid var(--line-2)" }}>
          {u._count.messages} mesaj · {u._count.reviewsReceived} değerlendirme aldı · {u._count.reports} şikayet gönderdi
        </div>
      </section>

      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>İlanları ({u.listings.length})</h2></div>
        {u.listings.length === 0 ? <div className="empty">İlanı yok.</div> : (
          <table className="table">
            <thead><tr><th>İlan</th><th className="hide-sm">Tarih</th><th>Durum</th><th /></tr></thead>
            <tbody>
              {u.listings.map((l) => (
                <tr key={l.id}>
                  <td><Link href={`/ilan/${l.id}`}>#{l.id} {l.title}</Link></td>
                  <td className="hide-sm">{formatShortDate(l.createdAt)}</td>
                  <td>{l.status === "ACTIVE" && l.expiresAt < new Date() ? <span className="tag tag-muted">Süresi doldu</span> : <span className={`tag ${STATUS[l.status][1]}`}>{STATUS[l.status][0]}</span>}</td>
                  <td><div className="actions"><Link href={`/ilan/${l.id}/duzenle`} className="btn btn-sm">Düzenle</Link></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="box">
        <div className="box-h"><h2>Bu kullanıcıyla ilgili yönetici işlemleri</h2><Link href="/admin/kayitlar" className="small">Tüm kayıtlar ›</Link></div>
        {logs.length === 0 ? <div className="empty">Kayıt yok.</div> : (
          <table className="table"><tbody>
            {logs.map((g) => <tr key={g.id}><td className="small">{formatDateTime(g.createdAt)}</td><td>{g.adminName}</td><td className="mono small">{g.action}</td><td className="small muted">{g.detail}</td></tr>)}
          </tbody></table>
        )}
      </section>
    </>
  );
}
