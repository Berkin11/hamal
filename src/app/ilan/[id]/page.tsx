import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { imageUrl } from "@/lib/storage";
import { categoryName, groupOf, PRICE_TYPES } from "@/lib/constants";
import { daysLeft, formatDate, formatPrice, formatWorkDate, maskPhone, memberSince } from "@/lib/format";
import { isPublicListing, publicWhere } from "@/lib/queries";
import { userStats } from "@/lib/reviews";
import { accountKind, displayName, publicUserSelect } from "@/lib/users";
import { jsonLd, listingJsonLd, siteUrl } from "@/lib/seo";
import { slugify } from "@/lib/locations";
import { toggleFavoriteAction, setListingStatusAction, renewListingAction } from "@/app/actions/listings";
import { adminSetListingStatus, adminExtendListing, adminDeleteListing } from "@/app/actions/admin";
import { withdrawOfferAction } from "@/app/actions/jobs";
import { Gallery } from "@/components/Gallery";
import { TypeTag } from "@/components/TypeTag";
import { Stars } from "@/components/Stars";
import { Avatar } from "@/components/Avatar";
import { ListingThumb } from "@/components/ListingThumb";
import { MessageBox, PhoneReveal, ReportForm } from "@/components/ListingActions";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";
import { OfferForm } from "@/components/OfferForm";
import { OffersPanel } from "@/components/OffersPanel";
import { PriceHint } from "@/components/PriceHint";

type Params = Promise<{ id: string }>;

async function load(raw: string) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0 || id > 2_000_000_000) return null;
  return db.listing.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      owner: { select: { ...publicUserSelect, bannedAt: true, phone: true } },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const l = await load((await params).id);
  if (!l || !isPublicListing(l)) return { title: "İlan bulunamadı", robots: { index: false } };
  const place = l.district ? `${l.district}, ${l.city}` : l.city;
  const desc = `${categoryName(l.category)} · ${place} · ${formatPrice(l.priceType, l.price, l.acceptsOffers)}. ${l.description}`.slice(0, 158);
  return {
    title: l.title,
    description: desc,
    alternates: { canonical: `/ilan/${l.id}` },
    openGraph: {
      title: l.title,
      description: desc,
      url: `${siteUrl()}/ilan/${l.id}`,
      type: "website",
      locale: "tr_TR",
      ...(l.images[0] ? { images: [{ url: imageUrl(l.images[0].key) }] } : {}),
    },
  };
}

