export const metadata = { title: "Güvenli iş rehberi" };

export default function Page() {
  return (
    <div className="wrap page">
      <div className="box box-b prose">
        <h1 className="page-title">Güvenli iş rehberi</h1>
        <h2>Usta ve hamallar için</h2>
        <ul>
          <li>İşe başlamadan önce ücreti, çalışma süresini ve işin kapsamını (kat, ağır eşya, mesafe) yazılı olarak mesajlarda netleştirin.</li>
          <li>Hiçbir işveren size kayıt ücreti, kapora ya da iş kıyafeti parası ödetemez. Bunu isteyen ilanları şikayet edin.</li>
          <li>Ağır yüklerde koruyucu ekipman kullanın; güvensiz bulduğunuz işi reddetme hakkınız var.</li>
        </ul>
        <h2>İşverenler için</h2>
        <ul>
          <li>Ödemeyi iş tamamlandıktan sonra yapın. Peşin para göndermeyin.</li>
          <li>Değerli ve kırılabilir eşyaları önceden belirtin, gerekiyorsa fotoğraflayın.</li>
          <li>Ustanın / hamalın profilindeki değerlendirmelere bakın; iş bitince siz de değerlendirme bırakın.</li>
        </ul>
        <h2>Herkes için</h2>
        <ul>
          <li>Kimlik fotoğrafı, banka şifresi ya da SMS ile gelen kodları kimseyle paylaşmayın.</li>
          <li>Görüşmeleri site içi mesajlarla yapmanız, bir sorun olduğunda kayıt olarak işinize yarar.</li>
          <li>Şüpheli bir ilan görürseniz ilan sayfasındaki &quot;Bu ilanı şikayet et&quot; bağlantısını kullanın.</li>
        </ul>
      </div>
    </div>
  );
}
