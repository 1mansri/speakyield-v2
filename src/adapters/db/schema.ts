import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { TraceStep, TurnResponse } from "@/core/replies/turnResponse";

/**
 * Database schema (docs/04). Money is integer paise, weight integer kg, times UTC.
 * Column names are snake_case in Postgres (Drizzle `casing: "snake_case"`).
 */

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const unitDisplay = pgEnum("unit_display", ["kg", "quintal"]);
export const scriptKind = pgEnum("script_kind", ["devanagari", "latin"]);
export const marketKind = pgEnum("market_kind", ["mandi", "haat", "fpo", "village_trader"]);
export const priceSource = pgEnum("price_source", ["agmarknet", "field_report"]);
export const buyerStatus = pgEnum("buyer_status", ["pending", "approved", "blocked"]);
export const channel = pgEnum("channel", ["web", "whatsapp", "call"]);
export const listingStatus = pgEnum("listing_status", ["open", "interest", "closed"]);
export const turnInput = pgEnum("turn_input", ["voice", "tap", "keypad"]);
export const understoodBy = pgEnum("understood_by", ["rule", "llm", "none"]);

// --- Reference data (loaded once by drizzle/seed.ts) -------------------------------------

export const crops = pgTable("crops", {
  id: smallint().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  nameHi: text().notNull(),
  nameEn: text().notNull(),
  agmarknetName: text().notNull(),
  unitDisplay: unitDisplay().notNull(),
  photo: text(),
});

export const cropAliases = pgTable(
  "crop_aliases",
  {
    cropId: smallint()
      .notNull()
      .references(() => crops.id, { onDelete: "cascade" }),
    alias: text().notNull(),
    script: scriptKind().notNull(),
  },
  (t) => [primaryKey({ columns: [t.cropId, t.alias] })],
);

export const villages = pgTable("villages", {
  id: smallint().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  nameHi: text().notNull(),
  block: text().notNull(),
  district: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
});

export const markets = pgTable(
  "markets",
  {
    id: smallint().primaryKey().generatedAlwaysAsIdentity(),
    slug: text().notNull().unique(),
    nameHi: text().notNull(),
    /**
     * The name as spoken: no brackets or other marks a voice would read out or stumble on
     * ("मुज़फ़्फ़रपुर भगवानपुर", not "भगवानपुर (मुज़फ़्फ़रपुर)"). Reply templates add "मंडी" after it.
     */
    spokenNameHi: text().notNull(),
    nameEn: text().notNull(),
    /** Market name exactly as the data.gov.in feed spells it; null for markets not in the feed. */
    agmarknetMarket: text(),
    district: text().notNull(),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
    kind: marketKind().notNull(),
    feeBps: integer().notNull().default(0),
  },
  (t) => [
    unique("markets_agmarknet_unique").on(t.district, t.agmarknetMarket),
    check("markets_fee_bps_range", sql`${t.feeBps} between 0 and 10000`),
  ],
);

export const marketDistances = pgTable(
  "market_distances",
  {
    villageId: smallint()
      .notNull()
      .references(() => villages.id, { onDelete: "cascade" }),
    marketId: smallint()
      .notNull()
      .references(() => markets.id, { onDelete: "cascade" }),
    roadKm: doublePrecision().notNull(),
    computedWith: text().notNull(),
    computedAt: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.villageId, t.marketId] }),
    index("market_distances_village_idx").on(t.villageId),
    check("market_distances_positive", sql`${t.roadKm} >= 0`),
  ],
);

export const transportRates = pgTable(
  "transport_rates",
  {
    id: smallint().primaryKey().generatedAlwaysAsIdentity(),
    label: text().notNull(),
    basePaise: integer().notNull(),
    paisePerQtlKm: integer().notNull(),
    freeKm: integer().notNull(),
    /** Where the numbers came from (docs/04: one interview data point, stated openly). */
    basis: text().notNull(),
    active: boolean().notNull().default(true),
  },
  (t) => [
    uniqueIndex("transport_rates_one_active").on(t.active).where(sql`${t.active}`),
    check("transport_rates_non_negative", sql`${t.basePaise} >= 0 and ${t.paisePerQtlKm} >= 0 and ${t.freeKm} >= 0`),
  ],
);

// --- Prices ---------------------------------------------------------------------------------

