import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const sans = IBM_Plex_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], variable: "--font-mono", display: "swap" });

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
    <html lang="tr" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <Header />
        <main id="icerik">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
