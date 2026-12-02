# PortChimera

A shipment decision-support tool: it checks customs documents, watches the sea routes they depend on, and explains the result. Built with Kiro for **Kiroween 2026 (Frankenstein category)**. Started on 2026-11-17.

**AI suggests. Deterministic rules verify. Humans approve. A\* adapts.**

## The problem

A shipment travels with an invoice, a packing list and a certificate of origin. They are written by different people and often disagree: a weight that differs by 150 kg, a country spelled two ways, a total that leaves out freight. Someone has to find those differences by reading three documents side by side. And while the goods are at sea, the route can stop making sense: a port strikes, a strait is closed, a ship is attacked. Someone has to notice, work out whether it touches this shipment, and decide what to do.

## Who it is for

Small importers, exporters, freight forwarders and customs brokers' assistants who check shipping paperwork and follow their shipments by hand. It works on demo data and is not a customs system.

## The Frankenstein concept

Four kinds of technology that normally live apart are stitched into one workflow:

1. **AI (Gemini)** reads the documents. Its output is only a suggestion, shown next to the quote it came from, and a person approves it.
2. **Deterministic code** compares the approved values and decides what is a possible inconsistency. The same inputs always give the same result. No AI is used in the comparison.
3. **A\* search** picks the fastest, cheapest or lowest-risk route over a graph of ports and lanes, and plans again when a port or lane is closed.
4. **Outside reports** (shipping news and oil prices) are matched to a shipment's route by geometry and fixed rules. An AI assistant, the Chimera Copilot, can explain the result, but it can only read: it cannot approve, change or clear anything.

## What it does

| Area                     | What it does                                                                                                                                                                                                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accounts and shipments   | Supabase sign-in. Each user sees only their own data (Row Level Security plus ownership checks in the API).                                                                                                                                                                                                       |
| Documents and AI reading | Upload PDF, JPEG or PNG (5 MB). Gemini extracts fields. Evidence quote per value. A person edits and approves.                                                                                                                                                                                                    |
| Cross-check              | Compares weights, values, parties, goods, dates and countries. Handles country aliases, `1.234` vs `1,234`, split product lines, and invoice freight and tax. A warning shows when approvals changed after the last run.                                                                                          |
| Routing and crisis       | A\* over 20 seeded ports and 30 two-way lanes (60 directed edges), with fastest, cheapest and lowest-risk objectives. Closing a port or lane ("What if?") re-plans the route. Scenarios are saved per user.                                                                                                       |
| Crisis monitor           | Checks every saved crisis against all your shipments and shows which are affected, the new route, and the extra time, cost and risk. Says so plainly when no shipment is affected.                                                                                                                                |
| World Monitor            | Shipping-related news found through GDELT, sorted into eight categories, with source type ("media report, not confirmed" unless the link is on an official domain), search, filters, paging and a note on how old the data is. UKMTO, MARAD and IMO are shown as links.                                           |
| Energy Watch             | Brent crude spot price from the U.S. EIA with daily and weekly change and a price chart. Needs a free `EIA_API_KEY`; without it the page says so and shows no numbers. It is a market benchmark, not a freight rate or an insurance cost.                                                                         |
| Shipment Exposure        | Compares recent reports with a shipment's fastest route (hand-drawn sea lanes, passages and ports). Results: no known exposure, regional match, route exposure, or official closure on the route, each with what is verified and what is uncertain. A what-if button runs the crisis simulator and saves nothing. |
| Chimera Copilot          | A floating, read-only assistant (Gemini). It answers from a small summary of the user's own shipment, approved document values, findings, news and oil price, and cites its sources. Links come from the server, not from the model.                                                                              |
| Alerts, Documents, Map   | Alerts lists every cross-check finding across your shipments (not news). Documents lists every uploaded file. Both have search, filters and pagination. Global Map shows the 20 seeded ports and the main chokepoints.                                                                                            |
| Shipment page            | Five tabs: Overview, Documents, Cross-check, Route and Intelligence. The Intelligence tab runs the exposure check for that one shipment.                                                                                                                                                                          |
| Dashboard                | Your shipment counts by status, the latest maritime reports, the Brent price and quick actions. Each card loads and fails on its own, so slow news never blocks your numbers.                                                                                                                                     |
| Audit log                | Each state-changing action writes an entry that the user cannot edit or delete.                                                                                                                                                                                                                                   |

