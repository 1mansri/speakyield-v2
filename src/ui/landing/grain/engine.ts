import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { BufferAttribute, BufferGeometry } from "three";
import type { Voice } from "./voice";

/**
 * दाना, every grain speaks (D44). One fixed WebGL canvas behind the page: a blue mandi tarpaulin seen
 * from above, and a few thousand maize kernels that arrange themselves into each step's word or
 * picture as the visitor scrolls (the name, a question mark and a heap, today's live price, three
 * bars, a telephone), then frame the early-access form and form a tick when it is sent.
 *
 * Ported from the approved demo (design-demos/landing-v5/daana.html). Scroll drives a shape index
 * s; shape k morphs into k+1 by fract(s). The stage is CSS-sticky; ScrollTrigger only smooths the
 * scroll progress. Without WebGL the page shows the same words set in CSS (`.no-gl .fb`).
 * Reduced motion: every shape sits still in its final place.
 */

type Box = { x: number; y: number; w: number; h: number };
type Pts = number[] & { base?: number };
type Mask = { alpha: Float32Array; soft: Float32Array; field: Float32Array; cw: number; ch: number; m: number; ox: number; oy: number };
type Gl = { sizeChanged(): void; dropPair(): void; dispose(): void };
type Override = { a: Float32Array; b: Float32Array; t: number; zone: "top" | "form"; tw: gsap.core.Tween | null };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hex = (h: number): [number, number, number] => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

const STEPS = 5; // story steps on the pinned stage; shape 5 is the frame round the form
const PIN_U = 4.6; // viewport heights of scroll while the stage is pinned
const END_U = 5.5; // the frame is complete here

