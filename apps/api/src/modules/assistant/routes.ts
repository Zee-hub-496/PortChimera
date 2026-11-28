import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AppError } from '../../middleware/errorHandler.js';
import { makeParser } from '../shipments/schemas.js';
import type { IntelligenceServices } from '../intelligence/routes.ts';
import { assistantHandlers } from './handlers.ts';
import { createGeminiAssistantProvider } from './provider.ts';
import type { AssistantProvider } from './provider.ts';
import { chatBodySchema } from './schemas.ts';
import { createAssistantService } from './service.ts';
import type { AssistantService } from './service.ts';

export interface AssistantRouterOptions {
  env: { GEMINI_API_KEY?: string | undefined; GEMINI_MODEL?: string | undefined };
  logger?: Console;
  /** The same instances the intelligence router uses, so the caches are shared. */
  services: IntelligenceServices;
  /** Tests inject these; production builds them from the environment. */
  provider?: AssistantProvider | null;
  assistant?: AssistantService;
  rateLimitMax?: number;
}

/** Routes under /api/assistant. The caller (app.js) puts requireAuth in front of them. */
export function assistantRouter({
  env,
  logger = console,
  services,
  provider,
  assistant,
  rateLimitMax = 10,
}: AssistantRouterOptions) {
  const model =
    provider !== undefined
      ? provider
      : env.GEMINI_API_KEY && env.GEMINI_MODEL
        ? createGeminiAssistantProvider({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL })
        : null;
  const service =
    assistant ??
    createAssistantService({
      provider: model,
      news: services.news,
      energy: services.energy,
      exposure: services.exposure,
      logger,
    });
  const h = assistantHandlers({
    assistant: service,
    parseChat: makeParser(chatBodySchema, AppError),
  });
  const router = Router();
  // Each question is a call to a free AI quota, so this limit is stricter than the others.
  router.use(
    rateLimit({
      windowMs: 60_000,
      limit: rateLimitMax,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMITED', message: 'Too many questions, wait a minute' } },
    }),
  );
  router.get('/status', h.status);
  router.post('/chat', h.chat);
  return router;
}
