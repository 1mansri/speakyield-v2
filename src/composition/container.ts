import { VercelBlobAudioStore } from "@/adapters/audio/vercelBlobAudioStore";
import { ResendEarlyAccessInbox } from "@/adapters/email/resendEarlyAccessInbox";
import { DrizzleCropCatalog, DrizzleHealthProbe } from "@/adapters/db/catalogRepo";
import { DrizzleEarlyAccessRepo } from "@/adapters/db/earlyAccessRepo";
import { DrizzleRateLimiter } from "@/adapters/db/rateLimiter";
import { CachedCropLexicon, DrizzleCropLexicon } from "@/adapters/db/cropLexiconRepo";
import { createDb } from "@/adapters/db/client";
import { DrizzleFeedReferenceRepo } from "@/adapters/db/feedReferenceRepo";
import { DrizzleOfferRepo } from "@/adapters/db/offerRepo";
import { DrizzlePriceQuoteRepo } from "@/adapters/db/priceQuoteRepo";
import { DrizzlePriceWriter } from "@/adapters/db/priceWriter";
import { DrizzleSessionRepo } from "@/adapters/db/sessionRepo";
import { DrizzleTtsCacheRepo } from "@/adapters/db/ttsCacheRepo";
import { DrizzleTurnRepo } from "@/adapters/db/turnRepo";
import type { Db } from "@/adapters/db/types";
import { earlyAccessDeliver } from "@/adapters/jobs/functions/earlyAccessDeliver";
import { DrizzlePriceFreshnessRepo } from "@/adapters/db/priceFreshnessRepo";
import { pricesRefreshDaily } from "@/adapters/jobs/functions/pricesRefreshDaily";
import { offersExpire } from "@/adapters/jobs/functions/offersExpire";
import { expireOffers } from "@/core/usecases/expireOffers";
import { myOffers, saveOffer, setAvailability, withdrawOffer, type BuyerOfferDeps } from "@/core/usecases/buyerOffers";
import type { OfferInput } from "@/core/domain/offer";
import { createInngest } from "@/adapters/jobs/inngestClient";
import { AgmarknetSource } from "@/adapters/prices/agmarknetSource";
import { SarvamStt } from "@/adapters/stt/sarvamStt";
import { systemClock } from "@/adapters/system/clock";
import { cryptoIds } from "@/adapters/system/ids";
import { consoleLogger } from "@/adapters/system/logger";
import { CachedTts } from "@/adapters/tts/cachedTts";
import { SarvamTts } from "@/adapters/tts/sarvamTts";
import { TimeLimitedSpeech } from "@/adapters/tts/timeLimitedSpeech";
import type { Channel } from "@/core/ports/sessionRepo";
import { checkHealth } from "@/core/usecases/checkHealth";
import { compareMandis } from "@/core/usecases/compareMandis";
import { handleTapTurn, type TapTurnInput } from "@/core/usecases/handleTapTurn";
import { handleVoiceTurn, type VoiceTurnInput } from "@/core/usecases/handleVoiceTurn";
import type { PipelineDeps } from "@/core/usecases/turnPipeline";
import { listCrops } from "@/core/usecases/listCrops";
import { livePrice } from "@/core/usecases/livePrice";
import { pregeneratePriceSpeech } from "@/core/usecases/pregeneratePriceSpeech";
import { refreshPrices } from "@/core/usecases/refreshPrices";
import { deliverEarlyAccess } from "@/core/usecases/deliverEarlyAccess";
import { requestEarlyAccess, type EarlyAccessInput } from "@/core/usecases/requestEarlyAccess";
import { startSession } from "@/core/usecases/startSession";
import { AesPhoneVault } from "@/adapters/crypto/aesPhoneVault";
import { DrizzleConsentRepo } from "@/adapters/db/consentRepo";
import { DrizzleProfileChoicesRepo } from "@/adapters/db/profileChoicesRepo";
import { DrizzleBuyerRepo, DrizzlePartnerRepo } from "@/adapters/db/staffRepos";
import { DrizzleUnitOfWork } from "@/adapters/db/unitOfWork";
import type { BuyerProfileInput, PartnerProfileInput, StaffKind, StaffStatus } from "@/core/domain/staff";
import type { PhoneVault } from "@/core/ports/phoneVault";
import type { StaffIdentity } from "@/core/ports/staffIdentity";
import { decideStaff, listStaffByStatus } from "@/core/usecases/reviewStaff";
import { myStaffProfile, saveBuyerProfile, savePartnerProfile, type StaffProfileDeps, type StaffTx } from "@/core/usecases/staffProfiles";
import { agentCallsPurge } from "@/adapters/jobs/functions/agentCallsPurge";
import { outboundKey } from "@/adapters/agent/sarvamWebhook";
import { SarvamCallPlacer, unconfiguredCallPlacer } from "@/adapters/agent/sarvamCallPlacer";
import { HmacFarmerTokens } from "@/adapters/crypto/hmacFarmerTokens";
import { DrizzleAgentCallRepo } from "@/adapters/db/agentCallRepo";
import { DrizzleConfirmationRepo, DrizzlePhoneConfirmationRepo } from "@/adapters/db/confirmationRepos";
import { DrizzleCallerDirectory, DrizzleFarmerRepo } from "@/adapters/db/farmerRepo";
import type { CallPlacer } from "@/core/ports/callPlacer";
import type { ToolCallLog } from "@/core/ports/agentCallRepo";
import { agentPrice, allowToolCall, callerContext, type AgentCall, type AgentReadDeps } from "@/core/usecases/agentCaller";
import { disownOffer, listAgentCalls, logToolCall, purgeAgentCalls, recordCallReport, type CallReport } from "@/core/usecases/agentCalls";
import { confirmOfferChange, proposeOfferChange, setAvailabilityByCall, type BuyerByCallDeps, type BuyerCallTx } from "@/core/usecases/buyerByCall";
import { registerFarmerByCall, type FarmerTx } from "@/core/usecases/farmerByCall";
import { confirmPhoneByCall, startWebRegistration, webRegistrationStatus, type FarmerByWebDeps, type Requester, type StartInput, type WebFarmerTx } from "@/core/usecases/farmerByWeb";
import { config } from "./config";
import { EnvError, readEnv, requireEnv } from "./env";

