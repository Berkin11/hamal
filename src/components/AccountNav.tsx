"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AccountNav({ isAdmin, userId }: { isAdmin: boolean; userId: string }) {
  const p = usePathname();
  const item = (href: string, label: string) => (
    <Link href={href} className={p === href ? "on" : undefined} aria-current={p === href ? "page" : undefined}>{label}</Link>
  );
  return (
    <nav className="box acctnav" aria-label="Hesabım">
      <div className="lbl">Hesabım</div>
      {item("/hesabim/ilanlarim", "İlanlarım")}
      {item("/hesabim/favoriler", "Favori ilanlarım")}
      {item("/mesajlar", "Mesajlarım")}
      {item(`/kullanici/${userId}`, "Profilim (herkese açık)")}
      {item("/hesabim/ayarlar", "Hesap ayarları")}
      {isAdmin && <>{<div className="lbl">Yönetim</div>}{item("/admin", "Yönetim paneli")}</>}
    </nav>
  );
}
