import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { listingCardSelect } from "@/lib/queries";
import { ListingTable } from "@/components/ListingTable";

export const metadata = { title: "Favori ilanlarım" };

export default async function Favorites() {
  const me = await requireUser();
  const favs = await db.favorite.findMany({
    where: { userId: me.id, listing: { status: "ACTIVE", owner: { bannedAt: null } } },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { listing: { select: listingCardSelect } },
  });
  return (
    <>
      <h1 className="page-title">Favori ilanlarım</h1>
      <div className="box">
        {favs.length ? <ListingTable items={favs.map((f) => f.listing)} /> : (
          <div className="empty"><strong>Favori ilanınız yok</strong>İlan sayfalarındaki “Favorilere ekle” ile kaydedebilirsiniz. <Link href="/ilanlar">İlanlara göz at</Link></div>
        )}
      </div>
    </>
  );
}
