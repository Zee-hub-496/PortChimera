import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requireAuth } from './middleware/requireAuth.js';
import { mountProtectedRoutes } from './protectedRoutes.js';
import { authRouter } from './modules/auth/routes.js';
import { shipmentsRouter } from './modules/shipments/routes.js';
import { portsRouter } from './modules/ports/routes.js';
import { routesRouter } from './modules/routes/routes.js';
import { scenariosRouter } from './modules/scenarios/routes.js';
import { documentsRouter, shipmentDocumentsRouter } from './modules/documents/routes.js';
import { discrepanciesRouter, shipmentCrossCheckRouter } from './modules/crosscheck/routes.js';
// New 2.0 modules are TypeScript and need Node 22.18 or later (native type stripping).
import { createIntelligenceServices, intelligenceRouter } from './modules/intelligence/routes.ts';
import { assistantRouter } from './modules/assistant/routes.ts';

/**
 * Builds the Express app without starting a server. Keeping "build" separate from "listen"
 * lets tests call the app directly with no network port.
 *
 * Response contract used everywhere: success -> { data }, failure -> { error: { code, message } }.
 *
 * @param {ReturnType<import('./config/env.js').loadEnv>} env
 * @param {object} [deps]
 * @param {number} [deps.rateLimitMax] requests per minute per client IP on /api (tests lower it)
 * @param {{verifyToken: Function, createDb: Function} | null} [deps.auth] how to check sign-ins
 *   and build per-user database clients. When it is missing, NO protected routes are mounted
 *   (the app cannot accidentally serve them without a sign-in check).
 */
export function createApp(env, { logger = console, auth = null, rateLimitMax = 120 } = {}) {
  const app = express();

  // Behind Render (and Vercel rewrites) the socket address is the proxy, so without this every
  // user would share one rate-limit bucket. Trust exactly N hops, never `true`, so a client
  // cannot choose its own IP by sending an X-Forwarded-For header.
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));

  // Basic abuse protection. Upload and AI routes add a stricter limit of their own.
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: rateLimitMax,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down' } },
    }),
  );

  // Health check, also used to see what is deployed: the Node version (2.0 needs 22.18 or newer),
  // the git commit when the host provides it (Render sets RENDER_GIT_COMMIT), and which 2.0 route
  // groups are mounted. Nothing secret: the repository is public and these are not credentials.
  app.get('/api/health', (_req, res) => {
    res.json({
      data: {
        status: 'ok',
        service: 'portchimera-api',
        node: process.version,
        commit: (process.env.RENDER_GIT_COMMIT ?? '').slice(0, 7) || null,
        routes: { intelligence: Boolean(auth), assistant: Boolean(auth) },
      },
    });
  });

  // Everything below this point requires a valid sign-in. Add each new module's router here,
  // behind `protect`, never above it.
  if (auth) {
    const protect = requireAuth({ ...auth, logger });
    // One set of news, energy and exposure services, shared by the intelligence routes and the Copilot.
    const intelligenceServices = createIntelligenceServices({ env, logger });
    // Read by server.js to start the automatic refresh. Not used by any route.
    app.locals.intelligenceServices = intelligenceServices;
    mountProtectedRoutes(app, protect, {
      auth: authRouter,
      shipments: shipmentsRouter,
      ports: portsRouter,
      routes: routesRouter,
      scenarios: () => scenariosRouter({ logger }),
      shipmentDocuments: () => shipmentDocumentsRouter({ env, logger }),
      documents: () => documentsRouter({ env, logger }),
      shipmentCrossCheck: () => shipmentCrossCheckRouter({ logger }),
      discrepancies: () => discrepanciesRouter({ logger }),
      intelligence: () => intelligenceRouter({ env, logger, services: intelligenceServices }),
      assistant: () => assistantRouter({ env, logger, services: intelligenceServices }),
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return app;
}
