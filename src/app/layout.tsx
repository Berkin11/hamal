import type { Metadata, Viewport } from "next";
// Fontlar projeyle birlikte paketlenir (derleme sırasında Google'a bağlanılmaz)
import "@fontsource-variable/red-hat-display/wght.css";
import "@fontsource-variable/red-hat-text/wght.css";
import "@fontsource-variable/red-hat-mono/wght.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatDock } from "@/components/ChatDock";


export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "HamalBul — Hamal, usta ve iş ilanları", template: "%s | HamalBul" },
  applicationName: "HamalBul",
  appleWebApp: { capable: true, title: "HamalBul", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  description: "Ev taşıma, yük indirme, boya badana, parke, seramik, tesisat ve tadilat işleri için usta ya da hamal bul, iş bul. Ücretsiz ilan ver.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1916" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <Header />
        <main id="icerik">{children}</main>
        <Footer />
        <ChatDock />
      </body>
    </html>
  );
}
