"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";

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
      <form action={logoutAction} style={{ borderTop: "1px solid var(--line-2)", marginTop: 6 }}>
        <button type="submit" className="linkbtn" style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 14px", color: "var(--danger)", fontSize: 13 }}>
          Çıkış yap
        </button>
      </form>
    </nav>
  );
}
