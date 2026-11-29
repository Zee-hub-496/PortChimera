# PortChimera tracker: what is done, what is left, what to do next

This is the single list of work. Progress bars are computed from it by `node scripts/progress.mjs` (`npm run progress`), so the numbers cannot drift from the checklist.

**Marks:** `[x]` done. `[~]` partly done (counts half). `[ ]` not done. `[-]` deliberately not planned or dropped (left out of the percentage, with the reason). `(owner)` means only the owner can do it. `(agent)` means a Kiro session can do it.

**To continue in a new session:** say "go to next". The session reads `.kiro/steering/11-next-command.md`, runs `node scripts/progress.mjs --next`, and does or explains that item. After any change to this file run `node scripts/progress.mjs --write` and commit; a test fails if the bars are out of date.

Last updated: 2026-11-28 (PR #51 merged into `main` at `a5209fe`). Deadline: Dec 4, 2026, 2:00 PM PT. Aim to submit by Dec 3 evening. 2.0 freeze: Dec 2 evening.

<!-- progress:start -->

```text
Overall                             ████████░░░░░░░░░░░░  41%  done 24, partly 10, open 36, not planned 12

A. Critical path to submission      ██████░░░░░░░░░░░░░░  29%  done 5, partly 0, open 12
B. Engineering foundation           ███████████████░░░░░  75%  done 4, partly 1, open 1, not planned 2
C. Maritime Intelligence            █████████████░░░░░░░  65%  done 5, partly 3, open 2, not planned 2
D. Chimera Copilot                  █████████░░░░░░░░░░░  44%  done 3, partly 1, open 4, not planned 1
E. Frontend design and performance  █████░░░░░░░░░░░░░░░  25%  done 2, partly 3, open 9, not planned 3
F. Testing and security             █████████░░░░░░░░░░░  43%  done 2, partly 2, open 3, not planned 2
G. Documentation and release        ██████████░░░░░░░░░░  50%  done 3, partly 0, open 3
H. Older open work                  ░░░░░░░░░░░░░░░░░░░░   0%  done 0, partly 0, open 2, not planned 2
```

<!-- progress:end -->

## A. Critical path to submission (in order)

Everything in this section must be finished, in this order, to submit. "Next" always means the first line that is not `[x]`.

- [x] (owner) Merge the 2.0 pull request into `main` (PR #51, merge commit `a5209fe`, CI was green: secret scan, typecheck, lint, format, tests, web build).
- [x] (owner) Set Render `NODE_VERSION` to 22.18.0 or newer and add `EIA_API_KEY` (owner-reported 2026-11-28; the health page result was not shown to the agent).
- [x] (owner) The new features did not show on Render and Vercel right after the merge (reported 2026-11-28); the owner later reported they work (Render and Vercel had to finish deploying the merge). Steps for any future case: `docs/DEPLOYMENT.md`, "Is 2.0 live?".
- [x] (owner) Confirm the deploy: owner reported on 2026-11-28 that World Monitor, Copilot, Energy Watch and the other new features work on the deployed site (Render and Vercel). The agent could not check this itself; `/api/health` shows the Node version and mounted routes once PR #53 is deployed.
- [ ] (owner) Send a screenshot of Energy Watch showing the Brent price and chart (local or live). The probe already returned live prices ($91.80, 24 Nov 2026).
- [ ] (owner) Run the live-site checks `docs/E2E_CHECKLIST.md` rows N1 to N20 on https://port-chimera.vercel.app and send the results (PASS, FAIL or NOT TESTED per row). The agent writes them into the checklist.
- [ ] (agent) Fix everything that failed on the live site (a failing demo path is P0), then re-check with the owner.
- [x] (agent) Update `docs/DEVPOST_DRAFT.md` for 2.0 (done 2026-11-28; two screenshots still pending from the owner, and the Kiro usage text needs a last check against what the video shows): description, built-with list, honest limits, the Kiro usage text from `docs/KIRO_USAGE.md`, no claim the video does not show.
- [ ] (owner) Read the official rules page https://kiroween.devpost.com/rules (the agent is blocked from it): video length limit, required items, repository requirements, student prize eligibility. Tell the agent anything that differs from `docs/DEMO.md`.
- [ ] (owner) Dec 2 evening, the 2.0 freeze decision: is every step of the demo path reliable on the live site? If not, record the fallback script (original app, in `docs/DEMO.md`) and stop changing features.
- [ ] (owner) Create the synthetic demo data in a throwaway demo account, following `docs/DEMO.md` (shipment `DEMO-001` Rotterdam to Karachi, the three PDFs from `fixtures/documents/`, read, approve, run the cross-check). Real data must never be used: the free Gemini tier may be read by Google.
- [ ] (owner) Dec 3: refresh the news snapshot (`npm run snapshot:news`, check the file looks like real shipping news, commit it through a pull request) or run the "Refresh news snapshot" workflow from the GitHub Actions tab.
- [ ] (owner) Dry run the whole video script with a stopwatch (`docs/DEMO.md`): one rehearsal is enough, because the Copilot spends free Gemini quota. Zoom 100 percent, other tabs and notifications closed.
- [ ] (owner) Record the video from `docs/DEMO.md` (under 3:00, real app, real results, nothing secret on screen: no keys, no Render or Supabase dashboards, no real email).
- [ ] (owner) Upload to YouTube as Public (or Unlisted if the rules allow), open the link in a private window and check it plays with sound.
- [ ] (owner) Fill in the Devpost form from `docs/DEVPOST_DRAFT.md`, add the repository link and the video link, and submit before Dec 4, 2:00 PM PT. Aim for Dec 3 evening.
- [ ] (agent) Dec 3: final README evidence paragraph with the real results, tag `v1.0.0`, GitHub Release notes (what works, known gaps, links), and a last check that CI is green on `main`.

## B. Engineering foundation

- [x] Original app saved before any change (branch `backup/portchimera-pre-v2`, tag `pre-v2-2026-11-28`, `docs/BASELINE_BEFORE_V2.md`).
- [x] TypeScript set up for new code (strict, `allowJs`, no `checkJs`), `npm run typecheck`, CI step; proven to fail on a planted error.
- [x] 2.0 logic written in TypeScript with tests: geography, classification, de-duplication, energy maths, exposure, GDELT and EIA parsers (977 tests passed on the owner's machine; CI green on PR #51).
- [x] Shared response types for the new endpoints in `packages/core` (API and web import the same types).
- [~] Typed contracts for the older entities (shipment, document, cross-check finding, route, port, lane). Only the 2.0 types exist.
- [ ] (agent) ESLint for `.ts` and `.tsx` files (needs `typescript-eslint`; ask the owner to approve the dependency first). Today `tsc` is the only check on TypeScript.
- [-] Migrate the older JavaScript files to TypeScript. Deliberately incremental; not planned before the deadline.
- [-] Microservices, Redis, extra databases, new framework. Not allowed by the brief.

## C. Maritime Intelligence (main feature)

- [x] World Monitor page and API: search, region, category and source filters, paging, refresh button, official links, freshness notes, no "LIVE" label.
- [x] News reliability: 15-minute cache, background refresh, saved real snapshot as fallback, 5-second request spacing, failure cooldown, 40-second timeout, plain-text rate-limit detection.
- [~] A live GDELT refresh seen succeeding. GDELT was slow (12 to 15 s) and refused many requests from the owner's machine; the page has shown the saved snapshot so far. Check from Render once deployed.
- [~] Daily snapshot refresh job (`.github/workflows/news-snapshot.yml`). Written; it can only run now that it is on `main`. Run it once by hand from the Actions tab and confirm it commits or reports "unchanged".
- [x] Energy Watch API and page code; live EIA response confirmed by `npm run probe:eia` (HTTP 200, `RBRTE`, $91.80 on 2026-11-24); stale limit set to 10 days because EIA runs behind.
- [~] Energy Watch page seen working with a real key (screenshot not received yet).
- [ ] (agent) WTI comparison next to Brent (optional in the brief).
- [x] Shipment Exposure: rule-based engine, API, page, honest verified and uncertain lists, regional match, route exposure, official closure; hand-drawn sea lanes copied into core with an equality test.
- [x] "Compare alternative routes" what-if button: only for official closures and port disruptions, saves nothing, covered by tests on the seeded network.
- [ ] (agent) Small exposure card on the shipment overview page (the plan lists it; only the standalone page exists).
- [-] Marine weather matching. No reliable weather source is connected; the engine already refuses to count weather without a location near the route.
- [-] Automatic rerouting of real shipments from headlines. Forbidden by the brief: the user must start any simulation.

## D. Chimera Copilot

- [x] Read-only assistant on Gemini: context built by the server, ownership checked first, only a small summary sent, links added by the server, model-written links removed, tested against forged history, injected headlines and a model that claims to have approved something.
- [x] Floating widget: launcher, desktop panel, full-screen on phones, suggested questions, sources, clear, retry, session history, Escape closes, reduced motion respected.
- [x] Privacy notice for the free Gemini tier shown in the panel; terms checked and recorded in `docs/AI_NOTES.md`.
- [~] Citation fix (`[S1, S2]` grouped markers) confirmed by the owner with the real model. The fix is tested; the owner has not re-checked it.
- [ ] (owner) Try the Copilot on a shipment page and ask "Approve my documents"; send a screenshot of the refusal.
- [ ] (agent) Live prompt-injection check with the real model (a few tries with a hostile headline in a test snapshot) and record the result honestly.
- [ ] (agent) Streaming answers (optional; the brief says only if reliable).
- [ ] (agent) Evaluate one open-weight provider (Cloudflare Workers AI, Hugging Face or Ollama) on a small labelled set, and add it only if the numbers justify it (optional, brief Tier C). Gemini stays the extraction provider.
- [-] Paid AI fallback or automatic billing. Forbidden by the brief.

## E. Frontend design and performance

- [x] "Maritime Intelligence" navigation group, lazy-loaded pages, skeletons, empty and error states, typed UI wrapper, entrance animation that respects reduced motion.
- [~] (agent) Frontend redesign part 1 (branch `feat/frontend-redesign`, draft PR): violet and ocean colour tokens (contrast test passes), motion kit, original SVG ship and route scenes, new landing page, public `/demo` that runs the real core cross-check and A\* routing in the browser on synthetic data, new auth side panel. Written without a build: nothing was rendered.
- [ ] (owner) On the redesign branch run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build -w @portchimera/web`, open `/` and `/demo` in light and dark mode, and send the errors or screenshots.
- [~] (agent) Redesign part 2 (same draft PR): sidebar in five groups, fade between pages, dashboard Maritime Intelligence cards (latest reports, Brent) with their own loading and error states, staggered KPI cards, empty-state illustration, demo news snapshot tab, `e2e/public.spec.ts` (not run). Written without a build.
- [x] (owner) Build results for redesign parts 1 and 2 (2026-11-28): typecheck clean for core, api and web; lint 0 errors (1 old warning in MaritimeMap.jsx); 1008 of 1008 tests; production build OK; dev server started. Screenshots of `/` and `/demo` not yet received.
- [~] (agent) Redesign part 3 (same draft PR): shipment Intelligence tab (the exposure check inside each shipment), route strip on the overview, shipment list with status filter, paging and staggered rows, cross-check findings enter in sequence, a reading indicator that shows only while the API reports `processing`. Written without a build.
- [ ] (owner) Send screenshots of `/`, `/demo`, the dashboard and a shipment page in light and dark mode.
- [ ] (agent) Redesign part 4, optional: route planner page, Copilot panel polish, per-width screenshots under `docs/screenshots/`, bundle split (main chunk 886 kB).
- [ ] (owner) Check every new page and the Copilot at 360, 390, 768, 1366 and 1920 px, light and dark theme, and send screenshots (or run the Playwright phone tests).
- [ ] (agent) Fix what the width and theme checks find; save screenshots under `docs/screenshots/`.
- [ ] (owner) Run Lighthouse accessibility on Dashboard, World Monitor, Shipment Exposure and send the scores. (agent) fix issues below 90.
- [ ] (agent) Keyboard-only pass over the Copilot and the new pages (focus order, focus visible, Escape).
- [ ] (agent) Split the main web bundle (about 860 kB; Vite warns above 500 kB), for example by lazy-loading the heavier older pages.
- [ ] (agent) Review fonts and images for size (optional).
- [-] Adopt shadcn/ui and Radix. Evaluated: the existing components cover the new pages; adding a second component system would add weight. Revisit only if an accessibility check needs a dialog or tooltip.
- [-] TanStack Query, TanStack Table, React Hook Form. Evaluated: the small data hook and the existing forms and paging are enough; no dependency added.
- [-] Replace framer-motion with the "motion" package. They are the same library renamed; installing both is forbidden.

## F. Testing and security

- [x] Unit and service tests for the 2.0 modules; two deliberate breaks (Copilot ownership check, link removal) were caught by the right tests.
- [x] CI on every pull request: secret scan, typecheck, lint, format, tests, web build.
- [~] Browser smoke tests (`e2e/`): written, never run. (owner) install Playwright, run `npm run e2e` following `e2e/README.md`, send the counts. Skipped tests count as NOT TESTED.
- [ ] (owner) Two-user HTTP checks for the new routes on the deployed API (exposure, simulate, Copilot with another user's shipment id must give 404). The Playwright "two users" test does this.
- [ ] (owner) Older open security checks: HTTP-level REST and Storage tests S3 to S6 in `docs/E2E_CHECKLIST.md` and `docs/DAY6_SECURITY_TEST.md` section 3.
- [ ] (owner) Rate-limit check through the proxy (130 requests) and the wake-up behaviour after the API has slept.
- [~] (owner) UptimeRobot keep-alive monitor: created 2026-11-28, screenshot shows one HTTP monitor `portchimera.onrender.com` Up (0 down, 100 percent). Not yet confirmed: that its URL ends in `/api/health`, that the interval is 5 minutes, and that the API stays awake after 20 minutes of silence.
- [-] Close the known gaps S-1 and S-2 (a user can change their own document status and add audit entries by calling Supabase directly). Disclosed in the README; moving those writes to the server is too risky before the deadline.
- [-] The customs, HS-code and duty module. Not to be started in this sprint.

## G. Documentation and release

- [x] `docs/BASELINE_BEFORE_V2.md`, `docs/V2_PLAN.md`, `docs/INTELLIGENCE_SOURCES.md`, `docs/AI_NOTES.md` (Copilot and free-tier privacy), `docs/DEPLOYMENT.md` (2.0 steps), `docs/DEMO.md` (2.0 script, fallback kept).
- [x] README rewritten around the main and other features, `docs/KIRO_USAGE.md`, `docs/E2E_CHECKLIST.md` (2.0 table), `docs/DAILY_PROGRESS.md` handoff.
- [x] This tracker, its progress script and the "go to next" instruction for new sessions.
- [ ] (agent) Fill the deployed column of `docs/E2E_CHECKLIST.md` from the owner's live-site results.
- [ ] (agent) Final pass over `docs/KIRO_USAGE.md`: only features that were really used.
- [ ] (owner) After submission, delete merged branches (optional).

## H. Older open work (first sprint)

- [ ] (owner) Fill the per-step results of the original checklist rows 1 to 19 on the deployed site (rows 7, 8, 10 to 16, 18 and 19 are NOT TESTED there).
- [ ] (agent) Delete button for documents in the web app (the API route exists). Optional; only if time remains.
- [-] Replace a document. Not built; disclosed in the README.
- [-] The Leaflet console error `reading 'save'`. Not reproduced; no visible effect.
