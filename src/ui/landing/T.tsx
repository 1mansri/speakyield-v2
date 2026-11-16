import { Fragment, type CSSProperties } from "react";
import type { Both } from "./content";

/**
 * Text in both page languages. Both are in the HTML (search engines and the no-script page read
 * them); CSS shows the one that matches `.gp[data-lang]`, so switching needs no re-render.
 */
export function T({ v }: { v: Both }) {
  return (
    <>
      <span className="t-hi" lang="hi">
        {v.hi}
      </span>
      <span className="t-en" lang="en">
        {v.en}
      </span>
    </>
  );
}

/** Like T, word by word, so a caption can arrive one word after another. Hindi is never split by letter. */
export function Words({ v }: { v: Both }) {
  const words = (text: string) =>
    text
      .trim()
      .split(/\s+/)
      .map((w, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className="w" style={{ "--i": i } as CSSProperties}>
            {w}
          </span>
        </Fragment>
      ));
  return (
    <>
      <span className="t-hi" lang="hi">
        {words(v.hi)}
      </span>
      <span className="t-en" lang="en">
        {words(v.en)}
      </span>
    </>
  );
}

/** Attributes for a label that must follow the language: the client swaps aria-label on a switch. */
export function ariaBoth(v: Both, lang: "hi" | "en") {
  return { "aria-label": v[lang], "data-aria-hi": v.hi, "data-aria-en": v.en };
}
