import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Hind_Siliguri,
  Noto_Serif_Bengali,
} from "next/font/google";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/constants";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

/** Clean Bengali + Latin body text. */
const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  weight: ["400", "500", "600", "700"],
  subsets: ["bengali", "latin"],
  display: "swap",
});

/** Bengali serif for headings and stationery copy. */
const notoSerifBengali = Noto_Serif_Bengali({
  variable: "--font-noto-serif-bengali",
  weight: ["400", "600", "700"],
  subsets: ["bengali"],
  display: "swap",
});

/** English luxury display face (decorative — not preloaded). */
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const title = `${BRAND.name_bn} — ${BRAND.name_en} | ডিজিটাল ইনভাইটেশন ওয়েবসাইট`;

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: title,
    template: `%s | ${BRAND.name_bn}`,
  },
  description: BRAND.tagline_bn,
  applicationName: BRAND.name_en,
  keywords: [
    "প্রিয় চিঠি",
    "Priyo Chithi",
    "ডিজিটাল ইনভাইটেশন",
    "বিয়ের নিমন্ত্রণ",
    "জন্মদিনের নিমন্ত্রণ",
    "digital wedding invitation Bangladesh",
    "online invitation card BD",
  ],
  openGraph: {
    type: "website",
    siteName: `${BRAND.name_bn} — ${BRAND.name_en}`,
    locale: "bn_BD",
    title,
    description: BRAND.tagline_bn,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: BRAND.tagline_bn,
  },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: BRAND.colors.maroon,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="bn"
      data-scroll-behavior="smooth"
      className={`${hindSiliguri.variable} ${notoSerifBengali.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-ivory-100 font-sans text-ink-900">
        {children}
      </body>
    </html>
  );
}