export async function startGrain(root: HTMLElement, voice: Voice): Promise<() => void> {
  const off: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(target: Window, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, opts);
    off.push(() => target.removeEventListener(type, fn, opts));
  };
  const listenAny = (target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, opts);
    off.push(() => target.removeEventListener(type, fn, opts));
  };

  const qs = new URLSearchParams(window.location.search);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = <T extends Element = HTMLElement>(s: string) => {
    const el = root.querySelector<T>(s as never);
    if (!el) throw new Error(`grain: ${s} is missing`);
    return el as T;
  };
  const $$ = <T extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s as never)] as T[];
  const lang = () => (root.dataset.lang === "en" ? "en" : "hi");

  const story = $(".story");
  const stage = $(".stage");
  const canvas = $<HTMLCanvasElement>("canvas.gl");
  const caps = $$(".cap");
  const dots = $$(".prog i");
  const formSec = $(".form-sec");
  const formBox = $(".form-box");
  const liveCap = $(".cap[data-live]");
  const compareCap = $(".cap[data-compare]");
  // The bars stream in after the page (one per mandi with a price), so they are read each time.
  const barLabels = () => [...compareCap.querySelectorAll<HTMLElement>(".bars li[data-value]")];
  const disp = () => getComputedStyle(root).getPropertyValue("--disp").trim() || "sans-serif";
  const livePrice = () => {
    const all = liveCap.querySelectorAll<HTMLElement>("[data-live-price]");
    return all[all.length - 1]?.dataset.livePrice || "?";
  };

  /* ---------- layout: where each picture sits, in stage pixels ---------- */
  const M = { W: 0, Hs: 0, Hc: 0, storyTop: 0, P: 0, stack: false };
  function measure() {
    M.W = document.documentElement.clientWidth;
    M.Hs = stage.clientHeight;
    M.Hc = canvas.clientHeight || window.innerHeight;
    M.storyTop = story.getBoundingClientRect().top + window.scrollY;
    M.P = M.storyTop + story.offsetHeight - M.Hs;
    M.stack = M.W <= 820 || M.W / M.Hs < 0.9;
    // line the CSS cloth's fold creases up with the WebGL ones, so the canvas fades in without a jump
    root.style.setProperty("--gx", `${Math.round(M.W / 2 - 57 - 186)}px`);
    root.style.setProperty("--gy", `${Math.round(M.Hc / 2 - 41 - 148)}px`);
  }
  function boxes(): { hero: Box; side: Box } {
    const { W, Hs: H } = M;
    if (M.stack) {
      const short = H < 700;
      const b = { x: W * 0.07, y: H * (short ? 0.14 : 0.15), w: W * 0.84, h: H * (short ? 0.36 : 0.4) };
      return { hero: { x: W * 0.045, y: b.y, w: W * 0.91, h: b.h }, side: b };
    }
    return { hero: { x: W * 0.08, y: H * 0.16, w: W * 0.84, h: H * 0.45 }, side: { x: W * 0.39, y: H * 0.15, w: W * 0.54, h: H * 0.6 } };
  }
  let barGeo: Box[] = [];
  function layoutBars() {
    const b = boxes().side;
    const labels = barLabels();
    const values = labels.map((li) => Number(li.dataset.value) || 1);
    const most = Math.max(1, ...values);
    const n = Math.max(1, values.length);
    const labelH = M.stack ? 30 : 38;
    const gap = M.stack ? 16 : 26;
    const T = clamp((b.h - n * (labelH + gap) + gap) / n, 18, 66);
    const pitch = T + labelH + gap;
    const y0 = b.y + (b.h - (pitch * n - gap)) / 2;
    barGeo = values.map((v, i) => ({ x: b.x, y: y0 + i * pitch + labelH, w: Math.max(T, (b.w * v) / most), h: T }));
    // Label positions go on the step's `.cap` as variables, never on the streamed `li`s, which
    // React must find exactly as the server sent them (CSS: `.bars li:nth-child(n)`).
    compareCap.style.setProperty("--bx", `${b.x}px`);
    barGeo.forEach((g, i) => compareCap.style.setProperty(`--bt${i}`, `${g.y - labelH + 2}px`));
    // the bars and the words as plain CSS, for when WebGL is off
    $$(".fbbar").forEach((n) => n.remove());
    for (const g of barGeo) {
      const d = document.createElement("div");
      d.className = "fbbar";
      d.setAttribute("aria-hidden", "true");
      d.style.cssText = `left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px`;
      compareCap.appendChild(d);
    }
    const bx = boxes();
    // Positions go on each step's own `.cap`, never on the `.fb` inside it: the live step's `.fb`
    // streams in later, and React must find it exactly as the server sent it.
    for (const cap of caps) {
      const el = cap.querySelector<HTMLElement>(".fb");
      const hero = el?.dataset.kind === "hero";
      const k = hero ? bx.hero : bx.side;
      cap.style.setProperty("--fx", `${k.x + k.w / 2}px`);
      cap.style.setProperty("--fy", `${k.y + k.h / 2}px`);
      cap.style.setProperty("--fs", `${Math.round(hero ? Math.min(k.h * 0.5, k.w / (M.stack ? 3.2 : 5.2)) : Math.min(k.h * 0.8, k.w / 2))}px`);
      if (hero && el) {
        el.style.whiteSpace = M.stack ? "normal" : "nowrap";
        el.style.width = M.stack ? `${k.w}px` : "";
      }
    }
  }

  /* ---------- scroll → shape index ---------- */
  const prog = { u: 0 };
  let uManual = 0;
  let shift = 0;
  let sNow = 0;
  let atStep = 0;
  const rawU = () => clamp((window.scrollY - M.storyTop) / Math.max(1, M.Hs), 0, END_U);
  function shapeIndex(u: number) {
    if (u <= 0) return 0;
    if (u < STEPS - 1) {
      const i = Math.floor(u);
      return i + clamp((u - i - 0.36) / 0.6);
    }
    if (u < PIN_U) return STEPS - 1;
    return STEPS - 1 + clamp((u - PIN_U) / (END_U - PIN_U));
  }
  let dirtyUntil = 0;
  const poke = (ms = 500) => {
    dirtyUntil = Math.max(dirtyUntil, performance.now() + ms);
  };
  let scrub: gsap.core.Tween | null = null;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (!reduced) {
    scrub = gsap.to(prog, {
      u: END_U,
      ease: "none",
      overwrite: true,
      scrollTrigger: { trigger: story, start: "top top", end: () => `+=${END_U * M.Hs}`, scrub: 0.55, invalidateOnRefresh: true },
      onUpdate: () => poke(400),
    });
    off.push(() => {
      scrub?.scrollTrigger?.kill();
      scrub?.kill();
    });
  }
  function updateScroll(dt: number) {
    const target = rawU();
    let u: number;
    if (reduced) u = target;
    else if (scrub) u = prog.u;
    else {
      uManual += (target - uManual) * (1 - Math.exp(-dt * 7));
      u = uManual;
    }
    let s = shapeIndex(u);
    if (reduced) s = Math.round(s);
    shift = Math.max(0, window.scrollY - M.P);
    stage.toggleAttribute("data-out", shift > 12);
    if (Math.abs(s - sNow) > 1e-5) poke(300);
    sNow = s;
    const near = Math.round(s);
    const on = Math.abs(s - near) < 0.3 && near < STEPS ? near : -1;
    if (on !== atStep) {
      atStep = on;
      caps.forEach((c) => c.toggleAttribute("data-on", Number(c.dataset.step) === on));
      stage.dataset.at = String(on);
    }
    const d = clamp(Math.round(s), 0, STEPS - 1);
    dots.forEach((el, i) => el.toggleAttribute("data-on", i === d));
  }

  /* a guided listen: the page follows the voice from the word to the question to the price */
  let scrollTw: gsap.core.Tween | null = null;
  let scrollTo = 0;
  let guided = false;
  function scrollToStep(i: number, dur = 1.5) {
    const y = M.storyTop + i * M.Hs + 1;
    scrollTw?.kill();
    if (reduced) {
      window.scrollTo(0, y);
      return;
    }
    const o = { y: window.scrollY };
    scrollTo = y;
    scrollTw = gsap.to(o, { y, duration: dur, ease: "power2.inOut", onUpdate: () => window.scrollTo(0, o.y), onComplete: () => (scrollTw = null) });
  }
  function stopGuide() {
    guided = false;
    scrollTw?.kill();
    scrollTw = null;
  }
  const userScroll = (e: Event) => {
    if (e instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(e.key)) return;
    stopGuide();
  };
  for (const ev of ["wheel", "touchmove", "keydown"]) listenAny(window, ev, userScroll, { passive: true });
  off.push(
    voice.onChange((state) => {
      poke(800);
      guided = state === "play" && !reduced && rawU() < 1.4;
    }),
  );
  function followVoice() {
    if (!guided || !voice.playing) return;
    const t = voice.time();
    const u = rawU();
    if (t >= 9.7 && u < 1.9) {
      if (!scrollTw || scrollTo < M.storyTop + 1.5 * M.Hs) scrollToStep(2, 1.6);
    } else if (t >= 7.8 && t < 9.6 && u < 0.9 && !scrollTw) scrollToStep(1, 1.3);
  }

  for (const c of caps) {
    listenAny(c, "focusin", () => {
      const i = Number(c.dataset.step);
      if (i !== atStep && Math.abs(rawU() - i) > 0.3) {
        stopGuide();
        window.scrollTo(0, M.storyTop + i * M.Hs + 1);
      }
    });
  }

  measure();
  layoutBars();

  /* ====================================================================================
     The grain
     ==================================================================================== */
  const quality = (() => {
    const q = qs.get("q");
    if (q === "low" || q === "high" || q === "phone") return q;
    if ((navigator.hardwareConcurrency || 8) <= 4) return "low";
    return M.W <= 820 ? "phone" : "high";
  })();
  const N = quality === "low" ? 3000 : quality === "phone" ? 6000 : 14000;
  let K = 8; // kernel length in CSS pixels; set in buildAll()
  let gl: Gl | null = null;

  /* ---------- masks: draw a shape, read it back, pile grain inside it ---------- */
  function boxBlur(src: Float32Array, w: number, h: number, r: number) {
    const tmp = new Float32Array(w * h);
    const out = new Float32Array(w * h);
    const n = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const o = y * w;
      for (let x = -r; x <= r; x++) acc += src[o + clamp(x, 0, w - 1)]!;
      for (let x = 0; x < w; x++) {
        tmp[o + x] = acc / n;
        acc += src[o + Math.min(w - 1, x + r + 1)]! - src[o + Math.max(0, x - r)]!;
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[clamp(y, 0, h - 1) * w + x]!;
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / n;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x]! - tmp[Math.max(0, y - r) * w + x]!;
      }
    }
    return out;
  }
  function makeMask(box: Box, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Mask {
    const m = M.stack ? 1.5 : 2;
    const pad = Math.ceil(K * 3.4);
    const cw = Math.max(8, Math.ceil((box.w + pad * 2) / m));
    const ch = Math.max(8, Math.ceil((box.h + pad * 2) / m));
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("grain: no 2D canvas");
    ctx.setTransform(1 / m, 0, 0, 1 / m, pad / m, pad / m);
    ctx.fillStyle = ctx.strokeStyle = "#fff";
    draw(ctx, box.w, box.h);
    const d = ctx.getImageData(0, 0, cw, ch).data;
    const alpha = new Float32Array(cw * ch);
    for (let i = 0; i < cw * ch; i++) alpha[i] = d[i * 4 + 3]! / 255;
    const r = Math.max(1, Math.round((1.15 * K) / m));
    const soft = boxBlur(alpha, cw, ch, Math.max(1, Math.round((0.42 * K) / m)));
    return { alpha, soft, field: boxBlur(boxBlur(alpha, cw, ch, r), cw, ch, r), cw, ch, m, ox: box.x - pad, oy: box.y - pad };
  }
  function sampleAt(arr: Float32Array, mk: Mask, px: number, py: number) {
    const fx = (px - mk.ox) / mk.m - 0.5;
    const fy = (py - mk.oy) / mk.m - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    if (x0 < 0 || y0 < 0 || x0 >= mk.cw - 1 || y0 >= mk.ch - 1) return 0;
    const tx = fx - x0;
    const ty = fy - y0;
    const i = y0 * mk.cw + x0;
    return (arr[i]! * (1 - tx) + arr[i + 1]! * tx) * (1 - ty) + (arr[i + mk.cw]! * (1 - tx) + arr[i + mk.cw + 1]! * tx) * ty;
  }
  const zOf = (L: number) => K * (0.17 + 0.27 * (L + Math.random() * 0.4));
  /* layers of a jittered hex grid: the first fills the shape, the next ones only its inside, so strokes heap up */
  function pile(mk: Mask, maxLayers = 4, strays = 0.016): Pts {
    const pts: Pts = [];
    const g = K * 0.7;
    const rowH = g * 0.866;
    const thr = [0, 0.66, 0.83, 0.94, 0.985];
    const x1 = mk.ox + mk.cw * mk.m;
    const y1 = mk.oy + mk.ch * mk.m;
    for (let L = 0; L < maxLayers; L++) {
      const ox = Math.random() * g;
      const oy = Math.random() * rowH;
      let row = 0;
      for (let y = mk.oy + oy; y < y1; y += rowH, row++) {
        for (let x = mk.ox + ox + (row & 1 ? g / 2 : 0); x < x1; x += g) {
          const jit = L === 0 ? 0.42 : 0.6;
          const jx = x + (Math.random() - 0.5) * g * jit;
          const jy = y + (Math.random() - 0.5) * g * jit;
          if (L === 0) {
            const a = sampleAt(mk.soft, mk, jx, jy);
            if (a > 0.64) pts.push(jx, jy, zOf(0));
            else if (strays && Math.random() < strays * 2.2) {
              const f = sampleAt(mk.field, mk, jx, jy);
              if (f > 0.05 && f < 0.5 && Math.random() < f * 1.6) pts.push(jx, jy, zOf(0));
            }
          } else if (sampleAt(mk.field, mk, jx, jy) > thr[L]!) pts.push(jx, jy, zOf(L));
        }
      }
      if (L === 0) pts.base = pts.length / 3;
    }
    return pts;
  }
  function heap(cx: number, cy: number, R: number, layers: number): Pts {
    const pts: Pts = [];
    const g = K * 0.7;
    const rowH = g * 0.866;
    const w0 = Math.random();
    const w1 = Math.random();
    const edge = (a: number) => 1 + 0.06 * Math.sin(a * 3 + w0 * 6) + 0.04 * Math.sin(a * 5 + w1 * 6);
    for (let L = 0; L < layers; L++) {
      const rL = R * Math.pow(1 - L / layers, 0.8);
      const ox = Math.random() * g;
      const oy = Math.random() * rowH;
      let row = 0;
      for (let y = cy - rL - g + oy; y < cy + rL + g; y += rowH, row++) {
        for (let x = cx - rL - g + ox + (row & 1 ? g / 2 : 0); x < cx + rL + g; x += g) {
          const jx = x + (Math.random() - 0.5) * g * 0.6;
          const jy = y + (Math.random() - 0.5) * g * 0.6;
          const dx = jx - cx;
          const dy = jy - cy;
          const d = Math.hypot(dx, dy);
          const lim = rL * edge(Math.atan2(dy, dx));
          if (d < lim || (L === 0 && d < lim * 1.35 && Math.random() < 0.14)) pts.push(jx, jy, zOf(L));
        }
      }
      if (L === 0) pts.base = pts.length / 3;
    }
    return pts;
  }
  const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };

  /* the shapes */
  function wordMask(text: string, box: Box) {
    const words = text.trim().split(/\s+/);
    const cands: string[][] = [[text.trim()]];
    if (words.length > 1) {
      let best: string[] | null = null;
      let bd = 1e9;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(" ");
        const b = words.slice(i).join(" ");
        const d = Math.abs(a.length - b.length);
        if (d < bd) {
          bd = d;
          best = [a, b];
        }
      }
      if (best) cands.push(best);
    }
    const F = 200;
    const family = disp();
    const mctx = document.createElement("canvas").getContext("2d");
    if (!mctx) throw new Error("grain: no 2D canvas");
    mctx.font = `400 ${F}px ${family}`;
    type Pick = { lines: string[]; ms: TextMetrics[]; asc: number; lineH: number; totalH: number; fs: number };
    let pick: Pick | null = null;
    for (const lines of cands) {
      const ms = lines.map((l) => mctx.measureText(l));
      const wmax = Math.max(...ms.map((m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
      const asc = Math.max(...ms.map((m) => m.actualBoundingBoxAscent));
      const desc = Math.max(...ms.map((m) => m.actualBoundingBoxDescent));
      const lineH = (asc + desc) * 1.1;
      const totalH = lineH * (lines.length - 1) + asc + desc;
      const fs = Math.min(box.w / wmax, box.h / totalH) * F;
      if (!pick || fs > pick.fs * 1.12) pick = { lines, ms, asc, lineH, totalH, fs };
    }
    const p = pick!;
    return makeMask(box, (ctx, w, h) => {
      const k = p.fs / F;
      ctx.font = `400 ${p.fs}px ${family}`;
      ctx.textBaseline = "alphabetic";
      let y = (h - p.totalH * k) / 2 + p.asc * k;
      p.lines.forEach((l, i) => {
        const m = p.ms[i]!;
        const lw = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * k;
        ctx.fillText(l, (w - lw) / 2 + m.actualBoundingBoxLeft * k, y);
        y += p.lineH * k;
      });
    });
  }
  const shapeHero = () => pile(wordMask(lang() === "en" ? "Sell by speaking" : "बोलकर बेचें", boxes().hero));
  function shapeQuestion() {
    const b = boxes().side;
    const qb = { x: b.x + b.w * (M.stack ? 0.36 : 0.34), y: b.y, w: b.w * 0.6, h: b.h };
    const pts = pile(wordMask("?", qb));
    const R = Math.min(b.w, b.h) * (M.stack ? 0.19 : 0.2);
    const hp = heap(b.x + b.w * (M.stack ? 0.2 : 0.17), b.y + b.h * 0.76, R, quality === "low" ? 4 : 6);
    const all: Pts = pts.concat(hp);
    all.base = (pts.base ?? 0) + (hp.base ?? 0);
    return all;
  }
  const shapePrice = () => pile(wordMask(livePrice(), boxes().side), 5);
  function shapeBars() {
    const b = boxes().side;
    if (!barGeo.length) return pile(wordMask("?", b));
    const top = Math.min(...barGeo.map((g) => g.y));
    const bot = Math.max(...barGeo.map((g) => g.y + g.h));
    const mk = makeMask({ x: b.x, y: top, w: b.w, h: bot - top }, (ctx) => {
      for (const g of barGeo) {
        rr(ctx, g.x - b.x, g.y - top, g.w, g.h, g.h / 2);
        ctx.fill();
      }
    });
    return pile(mk, 4, 0.02);
  }
  function shapeCall() {
    const mk = makeMask(boxes().side, (ctx, w, h) => {
      const S = Math.min(w, h * 1.05);
      const cx = w * 0.42;
      const cy = h * 0.63;
      const rot = -0.74;
      const R = S * 0.36;
      const c0 = -R * 0.6;
      const a0 = Math.PI * 0.16;
      const a1 = Math.PI * 0.84;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.lineWidth = S * 0.135;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.arc(0, c0, R, a0, a1);
      ctx.stroke();
      for (const a of [a0, a1]) {
        ctx.save();
        ctx.translate(R * Math.cos(a) * 0.9, c0 + R * Math.sin(a) * 0.9);
        ctx.rotate(a);
        rr(ctx, -S * 0.16, -S * 0.105, S * 0.3, S * 0.21, S * 0.07);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      // sound arcs from the earpiece, up and to the right
      const ex = R * Math.cos(a0) * 0.9;
      const ey = c0 + R * Math.sin(a0) * 0.9;
      const px = cx + ex * Math.cos(rot) - ey * Math.sin(rot);
      const py = cy + ex * Math.sin(rot) + ey * Math.cos(rot);
      ctx.lineCap = "round";
      ctx.lineWidth = S * 0.05;
      for (const r of [0.19, 0.3, 0.41]) {
        ctx.beginPath();
        ctx.arc(px + S * 0.02, py - S * 0.02, S * r, -Math.PI * 0.46, -Math.PI * 0.04);
        ctx.stroke();
      }
    });
    return pile(mk, 4, 0.025);
  }
  /* frame and tick are laid out in page space: they scroll with the form */
  const pageBox = (el: HTMLElement): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + window.scrollY - M.P, w: r.width, h: r.height };
  };
  function shapeFrame() {
    const fb = pageBox(formBox);
    const side = Math.max(10, (M.W - fb.w) / 2);
    const band = clamp(side * 0.5, 12, 30);
    const o = clamp(side * 0.46, 11, 30);
    const box = { x: fb.x - o - band, y: fb.y - o - band, w: fb.w + (o + band) * 2, h: fb.h + (o + band) * 2 };
    const mk = makeMask(box, (ctx, w, h) => {
      ctx.lineWidth = band;
      rr(ctx, band, band, w - band * 2, h - band * 2, band * 1.6);
      ctx.stroke();
      const r = band * (M.stack ? 1.5 : 1.9);
      for (const [x, y] of [
        [band, band],
        [w - band, h - band],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
      }
    });
    return pile(mk, 3, 0.05);
  }
  function shapeTick() {
    const fb = pageBox(formBox);
    const S = clamp(Math.min(fb.w * 0.5, 230), 130, 230);
    const box = { x: fb.x + (M.stack ? 4 : 0), y: fb.y + 34, w: S * 1.15, h: S * 0.9 };
    const mk = makeMask(box, (ctx, w, h) => {
      ctx.lineWidth = h * 0.21;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.55);
      ctx.lineTo(w * 0.38, h * 0.84);
      ctx.lineTo(w * 0.9, h * 0.16);
      ctx.stroke();
    });
    return pile(mk, 5, 0.04);
  }

  /* points → one slot per grain. Sorting both shapes the same way keeps the flow tidy:
     grain i sits at about the same left-to-right rank in every shape. */
  let reservoir = new Float32Array(0);
  function assign(input: Pts) {
    const out = new Float32Array(reservoir);
    let pts: number[] = input;
    if (pts.length / 3 > N) {
      const idx = Array.from({ length: pts.length / 3 }, (_, j) => j)
        .sort((a, b) => pts[a * 3 + 2]! - pts[b * 3 + 2]!)
        .slice(0, N);
      const cut: number[] = [];
      for (const j of idx) cut.push(pts[j * 3]!, pts[j * 3 + 1]!, pts[j * 3 + 2]!);
      pts = cut;
    }
    const n = pts.length / 3;
    const order = new Uint32Array(n);
    const key = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      order[j] = j;
      key[j] = pts[j * 3]! + pts[j * 3 + 1]! * 0.3 + (Math.random() - 0.5) * K * 7;
    }
    order.sort((a, b) => key[a]! - key[b]!);
    const used = Math.min(n, N);
    for (let r = 0; r < used; r++) {
      const j = order[Math.floor((r * n) / used)]!;
      const i = Math.floor(((r + 0.5) * N) / used);
      out[i * 3] = pts[j * 3]! - M.W / 2;
      out[i * 3 + 1] = M.Hc / 2 - pts[j * 3 + 1]!;
      out[i * 3 + 2] = pts[j * 3 + 2]!;
    }
    return out;
  }
  const shapes: Float32Array[] = [];
  let sack = new Float32Array(0);
  let sent = false;
  function buildAll() {
    measure();
    layoutBars();
    K = (M.stack ? 5.5 : 8.6) * (quality === "low" ? 1.25 : 1);
    // grains that a shape does not need wait above the top edge of the cloth
    reservoir = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      reservoir[i * 3] = (Math.random() - 0.5) * M.W * 1.1;
      reservoir[i * 3 + 1] = M.Hc / 2 + 70 + Math.random() * 240;
      reservoir[i * 3 + 2] = 0;
    }
    const makers = [shapeHero, shapeQuestion, shapePrice, shapeBars, shapeCall, shapeFrame];
    let raw: Pts[] = [];
    for (let pass = 0; pass < 4; pass++) {
      raw = makers.map((f) => f());
      const need = Math.max(...raw.map((p) => p.base ?? p.length / 3)); // every bottom layer must fit
      if (need <= N * 0.97) break;
      K *= Math.sqrt(need / (N * 0.9));
    }
    raw.forEach((p, i) => (shapes[i] = assign(p)));
    if (sent) shapes[5] = assign(shapeTick());
    // the sack the grains pour from, for the opening
    sack = new Float32Array(reservoir);
    const hero = shapes[0]!;
    for (let i = 0; i < N; i++) {
      if (hero[i * 3 + 1]! > M.Hc / 2 + 20) continue;
      sack[i * 3] = hero[i * 3]! * 0.3 + (Math.random() - 0.5) * 70;
      sack[i * 3 + 1] = M.Hc / 2 + 50 + Math.random() * M.Hc * 0.6;
      sack[i * 3 + 2] = K * 2;
    }
    gl?.sizeChanged();
  }

  /* ---------- timed morphs that scroll does not drive (the pour, a language switch, the tick) ---------- */
  let override: Override | null = null;
  function playOverride(a: Float32Array, b: Float32Array, dur: number, zone: Override["zone"]) {
    override?.tw?.kill();
    if (reduced || !gl) {
      override = null;
      gl?.dropPair();
      poke();
      return;
    }
    const o: Override = { a, b, t: 0, zone, tw: null };
    o.tw = gsap.to(o, {
      t: 1,
      duration: dur,
      ease: "none",
      onUpdate: () => poke(300),
      onComplete: () => {
        if (override === o) override = null;
        gl?.dropPair();
        poke();
      },
    });
    override = o;
  }

  async function startGL(): Promise<Gl> {
    if (qs.get("nogl") === "1") throw new Error("nogl");
    const THREE = await import("three");
    const phoneTier = quality !== "high";
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phoneTier || quality === "phone", alpha: false, powerPreference: "high-performance" });
    const dpr = quality === "low" ? 1 : Math.min(window.devicePixelRatio || 1, phoneTier ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x1657d9, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 6000);

    /* the tarp: a normal map of soft wrinkles, made once */
    const wr = (() => {
      const S = 256;
      const h = new Float32Array(S * S);
      const lat = (period: number) => {
        const g = new Float32Array(period * period).map(() => Math.random());
        return (xi: number, yi: number) => {
          const x = (xi * period) / S;
          const y = (yi * period) / S;
          const x0 = Math.floor(x);
          const y0 = Math.floor(y);
          const fx = x - x0;
          const fy = y - y0;
          const sx = fx * fx * (3 - 2 * fx);
          const sy = fy * fy * (3 - 2 * fy);
          const at = (gx: number, gy: number) => g[(gy % period) * period + (gx % period)]!;
          const a = at(x0, y0);
          const b = at(x0 + 1, y0);
          const c = at(x0, y0 + 1);
          const d = at(x0 + 1, y0 + 1);
          return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
        };
      };
      const n3 = lat(3);
      const n6 = lat(6);
      const n12 = lat(12);
      const n24 = lat(24);
      const r4 = lat(4);
      const r9 = lat(9);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          let v = n3(x, y) + n6(x, y) * 0.55 + n12(x, y) * 0.16 + n24(x, y) * 0.04;
          v += Math.pow(1 - Math.abs(2 * r4(x, y) - 1), 6) * 0.3 + Math.pow(1 - Math.abs(2 * r9(x, y) - 1), 7) * 0.1;
          h[y * S + x] = v;
        }
      const data = new Uint8Array(S * S * 4);
      const k = 4.2;
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const dx = (h[y * S + ((x + 1) % S)]! - h[y * S + ((x + S - 1) % S)]!) * k;
          const dy = (h[((y + 1) % S) * S + x]! - h[((y + S - 1) % S) * S + x]!) * k;
          const l = Math.hypot(dx, dy, 1);
          const i = (y * S + x) * 4;
          data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
          data[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
          data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
          data[i + 3] = 255;
        }
      const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.needsUpdate = true;
      return t;
    })();
    const tarpU = {
      uRes: { value: new THREE.Vector2(1, 1) },
      uShift: { value: 0 },
      uWr: { value: wr },
      uTop: { value: 0 },
      uHem: { value: 30 },
      uEye: { value: 220 },
      uWeave: { value: 4 },
      uBase: { value: new THREE.Vector3(...hex(0x1657d9)) },
      uShade: { value: new THREE.Vector3(...hex(0x0c3a9e)) },
      uHi: { value: new THREE.Vector3(...hex(0x3f7cf2)) },
    };
    const tarp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: tarpU, depthTest: false, depthWrite: false, vertexShader: TARP_VERT, fragmentShader: TARP_FRAG }));
    tarp.frustumCulled = false;
    tarp.renderOrder = 0;
    scene.add(tarp);

    /* one kernel: a flattened wedge, wide crown, narrow cream tip */
    const kernel = (() => {
      const g = new THREE.SphereGeometry(1, quality === "low" ? 7 : 8, quality === "low" ? 5 : 6);
      const p = g.attributes.position!;
      const tone = new Float32Array(p.count);
      const sm = (a: number, b: number, x: number) => {
        const t = clamp((x - a) / (b - a));
        return t * t * (3 - 2 * t);
      };
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i);
        const y = p.getY(i);
        let z = p.getZ(i);
        const t = (y + 1) / 2;
        const width = 0.36 + 0.62 * Math.pow(t, 0.6);
        const thick = 0.17 + 0.09 * t;
        const yy = y > 0.1 ? 0.1 + (y - 0.1) * 0.36 : y;
        x *= width * 0.5;
        z *= thick;
        const dent = Math.exp(-((x * x) / 0.04 + Math.pow(yy - 0.05, 2) / 0.06)) * 0.06;
        if (Math.abs(z) > 0.04) z -= Math.sign(z) * dent;
        p.setXYZ(i, x, (yy + 0.29) * 0.7, z);
        tone[i] = sm(0.06, 0.4, t);
      }
      g.computeVertexNormals();
      g.setAttribute("tone", new THREE.BufferAttribute(tone, 1));
      return g;
    })();

    const aA = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    aA.setUsage(THREE.DynamicDrawUsage);
    const aB = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    aB.setUsage(THREE.DynamicDrawUsage);
    const rnd = new Float32Array(N * 4);
    const key = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
      key[i] = i / N;
    }
    const aRnd = new THREE.InstancedBufferAttribute(rnd, 4);
    const aKey = new THREE.InstancedBufferAttribute(key, 1);
    const instanced = (base: BufferGeometry) => {
      const g = new THREE.InstancedBufferGeometry();
      g.index = base.index;
      for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k] as BufferAttribute);
      g.setAttribute("aA", aA);
      g.setAttribute("aB", aB);
      g.setAttribute("aRnd", aRnd);
      g.setAttribute("aKey", aKey);
      g.instanceCount = N;
      return g;
    };
    const U = {
      uMix: { value: 0 },
      uTime: { value: 0 },
      uK: { value: K },
      uLevel: { value: 0 },
      uPtrR: { value: 70 },
      uTrail: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
      uRing: { value: [new THREE.Vector4(), new THREE.Vector4()] },
      uYellow: { value: new THREE.Vector3(...hex(0xffc42e)) },
      uOrange: { value: new THREE.Vector3(...hex(0xf28c1b)) },
      uCream: { value: new THREE.Vector3(...hex(0xfff3d1)) },
    };
    const shadows = new THREE.Mesh(
      instanced(new THREE.PlaneGeometry(2, 2)),
      new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: GRAIN_COMMON + SHADOW_VERT, fragmentShader: SHADOW_FRAG }),
    );
    shadows.frustumCulled = false;
    shadows.renderOrder = 1;
    scene.add(shadows);
    const grains = new THREE.Mesh(
      instanced(kernel),
      new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: true, depthWrite: true, vertexShader: GRAIN_COMMON + KERNEL_VERT, fragmentShader: KERNEL_FRAG }),
    );
    grains.frustumCulled = false;
    grains.renderOrder = 2;
    scene.add(grains);

    let pA: Float32Array | null = null;
    let pB: Float32Array | null = null;
    const setPair = (a: Float32Array, b: Float32Array) => {
      if (a === pA && b === pB) return;
      pA = a;
      pB = b;
      aA.array.set(a);
      aB.array.set(b);
      aA.needsUpdate = aB.needsUpdate = true;
    };
    function size() {
      const W = M.W;
      const H = M.Hc;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.position.z = H / 2 / Math.tan(Math.PI / 12);
      camera.far = camera.position.z * 3;
      camera.updateProjectionMatrix();
      tarpU.uRes.value.set(W, H);
      tarpU.uTop.value = H / 2;
      tarpU.uHem.value = parseFloat(getComputedStyle(root).getPropertyValue("--hem")) || 30;
      tarpU.uEye.value = M.stack ? 128 : 236;
      tarpU.uWeave.value = Math.max(4, Math.round(4 * dpr)) / dpr;
      U.uK.value = K;
      U.uPtrR.value = Math.max(48, K * 7.5);
    }

    /* pointer: a hand through the grain (mouse), one outward ring (touch) */
    const ptr = { x: 0, y: 0, on: false };
    const head = { x: 0, y: 0, s: 0 };
    const drop = { x: 1e6, y: 1e6 };
    const trail = U.uTrail.value;
    const rings = [
      { x: 0, y: 0, age: 9 },
      { x: 0, y: 0, age: 9 },
    ];
    let ringI = 0;
    const toWorld = (e: PointerEvent): [number, number] => [e.clientX - M.W / 2, M.Hc / 2 - e.clientY - shift];
    if (!reduced) {
      listen(
        window,
        "pointermove",
        (e) => {
          if (e.pointerType !== "mouse") return;
          [ptr.x, ptr.y] = toWorld(e);
          if (!ptr.on) {
            head.x = ptr.x;
            head.y = ptr.y;
          }
          ptr.on = true;
          poke(900);
        },
        { passive: true },
      );
      listenAny(document, "mouseleave", () => {
        ptr.on = false;
        poke(1500);
      });
      listen(
        window,
        "pointerdown",
        (e) => {
          if (e.pointerType === "mouse") return;
          const [x, y] = toWorld(e);
          rings[ringI] = { x, y, age: 0 };
          ringI = 1 - ringI;
          poke(1500);
        },
        { passive: true },
      );
    }

    const timer = new THREE.Timer();
    timer.connect(document);
    let level = 0;
    let frames = 0;
    function frame() {
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.1);
      updateScroll(dt);
      followVoice();
      const playing = voice.playing && !reduced;
      const target = playing ? voice.level() : 0;
      level += (target - level) * (1 - Math.exp(-dt * 16));
      if (playing || level > 0.004) poke(200);

      if (ptr.on) {
        const k = 1 - Math.exp(-dt * 14);
        head.x += (ptr.x - head.x) * k;
        head.y += (ptr.y - head.y) * k;
        head.s = Math.min(1, head.s + dt * 5);
      } else head.s = Math.max(0, head.s - dt * 2.4);
      const R = U.uPtrR.value;
      if (head.s > 0.2 && Math.hypot(head.x - drop.x, head.y - drop.y) > R * 0.45) {
        for (let k = 5; k > 1; k--) trail[k]!.copy(trail[k - 1]!);
        trail[1]!.set(head.x, head.y, head.s);
        drop.x = head.x;
        drop.y = head.y;
      }
      trail[0]!.set(head.x, head.y, head.s);
      let moving = head.s > 0;
      for (let k = 1; k < 6; k++) {
        trail[k]!.z = Math.max(0, trail[k]!.z - dt);
        if (trail[k]!.z > 0) moving = true;
      }
      rings.forEach((r, i) => {
        const v = U.uRing.value[i]!;
        if (r.age < 1.3) {
          r.age += dt;
          v.set(r.x, r.y, 30 + r.age * 430, Math.max(0, 1 - r.age / 1.3));
          moving = true;
        } else v.w = 0;
      });
      if (moving) poke(200);

      if (performance.now() > dirtyUntil && frames > 3) return;
      frames++;
      if (override && (override.zone === "top" ? sNow > 0.5 : sNow < 4.5)) override.tw?.progress(1); // scrolled away: finish it now
      if (override) {
        setPair(override.a, override.b);
        U.uMix.value = override.t;
      } else {
        const k = Math.min(Math.floor(sNow), STEPS - 1);
        setPair(shapes[k]!, shapes[k + 1]!);
        U.uMix.value = sNow - k;
      }
      U.uTime.value = timer.getElapsed();
      U.uLevel.value = level;
      camera.position.y = -shift;
      tarpU.uShift.value = shift;
      renderer.render(scene, camera);
    }
    size();
    renderer.setAnimationLoop(frame);
    listenAny(document, "visibilitychange", () => {
      renderer.setAnimationLoop(document.hidden ? null : frame);
      if (!document.hidden) poke();
    });
    listen(window, "scroll", () => poke(600), { passive: true });
    listenAny(canvas, "webglcontextlost", (e) => {
      e.preventDefault();
      root.classList.add("no-gl");
      root.classList.remove("gl-on");
    });
    return {
      sizeChanged() {
        size();
        pA = pB = null;
        poke(1200);
      },
      dropPair() {
        pA = pB = null;
      },
      dispose() {
        renderer.setAnimationLoop(null);
        timer.dispose();
        renderer.dispose();
      },
    };
  }

  /* ---------- boot ---------- */
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`400 200px ${disp()}`, "बोलकर बेचें Sell by speaking ₹50 ?"), document.fonts.ready]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    /* draw with whatever font is there */
  }
  const step = qs.get("step");
  measure();
  if (step !== null) window.scrollTo(0, Number(step) >= 5 ? M.P + M.Hs * 0.95 : M.storyTop + Number(step) * M.Hs + 1);
  uManual = rawU();
  let loopRaf = 0;
  try {
    buildAll();
    gl = await startGL();
    gl.sizeChanged();
    root.classList.add("gl-on");
  } catch (err) {
    gl = null;
    root.classList.add("no-gl");
    if (!(err instanceof Error && err.message === "nogl")) console.warn("WebGL is off, showing the plain version.", err);
    const loop = () => {
      updateScroll(0.016);
      followVoice();
      loopRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  ScrollTrigger.refresh();
  // the pour: grains fall from the top edge and settle into the name
  if (gl && !reduced && step === null && window.scrollY < 8) playOverride(sack, shapes[0]!, 3.1, "top");
  poke(2000);

  let rz = 0;
  listen(window, "resize", () => {
    clearTimeout(rz);
    rz = window.setTimeout(() => {
      const w = M.W;
      const h = M.Hc;
      measure();
      if (M.W === w && Math.abs(M.Hc - h) <= 150) {
        layoutBars(); // only the phone's address bar moved
        return;
      }
      buildAll();
      ScrollTrigger.refresh();
      poke(1200);
    }, 220);
  });
  listenAny(window, "sy:lang", () => {
    requestAnimationFrame(() => {
      measure();
      layoutBars();
      if (!gl) return;
      const old = shapes[0]!;
      shapes[0] = assign(shapeHero());
      shapes[5] = assign(sent ? shapeTick() : shapeFrame());
      gl.dropPair();
      if (sNow < 0.4 && !(override && override.a === sack)) playOverride(old, shapes[0], 1.7, "top");
      poke(1200);
    });
  });
  listenAny(window, "sy:form", (e) => {
    sent = (e as CustomEvent<{ state: string }>).detail.state === "sent";
    if (sent) formSec.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    requestAnimationFrame(() => {
      measure();
      if (!gl) return;
      const from = shapes[5]!;
      shapes[5] = assign(sent ? shapeTick() : shapeFrame());
      playOverride(from, shapes[5], sent ? 1.9 : 1.7, "form");
    });
  });
  // today's price and the mandi bars stream in after the page: draw them when they land. The
  // CSS bars this script adds itself are not news.
  const isOwnBar = (n: Node) => n instanceof HTMLElement && n.classList.contains("fbbar");
  const liveWatch = new MutationObserver((records) => {
    if (records.every((r) => [...r.addedNodes, ...r.removedNodes].every(isOwnBar))) return;
    measure();
    layoutBars();
    if (!gl) return;
    shapes[2] = assign(shapePrice());
    shapes[3] = assign(shapeBars());
    gl.dropPair();
    poke(1200);
  });
  liveWatch.observe(liveCap, { childList: true, subtree: true });
  liveWatch.observe(compareCap, { childList: true });
  off.push(() => liveWatch.disconnect());
  let ro = 0;
  let lastH = formBox.offsetHeight;
  const formWatch = new ResizeObserver(() => {
    clearTimeout(ro);
    ro = window.setTimeout(() => {
      if (!gl || Math.abs(formBox.offsetHeight - lastH) < 6) return;
      lastH = formBox.offsetHeight;
      measure();
      if (sent) return;
      shapes[5] = assign(shapeFrame());
      gl.dropPair();
      poke(800);
    }, 260);
  });
  formWatch.observe(formBox);
  off.push(() => formWatch.disconnect());

  return () => {
    cancelAnimationFrame(loopRaf);
    clearTimeout(rz);
    clearTimeout(ro);
    override?.tw?.kill();
    stopGuide();
    off.forEach((f) => f());
    gl?.dispose();
    root.classList.remove("gl-on", "no-gl");
  };
}

/* ------------------------------------------------------------------------------------ */
/* Shaders                                                                               */
/* ------------------------------------------------------------------------------------ */

const TARP_VERT = /* glsl */ `varying vec2 vP; varying vec2 vUv; uniform vec2 uRes; uniform float uShift;
  void main(){ vUv = uv; vP = position.xy*0.5*uRes + vec2(0.0, -uShift); gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const TARP_FRAG = /* glsl */ `precision highp float;
  varying vec2 vP; varying vec2 vUv;
  uniform sampler2D uWr; uniform float uTop, uHem, uEye, uWeave; uniform vec3 uBase, uShade, uHi;
  void main(){
    vec2 p = vP;
    vec2 r1 = vec2(p.x*0.906 + p.y*0.423, -p.x*0.423 + p.y*0.906);
    vec3 a = texture2D(uWr, r1/vec2(1700.0, 560.0)).xyz*2.0-1.0;
    vec2 r2 = vec2(p.x*0.766 - p.y*0.643, p.x*0.643 + p.y*0.766);
    vec3 b = texture2D(uWr, r2/vec2(980.0, 400.0) + vec2(0.31,0.67)).xyz*2.0-1.0;
    vec2 ga = a.xy*vec2(0.33, 1.0), gb = b.xy*vec2(0.41, 1.0);
    vec2 nxy = vec2(ga.x*0.906 - ga.y*0.423, ga.x*0.423 + ga.y*0.906)*0.62
             + vec2(gb.x*0.766 + gb.y*0.643, -gb.x*0.643 + gb.y*0.766)*0.36;
    vec2 F = vec2(372.0, 296.0);
    vec2 c = (p + vec2(57.0, -41.0) + a.xy*9.0)/F;
    vec2 nr = floor(c + 0.5);
    vec2 dd = (c - nr)*F;
    vec2 sg = mod(nr, 2.0)*2.0 - 1.0;
    float w = 5.0;
    nxy += sg*(dd/w)*exp(-(dd*dd)/(w*w))*0.7;
    vec3 n = normalize(vec3(nxy, 1.0));
    vec3 L = normalize(vec3(-0.48, 0.58, 0.66));
    float sh = dot(n, L)/L.z - 1.0;
    vec3 col = uBase;
    col = mix(col, uShade, clamp(-sh*1.35, 0.0, 1.0));
    col = mix(col, uHi, clamp(sh*1.0, 0.0, 1.0));
    col += pow(max(dot(n, normalize(L + vec3(0.0,0.0,1.0))), 0.0), 42.0)*0.06;
    col += (exp(-(dd.x*dd.x)/2.6) + exp(-(dd.y*dd.y)/2.6))*0.05;
    vec2 wc = p/uWeave; vec2 ci = floor(wc); vec2 cf = fract(wc);
    float over = mod(ci.x + ci.y, 2.0);
    float tape = mix(sin(cf.y*3.14159), sin(cf.x*3.14159), over);
    col *= 0.94 + 0.1*tape;
    float t = uTop - p.y;
    if (t < uHem*1.8) {
      float band = 1.0 - smoothstep(uHem - 1.0, uHem + 1.0, t);
      float u = clamp(t/uHem, 0.0, 1.0);
      col = mix(col, col*(0.84 + 0.3*sin(u*3.14159)), band);
      col *= 1.0 - 0.3*exp(-pow((t - uHem)/1.7, 2.0));
      col += 0.07*exp(-pow((t - uHem - 3.2)/1.5, 2.0));
      float ex = (floor(p.x/uEye) + 0.5)*uEye;
      vec2 d = vec2(p.x - ex, t - uHem*0.5);
      float r = length(d); float R = uHem*0.33;
      float ring = smoothstep(R + 1.0, R, r)*smoothstep(R*0.5, R*0.5 + 1.0, r);
      float hole = smoothstep(R*0.5 + 1.0, R*0.5, r);
      float lit = 0.5 + 0.5*dot(normalize(d + 1e-4), normalize(vec2(-0.6, -0.8)));
      vec3 metal = mix(vec3(0.40,0.45,0.52), vec3(0.97,0.98,1.0), lit*lit);
      float drop = smoothstep(R*1.8, R*0.9, length(d - vec2(1.6, 2.2)))*0.3;
      col *= 1.0 - drop*(1.0 - ring)*(1.0 - hole);
      col = mix(col, metal, ring);
      col = mix(col, vec3(0.03,0.09,0.28), hole);
    }
    vec2 q = vUv - 0.5;
    col *= 1.0 - 0.3*smoothstep(0.3, 0.88, length(q*vec2(1.0, 0.94)));
    gl_FragColor = vec4(col, 1.0);
  }`;

const GRAIN_COMMON = /* glsl */ `
  attribute vec3 aA; attribute vec3 aB; attribute vec4 aRnd; attribute float aKey;
  uniform float uMix, uTime, uK, uLevel, uPtrR; uniform vec3 uTrail[6]; uniform vec4 uRing[2];
  vec3 grainPos(out float air, out float e){
    float delay = aKey*0.5 + aRnd.x*0.15;
    float p = clamp((uMix - delay)/0.35, 0.0, 1.0);
    e = p*p*(3.0 - 2.0*p);
    vec3 pos = mix(aA, aB, e);
    vec2 dAB = aB.xy - aA.xy;
    float travel = length(dAB);
    air = sin(3.14159265*p)*step(0.5, travel);
    vec2 dir = dAB/max(travel, 0.001);
    pos.xy += vec2(-dir.y, dir.x)*air*min(travel, 700.0)*0.17*(aRnd.z - 0.5);
    pos.z += air*(uK*2.6 + min(travel, 900.0)*0.11)*(0.55 + 0.9*aRnd.y);
    float hop = uLevel*pow(abs(sin(uTime*(7.0 + 9.0*aRnd.x) + aRnd.y*6.2832)), 4.0);
    pos.z += hop*uK*2.3;
    pos.xy += (aRnd.zw - 0.5)*hop*uK*0.9;
    vec2 disp = vec2(0.0); float up = 0.0;
    for (int j = 0; j < 6; j++) {
      vec3 tr = uTrail[j];
      if (tr.z > 0.001) {
        vec2 d = pos.xy - tr.xy; float dist = length(d) + 0.001;
        float f = 1.0 - smoothstep(0.0, uPtrR, dist); f *= f;
        disp += (d/dist)*f*tr.z; up = max(up, f*tr.z);
      }
    }
    float dl = length(disp);
    if (dl > 1.0) disp /= dl;
    pos.xy += disp*uPtrR*0.62;
    pos.z += up*uK*0.9;
    for (int j = 0; j < 2; j++) {
      vec4 rg = uRing[j];
      if (rg.w > 0.001) {
        vec2 d = pos.xy - rg.xy; float dist = length(d) + 0.001;
        float f = exp(-pow((dist - rg.z)/(uK*6.5), 2.0))*rg.w;
        pos.xy += (d/dist)*f*uK*4.2; pos.z += f*uK*3.6;
      }
    }
    return pos;
  }`;

const SHADOW_VERT = /* glsl */ `
  varying vec2 vQ; varying float vA;
  void main(){
    float air, e; vec3 pos = grainPos(air, e);
    float h = max(pos.z, 0.0);
    float size = uK*(0.95 + h*0.014);
    vec2 off = vec2(0.42, -0.52)*(h*0.95 + uK*0.1);
    vQ = position.xy;
    vA = 0.3/(1.0 + h*0.03);
    gl_Position = projectionMatrix*viewMatrix*vec4(pos.xy + off + position.xy*size, 0.2, 1.0);
  }`;

const SHADOW_FRAG = /* glsl */ `precision highp float; varying vec2 vQ; varying float vA;
  void main(){ float r = length(vQ); float a = smoothstep(1.0, 0.2, r)*vA; if (a < 0.004) discard; gl_FragColor = vec4(0.02, 0.09, 0.30, a); }`;

const KERNEL_VERT = /* glsl */ `
  attribute float tone;
  uniform vec3 uYellow, uOrange, uCream;
  varying vec3 vCol; varying vec3 vN; varying float vAo;
  mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
  mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
  mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  void main(){
    float air, e; vec3 pos = grainPos(air, e);
    float layer = mix(aA.z, aB.z, e)/uK;
    float sz = uK*(0.84 + 0.3*aRnd.w);
    mat3 R = rotZ(aRnd.x*6.2832 + air*4.0*(aRnd.y - 0.5))
           * rotX((aRnd.y - 0.5)*0.8 + air*7.0*(aRnd.z - 0.5) + layer*0.3*(aRnd.z - 0.5))
           * rotY((aRnd.z - 0.5)*0.7);
    vN = R*normal;
    vec3 crown = mix(uYellow, uOrange, smoothstep(0.3, 1.0, aRnd.w));
    crown *= 0.93 + 0.14*aRnd.z;
    vCol = mix(uCream, crown, tone);
    vAo = mix(0.68, 1.02, clamp(layer/0.9, 0.0, 1.0)) + 0.1*clamp((layer - 0.9)/1.2, 0.0, 1.0);
    gl_Position = projectionMatrix*viewMatrix*vec4(pos + R*(position*sz), 1.0);
  }`;

const KERNEL_FRAG = /* glsl */ `precision highp float; varying vec3 vCol; varying vec3 vN; varying float vAo;
  void main(){
    vec3 n = normalize(vN);
    vec3 L = normalize(vec3(-0.46, 0.58, 0.67));
    float wrap = pow(dot(n, L)*0.5 + 0.5, 1.25);
    vec3 dark = vCol*vec3(0.62, 0.40, 0.22);
    vec3 col = mix(dark, vCol, wrap)*vAo;
    col += pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 34.0)*0.36*vec3(1.0, 0.97, 0.86);
    gl_FragColor = vec4(col, 1.0);
  }`;
