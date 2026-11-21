import { cleanLine } from "./earlyAccess";
import { parseIndianMobile, type IndianMobile } from "./phone";

/**
 * Buyers and delivery partners (D48 d, h): what a valid profile is. Both sign in through the staff
 * side, give a short profile with a phone number the agent will call, agree to the notice, and wait
 * for an admin's approval before anything they do reaches a farmer.
 */

export type StaffStatus = "pending" | "approved" | "blocked";
export type StaffKind = "buyer" | "partner";

export const VEHICLES = ["motorcycle", "e_rickshaw", "auto", "pickup", "tractor", "truck"] as const;
export type Vehicle = (typeof VEHICLES)[number];

/**
 * The notice a buyer or partner agrees to at sign-up; stored with each consent (`consents`).
 * Change the version whenever the notice's words change.
 */
export const STAFF_NOTICE_VERSION = "staff-2026-11-21";

export const BUSINESS_NAME_MAX = 80;
export const TOWN_MAX = 60;
export const PERSON_NAME_MAX = 80;
export const MAX_CROPS = 20;
export const MAX_SERVICE_VILLAGES = 20;
export const CAPACITY_KG_MIN = 50;
export const CAPACITY_KG_MAX = 20_000;

/** GSTIN: 2-digit state code, PAN (5 letters, 4 digits, 1 letter), entity number, "Z", check character. */
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export interface BuyerProfile {
  id: string;
  userId: string;
  businessName: string;
  town: string;
  phone: IndianMobile;
  cropIds: number[];
  gstin: string | null;
  receivingMarketId: number;
  /** Available buyers are called by the agent about a sale; unavailable ones only notified (D48 f). */
  available: boolean;
  status: StaffStatus;
  createdAt: string;
}

export interface PartnerProfile {
  id: string;
  userId: string;
  name: string;
  phone: IndianMobile;
  vehicle: Vehicle;
  capacityKg: number;
  serviceVillageIds: number[];
  status: StaffStatus;
  createdAt: string;
}

/** The ids a profile may refer to, from the reference data. */
export interface ProfileChoices {
  cropIds: ReadonlySet<number>;
  marketIds: ReadonlySet<number>;
  villageIds: ReadonlySet<number>;
}

export interface BuyerProfileInput {
  businessName: string;
  town: string;
  phone: string;
  cropIds: number[];
  gstin?: string | null;
  receivingMarketId: number;
  agreed: boolean;
}

export interface PartnerProfileInput {
  name: string;
  phone: string;
  vehicle: string;
  capacityKg: number;
  serviceVillageIds: number[];
  agreed: boolean;
}

export type BuyerField = "businessName" | "town" | "phone" | "cropIds" | "gstin" | "receivingMarketId" | "agreed";
export type PartnerField = "name" | "phone" | "vehicle" | "capacityKg" | "serviceVillageIds" | "agreed";

export type Checked<T, F> = { ok: true; value: T } | { ok: false; fields: F[] };

export type CheckedBuyer = Omit<BuyerProfile, "id" | "userId" | "status" | "createdAt" | "available">;
export type CheckedPartner = Omit<PartnerProfile, "id" | "userId" | "status" | "createdAt">;

const isVehicle = (v: string): v is Vehicle => (VEHICLES as readonly string[]).includes(v);

/** Distinct ids, every one known, between 1 and `max` of them; null otherwise. */
function pickIds(ids: number[], known: ReadonlySet<number>, max: number): number[] | null {
  const unique = [...new Set(ids)];
  if (unique.length === 0 || unique.length > max) return null;
  return unique.every((id) => known.has(id)) ? unique.sort((a, b) => a - b) : null;
}

export function checkBuyerProfile(input: BuyerProfileInput, choices: ProfileChoices): Checked<CheckedBuyer, BuyerField> {
  const fields: BuyerField[] = [];
  const businessName = cleanLine(input.businessName, BUSINESS_NAME_MAX);
  if (businessName.length < 2) fields.push("businessName");
  const town = cleanLine(input.town, TOWN_MAX);
  if (town.length < 2) fields.push("town");
  const phone = parseIndianMobile(input.phone);
  if (!phone) fields.push("phone");
  const cropIds = pickIds(input.cropIds, choices.cropIds, MAX_CROPS);
  if (!cropIds) fields.push("cropIds");
  const gstinText = (input.gstin ?? "").trim().toUpperCase();
  const gstin = gstinText === "" ? null : gstinText;
  if (gstin !== null && !GSTIN.test(gstin)) fields.push("gstin");
  if (!choices.marketIds.has(input.receivingMarketId)) fields.push("receivingMarketId");
  if (!input.agreed) fields.push("agreed");
  if (fields.length || !phone || !cropIds) return { ok: false, fields };
  return { ok: true, value: { businessName, town, phone, cropIds, gstin, receivingMarketId: input.receivingMarketId } };
}

export function checkPartnerProfile(input: PartnerProfileInput, choices: ProfileChoices): Checked<CheckedPartner, PartnerField> {
  const fields: PartnerField[] = [];
  const name = cleanLine(input.name, PERSON_NAME_MAX);
  if (name.length < 2) fields.push("name");
  const phone = parseIndianMobile(input.phone);
  if (!phone) fields.push("phone");
  const vehicle = isVehicle(input.vehicle) ? input.vehicle : null;
  if (!vehicle) fields.push("vehicle");
  const capacityOk = Number.isInteger(input.capacityKg) && input.capacityKg >= CAPACITY_KG_MIN && input.capacityKg <= CAPACITY_KG_MAX;
  if (!capacityOk) fields.push("capacityKg");
  const serviceVillageIds = pickIds(input.serviceVillageIds, choices.villageIds, MAX_SERVICE_VILLAGES);
  if (!serviceVillageIds) fields.push("serviceVillageIds");
  if (!input.agreed) fields.push("agreed");
  if (fields.length || !phone || !vehicle || !serviceVillageIds) return { ok: false, fields };
  return { ok: true, value: { name, phone, vehicle, capacityKg: input.capacityKg, serviceVillageIds } };
}
