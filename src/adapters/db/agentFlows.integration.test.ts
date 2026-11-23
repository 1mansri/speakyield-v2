import { describe, expect, it } from "vitest";
import { FakeCallPlacer } from "@/adapters/agent/fakeCallPlacer";
import { FixedStaffIdentity } from "@/adapters/auth/fixedStaffIdentity";
import { FakePhoneVault } from "@/adapters/crypto/fakePhoneVault";
import { HmacFarmerTokens } from "@/adapters/crypto/hmacFarmerTokens";
import { FARMER_NOTICE_HI, FARMER_NOTICE_VERSION } from "@/core/domain/farmer";
import { parseIndianMobile } from "@/core/domain/phone";
import type { AgentCallRepo } from "@/core/ports/agentCallRepo";
import type { CallerDirectory } from "@/core/ports/callerDirectory";
import type { ConfirmationRepo } from "@/core/ports/confirmationRepo";
import type { ConsentRepo } from "@/core/ports/consentRepo";
import type { CropLexicon } from "@/core/ports/cropLexicon";
import type { FarmerRepo } from "@/core/ports/farmerRepo";
import type { OfferRepo, OfferWrite } from "@/core/ports/offerRepo";
import type { PhoneConfirmationRepo } from "@/core/ports/phoneConfirmationRepo";
import type { PriceQuoteRepo } from "@/core/ports/priceQuoteRepo";
import type { ProfileChoicesRepo } from "@/core/ports/profileChoicesRepo";
import type { RateLimiter } from "@/core/ports/rateLimiter";
import type { UnitOfWork } from "@/core/ports/unitOfWork";
import type { BuyerRepo, PartnerRepo } from "@/core/ports/staffRepos";
import { agentPrice, callerContext, type AgentCall, type AgentReadDeps } from "@/core/usecases/agentCaller";
import { disownOffer, logToolCall, recordCallReport } from "@/core/usecases/agentCalls";
import { confirmOfferChange, proposeOfferChange, setAvailabilityByCall, type BuyerByCallDeps, type BuyerCallTx } from "@/core/usecases/buyerByCall";
import { registerFarmerByCall, type FarmerTx } from "@/core/usecases/farmerByCall";
import { confirmPhoneByCall, startWebRegistration, webRegistrationStatus, type FarmerByWebDeps, type WebFarmerTx } from "@/core/usecases/farmerByWeb";
import { DrizzleAgentCallRepo } from "./agentCallRepo";
import { DrizzleCropLexicon } from "./cropLexiconRepo";
import { DrizzleConfirmationRepo, DrizzlePhoneConfirmationRepo } from "./confirmationRepos";
import { DrizzleConsentRepo } from "./consentRepo";
import { DrizzleCallerDirectory, DrizzleFarmerRepo } from "./farmerRepo";
import { InMemoryAgentCallRepo, InMemoryCallerDirectory, InMemoryConfirmationRepo, InMemoryFarmerRepo, InMemoryPhoneConfirmationRepo } from "./inMemoryAgentRepos";
import { InMemoryCropLexicon } from "./inMemoryCropLexicon";
import { InMemoryOfferRepo } from "./inMemoryOfferRepo";
import { InMemoryRateLimiter } from "./inMemoryRateLimiter";
import { InMemoryBuyerRepo, InMemoryConsentRepo, InMemoryPartnerRepo, InMemoryProfileChoicesRepo } from "./inMemoryStaffRepos";
import { InMemoryUnitOfWork } from "./inMemoryUnitOfWork";
import { DrizzleOfferRepo } from "./offerRepo";
import { DrizzlePriceQuoteRepo } from "./priceQuoteRepo";
import { DrizzleProfileChoicesRepo } from "./profileChoicesRepo";
import { DrizzleRateLimiter } from "./rateLimiter";
import { consents } from "./schema";
import { DrizzleBuyerRepo, DrizzlePartnerRepo } from "./staffRepos";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";
import { DrizzleUnitOfWork } from "./unitOfWork";

type Ref = Awaited<ReturnType<typeof insertTestReference>>;

