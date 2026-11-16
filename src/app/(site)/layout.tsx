import type { Viewport } from "next";
import { mukta, yatra } from "@/ui/brand/fonts";
import "../globals.css";
import "@/ui/brand/tokens.css";

/**
 * Root layout for the public pages, `/` and `/faq` (docs/10, docs/12). English is their main
 * language (docs/12 §2 "Language"); Hindi passages carry their own `lang`. The farmer app has its
 * own root layout with `lang="hi"` in the (farmer) group, so the two never share a bundle.
 */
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
