import {
  GDELT_TOPIC_QUERIES,
  buildGdeltUrl,
  dedupe,
  parseGdeltArticles,
} from '@portchimera/core/v2';
import type { DisruptionEvent } from '@portchimera/core/v2';
import { ProviderError, defaultSleep, fetchJson } from './providerHttp.ts';
import type { FetchLike } from './providerHttp.ts';

/** Wraps a fetch so that two calls never start closer together than `gapMs`. */
export function spaced(
  fetchImpl: FetchLike,
  now: () => number,
  sleep: (ms: number) => Promise<void>,
  gapMs: number,
): FetchLike {
  let next = 0;
  return async (url, init) => {
    const wait = next - now();
    if (wait > 0) await sleep(wait);
    next = now() + gapMs;
    return fetchImpl(url, init);
  };
}

export const NEWS_TTL_MS = 15 * 60 * 1000;
/** A manual refresh inside this window is answered from the cache, so a user cannot hammer GDELT. */
export const NEWS_MIN_REFRESH_MS = 60 * 1000;
const MAX_EVENTS = 300;
/**
 * GDELT asks for at most one request every 5 seconds. Measured in practice (2026-11-28): answers
 * take 12 to 15 seconds and requests only 5 seconds apart were often refused, so use a wider gap.
 */
export const GDELT_MIN_GAP_MS = 10_000;

export interface NewsSnapshot {
  readonly events: readonly DisruptionEvent[];
  readonly fetchedAt: string;
  readonly queriesOk: number;
  readonly queriesFailed: number;
  readonly malformed: number;
  readonly irrelevant: number;
}

export interface NewsResult extends NewsSnapshot {
  /** True when the data is older than the cache lifetime because a refresh failed. */
  readonly stale: boolean;
  readonly ageSeconds: number;
  /** Set when a refresh failed and older data is shown. A short code, never a URL. */
  readonly lastError: string | null;
  readonly refreshThrottled: boolean;
  /** The data is the saved snapshot shipped with the app, not a live search result. */
  readonly fromSnapshot: boolean;
  /** A refresh from the provider is running in the background right now. */
  readonly refreshing: boolean;
}

export interface NewsServiceDeps {
  fetchImpl: FetchLike;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  ttlMs?: number;
  timeoutMs?: number;
  retries?: number;
  /** Minimum time between two provider requests. Tests set 0. */
  requestGapMs?: number;
  logger?: { warn(...a: unknown[]): void };
  queries?: readonly string[];
  /** Saved real results used until (or instead of) a live search. Null or missing: none. */
  snapshot?: NewsSnapshot | null | undefined;
}

export interface NewsService {
  getNews(opts?: { force?: boolean }): Promise<NewsResult>;
  /** Resolves when no background refresh is running. Used by tests. */
  settled(): Promise<void>;
}

const time = (e: DisruptionEvent): number =>
  e.publishedAt === null ? 0 : Date.parse(e.publishedAt);

/** Newest first; undated last. Official-source items win ties so duplicates keep the official one. */
export function sortEvents(events: readonly DisruptionEvent[]): DisruptionEvent[] {
  return [...events].sort((a, b) => {
    const d = time(b) - time(a);
    if (d !== 0) return d;
    return (
      Number(b.sourceClass === 'OFFICIAL_SOURCE') - Number(a.sourceClass === 'OFFICIAL_SOURCE')
    );
  });
}

