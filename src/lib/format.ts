import { PRICE_TYPES } from "./constants";

const TZ = "Europe/Istanbul";

export function formatPrice(priceType: keyof typeof PRICE_TYPES, price: number | null, acceptsOffers?: boolean): string {
  if (price == null && acceptsOffers) return "Teklif usulü";
  if (priceType === "NEGOTIABLE" || price == null) return "Pazarlıklı";
  const n = new Intl.NumberFormat("tr-TR").format(price);
  const suffix = priceType === "HOURLY" ? " / saat" : priceType === "DAILY" ? " / gün" : " / iş";
  return `${n} TL${suffix}`;
}

export function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "2-digit", month: "long", year: "numeric" }).format(d);
}

export function formatShortDate(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

export function formatDateTime(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: TZ, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

/** Saat dilimi kaydırması olmadan, gün olarak saklanan tarihler (iş tarihi) */
export function formatWorkDate(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric", weekday: "long" }).format(d);
}

export function formatTime(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);
}

export function memberSince(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, month: "long", year: "numeric" }).format(d);
}

export function maskPhone(p: string): string {
  const digits = p.replace(/\D/g, "");
  return `0 (${digits.slice(-10, -7)}) ${digits.slice(-7, -4)} ** **`;
}

export function prettyPhone(p: string): string {
  const d = p.replace(/\D/g, "").slice(-10);
  return `0 (${d.slice(0, 3)}) ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8, 10)}`;
}

export function formatTL(n: number): string {
  return `${new Intl.NumberFormat("tr-TR").format(n)} TL`;
}

/** İlan bitiş tarihine kalan gün (negatifse süresi dolmuş) */
export function daysLeft(expiresAt: Date): number {
  return Math.ceil((+expiresAt - Date.now()) / 86400_000);
}
