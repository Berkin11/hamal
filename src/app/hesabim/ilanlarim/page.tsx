import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatPrice, formatShortDate } from "@/lib/format";
import { setListingStatusAction, deleteListingAction } from "@/app/actions/listings";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";

export const metadata = { title: "İlanlarım" };

const STATUS = { ACTIVE: ["Yayında", "tag-svc"], PASSIVE: ["Pasif", "tag-muted"], REMOVED: ["Kaldırıldı", "tag-danger"] } as const;

export default async function MyListings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const listings = await db.listing.findMany({
    where: { ownerId: me.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, status: true, priceType: true, price: true, createdAt: true, viewCount: true, _count: { select: { conversations: true, favorites: true } } },
  });
  const active = listings.filter((l) => l.status === "ACTIVE").length;
  const views = listings.reduce((a, l) => a + l.viewCount, 0);
  const convs = listings.reduce((a, l) => a + l._count.conversations, 0);

  return (
    <>
      {sp.hosgeldin && (
        <div className="alert alert-ok" role="status">
          Hesabınız doğrulandı, hoş geldiniz {me.name}! {me.role === "EMPLOYER" ? "Usta ya da hamal bulmak için ilk iş ilanınızı verin." : "İş bulmak için hizmet ilanınızı verin ya da iş ilanlarına göz atın."}
        </div>
      )}
      {sp.silindi && <div className="alert alert-ok" role="status">İlan silindi.</div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12 }}>
        <h1 className="page-title" style={{ margin: 0 }}>İlanlarım</h1>
        <Link href="/ilan/ver" className="btn btn-primary">Yeni ilan ver</Link>
      </div>
      <div className="stat">
        <div><strong className="num">{listings.length}</strong><span>Toplam ilan</span></div>
        <div><strong className="num">{active}</strong><span>Yayında</span></div>
        <div><strong className="num">{views}</strong><span>Görüntülenme</span></div>
        <div><strong className="num">{convs}</strong><span>Gelen konuşma</span></div>
      </div>
      <div className="box">
        {listings.length === 0 ? (
          <div className="empty"><strong>Henüz ilanınız yok</strong><Link href="/ilan/ver">İlk ilanınızı verin</Link></div>
        ) : (
          <table className="table">
            <thead><tr><th>İlan</th><th className="hide-sm">Ücret</th><th className="hide-sm">Tarih</th><th>Durum</th><th className="hide-sm">Görüntülenme</th><th><span className="sr-only">İşlemler</span></th></tr></thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.id}>
                  <td><Link href={`/ilan/${l.id}`}>{l.title}</Link><div className="small muted num">#{l.id} · {l._count.conversations} konuşma · {l._count.favorites} favori</div></td>
                  <td className="hide-sm num">{formatPrice(l.priceType, l.price)}</td>
                  <td className="hide-sm">{formatShortDate(l.createdAt)}</td>
                  <td><span className={`tag ${STATUS[l.status][1]}`}>{STATUS[l.status][0]}</span></td>
                  <td className="hide-sm num">{l.viewCount}</td>
                  <td>
                    <div className="actions">
                      <Link href={`/ilan/${l.id}/duzenle`} className="btn btn-sm">Düzenle</Link>
                      {l.status !== "REMOVED" && (
                        <form action={setListingStatusAction}>
                          <input type="hidden" name="id" value={l.id} />
                          <input type="hidden" name="status" value={l.status === "ACTIVE" ? "PASSIVE" : "ACTIVE"} />
                          <SubmitButton className="btn btn-sm">{l.status === "ACTIVE" ? "Pasife al" : "Yayına al"}</SubmitButton>
                        </form>
                      )}
                      <form action={deleteListingAction}>
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmSubmit message="İlan ve ilana ait mesajlar kalıcı olarak silinecek. Emin misiniz?">Sil</ConfirmSubmit>
                      </form>
                    </div>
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
