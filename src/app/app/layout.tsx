import type { Viewport } from "next";
import "./farmer.css";

/** The farmer app's own look (docs/03); nothing here reaches the landing page or staff routes. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F1EBDA",
};

export default function FarmerLayout({ children }: LayoutProps<"/app">) {
  return children;
}
