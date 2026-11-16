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

/**
 * The public pages' grain identity (D44): Bakbak One for display text and for the words the maize
 * grain draws, Akshar (500, 700) for text and controls. Same subsetting, their own 100 KB budget.
 * Bakbak One is preloaded: the hero's grain word waits for it.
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
