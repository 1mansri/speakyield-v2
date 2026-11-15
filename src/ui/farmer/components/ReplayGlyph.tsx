/**
 * "दोबारा सुनिए": a drawn circular arrow with a solid head, in the mic glyph's stroke (24 grid,
 * round caps). Drawn, not an emoji, so it looks the same on every phone; the solid head keeps it
 * readable as an arrow at button size, where a thin hook could be mistaken for a letter.
 */
export function ReplayGlyph() {
  return (
    <svg className="fa-glyph" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 6.5a7.25 7.25 0 1 1-7.25 7.25" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12.75 2.25v8.5L7 6.5z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}
