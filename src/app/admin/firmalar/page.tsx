import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { isValidTckn, isValidVkn } from "@/lib/users";
import { adminVerifyCompany } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export default async function AdminCompanies() {
  await requireAdmin();
  const list = await db.user.findMany({
    where: { isCompany: true },
    orderBy: [{ companyVerifiedAt: { sort: "asc", nulls: "first" } }, { updatedAt: "desc" }],
    take: 200,
    select: { id: true, name: true, email: true, companyName: true, taxNumber: true, teamSize: true, companyVerifiedAt: true, updatedAt: true },
  });
  return (
    <>
      <h1 className="page-title">Firma onayları</h1>
      <p className="small muted" style={{ marginTop: -6 }}>
        Vergi numarasını Gelir İdaresi&apos;nin <a href="https://ivd.gib.gov.tr/" target="_blank" rel="noopener">vergi levhası sorgulama</a> ekranından kontrol edip firma adıyla eşleşiyorsa onaylayın. Numaranın biçimi (kontrol hanesi) otomatik doğrulanır, ancak gerçekten o firmaya ait olduğu doğrulanmaz.
      </p>
      <div className="box">
        {list.length === 0 ? <div className="empty">Firma hesabı yok.</div> : (
          <table className="table">
            <thead><tr><th>Firma</th><th>Vergi no</th><th className="hide-sm">Güncellendi</th><th>Durum</th><th /></tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <td><Link href={`/kullanici/${u.id}`}>{u.companyName ?? "—"}</Link><div className="small muted">{u.name} · {u.email}{u.teamSize ? ` · ${u.teamSize} kişi` : ""}</div></td>
                  <td className="mono small">
                    {u.taxNumber ?? <span className="muted">girilmedi</span>}
                    {u.taxNumber && <div className="small muted">{isValidVkn(u.taxNumber) ? "VKN biçimi geçerli" : isValidTckn(u.taxNumber) ? "TCKN biçimi geçerli" : "Geçersiz biçim"}</div>}
                  </td>
                  <td className="hide-sm">{formatShortDate(u.updatedAt)}</td>
                  <td>{u.companyVerifiedAt ? <span className="verified">✓ Doğrulandı</span> : <span className="tag tag-muted">Bekliyor</span>}</td>
                  <td>
                    <form action={adminVerifyCompany} className="actions">
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="verify" value={u.companyVerifiedAt ? "0" : "1"} />
                      <SubmitButton className={`btn btn-sm ${u.companyVerifiedAt ? "" : "btn-primary"}`} disabled={!u.companyVerifiedAt && !u.taxNumber}>
                        {u.companyVerifiedAt ? "Onayı kaldır" : "Onayla"}
                      </SubmitButton>
                    </form>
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
