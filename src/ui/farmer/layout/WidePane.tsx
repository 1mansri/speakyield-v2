"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import type { PaneView } from "./PaneArt";

const PaneArt = lazy(() => import("./PaneArt"));
const WIDE = "(min-width: 1024px)";

/**
 * The left pane on a desktop. Its drawings are a separate chunk fetched only when the window is
 * 1024 px or wider, so nothing added for wide screens loads on a phone (docs/03 "Responsiveness").
 * Decorative: hidden from assistive technology; every word in it is also in the app column.
 */
export function WidePane({ view }: { view: PaneView }) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return (
    <aside className="fa-pane" aria-hidden="true">
      {wide && (
        <Suspense fallback={null}>
          <PaneArt view={view} />
        </Suspense>
      )}
    </aside>
  );
}
