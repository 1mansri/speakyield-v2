/**
 * The app's drawn icons (D47): one 24-unit grid, round caps, in `currentColor`, so they look the same
 * on every phone (no emoji). Every one is decorative: the word beside it carries the meaning.
 */
const STROKE = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function MicGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <rect x="8.5" y="2.5" width="7" height="12.5" rx="3.5" fill="currentColor" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21.5h7" {...STROKE} strokeWidth={2} />
    </svg>
  );
}

/** "फिर सुनें": a circular arrow with a solid head, readable as an arrow at button size. */
export function ReplayGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M12 6.5a7.25 7.25 0 1 1-7.25 7.25" {...STROKE} strokeWidth={2.5} />
      <path d="M12.75 2.25v8.5L7 6.5z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

/** "कैसे?": play the story. */
export function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** "फ़सलें": two leaves on a stem. */
export function CropsGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M12 21V9M12 13C8 13 5 10 5 6c4 0 7 3 7 7zM12 11c4 0 7-3 7-7-4 0-7 3-7 7z" {...STROKE} strokeWidth={2.2} />
    </svg>
  );
}

export function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" {...STROKE} strokeWidth={3} />
    </svg>
  );
}

export function BackGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" {...STROKE} strokeWidth={2.8} />
    </svg>
  );
}

/** The agent's mark: a voice wave, drawn on the avatar. */
export function WaveGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" {...STROKE} strokeWidth={2.6} />
    </svg>
  );
}

export function PinGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" {...STROKE} strokeWidth={2.2} />
      <circle cx="12" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function CalendarGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" {...STROKE} strokeWidth={2.2} />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...STROKE} strokeWidth={2.2} />
    </svg>
  );
}

/** Where the price comes from: a report sheet. */
export function SourceGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M6.5 3.5h8l3.5 3.5v13.5h-11.5z" {...STROKE} strokeWidth={2.2} />
      <path d="M9.5 11.5h5M9.5 15.5h5" {...STROKE} strokeWidth={2.2} />
    </svg>
  );
}

export function TickGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" {...STROKE} strokeWidth={3.2} />
    </svg>
  );
}

/** The microphone is off or refused. */
export function NoMicGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" {...STROKE} strokeWidth={2} />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v4M4 4l16 16" {...STROKE} strokeWidth={2.2} />
    </svg>
  );
}

/** No network, or the server did not answer. */
export function NoSignalGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M5 19v-3M10 19v-6M15 19v-9M20 19V7M4 4l16 16" {...STROKE} strokeWidth={2.4} />
    </svg>
  );
}

/** The app did not catch the words: a question mark. */
export function AskAgainGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3v.5" {...STROKE} strokeWidth={2.6} />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" />
    </svg>
  );
}
