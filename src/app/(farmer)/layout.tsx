import type { Metadata, Viewport } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "SpeakYield",
  description: "SpeakYield: a Hindi voice-first app that tells Samastipur farmers today's mandi price and where they keep the most money.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hi">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
