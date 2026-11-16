import Link from "next/link";
import { CALL_ART } from "./art/CallArt";
import { KmZero } from "./art/StopArt";
import { BUYERS, CALL, HERO, MAILTO, PRIVACY, PROBLEM, ROADMAP, SITE, TEAM, TODAY, WHY_CALL, type Figure, type Status } from "./content";
import { CallReveal } from "./CallReveal";

/** The landing page's sections other than the road and the live data (docs/10 "Page structure"). */

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function StatusTag({ status }: { status: Status }) {
  return (
    <span className="lp-tag" data-status={status === "Live" ? "live" : status === "In progress" ? "progress" : "planned"}>
      {status}
    </span>
  );
}

function Source({ f }: { f: Figure }) {
  return (
    <p className="lp-fig__src">
      Source:{" "}
      {f.href ? (
        <a href={f.href} rel="noopener" target="_blank">
          {f.source}
        </a>
      ) : (
        f.source
      )}
    </p>
  );
}

export function Header({ current }: { current?: "faq" } = {}) {
  return (
    <header className="lp-top">
      <Link className="lp-mark" href="/">
        <b>{SITE.name}</b>
        <span lang="hi">{SITE.nameHi}</span>
      </Link>
      <nav className="lp-nav" aria-label="Main">
        <Link href="/#how">How it works</Link>
        <Link href="/#buyers">For buyers</Link>
        <Link href="/faq" aria-current={current === "faq" ? "page" : undefined}>
          FAQ
        </Link>
      </nav>
      <a className="lp-btn lp-btn--sm" href="/app">
        Open the app
      </a>
    </header>
  );
}

export function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="hero-title">
      <div className="lp-hero__text">
        <h1 id="hero-title">{HERO.title}</h1>
        <p className="lp-hero__lede">{HERO.lede}</p>
        <p className="lp-hero__status">
          <StatusTag status="Live" />
          <span>{HERO.status}</span>
        </p>
        <div className="lp-acts">
          <a className="lp-btn lp-btn--neel" href="/app">
            Try what works today
            <Arrow />
          </a>
          <a className="lp-btn lp-btn--line" href={MAILTO.buyer}>
            Join as a buyer
          </a>
        </div>
      </div>
      <figure className="lp-hero__art" aria-hidden="true">
        <div className="lp-strip" />
        <KmZero className="lp-kmzero" />
        <div className="lp-strip" />
      </figure>
    </section>
  );
}

