"use client";

const MAX_SIDE = 1600;

async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file; // HEIC vb. tarayıcıda çözülemeyebilir
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 900_000) { bmp.close(); return file; }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Seçilen fotoğrafları yüklemeden önce küçültür (sunucu istek boyutu sınırı için). Toplam bayt döner. */
export async function resizeInputImages(input: HTMLInputElement): Promise<number> {
  const files = Array.from(input.files ?? []);
  if (!files.length) return 0;
  const out = await Promise.all(files.map(shrink));
  const dt = new DataTransfer();
  out.forEach((f) => dt.items.add(f));
  input.files = dt.files;
  return out.reduce((a, f) => a + f.size, 0);
}
