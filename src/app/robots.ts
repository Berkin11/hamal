import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/hesabim", "/mesajlar", "/giris", "/kayit", "/dogrula", "/sifre", "/ilan/ver", "/*/duzenle"],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
