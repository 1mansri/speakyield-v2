import type { Metadata } from "next";
import { mukta, yatra } from "@/ui/brand/fonts";
import "./globals.css";
import "@/ui/brand/tokens.css";

/**
 * The 404 for any address that matches no route. The site has two root layouts, (site) in English
 * and (farmer) in Hindi, so there is no single layout to build it from (Next.js global-not-found).
 * Farmers are sent to /app; everyone else to the landing page.
 */
export const metadata: Metadata = {
  title: "Page not found · SpeakYield",
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${yatra.variable} ${mukta.variable}`}>
      <body
        className="brand"
        style={{ margin: 0, minHeight: "100dvh", background: "var(--haldi)", color: "var(--kajal)", font: "400 18px/1.6 var(--font-body)", display: "grid", placeContent: "center", padding: "24px" }}
      >
        <main style={{ maxWidth: 560 }}>
          <p lang="hi" style={{ font: "400 28px/1.3 var(--font-display)", margin: 0 }}>
            यह पन्ना नहीं मिला
          </p>
          <h1 style={{ font: "700 36px/1.15 var(--font-body)", margin: "8px 0 16px" }}>This page does not exist.</h1>
          <p style={{ margin: "0 0 24px" }}>
            {/* A plain link: this page renders outside every layout, so a full page load is right, and
                next/link here would put its client code into every route's entry (it did: +3.2 KB on /app). */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ color: "inherit", fontWeight: 700 }}>
              Go to the SpeakYield home page
            </a>
            , or{" "}
            <a href="/app" lang="hi" style={{ color: "inherit", fontWeight: 700 }}>
              ऐप खोलिए
            </a>
            .
          </p>
        </main>
      </body>
    </html>
  );
}
