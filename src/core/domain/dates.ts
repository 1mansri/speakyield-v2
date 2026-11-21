/** A calendar date, `YYYY-MM-DD`. Mandi prices are dated in India time. */
export type IsoDate = string;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function isIsoDate(value: string): value is IsoDate {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

/** The calendar date in India (UTC+05:30, no daylight saving) at the given instant. */
export function istDate(at: Date): IsoDate {
  return new Date(at.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The next midnight in India after the given instant. */
export function istMidnightAfter(at: Date): Date {
  const local = at.getTime() + IST_OFFSET_MS;
  return new Date(Math.floor(local / 86_400_000) * 86_400_000 + 86_400_000 - IST_OFFSET_MS);
}

/** Hours (0–23) and minutes on the clock in India at the given instant. */
export function istClock(at: Date): { h: number; m: number } {
  const t = new Date(at.getTime() + IST_OFFSET_MS);
  return { h: t.getUTCHours(), m: t.getUTCMinutes() };
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** `DD/MM/YYYY` or `DD-MM-YYYY` (the data.gov.in formats) to ISO; null if not a real date. */
export function fromIndianDate(value: string): IsoDate | null {
  const m = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(value.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return isIsoDate(iso) ? iso : null;
}

/** ISO to `DD-MM-YYYY`, the format data.gov.in date filters take. */
export function toIndianDate(date: IsoDate): string {
  const [y, m, d] = date.split("-");
  return `${d}-${m}-${y}`;
}
