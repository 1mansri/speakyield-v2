"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The road's journey (docs/10 "Interaction and motion"), ported from the approved reference:
 * a sticky stage and one paused GSAP timeline scrubbed by ScrollTrigger. Scroll is never hijacked
 * or smoothed. One big "Walk the next 3 km" control, milestone buttons (pips on phones), left and
 * right arrow keys while the road is on screen, and "Skip the road".
 *
 * GSAP is imported here, after the first paint, and only on this route (D9, D15): it never enters
 * the /app bundle. Without JavaScript, under reduced motion, or on screens under 540 px high, this
 * component adds nothing and the stops stay a stacked list (the server-rendered children).
 *
 * Only transform, opacity, SVG stroke-dashoffset and fill-opacity are animated.
 * `?step=0..6` jumps to a stop (deep links and screenshots); `?flat=1` shows the stacked list.
 */

/** Cart position in frieze units at each of the first six stops (the reference's values). */
const X = [560, 1260, 1960, 2660, 3360, 4040];
const N = 7;
const AHEAD = 1150;
const SLATE = ["unknown", "unknown", "unknown", "unknown", "known", "late", "voice"];

export function RoadMotion(props: {
  label: string;
  next: string[];
  miles: { label: string; aria: string; hi?: boolean }[];
  /** Id of the section after the road. */
  skipTo: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const { next: labels, skipTo } = props;

  useEffect(() => {
    const road = root.current;
    if (!road) return;
    const q = new URLSearchParams(window.location.search);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || q.has("flat") || window.innerHeight < 540) return;

    let cancelled = false;
    const cleanups: (() => void)[] = [];

    // GSAP is fetched once the page has loaded and the main thread is idle, so it never competes
    // with the first paint; the road is built only when it comes within a quarter screen of the
    // viewport, so a phone does not pay for it before anyone scrolls, and the switch from the list
    // to the stage happens off-screen (web-perf, Lighthouse 16 Nov 2026). Until then the road is
    // the stacked list, which is a complete page on its own.
    const whenIdle = (run: () => void) => {
      const go = () => {
        if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 2500 });
        else setTimeout(run, 200);
      };
      if (document.readyState === "complete") go();
      else window.addEventListener("load", go, { once: true });
    };

    const load = () => Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
    let loading: ReturnType<typeof load> | null = null;
    const fetchGsap = () => (loading ??= load());

    const start = () => fetchGsap().then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const $ = <T extends Element>(s: string) => road.querySelector<T>(s)!;
      const $$ = <T extends Element>(s: string) => Array.from(road.querySelectorAll<T>(s));

      road.dataset.on = "1";
      const stage = $<HTMLElement>("[data-stage]");
      const art = $<HTMLElement>("[data-art]");
      const frieze = $<SVGSVGElement>(".lp-frieze");
      const cart = $<SVGSVGElement>(".lp-cart");
      const stops = $$<HTMLElement>(".lp-stop");
      const miles = $$<HTMLButtonElement>("[data-mile]");
      const pips = $$<HTMLElement>("[data-pip]");
      const prev = $<HTMLButtonElement>("[data-prev]");
      const next = $<HTMLButtonElement>("[data-next]");
      const nextLab = $<HTMLElement>("[data-next-label]");
      // The travelled road is not a scroll region: it loses its keyboard stop, role and label.
      art.removeAttribute("tabindex");
      art.removeAttribute("role");
      art.removeAttribute("aria-label");
      $$("svg.lp-frieze path, svg.lp-frieze circle, svg.lp-frieze ellipse, svg.lp-frieze line").forEach((e) => e.setAttribute("pathLength", "1"));

      let s = 1;
      let cartX = 0;
      let step = -1;

      const measure = () => {
        s = art.clientHeight / 400;
        cartX = Math.min(art.clientWidth * 0.3, X[0]! * s - 4);
        gsap.set(cart, { x: cartX - 206 * s });
      };
      const trackX = (i: number) => () => cartX - X[i]! * s;
      /** When does the cart come within sight of frieze position x? */
      const timeFor = (x: number) => {
        const c = x - AHEAD;
        if (c <= X[0]!) return -1;
        for (let i = 0; i < 5; i++) if (c <= X[i + 1]!) return i + (c - X[i]!) / (X[i + 1]! - X[i]!);
        return 4.5;
      };

      const ctx = gsap.context(() => {
        measure();
        gsap.set(frieze, { x: trackX(0)() });
        const wheelOrigin = (_i: number, el: Element) => (el as HTMLElement).dataset.o ?? "0 0";
        const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
        const intro = gsap.timeline({ paused: true });
        for (let i = 0; i < 5; i++) {
          tl.to(frieze, { x: trackX(i + 1), duration: 1 }, i);
          tl.to(".lp-cart .wheel", { rotation: (X[i + 1]! - X[0]!) * 1.2, duration: 1, svgOrigin: wheelOrigin }, i);
        }
        tl.to(frieze, { x: trackX(0), duration: 1, ease: "power2.inOut" }, 5);
        tl.to(".lp-cart .wheel", { rotation: 0, duration: 1, ease: "power2.inOut", svgOrigin: wheelOrigin }, 5);
        // Nothing is left unknown once the road is folded.
        tl.to(".lp-frieze .qm", { opacity: 0, duration: 0.45, ease: "power1.out" }, 5.15);
        tl.fromTo("[data-meter]", { scaleX: 0 }, { scaleX: 1, duration: 5 }, 0);
        $$<SVGGElement>(".lp-frieze .draw").forEach((g, j) => {
          let t = g.dataset.t ? Number(g.dataset.t) : timeFor(Number(g.dataset.x));
          if (t < 0) {
            intro
              .to(g, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0.15 + j * 0.16)
              .to(g, { fillOpacity: 1, duration: 0.5, ease: "power1.out" }, 0.75 + j * 0.16);
          } else {
            t = Math.min(t, 4.5);
            tl.to(g, { strokeDashoffset: 0, duration: 0.42 }, t).to(g, { fillOpacity: 1, duration: 0.2 }, t + 0.26);
          }
        });

        const setStep = (i: number) => {
          if (i === step) return;
          step = i;
          stops.forEach((el, j) => el.classList.toggle("is-on", j === i));
          miles.forEach((el, j) => (j === i ? el.setAttribute("aria-current", "step") : el.removeAttribute("aria-current")));
          pips.forEach((el, j) => el.classList.toggle("is-done", j <= i));
          stage.dataset.slate = SLATE[i];
          prev.disabled = i === 0;
          nextLab.textContent = labels[i] ?? "";
          if (i > 0) next.classList.remove("is-hint");
        };

        const st = ScrollTrigger.create({
          trigger: road,
          start: "top top",
          end: "bottom bottom",
          animation: tl,
          scrub: q.has("step") ? true : 0.5,
          invalidateOnRefresh: true,
          onRefreshInit: measure,
          onRefresh: () => gsap.set(cart, { x: cartX - 206 * s }),
          onUpdate: (self) => setStep(Math.round(self.progress * (N - 1))),
        });

        const goTo = (i: number, instant = false) => {
          const behavior: ScrollBehavior = instant ? "auto" : "smooth";
          if (i >= N) {
            document.getElementById(skipTo)?.scrollIntoView({ behavior });
            return;
          }
          window.scrollTo({ top: Math.round(st.start + ((st.end - st.start) * Math.max(0, i)) / (N - 1)), behavior });
        };
        // Quick repeated taps count from where the last tap was headed, not from where the scroll has reached.
        let aim = -1;
        let aimAt = 0;
        const nudge = (d: number) => {
          const base = aim >= 0 && Date.now() - aimAt < 900 ? aim : step;
          aim = Math.max(0, Math.min(N, base + d));
          aimAt = Date.now();
          goTo(aim);
        };
        const onNext = () => nudge(1);
        const onPrev = () => nudge(-1);
        const onMile = (e: Event) => goTo(Number((e.currentTarget as HTMLElement).dataset.mile));
        const onKey = (e: KeyboardEvent) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          const target = e.target as HTMLElement | null;
          if (target?.closest("input, textarea, select")) return;
          // Only while the road is what the visitor is looking at.
          if (window.scrollY < st.start - window.innerHeight / 2 || window.scrollY > st.end + 4) return;
          e.preventDefault();
          nudge(e.key === "ArrowRight" ? 1 : -1);
        };
        next.addEventListener("click", onNext);
        prev.addEventListener("click", onPrev);
        miles.forEach((b) => b.addEventListener("click", onMile));
        document.addEventListener("keydown", onKey);
        cleanups.push(() => {
          next.removeEventListener("click", onNext);
          prev.removeEventListener("click", onPrev);
          miles.forEach((b) => b.removeEventListener("click", onMile));
          document.removeEventListener("keydown", onKey);
        });

        setStep(0);
        if (q.has("step")) {
          const n = Math.max(0, Math.min(N - 1, Number(q.get("step")) || 0));
          intro.progress(1);
          const jump = () => {
            ScrollTrigger.refresh();
            goTo(n, true);
            ScrollTrigger.update();
            tl.progress(n / (N - 1));
            setStep(n);
          };
          jump();
          const onLoad = () => window.setTimeout(jump, 60);
          window.addEventListener("load", onLoad);
          cleanups.push(() => window.removeEventListener("load", onLoad));
        } else {
          intro.play();
        }
        void document.fonts?.ready.then(() => ScrollTrigger.refresh());
      }, road);

      cleanups.push(() => ctx.revert());
    });

    whenIdle(() => {
      if (!cancelled) void fetchGsap();
    });
    let started = false;
    const begin = () => {
      if (started || cancelled) return;
      started = true;
      void start();
    };
    if (q.has("step") || !("IntersectionObserver" in window)) {
      whenIdle(begin);
    } else {
      const near = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          near.disconnect();
          whenIdle(begin);
        },
        { rootMargin: "0px 0px 25% 0px" },
      );
      near.observe(road);
      cleanups.push(() => near.disconnect());
    }

    return () => {
      cancelled = true;
      cleanups.forEach((c) => c());
      delete road.dataset.on;
    };
  }, [labels, skipTo]);

  return (
    <section className="lp-road" id="road" ref={root} aria-label={props.label}>
      <div className="lp-stage" data-stage data-slate="unknown">
        {props.children}
        <div className="lp-ctrl">
          <button className="lp-btn lp-btn--line lp-ctrl__prev" type="button" aria-label="Previous stop" data-prev disabled>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button className="lp-btn lp-btn--neel lp-ctrl__next is-hint" type="button" data-next>
            <span data-next-label>{labels[0]}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <p className="lp-ctrl__how">
            Tap, scroll, or use
            <br />
            the arrow keys.
          </p>
          <div className="lp-miles" role="group" aria-label="Stops on the road">
            {props.miles.map((m, i) => (
              <button key={i} type="button" data-mile={i} aria-label={m.aria} aria-current={i === 0 ? "step" : undefined} lang={m.hi ? "hi" : undefined}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="lp-pips" aria-hidden="true">
            {props.miles.map((m, i) => (
              <i key={i} data-pip className={i === 0 ? "is-done" : undefined} />
            ))}
          </div>
          <a className="lp-ctrl__skip" href={`#${skipTo}`}>
            Skip the road
          </a>
        </div>
      </div>
    </section>
  );
}
