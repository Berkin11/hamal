import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { imageUrl } from "@/lib/storage";
import { categoryName, PRICE_TYPES, ROLE_LABEL } from "@/lib/constants";
import { formatDate, formatPrice, formatWorkDate, maskPhone, memberSince } from "@/lib/format";
import { userRating } from "@/lib/queries";
import { toggleFavoriteAction, setListingStatusAction } from "@/app/actions/listings";
import { adminSetListingStatus } from "@/app/actions/admin";
import { Gallery } from "@/components/Gallery";
import { TypeTag } from "@/components/TypeTag";
import { Stars } from "@/components/Stars";
import { Avatar } from "@/components/Avatar";
import { ListingThumb } from "@/components/ListingThumb";
import { MessageBox, PhoneReveal, ReportForm } from "@/components/ListingActions";
import { SubmitButton } from "@/components/SubmitButton";

type Params = Promise<{ id: string }>;

async function load(raw: string) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0 || id > 2_000_000_000) return null;
  return db.listing.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      owner: { select: { id: true, name: true, role: true, city: true, createdAt: true, bannedAt: true, phone: true } },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const l = await load((await params).id);
  if (!l || l.status !== "ACTIVE" || l.owner.bannedAt) return { title: "İlan bulunamadı", robots: { index: false } };
  return { title: l.title, description: l.description.slice(0, 155) };
}

