"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function NavLinks() {
  const path = usePathname();
  const sp = useSearchParams();
  const tip = path === "/ilanlar" ? sp.get("tip") : null;
  const kat = path === "/ilanlar" ? sp.get("kategori") : null;
  const cls = (on: boolean) => (on ? "on" : undefined);
  return (
    <nav className="subnav" aria-label="Ana menü">
      <div className="wrap">
        <Link href="/" className={cls(path === "/")}>Ana Sayfa</Link>
        <Link href="/ilanlar?tip=is" className={cls(tip === "is" && !kat)}>İş İlanları</Link>
        <Link href="/ilanlar?tip=hamal" className={cls(tip === "hamal" && !kat)}>Hamal İlanları</Link>
        <span className="sep" aria-hidden="true" />
        <Link href="/ilanlar?kategori=ev-tasima" className={cls(kat === "ev-tasima")}>Ev Taşıma</Link>
        <Link href="/ilanlar?kategori=yuk-indirme-bindirme" className={cls(kat === "yuk-indirme-bindirme")}>Yük İndirme</Link>
        <Link href="/ilanlar?kategori=tir-kamyon-bosaltma" className={cls(kat === "tir-kamyon-bosaltma")}>Tır Boşaltma</Link>
        <Link href="/ilanlar?kategori=insaat-malzemesi" className={cls(kat === "insaat-malzemesi")}>İnşaat</Link>
        <Link href="/ilanlar?kategori=gunluk-isci" className={cls(kat === "gunluk-isci")}>Günlük İşçi</Link>
      </div>
    </nav>
  );
}
