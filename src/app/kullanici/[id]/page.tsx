import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { formatShortDate, memberSince } from "@/lib/format";
import { listingCardSelect, userRating } from "@/lib/queries";
import { canReview } from "@/lib/reviews";
import { deleteReviewAction } from "@/app/actions/reviews";
import { adminSetUserBan } from "@/app/actions/admin";
import { Avatar } from "@/components/Avatar";
import { Stars } from "@/components/Stars";
import { ListingTable } from "@/components/ListingTable";
import { ReviewForm } from "@/components/forms/ReviewForm";
import { SubmitButton } from "@/components/SubmitButton";

type Params = Promise<{ id: string }>;

async function load(id: string) {
  if (id.length > 40) return null;
  return db.user.findUnique({ where: { id }, select: { id: true, name: true, role: true, city: true, bio: true, createdAt: true, bannedAt: true, emailVerifiedAt: true, isAdmin: true } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const u = await load((await params).id);
  return { title: u && !u.bannedAt ? `${u.name} — ${ROLE_LABEL[u.role]}` : "Kullanıcı bulunamadı" };
}

export default async function Profile({ params }: { params: Params }) {
  const { id } = await params;
  const [u, me] = await Promise.all([load(id), getCurrentUser()]);
  if (!u || !u.emailVerifiedAt || (u.bannedAt && !me?.isAdmin)) notFound();

  const [rating, listings, reviews, eligible, mine] = await Promise.all([
    userRating(u.id),
    db.listing.findMany({ where: { ownerId: u.id, status: "ACTIVE" }, orderBy: { createdAt: "desc" }, take: 50, select: listingCardSelect }),
    db.review.findMany({ where: { revieweeId: u.id }, orderBy: { createdAt: "desc" }, take: 100, include: { reviewer: { select: { id: true, name: true, role: true } } } }),
    me && me.id !== u.id ? canReview(me.id, u.id) : false,
    me ? db.review.findUnique({ where: { reviewerId_revieweeId: { reviewerId: me.id, revieweeId: u.id } } }) : null,
  ]);

  return (
    <div className="wrap page">
      {u.bannedAt && <div className="alert alert-error">Bu kullanıcı askıya alınmış (yalnızca yöneticiler görebilir).</div>}
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="profile-head">
          <Avatar name={u.name} />
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 20 }}>{u.name}</h1>
            <div className="small muted">{ROLE_LABEL[u.role]} · {u.city ?? "—"} · {memberSince(u.createdAt)}&apos;den beri üye</div>
            <div style={{ marginTop: 4 }}><Stars value={rating.avg} count={rating.count} /></div>
          </div>
          {me?.isAdmin && me.id !== u.id && !u.isAdmin && (
            <form action={adminSetUserBan}>
              <input type="hidden" name="id" value={u.id} />
              <input type="hidden" name="ban" value={u.bannedAt ? "0" : "1"} />
              <SubmitButton className="btn btn-sm btn-danger">{u.bannedAt ? "Engeli kaldır" : "Kullanıcıyı engelle"}</SubmitButton>
            </form>
          )}
        </div>
        {u.bio && <div className="desc"><div className="body">{u.bio}</div></div>}
      </section>

      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Yayındaki ilanları ({listings.length})</h2></div>
        {listings.length ? <ListingTable items={listings} /> : <div className="empty">Yayında ilanı yok.</div>}
      </section>

      <section className="box" id="degerlendir">
        <div className="box-h"><h2>Değerlendirmeler ({reviews.length})</h2></div>
        {me && me.id !== u.id && (
          eligible ? (
            <div style={{ borderBottom: "1px solid var(--line-2)" }}>
              <ReviewForm userId={u.id} initial={mine ? { rating: mine.rating, comment: mine.comment } : undefined} />
            </div>
          ) : (
            <p className="box-b small muted" style={{ margin: 0, borderBottom: "1px solid var(--line-2)" }}>
              Yalnızca karşılıklı mesajlaştığınız kişileri değerlendirebilirsiniz.
            </p>
          )
        )}
        {reviews.length === 0 && <div className="empty">Henüz değerlendirme yapılmamış.</div>}
        {reviews.map((r) => (
          <div key={r.id} className="review">
            <div className="top">
              <span><span className="stars" aria-label={`${r.rating} yıldız`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <strong>{r.reviewer.name}</strong> <span className="muted">· {ROLE_LABEL[r.reviewer.role]}</span></span>
              <span className="muted">{formatShortDate(r.createdAt)}</span>
            </div>
            {r.comment && <p>{r.comment}</p>}
            {me?.id === r.reviewer.id && (
              <form action={deleteReviewAction} style={{ marginTop: 6 }}>
                <input type="hidden" name="revieweeId" value={u.id} />
                <SubmitButton className="linkbtn small">Değerlendirmemi sil</SubmitButton>
              </form>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
