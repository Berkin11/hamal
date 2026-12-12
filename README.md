# HamalBul

Hamal arayan işverenlerle iş arayan hamalları buluşturan ilan sitesi (sahibinden tarzı).

**Teknoloji:** Next.js 15 (App Router, Server Actions) · TypeScript · PostgreSQL + Prisma · sharp (görsel işleme) · nodemailer (SMTP)

## Özellikler

- **Tek hesap, iki ilan türü:** Herkes hem **iş ilanı** ("Eleman aranıyor") hem **hizmet ilanı** ("Hizmet veriyorum") verebilir.
- **Kategoriler:** Taşıma & Yük ve Usta & Tadilat (boya badana, parke, seramik, duşakabin, tesisat, elektrik…) grupları
- **İlçe listesi + "Yakınımdaki ilanlar":** 81 il / 973 ilçe; mesafe ilçe merkezine göre hesaplanır (konum verisi GeoNames, CC BY 4.0)
- **Teklif sistemi:** İş ilanı veren "teklif al" seçerse ustalar fiyat teklifi verir; ilan sahibi karşılaştırıp kabul eder
- **Anlaşma → iş tamamlandı → puanlama:** Puan yalnızca tamamlanmış işlerden sonra verilebilir; profilde tamamlanan iş sayısı
- **Firma hesabı:** Firma adı, logo, ekip; vergi no ile yönetici onaylı "Doğrulanmış firma" rozeti (Yönetim → Firma onayları)
- **Portfolyo:** Profilde en fazla 12 iş fotoğrafı (önce/sonra)
- **İlan süresi:** 30 gün; "30 gün uzat" ile yenilenir
- **Kayıtlı arama:** Günlük e-posta özeti + anında telefon bildirimi
- **PWA:** Ana ekrana eklenebilir; yeni mesaj/teklif/kayıtlı arama için telefon bildirimi (Web Push)
- **SEO:** /hizmet/[kategori]/[il]/[ilçe] sayfaları, site haritası, robots.txt, JSON-LD; **fiyat rehberi** (/fiyat-rehberi)
- Ücret tipi: saatlik / günlük / iş başı / pazarlıklı
- **Arama ve filtre:** tip, kategori, il/ilçe, ücret aralığı, kelime/ilan no, sıralama, sayfalama
- **İlan detayı:** galeri, bilgi tablosu, görüntülenme sayısı, ilan sahibi kartı, puan
- **Mesajlaşma:** ilan bazlı konuşmalar, gelen kutusu, okunmamış rozeti, 4 sn'de bir otomatik yenileme
  - İş ilanlarına yalnızca hamallar, hamal ilanlarına yalnızca işverenler yazabilir
