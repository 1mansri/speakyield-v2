import { describe, expect, it } from "vitest";
import type { CropInfo, PriceQuote } from "../ports/priceQuoteRepo";
import { dateLabelHi, renderPrice, rupeesText } from "./priceReply";

const parwal: CropInfo = { id: 1, slug: "parwal", nameHi: "परवल", unitDisplay: "kg" };
const makka: CropInfo = { id: 7, slug: "makka", nameHi: "मक्का", unitDisplay: "quintal" };
const quote = (overrides: Partial<PriceQuote> = {}): PriceQuote => ({
  market: { slug: "samastipur", nameHi: "समस्तीपुर", spokenNameHi: "समस्तीपुर" },
  roadKm: 12,
  priceDate: "2026-11-15",
  minPaisePerQtl: 180_000,
  maxPaisePerQtl: 220_000,
  modalPaisePerQtl: 200_000,
  source: "agmarknet",
  ...overrides,
});
const render = (crop: CropInfo, q: PriceQuote | null, today = "2026-11-15") => renderPrice({ crop, quote: q, today, staleAfterDays: 3 });

describe("renderPrice", () => {
  it("speaks market, day, crop, price per kg and source in one standalone sentence pair", () => {
    const { speech, card } = render(parwal, quote());
    expect(speech).toBe("समस्तीपुर मंडी में आज परवल का भाव 20 रुपये किलो रहा. यह भाव सरकारी एगमार्कनेट रिपोर्ट का है.");
    expect(card).toMatchObject({ kind: "price", unit: "kg", unitHi: "किलो", pricePaise: 2_000, priceText: "20", dateLabelHi: "आज", stale: false, staleLabelHi: null, source: "agmarknet" });
  });

  it("gives grain prices per quintal", () => {
    const { speech, card } = render(makka, quote({ modalPaisePerQtl: 215_000 }));
    expect(speech).toContain("2150 रुपये क्विंटल");
    expect(card).toMatchObject({ unit: "quintal", unitHi: "क्विंटल", pricePaise: 215_000, priceText: "2150" });
  });

  it("names a field-reported price as the team's", () => {
    const { speech, card } = render(parwal, quote({ source: "field_report" }));
    expect(speech).toContain("हमारी टीम द्वारा मंडी में दर्ज किए गए भाव");
    expect(card).toMatchObject({ sourceLabelHi: "टीम द्वारा दर्ज भाव" });
  });

  it.each([
    ["2026-11-14", "कल", false, false],
    ["2026-11-12", "3 दिन पहले", false, false],
    ["2026-11-11", "4 दिन पहले", true, true],
  ])("a price from %s says %s; stale=%s", (priceDate, label, stale, speaksAge) => {
    const { speech, card } = render(parwal, quote({ priceDate }));
    expect(card).toMatchObject({ dateLabelHi: label, stale, staleLabelHi: stale ? "पुराना भाव: 4 दिन पहले का" : null });
    expect(speech.includes("दिन पुराना है")).toBe(speaksAge);
  });

  it("says plainly when there is no real price, and shows no number", () => {
    const { speech, card } = render(parwal, null);
    expect(card).toEqual({ kind: "no_price", crop: { slug: "parwal", nameHi: "परवल" } });
    expect(speech).toContain("भाव अभी उपलब्ध नहीं");
    expect(speech).not.toMatch(/\d/);
  });

  it("rounds a per-kg price to whole rupees in speech and on the card, and keeps the exact paise in data", () => {
    const { speech, card } = render(parwal, quote({ modalPaisePerQtl: 208_300 }));
    expect(speech).toContain("21 रुपये किलो");
    expect(speech).not.toContain(".83");
    expect(card).toMatchObject({ priceText: "21", pricePaise: 2_083, modalPaisePerQtl: 208_300 });
  });

  it("speaks the market's spoken name, never the bracketed written one", () => {
    const q = quote({ market: { slug: "bhagwanpur", nameHi: "भगवानपुर (मुज़फ़्फ़रपुर)", spokenNameHi: "मुज़फ़्फ़रपुर भगवानपुर" } });
    const { speech, card } = render(parwal, q);
    expect(speech).toContain("मुज़फ़्फ़रपुर भगवानपुर मंडी में");
    expect(speech).not.toMatch(/[()]/);
    expect(card).toMatchObject({ market: { nameHi: "भगवानपुर (मुज़फ़्फ़रपुर)" } });
  });
});

describe("helpers", () => {
  it("labels days", () => {
    expect([0, 1, 2, -1].map(dateLabelHi)).toEqual(["आज", "कल", "2 दिन पहले", "आज"]);
  });
  it("writes whole rupees, keeping paise only below one rupee", () => {
    expect([2_000, 2_250, 2_249, 2_083, 50, 1].map(rupeesText)).toEqual(["20", "23", "22", "21", "0.5", "0.01"]);
  });
});
