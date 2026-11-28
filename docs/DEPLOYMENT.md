# Deployment (Vercel web + Render API)

Secrets go in the Vercel, Render and Supabase dashboards only. Never put them in Git or in chat.

## Order

1. Deploy the API on Render (you need its URL for the web build).
2. Deploy the web app on Vercel (you need its URL for CORS).
3. Set the API `CORS_ORIGIN` to the Vercel URL and redeploy the API.
4. Add both URLs to Supabase Auth settings.
5. Run the smoke test.

## 0. Database migration (before the API goes live)

Run `supabase/migrations/0003_documents_processing_started_at.sql` in Supabase > SQL Editor. It adds one nullable column and is safe to run twice. The API writes this column when a document starts processing, so deploy the API only after this has run.

## 1. Render (API)

Do it by hand (**New** > **Web Service**), not with a Blueprint. Render says free web services need no card. A Blueprint (`render.yaml`) may ask for payment details; this was not confirmed, so if Render asks for a card at any step, stop and use the manual way below.

1. Render dashboard > **New** > **Web Service** > connect GitHub > pick `Zee-hub-496/PortChimera`.
   - Name `portchimera-api`, Region nearest to you, Branch `main`, Root Directory empty.
   - Runtime **Node**. Build command `npm ci`. Start command `npm run start -w @portchimera/api`.
   - Instance type **Free**. If Render asks for a card only for the other types, that is expected.
   - Advanced: Health Check Path `/api/health`.
   - Environment variables: `NODE_VERSION` = `22`, `NODE_ENV` = `production`, `TRUST_PROXY_HOPS` = `1`.
     (`render.yaml` in the repo describes the same service, in case you later want to use a Blueprint.)
2. Add these environment variables (a Blueprint would prompt for them; by hand you type them under **Environment**):
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` (Supabase > Project Settings > API).
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (use `gemini-3.5-flash-lite`).
   - `CORS_ORIGIN`: `https://port-chimera.vercel.app` (the live web app; no trailing slash).
3. `SUPABASE_SERVICE_ROLE_KEY` is optional for now. Leave it out until you apply migration `0004` (see `docs/DAY6_SECURITY_TEST.md`); then add it (Supabase, Project Settings, API Keys, the `service_role` or secret key) BEFORE running the migration. Server only: never in Vercel, never in a `VITE_` variable.
4. Deploy. The API refuses to start in production if `SUPABASE_URL`, `SUPABASE_ANON_KEY` or `CORS_ORIGIN` is missing; the deploy log names the variable.
5. Note the service URL, for example `https://portchimera-api.onrender.com`.

Free instances sleep after inactivity, and the first request can take about a minute.

### Keeping the API awake for judges

Render stops a free service after about 15 minutes without requests, and the next request takes about a minute. Two things reduce this:

1. **The web app wakes the API when any page opens** (`warmUpApi` in `apps/web/src/lib/api.js`). By the time a visitor has read the landing page or typed their password, the API is usually up. A first action in the first seconds can still be slow.
2. **A free uptime monitor keeps it awake. Status: monitor created and shown Up on 2026-11-28 (owner screenshot); URL path, 5-minute interval and the 20-minute wake test not yet confirmed.** Create a free account at uptimerobot.com (no card), add a monitor of type HTTP(s), URL `https://portchimera.onrender.com/api/health`, interval 5 minutes. One always-on free service uses about 744 of the 750 free instance hours in a month, so this fits one service. Keep it running from Dec 1 until judging ends, then delete the monitor.

Supabase free projects can also pause after a period without activity (check Supabase's current rule on your project's home page). Sign in and use the app every few days until judging ends, and check the project is not paused before you submit.

## 2. Vercel (web)

1. Vercel dashboard > **Add New** > **Project** > import `PortChimera`.
2. Set **Root Directory** to `apps/web`. Leave the framework as Vite. `apps/web/vercel.json` adds the SPA rewrite so a refresh on `/shipments` does not 404.
3. Environment Variables (Production and Preview):
   - `VITE_API_URL` = the Render URL (no trailing slash).
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
     These are public by design; the anon key is protected by Row Level Security.
4. Deploy and note the URL, for example `https://portchimera.vercel.app`.

Note: Vercel runs `npm install` at the workspace root when the root directory is `apps/web`, which resolves `@portchimera/core`. If the build cannot find that package, enable **Include source files outside of the Root Directory** in Project Settings > General.

## 3. CORS

Render > `portchimera-api` > **Environment** > set `CORS_ORIGIN` to the exact Vercel origin (scheme and host, no path, no trailing slash). Save; Render redeploys.

CORS accepts a single origin. Vercel preview URLs will be blocked; use the production URL for the demo.

## 4. Supabase Auth

Supabase > Authentication > URL Configuration: set **Site URL** to the Vercel URL and add it under **Redirect URLs**.

## 5. Smoke test

```
node scripts/smoke-test.mjs https://<api>.onrender.com https://<app>.vercel.app
```

Expect five PASS lines. It needs no secrets.

## Client IP and rate limits

The API sets `trust proxy` to `TRUST_PROXY_HOPS` (default 1). Render puts its proxy in front of the service, so one hop is assumed. This is not confirmed against Render's documentation (the docs site could not be fetched on Day 2). To verify after deploy, call `/api/health` 130 times from your machine, then from a phone on mobile data. Only the first client should get 429. If both are limited, or one client can dodge the limit by sending its own `X-Forwarded-For`, change `TRUST_PROXY_HOPS` in Render (try 2, since Render may sit behind Cloudflare).

