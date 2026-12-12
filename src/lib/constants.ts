export const SITE_NAME = "HamalBul";

export const CITIES = [
  "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin",
  "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur",
  "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan",
  "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul",
  "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kilis", "Kırıkkale", "Kırklareli",
  "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş",
  "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Şanlıurfa", "Siirt", "Sinop",
  "Sivas", "Şırnak", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak",
] as const;

export const CATEGORY_GROUPS = [
  {
    id: "tasima",
    name: "Taşıma & Yük",
    items: [
      { slug: "ev-tasima", name: "Ev Taşıma" },
      { slug: "ofis-tasima", name: "Ofis Taşıma" },
      { slug: "yuk-indirme-bindirme", name: "Yük İndirme / Bindirme" },
      { slug: "tir-kamyon-bosaltma", name: "Tır / Kamyon Boşaltma" },
      { slug: "depo-antrepo", name: "Depo / Antrepo" },
      { slug: "insaat-malzemesi", name: "İnşaat Malzemesi Taşıma" },
      { slug: "mobilya-beyaz-esya", name: "Mobilya / Beyaz Eşya Taşıma" },
      { slug: "hal-pazar", name: "Hal / Pazar" },
      { slug: "fabrika-uretim", name: "Fabrika / Üretim" },
      { slug: "gunluk-isci", name: "Günlük İşçi" },
    ],
  },
  {
    id: "usta",
    name: "Usta & Tadilat",
    items: [
      { slug: "boya-badana", name: "Boya Badana" },
      { slug: "alci-siva", name: "Alçı / Sıva" },
      { slug: "alcipan-asma-tavan", name: "Alçıpan / Asma Tavan" },
      { slug: "parke-dosama", name: "Parke / Laminat Döşeme" },
      { slug: "seramik-fayans", name: "Seramik / Fayans" },
      { slug: "dusakabin", name: "Duşakabin" },
      { slug: "mutfak-banyo", name: "Mutfak / Banyo Yenileme" },
      { slug: "sihhi-tesisat", name: "Sıhhi Tesisat" },
      { slug: "elektrik", name: "Elektrik İşleri" },
      { slug: "kombi-klima", name: "Kombi / Klima Montajı" },
      { slug: "kapi-pencere", name: "Kapı / Pencere / PVC" },
      { slug: "marangoz", name: "Marangoz / Mobilya Montajı" },
      { slug: "duvar-kagidi", name: "Duvar Kağıdı" },
      { slug: "cati-izolasyon", name: "Çatı / İzolasyon" },
      { slug: "mantolama-cephe", name: "Mantolama / Dış Cephe" },
      { slug: "kaynak-demir", name: "Kaynak / Demir Doğrama" },
      { slug: "tadilat-genel", name: "Genel Tadilat" },
      { slug: "temizlik", name: "Temizlik (İnşaat Sonrası vb.)" },
      { slug: "bahce-peyzaj", name: "Bahçe / Peyzaj" },
    ],
  },
  {
    id: "diger",
    name: "Diğer",
    items: [{ slug: "diger", name: "Diğer" }],
  },
] as const;

export type CategorySlug = (typeof CATEGORY_GROUPS)[number]["items"][number]["slug"];
type Category = { readonly slug: CategorySlug; readonly name: string };
export const CATEGORIES: readonly Category[] = CATEGORY_GROUPS.flatMap((g) => g.items as readonly Category[]);
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];
export type GroupId = (typeof CATEGORY_GROUPS)[number]["id"];
export const GROUP_IDS = CATEGORY_GROUPS.map((g) => g.id) as [GroupId, ...GroupId[]];

export function groupOf(slug: string) {
  return CATEGORY_GROUPS.find((g) => (g.items as readonly Category[]).some((c) => c.slug === slug));
}

export function categoryName(slug: string): string {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? "Diğer";
}

export const PRICE_TYPES = {
  HOURLY: "Saatlik",
  DAILY: "Günlük",
  PER_JOB: "İş başı",
  NEGOTIABLE: "Pazarlıklı",
} as const;

export const ROLE_LABEL = { WORKER: "Usta / Hamal", EMPLOYER: "İşveren" } as const;

export const LISTING_TYPE_LABEL = {
  JOB: "Eleman Aranıyor",
  SERVICE: "Hizmet Veren",
} as const;

// URL'de kullanılan kısa tip adları
export const TYPE_PARAM = { is: "JOB", hamal: "SERVICE" } as const;

export const REPORT_REASONS = [
  { value: "dolandiricilik", label: "Dolandırıcılık şüphesi" },
  { value: "yaniltici", label: "Yanıltıcı / gerçek dışı bilgi" },
  { value: "uygunsuz", label: "Uygunsuz / hakaret içeren içerik" },
  { value: "kopya", label: "Mükerrer ilan" },
  { value: "kategori", label: "Yanlış kategori" },
  { value: "diger", label: "Diğer" },
] as const;

export const MAX_IMAGES = 6;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const PAGE_SIZE = 20;

export const MAX_PORTFOLIO = 12;
export const MAX_SAVED_SEARCHES = 10;
