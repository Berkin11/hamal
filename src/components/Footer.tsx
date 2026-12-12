import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/pwa/LogoutButton";

export async function Footer() {
  const user = await getCurrentUser();
  return (
    <footer className="footer">
      <div className="wrap">
        <div>
          <h4>HamalBul</h4>
          <p style={{ margin: 0, maxWidth: 340 }}>
            Taşıma, tadilat ve el işçiliği gerektiren işler için eleman arayanlarla iş arayan usta ve hamalları buluşturan ilan sitesi.
          </p>
        </div>
        <div>
          <h4>İlanlar</h4>
          <Link href="/ilanlar?tip=is">İş ilanları</Link>
          <Link href="/ilanlar?tip=hamal">Usta & hamal ilanları</Link>
          <Link href="/ilan/ver">İlan ver</Link>
        </div>
        <div>
          <h4>Hesap</h4>
          {user ? (
            <>
              <Link href="/hesabim/ilanlarim">İlanlarım</Link>
              <Link href="/mesajlar">Mesajlarım</Link>
              <Link href="/hesabim/isler">İşlerim</Link>
              <Link href="/hesabim/aramalar">Kayıtlı aramalar</Link>
              <Link href="/hesabim/ayarlar">Hesap ayarları</Link>
              {user.isAdmin && <Link href="/admin">Yönetim paneli</Link>}
              <LogoutButton className="linkbtn" style={{ fontSize: 13.5, padding: "3px 0" }} />
            </>
          ) : (
            <>
              <Link href="/kayit">Üye ol</Link>
              <Link href="/giris">Giriş yap</Link>
            </>
          )}
        </div>
        <div>
          <h4>Bilgi</h4>
          <Link href="/fiyat-rehberi">Fiyat rehberi</Link>
          <Link href="/kurallar">İlan kuralları</Link>
          <Link href="/guvenli-is">Güvenli iş rehberi</Link>
          <Link href="/gizlilik">Gizlilik ve KVKK</Link>
        </div>
      </div>
      <div className="legal">
        Konum verisi: <a href="https://www.geonames.org/" rel="noopener">GeoNames</a> (CC BY 4.0). Fotoğraflar (kırpıldı):{" "}
        <a href="https://commons.wikimedia.org/wiki/File:Moving-boxes.jpg" rel="noopener">MoveON moving</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.tr" rel="noopener">CC BY-SA 4.0</a>),{" "}
        <a href="https://commons.wikimedia.org/wiki/File:Paint_roller_4.jpg" rel="noopener">Michael Cory</a> (<a href="https://creativecommons.org/licenses/by/2.0/deed.tr" rel="noopener">CC BY 2.0</a>), Wikimedia Commons.{" "}
        © {new Date().getFullYear()} HamalBul. İlan içeriklerinden ilan sahipleri sorumludur. Ödemeyi iş tamamlanmadan yapmayın.
      </div>
    </footer>
  );
}
