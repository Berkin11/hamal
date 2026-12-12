import type { Metadata, Viewport } from "next";
// Fontlar projeyle birlikte paketlenir (derleme sırasında Google'a bağlanılmaz)
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";


export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "HamalBul — Hamal, usta ve iş ilanları", template: "%s | HamalBul" },
  applicationName: "HamalBul",
  appleWebApp: { capable: true, title: "HamalBul", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  description: "Ev taşıma, yük indirme, boya badana, parke, seramik, tesisat ve tadilat işleri için usta ya da hamal bul, iş bul. Ücretsiz ilan ver.",
};

export const viewport: Viewport = { themeColor: "#18202c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <Header />
        <main id="icerik">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
