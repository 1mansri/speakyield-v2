import type { Viewport } from "next";
import { akshar, bakbak } from "@/ui/brand/fonts";
import "@/ui/brand/tokens.css";
import "./farmer.css";

/** The farmer app shares the landing page's identity (D47): tokens and the two self-hosted fonts. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1657D9",
};

export default function FarmerLayout({ children }: LayoutProps<"/app">) {
  return <div className={`brand ${bakbak.variable} ${akshar.variable}`}>{children}</div>;
}
