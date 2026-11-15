import { describe, expect, it } from "vitest";
import { chromeIntentUrl, isAndroid, isInAppBrowser } from "./inAppBrowser";

const UA = {
  whatsapp: "Mozilla/5.0 (Linux; Android 13; SM-A145F Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0.0.0 Mobile Safari/537.36 WhatsApp/2.23.20",
  facebook: "Mozilla/5.0 (Linux; Android 12; RMX3263) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/118.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/439.0.0.32.110;]",
  webview: "Mozilla/5.0 (Linux; Android 11; Redmi 9A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/117.0 Mobile Safari/537.36",
  chromeAndroid: "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
};

describe("in-app browser detection", () => {
  it.each([
    ["whatsapp", true],
    ["facebook", true],
    ["webview", true],
    ["chromeAndroid", false],
    ["samsung", false],
    ["desktop", false],
  ] as const)("%s → in-app %s", (name, expected) => {
    expect(isInAppBrowser(UA[name])).toBe(expected);
  });

  it("knows Android", () => {
    expect(isAndroid(UA.whatsapp)).toBe(true);
    expect(isAndroid(UA.desktop)).toBe(false);
  });

  it("builds an intent:// link that reopens the same address, village included, in Chrome", () => {
    const loc = { host: "speakyield-v2.vercel.app", pathname: "/app", search: "?v=malti", protocol: "https:" } as Location;
    expect(chromeIntentUrl(loc)).toBe("intent://speakyield-v2.vercel.app/app?v=malti#Intent;scheme=https;package=com.android.chrome;end");
  });
});