export default async function ListingPage({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id: raw }, sp] = await Promise.all([params, searchParams]);
  const [l, me] = await Promise.all([load(raw), getCurrentUser()]);
  if (!l) notFound();
  const isOwner = me?.id === l.ownerId;
  const isPublic = isPublicListing(l);
  if (!isPublic && !isOwner && !me?.isAdmin) notFound();

  if (!isOwner && isPublic) {
    db.listing.update({ where: { id: l.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});
  }

  const isJob = l.type === "JOB";
  const offersOpen = isJob && l.acceptsOffers && isPublic;
  const [stats, fav, conv, ownerActiveCount, myOffer] = await Promise.all([
    userStats(l.ownerId),
    me ? db.favorite.findUnique({ where: { userId_listingId: { userId: me.id, listingId: l.id } } }) : null,
    me && !isOwner ? db.conversation.findUnique({ where: { listingId_starterId: { listingId: l.id, starterId: me.id } }, select: { id: true } }) : null,
    db.listing.count({ where: { ownerId: l.ownerId, ...publicWhere() } }),
    me && !isOwner && isJob && l.acceptsOffers ? db.offer.findUnique({ where: { listingId_workerId: { listingId: l.id, workerId: me.id } } }) : null,
  ]);

  const expired = l.expiresAt < new Date();
  const left = daysLeft(l.expiresAt);
  const typeParam = isJob ? "is" : "hamal";
  const yn = (b: boolean | null, y: string, n: string) => (b === true ? y : b === false ? n : null);
  const facts: [string, React.ReactNode][] = [
    ["İlan no", <span key="n" className="mono">#{l.id}</span>],
    ["İlan tarihi", formatDate(l.createdAt)],
    ["İlan tipi", <TypeTag key="t" type={l.type} />],
    ["Kategori", <Link key="k" href={`/hizmet/${l.category}`}>{categoryName(l.category)}</Link>],
    ["Ücret tipi", l.acceptsOffers && l.price == null ? "Teklif usulü" : PRICE_TYPES[l.priceType]],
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
  const owner = l.owner;
  const group = groupOf(l.category);
  const imgs = l.images.map((i) => ({ full: imageUrl(i.key), thumb: imageUrl(i.key, true) }));

  return (
    <div className="wrap page">
      {isPublic && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(listingJsonLd(l, owner, imgs.map((i) => i.full))) }} />
      )}
      <nav className="crumbs" aria-label="Konum">
        <Link href="/">Ana sayfa</Link><span aria-hidden>›</span>
        {group && <><Link href={`/ilanlar?grup=${group.id}`}>{group.name}</Link><span aria-hidden>›</span></>}
        <Link href={`/hizmet/${l.category}`}>{categoryName(l.category)}</Link><span aria-hidden>›</span>
        <Link href={`/hizmet/${l.category}/${slugify(l.city)}`}>{l.city}</Link>
        {l.district && <><span aria-hidden>›</span><Link href={`/hizmet/${l.category}/${slugify(l.city)}/${slugify(l.district)}`}>{l.district}</Link></>}
      </nav>

      {sp.yeni && <div className="alert alert-ok" role="status">İlanınız yayınlandı. 30 gün boyunca yayında kalacak.</div>}
      {sp.guncellendi && <div className="alert alert-ok" role="status">İlanınız güncellendi.</div>}
      {l.status === "PASSIVE" && <div className="alert alert-info">Bu ilan yayında değil (pasif). Yalnızca siz görebilirsiniz.</div>}
      {l.status === "ACTIVE" && expired && (
        <div className="alert alert-info">
          Bu ilanın yayın süresi doldu; yalnızca siz görebilirsiniz.
          {isOwner && (
            <form action={renewListingAction} style={{ display: "inline", marginLeft: 8 }}>
              <input type="hidden" name="id" value={l.id} />
              <SubmitButton className="btn btn-sm btn-primary">30 gün uzat</SubmitButton>
            </form>
          )}
        </div>
      )}
      {isOwner && isPublic && left <= 7 && (
        <div className="alert alert-info">
          İlanınızın süresi {left} gün içinde dolacak.
          <form action={renewListingAction} style={{ display: "inline", marginLeft: 8 }}>
            <input type="hidden" name="id" value={l.id} />
            <SubmitButton className="btn btn-sm">30 gün uzat</SubmitButton>
          </form>
        </div>
      )}
      {l.status === "REMOVED" && <div className="alert alert-error">Bu ilan kurallara aykırı bulunduğu için yönetici tarafından yayından kaldırıldı.</div>}
      {owner.bannedAt && <div className="alert alert-error">İlan sahibi askıya alınmış.</div>}

      <article className="box">
        <header className="ad-head">
          <h1>{l.title}</h1>
          <div style={{ display: "flex", gap: 6, flexShrink: 0, flexWrap: "wrap" }}>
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
            {me?.isAdmin && (
              <>
                {!isOwner && <Link href={`/ilan/${l.id}/duzenle`} className="btn btn-sm">Yönetici: düzenle</Link>}
                <form action={adminExtendListing}>
                  <input type="hidden" name="id" value={l.id} />
                  <SubmitButton className="btn btn-sm">Yönetici: +30 gün</SubmitButton>
                </form>
                <form action={adminDeleteListing}>
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="back" value="listing" />
                  <ConfirmSubmit message="Yönetici: kalıcı sil" confirmLabel="Kalıcı silinsin mi?">Yönetici: kalıcı sil</ConfirmSubmit>
                </form>
              </>
            )}
          </div>
        </header>

        <div className="ad-grid">
          <div className="gallery-wrap" style={{ minWidth: 0 }}>
            {imgs.length ? <Gallery title={l.title} images={imgs} /> : <ListingThumb alt="" category={l.category} />}
          </div>

          <div>
            <div className="ad-price num">{formatPrice(l.priceType, l.price, l.acceptsOffers)}</div>
            <div className="ad-loc">
              <Link href={`/hizmet/${l.category}/${slugify(l.city)}`}>{l.city}</Link>
              {l.district ? <> / {l.district}</> : null}
            </div>
            <table className="facts"><tbody>
              {facts.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
            </tbody></table>
            {isOwner && isPublic && <p className="small muted" style={{ marginTop: 8 }}>Yayın bitişi: {formatDate(l.expiresAt)} ({left} gün)</p>}
          </div>

          <aside className="owner" aria-label="İlan sahibi">
            <div className="box" style={{ padding: 12, display: "grid", gap: 10 }}>
              <div className="who">
                {owner.isCompany && owner.companyLogoKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl(owner.companyLogoKey, true)} alt="" className="logo-img" style={{ width: 42, height: 42 }} />
                ) : (
                  <Avatar name={displayName(owner)} />
                )}
                <div>
                  <Link href={`/kullanici/${owner.id}`} className="name">{displayName(owner)}</Link>
                  <div className="small muted">
                    {owner.companyVerifiedAt ? <span className="verified">✓ Doğrulanmış firma</span> : accountKind(owner)} · {memberSince(owner.createdAt)}&apos;den beri üye
                  </div>
                </div>
              </div>
              <Stars value={stats.avg} count={stats.count} />
              {stats.completedAsWorker + stats.completedAsEmployer > 0 && (
                <div className="small"><strong>{stats.completedAsWorker + stats.completedAsEmployer}</strong> tamamlanmış iş</div>
              )}
              <Link href={`/kullanici/${owner.id}`} className="small">Profili ve tüm ilanları ({ownerActiveCount}) ›</Link>

              {l.showPhone && owner.phone && isPublic && !isOwner && (
                <div style={{ borderTop: "1px solid var(--line-2)", paddingTop: 10 }}>
                  <div className="small muted" style={{ marginBottom: 4 }}>Cep telefonu</div>
                  {me ? <PhoneReveal listingId={l.id} masked={maskPhone(owner.phone)} /> : (
                    <Link href={`/giris?next=/ilan/${l.id}`} className="btn btn-sm">Numarayı görmek için giriş yapın</Link>
                  )}
                </div>
              )}
            </div>

            {!isOwner && isPublic && (
              <div className="box" style={{ padding: 12, display: "grid", gap: 8 }}>
                {!me ? (
                  <>
                    <p className="small" style={{ margin: 0 }}>İlan sahibine mesaj göndermek{offersOpen ? " ya da teklif vermek" : ""} için giriş yapın.</p>
                    <Link href={`/giris?next=/ilan/${l.id}`} className="btn btn-primary btn-block">Giriş yap</Link>
                    <Link href="/kayit" className="btn btn-block">Üye ol</Link>
                  </>
                ) : conv ? (
                  <Link href={`/mesajlar/${conv.id}`} className="btn btn-primary btn-block">Mesajlaşmaya devam et</Link>
                ) : (
                  <MessageBox listingId={l.id} placeholder={isJob ? "Merhaba, bu iş için müsaitim. Detayları konuşabilir miyiz?" : "Merhaba, şu tarihte bir işim var, müsait misiniz?"} />
                )}
              </div>
            )}

            {offersOpen && !isOwner && me && (
              <div className="box" style={{ padding: 12, display: "grid", gap: 8 }} id="teklif">
                <strong style={{ fontSize: 14 }}>Fiyat teklifi ver</strong>
                {myOffer?.status === "ACCEPTED" ? (
                  <div className="alert alert-ok" style={{ margin: 0 }}>Teklifiniz kabul edildi.</div>
                ) : (
                  <>
                    {myOffer?.status === "PENDING" && <div className="small muted">Teklifiniz iletildi, ilan sahibinin yanıtı bekleniyor.</div>}
                    {myOffer?.status === "REJECTED" && <div className="small muted">Önceki teklifiniz reddedildi; yeni teklif verebilirsiniz.</div>}
                    <OfferForm listingId={l.id} initial={myOffer && myOffer.status !== "WITHDRAWN" ? { price: myOffer.price, note: myOffer.note } : undefined} />
                    {myOffer?.status === "PENDING" && (
                      <form action={withdrawOfferAction}>
                        <input type="hidden" name="id" value={myOffer.id} />
                        <SubmitButton className="linkbtn small">Teklifimi geri çek</SubmitButton>
                      </form>
                    )}
                  </>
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

        {isOwner && isJob && l.acceptsOffers && <OffersPanel listingId={l.id} />}

        <section className="desc">
          <PriceHint category={l.category} city={l.city} />
        </section>
      </article>
      <p className="small muted" style={{ marginTop: 10 }}>
        <Link href={`/ilanlar?tip=${typeParam}&kategori=${l.category}&il=${encodeURIComponent(l.city)}`}>{l.city} bölgesindeki diğer {categoryName(l.category)} ilanları ›</Link>
      </p>
    </div>
  );
}
