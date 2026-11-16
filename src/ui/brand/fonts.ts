import localFont from "next/font/local";

/**
 * The shared typefaces (D40): Yatra One for headings, prices and spoken lines; Mukta for body and
 * buttons. Self-hosted, subset to the product's Hindi plus ASCII and "₹" by scripts/fonts-subset.py
 * (75 KB for all four files), `display: swap` so the first screen shows in the system font and
 * never waits. Only Yatra One is preloaded: it sets the first screen's heading; the Mukta weights
 * arrive with the CSS and swap in.
 */
export const yatra = localFont({
  src: "./fonts/YatraOne-Regular.woff2",
  weight: "400",
  display: "swap",
  variable: "--font-yatra",
  fallback: ["Mukta", "system-ui", "sans-serif"],
});

export const mukta = localFont({
  src: [
    { path: "./fonts/Mukta-Regular.woff2", weight: "400" },
    { path: "./fonts/Mukta-Medium.woff2", weight: "500" },
    { path: "./fonts/Mukta-Bold.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--font-mukta",
  preload: false,
  fallback: ["system-ui", "Noto Sans Devanagari", "sans-serif"],
});
