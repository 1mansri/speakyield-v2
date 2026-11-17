import type { IsoDate } from "@/core/domain/dates";
import type { CropInfo, PriceQuote, PriceQuoteRepo, VillageQuote } from "@/core/ports/priceQuoteRepo";
import type { NewSession, SessionRecord, SessionRepo } from "@/core/ports/sessionRepo";
import type { TurnRecord, TurnRepo } from "@/core/ports/turnRepo";
import type { TurnResponse } from "@/core/replies/turnResponse";

/** In-memory fakes for the turn path; they pass the same contract tests as the Drizzle repos. */

export class InMemorySessionRepo implements SessionRepo {
  readonly rows = new Map<string, SessionRecord & { isFirstVisit: boolean; lastSeenAt: number }>();

  constructor(private readonly villageIdsBySlug: Record<string, number>) {}

  async create(s: NewSession): Promise<SessionRecord> {
    if (this.rows.has(s.id)) throw new Error("duplicate session id");
    const villageId = (s.villageSlug && this.villageIdsBySlug[s.villageSlug]) || this.villageIdsBySlug[s.fallbackVillageSlug] || null;
    const record: SessionRecord = { id: s.id, channel: s.channel, villageId, state: {} };
    this.rows.set(s.id, { ...record, isFirstVisit: s.isFirstVisit, lastSeenAt: Date.now() });
    return record;
  }

  async find(id: string): Promise<SessionRecord | null> {
    const row = this.rows.get(id);
    return row ? { id: row.id, channel: row.channel, villageId: row.villageId, state: structuredClone(row.state) } : null;
  }
}

export class InMemoryTurnRepo implements TurnRepo {
  readonly rows: TurnRecord[] = [];

  /** Given the session fake so that recording a turn marks its session seen, as the Drizzle repo does. */
  constructor(private readonly sessions?: InMemorySessionRepo) {}

  async find(sessionId: string, clientTurnId: string): Promise<TurnResponse | null> {
    return this.rows.find((t) => t.sessionId === sessionId && t.clientTurnId === clientTurnId)?.response ?? null;
  }

  async record(turn: TurnRecord): Promise<boolean> {
    if (this.rows.some((t) => t.sessionId === turn.sessionId && t.clientTurnId === turn.clientTurnId)) return false;
    const { sessionState, ...stored } = structuredClone(turn);
    this.rows.push({ ...stored, sessionState });
    const session = this.sessions?.rows.get(turn.sessionId);
    if (session) {
      session.lastSeenAt = Date.now();
      session.state = sessionState;
    }
    return true;
  }
}

export type QuoteCandidate = PriceQuote & { cropSlug: string; villageId: number };

export class InMemoryPriceQuoteRepo implements PriceQuoteRepo {
  constructor(
    private readonly crops: CropInfo[],
    private readonly candidates: QuoteCandidate[],
    /** Village slugs and their ids, for `latestForVillageSlug`. */
    private readonly villageIds: Record<string, number> = {},
  ) {}

  latestForVillageSlug(cropSlug: string, villageSlug: string, asOf: IsoDate) {
    return this.latestForVillage(cropSlug, this.villageIds[villageSlug] ?? null, asOf);
  }

  async latestForVillage(cropSlug: string, villageId: number | null, asOf: IsoDate) {
    const crop = this.crops.find((c) => c.slug === cropSlug);
    if (!crop) return null;
    const best = this.candidates
      .filter((c) => c.cropSlug === cropSlug && c.villageId === villageId && c.priceDate <= asOf)
      .sort(
        (a, b) =>
          b.priceDate.localeCompare(a.priceDate) ||
          a.roadKm - b.roadKm ||
          Number(b.source === "agmarknet") - Number(a.source === "agmarknet"),
      )[0];
    if (!best) return { crop, quote: null };
    const quote: PriceQuote = {
      market: best.market,
      roadKm: best.roadKm,
      priceDate: best.priceDate,
      minPaisePerQtl: best.minPaisePerQtl,
      maxPaisePerQtl: best.maxPaisePerQtl,
      modalPaisePerQtl: best.modalPaisePerQtl,
      source: best.source,
    };
    return { crop, quote };
  }

  async sameDayPricesForVillageSlug(villageSlug: string, since: IsoDate) {
    const villageId = this.villageIds[villageSlug] ?? null;
    const feed = this.candidates.filter((c) => c.villageId === villageId && c.source === "agmarknet" && c.priceDate >= since);
    const cropId = (slug: string) => this.crops.find((c) => c.slug === slug)?.id ?? Number.MAX_SAFE_INTEGER;
    const days = new Map<string, QuoteCandidate[]>();
    for (const c of feed) days.set(`${c.cropSlug}|${c.priceDate}`, [...(days.get(`${c.cropSlug}|${c.priceDate}`) ?? []), c]);
    const busiest = [...days.values()]
      .filter((list) => list.length >= 2)
      .sort((a, b) => b.length - a.length || b[0]!.priceDate.localeCompare(a[0]!.priceDate) || cropId(a[0]!.cropSlug) - cropId(b[0]!.cropSlug))[0];
    const crop = busiest && this.crops.find((c) => c.slug === busiest[0]!.cropSlug);
    if (!busiest || !crop) return null;
    const quotes: PriceQuote[] = [...busiest]
      .sort((a, b) => b.modalPaisePerQtl - a.modalPaisePerQtl || a.roadKm - b.roadKm || a.market.slug.localeCompare(b.market.slug))
      .map((c) => ({
        market: c.market,
        roadKm: c.roadKm,
        priceDate: c.priceDate,
        minPaisePerQtl: c.minPaisePerQtl,
        maxPaisePerQtl: c.maxPaisePerQtl,
        modalPaisePerQtl: c.modalPaisePerQtl,
        source: c.source,
      }));
    return { crop, priceDate: busiest[0]!.priceDate, quotes };
  }

  async latestForEveryVillage(asOfDates: IsoDate[]): Promise<VillageQuote[]> {
    const villageIds = [...new Set(this.candidates.map((c) => c.villageId))].sort((a, b) => a - b);
    const out: VillageQuote[] = [];
    for (const asOf of [...asOfDates].sort()) {
      for (const villageId of villageIds) {
        for (const c of [...this.crops].sort((a, b) => a.id - b.id)) {
          const found = await this.latestForVillage(c.slug, villageId, asOf);
          if (found?.quote) out.push({ asOf, villageId, crop: found.crop, quote: found.quote });
        }
      }
    }
    return out;
  }
}
