import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/AccountNav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser("/hesabim/ilanlarim");
  return (
    <div className="wrap account">
      <AccountNav isAdmin={me.isAdmin} userId={me.id} />
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}
