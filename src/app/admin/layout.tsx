import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Yönetim", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="wrap account">
      <nav className="box acctnav" aria-label="Yönetim">
        <div className="lbl">Yönetim</div>
        <Link href="/admin">Şikayetler</Link>
        <Link href="/admin/ilanlar">İlanlar</Link>
        <Link href="/admin/kullanicilar">Kullanıcılar</Link>
        <Link href="/admin/firmalar">Firma onayları</Link>
        <Link href="/admin/kayitlar">İşlem kaydı</Link>
      </nav>
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}