## The workflow

1. Create a shipment (number, origin port, destination port).
2. Upload the three documents. File type is checked from the file content, not the name.
3. Gemini reads each one. Every value shows the quote it came from. A value whose quote does not contain it is flagged.
4. A person fixes any wrong value and approves the document.
5. Run the cross-check. Findings carry a severity and the values from each document. A person accepts, resolves or dismisses each one.
6. The shipment status follows from this: Submitted, AI processing, Requires review, AI pre-cleared. "AI pre-cleared" is an internal label, not a customs decision.
7. Open the Route tab, compare routes, then close a port or lane ("What if?") and see the re-route with the estimated change in time, freight cost and risk.
8. Open Shipment Exposure to see whether recent reports touch the route. If you want to test a closure, you start the simulation yourself. Nothing is rerouted automatically.
9. Ask the Chimera Copilot to explain a finding, the route risk or what is happening at sea. It tells you how fresh its news is and which sources it used.

## Where to find things in the app

The sidebar has five groups:

| Group                 | Pages                                          |
| --------------------- | ---------------------------------------------- |
| Overview              | Dashboard                                      |
| Trade operations      | Shipments, Documents                           |
| Maritime Intelligence | World Monitor, Energy Watch, Shipment Exposure |
| Routing               | Global Map, Crisis monitor                     |
| System                | Alerts, Settings                               |

The Chimera Copilot button sits at the bottom right of every signed-in page. The top bar has breadcrumbs, a search palette (Ctrl K), the theme switch and the account menu. The public landing page explains each part with original animated illustrations, and the app has light and dark themes that respect the "reduce motion" setting.

## Try it

- **Deployed app:** https://port-chimera.vercel.app (web, on Vercel) with the API at https://portchimera.onrender.com (Render free tier). The API sleeps when idle, so the first request after a pause can take about a minute. The web app starts waking it when a page opens. If something looks slow, wait a minute or open https://portchimera.onrender.com/api/health.
- **Test account for judges:** `user@example.com`, password `user1234`. The login page shows it and has a "Fill in the test account" button. It is a shared account with synthetic data only, so please do not upload real documents.
- **Demo documents:** `fixtures/documents/demo-invoice.pdf`, `demo-packing-list.pdf` and `demo-certificate-of-origin.pdf`. They agree on everything except gross weight: 500 kg on the invoice, 650 kg on the packing list. The cross-check reports that one difference. All documents are synthetic.
- **Run it yourself:** see "Run it".

## External services and APIs

Every outside service is called by the API server only. The browser never sees a key.

| Service                                 | What PortChimera uses it for                                                     | How it is called                                                                                                                                                                                                                                                                                             | Key                                    |
| --------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| **Google Gemini API**                   | Reading documents, and the Chimera Copilot                                       | REST `generateContent` (`v1beta`), plain `fetch`, no SDK. Documents: the file is sent inline, with `responseMimeType: application/json`, a response schema and temperature 0; the answer is then checked by a strict zod schema. Copilot: text only, no tools, temperature 0.2. Model set by `GEMINI_MODEL`. | `GEMINI_API_KEY` (Google AI Studio)    |
| **GDELT DOC 2.0 API**                   | World Monitor news, Shipment Exposure, Copilot news context                      | A few fixed shipping searches over the last 3 days, one request every 10 seconds at most, 40-second timeout, results kept 15 minutes, refreshed in the background every 5 minutes. A saved snapshot is the fallback.                                                                                         | None (free, public)                    |
| **U.S. EIA Open Data API v2**           | Energy Watch and the dashboard Brent card                                        | Daily Brent spot price, series `RBRTE`, last 120 days, kept 6 hours.                                                                                                                                                                                                                                         | `EIA_API_KEY` (free)                   |
| **Supabase**                            | Sign-in, Postgres database with Row Level Security, file storage                 | `@supabase/supabase-js`. The API uses the signed-in user's token, so the database rules apply. A service-role key is used for one write only: the shipment status.                                                                                                                                           | `SUPABASE_URL`, anon key, service role |
| **GitHub Actions**                      | CI on every pull request, and a daily job that refreshes the saved news snapshot | `.github/workflows/ci.yml` and `news-snapshot.yml` (05:30 UTC, only the built-in token)                                                                                                                                                                                                                      | None                                   |
| **Vercel**, **Render**, **UptimeRobot** | Hosting the web app, hosting the API, and keeping the free API awake             | Vercel builds `apps/web` on every merge to `main`. Render runs the API from `main`. UptimeRobot calls `/api/health` every 5 minutes.                                                                                                                                                                         | None in the code                       |

