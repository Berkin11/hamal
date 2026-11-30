import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { adminSetListingStatus } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";
import { TypeTag } from "@/components/TypeTag";

export default async function AdminListings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const q = ((await searchParams).q ?? "").slice(0, 80).trim();
  const where: Prisma.ListingWhereInput = q
    ? { OR: [{ title: { contains: q, mode: "insensitive" } }, ...(/^\d{1,9}$/.test(q) ? [{ id: Number(q) }] : [])] }
    : {};
  const items = await db.listing.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { owner: { select: { id: true, name: true } }, _count: { select: { reports: true } } } });
  return (
    <>
      <h1 className="page-title">İlanlar</h1>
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
                <td className="hide-sm"><Link href={`/kullanici/${l.owner.id}`}>{l.owner.name}</Link></td>
                <td className="hide-sm">{formatShortDate(l.createdAt)}</td>
                <td>{l.status}</td>
                <td>
                  <form action={adminSetListingStatus} className="actions">
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="status" value={l.status === "REMOVED" ? "ACTIVE" : "REMOVED"} />
                    <SubmitButton className={`btn btn-sm ${l.status === "REMOVED" ? "" : "btn-danger"}`}>{l.status === "REMOVED" ? "Yayına al" : "Kaldır"}</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
