/**
 * In-app browsers (WhatsApp, Facebook, Instagram and other Android WebViews) often cannot give the
 * microphone (docs/05 §1, RESEARCH.md §8.5). On Android the welcome screen then offers one button
 * that reopens the same address in Chrome through an intent:// link. Whether the microphone works
 * inside WhatsApp's browser, and whether this link escapes it, must be checked on a real phone.
 */
const IN_APP = /\bFBA[NV]\/|\bFB_IAB\b|Instagram|WhatsApp|Line\/|; wv\)|\bwv\b.*Chrome|GSA\//i;

export function isAndroid(ua: string): boolean {
  return /Android/i.test(ua);
}

export function isInAppBrowser(ua: string): boolean {
  return IN_APP.test(ua);
}

/** intent://host/path?query#Intent;scheme=https;package=com.android.chrome;end */
export function chromeIntentUrl(location: Location): string {
  const target = `${location.host}${location.pathname}${location.search}`;
  return `intent://${target}#Intent;scheme=${location.protocol.replace(":", "")};package=com.android.chrome;end`;
}
