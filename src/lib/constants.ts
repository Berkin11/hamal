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

export const CATEGORIES = [
  { slug: "ev-tasima", name: "Ev Taşıma" },
  { slug: "ofis-tasima", name: "Ofis Taşıma" },
  { slug: "yuk-indirme-bindirme", name: "Yük İndirme / Bindirme" },
  { slug: "tir-kamyon-bosaltma", name: "Tır / Kamyon Boşaltma" },
  { slug: "depo-antrepo", name: "Depo / Antrepo" },
  { slug: "insaat-malzemesi", name: "İnşaat Malzemesi" },
  { slug: "mobilya-beyaz-esya", name: "Mobilya / Beyaz Eşya" },
  { slug: "hal-pazar", name: "Hal / Pazar" },
  { slug: "fabrika-uretim", name: "Fabrika / Üretim" },
  { slug: "gunluk-isci", name: "Günlük İşçi" },
  { slug: "diger", name: "Diğer" },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];

export function categoryName(slug: string): string {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? "Diğer";
}

export const PRICE_TYPES = {
  HOURLY: "Saatlik",
  DAILY: "Günlük",
  PER_JOB: "İş başı",
  NEGOTIABLE: "Pazarlıklı",
} as const;

export const ROLE_LABEL = { WORKER: "Hamal", EMPLOYER: "İşveren" } as const;

export const LISTING_TYPE_LABEL = {
  JOB: "Hamal Aranıyor",
  SERVICE: "Hamal / Hizmet Veren",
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
