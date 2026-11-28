import { readFileSync } from 'node:fs';
import { Router } from 'express';
import * as core from '@portchimera/core';
import rateLimit from 'express-rate-limit';
import { AppError } from '../../middleware/errorHandler.js';
import { makeParser } from '../shipments/schemas.js';
import { createEnergyService } from './energyService.ts';
import { intelligenceHandlers } from './handlers.ts';
import { createNewsService } from './newsService.ts';
import { loadNewsSnapshot } from './snapshot.ts';
import type { NewsService, NewsSnapshot } from './newsService.ts';
import type { EnergyService } from './energyService.ts';
import type { FetchLike } from './providerHttp.ts';
import { createExposureService } from './exposureService.ts';
import type { ExposureService } from './exposureService.ts';
import { newsQuerySchema, shipmentIdSchema, simulateExposureSchema } from './schemas.ts';

export interface IntelligenceRouterOptions {
  env: { EIA_API_KEY?: string | undefined };
  logger?: Console;
  /** Tests inject fakes; production builds the real services. */
  news?: NewsService;
  energy?: EnergyService;
  exposure?: ExposureService;
  fetchImpl?: FetchLike;
  rateLimitMax?: number;
  /** Saved news shown when the live search is slow. Undefined: read apps/api/data/news-snapshot.json. */
  snapshot?: NewsSnapshot | null | undefined;
}

/** The snapshot file is optional. A missing or damaged file just means there is no fallback. */
function readSnapshotFile(logger: Pick<Console, 'warn'>): NewsSnapshot | null {
  try {
    const text = readFileSync(new URL('../../../data/news-snapshot.json', import.meta.url), 'utf8');
    const snapshot = loadNewsSnapshot(text);
    if (snapshot === null) logger.warn('news_snapshot_unusable');
    return snapshot;
  } catch {
    return null;
  }
}

/** Routes under /api/intelligence. The caller (app.js) puts requireAuth in front of them. */
export function intelligenceRouter({
  env,
  logger = console,
  news,
  energy,
  exposure,
  fetchImpl,
  rateLimitMax = 30,
  snapshot,
}: IntelligenceRouterOptions) {
  const doFetch: FetchLike = fetchImpl ?? ((url, init) => fetch(url, init));
  const newsService =
    news ??
    createNewsService({
      fetchImpl: doFetch,
      logger,
      snapshot: snapshot === undefined ? readSnapshotFile(logger) : snapshot,
    });
  const h = intelligenceHandlers({
    news: newsService,
    energy: energy ?? createEnergyService({ apiKey: env.EIA_API_KEY, fetchImpl: doFetch, logger }),
    parseNewsQuery: makeParser(newsQuerySchema, AppError),
    exposure:
      exposure ?? createExposureService({ news: newsService, engine: core as never, logger }),
    parseShipmentId: makeParser(shipmentIdSchema, AppError),
    parseSimulate: makeParser(simulateExposureSchema, AppError),
  });
  const router = Router();
  // These routes can trigger calls to free external APIs, so they get a stricter limit than /api.
  router.use(
    rateLimit({
      windowMs: 60_000,
      limit: rateLimitMax,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down' } },
    }),
  );
  router.get('/news', h.news);
  router.get('/energy', h.energy);
  router.get('/exposure/:shipmentId', h.exposure);
  router.post('/exposure/:shipmentId/simulate', h.simulate);
  return router;
}
