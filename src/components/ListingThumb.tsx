import { imageUrl } from "@/lib/storage";
import { categoryName, groupOf } from "@/lib/constants";
import { BoxIcon, BrushIcon } from "./Placeholder";

/** İlan küçük resmi; fotoğraf yoksa kategori grubuna göre renklenen yer tutucu (temsili fotoğraf KULLANILMAZ, ilana ait sanılmasın) */
export function ListingThumb({ imageKey, alt, category }: { imageKey?: string | null; alt: string; category?: string }) {
  const group = category ? groupOf(category)?.id : undefined;
  return (
    <div className="thumb">
      {imageKey ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(imageKey, true)} alt={alt} loading="lazy" decoding="async" />
      ) : (
        <div className="ph" data-group={group}>
          <div>
            {group === "usta" ? <BrushIcon /> : <BoxIcon />}
            {category ? categoryName(category) : "Fotoğraf yok"}
          </div>
        </div>
      )}
    </div>
  );
}
