/**
 * Constants that are not secrets or per-deployment addresses (docs/06 rule 1, D28).
 * Change them here, not through environment variables.
 */
export const config = {
  /** Village used when the link and the phone carry none (docs/01: Malti first). */
  defaultVillageSlug: "malti",
  /** A price older than this is spoken and shown as old (docs/03). */
  staleAfterDays: 3,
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
  },
  db: {
    /** Small pool: one function instance serves few concurrent turns. */
    poolMax: 5,
    statementTimeoutMs: 5_000,
  },
} as const;