The basemap is Natural Earth 1:110m (public domain), bundled with the app, so the map needs no tile service.

### The PortChimera API

All routes except `/api/health` need a Supabase sign-in.

| Area          | Routes                                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account       | `GET /api/auth/me`                                                                                                                                                              |
| Shipments     | `GET, POST /api/shipments`, `GET /api/shipments/:id`                                                                                                                            |
| Documents     | `POST, GET /api/shipments/:id/documents`, `GET /api/documents`, `GET /api/documents/:id`, `GET .../download`, `POST .../process`, `PUT .../review`, `DELETE /api/documents/:id` |
| Cross-check   | `POST /api/shipments/:id/cross-check`, `GET /api/shipments/:id/discrepancies`, `GET /api/discrepancies`, `PATCH /api/discrepancies/:id`                                         |
| Ports, routes | `GET /api/ports`, `GET /api/ports/network`, `POST /api/routes/calculate`                                                                                                        |
| Crisis        | `GET, POST /api/scenarios`, `GET, PATCH, DELETE /api/scenarios/:id`, effects add and remove, `POST /api/scenarios/:id/simulate`, `GET /api/scenarios/impact`                    |
| Intelligence  | `GET /api/intelligence/news`, `GET /api/intelligence/energy`, `GET /api/intelligence/exposure/:shipmentId`, `POST .../simulate`                                                 |
| Copilot       | `GET /api/assistant/status`, `POST /api/assistant/chat`                                                                                                                         |

## Architecture

```
Browser (React, Vite, Tailwind, Leaflet)         https://port-chimera.vercel.app
   |  HTTPS, Bearer token
   v
Express API (zod validation, rate limits)         https://portchimera.onrender.com
   |  acts AS the signed-in user, so Row Level Security applies
   +--> Supabase Postgres (RLS), Auth, private Storage bucket
   +--> Gemini REST API (document reading and the read-only Copilot)
   +--> GDELT news search and U.S. EIA prices (read through the API, cached, never from the browser)
   +--> packages/core: A*, disruption overlay, cross-check, status rules, news classification,
        route exposure and energy maths (framework-free)
```

New code is TypeScript (`.ts`, `.tsx`) and runs on Node 22.18 or newer without a build step; older JavaScript files are migrated step by step. `npm run typecheck` runs the compiler over core, API and web.

The AI never writes to the database directly and never decides anything. Its raw output is stored separately from what the person approved.

## Security measures

- Every API route except health requires a valid Supabase sign-in. The API uses a database client carrying the user's token, so Row Level Security applies, and also checks ownership in code.
- Uploads are validated by file content, limited to 5 MB, and rate limited. File names never become storage paths.
- A database trigger stops signed-in users from changing `shipments.status` directly. The API writes status with a service-role key that lives only in the host's environment settings and is used for that one write.
- The audit log has no update or delete policy for users.
- Document text and news text are treated as data: AI output is schema-checked, and each document value needs evidence that contains it. A fixture with a prompt-injection sentence is in the tests.
- The Copilot is read-only by construction (no database writes in its code, tested). It checks that a shipment belongs to the signed-in user before anything is loaded, sends the model only a small summary (never files, evidence quotes or unapproved documents), and removes any web address the model writes.
- External services (GDELT, EIA, Gemini) are called only by the API, with timeouts, retries, caching and rate limits. Their keys never reach the browser.
- CORS allows one origin. A secret scanner runs in CI. No keys are in the repository or the browser code.

## Limitations

Read these before trusting the project with anything real.