export function createNewsService(deps: NewsServiceDeps): NewsService {
  const now = deps.now ?? Date.now;
  const ttl = deps.ttlMs ?? NEWS_TTL_MS;
  const logger = deps.logger ?? console;
  const queries = deps.queries ?? GDELT_TOPIC_QUERIES;
  const sleep = deps.sleep ?? defaultSleep;
  const http = {
    fetchImpl: spaced(deps.fetchImpl, now, sleep, deps.requestGapMs ?? GDELT_MIN_GAP_MS),
    // GDELT searches can be slow, so give each one time before giving up.
    timeoutMs: deps.timeoutMs ?? 40_000,
    retries: deps.retries ?? 1,
    backoffMs: 500,
    maxBytes: 2_000_000,
    sleep,
  };

  let cache: { snapshot: NewsSnapshot; at: number } | null = null;
  const saved =
    deps.snapshot === undefined || deps.snapshot === null
      ? null
      : { snapshot: deps.snapshot, at: Date.parse(deps.snapshot.fetchedAt) };
  let inFlight: Promise<void> | null = null;
  /** After a failed refresh, wait before asking the providers again. */
  let failure: { at: number; code: string } | null = null;

  async function fetchAll(): Promise<NewsSnapshot | { error: string }> {
    const retrievedAt = new Date(now()).toISOString();
    const all: DisruptionEvent[] = [];
    let ok = 0;
    let failed = 0;
    let malformed = 0;
    let irrelevant = 0;
    let lastCode = 'UNAVAILABLE';
    // One request at a time: gentle on a free public API.
    for (const q of queries) {
      try {
        const payload = await fetchJson(buildGdeltUrl(q, { timespan: '3d' }), http);
        const parsed = parseGdeltArticles(payload, retrievedAt);
        if (parsed.malformed < 0)
          throw new ProviderError('BAD_PAYLOAD', 'Unexpected response shape');
        all.push(...parsed.events);
        malformed += parsed.malformed;
        irrelevant += parsed.irrelevant;
        ok += 1;
      } catch (err) {
        failed += 1;
        lastCode = err instanceof ProviderError ? err.code : 'UNAVAILABLE';
        logger.warn('news_query_failed', {
          code: lastCode,
          status: err instanceof ProviderError ? err.status : null,
        });
      }
    }
    if (ok === 0) return { error: lastCode };
    const events = dedupe(sortEvents(all)).slice(0, MAX_EVENTS);
    return {
      events,
      fetchedAt: retrievedAt,
      queriesOk: ok,
      queriesFailed: failed,
      malformed,
      irrelevant,
    };
  }

  /** Starts a refresh unless one is running. Never rejects; the outcome lands in cache/failure. */
  function startRefresh(): Promise<void> {
    inFlight ??= fetchAll()
      .then((result) => {
        if ('error' in result) {
          failure = { at: now(), code: result.error };
        } else {
          failure = null;
          cache = { snapshot: result, at: Date.parse(result.fetchedAt) };
        }
      })
      .catch((err: unknown) => {
        failure = { at: now(), code: 'UNAVAILABLE' };
        logger.warn('news_refresh_crashed', { name: err instanceof Error ? err.name : 'Error' });
      })
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  }

  return {
    settled: async () => {
      while (inFlight !== null) await inFlight;
    },

    async getNews({ force = false } = {}) {
      const t = now();
      const view = (
        entry: { snapshot: NewsSnapshot; at: number },
        extra: { stale?: boolean; throttled?: boolean; fromSnapshot?: boolean },
      ): NewsResult => ({
        ...entry.snapshot,
        stale: extra.stale ?? false,
        lastError: failure?.code ?? null,
        refreshThrottled: extra.throttled ?? false,
        fromSnapshot: extra.fromSnapshot ?? false,
        refreshing: inFlight !== null,
        ageSeconds: Math.max(0, Math.round((t - entry.at) / 1000)),
      });
      const canAsk = failure === null || t - failure.at >= NEWS_MIN_REFRESH_MS;

      if (cache !== null) {
        const age = t - cache.at;
        if (age < ttl && !force) return view(cache, {});
        if (force && age < NEWS_MIN_REFRESH_MS) return view(cache, { throttled: true });
      }

      // The best thing we can show right now: live cache first, then the saved snapshot.
      const have = (): NewsResult | null =>
        cache !== null
          ? view(cache, { stale: now() - cache.at >= ttl })
          : saved !== null
            ? view(saved, { stale: true, fromSnapshot: true })
            : null;

      if (force) {
        // The user asked for fresh data, so wait for it.
        if (canAsk) await startRefresh();
        if (cache !== null && failure === null) return view(cache, {});
        const fallback = have();
        if (fallback !== null) return fallback;
        throw new ProviderError('NETWORK', 'No maritime news is available right now');
      }

      // Normal request: answer at once from what we have and refresh in the background.
      const instant = have();
      if (instant !== null) {
        if (canAsk) void startRefresh();
        return { ...instant, refreshing: inFlight !== null };
      }

      // Nothing to show yet: wait for the first live result.
      if (!canAsk) throw new ProviderError('NETWORK', 'No maritime news is available right now');
      await startRefresh();
      if (cache !== null) return view(cache, {});
      throw new ProviderError(
        failure?.code === 'TIMEOUT' ? 'TIMEOUT' : 'NETWORK',
        'No maritime news is available right now',
      );
    },
  };
}

// ---------- filtering and paging (pure) ----------

export interface NewsFilter {
  q?: string | undefined;
  region?: string | undefined;
  category?: string | undefined;
  sourceClass?: string | undefined;
  page: number;
  pageSize: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function filterEvents(
  events: readonly DisruptionEvent[],
  f: NewsFilter,
): Page<DisruptionEvent> {
  const terms = (f.q ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t !== '');
  const matched = events.filter((e) => {
    if (f.region !== undefined && !e.regionIds.includes(f.region)) return false;
    if (f.category !== undefined && e.category !== f.category) return false;
    if (f.sourceClass !== undefined && e.sourceClass !== f.sourceClass) return false;
    if (terms.length === 0) return true;
    const hay = `${e.headline} ${e.source} ${e.region ?? ''}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
  const totalPages = Math.max(1, Math.ceil(matched.length / f.pageSize));
  const page = Math.min(Math.max(1, f.page), totalPages);
  const start = (page - 1) * f.pageSize;
  return {
    items: matched.slice(start, start + f.pageSize),
    total: matched.length,
    page,
    pageSize: f.pageSize,
    totalPages,
  };
}