interface World {
  ref: Ref;
  vault: FakePhoneVault;
  callers: CallerDirectory;
  choices: ProfileChoicesRepo;
  lexicon: CropLexicon;
  quotes: PriceQuoteRepo;
  offers: OfferRepo;
  buyers: BuyerRepo;
  partners: PartnerRepo;
  farmers: FarmerRepo;
  confirmations: ConfirmationRepo;
  phones: PhoneConfirmationRepo;
  calls: AgentCallRepo;
  limiter: RateLimiter;
  farmerUow: UnitOfWork<FarmerTx>;
  buyerUow: UnitOfWork<BuyerCallTx>;
  webUow: UnitOfWork<WebFarmerTx>;
  consentsGiven: () => Promise<{ subjectKind: string; noticeVersion: string; channel: string; callInteractionId: string | null; givenAt: string }[]>;
}

let n = 0;
const ids = { uuid: () => `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`, secureId: () => `token-${++n}` };
// 11:30 India time.
let nowIso = "2026-11-21T06:00:00.000Z";
const clock = { now: () => new Date(nowIso) };
const logger = { info: () => undefined, warn: () => undefined, error: () => undefined };

const worlds: Record<string, () => Promise<World>> = {
  drizzle: async () => {
    const { db } = await createTestDb();
    const ref = await insertTestReference(db);
    return {
      ref,
      vault: new FakePhoneVault(),
      callers: new DrizzleCallerDirectory(db),
      choices: new DrizzleProfileChoicesRepo(db),
      lexicon: new DrizzleCropLexicon(db),
      quotes: new DrizzlePriceQuoteRepo(db),
      offers: new DrizzleOfferRepo(db),
      buyers: new DrizzleBuyerRepo(db),
      partners: new DrizzlePartnerRepo(db),
      farmers: new DrizzleFarmerRepo(db),
      confirmations: new DrizzleConfirmationRepo(db),
      phones: new DrizzlePhoneConfirmationRepo(db),
      calls: new DrizzleAgentCallRepo(db),
      limiter: new DrizzleRateLimiter(db),
      farmerUow: new DrizzleUnitOfWork(db, (tx) => ({ farmers: new DrizzleFarmerRepo(tx), consents: new DrizzleConsentRepo(tx) })),
      buyerUow: new DrizzleUnitOfWork(db, (tx) => ({ offers: new DrizzleOfferRepo(tx), confirmations: new DrizzleConfirmationRepo(tx) })),
      webUow: new DrizzleUnitOfWork(db, (tx) => ({ farmers: new DrizzleFarmerRepo(tx), consents: new DrizzleConsentRepo(tx), confirmations: new DrizzlePhoneConfirmationRepo(tx) })),
      consentsGiven: async () => (await db.select().from(consents)).map((c) => ({ subjectKind: c.subjectKind, noticeVersion: c.noticeVersion, channel: c.channel, callInteractionId: c.callInteractionId, givenAt: c.givenAt.toISOString() })),
    };
  },
  "in-memory": async () => {
    const ref: Ref = { cropA: 1, cropB: 2, near: 1, far: 2, haat: 3, village: 1, otherVillage: 2 };
    const buyers = new InMemoryBuyerRepo();
    const partners = new InMemoryPartnerRepo();
    const farmers = new InMemoryFarmerRepo();
    const offers = new InMemoryOfferRepo(buyers, (s) => ({ "crop-a": 1, "crop-b": 2 })[s] ?? null);
    const confirmations = new InMemoryConfirmationRepo();
    const phones = new InMemoryPhoneConfirmationRepo();
    const consentRepo: ConsentRepo & InMemoryConsentRepo = new InMemoryConsentRepo();
    const crops = [
      { id: 1, slug: "crop-a", nameHi: "फ़सल अ", nameEn: "Crop A", unitDisplay: "kg" as const },
      { id: 2, slug: "crop-b", nameHi: "फ़सल ब", nameEn: "Crop B", unitDisplay: "quintal" as const },
    ];
    return {
      ref,
      vault: new FakePhoneVault(),
      callers: new InMemoryCallerDirectory(farmers, buyers, partners),
      choices: new InMemoryProfileChoicesRepo({
        crops,
        markets: [{ id: 1, nameHi: "पास", nameEn: "Near", district: "D1" }],
        villages: [
          { id: 1, slug: "village-a", nameHi: "गाँव अ", district: "D1" },
          { id: 2, slug: "village-b", nameHi: "गाँव ब", district: "D1" },
        ],
      }),
      lexicon: new InMemoryCropLexicon(crops.map((c) => ({ cropSlug: c.slug, alias: c.nameHi }))),
      // No mandi prices in this world: the crop is known, the price is not.
      quotes: { latestForVillage: async (slug: string) => { const c = crops.find((x) => x.slug === slug); return c ? { crop: { id: c.id, slug: c.slug, nameHi: c.nameHi, unitDisplay: c.unitDisplay }, quote: null } : null; } } as unknown as PriceQuoteRepo,
      offers,
      buyers,
      partners,
      farmers,
      confirmations,
      phones,
      calls: new InMemoryAgentCallRepo(),
      limiter: new InMemoryRateLimiter(),
      farmerUow: new InMemoryUnitOfWork({ farmers, consents: consentRepo }, [farmers, consentRepo]),
      buyerUow: new InMemoryUnitOfWork({ offers, confirmations }, [offers, confirmations]),
      webUow: new InMemoryUnitOfWork({ farmers, consents: consentRepo, confirmations: phones }, [farmers, consentRepo, phones]),
      consentsGiven: async () => consentRepo.records.map(({ subjectId: _s, ...c }) => c),
    };
  },
};

