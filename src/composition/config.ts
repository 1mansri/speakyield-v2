/**
 * Constants that are not secrets or per-deployment addresses (docs/06 rule 1, D28).
 * Change them here, not through environment variables.
 */
export const config = {
  /** Village used when the link and the phone carry none (docs/01: Malti first). */
  defaultVillageSlug: "malti",
  /** A price older than this is spoken and shown as old (docs/03). */
  staleAfterDays: 3,
  /**
   * The primary address of the public site (docs/12 §2): canonical links, the sitemap and structured
   * data use it. speakyield.tech redirects to www on Vercel (checked 16 Nov 2026). A constant, not
   * a variable, so the standby copy still points search engines here.
   */
  site: {
    primaryUrl: "https://www.speakyield.tech",
  },
  landing: {
    /**
     * The crop whose real price the landing page shows (docs/10 section 6), for the default village.
     * Cauliflower: a Malti interviewee's crop, and the one the markets linked to Malti report most often
     * (eval/price-coverage.md, 9-15 Nov 2026); parwal is rarely in the feed.
     */
    liveCropSlug: "phool-gobhi",
    /**
     * The page waits this long for the database, then says the price could not be loaded. Both live
     * sections stream behind Suspense, so the wait never holds up the rest of the page. 2.5 s was too
     * short for a cold first request (Neon waking plus a new TLS connection: 1.4 s warm-ish, more
     * when suspended; 16 Nov 2026), so it matches the database statement timeout instead.
     */
    livePriceTimeoutMs: 5_000,
    /**
     * The landing page's mandi comparison looks this many days back for the day on which the most
     * nearby mandis reported the same crop (D46). Bihar's mandis report on only some days, so a
     * shorter window often finds no two on one day (17 Nov 2026: two on 12 Nov, three on 6 Nov).
     */
    compareWindowDays: 14,
  },
  /**
   * The landing page's early-access form (D44): each request is saved, then a job emails it to the
   * team. In one clock hour a sender may send `perSenderPerHour` requests and everyone together
   * `perHourAll`; a form sent faster than `minFillMs` after it appeared is taken for a script and dropped.
   */
  earlyAccess: {
    to: "support@speakyield.tech",
    from: "SpeakYield <support@speakyield.tech>",
    timeoutMs: 8_000,
    perSenderPerHour: 5,
    perHourAll: 100,
    minFillMs: 2_500,
    /** Emails sent per job run, and attempts before a request is left for a person to look at. */
    batch: 20,
    maxAttempts: 8,
  },
  /**
   * The staff side: buyers, delivery partners and admins, signed in with Clerk (D48, docs/07 B1).
   * Clerk's pages live at these paths; after signing in or up, everyone lands on `/join`, which
   * sends them to their role's page or asks which role they are.
   */
  staff: {
    signInPath: "/sign-in",
    signUpPath: "/sign-up",
    afterAuthPath: "/join",
    afterSignOutPath: "/",
    /** How many profiles of each kind the admin's approval list shows. */
    listLimit: 50,
  },
  session: {
    cookieName: "sy_session",
    maxAgeSeconds: 60 * 60 * 24 * 180,
  },
  agmarknet: {
    baseUrl: "https://api.data.gov.in/resource",
    /** "Current Daily Price of Various Commodities from Various Markets (Mandi)" (docs/02). */
    dailyResourceId: "9ef84268-d588-465a-a308-a864a43d0070",
    /**
     * "Variety-wise Daily Market Prices Data of Commodity": the same feed with history, filterable
     * by date. The daily resource above holds today's rows only (checked 15 Nov 2026).
     */
    historyResourceId: "35985678-0d79-46b4-9ed6-6f13308a1d24",
    state: "Bihar",
    pageSize: 1000,
    timeoutMs: 20_000,
    maxPages: 20,
    /** Today and the two days before: late reports arrive the next day; the upsert makes repeats harmless. */
    refreshDays: 3,
    /**
     * The hourly read during market hours reads today only: Bihar markets upload through the day,
     * "latest by 5 pm" by Agmarknet's rule, some later (docs/research/same-day-prices.md, D45).
     */
    hourlyDays: 1,
    /** Upper bound for a one-off backfill (`pnpm prices:refresh --days N`). */
    maxRefreshDays: 90,
    /**
     * Feed dates read at once. Each date is two requests; three at a time hit HTTP 429 on 10 of 60
     * dates in a backfill (15 Nov 2026), one at a time did not.
     */
    readConcurrency: 1,
  },
  jobs: {
    appId: "speakyield",
    /** Daily refresh, after markets have reported (IST). */
    pricesRefreshCron: "TZ=Asia/Kolkata 0 19 * * *",
    /**
     * Today's prices read every hour from 09:30 to 21:30 IST, so a farmer hears a price soon after
     * the mandi uploads it, and each price's first-seen time measures how late the feed is (D45).
     * At half past, so it never overlaps the evening refresh at 19:00 on the rate-limited feed.
     */
    pricesHourlyCron: "TZ=Asia/Kolkata 30 9-21 * * *",
    /** Early-access emails go out within ten minutes of the form being sent (D44). */
    earlyAccessCron: "*/10 * * * *",
    /** Buyer offers past their time are marked expired (housekeeping, B2). */
    offersExpireCron: "*/15 * * * *",
    /**
     * After the refresh, price sentences are spoken ahead for today and tomorrow: the refresh runs in
     * the evening, so tomorrow's farmers hear the same prices as "कल" until the next one.
     */
    priceSpeechDays: 2,
    /** Sentences synthesised at once (at most 3 villages × 7 crops × 2 days, fewer once deduplicated). */
    priceSpeechConcurrency: 2,
    /** A background job can wait longer than a farmer's turn (4 s) for the vendor and the upload. */
    priceSpeechTimeoutMs: 20_000,
  },
  sarvam: {
    baseUrl: "https://api.sarvam.ai",
    stt: {
      /** Current default model (docs.sarvam.ai, checked 15 Nov 2026). */
      model: "saaras:v4",
      mode: "transcribe",
      languageCode: "hi-IN",
      /** docs/02: STT 6 s budget, then the tap path. */
      timeoutMs: 6_000,
    },
    tts: {
      /**
       * bulbul:v4-flash, Sarvam's newest model (D43): "aparna_hi_customer" is the docs' first choice
       * for Hindi customer care (female, warm), replacing bulbul:v3 "ishita", which the team found
       * stiff (docs.sarvam.ai text-to-speech best practices, read 16 Nov 2026). v4-flash takes the
       * same request fields used here (pace 0.5-2.0, aac, 16 kHz) and costs a third of v3.
       */
      model: "bulbul:v4-flash",
      speaker: "aparna_hi_customer",
      /** A little slower than normal for first-time listeners; to be tuned with Samastipur farmers. */
      pace: 0.9,
      /** AAC at 16 kHz: about 9 KB per spoken second, inside the 80 KB reply budget (docs/12 §5). */
      sampleRateHz: 16_000,
      codec: "aac",
      /** docs/02: TTS 4 s budget; past it the card shows without audio and a replay button. */
      timeoutMs: 4_000,
    },
  },
  audio: {
    /** Blob store folders: reply speech by hash, and the first-visit story. */
    ttsPrefix: "tts",
    storyPrefix: "story",
    putTimeoutMs: 4_000,
    /** The whole speech step of a turn; past it the card goes without audio (docs/02: TTS 4 s). */
    speechBudgetMs: 5_000,
    /**
     * The story is read a little faster than replies so the docs/03 draft fits its 25-second ceiling
     * (at 0.9 it ran 30.5 s); its MP3 is 32 kbps so audio and drawings stay within 150 KB.
     */
    storyPace: 1.1,
    storyBitrateKbps: 32,
    /**
     * The farmer's lines in the story are spoken by a man's conversational voice, so the farmer and
     * the phone are two characters (D43). Same model as the replies; Sarvam's v3 Hindi male pick
     * "ashutosh" in its v4-flash conversational form.
     */
    storyFarmerSpeaker: "ashutosh_hi_conversational",
    /** The crop lexicon is re-read from the database this often (aliases change only on seed). */
    lexiconTtlMs: 10 * 60 * 1000,
  },
  /** Upload limits for one spoken turn (docs/04, docs/06): checked before any vendor call. */
  voiceTurn: {
    maxBytes: 1_000_000,
    maxDurationMs: 15_000,
    /** Clips are timed on the phone; allow for the recorder stopping a little after the cap. */
    durationGraceMs: 1_000,
  },
  db: {
    /** Small pool: one function instance serves few concurrent turns. */
    poolMax: 5,
    statementTimeoutMs: 5_000,
  },
  /**
   * The Sarvam phone agent (D49, docs/07 B3). Sarvam's docs read on 21 Nov 2026 are recorded in
   * agent/sarvam/README.md.
   */
  agent: {
    /** Voice Agents API (outbound calls), not the speech API. */
    baseUrl: "https://apps.sarvam.ai",
    /**
     * The organisation, workspace, agent (app) and number ids (not secrets, D49 g), from Sarvam's
     * dashboard on 22 Nov 2026 (number on our own Plivo account). Null would make the website say the
     * confirmation call cannot be placed.
     */
    ids: {
      orgId: "01a057bc-c1ef-79e3-a116-b16edf174c90",
      workspaceId: "01a057bc-c1f6-70e9-a8c6-2b848de47c39",
      appId: "SpeakYield-f6cd3d51-3347",
      /** The committed version outbound calls use; keep it the same as the inbound deployment's. */
      appVersion: 9,
      connectionId: "Plivo-Speak-63eed573-4cf2",
      agentPhoneNumber: "+918064343172",
    } as null | {
      orgId: string;
      workspaceId: string;
      appId: string;
      appVersion: number;
      connectionId: string;
      agentPhoneNumber: string;
    },
    /** Sarvam's published egress addresses (/build/tools/https-tool), logged when a tool call comes from elsewhere. */
    egressIps: ["4.213.167.70", "35.154.84.150"],
    /** What a tool should take (D49 f); a slower answer is logged. Past the hard limit it gives its failure line. */
    toolBudgetMs: 1_500,
    toolTimeoutMs: 4_000,
    toolBodyMaxBytes: 8_192,
    /** Tool calls per minute: for one caller's number, and for everyone (docs/06 Part B). */
    toolCallsPerCallerPerMinute: 30,
    toolCallsPerMinute: 600,
    outboundTimeoutMs: 6_000,
    /** A buyer's spoken change is read back and must be confirmed within this time (D49 b). */
    offerConfirmTtlMs: 5 * 60_000,
    /** The largest offer change by call at once: 20% (D49 b). */
    maxChangeBps: 2_000,
    /** A website farmer's number must be confirmed on the agent's call within this time. */
    phoneConfirmTtlMs: 5 * 60_000,
    /** Confirmation calls to one number per hour, and all outbound calls per day (docs/06 Part B: spend). */
    confirmCallsPerNumberPerHour: 3,
    /** Registrations one sender (by address) may start per hour, so one sender cannot use up the day's calls. */
    confirmCallsPerSenderPerHour: 6,
    outboundCallsPerDay: 100,
    /** Transcripts and tool replies are kept this long (docs/04 Part B); consents are kept. */
    transcriptKeepDays: 30,
    purgeCron: "TZ=Asia/Kolkata 30 3 * * *",
    /** Calls the admin's list shows at once. */
    callsListLimit: 50,
    webhookPath: "/api/v1/agent/webhooks/sarvam",
    outboundWebhookPath: "/api/v1/agent/webhooks/sarvam-outbound",
  },
  /** A website farmer's cookie, set after the agent's confirmation call (D48 c). */
  farmer: {
    cookieName: "sy_farmer",
    /** Holds the registration's id, so only the browser that asked can collect the farmer cookie. */
    registrationCookieName: "sy_farmer_reg",
    cookieMaxAgeS: 60 * 60 * 24 * 180,
  },
} as const;