/**
 * The composition root: the only place adapters are constructed and wired to use cases
 * (CLAUDE.md rule 2). Everything is built lazily, on first use, so a missing key only
 * affects the feature that needs it, and `next build` needs no secrets.
 */
function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}

/** Like `lazy`, but a missing key gives null: the feature is off and the app degrades (rule 5). */
function optionalLazy<T>(make: () => T): () => T | null {
  return lazy(() => {
    try {
      return make();
    } catch (error) {
      if (error instanceof EnvError) return null;
      throw error;
    }
  });
}

const clock = systemClock;
const logger = consoleLogger;

const db = lazy<Db>(
  () =>
    createDb(requireEnv("DATABASE_URL"), {
      poolMax: config.db.poolMax,
      statementTimeoutMs: config.db.statementTimeoutMs,
    }).db,
);

const priceSource = lazy(
  () =>
    new AgmarknetSource({
      apiKey: requireEnv("DATA_GOV_API_KEY"),
      baseUrl: config.agmarknet.baseUrl,
      dailyResourceId: config.agmarknet.dailyResourceId,
      historyResourceId: config.agmarknet.historyResourceId,
      pageSize: config.agmarknet.pageSize,
      maxPages: config.agmarknet.maxPages,
      timeoutMs: config.agmarknet.timeoutMs,
      clock,
    }),
);

