import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatShortDate, memberSince } from "@/lib/format";
import { listingCardSelect, publicWhere } from "@/lib/queries";
import { pendingReviewJob, userStats } from "@/lib/reviews";
import { accountKind, displayName, publicUserSelect } from "@/lib/users";
import { imageUrl } from "@/lib/storage";
import { deleteReviewAction } from "@/app/actions/reviews";
import { adminSetUserBan, adminVerifyCompany } from "@/app/actions/admin";
import { Avatar } from "@/components/Avatar";
import { Stars } from "@/components/Stars";
import { ListingTable } from "@/components/ListingTable";
import { ReviewForm } from "@/components/forms/ReviewForm";
import { SubmitButton } from "@/components/SubmitButton";

type Params = Promise<{ id: string }>;

async function load(id: string) {
  if (id.length > 40) return null;
  return db.user.findUnique({
    where: { id },
    select: { ...publicUserSelect, bio: true, teamSize: true, bannedAt: true, emailVerifiedAt: true, isAdmin: true },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const u = await load((await params).id);
  if (!u || u.bannedAt || !u.emailVerifiedAt) return { title: "Kullanıcı bulunamadı", robots: { index: false } };
  return {
    title: `${displayName(u)}${u.city ? ` — ${u.city}` : ""}`,
    description: (u.bio ?? `${displayName(u)} HamalBul profili, ilanları ve değerlendirmeleri.`).slice(0, 155),
    alternates: { canonical: `/kullanici/${u.id}` },
  };
}

const KIND_LABEL = { once: "Önce", sonra: "Sonra", normal: null } as Record<string, string | null>;

export default async function Profile({ params }: { params: Params }) {
  const { id } = await params;
  const [u, me] = await Promise.all([load(id), getCurrentUser()]);
  if (!u || !u.emailVerifiedAt || (u.bannedAt && !me?.isAdmin)) notFound();

  const [stats, listings, reviews, portfolio, pending, mine] = await Promise.all([
    userStats(u.id),
    db.listing.findMany({ where: { ownerId: u.id, ...publicWhere() }, orderBy: { createdAt: "desc" }, take: 50, select: listingCardSelect }),
    db.review.findMany({
      where: { revieweeId: u.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        reviewer: { select: publicUserSelect },
        engagement: { select: { workerId: true, listing: { select: { id: true, title: true } } } },
      },
    }),
    db.portfolioImage.findMany({ where: { userId: u.id }, orderBy: { position: "asc" } }),
    me && me.id !== u.id ? pendingReviewJob(me.id, u.id) : null,
    me && me.id !== u.id
      ? db.review.findFirst({ where: { reviewerId: me.id, revieweeId: u.id }, orderBy: { createdAt: "desc" }, select: { rating: true, comment: true } })
      : null,
  ]);
  const name = displayName(u);

  return (
    <div className="wrap page">
      {u.bannedAt && <div className="alert alert-error">Bu kullanıcı askıya alınmış (yalnızca yöneticiler görebilir).</div>}
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="profile-head">
          {u.isCompany && u.companyLogoKey ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(u.companyLogoKey, true)} alt={`${name} logosu`} className="logo-img" />
          ) : (
            <Avatar name={name} />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: 20 }}>{name}</h1>
            <div className="small muted">
              {u.companyVerifiedAt ? <span className="verified">✓ Doğrulanmış firma</span> : accountKind(u)}
              {u.isCompany && u.companyName && u.companyName !== u.name ? <> · Yetkili: {u.name}</> : null}
              {" "}· {u.city ?? "—"} · {memberSince(u.createdAt)}&apos;den beri üye
            </div>
            <div style={{ marginTop: 4 }}><Stars value={stats.avg} count={stats.count} /></div>
            <div className="statline">
              <span><strong>{stats.completedAsWorker}</strong> iş yaptı</span>
              <span><strong>{stats.completedAsEmployer}</strong> iş verdi</span>
              {u.isCompany && u.teamSize ? <span>Ekip: <strong>{u.teamSize}</strong> kişi</span> : null}
            </div>
          </div>
          {me?.isAdmin && me.id !== u.id && (
            <div style={{ display: "grid", gap: 6 }}>
              {!u.isAdmin && (
                <form action={adminSetUserBan}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="ban" value={u.bannedAt ? "0" : "1"} />
                  <SubmitButton className="btn btn-sm btn-danger">{u.bannedAt ? "Engeli kaldır" : "Kullanıcıyı engelle"}</SubmitButton>
                </form>
              )}
              {u.isCompany && (
                <form action={adminVerifyCompany}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="verify" value={u.companyVerifiedAt ? "0" : "1"} />
                  <SubmitButton className="btn btn-sm">{u.companyVerifiedAt ? "Firma onayını kaldır" : "Firmayı doğrula"}</SubmitButton>
                </form>
              )}
            </div>
          )}
        </div>
        {u.bio && <div className="desc"><div className="body">{u.bio}</div></div>}
      </section>

      {portfolio.length > 0 && (
        <section className="box" style={{ marginBottom: 16 }}>
          <div className="box-h"><h2>Yaptığı işlerden fotoğraflar ({portfolio.length})</h2></div>
          <div className="box-b portfolio">
            {portfolio.map((p) => (
              <figure key={p.id}>
                <a href={imageUrl(p.key)} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(p.key, true)} alt={p.caption ?? `${name} iş fotoğrafı`} loading="lazy" />
                </a>
                {KIND_LABEL[p.kind] && <span className={`tag ${p.kind === "sonra" ? "tag-svc" : "tag-job"} kind`}>{KIND_LABEL[p.kind]}</span>}
                {p.caption && <figcaption>{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Yayındaki ilanları ({listings.length})</h2></div>
        {listings.length ? <ListingTable items={listings} /> : <div className="empty">Yayında ilanı yok.</div>}
      </section>

      <section className="box" id="degerlendir">
        <div className="box-h"><h2>Değerlendirmeler ({reviews.length})</h2></div>
        {me && me.id !== u.id && (
          pending || mine ? (
            <div style={{ borderBottom: "1px solid var(--line-2)" }}>
              {pending && <p className="box-b small" style={{ margin: 0, paddingBottom: 0 }}>Birlikte tamamladığınız iş: <Link href={`/ilan/${pending.listing.id}`}>{pending.listing.title}</Link></p>}
              <ReviewForm userId={u.id} initial={!pending && mine ? mine : undefined} />
            </div>
          ) : (
            <p className="box-b small muted" style={{ margin: 0, borderBottom: "1px solid var(--line-2)" }}>
              Değerlendirme yalnızca birlikte <strong>tamamlanmış bir iş</strong> sonrasında yapılabilir. İş bitince işveren mesajlaşma sayfasından &quot;İş tamamlandı&quot; olarak işaretler.
            </p>
          )
        )}
        {reviews.length === 0 && <div className="empty">Henüz değerlendirme yapılmamış.</div>}
        {reviews.map((r) => (
          <div key={r.id} className="review">
            <div className="top">
              <span>
                <span className="stars" aria-label={`${r.rating} yıldız`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>{" "}
                <strong>{displayName(r.reviewer)}</strong>
                {r.engagement && <span className="muted"> · {r.engagement.workerId === u.id ? "işveren olarak" : "usta / hamal olarak"} değerlendirdi</span>}
              </span>
              <span className="muted">{formatShortDate(r.createdAt)}</span>
            </div>
            {r.engagement && <div className="small muted">İş: <Link href={`/ilan/${r.engagement.listing.id}`}>{r.engagement.listing.title}</Link> <span className="tag tag-svc">Tamamlanmış iş</span></div>}
            {r.comment && <p>{r.comment}</p>}
            {me?.id === r.reviewerId && (
              <form action={deleteReviewAction} style={{ marginTop: 6 }}>
                <input type="hidden" name="reviewId" value={r.id} />
                <SubmitButton className="linkbtn small">Değerlendirmemi sil</SubmitButton>
              </form>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
