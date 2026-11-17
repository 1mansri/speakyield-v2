/**
 * Dates as people say them (shared by the landing page and the app; the app must not import landing
 * code). ISO dates in, Latin digits out (CLAUDE.md rule 7), months in words.
 */
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

function parts(iso: string) {
  const [y, m, d] = iso.split("-");
  return { y, m: Number(m) - 1, d: Number(d) };
}

/** "15 Nov 2026". */
export function dateEn(iso: string): string {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS_EN[m]} ${y}`;
}

/** "15 नवंबर 2026". */
export function dateHi(iso: string): string {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS_HI[m]} ${y}`;
}

/** "15 नवंबर": the app's price card, where the year is always this one or last week's. */
export function dayMonthHi(iso: string): string {
  const { m, d } = parts(iso);
  return `${d} ${MONTHS_HI[m]}`;
}