- **Telefon göster:** ilan sahibi isterse; numara yalnızca giriş yapmış üyelere, butona basınca gösterilir (HTML'de yer almaz)
- **Fotoğraf:** ilan başına en fazla 6 adet, 5 MB. Görseller yeniden kodlanır, EXIF/GPS silinir
- **Puanlama/yorum:** yalnızca karşılıklı mesajlaşmış kullanıcılar birbirini değerlendirebilir
- Favoriler, İlanlarım (düzenle / pasife al / sil), profil sayfası, hesap ayarları, hesap silme
- **Zorunlu e-posta doğrulama**, şifremi unuttum
- **Yönetim paneli:** şikayetler, ilan kaldırma/geri alma, kullanıcı engelleme

## Güvenlik önlemleri

| Konu | Önlem |
|---|---|
| Şifreler | scrypt + rastgele salt, zamanlama-sabit karşılaştırma |
| Oturum | 256-bit rastgele jeton, DB'de SHA-256 özeti, `HttpOnly` + `Secure` + `SameSite=Lax` + `__Host-` çerezi |
| E-posta tespiti | Kayıt / şifre sıfırlama / giriş hataları hesabın var olup olmadığını sızdırmaz |
| CSRF | Server Actions'ın Origin kontrolü + SameSite çerez |
| XSS | React kaçışlaması, `dangerouslySetInnerHTML` yok, nonce tabanlı sıkı CSP |
| SQL injection | Prisma parametreli sorgular |
| Yetki | Her işlemde sunucu tarafında sahiplik kontrolü (başkasının ilanı/mesajı → 404) |
| Rate limit | Postgres tabanlı: giriş, kayıt, mesaj, ilan, şikayet, telefon gösterme |
| Dosya yükleme | Boyut limiti, sharp ile çözümleme + yeniden kodlama (zararlı dosya reddedilir), metadata temizleme, tahmin edilemez dosya adları |
| Açık yönlendirme | `next` parametresi yalnızca site içi yollar |
| Başlıklar | HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy |
| Doğrulama | Tüm girdiler Zod ile doğrulanır, kontrol karakterleri temizlenir |

## Yerel geliştirme

```bash
cp .env.example .env        # DATABASE_URL'i düzenleyin
npm install
npx prisma migrate dev      # tabloları oluşturur
npm run db:seed             # örnek veri (demo hesap şifresi: Demo1234)
npm run dev
```

SMTP ayarlanmamışsa doğrulama/şifre sıfırlama linkleri **sunucu konsoluna** yazılır.

Demo hesaplar (seed sonrası): `admin@hamalbul.test`, `isveren@hamalbul.test`, `hamal@hamalbul.test` — şifre `Demo1234`.

## Yayına alma

### 1. Veritabanı
Neon, Supabase, Railway vb. bir PostgreSQL oluşturup `DATABASE_URL`'i alın.

### 2. E-posta (zorunlu)
Kayıt doğrulaması için SMTP gerekir. Örn. [Resend](https://resend.com), Brevo, Amazon SES ya da Gmail uygulama şifresi.
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` değişkenlerini girin. Gönderen alan adınız için SPF/DKIM ayarlayın, yoksa mailler spama düşer.

### 3. Fotoğraf depolama
- **Vercel Blob (en kolay):** Vercel'de projeye bir Blob store bağlayın; `BLOB_READ_WRITE_TOKEN` otomatik eklenir, başka ayar gerekmez. Fotoğraflar tarayıcıda küçültülerek yüklenir (Vercel'in 4,5 MB istek sınırı için).
- **Vercel / sunucusuz:** disk kalıcı değildir → S3 uyumlu depolama **zorunlu** (Cloudflare R2 önerilir, çıkış ücreti yok). `S3_*` değişkenlerini doldurun, bucket'ı herkese açık okunur yapın ve `S3_PUBLIC_URL`'e o adresi yazın.
- **VPS:** `UPLOAD_DIR` kalıcı bir klasör olsun (yedekleyin).

### 4. Ortam değişkenleri
`.env.example` dosyasındaki tümü. Özellikle:
- `APP_URL=https://alanadiniz.com` (e-posta linkleri için)
- `TRUST_PROXY=1` — Vercel/nginx/Cloudflare arkasında **mutlaka**. nginx kullanıyorsanız `proxy_set_header X-Real-IP $remote_addr;` ekleyin. Gerçek IP okunamazsa IP bazlı rate limit devre dışı kalır (log'a uyarı düşer).

### 5. Derleme ve başlatma
```bash
npm ci
npm run db:deploy     # migration'ları uygular
npm run build
npm start
```
Vercel'de Build Command: `npm run db:deploy && npm run build`.

### 5b. Bildirim anahtarları ve zamanlanmış görev
```bash
npx web-push generate-vapid-keys   # ya da: node -e "console.log(require('web-push').generateVAPIDKeys())"
```
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (site adresi ya da mailto:)
- `CRON_SECRET`: uzun rastgele bir değer. `vercel.json` içindeki günlük görev (`/api/cron/daily`) bu şifreyle çağrılır; Supabase'in uyumasını önler, kayıtlı arama özetlerini gönderir, eski kayıtları temizler.

### 6. Yönetici hesabı
Siteden normal kayıt olup e-postanızı doğrulayın, sonra:
```bash
npm run make-admin -- eposta@adresiniz.com
```

### Yayına almadan önce
- `/gizlilik` sayfasındaki KVKK metni **taslaktır**; kendi bilgilerinizle güncelleyip bir hukukçuya kontrol ettirin.
- Yayındaki veritabanında `db:seed` çalıştırmayın.
- HTTPS zorunludur (oturum çerezi `Secure`).

### Supabase kullanıyorsanız
Tabloları `public` şemasına koymayın: Supabase o şemayı anonim API ile dışarı açar. Ayrı bir şema ve kullanıcı oluşturup `DATABASE_URL`'e `?schema=hamal` ekleyin (Session pooler adresi, kullanıcı adı `rol.proje-ref` biçiminde).