/** The active speech-to-text vendor: one line, chosen by measurement in Phase 4 (docs/05 §2). */
const speechToText = optionalLazy(
  () => new SarvamStt({ apiKey: requireEnv("SARVAM_API_KEY"), baseUrl: config.sarvam.baseUrl, ...config.sarvam.stt }),
);

const ttsVoice = optionalLazy(() => new SarvamTts({ apiKey: requireEnv("SARVAM_API_KEY"), baseUrl: config.sarvam.baseUrl, ...config.sarvam.tts }));

const audioStore = (prefix: string, timeoutMs: number = config.audio.putTimeoutMs) =>
  new VercelBlobAudioStore({ token: requireEnv("BLOB_READ_WRITE_TOKEN"), prefix, timeoutMs });

/** Spoken replies, cached by hash in blob storage; null (no audio, card only) without the keys. */
const replySpeech = optionalLazy(() => {
  const voice = ttsVoice();
  if (!voice) throw new EnvError("SARVAM_API_KEY is not set");
  return new CachedTts(voice, audioStore(config.audio.ttsPrefix), new DrizzleTtsCacheRepo(db()));
});

/**
 * For `pnpm tts:pregenerate`: fixed phrases through the same cache, and the story as WAV to join.
 * Phrases go through the job's speech (same voice and cache, its longer limits): nobody is waiting,
 * and a farmer's 4 s turn limit made the script fail whenever Sarvam was slow (16 Nov 2026).
 */
const fixedAudio = () => {
  const speech = jobSpeech();
  const voice = ttsVoice();
  if (!speech || !voice) throw new EnvError("SARVAM_API_KEY and BLOB_READ_WRITE_TOKEN are needed to pre-generate speech");
  return {
    speech,
    voiceId: voice.voiceId,
    storyTts: new SarvamTts({ apiKey: requireEnv("SARVAM_API_KEY"), baseUrl: config.sarvam.baseUrl, ...config.sarvam.tts, pace: config.audio.storyPace, codec: "wav", sampleRateHz: 22_050, timeoutMs: 30_000 }),
    /** The farmer's own voice for his lines in the story (D43). */
    storyFarmerTts: new SarvamTts({ apiKey: requireEnv("SARVAM_API_KEY"), baseUrl: config.sarvam.baseUrl, ...config.sarvam.tts, speaker: config.audio.storyFarmerSpeaker, pace: config.audio.storyPace, codec: "wav", sampleRateHz: 22_050, timeoutMs: 30_000 }),
    storyStore: audioStore(config.audio.storyPrefix),
  };
};

const refreshPricesNow = (days: number = config.agmarknet.refreshDays) =>
  refreshPrices({
    source: priceSource(),
    reference: new DrizzleFeedReferenceRepo(db()),
    writer: new DrizzlePriceWriter(db()),
    clock,
    logger,
    state: config.agmarknet.state,
    days,
    concurrency: config.agmarknet.readConcurrency,
  });

/**
 * The same voice and cache as a turn's speech (so the hashes match), with the job's longer limits
 * and no 5 s turn budget; null without the keys.
 */
const jobSpeech = optionalLazy(() => {
  const timeoutMs = config.jobs.priceSpeechTimeoutMs;
  const voice = new SarvamTts({ apiKey: requireEnv("SARVAM_API_KEY"), baseUrl: config.sarvam.baseUrl, ...config.sarvam.tts, timeoutMs });
  return new CachedTts(voice, audioStore(config.audio.ttsPrefix, timeoutMs), new DrizzleTtsCacheRepo(db()));
});

const pregeneratePriceSpeechNow = () =>
  pregeneratePriceSpeech({
    quotes: new DrizzlePriceQuoteRepo(db()),
    speech: jobSpeech(),
    clock,
    logger,
    staleAfterDays: config.staleAfterDays,
    days: config.jobs.priceSpeechDays,
    concurrency: config.jobs.priceSpeechConcurrency,
  });