export const prices = pgTable(
  "prices",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    cropId: smallint()
      .notNull()
      .references(() => crops.id),
    marketId: smallint()
      .notNull()
      .references(() => markets.id),
    priceDate: date({ mode: "string" }).notNull(),
    minPaisePerQtl: integer().notNull(),
    maxPaisePerQtl: integer().notNull(),
    modalPaisePerQtl: integer().notNull(),
    source: priceSource().notNull(),
    /** Feed variety/grade, or who recorded a field report and where. */
    sourceRef: text().notNull(),
    fetchedAt: timestamp({ withTimezone: true }).notNull(),
    /**
     * When our feed reader first saw this price; never changed by a later read (D45). Rows written
     * before the hourly read started carry their fetch time, so freshness is measured only from then.
     */
    firstSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("prices_crop_market_date_source").on(t.cropId, t.marketId, t.priceDate, t.source),
    index("prices_crop_market_date_idx").on(t.cropId, t.marketId, t.priceDate.desc()),
    check(
      "prices_positive",
      sql`${t.minPaisePerQtl} > 0 and ${t.maxPaisePerQtl} > 0 and ${t.modalPaisePerQtl} > 0`,
    ),
  ],
);

// --- People --------------------------------------------------------------------------------

export const buyers = pgTable(
  "buyers",
  {
    id: uuid().primaryKey(),
    clerkUserId: text().notNull().unique(),
    /** The business name (D48 d). */
    name: text().notNull(),
    town: text().notNull(),
    /** AES-GCM ciphertext (docs/06); the agent calls this number (D49 e). */
    phone: text().notNull(),
    /** Keyed hash of the number, so a caller's number finds the buyer (D49 d). */
    phoneHash: text().notNull().unique(),
    crops: smallint().array().notNull().default(sql`'{}'::smallint[]`),
    gstin: text(),
    /** Where the crop goes; `market_distances` gives the road distance from each village (docs/04 Part B). */
    receivingMarketId: smallint()
      .notNull()
      .references(() => markets.id),
    /** Available buyers are called by the agent about a sale; unavailable ones only notified (D48 f). */
    available: boolean().notNull().default(false),
    availableChangedAt: timestamp({ withTimezone: true }),
    status: buyerStatus().notNull().default("pending"),
    approvedBy: text(),
    approvedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("buyers_status_created_idx").on(t.status, t.createdAt)],
);

export const offerStatus = pgEnum("offer_status", ["live", "replaced", "withdrawn", "expired"]);

export type DeductionRow = { labelHi: string; kind: "paise_per_qtl" | "bps"; amount: number };

/**
 * Buyers' offers (D48 e, docs/04 Part B). A change is a new row and the old one is marked replaced,
 * so history is complete and a deal points to the exact terms; one live row per buyer and crop.
 */
export const offers = pgTable(
  "offers",
  {
    id: uuid().primaryKey(),
    buyerId: uuid()
      .notNull()
      .references(() => buyers.id),
    cropId: smallint()
      .notNull()
      .references(() => crops.id),
    pricePaisePerQtl: integer().notNull(),
    deductions: jsonb().$type<DeductionRow[]>().notNull().default([]),
    minKg: integer().notNull(),
    maxKg: integer().notNull(),
    pickupVillageIds: smallint().array().notNull(),
    buyerCollects: boolean().notNull(),
    validUntil: timestamp({ withTimezone: true }).notNull(),
    status: offerStatus().notNull().default("live"),
    setVia: text().notNull(),
    setCallInteractionId: text(),
    /** Set when the buyer said a change by call was not them ("not me", docs/06 Part B): withdrawn and shown to an admin. */
    disownedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("offers_one_live_per_buyer_crop").on(t.buyerId, t.cropId).where(sql`${t.status} = 'live'`),
    index("offers_crop_status_valid_idx").on(t.cropId, t.status, t.validUntil),
    check("offers_price_positive", sql`${t.pricePaisePerQtl} > 0`),
    check("offers_quantity_range", sql`${t.minKg} > 0 and ${t.minKg} <= ${t.maxKg}`),
    check("offers_set_via", sql`${t.setVia} in ('web', 'call')`),
  ],
);

export const vehicle = pgEnum("vehicle", ["motorcycle", "e_rickshaw", "auto", "pickup", "tractor", "truck"]);

/** Delivery partners (D48 h): sign up on the website, approved by an admin; none are seeded. */
export const deliveryPartners = pgTable(
  "delivery_partners",
  {
    id: uuid().primaryKey(),
    clerkUserId: text().notNull().unique(),
    name: text().notNull(),
    /** AES-GCM ciphertext (docs/06). */
    phone: text().notNull(),
    phoneHash: text().notNull().unique(),
    vehicle: vehicle().notNull(),
    capacityKg: integer().notNull(),
    serviceVillageIds: smallint().array().notNull(),
    status: buyerStatus().notNull().default("pending"),
    approvedBy: text(),
    approvedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("delivery_partners_status_created_idx").on(t.status, t.createdAt),
    check("delivery_partners_capacity_range", sql`${t.capacityKg} between 50 and 20000`),
  ],
);

