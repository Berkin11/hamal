# HamalBul

Hamal arayan işverenlerle iş arayan hamalları buluşturan ilan sitesi (sahibinden tarzı).

**Teknoloji:** Next.js 15 (App Router, Server Actions) · TypeScript · PostgreSQL + Prisma · sharp (görsel işleme) · nodemailer (SMTP)

## Özellikler

- **İki hesap türü:** Kayıtta *Hamal* veya *İşveren* seçilir.
  - İşveren → **İş ilanı** ("Hamal aranıyor"): iş tarihi, kaç kişi, kat, asansör, ücret
  - Hamal → **Hizmet ilanı** ("İş arıyorum"): deneyim, araç, müsaitlik, ücret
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
