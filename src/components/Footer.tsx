import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div>
          <h4>HamalBul</h4>
          <p style={{ margin: 0, maxWidth: 340 }}>
            Taşıma, yükleme ve boşaltma işleri için hamal arayan işverenlerle iş arayan hamalları buluşturan ilan sitesi.
          </p>
        </div>
        <div>
          <h4>İlanlar</h4>
          <Link href="/ilanlar?tip=is">İş ilanları</Link>
          <Link href="/ilanlar?tip=hamal">Hamal ilanları</Link>
          <Link href="/ilan/ver">İlan ver</Link>
        </div>
        <div>
          <h4>Hesap</h4>
          <Link href="/kayit">Üye ol</Link>
          <Link href="/giris">Giriş yap</Link>
          <Link href="/mesajlar">Mesajlarım</Link>
        </div>
        <div>
          <h4>Bilgi</h4>
          <Link href="/kurallar">İlan kuralları</Link>
          <Link href="/guvenli-is">Güvenli iş rehberi</Link>
          <Link href="/gizlilik">Gizlilik ve KVKK</Link>
        </div>
      </div>
      <div className="legal">
        © {new Date().getFullYear()} HamalBul. İlan içeriklerinden ilan sahipleri sorumludur. Ödemeyi iş tamamlanmadan yapmayın.
      </div>
    </footer>
  );
}
