"use client";
import { useState } from "react";

export function Gallery({ images, title }: { images: { full: string; thumb: string }[]; title: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return null;
  return (
    <div className="gallery">
      <div className="main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i].full} alt={`${title} — fotoğraf ${i + 1}/${images.length}`} />
      </div>
      {images.length > 1 && (
        <div className="strip">
          {images.map((img, n) => (
            <button key={img.thumb} type="button" aria-current={n === i} aria-label={`Fotoğraf ${n + 1}`} onClick={() => setI(n)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.thumb} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
