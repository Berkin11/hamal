import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { adminSetUserBan } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80).trim();
  const where: Prisma.UserWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
    : {};
  const users = await db.user.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { _count: { select: { listings: true } } } });
  return (
    <>
      <h1 className="page-title">Kullanıcılar</h1>
      {sp.silindi === "1" && <div className="alert alert-ok" role="status" style={{ marginBottom: 12 }}>Hesap kalıcı olarak silindi.</div>}
      <form className="box box-b" style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <label htmlFor="uq" className="sr-only">Ara</label>
        <input id="uq" name="q" className="input" defaultValue={q} placeholder="Ad veya e-posta" maxLength={80} />
        <button className="btn btn-dark" type="submit">Ara</button>
      </form>
      <div className="box">
        <table className="table">
          <thead><tr><th>Kullanıcı</th><th className="hide-sm">Tür</th><th className="hide-sm">Kayıt</th><th>Durum</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><Link href={`/admin/kullanicilar/${u.id}`}>{u.name}</Link><div className="small muted">{u.email} · {u._count.listings} ilan</div></td>
                <td className="hide-sm">{u.isCompany ? (u.companyVerifiedAt ? "Firma ✓" : "Firma") : "Bireysel"}{u.isAdmin && " · Yönetici"}</td>
                <td className="hide-sm">{formatShortDate(u.createdAt)}</td>
                <td>{u.bannedAt ? <span className="tag tag-danger">Engelli</span> : u.emailVerifiedAt ? <span className="tag tag-svc">Aktif</span> : <span className="tag tag-muted">Doğrulanmadı</span>}</td>
                <td>
                  {!u.isAdmin && u.id !== me.id && (
                    <form action={adminSetUserBan} className="actions">
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="ban" value={u.bannedAt ? "0" : "1"} />
                      <SubmitButton className={`btn btn-sm ${u.bannedAt ? "" : "btn-danger"}`}>{u.bannedAt ? "Engeli kaldır" : "Engelle"}</SubmitButton>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
