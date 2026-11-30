import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/messages";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ unread: 0 }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ unread: await unreadCount(me.id) }, { headers: { "Cache-Control": "no-store" } });
}
