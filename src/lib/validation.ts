import { z } from "zod";
import { CATEGORY_SLUGS, CITIES } from "./constants";

// Kontrol karakterlerini temizle (satır sonu ve sekme hariç), baştaki/sondaki boşlukları kırp
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, "").trim();

export const text = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `${label} zorunludur.` })
    .transform(clean)
    .pipe(
      z
        .string()
        .min(min, min <= 1 ? `${label} zorunludur.` : `${label} en az ${min} karakter olmalı.`)
        .max(max, `${label} en fazla ${max} karakter olabilir.`),
    );

const optionalText = (max: number, label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? clean(v) : ""))
    .pipe(z.string().max(max, `${label} en fazla ${max} karakter olabilir.`))
    .transform((v) => v || null);

export const emailSchema = z
  .string({ required_error: "E-posta zorunludur." })
  .trim()
  .toLowerCase()
  .max(254, "E-posta çok uzun.")
  .email("Geçerli bir e-posta adresi girin.");

export const passwordSchema = z
  .string({ required_error: "Şifre zorunludur." })
  .min(8, "Şifre en az 8 karakter olmalı.")
  .max(128, "Şifre en fazla 128 karakter olabilir.")
  .refine((p) => /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(p) && /\d/.test(p), "Şifre en az bir harf ve bir rakam içermeli.");

// Türkiye cep telefonu: 5XX XXX XX XX -> "5XXXXXXXXX" olarak saklanır
export const phoneSchema = z
  .string()
  .optional()
  .transform((v) => (v ?? "").replace(/\D/g, ""))
  .transform((d) => (d.startsWith("90") && d.length === 12 ? d.slice(2) : d.startsWith("0") ? d.slice(1) : d))
  .refine((d) => d === "" || /^5\d{9}$/.test(d), "Geçerli bir cep telefonu girin (5XX XXX XX XX).")
  .transform((d) => d || null);

export const citySchema = z.enum(CITIES, { errorMap: () => ({ message: "Geçerli bir il seçin." }) });

export const registerSchema = z.object({
  role: z.enum(["WORKER", "EMPLOYER"], { errorMap: () => ({ message: "Hamal mı işveren mi olduğunuzu seçin." }) }),
  name: text(3, 60, "Ad soyad"),
  email: emailSchema,
  password: passwordSchema,
  phone: phoneSchema,
  city: citySchema,
  terms: z.literal("on", { errorMap: () => ({ message: "Kullanım koşullarını kabul etmelisiniz." }) }),
});

export const profileSchema = z.object({
  name: text(3, 60, "Ad soyad"),
  phone: phoneSchema,
  city: citySchema,
  bio: optionalText(500, "Hakkımda"),
});

const optInt = (min: number, max: number, label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== "" ? Number(v) : null))
    .refine((n) => n === null || (Number.isInteger(n) && n >= min && n <= max), `${label} ${min}–${max} arasında olmalı.`);

const yesNo = z
  .string()
  .optional()
  .transform((v) => (v === "yes" ? true : v === "no" ? false : null));

export const listingSchema = z
  .object({
    title: text(10, 90, "Başlık"),
    description: text(30, 4000, "Açıklama"),
    category: z.enum(CATEGORY_SLUGS, { errorMap: () => ({ message: "Kategori seçin." }) }),
    city: citySchema,
    district: optionalText(40, "İlçe"),
    priceType: z.enum(["HOURLY", "DAILY", "PER_JOB", "NEGOTIABLE"], { errorMap: () => ({ message: "Ücret tipini seçin." }) }),
    price: optInt(1, 1_000_000, "Ücret"),
    showPhone: z.string().optional().transform((v) => v === "on"),
    workDate: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Geçerli bir tarih girin.")
      .transform((v) => (v ? new Date(`${v}T00:00:00.000Z`) : null))
      .refine((d) => d === null || !Number.isNaN(d.getTime()), "Geçerli bir tarih girin."),
    workersNeeded: optInt(1, 100, "Kişi sayısı"),
    floor: optInt(-5, 60, "Kat"),
    hasElevator: yesNo,
    experience: optInt(0, 60, "Deneyim yılı"),
    hasVehicle: yesNo,
    availability: optionalText(120, "Müsaitlik"),
  })
  .superRefine((v, ctx) => {
    if (v.priceType !== "NEGOTIABLE" && v.price == null) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Ücret girin ya da 'Pazarlıklı' seçin." });
    }
  });

export const messageSchema = text(1, 2000, "Mesaj");

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Puan seçin.").max(5),
  comment: optionalText(500, "Yorum"),
});

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Geçersiz bilgi.";
}

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "_");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

export function formObject(fd: FormData): Record<string, string> {
  const o: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) o[k] = v;
  return o;
}
