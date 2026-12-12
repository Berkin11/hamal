import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { ListingThumb } from "@/components/ListingThumb";
import { categoryName } from "@/lib/constants";
import { displayName } from "@/lib/users";

export const metadata = { title: "Mesajlarım" };

export default async function Inbox() {
  const me = await requireUser("/mesajlar");
  const convs = await db.conversation.findMany({
    where: { OR: [{ starterId: me.id }, { ownerId: me.id }] },
    orderBy: { lastMessageAt: "desc" },
    take: 200,
    include: {
      listing: { select: { id: true, title: true, category: true, images: { select: { key: true }, orderBy: { position: "asc" }, take: 1 } } },
      starter: { select: { name: true, isCompany: true, companyName: true } },
      owner: { select: { name: true, isCompany: true, companyName: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, senderId: true, createdAt: true } },
    },
  });

  return (
    <div className="wrap page" style={{ maxWidth: 900 }}>
      <h1 className="page-title">Mesajlarım</h1>
      <div className="box inbox">
        {convs.length === 0 && (
          <div className="empty"><strong>Henüz mesajınız yok</strong>İlanlara göz atıp ilan sahiplerine mesaj gönderebilirsiniz. <Link href="/ilanlar">İlanlara git</Link></div>
        )}
        {convs.map((c) => {
          const iStarted = c.starterId === me.id;
          const other = displayName(iStarted ? c.owner : c.starter);
          const last = c.messages[0];
          const readAt = iStarted ? c.starterReadAt : c.ownerReadAt;
          const unread = !!last && last.senderId !== me.id && (!readAt || last.createdAt > readAt);
          return (
            <Link key={c.id} href={`/mesajlar/${c.id}`} className={`conv ${unread ? "unread" : ""}`}>
              <ListingThumb imageKey={c.listing.images[0]?.key} alt="" label={categoryName(c.listing.category)} />
              <div style={{ minWidth: 0 }}>
                <div className="who">{other}{unread && <span className="sr-only"> (okunmamış)</span>}</div>
                <div className="sub">#{c.listing.id} · {c.listing.title}</div>
                {last && <div className="snip">{last.senderId === me.id ? "Siz: " : ""}{last.body}</div>}
              </div>
              <div className="when small muted">{formatDateTime(c.lastMessageAt)}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
