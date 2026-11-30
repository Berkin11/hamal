import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { markRead } from "@/lib/messages";
import { formatPrice } from "@/lib/format";
import { categoryName, ROLE_LABEL } from "@/lib/constants";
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
      listing: { select: { id: true, title: true, status: true, category: true, priceType: true, price: true, images: { select: { key: true }, orderBy: { position: "asc" }, take: 1 } } },
      starter: { select: { id: true, name: true, role: true, bannedAt: true } },
      owner: { select: { id: true, name: true, role: true, bannedAt: true } },
      messages: { orderBy: { createdAt: "asc" }, take: 500, select: { id: true, body: true, createdAt: true, senderId: true } },
    },
  });
  if (!c || (c.starterId !== me.id && c.ownerId !== me.id)) notFound();
  await markRead(c, me.id);
  const other = c.starterId === me.id ? c.owner : c.starter;

  return (
    <div className="wrap page" style={{ maxWidth: 900 }}>
      <nav className="crumbs"><Link href="/mesajlar">Mesajlarım</Link><span aria-hidden>›</span><span>{other.name}</span></nav>
      <div className="box thread">
        <div className="thread-head">
          <ListingThumb imageKey={c.listing.images[0]?.key} alt="" label={categoryName(c.listing.category)} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div><Link href={`/kullanici/${other.id}`}><strong>{other.name}</strong></Link> <span className="muted small">· {ROLE_LABEL[other.role]}</span></div>
            <div className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              <Link href={`/ilan/${c.listing.id}`}>#{c.listing.id} {c.listing.title}</Link>
              <span className="muted"> · {formatPrice(c.listing.priceType, c.listing.price)}</span>
              {c.listing.status !== "ACTIVE" && <span className="tag tag-muted" style={{ marginLeft: 6 }}>Yayında değil</span>}
            </div>
          </div>
          <Link href={`/kullanici/${other.id}#degerlendir`} className="btn btn-sm hide-sm">Değerlendir</Link>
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
