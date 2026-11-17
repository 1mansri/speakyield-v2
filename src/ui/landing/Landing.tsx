import Link from "next/link";
import { Suspense } from "react";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { LANDING_SCENES, STORY_LINES } from "@/ui/content/story";
import { MAILTO, PAGE, SITE, STORY_EN } from "./content";
import { EarlyAccessForm } from "./EarlyAccessForm";
import { GrainClient, type StoryCue } from "./grain/GrainClient";
import { STORY_ENVELOPE } from "./grain/storyEnvelope.generated";
import { CompareStep, CompareWaiting } from "./CompareStep";
import { TRUCK_PATH } from "./grain/truck";
import { LiveStep, LiveWaiting } from "./LiveStep";
import { ariaBoth, T, Words } from "./T";

export type PageLang = "hi" | "en";

/** The language switch: plain links, so it works before (and without) the page's script. */
export function LangSwitch({ lang }: { lang: PageLang }) {
  return (
    <nav className="lang" {...ariaBoth(PAGE.language, lang)}>
      <a href="?lang=hi" hrefLang="hi" lang="hi" data-lang-set="hi" aria-current={lang === "hi" ? "true" : undefined}>
        हिं
      </a>
      <a href="?lang=en" hrefLang="en" lang="en" data-lang-set="en" aria-current={lang === "en" ? "true" : undefined}>
        EN
      </a>
    </nav>
  );
}

const mic = (lang: PageLang) => (
  <button className="mic" type="button" data-voice aria-pressed="false" {...ariaBoth(PAGE.listen, lang)}>
    <span className="l-play">
      <T v={PAGE.listen} />
    </span>
    <span className="l-stop">
      <T v={PAGE.pause} />
    </span>
    <span className="disc">
      <svg className="i-mic" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="8.5" y="2.5" width="7" height="12.5" rx="3.5" />
        <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21.5h7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <svg className="i-stop" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="5" width="4.5" height="14" rx="1.2" />
        <rect x="13.5" y="5" width="4.5" height="14" rx="1.2" />
      </svg>
    </span>
  </button>
);

/**
 * The home page (docs/10, D44): a blue mandi tarpaulin on which maize grain forms each step's word or
 * picture as the visitor scrolls, then the early-access form. All text is in the HTML in both
 * languages; the grain (WebGL, loaded after the page) is decoration on top of it.
 */
export function Landing({ lang }: { lang: PageLang }) {
  const story = FIXED_AUDIO.story;
  // The story audio is made by `pnpm tts:pregenerate`; without it the page has no mic, nothing else changes.
  // The mic's clip: the story's scenes 2–3 (D47), from just before their first line to just after their last.
  const clip = story?.lines.filter((l) => LANDING_SCENES.includes(l.scene)) ?? [];
  const audio =
    story && clip.length > 0
    ? {
        url: story.url,
        segment: [Math.max(0, clip[0]!.startMs - 150) / 1000, (clip.at(-1)!.endMs + 300) / 1000] as [number, number],
        envelope: story.hash === STORY_ENVELOPE.storyHash,
        cues: story.lines.map(
          (l, i): StoryCue => ({
            a: l.startMs / 1000,
            b: l.endMs / 1000,
            who: STORY_LINES[i]?.who ?? "phone",
            hi: STORY_LINES[i]?.text ?? "",
            en: STORY_EN[i] ?? "",
          }),
        ),
      }
    : null;
  return (
    <div className="gp no-js" data-lang={lang} id="top">
      <a className="skip" href="#early-access">
        <T v={PAGE.skip} />
      </a>
      <div className="ground" aria-hidden="true" />
      <canvas className="gl" aria-hidden="true" />

      <main id="main">
        <section className="story" {...ariaBoth(PAGE.storyLabel, lang)}>
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className="mk" id={`step-${i}`} style={{ top: `calc(100svh * ${i})` }} />
          ))}

          <div className="stage" data-at="0">
            <header className="nav">
              <a className="mark" href="#top">
                SpeakYield
              </a>
              <div className="nav-r">
                <LangSwitch lang={lang} />
                <a className="btn" href="#early-access">
                  <T v={PAGE.joinShort} />
                </a>
              </div>
            </header>

            <div className="cap" data-step="0" data-on="">
              <div className="fb" data-kind="hero" aria-hidden="true">
                <T v={PAGE.hero.title} />
              </div>
              <div className="cap-body">
                <h1 className="vh">
                  <T v={PAGE.hero.title} />
                </h1>
                <p className="big">
                  <Words v={PAGE.hero.line} />
                </p>
                <div className="acts">
                  <a className="btn" href="#early-access">
                    <T v={PAGE.join} />
                  </a>
                  <a className="lnk" href="/app">
                    <T v={PAGE.openApp} />
                  </a>
                </div>
              </div>
              <svg className="hint" viewBox="0 0 28 28" aria-hidden="true">
                <path d="M5 9l9 9 9-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="cap" data-step="1">
              <div className="fb" data-kind="side" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path fill="#FFC42E" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
                </svg>
              </div>
              <div className="cap-body">
                <h2 className="huge">
                  <T v={PAGE.call.title} />
                </h2>
                <p className="line">
                  <Words v={PAGE.call.line} />
                </p>
              </div>
            </div>

            <div className="cap" data-step="2" data-live>
              <Suspense fallback={<LiveWaiting />}>
                <LiveStep />
              </Suspense>
            </div>

            <div className="cap" data-step="3" data-compare>
              <Suspense fallback={<CompareWaiting />}>
                <CompareStep />
              </Suspense>
            </div>

            <div className="cap" data-step="4">
              <div className="fb" data-kind="side" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path fill="#FFC42E" d={TRUCK_PATH} />
                </svg>
              </div>
              <div className="cap-body">
                <h2 className="big">
                  <Words v={PAGE.buyers.title} />
                </h2>
                <p className="line">
                  <T v={PAGE.buyers.line} />
                </p>
              </div>
            </div>

            <p className="sub" data-voice-sub aria-hidden="true" />

            <div className="dock">
              <a className="btn" href="#early-access">
                <T v={PAGE.joinShort} />
              </a>
              {audio ? mic(lang) : null}
            </div>
            <div className="prog" aria-hidden="true">
              <i data-on="" />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </section>

        <section className="form-sec" id="early-access">
          <div className="form-box">
            <EarlyAccessForm />
          </div>
        </section>
      </main>

      <footer className="foot">
        <span>
          <T v={PAGE.footer.place} />
        </span>
        <a className="lnk" href={MAILTO.contact}>
          {SITE.email}
        </a>
        <Link className="lnk" href="/faq">
          <T v={PAGE.faq} />
        </Link>
        <LangSwitch lang={lang} />
      </footer>

      <GrainClient story={audio} />
    </div>
  );
}