const jobs = lazy(() => {
  const env = readEnv();
  const inngest = createInngest({
    appId: config.jobs.appId,
    isDev: env.NODE_ENV === "development",
    signingKey: env.INNGEST_SIGNING_KEY,
  });
  return { inngest, functions: [
      pricesRefreshDaily(inngest, config.jobs.pricesRefreshCron, { id: "prices-refresh-daily", title: "Daily mandi price refresh" }, () => refreshPricesNow(), pregeneratePriceSpeechNow),
      pricesRefreshDaily(
        inngest,
        config.jobs.pricesHourlyCron,
        { id: "prices-refresh-hourly", title: "Hourly mandi price refresh (market hours)" },
        () => refreshPricesNow(config.agmarknet.hourlyDays),
        pregeneratePriceSpeechNow,
      ),
      earlyAccessDeliver(inngest, config.jobs.earlyAccessCron, () => deliverEarlyAccessNow()),
      offersExpire(inngest, config.jobs.offersExpireCron, () => expireOffers({ offers: new DrizzleOfferRepo(db()), clock })),
      agentCallsPurge(inngest, config.agent.purgeCron, async () => ({
        purged: await purgeAgentCalls({ calls: new DrizzleAgentCallRepo(db()), clock }, config.agent.transcriptKeepDays),
      })),
    ],
  };
});

const lexicon = lazy(() => new CachedCropLexicon(new DrizzleCropLexicon(db()), config.audio.lexiconTtlMs));

const turnSpeech = lazy(() => {
  const speech = replySpeech();
  return speech ? new TimeLimitedSpeech(speech, config.audio.speechBudgetMs) : null;
});

const pipeline = (): PipelineDeps & { sessions: DrizzleSessionRepo } => ({
  sessions: new DrizzleSessionRepo(db()),
  quotes: new DrizzlePriceQuoteRepo(db()),
  offers: new DrizzleOfferRepo(db()),
  catalog: new DrizzleCropCatalog(db()),
  turns: new DrizzleTurnRepo(db()),
  speech: turnSpeech(),
  clock,
  ids: cryptoIds,
  staleAfterDays: config.staleAfterDays,
});

const tapTurn = (input: TapTurnInput) => handleTapTurn(pipeline(), input);

const voiceTurn = (input: VoiceTurnInput) =>
  handleVoiceTurn({ ...pipeline(), stt: speechToText(), lexicon: lexicon(), languageCode: config.sarvam.stt.languageCode }, input);

/** Whether the phone should offer the microphone at all (no key → tap-only mode, rule 5). */
const voiceAvailable = () => speechToText() !== null;

const newSession = (input: { channel: Channel; isFirstVisit: boolean; villageSlug?: string }) =>
  startSession({ sessions: new DrizzleSessionRepo(db()), ids: cryptoIds, defaultVillageSlug: config.defaultVillageSlug }, input);

/** The landing page's live price: read only, one statement, the default village (docs/10 section 6). */
const landingPrice = () =>
  livePrice(
    { quotes: new DrizzlePriceQuoteRepo(db()), clock, staleAfterDays: config.staleAfterDays },
    { cropSlug: config.landing.liveCropSlug, villageSlug: config.defaultVillageSlug },
  );

/** The early-access inbox, or null when this deployment has no Resend key (the form then says so). */
const earlyAccessInbox = lazy(() => {
  const apiKey = readEnv().RESEND_API_KEY;
  const { to, from, timeoutMs } = config.earlyAccess;
  return apiKey ? new ResendEarlyAccessInbox({ apiKey, to, from, timeoutMs }) : null;
});

const earlyAccessRules = {
  perSenderPerHour: config.earlyAccess.perSenderPerHour,
  perHourAll: config.earlyAccess.perHourAll,
  minFillMs: config.earlyAccess.minFillMs,
};
const earlyAccess = (input: EarlyAccessInput) =>
  requestEarlyAccess({ repo: new DrizzleEarlyAccessRepo(db()), limiter: new DrizzleRateLimiter(db()), clock, ...earlyAccessRules }, input);
