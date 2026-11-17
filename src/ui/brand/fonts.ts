import localFont from "next/font/local";

/**
 * The site's two typefaces (D44, and on /app since D47): Bakbak One for display text, the price and
 * the words the maize grain draws; Akshar (500, 700) for text and controls. Self-hosted, subset to
 * the product's Hindi plus ASCII and "₹" by scripts/fonts-subset.py (90 KB budget, docs/12 §5),
 * `display: swap` so the first screen shows in the system font and never waits. Bakbak One is
 * preloaded: the landing hero's grain word and the app's start word wait for it.
 */
export const bakbak = localFont({
  src: "./fonts/BakbakOne-Regular.woff2",
  weight: "400",
  display: "swap",
  variable: "--font-bakbak",
  fallback: ["Akshar", "system-ui", "sans-serif"],
});

export const akshar = localFont({
  src: [
    { path: "./fonts/Akshar-Medium.woff2", weight: "500" },
    { path: "./fonts/Akshar-Bold.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--font-akshar",
  fallback: ["system-ui", "Noto Sans Devanagari", "sans-serif"],
});