export function Problem() {
  return (
    <section className="lp-sec lp-problem" id="problem" aria-labelledby="problem-title">
      <div className="lp-wrap">
        <h2 id="problem-title">{PROBLEM.title}</h2>
        <p className="lp-lead">{PROBLEM.lead}</p>
        <ul className="lp-figs">
          {PROBLEM.figures.map((f) => (
            <li key={f.value} className="lp-fig">
              <p className="lp-fig__val">{f.value}</p>
              <p className="lp-fig__text">{f.text}</p>
              <Source f={f} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Call() {
  return (
    <section className="lp-sec lp-call" id="how" aria-labelledby="call-title">
      <div className="lp-wrap">
        <div className="lp-head">
          <StatusTag status="Planned" />
          <h2 id="call-title">{CALL.title}</h2>
          <p className="lp-lead">{CALL.lead}</p>
        </div>
        <CallReveal>
          <ol className="lp-steps">
            {CALL.steps.map((step, i) => {
              const Art = CALL_ART[i]!;
              return (
                <li key={step.title} className="lp-step" style={{ ["--i" as string]: i }}>
                  <div className="lp-step__art" aria-hidden="true">
                    <Art />
                  </div>
                  <h3>
                    <span className="lp-step__n" aria-hidden="true">
                      {i + 1}
                    </span>
                    {step.title}
                  </h3>
                  <p>{step.text}</p>
                </li>
              );
            })}
          </ol>
        </CallReveal>
        <p className="lp-call__needs">{CALL.needs}</p>
      </div>
    </section>
  );
}

export function Today({ screen }: { screen: React.ReactNode }) {
  return (
    <section className="lp-sec lp-today" id="today" aria-labelledby="today-title">
      <div className="lp-wrap lp-today__grid">
        <div>
          <StatusTag status="Live" />
          <h2 id="today-title">{TODAY.title}</h2>
          <p className="lp-lead">{TODAY.lead}</p>
          <ul className="lp-uses">
            {TODAY.items.map((it) => (
              <li key={it.name} className="lp-use">
                <div className="lp-use__head">
                  <h3>
                    {it.name} <span lang="hi">{it.nameHi}</span>
                  </h3>
                  <StatusTag status={it.status} />
                </div>
                <p>{it.text}</p>
                {"formula" in it && <p className="lp-formula">{it.formula}</p>}
              </li>
            ))}
          </ul>
          <a className="lp-btn lp-btn--neel" href="/app">
            Open the app
            <Arrow />
          </a>
        </div>
        <figure className="lp-today__screen" role="img" aria-label={TODAY.screenLabel}>
          {screen}
        </figure>
      </div>
    </section>
  );
}

export function WhyCall() {
  return (
    <section className="lp-sec lp-why" id="why-call" aria-labelledby="why-title">
      <div className="lp-wrap">
        <h2 id="why-title">{WHY_CALL.title}</h2>
        <p className="lp-lead">{WHY_CALL.lead}</p>
        <ul className="lp-figs lp-figs--three">
          {WHY_CALL.figures.map((f) => (
            <li key={f.value} className="lp-fig">
              <p className="lp-fig__val">{f.value}</p>
              <p className="lp-fig__text">{f.text}</p>
              <Source f={f} />
            </li>
          ))}
        </ul>
        <h3 className="lp-holds__title">{WHY_CALL.holdsTitle}</h3>
        <ul className="lp-holds">
          {WHY_CALL.holds.map((h) => (
            <li key={h}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5L10 17.5L19 7" />
              </svg>
              {h}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Buyers() {
  return (
    <section className="lp-sec lp-buyers" id="buyers" aria-labelledby="buyers-title">
      <div className="lp-wrap">
        <StatusTag status="In progress" />
        <h2 id="buyers-title">{BUYERS.title}</h2>
        <p className="lp-lead">{BUYERS.lead}</p>
        <dl className="lp-points">
          {BUYERS.points.map((p) => (
            <div key={p.title}>
              <dt>{p.title}</dt>
              <dd>{p.text}</dd>
            </div>
          ))}
        </dl>
        <a className="lp-btn" href={MAILTO.buyer}>
          Join as a buyer
        </a>
      </div>
    </section>
  );
}

export function Roadmap() {
  return (
    <section className="lp-sec lp-roadmap" id="status" aria-labelledby="roadmap-title">
      <div className="lp-wrap">
        <h2 id="roadmap-title">{ROADMAP.title}</h2>
        <ol className="lp-map">
          {ROADMAP.steps.map((s, i) => (
            <li key={s.title} className="lp-map__step" data-status={s.status === "Live" ? "live" : s.status === "In progress" ? "progress" : "planned"}>
              <span className="lp-map__n" aria-hidden="true">
                {i + 1}
              </span>
              <p className="lp-map__label">{s.label}</p>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="lp-map__join">{ROADMAP.join}</p>
      </div>
    </section>
  );
}

export function Team() {
  return (
    <section className="lp-sec lp-team" id="team" aria-labelledby="team-title">
      <div className="lp-wrap">
        <h2 id="team-title">{TEAM.title}</h2>
        <p className="lp-lead">{TEAM.text}</p>
        <p className="lp-team__mail">
          <a href={MAILTO.contact}>{SITE.email}</a>
        </p>
      </div>
    </section>
  );
}

export function Footer({ credits }: { credits: string }) {
  return (
    <footer className="lp-foot">
      <div className="lp-wrap">
        <nav className="lp-foot__nav" aria-label="Footer">
          <Link href="/faq">FAQ</Link>
          <a href="/app">Open the app</a>
          <a href={MAILTO.contact}>Contact</a>
        </nav>
        <p id="privacy">{PRIVACY}</p>
        <p>{credits}</p>
        <p>
          © 2026 {SITE.team}, {SITE.place}.
        </p>
      </div>
    </footer>
  );
}