export default async function ListingPage({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id: raw }, sp] = await Promise.all([params, searchParams]);
  const [l, me] = await Promise.all([load(raw), getCurrentUser()]);
  if (!l) notFound();
  const isOwner = me?.id === l.ownerId;
  const isPublic = l.status === "ACTIVE" && !l.owner.bannedAt;
  if (!isPublic && !isOwner && !me?.isAdmin) notFound();

  if (!isOwner && isPublic) {
    db.listing.update({ where: { id: l.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});
  }

  const [rating, fav, conv, ownerActiveCount] = await Promise.all([
    userRating(l.ownerId),
    me ? db.favorite.findUnique({ where: { userId_listingId: { userId: me.id, listingId: l.id } } }) : null,
    me && !isOwner ? db.conversation.findUnique({ where: { listingId_starterId: { listingId: l.id, starterId: me.id } }, select: { id: true } }) : null,
    db.listing.count({ where: { ownerId: l.ownerId, status: "ACTIVE" } }),
  ]);

  const isJob = l.type === "JOB";
  const canMessageRole = isJob ? "WORKER" : "EMPLOYER";
  const yn = (b: boolean | null, y: string, n: string) => (b === true ? y : b === false ? n : null);
  const facts: [string, React.ReactNode][] = [
    ["İlan no", <span key="n" className="mono">#{l.id}</span>],
    ["İlan tarihi", formatDate(l.createdAt)],
    ["İlan tipi", <TypeTag key="t" type={l.type} />],
    ["Kategori", <Link key="k" href={`/ilanlar?tip=${isJob ? "is" : "hamal"}&kategori=${l.category}`}>{categoryName(l.category)}</Link>],
    ["Ücret tipi", PRICE_TYPES[l.priceType]],
  ];
  if (isJob) {
    if (l.workDate) facts.push(["İş tarihi", formatWorkDate(l.workDate)]);
    if (l.workersNeeded) facts.push(["Gereken kişi", `${l.workersNeeded} kişi`]);
    if (l.floor != null) facts.push(["Kat", l.floor === 0 ? "Zemin" : l.floor < 0 ? `Bodrum (${l.floor})` : `${l.floor}. kat`]);
    const el = yn(l.hasElevator, "Var", "Yok");
    if (el) facts.push(["Asansör", el]);
  } else {
    if (l.experience != null) facts.push(["Deneyim", `${l.experience} yıl`]);
    const v = yn(l.hasVehicle, "Araçlı", "Araçsız");
    if (v) facts.push(["Araç", v]);
    if (l.availability) facts.push(["Müsaitlik", l.availability]);
  }
  facts.push(["Görüntülenme", <span key="v" className="num">{l.viewCount}</span>]);

  return (
    <div className="wrap page">
      <nav className="crumbs" aria-label="Konum">
        <Link href="/">Ana sayfa</Link><span aria-hidden>›</span>
        <Link href={`/ilanlar?tip=${isJob ? "is" : "hamal"}`}>{isJob ? "İş ilanları" : "Usta & hamal ilanları"}</Link><span aria-hidden>›</span>
        <Link href={`/ilanlar?tip=${isJob ? "is" : "hamal"}&kategori=${l.category}`}>{categoryName(l.category)}</Link><span aria-hidden>›</span>
        <Link href={`/ilanlar?tip=${isJob ? "is" : "hamal"}&il=${encodeURIComponent(l.city)}`}>{l.city}</Link>
      </nav>

      {sp.yeni && <div className="alert alert-ok" role="status">İlanınız yayınlandı.</div>}
      {sp.guncellendi && <div className="alert alert-ok" role="status">İlanınız güncellendi.</div>}
      {l.status === "PASSIVE" && <div className="alert alert-info">Bu ilan yayında değil (pasif). Yalnızca siz görebilirsiniz.</div>}
      {l.status === "REMOVED" && <div className="alert alert-error">Bu ilan kurallara aykırı bulunduğu için yönetici tarafından yayından kaldırıldı.</div>}
      {l.owner.bannedAt && <div className="alert alert-error">İlan sahibi askıya alınmış.</div>}

      <article className="box">
        <header className="ad-head">
          <h1>{l.title}</h1>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            {isOwner ? (
              <>
                <Link href={`/ilan/${l.id}/duzenle`} className="btn btn-sm">Düzenle</Link>
                {l.status !== "REMOVED" && (
                  <form action={setListingStatusAction}>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="status" value={l.status === "ACTIVE" ? "PASSIVE" : "ACTIVE"} />
                    <SubmitButton className="btn btn-sm">{l.status === "ACTIVE" ? "Yayından kaldır" : "Yayına al"}</SubmitButton>
                  </form>
                )}
              </>
            ) : me ? (
              <form action={toggleFavoriteAction}>
                <input type="hidden" name="id" value={l.id} />
                <SubmitButton className="btn btn-sm" aria-pressed={!!fav}>{fav ? "★ Favorilerde" : "☆ Favorilere ekle"}</SubmitButton>
              </form>
            ) : null}
            {me?.isAdmin && !isOwner && (
              <form action={adminSetListingStatus}>
                <input type="hidden" name="id" value={l.id} />
                <input type="hidden" name="status" value={l.status === "REMOVED" ? "ACTIVE" : "REMOVED"} />
                <SubmitButton className="btn btn-sm btn-danger">{l.status === "REMOVED" ? "Yönetici: yayına al" : "Yönetici: kaldır"}</SubmitButton>
              </form>
            )}
          </div>
        </header>

        <div className="ad-grid">
          <div className="gallery-wrap" style={{ minWidth: 0 }}>
            {l.images.length ? (
              <Gallery title={l.title} images={l.images.map((i) => ({ full: imageUrl(i.key), thumb: imageUrl(i.key, true) }))} />
            ) : (
              <ListingThumb alt="" label={categoryName(l.category)} />
            )}
          </div>

          <div>
            <div className="ad-price num">{formatPrice(l.priceType, l.price)}</div>
            <div className="ad-loc"><Link href={`/ilanlar?il=${encodeURIComponent(l.city)}`}>{l.city}</Link>{l.district ? <> / {l.district}</> : null}</div>
            <table className="facts"><tbody>
              {facts.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
            </tbody></table>
          </div>

          <aside className="owner" aria-label="İlan sahibi">
            <div className="box" style={{ padding: 12, display: "grid", gap: 10 }}>
              <div className="who">
                <Avatar name={l.owner.name} />
                <div>
                  <Link href={`/kullanici/${l.owner.id}`} className="name">{l.owner.name}</Link>
                  <div className="small muted">{ROLE_LABEL[l.owner.role]} · {memberSince(l.owner.createdAt)}&apos;den beri üye</div>
                </div>
              </div>
              <Stars value={rating.avg} count={rating.count} />
              <Link href={`/kullanici/${l.owner.id}`} className="small">Tüm ilanları ({ownerActiveCount}) ›</Link>

              {l.showPhone && l.owner.phone && isPublic && !isOwner && (
                <div style={{ borderTop: "1px solid var(--line-2)", paddingTop: 10 }}>
                  <div className="small muted" style={{ marginBottom: 4 }}>Cep telefonu</div>
                  {me ? <PhoneReveal listingId={l.id} masked={maskPhone(l.owner.phone)} /> : (
                    <Link href={`/giris?next=/ilan/${l.id}`} className="btn btn-sm">Numarayı görmek için giriş yapın</Link>
                  )}
                </div>
              )}
            </div>

            {!isOwner && isPublic && (
              <div className="box" style={{ padding: 12, display: "grid", gap: 8 }}>
                {!me ? (
                  <>
                    <p className="small" style={{ margin: 0 }}>İlan sahibine mesaj göndermek için giriş yapın.</p>
                    <Link href={`/giris?next=/ilan/${l.id}`} className="btn btn-primary btn-block">Giriş yap</Link>
                    <Link href="/kayit" className="btn btn-block">Üye ol</Link>
                  </>
                ) : conv ? (
                  <Link href={`/mesajlar/${conv.id}`} className="btn btn-primary btn-block">Mesajlaşmaya devam et</Link>
                ) : me.role === canMessageRole ? (
                  <MessageBox listingId={l.id} placeholder={isJob ? "Merhaba, bu iş için müsaitim. Detayları konuşabilir miyiz?" : "Merhaba, şu tarihte bir işim var, müsait misiniz?"} />
                ) : (
                  <p className="small muted" style={{ margin: 0 }}>
                    {isJob ? "İş ilanlarına yalnızca usta / hamal hesapları mesaj gönderebilir." : "Hizmet ilanlarına yalnızca işveren hesapları mesaj gönderebilir."}
                  </p>
                )}
              </div>
            )}

            <div className="safety">
              <strong>Güvenliğiniz için:</strong> İş tamamlanmadan ödeme yapmayın, kapora istemeyin/göndermeyin. Kimlik ve banka bilgisi paylaşmayın.{" "}
              <Link href="/guvenli-is">Daha fazla</Link>
            </div>
            {me && !isOwner && isPublic && <ReportForm listingId={l.id} />}
          </aside>
        </div>

        <section className="desc">
          <h2>İlan açıklaması</h2>
          <div className="body">{l.description}</div>
        </section>
      </article>
    </div>
  );
}
