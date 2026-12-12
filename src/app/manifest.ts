import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HamalBul — Usta, hamal ve iş ilanları",
    short_name: "HamalBul",
    description: "Taşıma, tadilat ve el işçiliği işleri için usta, hamal ve iş ilanları.",
    lang: "tr",
    start_url: "/?kaynak=uygulama",
    scope: "/",
    display: "standalone",
    background_color: "#f5f3ef",
    theme_color: "#cf4520",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "İlan ver", url: "/ilan/ver" },
      { name: "Mesajlarım", url: "/mesajlar" },
    ],
  };
}