- **Illustrative data.** Port and lane data is illustrative, not live or quoted. Time, cost and risk figures are made up and marked as estimates in the app. The sea lanes on the map are hand-drawn.
- **Possible inconsistencies, not verdicts.** Results need manual verification. They are not legal or customs advice. There is no customs, HS-code or duty module.
- **AI reads can be wrong.** Gemini misread net weights on the demo invoice once. The review step exists for this. A unit change by the AI (0.45 tonnes written as 450 kg) is flagged as unsupported on purpose.
- **News is a news search, not live monitoring.** GDELT answers slowly and refuses many requests, so the API answers from its cache or a saved snapshot (`apps/api/data/news-snapshot.json`, refreshed daily by a GitHub job) and refreshes in the background. The page always shows how old the data is and says when it is a saved snapshot. UKMTO and MARAD have no feed, so they are links only. Energy prices from EIA arrive a few days late.
- **Exposure is geographic and rule-based.** A report that names a place on the route is not proof of delay. Only an official source that reports a closure at a place the route uses is shown as a closure.
- **Privacy of the AI.** The Copilot and the document reading use Google's free Gemini tier, where prompts may be read by Google reviewers. Do not upload real customer documents; use synthetic data. The Copilot's answer quality on real questions has not been measured, and its behaviour against a live prompt-injection attempt was not tested.
- **Only shipment status is protected at the database level.** A signed-in user can still change their own documents' and findings' status, and add audit entries of their own with any content, by calling the Supabase REST API directly, because the API writes those tables as the user. That can only affect their own data and an internal status label. Closing it means moving those writes to the server. Details: `docs/AUDIT_2026-11-28.md`, `docs/DAY6_SECURITY_TEST.md`.
- **The free hosting sleeps.** The API sleeps when idle and a free Supabase project can pause. An UptimeRobot monitor calls the API every 5 minutes to keep it awake; if it stops, the first request can take about a minute again.
- Document delete exists in the API only (`DELETE /api/documents/:id`), with no button in the web app. Replacing a document is not built.
- A console error from Leaflet (`reading 'save'`) appeared in some sessions. It has no visible effect and is not explained.
- Accessibility (Lighthouse) was not measured. The main web chunk is about 890 kB, above Vite's 500 kB warning. The Playwright browser tests in `e2e/` have not been run.
- **Not built:** marine weather data, vessel tracking, a WTI price next to Brent, and an audit history screen (the audit entries are written to the database but no page shows them).

## Evidence

Dates and who ran what are in `docs/DAILY_PROGRESS.md`, `docs/E2E_CHECKLIST.md` and `docs/AUDIT_2026-11-28.md`.

- GitHub Actions runs the secret scan, typecheck, lint, format check, all tests and the web build on every pull request, and is green on `main`.
- Run by the author on Windows (2026-11-28, local app with real Supabase, Gemini, GDELT and EIA): 977 of 977 Node tests passed, ESLint reported 0 errors, the web build succeeded, and the news, price, exposure and Copilot pages worked with real data. The author reported the same pages working on the deployed site; the per-step checklist run against the deployed app is not recorded yet.
- The deployed API passed a smoke test, and ten database security checks passed on the real project (2026-11-28). HTTP-level security tests (REST and Storage) have not been run.

## Run it

Requires Node 22.18 or newer, a Supabase project and a Google AI Studio key. Optional: a free EIA key for Energy Watch.

```bash
npm ci
cp .env.example apps/api/.env      # fill in the API section
cp .env.example apps/web/.env      # keep the VITE_ lines only
```

