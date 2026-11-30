export const metadata = { title: "Gizlilik ve KVKK" };

export default function Page() {
  return (
    <div className="wrap page">
      <div className="box box-b prose">
        <h1 className="page-title">Gizlilik ve kişisel verilerin korunması</h1>
        <p className="alert alert-info">Bu metin bir taslaktır. Yayına almadan önce şirket/şahıs bilgilerinizle güncelleyip bir hukukçuya kontrol ettirin.</p>
        <h2>Hangi verileri topluyoruz?</h2>
        <ul>
          <li>Üyelik bilgileri: ad soyad, e-posta, şifrenizin geri döndürülemez özeti (şifrenizin kendisi saklanmaz), il, isteğe bağlı telefon.</li>
          <li>İlan içerikleri ve yüklediğiniz fotoğraflar (fotoğraflardaki konum vb. üst veriler yüklemede silinir).</li>
          <li>Site içi mesajlarınız, değerlendirmeleriniz ve şikayetleriniz.</li>
          <li>Güvenlik amacıyla kısa süreli tutulan IP adresi bazlı istek sayıları.</li>
        </ul>
        <h2>Verileri ne için kullanıyoruz?</h2>
        <p>Hizmeti sunmak, hesabınızı doğrulamak, kötüye kullanımı ve dolandırıcılığı önlemek için. Verileriniz reklam amacıyla üçüncü kişilerle paylaşılmaz.</p>
        <h2>Neler herkese açık?</h2>
        <p>Adınız, hesap türünüz, iliniz, &quot;hakkımda&quot; yazınız, ilanlarınız ve hakkınızdaki değerlendirmeler herkese açıktır. E-posta adresiniz hiçbir zaman gösterilmez. Telefon numaranız yalnızca ilanda göstermeyi seçerseniz ve yalnızca giriş yapmış üyelere gösterilir.</p>
        <h2>Haklarınız</h2>
        <p>6698 sayılı KVKK kapsamında verilerinize erişme, düzeltme ve silinmesini isteme hakkına sahipsiniz. Hesap ayarları sayfasından hesabınızı ve tüm verilerinizi kalıcı olarak silebilirsiniz.</p>
        <h2>Çerezler</h2>
        <p>Yalnızca oturumunuzu açık tutmak için zorunlu bir çerez kullanılır. Takip ya da reklam çerezi kullanılmaz.</p>
      </div>
    </div>
  );
}