## 2.0 additions (do these BEFORE merging `feat/portchimera-2.0` into `main`)

No database migration is needed for 2.0. Nothing is renamed: service names, URLs and existing environment variable names stay the same.

1. **Node version on Render (required).** The API now imports TypeScript files, which Node runs directly from version 22.18. In the Render dashboard open the API service, then **Environment**, and set `NODE_VERSION` to `22.18.0` (it is probably `22` now). Render restarts the service. Open https://portchimera.onrender.com/api/health and wait for `"status":"ok"` (the first answer can take about a minute). If the service does not start, set `NODE_VERSION` back to what it was and tell the next session; do not merge.
2. **EIA key (optional).** Register for a free key at https://www.eia.gov/opendata/ and add it in Render as `EIA_API_KEY`. Never put it in Vercel or in any file. Without it Energy Watch says it is not set up and shows no prices.
3. **Gemini.** No change. The Copilot uses the same `GEMINI_API_KEY` and `GEMINI_MODEL`. Check that the model name still exists in your AI Studio account; Google retires model names (the 2.5 family is rerouted from 2026-12-01).
4. **Auto-deploy.** In Render, check that the service deploys on every commit to `main`. If it does not, use **Manual Deploy** after the merge.
5. **The saved news snapshot** lives in the repository (`apps/api/data/news-snapshot.json`), so the deployed API shows it as soon as it starts. A daily GitHub job refreshes it and commits to `main`, which redeploys the API once a day. Before the demo run `npm run snapshot:news` yourself, then commit and push the file.
6. **GitHub Actions.** The CI workflow runs the typecheck, tests and build on every pull request. Wait for it to be green before merging.
7. **After the merge** run the smoke test again (`node scripts/smoke-test.mjs <api-url> <web-url>`), then `docs/E2E_CHECKLIST.md` rows N1 to N20 on the deployed site.

Rate limits added for 2.0: 30 requests a minute per client IP for `/api/intelligence`, 10 a minute for `/api/assistant`, on top of the general limit.

## Is 2.0 live? (the new pages or the Copilot do not work on the deployed site)

The code being on `main` does not mean it is running. Render and Vercel each have to build it. Do these checks in order and stop at the first one that fails. Nothing here needs a key.

1. **Open the API health page:** https://portchimera.onrender.com/api/health (the first answer can take a minute). Read the JSON.
   - It shows `"node":"v22.18.0"` (or newer), a `"commit"` and `"routes":{"intelligence":true,"assistant":true}`: the 2.0 API is running. Go to step 3.
   - It shows only `"status":"ok","service":"portchimera-api"` and nothing else: Render is still running the OLD code. Go to step 2.
   - It does not answer or shows an error page: the service crashed or is still starting. Open the Render service, then **Logs**, and copy the last 30 lines. The usual cause is `NODE_VERSION` below 22.18.
2. **Make Render deploy the latest commit.** Open the Render service, then **Events** (or **Deploys**). Look at which commit is **Live**. It should be the newest one on `main`. If it is older: click **Manual Deploy**, then **Deploy latest commit**, wait until it says **Live**, and repeat step 1. Also open **Settings** and check **Auto-Deploy** is set to **On Commit**; if it is **Off**, every merge needs a manual deploy.
3. **Check the news route exists:** open https://portchimera.onrender.com/api/intelligence/news in the browser. The right answer is `{"error":{"code":"UNAUTHENTICATED"...}}` or similar with HTTP 401, meaning the route exists and wants a sign-in. If it says `NOT_FOUND` / "Route not found", the old code is still running (go to step 2).
4. **Check Vercel built the latest commit.** Open the Vercel project, then **Deployments**. The top **Production** deployment should be **Ready** and show the newest `main` commit. If it says **Error**, open it, open the build log, and copy the first red error. If it is **Ready** but old, click the three dots next to the newest deployment, then **Redeploy**. After it is ready, hard refresh the site with Ctrl+Shift+R.
5. **Check the web app points at the right API.** In Vercel, **Settings**, **Environment Variables**: `VITE_API_URL` must be `https://portchimera.onrender.com` (no trailing path). After changing it, **Redeploy**.
6. **See the real error in the browser.** Open the live site, sign in, open World Monitor, press F12, open the **Network** tab, reload, and click the request named `news`. Note the **Status** (401, 403, 404, 500, 503, or "blocked by CORS") and what **Response** says. A CORS error means `CORS_ORIGIN` on Render is not exactly `https://port-chimera.vercel.app`.

What each answer usually means: **404** on `/api/intelligence/news` = old API code; **503 PROVIDER_UNAVAILABLE** = the API is new and the news source was slow (a saved snapshot should still be shown); **401 on every request after sign-in** = Supabase variables on Render; **CORS error** = `CORS_ORIGIN`; a page that is blank or missing the "Maritime Intelligence" menu = Vercel still serves an old build.

The smoke test also checks this: `node scripts/smoke-test.mjs https://portchimera.onrender.com https://port-chimera.vercel.app` prints FAIL on the line "API runs the 2.0 code" while Render is on old code.
