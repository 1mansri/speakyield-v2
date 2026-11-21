import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { config } from "@/composition/config";
import { akshar, bakbak } from "@/ui/brand/fonts";
import "@/ui/staff/staff.css";

/**
 * Root layout for the staff side: buyers, delivery partners and admins (D48, docs/07 B1). The only
 * place `<ClerkProvider>` is mounted (CLAUDE.md rule 10), so Clerk never reaches the farmer app or
 * the public pages. Not indexed (docs/12 §2).
 */
export const metadata: Metadata = {
  title: "SpeakYield",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1657D9",
};

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${bakbak.variable} ${akshar.variable}`}>
      <body className="sp-body">
        <ClerkProvider
          signInUrl={config.staff.signInPath}
          signUpUrl={config.staff.signUpPath}
          signInFallbackRedirectUrl={config.staff.afterAuthPath}
          signUpFallbackRedirectUrl={config.staff.afterAuthPath}
          afterSignOutUrl={config.staff.afterSignOutPath}
          appearance={{ variables: { colorPrimary: "#1657D9", fontFamily: "var(--font-akshar), system-ui, sans-serif", borderRadius: "7px" } }}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
