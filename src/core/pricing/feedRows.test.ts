import { describe, expect, it } from "vitest";
import type { RawPrice } from "../domain/price";
import type { FeedReference } from "../ports/feedReferenceRepo";
import { feedRowsToPrices } from "./feedRows";

const reference: FeedReference = {
  crops: [
    { id: 1, agmarknetName: "Pointed gourd(Parval)" },
    { id: 2, agmarknetName: "Potato" },
  ],
  markets: [{ id: 10, district: "Samastipur", agmarknetMarket: "Samastipur" }],
};

const raw = (overrides: Partial<RawPrice>): RawPrice => ({
  state: "Bihar",
  district: "Samastipur",
  market: "Samastipur",
  commodity: "Potato",
  variety: "Local",
  grade: "FAQ",
  arrivalDate: "2026-11-14",
  minRsPerQtl: 1200,
  maxRsPerQtl: 1600,
  modalRsPerQtl: 1400,
  resource: "test-resource",
  ...overrides,
});

const at = "2026-11-15T13:30:00.000Z";

describe("feedRowsToPrices", () => {
  it("stores a feed row for our crop and market as paise per quintal with its source", () => {
    const { rows } = feedRowsToPrices([raw({})], reference, at);
    expect(rows).toEqual([
      {
        cropId: 2,
        marketId: 10,
        priceDate: "2026-11-14",
        minPaisePerQtl: 120_000,
        maxPaisePerQtl: 160_000,
        modalPaisePerQtl: 140_000,
        source: "agmarknet",
        sourceRef: "data.gov.in test-resource; variety Local; grade FAQ",
        fetchedAt: at,
      },
    ]);
  });

  it("matches names regardless of case and surrounding spaces", () => {
    const { rows } = feedRowsToPrices([raw({ commodity: " POTATO ", market: "samastipur" })], reference, at);
    expect(rows).toHaveLength(1);
  });

  it("skips crops and markets we do not serve, and counts them", () => {
    const result = feedRowsToPrices(
      [raw({ commodity: "Onion" }), raw({ market: "Patna" }), raw({ district: "Darbhanga" })],
      reference,
      at,
    );
    expect(result.rows).toEqual([]);
    expect(result.unmatched).toBe(3);
  });

  it("drops impossible numbers instead of storing them", () => {
    const result = feedRowsToPrices(
      [
        raw({ modalRsPerQtl: 0 }),
        raw({ minRsPerQtl: 2000, maxRsPerQtl: 1000 }),
        // An extra digit in the modal: min 1200, max 1600, modal 14000.
        raw({ modalRsPerQtl: 14_000 }),
        raw({ modalRsPerQtl: 1_100 }),
      ],
      reference,
      at,
    );
    expect(result.rows).toEqual([]);
    expect(result.invalid).toBe(4);
  });

  it("keeps a modal equal to min or max", () => {
    const result = feedRowsToPrices(
      [raw({ minRsPerQtl: 1400, maxRsPerQtl: 1400, modalRsPerQtl: 1400 }), raw({ arrivalDate: "2026-11-13", modalRsPerQtl: 1600 })],
      reference,
      at,
    );
    expect(result.invalid).toBe(0);
    expect(result.rows).toHaveLength(2);
  });

  it("keeps one real reported row when several varieties report the same day: the lower median", () => {
    const { rows } = feedRowsToPrices(
      [
        raw({ variety: "Jyoti", modalRsPerQtl: 1500, maxRsPerQtl: 1700 }),
        raw({ variety: "Local", modalRsPerQtl: 1300 }),
        raw({ variety: "Other", modalRsPerQtl: 1400 }),
        raw({ variety: "Chipsona", modalRsPerQtl: 1800, maxRsPerQtl: 2000 }),
      ],
      reference,
      at,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.modalPaisePerQtl).toBe(140_000);
    expect(rows[0]!.sourceRef).toContain("variety Other");
  });

  it("keeps separate rows for separate dates and crops", () => {
    const { rows } = feedRowsToPrices(
      [raw({}), raw({ arrivalDate: "2026-11-13" }), raw({ commodity: "Pointed gourd(Parval)" })],
      reference,
      at,
    );
    expect(rows.map((r) => `${r.cropId}@${r.priceDate}`).sort()).toEqual(["1@2026-11-14", "2@2026-11-13", "2@2026-11-14"]);
  });
});