const deliverEarlyAccessNow = () =>
  deliverEarlyAccess({
    repo: new DrizzleEarlyAccessRepo(db()),
    inbox: earlyAccessInbox(),
    clock,
    batch: config.earlyAccess.batch,
    maxAttempts: config.earlyAccess.maxAttempts,
  });

/** The landing page's mandi comparison: the same crop's newest price at each mandi near the village (D44). */
const landingCompare = () =>
  compareMandis(
    { quotes: new DrizzlePriceQuoteRepo(db()), clock, windowDays: config.landing.compareWindowDays },
    { villageSlug: config.defaultVillageSlug },
  );

/**
 * The staff side (D48, docs/07 B1). Clerk is loaded only when a staff route asks who is signed in,
 * so it never enters the farmer routes (CLAUDE.md rule 10).
 */
const staffIdentity: StaffIdentity = {
  current: async () => new (await import("@/adapters/auth/clerkStaffIdentity")).ClerkStaffIdentity().current(),
};
const aesVault = lazy(() => new AesPhoneVault(requireEnv("PHONE_ENCRYPTION_KEY")));
/** The key is read only when a number is sealed or read, so a signed-out visitor never needs it. */
const phoneVault = (): PhoneVault => ({
  seal: (phone) => aesVault().seal(phone),
  hash: (phone) => aesVault().hash(phone),
  open: (ciphertext) => aesVault().open(ciphertext),
});
const staffDeps = (): StaffProfileDeps => ({
  identity: staffIdentity,
  choices: new DrizzleProfileChoicesRepo(db()),
  vault: phoneVault(),
  buyers: new DrizzleBuyerRepo(db()),
  partners: new DrizzlePartnerRepo(db()),
  uow: new DrizzleUnitOfWork<StaffTx>(db(), (tx) => ({
    buyers: new DrizzleBuyerRepo(tx),
    partners: new DrizzlePartnerRepo(tx),
    consents: new DrizzleConsentRepo(tx),
  })),
  ids: cryptoIds,
  clock,
});
const reviewDeps = () => ({
  identity: staffIdentity,
  buyers: new DrizzleBuyerRepo(db()),
  partners: new DrizzlePartnerRepo(db()),
  vault: phoneVault(),
  clock,
  listLimit: config.staff.listLimit,
});
const offerDeps = (): BuyerOfferDeps => ({
  identity: staffIdentity,
  buyers: new DrizzleBuyerRepo(db()),
  offers: new DrizzleOfferRepo(db()),
  choices: new DrizzleProfileChoicesRepo(db()),
  uow: new DrizzleUnitOfWork(db(), (tx) => ({ offers: new DrizzleOfferRepo(tx) })),
  ids: cryptoIds,
  clock,
});
const staff = {
  myOffers: () => myOffers(offerDeps()),
  saveOffer: (input: OfferInput) => saveOffer(offerDeps(), input),
  withdrawOffer: (offerId: string) => withdrawOffer(offerDeps(), offerId),
  setAvailability: (available: boolean) => setAvailability(offerDeps(), available),
  disownOffer: (offerId: string) => disownOffer({ identity: staffIdentity, buyers: new DrizzleBuyerRepo(db()), offers: new DrizzleOfferRepo(db()), clock }, offerId),
  myProfile: () => myStaffProfile(staffDeps()),
  saveBuyer: (input: BuyerProfileInput) => saveBuyerProfile(staffDeps(), input),
  savePartner: (input: PartnerProfileInput) => savePartnerProfile(staffDeps(), input),
  choices: () => new DrizzleProfileChoicesRepo(db()).lists(),
  listByStatus: (status: StaffStatus, kinds?: readonly StaffKind[]) => listStaffByStatus(reviewDeps(), status, kinds),
  decide: (input: Parameters<typeof decideStaff>[1]) => decideStaff(reviewDeps(), input),
};

