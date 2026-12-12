"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function NavLinks() {
  const path = usePathname();
  const sp = useSearchParams();
  const tip = path === "/ilanlar" ? sp.get("tip") : null;
  const kat = path === "/ilanlar" ? sp.get("kategori") : null;
  const grup = path === "/ilanlar" ? sp.get("grup") : null;
  const cls = (on: boolean) => (on ? "on" : undefined);
  return (
    <nav className="subnav" aria-label="Ana menü">
      <div className="wrap">
        <Link href="/" className={cls(path === "/")}>Ana Sayfa</Link>
        <Link href="/ilanlar?tip=is" className={cls(tip === "is" && !kat && !grup)}>İş İlanları</Link>
        <Link href="/ilanlar?tip=hamal" className={cls(tip === "hamal" && !kat && !grup)}>Usta & Hamal İlanları</Link>
        <span className="sep" aria-hidden="true" />
        <Link href="/ilanlar?grup=tasima" className={cls(grup === "tasima" && !kat)}>Taşıma & Yük</Link>
        <Link href="/ilanlar?grup=usta" className={cls(grup === "usta" && !kat)}>Usta & Tadilat</Link>
        <span className="sep" aria-hidden="true" />
        <Link href="/ilanlar?kategori=ev-tasima" className={cls(kat === "ev-tasima")}>Ev Taşıma</Link>
        <Link href="/ilanlar?kategori=boya-badana" className={cls(kat === "boya-badana")}>Boya Badana</Link>
        <Link href="/ilanlar?kategori=parke-dosama" className={cls(kat === "parke-dosama")}>Parke</Link>
        <Link href="/ilanlar?kategori=seramik-fayans" className={cls(kat === "seramik-fayans")}>Seramik</Link>
        <Link href="/ilanlar?kategori=sihhi-tesisat" className={cls(kat === "sihhi-tesisat")}>Tesisat</Link>
        <Link href="/ilanlar?kategori=gunluk-isci" className={cls(kat === "gunluk-isci")}>Günlük İşçi</Link>
      </div>
    </nav>
  );
}
