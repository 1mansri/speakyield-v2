import type { Viewport } from "next";
import { mukta, yatra } from "@/ui/brand/fonts";
import "@/ui/brand/tokens.css";
import "./farmer.css";

/** The farmer app shares the landing page's identity (D40): tokens and the two self-hosted fonts. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#E5A823",
};

export default function FarmerLayout({ children }: LayoutProps<"/app">) {
  return <div className={`brand ${yatra.variable} ${mukta.variable}`}>{children}</div>;
}
