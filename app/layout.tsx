import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import { CartProvider } from "@/lib/cart";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BrandForge Promo — Custom Lanyards, Wristbands & Promotional Products",
  description:
    "Custom lanyards, wristbands, pins, stickers, apparel and drinkware for US teams, schools and businesses. Free digital proof, low minimums, fast rush production.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-slate-900">
        <CartProvider>
          <Suspense fallback={<main className="flex-1">{children}</main>}>
            <SiteChrome>{children}</SiteChrome>
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
