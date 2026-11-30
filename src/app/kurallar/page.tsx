export const metadata = { title: "İlan kuralları" };

export default function Page() {
  return (
    <div className="wrap page">
      <div className="box box-b prose">
        <h1 className="page-title">İlan verme kuralları</h1>
        <p>HamalBul&apos;un herkes için güvenli kalması için ilanlar aşağıdaki kurallara uymalıdır. Kurallara aykırı ilanlar uyarısız kaldırılabilir, tekrarlayan ihlallerde hesap askıya alınır.</p>
        <h2>Genel</h2>
        <ul>
          <li>İlan gerçek bir işe ya da gerçekten verdiğiniz bir hizmete ait olmalıdır.</li>
          <li>Her iş ya da hizmet için tek ilan verin; aynı ilanı tekrar tekrar yayınlamayın.</li>
          <li>Başlık ve açıklamada iş dışı reklam, link ya da başka sitelere yönlendirme bulunmamalıdır.</li>
          <li>Ücret yazıyorsanız gerçek ücreti yazın. Belli değilse &quot;Pazarlıklı&quot; seçin.</li>
        </ul>
        <h2>Yasak içerikler</h2>
        <ul>
          <li>Hakaret, ayrımcılık, tehdit ya da müstehcen içerik.</li>
          <li>Kaçak, yasa dışı ya da tehlikeli madde taşıma işleri.</li>
          <li>Kapora, ön ödeme ya da &quot;kayıt ücreti&quot; talep eden ilanlar.</li>
          <li>Başkasına ait kişisel bilgiler, kimlik ve banka bilgileri.</li>
        </ul>
        <h2>İşçi hakları</h2>
        <p>İşverenler; çalışma süresi, ücret ve iş güvenliği konusunda yürürlükteki mevzuata uymakla yükümlüdür. HamalBul yalnızca ilan platformudur, taraflar arasındaki iş ilişkisine taraf değildir.</p>
      </div>
    </div>
  );
}