const FARMER = parseIndianMobile("9876543210")!;
const BUYER = parseIndianMobile("9123456780")!;
const call = (caller: typeof FARMER | null, interactionId = "call-1"): AgentCall => ({ interactionId, caller });

const read = (w: World): AgentReadDeps => ({ vault: w.vault, callers: w.callers, choices: w.choices, lexicon: w.lexicon, clock });
const farmerDeps = (w: World) => ({ ...read(w), vault: w.vault, uow: w.farmerUow, ids, calls: w.calls });
const FROM = { key: "sender-1" };

/** The notice is given on this call (as the route logs every tool reply), so a yes after it counts. */
async function giveNotice(w: World, caller: typeof FARMER, interactionId: string) {
  const reply = await registerFarmerByCall(farmerDeps(w), call(caller, interactionId), { village: "गाँव अ", crops: "फ़सल अ" });
  expect(reply.data).toEqual({ reason: "needs_consent" });
  await logToolCall({ calls: w.calls }, { id: ids.uuid(), interactionId, tool: "register_farmer", request: {}, reply, ms: 1, createdAt: nowIso });
}
const buyerDeps = (w: World): BuyerByCallDeps => ({ ...read(w), offers: w.offers, confirmations: w.confirmations, buyers: w.buyers, uow: w.buyerUow, ids, confirmTtlMs: 300_000, maxChangeBps: 2_000 });
const webDeps = (w: World, calls = new FakeCallPlacer()): FarmerByWebDeps & { calls: FakeCallPlacer } => ({
  vault: w.vault,
  callers: w.callers,
  choices: w.choices,
  confirmations: w.phones,
  calls,
  limiter: w.limiter,
  tokens: new HmacFarmerTokens(Buffer.alloc(32, 3).toString("base64")),
  uow: w.webUow,
  ids,
  clock,
  logger,
  confirmTtlMs: 300_000,
  perNumberPerHour: 3,
  outboundPerDay: 100,
  perSenderPerHour: 6,
  cookieMaxAgeS: 3_600,
});

async function approvedBuyer(w: World) {
  const b = await w.buyers.save({ id: "00000000-0000-4000-8000-000000000001", userId: "user_b1", businessName: "राम ट्रेडर्स", town: "Town", phone: w.vault.seal(BUYER), cropIds: [w.ref.cropA, w.ref.cropB], gstin: null, receivingMarketId: w.ref.near, createdAt: "2026-11-20T00:00:00.000Z" });
  await w.buyers.setStatus(b.id, "approved", "admin", nowIso);
  return b;
}