1. In Supabase, run the files in `supabase/migrations/` in order (`0001` to `0004`). Add `SUPABASE_SERVICE_ROLE_KEY` to `apps/api/.env` before running `0004`, otherwise shipment status stops updating. Setup notes: `docs/SETUP_SUPABASE.md`, `docs/DAY6_SECURITY_TEST.md`.
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `apps/api/.env`. Model names get retired; use one from your AI Studio page.
3. Optional: set `EIA_API_KEY` in `apps/api/.env` to enable Energy Watch (free key from https://www.eia.gov/opendata/; the key arrives in a second email after you click the verification link).
4. Start both servers in two terminals:

```bash
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:5173
```

Other commands: `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run scan:secrets`, `npm run e2e` (Playwright, see `e2e/README.md`), `npm run snapshot:news` (refresh the saved news snapshot, then commit the file), `npm run probe:gdelt` and `npm run probe:eia` (check how the news and price sources answer from your machine), and `node scripts/smoke-test.mjs <api-url> <web-url>` for a deployed copy. Never commit `.env` files; keys belong in untracked `.env` files and in host dashboards.

## Repository layout

```
apps/web         React, Vite, Tailwind, Leaflet
apps/api         Express API (zod validation, Supabase client, Gemini REST provider, news, prices, exposure, Copilot)
packages/core    Framework-free logic: routing, disruption overlay, cross-check, status, news, exposure, energy
e2e/             Playwright browser tests
supabase/        SQL migrations, seed data, security check script
fixtures/        Synthetic documents only (use only these with the Copilot and the demo)
docs/            Setup, deployment, data sources, AI notes, security test, audit, E2E checklist, Kiro usage, demo script, work tracker
.kiro/           Specs and steering files used to build this with Kiro
```

## How Kiro was used

- **Specs** in `.kiro/specs/` (requirements, design, tasks) for each area, with task lists kept in step with what was built (`[x]` verified, `[-]` written but unverified, `[ ]` not started).
- **Steering** in `.kiro/steering/`: product rules (no accusations, AI is a suggestion, illustrative data is labelled), security, API, database and testing conventions, and instructions that let a new session continue where the last one stopped.
- **A plan and progress logs** (`docs/PORTCHIMERA_EXECUTION_PLAYBOOK.md`, `docs/V2_PLAN.md`, `docs/DAILY_PROGRESS.md`, `docs/TRACKER.md`) that carried context between sessions and record what was not verified.
- **Tests that must be able to fail:** engines and safety checks were broken on purpose to confirm the tests notice (for example a heuristic that overestimates made 5 tests fail, and removing the Copilot's ownership check failed the matching test).
- Kiro was used both as Kiro Web (sandbox sessions that wrote the code) and as the Kiro IDE on the author's machine (cloned from the same GitHub repository, used to run the app and the tests locally and to push and pull).
- Kiro Web's sandbox could not install packages or reach Gemini, Supabase, GDELT, EIA or a browser, so real runs were done on the author's machine and in CI, and the docs say which result is whose. Details, including what was not used (hooks, custom agents, MCP): `docs/KIRO_USAGE.md`.

## Recent changes

The latest work, newest first. Details and who checked what: `docs/V2_PLAN.md` (session log).

- **Judge test account on the login page** (2026-11-29). The login page shows `user@example.com` / `user1234` with a button that fills them in.
- **Cleaner public pages** (2026-11-29). The header fits on one line with a single light and dark button, the "student project" badge and the old test-account hint are gone, and a separate interactive demo page was built and then removed again, so the landing page leads straight to Get Started and Sign In.
- **Web build fix** (2026-11-29). Vercel could not find the shared `packages/core` code during one build. The build was changed, and every deployment since has succeeded.
- **Redesigned interface** (2026-11-28 and 29).
  - A new colour system in violet, ocean blue and teal, with every text colour checked for contrast by a test.
  - A rebuilt landing page with original animated SVG scenes (a ship following a route, a document being scanned, the architecture flow).
  - The sidebar in five groups and a short fade between pages.
  - Dashboard cards for the latest maritime reports and the Brent price.
  - The Intelligence tab on each shipment and a route strip on its overview.
  - A status filter and paging on the shipments list, and findings that appear one after another.
  - A reading indicator that shows only while the server reports a document as processing.
- **Automatic refresh** (2026-11-28). The API refreshes news and the oil price by itself when it starts and every 5 minutes. World Monitor reloads every 5 minutes and Energy Watch every 10 minutes while open. The daily GitHub job keeps the saved news snapshot current: it has committed new snapshots on 2026-11-29, 11-30 and 12-02.
- **Keep-alive** (2026-11-28). An UptimeRobot monitor calls `/api/health` every 5 minutes so the free API stays awake.
- **Maritime intelligence and Copilot** (2026-11-28). World Monitor, Energy Watch, Shipment Exposure and the Chimera Copilot, with new code in TypeScript and a typecheck step in CI.

## License

MIT. See `LICENSE`.
