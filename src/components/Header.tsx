import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/messages";
import { logoutAction } from "@/app/actions/auth";
import { LogoMark } from "./Logo";
import { UnreadBadge } from "./UnreadBadge";
import { NavLinks } from "./NavLinks";

export async function Header() {
  const user = await getCurrentUser();
  const unread = user ? await unreadCount(user.id) : 0;
  return (
    <header>
      <a href="#icerik" className="skip">İçeriğe geç</a>
      <div className="topbar">
        <div className="wrap">
          <Link href="/" className="brand" aria-label="HamalBul ana sayfa">
            <LogoMark />
            <span>Hamal<b>Bul</b></span>
          </Link>
          <form className="search" action="/ilanlar" role="search">
            <label htmlFor="hq" className="sr-only">İlanlarda ara</label>
            <input id="hq" name="q" type="search" placeholder="Kelime, ilan no veya ilçe ile ara" maxLength={80} />
            <label htmlFor="ht" className="sr-only">İlan tipi</label>
            <select id="ht" name="tip" defaultValue="">
              <option value="">Tüm ilanlar</option>
              <option value="is">İş ilanları</option>
              <option value="hamal">Hamal ilanları</option>
            </select>
            <button type="submit">Ara</button>
          </form>
          <nav className="userbar" aria-label="Hesap">
            {user ? (
              <>
                <Link href="/mesajlar">Mesajlar<UnreadBadge initial={unread} /></Link>
                <Link href="/hesabim/ilanlarim" className="hide-sm">Hesabım</Link>
                {user.isAdmin && <Link href="/admin" className="hide-sm">Yönetim</Link>}
                <form action={logoutAction}>
                  <button type="submit" className="linkbtn hide-sm">Çıkış</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/giris">Giriş Yap</Link>
                <Link href="/kayit">Üye Ol</Link>
              </>
            )}
            <Link href="/ilan/ver" className="btn btn-primary btn-sm">Ücretsiz İlan Ver</Link>
          </nav>
        </div>
      </div>
      <div className="hazard" />
      <Suspense fallback={<nav className="subnav" aria-label="Ana menü"><div className="wrap" style={{ height: 40 }} /></nav>}>
        <NavLinks />
      </Suspense>
    </header>
  );
}