/**
 * The Sarvam phone agent (D49, docs/07 B3). Its tools and webhooks are routes under
 * /api/v1/agent; website farmer registration is the same use cases' web side. Without the agent's
 * keys or ids the tools answer 503 and the website says the call cannot be placed (rule 5).
 */
const farmerTokens = lazy(() => new HmacFarmerTokens(requireEnv("PHONE_ENCRYPTION_KEY")));
const callPlacer = lazy((): CallPlacer => {
  const env = readEnv();
  const ids = config.agent.ids;
  const token = env.SARVAM_AGENT_TOOL_TOKEN;
  if (!ids || !env.SARVAM_AGENT_API_KEY || !token) return unconfiguredCallPlacer;
  return new SarvamCallPlacer({
    apiKey: env.SARVAM_AGENT_API_KEY,
    baseUrl: config.agent.baseUrl,
    ids,
    timeoutMs: config.agent.outboundTimeoutMs,
    webhook: (vars) => {
      const confirmationId = vars.confirmation_id ?? "";
      return { url: `${env.AGENT_WEBHOOK_BASE_URL ?? config.site.primaryUrl}${config.agent.outboundWebhookPath}`, metadata: { confirmation_id: confirmationId, key: outboundKey(token, confirmationId) } };
    },
  });
});
const agentRead = (): AgentReadDeps => ({
  vault: phoneVault(),
  callers: new DrizzleCallerDirectory(db()),
  choices: new DrizzleProfileChoicesRepo(db()),
  lexicon: lexicon(),
  clock,
});
const buyerByCallDeps = (): BuyerByCallDeps => ({
  ...agentRead(),
  offers: new DrizzleOfferRepo(db()),
  confirmations: new DrizzleConfirmationRepo(db()),
  buyers: new DrizzleBuyerRepo(db()),
  uow: new DrizzleUnitOfWork<BuyerCallTx>(db(), (tx) => ({ offers: new DrizzleOfferRepo(tx), confirmations: new DrizzleConfirmationRepo(tx) })),
  ids: cryptoIds,
  confirmTtlMs: config.agent.offerConfirmTtlMs,
  maxChangeBps: config.agent.maxChangeBps,
});
const farmerByWebDeps = (): FarmerByWebDeps => ({
  vault: phoneVault(),
  callers: new DrizzleCallerDirectory(db()),
  choices: new DrizzleProfileChoicesRepo(db()),
  confirmations: new DrizzlePhoneConfirmationRepo(db()),
  calls: callPlacer(),
  limiter: new DrizzleRateLimiter(db()),
  tokens: farmerTokens(),
  uow: new DrizzleUnitOfWork<WebFarmerTx>(db(), (tx) => ({
    farmers: new DrizzleFarmerRepo(tx),
    consents: new DrizzleConsentRepo(tx),
    confirmations: new DrizzlePhoneConfirmationRepo(tx),
  })),
  ids: cryptoIds,
  clock,
  logger,
  confirmTtlMs: config.agent.phoneConfirmTtlMs,
  perNumberPerHour: config.agent.confirmCallsPerNumberPerHour,
  outboundPerDay: config.agent.outboundCallsPerDay,
  perSenderPerHour: config.agent.confirmCallsPerSenderPerHour,
  cookieMaxAgeS: config.farmer.cookieMaxAgeS,
});
const agentCalls = () => new DrizzleAgentCallRepo(db());
const agent = {
  /** The bearer token Sarvam sends; null when the agent is not set up (the tools answer 503). */
  toolToken: () => readEnv().SARVAM_AGENT_TOOL_TOKEN ?? null,
  webhookSecret: () => readEnv().SARVAM_WEBHOOK_SECRET ?? null,
  allow: (call: AgentCall) =>
    allowToolCall(
      { limiter: new DrizzleRateLimiter(db()), vault: phoneVault(), clock, perCallerPerMinute: config.agent.toolCallsPerCallerPerMinute, perMinute: config.agent.toolCallsPerMinute },
      call,
    ),
  callerContext: (call: AgentCall, opts: { purpose?: string }) => callerContext(agentRead(), call, opts),
  price: (call: AgentCall, words: { crop: string; village?: string }) =>
    agentPrice({ ...agentRead(), quotes: new DrizzlePriceQuoteRepo(db()), offers: new DrizzleOfferRepo(db()), staleAfterDays: config.staleAfterDays }, call, words),
  registerFarmer: (call: AgentCall, words: Parameters<typeof registerFarmerByCall>[2]) =>
    registerFarmerByCall(
      {
        ...agentRead(),
        vault: phoneVault(),
        uow: new DrizzleUnitOfWork<FarmerTx>(db(), (tx) => ({ farmers: new DrizzleFarmerRepo(tx), consents: new DrizzleConsentRepo(tx) })),
        ids: cryptoIds,
        calls: agentCalls(),
      },
      call,
      words,
    ),
  proposeOfferChange: (call: AgentCall, words: { crop: string; change: string; validity?: string }) => proposeOfferChange(buyerByCallDeps(), call, words),
  confirmOfferChange: (call: AgentCall, input: { token: string; answer: string }) => confirmOfferChange(buyerByCallDeps(), call, input),
  setAvailability: (call: AgentCall, input: { state: "on" | "off" }) => setAvailabilityByCall(buyerByCallDeps(), call, input),
  confirmPhone: (call: AgentCall, input: { confirmationId: string; answer: string }) => confirmPhoneByCall(farmerByWebDeps(), call, input),
  logTool: (entry: ToolCallLog) => logToolCall({ calls: agentCalls() }, entry),
  recordReport: (report: CallReport) =>
    recordCallReport({ calls: agentCalls(), callers: new DrizzleCallerDirectory(db()), vault: phoneVault(), confirmations: new DrizzlePhoneConfirmationRepo(db()), ids: cryptoIds, clock }, report),
  listCalls: (before: string | null) => listAgentCalls({ identity: staffIdentity, calls: agentCalls(), offers: new DrizzleOfferRepo(db()), limit: config.agent.callsListLimit }, before),
};

