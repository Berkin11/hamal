// Geliştirme için örnek veri. YAYINDAKİ veritabanında çalıştırmayın.
import { PrismaClient, type PriceType } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";
import { coordsFor } from "../src/lib/locations";

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error("Seed üretim ortamında çalıştırılmaz.");
  process.exit(1);
}

const db = new PrismaClient();

function hash(pw: string) {
  const salt = randomBytes(16);
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", 16384, 8, 1, salt.toString("base64"), key.toString("base64")].join("$");
}

const PW = "Demo1234";
const days = (n: number) => new Date(Date.now() - n * 86400_000 - Math.random() * 36e5 * 10);

async function main() {
  const passwordHash = hash(PW);
  const mk = (email: string, name: string, role: "WORKER" | "EMPLOYER", city: string, phone: string | null, extra = {}) =>
    db.user.upsert({
      where: { email },
      update: {},
      create: { email, name, role, city, phone, passwordHash, emailVerifiedAt: new Date(), createdAt: days(200 + Math.random() * 300), ...extra },
    });

  const admin = await mk("admin@hamalbul.test", "Site Yöneticisi", "EMPLOYER", "İstanbul", null, { isAdmin: true });
  const e1 = await mk("isveren@hamalbul.test", "Yıldız Nakliyat", "EMPLOYER", "İstanbul", "5321234567", { bio: "2009'dan beri İstanbul içi ev ve ofis taşımacılığı yapıyoruz. Yoğun dönemlerde ekibimize günlük hamal alıyoruz." });
  const e2 = await mk("depo@hamalbul.test", "Kuzey Lojistik Depo", "EMPLOYER", "Kocaeli", "5339876543");
  const e3 = await mk("ayse@hamalbul.test", "Ayşe Demirtaş", "EMPLOYER", "Ankara", null);
  const e4 = await mk("hal@hamalbul.test", "Antalya Toptancı Hali - Kaya Ticaret", "EMPLOYER", "Antalya", "5051112233");
  const w1 = await mk("hamal@hamalbul.test", "Mehmet Arslan", "WORKER", "İstanbul", "5427654321", { bio: "12 yıldır ev ve ofis taşıma işlerinde çalışıyorum. Piyano, kasa gibi ağır eşyalarda deneyimliyim. 4 kişilik ekibim var." });
  const w2 = await mk("hasan@hamalbul.test", "Hasan Çelik", "WORKER", "İzmir", "5367778899");
  const w3 = await mk("emre@hamalbul.test", "Emre Kılıç", "WORKER", "Ankara", null);
  const w4 = await mk("ekip@hamalbul.test", "Güçlü Kollar Ekibi", "WORKER", "Bursa", "5443332211", { bio: "6 kişilik ekibiz. Tır, konteyner boşaltma ve fabrika yükleme işleri yapıyoruz. Kamyonetimiz var." });

  if ((await db.listing.count()) > 0) {
    console.log("İlanlar zaten var, atlanıyor.");
    return;
  }

  type L = {
    owner: string; type: "JOB" | "SERVICE"; title: string; description: string; category: string; city: string; district?: string;
    priceType: PriceType; price?: number; ago: number; workersNeeded?: number; floor?: number; hasElevator?: boolean; workDate?: number;
    experience?: number; hasVehicle?: boolean; availability?: string; showPhone?: boolean;
  };
  const L: L[] = [
    { owner: e1.id, type: "JOB", title: "Kadıköy'de 3+1 ev taşıma için 3 hamal aranıyor", category: "ev-tasima", city: "İstanbul", district: "Kadıköy", priceType: "DAILY", price: 2500, ago: 0.2, workersNeeded: 3, floor: 4, hasElevator: false, workDate: 3, showPhone: true,
      description: "Cumartesi sabah 08:00'de başlayacak ev taşıma işi için 3 kişilik ekip arıyoruz.\n\n- 3+1 daire, 4. kat, asansör yok\n- Çift kapılı buzdolabı, 3'lü koltuk takımı, yemek masası\n- Kamyon ve ambalaj malzemesi bizden\n- Öğle yemeği verilecek\n\nİş ortalama 6-7 saat sürer. Ödeme iş bitiminde elden yapılır." },
    { owner: e2.id, type: "JOB", title: "Gebze depoya hafta içi günlük forklift yardımcısı ve hamal", category: "depo-antrepo", city: "Kocaeli", district: "Gebze", priceType: "DAILY", price: 1800, ago: 0.5, workersNeeded: 5, workDate: 2,
      description: "Gebze OSB'deki depomuzda koli indirme, paletleme ve sevkiyat hazırlığı için günlük çalışacak arkadaşlar arıyoruz.\n\nÇalışma saatleri 08:00-18:00, öğle yemeği ve servis var. En az 1 hafta çalışabilecek kişiler tercih sebebidir." },
    { owner: e4.id, type: "JOB", title: "Toptancı halinde sabah kasa indirme — her gün 05:00", category: "hal-pazar", city: "Antalya", district: "Muratpaşa", priceType: "DAILY", price: 1200, ago: 1, workersNeeded: 2, showPhone: true,
      description: "Her sabah 05:00-10:00 arası gelen kamyonlardan sebze-meyve kasası indirme işi. Sürekli çalışacak 2 kişi arıyoruz. Haftalık ödeme yapılır." },
    { owner: e3.id, type: "JOB", title: "Çankaya'da piyano 2. kattan zemine indirilecek", category: "mobilya-beyaz-esya", city: "Ankara", district: "Çankaya", priceType: "PER_JOB", price: 3000, ago: 1.4, workersNeeded: 4, floor: 2, hasElevator: false, workDate: 5,
      description: "Duvar piyanosu (yaklaşık 230 kg) 2. kattaki daireden apartman girişine indirilecek. Merdiven dar, deneyimli ekip arıyorum. Kayış ve ekipmanı olan tercih edilir." },
    { owner: e1.id, type: "JOB", title: "Beşiktaş ofis taşıma — 40 masa, arşiv dolapları", category: "ofis-tasima", city: "İstanbul", district: "Beşiktaş", priceType: "PER_JOB", price: 1500, ago: 2, workersNeeded: 6, floor: 7, hasElevator: true, workDate: 8,
      description: "Hafta sonu yapılacak ofis taşıma işi. 40 çalışma masası, sandalyeler, metal arşiv dolapları ve sunucu kabini. Yük asansörü mevcut. Kişi başı ücret yazılmıştır." },
    { owner: e2.id, type: "JOB", title: "Konteyner boşaltma — 40'lık, dökme koli", category: "tir-kamyon-bosaltma", city: "Kocaeli", district: "Dilovası", priceType: "PER_JOB", price: 900, ago: 2.5, workersNeeded: 4,
      description: "40 feet konteynerden dökme halde yaklaşık 1800 koli boşaltılacak. Koliler 8-15 kg arası. 4 kişilik ekip ortalama 4 saatte bitirir." },
    { owner: e3.id, type: "JOB", title: "Tadilat sonrası moloz torbalarını aşağı indirme", category: "insaat-malzemesi", city: "Ankara", district: "Keçiören", priceType: "NEGOTIABLE", ago: 3, workersNeeded: 2, floor: 3, hasElevator: false,
      description: "Banyo ve mutfak tadilatından kalan yaklaşık 60 torba moloz 3. kattan indirilip konteynere atılacak. Ücreti yerinde görüp konuşabiliriz." },
    { owner: e4.id, type: "JOB", title: "Seracılık sezonu: kasa yükleme için 10 işçi", category: "gunluk-isci", city: "Antalya", district: "Kumluca", priceType: "DAILY", price: 1100, ago: 4, workersNeeded: 10,
      description: "Domates sezonu boyunca seralardan kasa taşıma ve kamyona yükleme işi. Konaklama imkanı var. Sezon sonuna kadar çalışacak kişiler tercih edilir." },
    { owner: e1.id, type: "JOB", title: "Üsküdar'da 2+1 ev eşyası depoya taşınacak", category: "ev-tasima", city: "İstanbul", district: "Üsküdar", priceType: "HOURLY", price: 350, ago: 5, workersNeeded: 2, floor: 1, hasElevator: false,
      description: "Kısa mesafeli bir taşıma, eşyalar Ümraniye'deki depoya götürülecek. Kamyonet bizden. Saatlik ücretlendirme yapılacak, tahmini 4 saat." },
    { owner: e2.id, type: "JOB", title: "Fabrikada üretim hattı besleme ve palet taşıma", category: "fabrika-uretim", city: "Kocaeli", district: "Çayırova", priceType: "DAILY", price: 1700, ago: 6, workersNeeded: 3,
      description: "Plastik enjeksiyon fabrikasında hammadde çuvallarının (25 kg) hatta taşınması ve mamul paletlerin depoya alınması. Vardiyalı çalışma." },

    { owner: e3.id, type: "JOB", title: "Yenimahalle'de 3+1 daire komple boya badana", category: "boya-badana", city: "Ankara", district: "Yenimahalle", priceType: "PER_JOB", price: 18000, ago: 0.4, workersNeeded: 2, floor: 5, hasElevator: true, workDate: 6,
      description: "3+1, yaklaşık 120 m² daire. Tavanlar dahil tüm odalar silikonlu iç cephe boyası ile boyanacak, iki kat. Malzemeyi ben alacağım, ustanın marka önerisi olursa memnun olurum. Eşyalar odanın ortasında örtülü olacak." },
    { owner: e1.id, type: "JOB", title: "Banyoya duşakabin montajı ve silikon yenileme", category: "dusakabin", city: "İstanbul", district: "Ataşehir", priceType: "PER_JOB", price: 2500, ago: 0.9, workersNeeded: 1,
      description: "90x90 köşe duşakabin (kutusunda, satın alındı) monte edilecek. Ayrıca küvet kenarındaki eski silikonlar sökülüp yenilenecek. Hafta içi akşam ya da cumartesi uygun." },
    { owner: e3.id, type: "JOB", title: "Salon ve koridora laminat parke döşenecek (45 m²)", category: "parke-dosama", city: "Ankara", district: "Etimesgut", priceType: "PER_JOB", price: 9000, ago: 1.6, workersNeeded: 2,
      description: "Eski halıfleks sökülecek, şilte serilip 8 mm laminat parke döşenecek, süpürgelikler takılacak. Parke ve süpürgelik hazır." },
    { owner: w2.id, type: "SERVICE", title: "Boya badana, alçı ve saten işleri — 15 yıllık usta", category: "boya-badana", city: "İzmir", district: "Buca", priceType: "DAILY", price: 3500, ago: 0.6, experience: 15, hasVehicle: true, availability: "Hafta içi ve cumartesi", showPhone: true,
      description: "İç cephe boya, saten alçı, tavan ve kartonpiyer işleri yapıyorum. Temiz çalışırım, eşyaları örterim, iş bitince temizlik yaparım. Ücretsiz keşfe gelirim." },
    { owner: w3.id, type: "SERVICE", title: "Seramik, fayans ve banyo yenileme ustası", category: "seramik-fayans", city: "Ankara", district: "Çankaya", priceType: "NEGOTIABLE", ago: 2.8, experience: 9, hasVehicle: false,
      description: "Banyo ve mutfak seramik, fayans, granit döşeme. Kırım ve moloz atımı dahil anahtar teslim banyo yenileme yapıyoruz. Fiyat m² ve malzemeye göre değişir." },
    { owner: w4.id, type: "SERVICE", title: "Sıhhi tesisat ve kombi bakım — acil servis", category: "sihhi-tesisat", city: "Bursa", district: "Nilüfer", priceType: "PER_JOB", price: 750, ago: 3.2, experience: 11, hasVehicle: true, availability: "7/24 acil",
      description: "Su kaçağı tespiti, musluk/batarya değişimi, gider açma, petek temizliği ve kombi bakımı. Fiyat standart servis ücretidir, parça hariç." },
    { owner: w1.id, type: "SERVICE", title: "Tecrübeli 4 kişilik ekip — ev ve ofis taşıma, piyano", category: "ev-tasima", city: "İstanbul", district: "Avrupa Yakası", priceType: "DAILY", price: 2200, ago: 0.3, experience: 12, hasVehicle: false, availability: "Her gün, hafta sonu dahil", showPhone: true,
      description: "12 yıllık tecrübemle ev, ofis taşıma ve ağır eşya işleri yapıyorum. 4 kişilik ekibimle birlikte çalışıyorum.\n\n- Piyano, çelik kasa, büyük beyaz eşya\n- Mobilya söküm ve kurulum\n- Kayış, battaniye ve el arabası ekipmanımız var\n\nFiyat kişi başı günlüktür. Kısa işler için saatlik de çalışırız." },
    { owner: w2.id, type: "SERVICE", title: "İzmir'de günlük hamallık — yükleme boşaltma", category: "yuk-indirme-bindirme", city: "İzmir", district: "Bornova", priceType: "HOURLY", price: 300, ago: 0.8, experience: 5, hasVehicle: false, availability: "Hafta içi 07:00–19:00", showPhone: true,
      description: "Bornova ve çevresinde kamyon yükleme-boşaltma, depo düzenleme, eşya taşıma işleri yapıyorum. Düzenli iş verenlerle uzun süreli çalışabilirim." },
    { owner: w4.id, type: "SERVICE", title: "Tır ve konteyner boşaltma — 6 kişilik ekip, kamyonetli", category: "tir-kamyon-bosaltma", city: "Bursa", district: "Nilüfer", priceType: "PER_JOB", price: 6000, ago: 1.2, experience: 8, hasVehicle: true, availability: "7/24, gece işleri dahil", showPhone: true,
      description: "Bursa, Kocaeli ve Sakarya'da tır, konteyner boşaltma ve yükleme işleri yapıyoruz. 6 kişilik düzenli ekibiz. 40'lık konteyner ortalama 3 saatte boşaltılır.\n\nFiyat konteyner başıdır; içeriğe göre değişir, mesaj atın konuşalım." },
    { owner: w3.id, type: "SERVICE", title: "Öğrenciyim, hafta sonları taşıma işlerine yardımcı olurum", category: "gunluk-isci", city: "Ankara", district: "Yenimahalle", priceType: "NEGOTIABLE", ago: 2.2, experience: 1, hasVehicle: false, availability: "Cumartesi ve pazar",
      description: "Üniversite öğrencisiyim. Hafta sonları ev taşıma, depo düzenleme ya da günlük işlerde çalışabilirim. Dakik ve güvenilirim." },
    { owner: w1.id, type: "SERVICE", title: "Beyaz eşya ve mobilya taşıma — tek parça da olur", category: "mobilya-beyaz-esya", city: "İstanbul", district: "Şişli", priceType: "PER_JOB", price: 800, ago: 3.5, experience: 12, hasVehicle: false,
      description: "Tek bir buzdolabı, çamaşır makinesi ya da dolap için de geliyoruz. Kat çıkarma-indirme işlerinde fiyat kat sayısına göre değişir." },
    { owner: w2.id, type: "SERVICE", title: "İnşaat malzemesi kat çıkarma — çimento, alçı, seramik", category: "insaat-malzemesi", city: "İzmir", district: "Karşıyaka", priceType: "PER_JOB", price: 1500, ago: 4.5, experience: 5, hasVehicle: false,
      description: "Şantiye ve tadilat işlerinde malzeme taşıma. Çimento, alçı torbası, seramik kolisi kat çıkarma. Fiyat 100 torba / 3 kat için örnektir." },
    { owner: w4.id, type: "SERVICE", title: "Fabrika ve depo işleri için sözleşmeli ekip", category: "depo-antrepo", city: "Bursa", district: "Osmangazi", priceType: "DAILY", price: 1600, ago: 7, experience: 8, hasVehicle: true,
      description: "Haftalık ya da aylık anlaşmayla depo ve fabrikalara ekip veriyoruz. Forklift ehliyetli arkadaşımız da var." },
  ];

  for (const l of L) {
    const { ago, workDate, owner, ...rest } = l;
    const created = days(ago);
    await db.listing.create({
      data: {
        ...rest,
        ownerId: owner,
        price: rest.priceType === "NEGOTIABLE" ? null : rest.price ?? null,
        workDate: workDate != null ? new Date(Date.parse(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z") + workDate * 86400_000) : null,
        createdAt: created,
        expiresAt: new Date(+created + 30 * 86400_000),
        lat: coordsFor(rest.city, rest.district)?.lat ?? null,
        lng: coordsFor(rest.city, rest.district)?.lng ?? null,
        acceptsOffers: rest.type === "JOB" && rest.category !== "ev-tasima" && !!(["boya-badana", "parke-dosama", "dusakabin"] as string[]).includes(rest.category),
        viewCount: Math.floor(Math.random() * 400),
      },
    });
  }

  // Örnek konuşma ve değerlendirme
  const job = await db.listing.findFirstOrThrow({ where: { ownerId: e1.id, type: "JOB" }, orderBy: { createdAt: "desc" } });
  if (await db.conversation.findFirst({ where: { starterId: w1.id, ownerId: e1.id } })) {
    console.log(`Örnek veri eklendi. Tüm demo hesapların şifresi: ${PW}`);
    return;
  }
  const conv = await db.conversation.create({
    data: { listingId: job.id, starterId: w1.id, ownerId: e1.id, lastMessageAt: new Date(), starterReadAt: new Date() },
  });
  await db.message.createMany({
    data: [
      { conversationId: conv.id, senderId: w1.id, body: "Merhaba, cumartesi için 3 kişilik ekibimle müsaitim. Koltuk takımı kapıdan geçiyor mu, söküm gerekir mi?", createdAt: new Date(Date.now() - 3600_000) },
      { conversationId: conv.id, senderId: e1.id, body: "Merhaba Mehmet usta, söküm gerekmiyor. 08:00'de adreste olabilir misiniz?", createdAt: new Date(Date.now() - 1800_000) },
      { conversationId: conv.id, senderId: w1.id, body: "Olur, 07:45'te orada oluruz.", createdAt: new Date(Date.now() - 600_000) },
    ],
  });
  await db.review.createMany({
    data: [
      { reviewerId: e1.id, revieweeId: w1.id, rating: 5, comment: "Zamanında geldiler, hiçbir eşyaya zarar vermeden işi bitirdiler. Tavsiye ederim." },
      { reviewerId: w1.id, revieweeId: e1.id, rating: 4, comment: "Ödeme iş bitiminde eksiksiz yapıldı." },
    ],
    skipDuplicates: true,
  });
  void admin;
  console.log(`Örnek veri eklendi. Tüm demo hesapların şifresi: ${PW}`);
}

main().finally(() => db.$disconnect());
