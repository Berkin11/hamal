import "server-only";
import path from "node:path";
import { mkdir, writeFile, unlink, readFile } from "node:fs/promises";
import { AwsClient } from "aws4fetch";
import { put as blobPut, del as blobDel } from "@vercel/blob";
import sharp from "sharp";
import { randomToken } from "./crypto";
import { MAX_IMAGE_BYTES } from "./constants";

// Görsel anahtarı: rastgele, tahmin edilemez, yalnızca [a-zA-Z0-9_-]
export const IMAGE_KEY_RE = /^[A-Za-z0-9_-]{20,40}$/;

const s3 =
  process.env.S3_BUCKET && process.env.S3_ENDPOINT && process.env.S3_ACCESS_KEY_ID
    ? {
        client: new AwsClient({
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
          region: process.env.S3_REGION || "auto",
          service: "s3",
        }),
        base: `${process.env.S3_ENDPOINT!.replace(/\/$/, "")}/${process.env.S3_BUCKET}`,
        publicUrl: (process.env.S3_PUBLIC_URL ?? "").replace(/\/$/, ""),
      }
    : null;

// Vercel Blob (Vercel'de proje ile bağlanınca BLOB_READ_WRITE_TOKEN otomatik gelir)
const blobToken = !s3 ? process.env.BLOB_READ_WRITE_TOKEN : undefined;
const blobBase = blobToken
  ? (process.env.BLOB_PUBLIC_URL ||
      `https://${(blobToken.split("_")[3] ?? "").toLowerCase()}.public.blob.vercel-storage.com`).replace(/\/$/, "")
  : null;

function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || "./uploads");
}

export function imageUrl(key: string, thumb = false): string {
  const file = `${key}${thumb ? "_t" : ""}.webp`;
  if (s3) return `${s3.publicUrl}/${file}`;
  if (blobBase) return `${blobBase}/i/${file}`;
  return `/api/img/${file}`;
}

export function imageOrigin(): string | null {
  if (!s3?.publicUrl) return null;
  try {
    return new URL(s3.publicUrl).origin;
  } catch {
    return null;
  }
}

async function put(file: string, data: Buffer) {
  if (blobToken) {
    const res = await blobPut(`i/${file}`, data, {
      access: "public", token: blobToken, contentType: "image/webp", addRandomSuffix: false, cacheControlMaxAge: 31536000,
    });
    if (!res.url.startsWith(`${blobBase}/`)) console.error(`[blob] Beklenmeyen URL: ${res.url} — BLOB_PUBLIC_URL ayarlayın.`);
    return;
  }
  if (s3) {
    const res = await s3.client.fetch(`${s3.base}/${file}`, {
      method: "PUT",
      body: new Uint8Array(data),
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
    if (!res.ok) throw new Error(`S3 yükleme hatası: ${res.status}`);
    return;
  }
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, file), data);
}

async function remove(file: string) {
  if (blobToken) {
    await blobDel(`${blobBase}/i/${file}`, { token: blobToken }).catch(() => {});
    return;
  }
  if (s3) {
    await s3.client.fetch(`${s3.base}/${file}`, { method: "DELETE" }).catch(() => {});
    return;
  }
  await unlink(path.join(uploadDir(), file)).catch(() => {});
}

export async function readLocalImage(file: string): Promise<Buffer | null> {
  if (!/^[A-Za-z0-9_-]{20,40}(_t)?\.webp$/.test(file)) return null;
  try {
    return await readFile(path.join(uploadDir(), file));
  } catch {
    return null;
  }
}

export class ImageError extends Error {}

/**
 * Yüklenen dosyayı doğrular ve yeniden kodlar. Yeniden kodlama:
 *  - görsel olmayan / zararlı dosyaları reddeder (sharp çözemezse hata),
 *  - EXIF/GPS gibi tüm üst verileri siler (kullanıcı konumu sızmaz),
 *  - boyutu sınırlar.
 */
export async function saveUploadedImage(file: File): Promise<string> {
  if (file.size === 0) throw new ImageError("Boş dosya yüklenemez.");
  if (file.size > MAX_IMAGE_BYTES) throw new ImageError("Her fotoğraf en fazla 5 MB olabilir.");
  const input = Buffer.from(await file.arrayBuffer());

  let meta;
  try {
    meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new ImageError("Dosya geçerli bir fotoğraf değil.");
  }
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif"].includes(meta.format)) {
    throw new ImageError("Yalnızca JPG, PNG, WEBP veya HEIC fotoğraf yükleyebilirsiniz.");
  }

  const base = sharp(input, { limitInputPixels: 40_000_000 }).rotate();
  const [full, thumb] = await Promise.all([
    base.clone().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
    base.clone().resize(320, 240, { fit: "cover" }).webp({ quality: 72 }).toBuffer(),
  ]).catch(() => {
    throw new ImageError("Fotoğraf işlenemedi.");
  });

  const key = randomToken(18); // 24 karakter
  await put(`${key}.webp`, full);
  await put(`${key}_t.webp`, thumb);
  return key;
}

export async function deleteImage(key: string) {
  if (!IMAGE_KEY_RE.test(key)) return;
  await Promise.all([remove(`${key}.webp`), remove(`${key}_t.webp`)]);
}
