import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { config } from "@/composition/config";
import { SITE } from "@/ui/landing/content";
import { akshar, bakbak } from "@/ui/brand/fonts";
import "../globals.css";

/**
 * Root layout for the public pages, `/` and `/faq` (docs/10, docs/12, D44). The home page speaks
 * Hindi first and switches to English; the page language follows the visitor's choice (cookie).
 * The farmer app has its own root layout with `lang="hi"` in the (farmer) group, so the two never
 * share a bundle or a stylesheet.
 */
export const metadata: Metadata = {
  metadataBase: new URL(config.site.primaryUrl),
  applicationName: SITE.name,
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "hi_IN",
    alternateLocale: ["en_IN"],
  },
  // The share image is opengraph-image.png / twitter-image.png beside this file (1200 x 630).
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1657D9",
};

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const lang = (await cookies()).get("sy_lang")?.value === "en" ? "en" : "hi";
  return (
    <html lang={lang} className={`${bakbak.variable} ${akshar.variable}`}>
      <body className="lp-body">{children}</body>
    </html>
  );
}
