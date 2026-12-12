import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { markRead } from "@/lib/messages";
import { formatPrice, formatTL } from "@/lib/format";
import { categoryName } from "@/lib/constants";
import { displayName } from "@/lib/users";
import { partiesFor } from "@/lib/reviews";
import { markAgreedAction, completeJobAction, cancelJobAction } from "@/app/actions/jobs";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";
import { ListingThumb } from "@/components/ListingThumb";
import { Thread } from "@/components/Thread";

export const metadata = { title: "Mesaj" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireUser(`/mesajlar/${id}`);
  if (id.length > 40) notFound();
  const c = await db.conversation.findUnique({
    where: { id },
    include: {
      listing: { select: { id: true, title: true, status: true, type: true, ownerId: true, acceptsOffers: true, category: true, priceType: true, price: true, images: { select: { key: true }, orderBy: { position: "asc" }, take: 1 } } },
      starter: { select: { id: true, name: true, isCompany: true, companyName: true, companyVerifiedAt: true, bannedAt: true } },
      owner: { select: { id: true, name: true, isCompany: true, companyName: true, companyVerifiedAt: true, bannedAt: true } },
      messages: { orderBy: { createdAt: "asc" }, take: 500, select: { id: true, body: true, createdAt: true, senderId: true } },
    },
  });
  if (!c || (c.starterId !== me.id && c.ownerId !== me.id)) notFound();
  await markRead(c, me.id);
  const other = c.starterId === me.id ? c.owner : c.starter;
  const parties = partiesFor(c.listing, c.starterId);
  const iAmEmployer = parties.employerId === me.id;
  const job = await db.engagement.findUnique({
    where: { listingId_employerId_workerId: { listingId: c.listing.id, ...parties } },
    select: { id: true, status: true, price: true },
  });

  return (
    <div className="wrap page" style={{ maxWidth: 900 }}>
      <nav className="crumbs"><Link href="/mesajlar">Mesajlarım</Link><span aria-hidden>›</span><span>{displayName(other)}</span></nav>
      <div className="box thread">
        <div className="thread-head">
          <ListingThumb imageKey={c.listing.images[0]?.key} alt="" label={categoryName(c.listing.category)} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div>
              <Link href={`/kullanici/${other.id}`}><strong>{displayName(other)}</strong></Link>{" "}
              <span className="muted small">· {iAmEmployer ? "usta / hamal" : "işveren"}</span>
              {other.companyVerifiedAt && <> <span className="verified">✓ Firma</span></>}
            </div>
            <div className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              <Link href={`/ilan/${c.listing.id}`}>#{c.listing.id} {c.listing.title}</Link>
              <span className="muted"> · {formatPrice(c.listing.priceType, c.listing.price, c.listing.acceptsOffers)}</span>
              {c.listing.status !== "ACTIVE" && <span className="tag tag-muted" style={{ marginLeft: 6 }}>Yayında değil</span>}
            </div>
          </div>
        </div>
        <div className="jobpanel">
          {!job || job.status === "CANCELLED" ? (
            iAmEmployer ? (
              <>
                <span>Bu kişiyle anlaştınız mı? İşaretlerseniz iş bitince birbirinizi değerlendirebilirsiniz.</span>
                <form action={markAgreedAction}><input type="hidden" name="conversationId" value={c.id} /><SubmitButton className="btn btn-sm btn-dark">Anlaştık</SubmitButton></form>
              </>
            ) : (
              <span className="muted">Anlaştığınızda işveren &quot;Anlaştık&quot; olarak işaretler; iş bitince birbirinizi değerlendirebilirsiniz.</span>
            )
          ) : job.status === "AGREED" ? (
            <>
              <span className="tag tag-job">Anlaşıldı</span>
              {job.price != null && <span className="num">{formatTL(job.price)}</span>}
              {iAmEmployer ? (
                <form action={completeJobAction}><input type="hidden" name="id" value={job.id} /><SubmitButton className="btn btn-sm btn-primary">İş tamamlandı</SubmitButton></form>
              ) : (
                <span className="muted">İş bitince işveren &quot;tamamlandı&quot; olarak işaretleyecek.</span>
              )}
              <form action={cancelJobAction}><input type="hidden" name="id" value={job.id} /><ConfirmSubmit message="Anlaşmayı iptal et" confirmLabel="Evet, iptal et">Anlaşmayı iptal et</ConfirmSubmit></form>
            </>
          ) : (
            <>
              <span className="tag tag-svc">İş tamamlandı</span>
              <Link href={`/kullanici/${other.id}#degerlendir`} className="btn btn-sm btn-primary">{displayName(other)} adlı kişiyi değerlendir</Link>
            </>
          )}
        </div>
        <Thread
          conversationId={c.id}
          initial={c.messages.map((m) => ({ id: m.id, body: m.body, createdAt: m.createdAt.toISOString(), mine: m.senderId === me.id }))}
          canSend={!other.bannedAt}
          disabledReason="Bu kullanıcı askıya alındığı için mesaj gönderilemiyor."
        />
      </div>
      <p className="small muted" style={{ marginTop: 10 }}>
        Güvenliğiniz için ödemeyi iş bittikten sonra yapın, kapora göndermeyin. Şüpheli bir durumda ilanı şikayet edin.
      </p>
    </div>
  );
}