const baseOffer = (w: World, buyerId: string, change: Partial<OfferWrite> = {}): OfferWrite => ({
  id: "00000000-0000-4000-8000-0000000000b1",
  buyerId,
  cropId: w.ref.cropB,
  pricePaisePerQtl: 240_000,
  deductions: [{ labelHi: "कमीशन", kind: "bps", amount: 200 }],
  minKg: 100,
  maxKg: 5_000,
  pickupVillageIds: [w.ref.village],
  buyerCollects: false,
  validUntil: "2026-11-21T10:00:00.000Z",
  setVia: "web",
  setCallInteractionId: null,
  createdAt: "2026-11-21T05:00:00.000Z",
  ...change,
});

describe.each(Object.entries(worlds))("phone agent flows: %s", (_name, make) => {
  it("greets a new number as a farmer who may ask at once, and a registered one by name and village", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    expect(await callerContext(read(w), call(FARMER))).toEqual({ ok: true, say: expect.stringContaining("किस फ़सल का भाव") as unknown as string, data: { role: "farmer", registered: false } });
    // Our confirmation call: the greeting, spoken before the model's first turn, is the question itself.
    const confirming = await callerContext(read(w), call(FARMER), { purpose: "confirm_phone" });
    expect(confirming.say).toContain("क्या यह नंबर आपने डाला था?");
    expect(confirming.data).toEqual({ role: "confirm_phone", registered: false });
    await giveNotice(w, FARMER, "call-1");
    await registerFarmerByCall(farmerDeps(w), call(FARMER), { village: "गाँव अ", crops: "फ़सल ब", name: "रामू", consent: "हाँ" });
    const known = await callerContext(read(w), call(FARMER));
    expect(known.say).toContain("रामू जी");
    expect(known.data).toEqual({ role: "farmer", registered: true, village_name: "गाँव अ", crops: "फ़सल ब", caller_name: "रामू" });
  });

  it("registers a farmer by voice only after the notice and a spoken yes, recorded with the call's id; safe to repeat", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const asked = await registerFarmerByCall(farmerDeps(w), call(FARMER), { village: "मैं गाँव अ से हूँ", crops: "फ़सल अ और फ़सल ब" });
    expect(asked).toEqual({ ok: false, say: expect.stringContaining(FARMER_NOTICE_HI) as unknown as string, data: { reason: "needs_consent" } });
    expect((await registerFarmerByCall(farmerDeps(w), call(FARMER), { village: "गाँव अ", crops: "फ़सल अ", consent: "नहीं" })).data).toEqual({ reason: "no_consent" });
    expect(await w.farmers.byPhoneHash(w.vault.hash(FARMER))).toBeNull();

    // A yes on a call that was never given the notice is not consent to it: the notice comes back instead.
    expect((await registerFarmerByCall(farmerDeps(w), call(FARMER, "call-7"), { village: "गाँव अ", crops: "फ़सल अ", consent: "हाँ" })).data).toEqual({ reason: "needs_consent" });
    await giveNotice(w, FARMER, "call-7");
    const done = await registerFarmerByCall(farmerDeps(w), call(FARMER, "call-7"), { village: "गाँव अ", crops: "फ़सल अ और फ़सल ब", consent: "हाँ जी" });
    expect(done).toEqual({ ok: true, say: "धन्यवाद. आप गाँव अ गाँव से फ़सल अ और फ़सल ब के किसान के रूप में दर्ज हो गए.", data: { registered: true, role: "farmer" } });
    await registerFarmerByCall(farmerDeps(w), call(FARMER, "call-7"), { village: "गाँव अ", crops: "फ़सल अ और फ़सल ब", consent: "हाँ जी" });
    expect(await w.farmers.byPhoneHash(w.vault.hash(FARMER))).toMatchObject({ villageId: w.ref.village, cropIds: [w.ref.cropA, w.ref.cropB], createdVia: "call", verifiedVia: "caller_id" });
    expect(await w.consentsGiven()).toEqual([{ subjectKind: "farmer", noticeVersion: FARMER_NOTICE_VERSION, channel: "call", callInteractionId: "call-7", givenAt: nowIso }]);

    expect((await registerFarmerByCall(farmerDeps(w), call(null), { village: "गाँव अ", crops: "फ़सल अ", consent: "हाँ" })).data).toEqual({ reason: "no_caller_number" });
    expect((await registerFarmerByCall(farmerDeps(w), call(FARMER), { village: "पटना", crops: "फ़सल अ", consent: "हाँ" })).data).toEqual({ reason: "unknown_village" });
    await approvedBuyer(w);
    expect((await registerFarmerByCall(farmerDeps(w), call(BUYER), { village: "गाँव अ", crops: "फ़सल अ", consent: "हाँ" })).data).toEqual({ reason: "number_is_staff" });
  });

  it("says the best live buyer offer for the caller's village first, and asks a new caller for the village", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const buyer = await approvedBuyer(w);
    await w.offers.insert(baseOffer(w, buyer.id));

    const anonymous = await agentPrice({ ...read(w), quotes: w.quotes, offers: w.offers, staleAfterDays: 3 }, call(FARMER), { crop: "फ़सल ब का भाव" });
    // No village yet: it is asked for, and no price (nor "no price") is claimed before it.
    expect(anonymous.say).toBe("फ़सल ब का भाव आपके गाँव के पास की मंडी और ख़रीदारों से बताते हैं. अपने गाँव का नाम बताइए.");
    expect(anonymous.data).toEqual({ crop: "crop-b", needs_village: true, village_known: false });

    const named = await agentPrice({ ...read(w), quotes: w.quotes, offers: w.offers, staleAfterDays: 3 }, call(FARMER), { crop: "फ़सल ब", village: "गाँव अ" });
    expect(named.say.startsWith("राम ट्रेडर्स आज सुबह दस बजकर तीस मिनट से फ़सल ब")).toBe(true);
    expect(named.say).toContain("यह ख़रीदार का भाव है");
    expect(named.data).toMatchObject({ has_offer: true, village_known: true });

    // Written in Latin letters (a recogniser's slip, or a typed test): the same answer.
    const latin = await agentPrice({ ...read(w), quotes: w.quotes, offers: w.offers, staleAfterDays: 3 }, call(FARMER), { crop: "crop b", village: "village a" });
    expect(latin.say).toBe(named.say);

    expect((await agentPrice({ ...read(w), quotes: w.quotes, offers: w.offers, staleAfterDays: 3 }, call(FARMER), { crop: "धान" })).data).toEqual({ reason: "unknown_crop" });
  });

  it("changes a buyer's offer by voice: read back with a token, saved once on yes with the call's id; a 30% change is refused", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const buyer = await approvedBuyer(w);
    await w.offers.insert(baseOffer(w, buyer.id));
    const d = buyerDeps(w);

    expect((await proposeOfferChange(d, call(BUYER), { crop: "फ़सल ब", change: "सात सौ रुपये बढ़ाओ" })).data).toEqual({ reason: "change_too_big" });
    const proposed = await proposeOfferChange(d, call(BUYER, "call-9"), { crop: "फ़सल ब", change: "पचास रुपये बढ़ाओ" });
    expect(proposed.say).toBe("फ़सल ब का नया भाव दो हज़ार चार सौ पचास रुपये क्विंटल, दोपहर तीन बजकर तीस मिनट तक. अभी दो हज़ार चार सौ रुपये है. क्या यह सही है?");
    const token = String(proposed.data.token);
    expect((await w.offers.liveForBuyer(buyer.id, nowIso)).map((o) => o.pricePaisePerQtl)).toEqual([240_000]);

    expect((await confirmOfferChange(d, call(BUYER, "call-9"), { token, answer: "हम्म" })).data).toEqual({ reason: "answer_unclear" });
    const saved = await confirmOfferChange(d, call(BUYER, "call-9"), { token, answer: "हाँ सही है" });
    expect(saved.say).toBe("हो गया. फ़सल ब का भाव दो हज़ार चार सौ पचास रुपये क्विंटल कर दिया, दोपहर तीन बजकर तीस मिनट तक. वेबसाइट पर भी दिख रहा है.");
    expect(await confirmOfferChange(d, call(BUYER, "call-9"), { token, answer: "हाँ" })).toEqual(saved);

    const live = await w.offers.liveForBuyer(buyer.id, nowIso);
    expect(live.map((o) => [o.pricePaisePerQtl, o.setVia, o.setCallInteractionId, o.validUntil, o.deductions])).toEqual([
      [245_000, "call", "call-9", "2026-11-21T10:00:00.000Z", [{ labelHi: "कमीशन", kind: "bps", amount: 200 }]],
    ]);

    // A token from another buyer's call, or one past its time, saves nothing.
    const later = await proposeOfferChange(d, call(BUYER), { crop: "फ़सल ब", change: "बीस रुपये कम करो" });
    nowIso = "2026-11-21T06:06:00.000Z";
    expect((await confirmOfferChange(d, call(BUYER), { token: String(later.data.token), answer: "हाँ" })).data).toEqual({ reason: "expired" });
    expect((await confirmOfferChange(d, call(BUYER), { token: String(later.data.token), answer: "हाँ" })).data).toEqual({ reason: "expired" });
    expect((await confirmOfferChange(d, call(BUYER), { token: String(later.data.token), answer: "नहीं" })).data).toEqual({ saved: false });
    expect((await confirmOfferChange(d, call(FARMER), { token, answer: "हाँ" })).data).toEqual({ reason: "not_approved_buyer" });
  });

  it("starts from yesterday's offer when none is live, and needs the crop on the buyer's profile", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const buyer = await approvedBuyer(w);
    expect((await proposeOfferChange(buyerDeps(w), call(BUYER), { crop: "फ़सल ब", change: "2450" })).data).toEqual({ reason: "no_offer_yet" });
    await w.offers.insert(baseOffer(w, buyer.id, { validUntil: "2026-11-20T18:30:00.000Z", createdAt: "2026-11-20T05:00:00.000Z" }));
    const proposed = await proposeOfferChange(buyerDeps(w), call(BUYER), { crop: "फ़सल ब", change: "भाव 2450 कर दो", validity: "दो घंटे" });
    expect(proposed.say).toContain("दोपहर एक बजकर तीस मिनट तक");
    // Yesterday's offer is said as the last price, never as the current one (rule 4).
    expect(proposed.say).toContain("पिछला भाव दो हज़ार चार सौ रुपये था, जो अब चालू नहीं है.");
    expect((await confirmOfferChange(buyerDeps(w), call(BUYER), { token: String(proposed.data.token), answer: "हाँ" })).ok).toBe(true);
    expect((await w.offers.liveForBuyer(buyer.id, nowIso))[0]?.validUntil).toBe("2026-11-21T08:00:00.000Z");
  });

  it("a yes that comes after the offer's own time saves nothing, and saying it again never claims it was saved", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const buyer = await approvedBuyer(w);
    await w.offers.insert(baseOffer(w, buyer.id, { validUntil: "2026-11-21T06:04:00.000Z" }));
    const proposed = await proposeOfferChange(buyerDeps(w), call(BUYER), { crop: "फ़सल ब", change: "पचास रुपये बढ़ाओ" });
    nowIso = "2026-11-21T06:04:30.000Z";
    const token = String(proposed.data.token);
    expect((await confirmOfferChange(buyerDeps(w), call(BUYER), { token, answer: "हाँ" })).data).toEqual({ reason: "expired" });
    expect((await confirmOfferChange(buyerDeps(w), call(BUYER), { token, answer: "हाँ" })).data).toEqual({ reason: "expired" });
    expect((await w.offers.latestForBuyerCrop(buyer.id, w.ref.cropB))?.pricePaisePerQtl).toBe(240_000);
  });

  it("switches a buyer's availability by voice, and only an approved buyer's", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    expect((await setAvailabilityByCall(buyerDeps(w), call(BUYER), { state: "on" })).data).toEqual({ reason: "not_approved_buyer" });
    await approvedBuyer(w);
    expect(await setAvailabilityByCall(buyerDeps(w), call(BUYER), { state: "on" })).toMatchObject({ ok: true, data: { available: true } });
    expect((await w.buyers.byUser("user_b1"))?.available).toBe(true);
  });

  it("registers a website farmer: the agent calls the number, a yes writes the farmer, the browser then gets its cookie", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const d = webDeps(w);
    expect(await startWebRegistration(d, { phone: "12345", villageId: 99, cropIds: [], agreed: false }, FROM)).toEqual({ kind: "invalid", fields: ["phone", "villageId", "cropIds", "agreed"] });

    const started = await startWebRegistration(d, { phone: "98765 43210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM);
    expect(started).toMatchObject({ kind: "calling", expiresAt: "2026-11-21T06:05:00.000Z" });
    const id = started.kind === "calling" ? started.id : "";
    expect(d.calls.placed).toEqual([{ to: FARMER, purpose: "confirm_phone", vars: { confirmation_id: id }, attemptId: "attempt-1" }]);
    expect(await webRegistrationStatus(d, id)).toEqual({ kind: "calling", expiresAt: "2026-11-21T06:05:00.000Z" });
    expect(await w.farmers.byPhoneHash(w.vault.hash(FARMER))).toBeNull();

    // Another number's call cannot confirm this one, whatever it says.
    expect((await confirmPhoneByCall(d, call(BUYER, "in-9"), { confirmationId: id, answer: "हाँ" })).data).toEqual({ reason: "other_number" });
    expect((await confirmPhoneByCall(d, call(null, "out-1"), { confirmationId: id, answer: "हाँ, मैंने ही डाला" })).say).toContain("नंबर पक्का हो गया");
    expect(await w.farmers.byPhoneHash(w.vault.hash(FARMER))).toMatchObject({ villageId: w.ref.village, cropIds: [w.ref.cropA], createdVia: "web", verifiedVia: "agent_call" });
    expect(await w.consentsGiven()).toEqual([{ subjectKind: "farmer", noticeVersion: FARMER_NOTICE_VERSION, channel: "web", callInteractionId: "out-1", givenAt: nowIso }]);
    const status = await webRegistrationStatus(d, id);
    expect(status.kind).toBe("confirmed");
    const farmer = await w.farmers.byPhoneHash(w.vault.hash(FARMER));
    expect(status.kind === "confirmed" && d.tokens.verify(status.cookie, nowIso)).toBe(farmer?.id);

    // Said again on the same call (a repeat, or our reply came back late): the same answer, nothing more saved.
    expect((await confirmPhoneByCall(d, call(null, "out-1"), { confirmationId: id, answer: "हाँ" })).data).toEqual({ confirmed: true });
    expect(await w.consentsGiven()).toHaveLength(1);
  });

  it("a website registration whose call cannot be placed, or is refused, or keeps being asked for, ends cleanly", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const down = new FakeCallPlacer();
    down.fail = true;
    expect(await startWebRegistration(webDeps(w, down), { phone: "9876543210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM)).toEqual({ kind: "call_failed" });

    const d = webDeps(w);
    const started = await startWebRegistration(d, { phone: "9876543210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM);
    const id = started.kind === "calling" ? started.id : "";
    expect((await confirmPhoneByCall(d, call(null), { confirmationId: id, answer: "नहीं, मैंने नहीं" })).data).toEqual({ confirmed: false });
    expect((await webRegistrationStatus(d, id)).kind).toBe("failed");
    await startWebRegistration(d, { phone: "9876543210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM);
    expect(await startWebRegistration(d, { phone: "9876543210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM)).toEqual({ kind: "too_many" });

    await approvedBuyer(w);
    expect(await startWebRegistration(d, { phone: "9123456780", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM)).toEqual({ kind: "number_is_staff" });
  });

  it("checks every number the agent said against the call's tool replies, once per call; an unanswered confirmation call fails at once", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const deps = { calls: w.calls, callers: w.callers, vault: w.vault, confirmations: w.phones, ids, clock };
    await logToolCall(deps, { id: ids.uuid(), interactionId: "call-1", tool: "get_price", request: {}, reply: { ok: true, say: "फ़सल ब दो हज़ार चार सौ रुपये क्विंटल.", data: {} }, ms: 50, createdAt: nowIso });
    const report = (agentLine: string) => ({
      interactionId: "call-1",
      direction: "inbound" as const,
      caller: FARMER,
      startedAt: nowIso,
      durationS: 40,
      transcript: [
        { role: "user" as const, text: "फ़सल ब का भाव", hindi: true },
        { role: "agent" as const, text: agentLine, hindi: true },
      ],
      outbound: null,
    });
    expect(await recordCallReport(deps, report("फ़सल ब ₹2,400 क्विंटल, यानी पच्चीस सौ के आसपास"))).toEqual({ kind: "saved", numberCheck: "mismatch", mismatches: 1 });
    expect(await recordCallReport(deps, report("फ़सल ब ₹2,400 क्विंटल"))).toEqual({ kind: "repeat", numberCheck: "ok", mismatches: 0 });
    const [saved] = await w.calls.list(10, null);
    expect(saved?.mismatches).toEqual([{ value: 2_500, line: "फ़सल ब ₹2,400 क्विंटल, यानी पच्चीस सौ के आसपास" }]);
    expect(saved?.tools.map((t) => t.tool)).toEqual(["get_price"]);

    // One turn given only in English does not switch the check off for the Hindi turns.
    const mixed = { ...report("भाव पच्चीस सौ"), interactionId: "call-2", transcript: [{ role: "agent" as const, text: "OK", hindi: false }, { role: "agent" as const, text: "भाव पच्चीस सौ", hindi: true }] };
    expect(await recordCallReport(deps, mixed)).toEqual({ kind: "saved", numberCheck: "mismatch", mismatches: 1 });
    const clean = { ...mixed, interactionId: "call-3", transcript: [{ role: "agent" as const, text: "OK", hindi: false }] };
    expect((await recordCallReport(deps, clean)).numberCheck).toBe("not_checked");

    const d = webDeps(w);
    const started = await startWebRegistration(d, { phone: "9876543210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM);
    const id = started.kind === "calling" ? started.id : "";
    await recordCallReport(deps, { interactionId: "attempt:attempt-1", direction: "outbound", caller: null, startedAt: nowIso, durationS: 0, transcript: [], outbound: { attemptId: "attempt-1", connected: false, confirmationId: null } });
    expect((await webRegistrationStatus(d, id)).kind).toBe("failed");

    // Answered, but the farmer hung up without a yes: the website stops waiting too.
    const again = await startWebRegistration(d, { phone: "9876543210", villageId: w.ref.village, cropIds: [w.ref.cropA], agreed: true }, FROM);
    const againId = again.kind === "calling" ? again.id : "";
    await recordCallReport(deps, { interactionId: "out-2", direction: "outbound", caller: null, startedAt: nowIso, durationS: 20, transcript: [], outbound: { attemptId: "attempt-2", connected: true, confirmationId: againId } });
    expect((await webRegistrationStatus(d, againId)).kind).toBe("failed");
  });

  it("lets the buyer disown an offer set by call: withdrawn and listed for an admin", async () => {
    nowIso = "2026-11-21T06:00:00.000Z";
    const w = await make();
    const buyer = await approvedBuyer(w);
    await w.offers.insert(baseOffer(w, buyer.id, { setVia: "call", setCallInteractionId: "call-3" }));
    const identity = new FixedStaffIdentity({ userId: "user_b1", isAdmin: false });
    expect(await disownOffer({ identity, buyers: w.buyers, offers: w.offers, clock }, "00000000-0000-4000-8000-0000000000b1")).toEqual({ kind: "disowned" });
    expect(await w.offers.liveForBuyer(buyer.id, nowIso)).toEqual([]);
    expect((await w.offers.disowned(5)).map((o) => o.setCallInteractionId)).toEqual(["call-3"]);
  });
});
