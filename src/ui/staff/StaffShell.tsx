import { UserButton } from "@clerk/nextjs";
import type { ReactNode } from "react";

/** The staff pages' frame: the mark (home) and, when signed in, Clerk's account menu. */
export function StaffShell({ children, width = "narrow", signedIn = true, lang }: { children: ReactNode; width?: "narrow" | "wide" | "centre"; signedIn?: boolean; lang?: "en" }) {
  return (
    <div className="sp" lang={lang}>
      <header className="sp-head">
        <a className="sp-mark" href="/">
          SpeakYield
        </a>
        {signedIn ? <UserButton /> : null}
      </header>
      <main className={`sp-main ${width === "narrow" ? "" : width}`}>{children}</main>
    </div>
  );
}