/** A farmer on the website (D48 c): registration confirmed by the agent's call, then the cookie. */
const farmerWeb = {
  /** Villages and crops to tap, from the reference data (one statement). */
  choices: () => new DrizzleProfileChoicesRepo(db()).lists(),
  start: (input: StartInput, from: Requester) => startWebRegistration(farmerByWebDeps(), input, from),
  status: (id: string) =>
    webRegistrationStatus({ confirmations: new DrizzlePhoneConfirmationRepo(db()), tokens: farmerTokens(), clock, cookieMaxAgeS: config.farmer.cookieMaxAgeS }, id),
};

/** A missing DATABASE_URL reports the database as unreachable instead of throwing. */
const health = () => {
  let probe: DrizzleHealthProbe | null = null;
  try {
    probe = new DrizzleHealthProbe(db());
  } catch {
    probe = null;
  }
  return checkHealth(probe);
};

export const container = {
  clock,
  ids: cryptoIds,
  logger,
  db,
  priceSource,
  refreshPrices: refreshPricesNow,
  /** For `pnpm prices:freshness`: feed prices since a date, with when each was first seen (D45). */
  priceFreshness: (since: string) => new DrizzlePriceFreshnessRepo(db()).feedPricesFirstSeenSince(since),
  jobs,
  startSession: newSession,
  tapTurn,
  voiceTurn,
  voiceAvailable,
  health,
  crops: () => listCrops(new DrizzleCropCatalog(db())),
  landingPrice,
  landingCompare,
  earlyAccess,
  deliverEarlyAccess: deliverEarlyAccessNow,
  speechToText,
  replySpeech,
  fixedAudio,
  staff,
  agent,
  farmerWeb,
};
