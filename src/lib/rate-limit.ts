import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Postgres tabanlı sabit pencereli sayaç. Sunucusuz ortamlarda da (birden fazla
 * örnek) tutarlı çalışır. `true` dönerse istek limit içinde demektir.
 */
let warned = false;
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  // İstemci IP'si bilinmiyorsa (TRUST_PROXY ayarsız / vekil başlığı yok) IP bazlı limiti uygulama:
  // aksi halde tüm kullanıcılar tek bir kovayı paylaşır ve site kilitlenir.
  // E-posta ve kullanıcı bazlı limitler yine de çalışır.
  if (key.endsWith(":unknown")) {
    if (!warned) { warned = true; console.warn("[rate-limit] İstemci IP'si okunamıyor; TRUST_PROXY ve vekil ayarlarını kontrol edin."); }
    return true;
  }
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, (now() AT TIME ZONE 'UTC') + make_interval(secs => ${windowSeconds}::int))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < (now() AT TIME ZONE 'UTC') THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < (now() AT TIME ZONE 'UTC') THEN (now() AT TIME ZONE 'UTC') + make_interval(secs => ${windowSeconds}::int) ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;

  // Ara sıra süresi dolmuş kayıtları temizle
  if (Math.random() < 0.01) {
    await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {});
  }
  return (rows[0]?.count ?? 0) <= limit;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  if (process.env.TRUST_PROXY === "1") {
    // X-Real-IP: Vercel ve "proxy_set_header X-Real-IP $remote_addr" ayarlı nginx tarafından yazılır.
    const real = h.get("x-real-ip");
    if (real) return real.trim().slice(0, 64);
    // X-Forwarded-For'un ilk değerleri istemci tarafından sahte gönderilebilir;
    // güvenilir vekilin eklediği SON değeri kullan.
    const xff = h.get("x-forwarded-for");
    if (xff) return (xff.split(",").pop() ?? "").trim().slice(0, 64) || "unknown";
  }
  return "unknown";
}
