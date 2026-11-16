import type { Metadata, Viewport } from "next";
import { config } from "@/composition/config";
import { SITE } from "@/ui/landing/content";
import { mukta, yatra } from "@/ui/brand/fonts";
import "../globals.css";
import "@/ui/brand/tokens.css";

/**
 * Root layout for the public pages, `/` and `/faq` (docs/10, docs/12). English is their main
 * language (docs/12 §2 "Language"); Hindi passages carry their own `lang`. The farmer app has its
 * own root layout with `lang="hi"` in the (farmer) group, so the two never share a bundle.
 */
export const metadata: Metadata = {
  metadataBase: new URL(config.site.primaryUrl),
  applicationName: SITE.name,
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_IN",
  },
  // The share image is opengraph-image.png / twitter-image.png beside this file (1200 x 630).
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#E5A823",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${yatra.variable} ${mukta.variable}`}>
      <body className="brand lp-body">{children}</body>
    </html>
  );
}
