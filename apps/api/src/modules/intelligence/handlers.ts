import { AppError } from '../../middleware/errorHandler.js';
import { ProviderError } from './providerHttp.ts';
import { NEWS_TTL_MS, filterEvents } from './newsService.ts';
import type { NewsService } from './newsService.ts';
import type { EnergyService } from './energyService.ts';
import type { ExposureService } from './exposureService.ts';
import { OFFICIAL_SOURCE_LINKS } from './officialLinks.ts';
import type { NewsQuery } from './schemas.ts';
import type { NewsPageResponse } from '@portchimera/core/v2';

// Minimal shapes so handlers can be tested without Express.
interface Req {
  query: unknown;
  params?: Record<string, string | undefined>;
  body?: unknown;
  db?: unknown;
  auth?: { userId: string };
}
interface Res {
  json(body: unknown): unknown;
}

export interface IntelligenceHandlerDeps {
  news: NewsService;
  energy: EnergyService;
  parseNewsQuery: (input: unknown) => NewsQuery;
  exposure: ExposureService;
  parseShipmentId: (input: unknown) => string;
  parseSimulate: (input: unknown) => { eventId: string };
}

/** A provider failure with nothing cached becomes a 503 the client can show, not a 500. */
function unavailable(err: unknown): never {
  if (err instanceof ProviderError) {
    throw new AppError(
      503,
      'PROVIDER_UNAVAILABLE',
      'This data source is not available right now. Try again later.',
    );
  }
  throw err;
}

/** requireAuth always sets req.auth on these routes. This is a second check, never skipped. */
function requireUser(req: Req): string {
  const id = req.auth?.userId;
  if (typeof id !== 'string' || id === '')
    throw new AppError(401, 'UNAUTHENTICATED', 'Sign in required');
  return id;
}

export function intelligenceHandlers({
  news,
  energy,
  parseNewsQuery,
  exposure,
  parseShipmentId,
  parseSimulate,
}: IntelligenceHandlerDeps) {
  return {
    /** GET /api/intelligence/news */
    async news(req: Req, res: Res) {
      const q = parseNewsQuery(req.query);
      const result = await news.getNews({ force: q.refresh }).catch(unavailable);
      const page = filterEvents(result.events, q);
      const data: NewsPageResponse = {
        ...page,
        meta: {
          fetchedAt: result.fetchedAt,
          ageSeconds: result.ageSeconds,
          ttlSeconds: NEWS_TTL_MS / 1000,
          stale: result.stale,
          lastError: result.lastError,
          refreshThrottled: result.refreshThrottled,
          fromSnapshot: result.fromSnapshot,
          refreshing: result.refreshing,
          queriesOk: result.queriesOk,
          queriesFailed: result.queriesFailed,
          dropped: { malformed: result.malformed, irrelevant: result.irrelevant },
          source: 'GDELT DOC 2.0 (news discovery, not real time, not official confirmation)',
          officialLinks: OFFICIAL_SOURCE_LINKS,
        },
      };
      res.json({ data });
    },

    /** GET /api/intelligence/exposure/:shipmentId (read only) */
    async exposure(req: Req, res: Res) {
      const shipmentId = parseShipmentId(req.params?.shipmentId);
      const userId = requireUser(req);
      res.json({ data: await exposure.getExposure(req.db, userId, shipmentId) });
    },

    /** POST /api/intelligence/exposure/:shipmentId/simulate (what-if only, saves nothing) */
    async simulate(req: Req, res: Res) {
      const shipmentId = parseShipmentId(req.params?.shipmentId);
      const { eventId } = parseSimulate(req.body);
      const userId = requireUser(req);
      res.json({ data: await exposure.simulate(req.db, userId, shipmentId, eventId) });
    },

    /** GET /api/intelligence/energy */
    async energy(_req: Req, res: Res) {
      const result = await energy.getEnergy().catch(unavailable);
      res.json({ data: result });
    },
  };
}
