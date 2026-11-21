import { describe, expect, it } from "vitest";
import { formatIndianMobile, parseIndianMobile, type IndianMobile } from "./phone";
import { checkBuyerProfile, checkPartnerProfile, type BuyerProfileInput, type PartnerProfileInput, type ProfileChoices } from "./staff";

const choices: ProfileChoices = { cropIds: new Set([1, 2, 3]), marketIds: new Set([10, 11]), villageIds: new Set([20, 21]) };

describe("parseIndianMobile", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["+91 98765-43210", "+919876543210"],
    ["919876543210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["(98765) 43210", "+919876543210"],
    ["5876543210", null],
    ["98765", null],
    ["98765432101", null],
    ["+1 9876543210", null],
    ["", null],
  ])("reads %j as %j", (raw, expected) => {
    expect(parseIndianMobile(raw)).toBe(expected);
  });

  it("reads a number back to its owner in two groups", () => {
    expect(formatIndianMobile("+919876543210" as IndianMobile)).toBe("98765 43210");
  });
});

const buyer: BuyerProfileInput = {
  businessName: "  Ram   Traders ",
  town: "Samastipur",
  phone: "98765 43210",
  cropIds: [2, 1, 2],
  gstin: " 10aabcu9603r1zx ",
  receivingMarketId: 10,
  agreed: true,
};

describe("checkBuyerProfile", () => {
  it("cleans a valid profile: one line per field, crops distinct and sorted, GSTIN upper case", () => {
    expect(checkBuyerProfile(buyer, choices)).toEqual({
      ok: true,
      value: { businessName: "Ram Traders", town: "Samastipur", phone: "+919876543210", cropIds: [1, 2], gstin: "10AABCU9603R1ZX", receivingMarketId: 10 },
    });
  });

  it("takes an empty GSTIN as none", () => {
    expect(checkBuyerProfile({ ...buyer, gstin: "  " }, choices)).toMatchObject({ ok: true, value: { gstin: null } });
    expect(checkBuyerProfile({ ...buyer, gstin: null }, choices)).toMatchObject({ ok: true, value: { gstin: null } });
  });

  it.each<[string, Partial<BuyerProfileInput>, string[]]>([
    ["a one-letter business name", { businessName: " R " }, ["businessName"]],
    ["no town", { town: "" }, ["town"]],
    ["a local landline number", { phone: "2234567" }, ["phone"]],
    ["no crops", { cropIds: [] }, ["cropIds"]],
    ["an unknown crop", { cropIds: [1, 99] }, ["cropIds"]],
    ["a malformed GSTIN", { gstin: "10AABCU9603R1Z" }, ["gstin"]],
    ["an unknown market", { receivingMarketId: 99 }, ["receivingMarketId"]],
    ["no agreement", { agreed: false }, ["agreed"]],
    ["several problems at once", { town: "", phone: "1", agreed: false }, ["town", "phone", "agreed"]],
  ])("refuses %s", (_label, change, fields) => {
    expect(checkBuyerProfile({ ...buyer, ...change }, choices)).toEqual({ ok: false, fields });
  });
});

const partner: PartnerProfileInput = {
  name: " Suresh  Paswan ",
  phone: "+91 91234 56789",
  vehicle: "pickup",
  capacityKg: 1500,
  serviceVillageIds: [21, 20],
  agreed: true,
};

describe("checkPartnerProfile", () => {
  it("cleans a valid profile", () => {
    expect(checkPartnerProfile(partner, choices)).toEqual({
      ok: true,
      value: { name: "Suresh Paswan", phone: "+919123456789", vehicle: "pickup", capacityKg: 1500, serviceVillageIds: [20, 21] },
    });
  });

  it.each<[string, Partial<PartnerProfileInput>, string[]]>([
    ["an unknown vehicle", { vehicle: "helicopter" }, ["vehicle"]],
    ["a capacity under 50 kg", { capacityKg: 40 }, ["capacityKg"]],
    ["a capacity over 20,000 kg", { capacityKg: 20_001 }, ["capacityKg"]],
    ["a fractional capacity", { capacityKg: 100.5 }, ["capacityKg"]],
    ["no villages", { serviceVillageIds: [] }, ["serviceVillageIds"]],
    ["an unknown village", { serviceVillageIds: [20, 99] }, ["serviceVillageIds"]],
    ["no agreement", { agreed: false }, ["agreed"]],
  ])("refuses %s", (_label, change, fields) => {
    expect(checkPartnerProfile({ ...partner, ...change }, choices)).toEqual({ ok: false, fields });
  });
});