export const consentSubject = pgEnum("consent_subject", ["farmer", "buyer", "partner"]);

/**
 * Agreements to a notice (D48 c), kept apart from transcripts (purged after 30 days) so the proof
 * of consent outlives them. One row per subject and notice version.
 */
export const consents = pgTable(
  "consents",
  {
    id: uuid().primaryKey().defaultRandom(),
    subjectKind: consentSubject().notNull(),
    subjectId: uuid().notNull(),
    noticeVersion: text().notNull(),
    channel: channel().notNull(),
    callInteractionId: text(),
    givenAt: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [unique("consents_subject_notice").on(t.subjectKind, t.subjectId, t.noticeVersion)],
);

export const farmers = pgTable(
  "farmers",
  {
    id: uuid().primaryKey(),
    /** AES-GCM ciphertext (docs/06); never logged, never sent to a model. */
    phone: text().notNull(),
    /** Keyed hash of the number, for lookup without decrypting. */
    phoneHash: text().notNull().unique(),
    villageId: smallint()
      .notNull()
      .references(() => villages.id),
    cropIds: smallint().array().notNull().default(sql`'{}'::smallint[]`),
    /** The name as the farmer said it, for a buyer to greet them by (D48 c); optional. */
    nameSpoken: text(),
    /** True once the number is known to be theirs: the network's caller id, or the agent's confirmation call. */
    phoneVerified: boolean().notNull().default(false),
    createdVia: text().notNull(),
    verifiedVia: text(),
    createdAt: createdAt(),
  },
  (t) => [
    check("farmers_created_via", sql`${t.createdVia} in ('call', 'web')`),
    check("farmers_verified_via", sql`${t.verifiedVia} is null or ${t.verifiedVia} in ('caller_id', 'agent_call')`),
  ],
);

/** A website farmer's number, confirmed by the agent calling it (D48 c, B3). */
export const phoneConfirmations = pgTable(
  "phone_confirmations",
  {
    /** Random UUID: the browser polls with it, and only that browser holds it (with its cookie). */
    id: uuid().primaryKey(),
    phone: text().notNull(),
    phoneHash: text().notNull(),
    /** What the farmer filled in, saved as their record once the number is confirmed. */
    registration: jsonb().$type<{ villageId: number; cropIds: number[]; noticeVersion: string }>().notNull(),
    /** Sarvam's outbound attempt id. */
    attemptId: text().unique(),
    status: text().notNull().default("calling"),
    farmerId: uuid().references(() => farmers.id),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    confirmedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("phone_confirmations_hash_created_idx").on(t.phoneHash, t.createdAt.desc()),
    check("phone_confirmations_status", sql`${t.status} in ('calling', 'confirmed', 'failed', 'expired')`),
  ],
);

/** The read-back token of D49 b: a computed change, saved only when the token comes back after a yes. */
export const pendingConfirmations = pgTable(
  "pending_confirmations",
  {
    token: text().primaryKey(),
    kind: text().notNull(),
    actorKind: text().notNull(),
    actorId: uuid().notNull(),
    payload: jsonb().$type<Record<string, unknown>>().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    usedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [check("pending_confirmations_kind", sql`${t.kind} in ('offer_change')`)],
);

/** One phone-agent call, from Sarvam's signed post-call webhook (D49 c). Transcripts purged after 30 days. */
export const agentCalls = pgTable(
  "agent_calls",
  {
    id: uuid().primaryKey(),
    interactionId: text().notNull().unique(),
    direction: text().notNull(),
    role: text().notNull(),
    actorId: uuid(),
    startedAt: timestamp({ withTimezone: true }).notNull(),
    durationS: integer().notNull(),
    transcript: jsonb().$type<{ role: "agent" | "user"; text: string }[]>(),
    numberCheck: text().notNull().default("not_checked"),
    mismatches: jsonb().$type<{ value: number; line: string }[]>().notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [
    index("agent_calls_started_idx").on(t.startedAt.desc()),
    check("agent_calls_direction", sql`${t.direction} in ('inbound', 'outbound')`),
    check("agent_calls_role", sql`${t.role} in ('farmer', 'buyer', 'partner', 'unknown')`),
    check("agent_calls_number_check", sql`${t.numberCheck} in ('ok', 'mismatch', 'not_checked')`),
  ],
);

/** Every tool call the agent made, with the exact reply (its `say`): what the number check compares against. */
export const agentToolCalls = pgTable(
  "agent_tool_calls",
  {
    id: uuid().primaryKey(),
    interactionId: text().notNull(),
    tool: text().notNull(),
    /** The request without the caller's number. */
    request: jsonb().$type<Record<string, unknown>>().notNull(),
    reply: jsonb().$type<{ ok: boolean; say: string; data: Record<string, unknown> }>().notNull(),
    ms: integer().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("agent_tool_calls_interaction_idx").on(t.interactionId, t.createdAt)],
);

// --- Sessions, listings, turns ---------------------------------------------------------------

export const sessions = pgTable("sessions", {
  /** Random 128-bit id (base64url); no personal data. */
  id: text().primaryKey(),
  channel: channel().notNull().default("web"),
  isFirstVisit: boolean().notNull(),
  villageId: smallint().references(() => villages.id),
  state: jsonb().$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
  lastSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const listings = pgTable(
  "listings",
  {
    id: uuid().primaryKey(),
    farmerId: uuid()
      .notNull()
      .references(() => farmers.id),
    sessionId: text().references(() => sessions.id, { onDelete: "set null" }),
    cropId: smallint()
      .notNull()
      .references(() => crops.id),
    quantityKg: integer().notNull(),
    villageId: smallint()
      .notNull()
      .references(() => villages.id),
    askingPaisePerQtl: integer(),
    status: listingStatus().notNull().default("open"),
    createdAt: createdAt(),
  },
  (t) => [
    index("listings_status_created_idx").on(t.status, t.createdAt.desc()),
    check("listings_quantity_positive", sql`${t.quantityKg} > 0`),
    check("listings_asking_positive", sql`${t.askingPaisePerQtl} is null or ${t.askingPaisePerQtl} > 0`),
  ],
);

export const listingInterests = pgTable(
  "listing_interests",
  {
    listingId: uuid()
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    buyerId: uuid()
      .notNull()
      .references(() => buyers.id),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.listingId, t.buyerId] })],
);

export type TurnTimings = Partial<Record<"stt" | "parse" | "llm" | "db" | "tts" | "total", number>>;

export const turns = pgTable(
  "turns",
  {
    id: uuid().primaryKey(),
    sessionId: text()
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    /** Made on the phone; a repeat returns the stored response (docs/12 §4.3). */
    clientTurnId: text().notNull(),
    input: turnInput().notNull(),
    transcript: text(),
    intent: jsonb().$type<Record<string, unknown>>(),
    understoodBy: understoodBy().notNull(),
    timings: jsonb().$type<TurnTimings>().notNull(),
    sttVendor: text(),
    outcome: text().notNull(),
    /** The exact response sent, so a retried clientTurnId gets the same answer. */
    response: jsonb().$type<TurnResponse>().notNull(),
    /** Step-by-step timings for the /admin trace. Kept here only, never sent to the farmer. */
    trace: jsonb().$type<TraceStep[]>().notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [
    unique("turns_session_client_turn").on(t.sessionId, t.clientTurnId),
    index("turns_session_created_idx").on(t.sessionId, t.createdAt),
  ],
);

// --- Caches and counters ---------------------------------------------------------------------

export const ttsCache = pgTable("tts_cache", {
  hash: text().primaryKey(),
  mime: text().notNull(),
  blobUrl: text().notNull(),
  text: text().notNull(),
  voice: text().notNull(),
  createdAt: createdAt(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text().notNull(),
    windowStart: timestamp({ withTimezone: true }).notNull(),
    count: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);

// --- Early access (landing page form, D44) ---------------------------------------------------

/**
 * The outbox for the landing page's early-access form: saved first, emailed to the team by a job.
 * `contact` is the phone number or email the visitor typed, for the team to reply; it is never
 * logged. Where a request came from is not kept; the hourly limits live in `rate_limits`.
 */
export const earlyAccessRequests = pgTable(
  "early_access_requests",
  {
    requestId: text().primaryKey(),
    name: text().notNull(),
    contactKind: text().notNull(),
    contact: text().notNull(),
    role: text().notNull(),
    interests: text().array().notNull().default(sql`'{}'::text[]`),
    message: text(),
    language: text().notNull(),
    attempts: smallint().notNull().default(0),
    deliveredAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("early_access_pending_idx").on(t.createdAt).where(sql`${t.deliveredAt} is null`),
    check("early_access_contact_kind", sql`${t.contactKind} in ('phone', 'email')`),
    check("early_access_language", sql`${t.language} in ('hi', 'en')`),
  ],
);
