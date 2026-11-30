import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { markRead } from "@/lib/messages";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (id.length > 40) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const conv = await db.conversation.findUnique({ where: { id }, select: { id: true, starterId: true, ownerId: true } });
  if (!conv || (conv.starterId !== me.id && conv.ownerId !== me.id)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const afterRaw = new URL(req.url).searchParams.get("after");
  const after = afterRaw ? new Date(afterRaw) : null;
  const messages = await db.message.findMany({
    where: { conversationId: id, ...(after && !Number.isNaN(after.getTime()) ? { createdAt: { gt: after } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: { id: true, body: true, createdAt: true, senderId: true },
  });
  if (messages.some((m) => m.senderId !== me.id)) await markRead(conv, me.id);
  return NextResponse.json(
    { messages: messages.map((m) => ({ id: m.id, body: m.body, createdAt: m.createdAt.toISOString(), mine: m.senderId === me.id })) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
