import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { imageUrl } from "@/lib/storage";
import { displayName } from "@/lib/users";

export const dynamic = "force-dynamic";

/** Sağ alttaki sohbet penceresi için konuşma listesi */
export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const convs = await db.conversation.findMany({
    where: { OR: [{ starterId: me.id }, { ownerId: me.id }] },
    orderBy: { lastMessageAt: "desc" },
    take: 50,
    include: {
      listing: { select: { id: true, title: true, images: { select: { key: true }, orderBy: { position: "asc" }, take: 1 } } },
      starter: { select: { name: true, isCompany: true, companyName: true, bannedAt: true } },
      owner: { select: { name: true, isCompany: true, companyName: true, bannedAt: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, senderId: true, createdAt: true } },
    },
  });
  const conversations = convs.map((c) => {
    const iStarted = c.starterId === me.id;
    const other = iStarted ? c.owner : c.starter;
    const last = c.messages[0];
    const readAt = iStarted ? c.starterReadAt : c.ownerReadAt;
    const img = c.listing.images[0]?.key;
    return {
      id: c.id,
      other: displayName(other),
      listingId: c.listing.id,
      listingTitle: c.listing.title,
      thumb: img ? imageUrl(img, true) : null,
      last: last ? last.body.slice(0, 140) : "",
      lastMine: last ? last.senderId === me.id : false,
      unread: !!last && last.senderId !== me.id && (!readAt || last.createdAt > readAt),
      at: c.lastMessageAt.toISOString(),
      blocked: !!other.bannedAt,
    };
  });
  return NextResponse.json(
    { conversations, unread: conversations.filter((c) => c.unread).length },
    { headers: { "Cache-Control": "no-store" } },
  );
}
