import { describe, expect, it } from "vitest";
import type { VillageOffer } from "../ports/offerRepo";
import type { CropInfo } from "../ports/priceQuoteRepo";
import { clockSpoken, clockText, renderOffer } from "./offerReply";
import { renderPrice } from "./priceReply";

const aloo: CropInfo = { id: 3, slug: "aloo", nameHi: "आलू", unitDisplay: "kg" };

const offer: VillageOffer = {
  id: "o1",
  buyerId: "b1",
  buyerName: "राम ट्रेडर्स",
  cropId: 3,
  pricePaisePerQtl: 240_000,
  deductions: [{ labelHi: "कमीशन", kind: "bps", amount: 200 }],
  minKg: 100,
  maxKg: 5_000,
  pickupVillageIds: [1],
  buyerCollects: true,
  // 10:42 and 18:30 India time.
  createdAt: "2026-11-21T05:12:00.000Z",
  validUntil: "2026-11-21T13:00:00.000Z",
  status: "live",
  setVia: "web",
  setCallInteractionId: null,
};

describe("clock times", () => {
  it.each([
    ["2026-11-21T05:12:00.000Z", "सुबह दस बजकर बयालीस मिनट", "सुबह 10:42"],
    ["2026-11-21T08:30:00.000Z", "दोपहर दो बजे", "दोपहर 2:00"],
    ["2026-11-21T13:00:00.000Z", "शाम छह बजकर तीस मिनट", "शाम 6:30"],
    ["2026-11-21T18:30:00.000Z", "रात बारह बजे", "रात 12:00"],
  ])("%s is spoken %j and shown %j", (iso, spoken, shown) => {
    expect(clockSpoken(iso)).toBe(spoken);
    expect(clockText(iso)).toBe(shown);
  });
});

describe("renderOffer", () => {
  it("keeps the paise of a buyer's price, in digits and in words", () => {
    const { speech, line } = renderOffer(aloo, { ...offer, pricePaisePerQtl: 245_000, deductions: [] });
    expect(line.priceText).toBe("24.5");
    expect(speech).toContain("आलू चौबीस रुपये पचास पैसे किलो पर ख़रीद रहे हैं.");
  });

  it("says the buyer, the time set, what is cut and what is left, and until when", () => {
    const { speech, line } = renderOffer(aloo, offer);
    expect(speech).toBe(
      "राम ट्रेडर्स आज सुबह दस बजकर बयालीस मिनट से आलू चौबीस रुपये किलो पर ख़रीद रहे हैं. कमीशन काटकर आपको तेईस रुपये बावन पैसे किलो मिलेंगे. यह ख़रीदार का भाव है, शाम छह बजकर तीस मिनट तक.",
    );
    expect(line).toMatchObject({
      buyerName: "राम ट्रेडर्स",
      unit: "kg",
      pricePaise: 2_400,
      priceText: "24",
      netPaise: 2_352,
      netText: "23.52",
      deductions: [{ labelHi: "कमीशन", text: "2%" }],
      setAtLabelHi: "आज सुबह 10:42 बजे",
      validUntilLabelHi: "शाम 6:30 बजे तक",
      sourceLabelHi: "ख़रीदार का भाव",
      buyerCollects: true,
    });
  });

  it("says plainly when nothing is deducted, and shows a fixed deduction per the crop's unit", () => {
    expect(renderOffer(aloo, { ...offer, deductions: [] }).speech).toContain("इसमें कोई कटौती नहीं है.");
    expect(renderOffer(aloo, { ...offer, deductions: [{ labelHi: "पल्लेदारी", kind: "paise_per_qtl", amount: 1_000 }] }).line.deductions).toEqual([
      { labelHi: "पल्लेदारी", text: "₹0.1 किलो" },
    ]);
  });
});

describe("renderPrice with an offer", () => {
  const today = "2026-11-21";
  it("says the offer first, then the mandi price, and puts both on the card", () => {
    const quote = {
      market: { slug: "samastipur", nameHi: "समस्तीपुर", spokenNameHi: "समस्तीपुर", nameEn: "Samastipur" },
      roadKm: 12,
      priceDate: today,
      minPaisePerQtl: 180_000,
      maxPaisePerQtl: 220_000,
      modalPaisePerQtl: 200_000,
      source: "agmarknet" as const,
    };
    const { speech, card } = renderPrice({ crop: aloo, quote, today, staleAfterDays: 3, offer });
    expect(speech.startsWith("राम ट्रेडर्स आज")).toBe(true);
    expect(speech).toContain("समस्तीपुर मंडी में आज आलू का भाव बीस रुपये किलो रहा.");
    expect(card).toMatchObject({ kind: "price", offer: { buyerName: "राम ट्रेडर्स" } });
  });

  it("with no mandi price, still gives the offer and says the mandi price is missing", () => {
    const { speech, card } = renderPrice({ crop: aloo, quote: null, today, staleAfterDays: 3, offer });
    expect(speech.endsWith("आलू का मंडी भाव अभी उपलब्ध नहीं है.")).toBe(true);
    expect(card).toMatchObject({ kind: "no_price", offer: { priceText: "24" } });
  });

  it("without an offer, leaves the reply exactly as before (no offer field)", () => {
    const { card } = renderPrice({ crop: aloo, quote: null, today, staleAfterDays: 3 });
    expect(card).toEqual({ kind: "no_price", crop: { slug: "aloo", nameHi: "आलू" } });
  });
});
