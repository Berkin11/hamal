"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/pwa/LogoutButton";

export function AccountNav({ isAdmin, userId }: { isAdmin: boolean; userId: string }) {
  const p = usePathname();
  const item = (href: string, label: string) => (
    <Link href={href} className={p === href ? "on" : undefined} aria-current={p === href ? "page" : undefined}>{label}</Link>
  );
  return (
    <nav className="box acctnav" aria-label="Hesabım">
      <div className="lbl">Hesabım</div>
      {item("/hesabim/ilanlarim", "İlanlarım")}
      {item("/hesabim/isler", "İşlerim")}
      {item("/hesabim/teklifler", "Verdiğim teklifler")}
      {item("/mesajlar", "Mesajlarım")}
      {item("/hesabim/favoriler", "Favori ilanlarım")}
      {item("/hesabim/aramalar", "Kayıtlı aramalar")}
      {item("/hesabim/portfolyo", "Portfolyo")}
      {item(`/kullanici/${userId}`, "Profilim (herkese açık)")}
      {item("/hesabim/ayarlar", "Hesap ayarları")}
      {isAdmin && <>{<div className="lbl">Yönetim</div>}{item("/admin", "Yönetim paneli")}</>}
      <div style={{ borderTop: "1px solid var(--line-2)", marginTop: 6 }}>
        <LogoutButton style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 14px", color: "var(--danger)", fontSize: 13 }} />
      </div>
    </nav>
  );
}
