// İl / ilçe listesi ve yaklaşık ilçe merkezi koordinatları.
// Kaynaklar: ilçe adları turkey-neighbourhoods (MIT); koordinatlar GeoNames (CC BY 4.0, geonames.org).
import data from "./districts.json";

type Data = { provinces: Record<string, [number, number]>; districts: Record<string, Record<string, [number, number]>> };
const D = data as unknown as Data;

export function districtsOf(city: string): string[] {
  return Object.keys(D.districts[city] ?? {});
}

export function isValidDistrict(city: string, district: string): boolean {
  return !!D.districts[city]?.[district];
}

/** İlçe merkezi (yoksa il merkezi) koordinatı */
export function coordsFor(city: string, district?: string | null): { lat: number; lng: number } | null {
  const d = district ? D.districts[city]?.[district] : undefined;
  const p = d ?? D.provinces[city];
  return p ? { lat: p[0], lng: p[1] } : null;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Verilen nokta etrafında km yarıçaplı kaba sınır kutusu (veritabanı ön filtresi için) */
export function boundingBox(lat: number, lng: number, km: number) {
  const dLat = km / 111;
  const dLng = km / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}

export const NEAR_RADII = [5, 10, 25, 50] as const;

/** Türkçe karakterleri sadeleştirip URL parçası üretir: "Kadıköy" -> "kadikoy" */
export function slugify(s: string): string {
  return s
    .replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase()
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const citySlugMap = new Map(Object.keys(D.districts).map((c) => [slugify(c), c]));
export function cityFromSlug(slug: string): string | undefined {
  return citySlugMap.get(slug);
}
export function districtFromSlug(city: string, slug: string): string | undefined {
  return districtsOf(city).find((d) => slugify(d) === slug);
}
