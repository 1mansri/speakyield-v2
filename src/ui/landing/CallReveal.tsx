"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Draws the call in, one step after another, the first time the steps come into view (docs/10
 * section 5). Only when the steps start below the screen: what is already visible never hides.
 * The motion is CSS (opacity and transform, landing.css); reduced motion and no JavaScript show
 * every step at once.
 */
export function CallReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.armed = "1";
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        el.dataset.seen = "1";
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="lp-reveal">
      {children}
    </div>
  );
}
