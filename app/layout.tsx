import type { Metadata, Viewport } from "next";
import { Outfit, Rye } from "next/font/google";
import { SWRegister } from "@/components/SWRegister";
import "./globals.css";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const rye = Rye({ variable: "--font-rye", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Momento de Oro 2026 · Inovatech",
  description: "Concurso de fotografía de la Posada Norteña Inovatech 2026.",
  applicationName: "Momento de Oro",
  appleWebApp: { capable: true, title: "Momento de Oro", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#130d2e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${outfit.variable} ${rye.variable} antialiased`}>
      <body className="relative">
        <div className="relative z-10 min-h-dvh">{children}</div>
        <SWRegister />
      </body>
    </html>
  );
}
