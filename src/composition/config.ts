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
    state: "Bihar",
    pageSize: 1000,
    timeoutMs: 20_000,
  },
  jobs: {
    appId: "speakyield",
    /** Daily refresh, after markets have reported (IST). */
    pricesRefreshCron: "TZ=Asia/Kolkata 0 19 * * *",
  },
  db: {
    /** Small pool: one function instance serves few concurrent turns. */
    poolMax: 5,
    statementTimeoutMs: 5_000,
  },
} as const;
