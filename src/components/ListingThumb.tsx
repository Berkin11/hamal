import { imageUrl } from "@/lib/storage";
import { BoxIcon } from "./Placeholder";

export function ListingThumb({ imageKey, alt, label }: { imageKey?: string | null; alt: string; label?: string }) {
  return (
    <div className="thumb">
      {imageKey ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(imageKey, true)} alt={alt} loading="lazy" decoding="async" />
      ) : (
        <div className="ph">
          <div>
            <BoxIcon />
            {label ?? "Fotoğraf yok"}
          </div>
        </div>
      )}
    </div>
  );
}
