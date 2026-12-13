import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { adminSetListingStatus, adminExtendListing, adminDeleteListing } from "@/app/actions/admin";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";
import { TypeTag } from "@/components/TypeTag";

export default async function AdminListings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80).trim();
  const now = new Date();
  const where: Prisma.ListingWhereInput = q
    ? { OR: [{ title: { contains: q, mode: "insensitive" } }, ...(/^\d{1,9}$/.test(q) ? [{ id: Number(q) }] : [])] }
    : {};
  const items = await db.listing.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { owner: { select: { id: true, name: true } }, _count: { select: { reports: true } } } });
  return (
    <>
      <h1 className="page-title">İlanlar</h1>
      {sp.silindi === "1" && <div className="alert alert-ok" role="status" style={{ marginBottom: 12 }}>İlan kalıcı olarak silindi.</div>}
      <form className="box box-b" style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <label htmlFor="aq" className="sr-only">Ara</label>
        <input id="aq" name="q" className="input" defaultValue={q} placeholder="Başlık veya ilan no" maxLength={80} />
        <button className="btn btn-dark" type="submit">Ara</button>
      </form>
      <div className="box">
        <table className="table">
          <thead><tr><th>İlan</th><th className="hide-sm">Sahibi</th><th className="hide-sm">Tarih</th><th>Durum</th><th /></tr></thead>
          <tbody>
            {items.map((l) => (
              <tr key={l.id}>
                <td><Link href={`/ilan/${l.id}`}>#{l.id} {l.title}</Link><div className="small"><TypeTag type={l.type} /> {l._count.reports > 0 && <span className="tag tag-danger">{l._count.reports} şikayet</span>}</div></td>
                <td className="hide-sm"><Link href={`/admin/kullanicilar/${l.owner.id}`}>{l.owner.name}</Link></td>
                <td className="hide-sm">{formatShortDate(l.createdAt)}</td>
                <td>{l.status === "REMOVED" ? <span className="tag tag-danger">Kaldırıldı</span> : l.status === "PASSIVE" ? <span className="tag tag-muted">Pasif</span> : l.expiresAt < now ? <span className="tag tag-muted">Süresi doldu</span> : <span className="tag tag-svc">Yayında</span>}</td>
                <td>
                  <div className="actions">
                    <Link href={`/ilan/${l.id}/duzenle`} className="btn btn-sm">Düzenle</Link>
                    <form action={adminExtendListing}>
                      <input type="hidden" name="id" value={l.id} />
                      <SubmitButton className="btn btn-sm" title="Yayın süresini bugünden itibaren 30 gün yap">+30 gün</SubmitButton>
                    </form>
                    <form action={adminSetListingStatus}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="status" value={l.status === "REMOVED" ? "ACTIVE" : "REMOVED"} />
                      <SubmitButton className={`btn btn-sm ${l.status === "REMOVED" ? "" : "btn-danger"}`}>{l.status === "REMOVED" ? "Yayına al" : "Kaldır"}</SubmitButton>
                    </form>
                    <form action={adminDeleteListing}>
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmSubmit message="Kalıcı sil" confirmLabel="Kalıcı silinsin mi?">Sil</ConfirmSubmit>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
