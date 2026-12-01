import type { Metadata, Viewport } from "next";
import "./globals.css";
import { MetaPixel } from "@/components/MetaPixel";
import { MusicToggle } from "@/components/MusicToggle";

const description = "Өөрийн гацуураа үүсгээд холбоосоо хуваалц. Хайртай хүмүүсийн мэндчилгээ шинэ оны 00:00 цагт нээгдэнэ.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: "Миний Гацуур — Шинэ жилийн мэндчилгээ",
  description,
  openGraph: { type: "website", siteName: "Миний Гацуур", locale: "mn_MN", title: "Миний Гацуур — Шинэ жилийн мэндчилгээ", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0e2a47" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Comfortaa:wght@600;700&family=Nunito:wght@400;600;700;800&display=swap&subset=cyrillic"
        />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <MusicToggle />
        <MetaPixel />
      </body>
    </html>
  );
}
