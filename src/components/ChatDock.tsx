import { getCurrentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/messages";
import { ChatWidget } from "./ChatWidget";

export async function ChatDock() {
  const user = await getCurrentUser();
  if (!user) return null;
  return <ChatWidget initialUnread={await unreadCount(user.id)} />;
}
