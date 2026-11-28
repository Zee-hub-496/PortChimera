# PortChimera Daily Progress

Updated at the end of every session. Newest entry first. Only record what actually happened: if a test was not run, say so.

Plan reference: `docs/PORTCHIMERA_EXECUTION_PLAYBOOK.md`.

## Current state (start here; update this block at the end of every session)

**Update: 2.0 is merged into `main` (PR #51). The ordered list of what is left, with progress bars, is `docs/TRACKER.md`; "go to next" in a new session follows `.kiro/steering/11-next-command.md`.**

**PortChimera 2.0: first long session finished on 2026-11-28. Read `docs/V2_PLAN.md`, section "START HERE", before anything else.** It has the phase table, the owner tasks in order, the agent tasks for the next session and the rules that cost time.

- **Where the code is.** Branch `feat/portchimera-2.0` (pushed, not merged). `main` is at `b38f37c`, unchanged. The original app is saved as branch `backup/portchimera-pre-v2` and tag `pre-v2-2026-11-28` (`docs/BASELINE_BEFORE_V2.md`).
- **What it adds.** TypeScript for new code with `npm run typecheck`; World Monitor (news from GDELT with a saved snapshot, cache and background refresh); Energy Watch (EIA Brent, needs `EIA_API_KEY`); Shipment Exposure (rule-based route versus news, what-if button); Chimera Copilot (read-only Gemini assistant); a daily GitHub job to refresh the snapshot; Playwright tests (written, not run).
- **Evidence.** Owner-run on Windows, local app: 977 of 977 tests, lint 0 errors, build OK, the three new areas worked with real data and the real Gemini model (`docs/E2E_CHECKLIST.md`, section 2.0). NOT verified: a clean `npm run typecheck` after the last fix, Playwright, anything on the deployed site, Energy Watch with a real key, the citation fix `8f50cf5`, HTTP-level isolation of the new routes.
- **Before the merge.** Render `NODE_VERSION` must be `22.18.0` or newer, because `apps/api/src/app.js` imports `.ts` files. CI on the branch must be green. The owner merges.
- **Deadline and fallback.** Dec 4, 2026, 2:00 PM PT; aim to submit by Dec 3 evening. 2.0 feature freeze: Dec 2 evening. If any part of the demo path is unreliable then, record the original-app script (`docs/DEMO.md`, fallback section) and do not merge 2.0. Never trade a working submission for an unfinished feature.
- **Data rule.** Only synthetic data in demos and tests: the free Gemini tier may be read by Google (`docs/AI_NOTES.md`).

The text below this block ("As of ... `main` at ...") describes the original app's submission state and is still true for `main`.

**As of 2026-11-28, `main` at `b38f37c` (PR #50 merged), the original app.** Phase: **submission**. The Kiroween deadline is Dec 4, 2026, 2:00 PM PT; aim to submit by Dec 3 evening.

**Scope rule.** Feature freeze since 2026-11-25. The owner approved three exceptions: the UI restyle (PRs #37, #40), the impact sentence in the crisis summary (#45) and the Crisis monitor page (#49). From here on do only bug fixes, documentation and submission work, unless the owner approves something else. Do not start the customs or HS-code module.

**What is live**

- Web: https://port-chimera.vercel.app (Vercel; builds from `main` on every merge, previews for branches).
- API: https://portchimera.onrender.com (Render free tier, a Web Service made by hand, Node 22). It sleeps when idle; the first request can take about a minute. The web app sends a wake-up request when a page opens (`warmUpApi`). Whether Render's Auto-Deploy is set to "On Commit" is not confirmed.
- Database: Supabase free project, migrations `0001` to `0004` applied (0004 on 2026-11-28). `SUPABASE_SERVICE_ROLE_KEY` is set on Render (legacy `service_role` key) and used only to write `shipments.status`. Gemini model `gemini-3.5-flash-lite`.
- Tag `v0.1.0-rc1` (commit `7daa36e`) is older than `main`. A final tag and GitHub Release should be made on Dec 3.

**Evidence on record** (details and sources: `docs/AUDIT_2026-11-28.md`)

- CI (secret scan, lint, format, all tests, web build) green on `main`.
- Deployed smoke test 5 of 5 PASS (owner, 2026-11-28).
- Database security checks 0 to 9 all PASS on the real project (owner, 2026-11-28).
- Owner used the live site: sign-in, shipment creation, reviewed documents with evidence, statuses (screenshots, 2026-11-28).

**Not verified yet (the agent had no access to the live site, Render or Supabase)**

1. The whole `docs/E2E_CHECKLIST.md` on the deployed app (per-step results). The local run was reported as passing in aggregate on 2026-11-25.
2. The new pages in a browser: Crisis monitor (#49), impact sentence (#45), monochrome palette (#40), Alerts and Documents lists (#33).
3. HTTP-level security checks (REST and Storage), `docs/DAY6_SECURITY_TEST.md` section 3.
4. Rate-limit proxy check (130 requests) and the wake-up behaviour after the API has slept.
5. UptimeRobot keep-alive monitor: not confirmed configured.
6. Mobile layout of the newer pages, Lighthouse accessibility score, bundle size.

**Owner-only tasks, in order**

1. Check the Vercel site: Crisis page (create a crisis on a Route tab, then open Crisis), light and dark mode. Report anything wrong.
2. Run the deployed checklist and write PASS or FAIL per step in `docs/E2E_CHECKLIST.md`.
3. Set up the UptimeRobot monitor (`docs/DEPLOYMENT.md`) and test the wake-up after 20 minutes of silence.
4. Read https://kiroween.devpost.com/rules (the agent is blocked from it): video length, required items, student prize eligibility.
5. Record the video from `docs/DEMO.md`; fill the Devpost form from `docs/DEVPOST_DRAFT.md`; submit.
6. Optional: HTTP security checks, delete merged branches after submission.

**Known gaps (disclosed in the README)**

- Only `shipments.status` is protected at the database level. A user can still edit their own documents' and findings' status and add audit entries by calling Supabase directly (audit S-1, S-2). Fixing it means moving those writes to the server; deliberately not done before submission.
- No customs, HS-code or duty module. No delete button or replace for documents in the web app (API delete exists).
- Leaflet console error `reading 'save'`, not reproduced.

**What a new session should do first**

1. Read `docs/V2_PLAN.md` ("START HERE"), this block, `docs/E2E_CHECKLIST.md`, `.kiro/steering/09-kiroween-execution.md` and `10-project-state.md`.
2. Check the branch (`git branch --show-current` must be `feat/portchimera-2.0`) and the backup (`git ls-remote origin refs/heads/backup/portchimera-pre-v2 'refs/tags/pre-v2-2026-11-28^{}'` shows `b38f37c`).
3. Ask the owner for the results of the owner tasks in "START HERE" and record them with the date. Fix any failure first.
4. On Dec 3: confirm CI is green on `main`, tag `v1.0.0`, publish a GitHub Release (what works, known gaps, links), update the README evidence paragraph, and help the owner finish the Devpost form.

**Working notes that cost time before**

- The agent's sandbox cannot reach the live site, Render, Supabase or the Devpost rules page (403). Never mark anything PASS from reading code.
- The owner merges PRs on GitHub. A commit pushed to a branch after its PR was merged does not reach `main` (this happened with #37 and #47); check `merged` first and open a new PR.
- Use `gh api` for GitHub reads and PRs, not `gh pr`. Run the formatter (`npx prettier --check .`) and tests before pushing; a zod-based test the sandbox cannot run once failed in CI (fixed in #49), so read CI results after every push.
- The owner uses PowerShell on Windows at `D:\KIRO\PortChimera`, Kiro Web and the Kiro IDE.
- Never ask for keys in chat. Never paste a key into a file.

---

## Kiro credits

| Date       | Credits used (from Kiro dashboard) | Remaining   | Note                                                           |
| ---------- | ---------------------------------- | ----------- | -------------------------------------------------------------- |
| 2026-11-22 | about 250 (owner's figure)         | about 3,750 | Starting point before the sprint. Not measured by this session |

## Template for each day

```
## Day N: <date>, <title>

### Completed
-

### Pull requests
-

### Files changed
-

### Tests performed
- Command, result (real numbers), and anything NOT run.

### Unresolved bugs
-

### Blockers
-

### Next session's starting point
-
```

---

## Pending list (history)

The live list is in "Current state" at the top. Items closed so far:

1. ~~Day 6 database security, owner steps.~~ Key set on Render, migration `0004` applied, SQL checks 0 to 9 PASS (2026-11-28). The HTTP-level checks remain open.
2. ~~Render (API deployment).~~ Done 2026-11-28: https://portchimera.onrender.com, deployed by hand as a Web Service, no card needed. Vercel `VITE_API_URL` points to it; Supabase Site URL and Redirect URL are `https://port-chimera.vercel.app`.
3. Day 6 leftovers: document replace (optional), a delete button in the web app. Still open, optional.

## Day 9: 2026-11-28, PortChimera 2.0 (Kiro Web, one long session)

### Completed

- Saved the original app (backup branch and tag, verified on the remote) and wrote `docs/BASELINE_BEFORE_V2.md`.
- TypeScript foundation: `tsconfig.base.json`, per-workspace configs, `scripts/typecheck.mjs`, CI step, `.ts` test globs.
- Core logic in TypeScript: geography and chokepoints, sea lanes (copied to core), event classification, source class, de-duplication, GDELT and EIA parsers, energy maths, exposure engine, route geometry.
- API: `modules/intelligence` (news, energy, exposure, simulate) with provider HTTP helper, 15-minute cache, background refresh, saved snapshot, failure cooldown; `modules/assistant` (Copilot). Routes mounted behind sign-in and rate limits.
- Web: World Monitor, Energy Watch, Shipment Exposure, Chimera Copilot, navigation group, typed UI wrapper.
- Tooling: `npm run probe:gdelt`, `npm run snapshot:news`, daily snapshot workflow, Playwright tests (not run).
- Docs: sources (`docs/INTELLIGENCE_SOURCES.md`), AI notes with the free-tier privacy terms, README, Kiro usage, E2E checklist, demo script.

### Pull requests

- None opened yet. Work is on the branch `feat/portchimera-2.0`. The owner merges after the checks.

### Files changed

- New: `packages/core/src/{geo,intelligence,energy,exposure}/`, `apps/api/src/modules/{intelligence,assistant}/`, `apps/web/src/{pages,components,lib}` files for the new pages, `e2e/`, `playwright.config.ts`, `scripts/{typecheck,probe-gdelt,snapshot-news}.mjs`, `apps/api/data/news-snapshot.json`, `.github/workflows/news-snapshot.yml`, docs.
- Changed (additive): `package.json`, `packages/core/package.json` (subpath export `./v2`), `apps/api/src/{app,protectedRoutes}.js`, `apps/api/src/config/env.js`, `render.yaml`, `apps/web/src/{App.jsx,layouts/AppLayout.jsx,lib/breadcrumbs.js,lib/search.js}`, CI workflow, steering files.

### Tests performed

- Owner, Windows, local: `npm test` 977 of 977 pass; `npm run lint` 0 errors; `npm run build -w @portchimera/web` OK; `npm run typecheck` caught one error that was fixed in `e6f3b9c`; clean re-run not reported.
- Agent sandbox: 637 of 637 runnable Node tests; strict `tsc` over every file that does not need express, zod or React types.
- Two deliberate breaks (Copilot ownership check, link removal) were caught by the matching tests.
- NOT run: Playwright, anything on the deployed site, live EIA, the daily workflow, HTTP-level isolation of the new routes.

### Unresolved bugs

- GDELT is slow and often refuses requests; live refresh was not seen succeeding (the snapshot covers it).
- The Copilot's citation fix (`8f50cf5`) was not re-checked by the owner.

### Blockers

- Render `NODE_VERSION` (22.18 or newer) and, optionally, `EIA_API_KEY` must be set by the owner. Merge is blocked until the Node version is set.

### Next session's starting point

- "START HERE" in `docs/V2_PLAN.md`.

---

## Crisis monitor page: 2026-11-28

- Owner asked to remove the dashboard "Crisis simulation: Available" card and add a menu item that shows which shipments a crisis affects, the new route, and the extra time and cost, or that no crisis affects any shipment.
- Built: `GET /api/scenarios/impact` (read-only, reuses `simulateDisruption`, no new algorithm, no schema change, capped at 20 scenarios by 100 shipments), page `/crisis` ("Crisis" in the sidebar below Alerts), search and breadcrumb entries, and removal of the dashboard card. A "crisis" is a scenario the user created on a route page, not live news; the page says so.
- Tests: 7 API tests with fakes (affected vs unaffected shipment, closed origin, counted once, no other user's data, writes nothing, route order), 5 web helper tests. All tests that load in the sandbox pass. Not run: eslint, build, browser.

---

## Final audit and packaging: 2026-11-28

- `docs/AUDIT_2026-11-28.md`: feature-by-feature evidence table, contradictions found and fixed (README said migration 0004 was not applied; README claimed an uptime monitor that is not confirmed to exist; "60 lanes" vs 30 two-way lanes), security review (no cross-user hole found; P1 integrity gap S-1 kept and disclosed; HTTP-level checks still to run), owner-only verification list, readiness checklist.
- README rewritten (problem, users, concept, workflow, architecture, security, gaps, Kiro use). `docs/KIRO_USAGE.md` got a summary and an honest "hooks, agents, MCP: none used". `docs/E2E_CHECKLIST.md` now has local and deployed columns; nothing is PASS without a record. `docs/DEVPOST_DRAFT.md` and a 2:45 `docs/DEMO.md` added.
- PR #45: one-sentence estimated impact in the crisis summary (frontend only).
- Not done by the agent (no access): deployed checklist run, HTTP security checks, rate-limit proxy check, wake-up test, UptimeRobot, rules page.

---

## Deployment verification: 2026-11-28

- Smoke test against the live API and web app (owner ran it in PowerShell): 5 of 5 PASS. Health returns ok, an unknown route returns the 404 envelope, `GET /api/shipments` without a token returns 401, security headers are present, and CORS allows `https://port-chimera.vercel.app`.
- `SUPABASE_SERVICE_ROLE_KEY` was added on Render (legacy `service_role` key) and the API restarted without the "not set" warning. Migration `0004` was run in the Supabase SQL Editor (owner reported Run query accepted). A shipment was created after it (status Submitted).
- **Owner results, 2026-11-28:** after `0004`, a status change works on the live site (`test-001` moved from Submitted to Requires review after a document was processed). `supabase/checks/day6_security_checks.sql` run in the SQL Editor on the real project (two accounts): **checks 0 to 9 all PASS** (RLS on for every public table; trigger installed; a forged status update and a forged-status insert are rejected; normal updates still work; the second account sees 0 rows of the first account's shipment, documents, findings, extractions, line items and audit entries and cannot change or delete the shipment; audit rows cannot be edited or deleted; a privileged role can still change status; only the three own-folder storage policies exist). This is a database-level check using database roles, not the REST or Storage HTTP APIs.
- Still open from Day 6: the REST and Storage HTTP checks with two real sessions (`docs/DAY6_SECURITY_TEST.md` section 3) and the app delete check (section 4). The remaining gap stays: other tables are still writable by their owner through REST (see the open decision in the Day 6 entry).
- Earlier open item, now answered above: that a status change still works after `0004` (upload and process a document on a new shipment), `supabase/checks/day6_security_checks.sql`, the REST and Storage checks in `docs/DAY6_SECURITY_TEST.md`, and the full `docs/E2E_CHECKLIST.md` on the live site. Until those are reported, the Day 6 database protection counts as applied but not verified.
- PR #40 (monochrome palette) merged; PR #37 only brought the first blue version.

---

## Day 8: 2026-11-25 (started early), Integration and release readiness (in progress)

### Completed

- CI on `main` (GitHub Actions: secret scan, lint, format check, all tests, web build) is green at PR #33. This is the first full-suite evidence since Day 2; the sandbox cannot run it.
- Spec task lists updated from evidence (`.kiro/specs` 06, 07, 08): scenario endpoints, scenario authorization tests, scenario UI, status derivation and sync, and CI are checked off with notes on what was and was not verified. Crisis dashboard impact cards stay open.
- `docs/KIRO_USAGE.md`: added the Day 1 to 7 sprint entry (how the work ran, real examples, what Kiro could not verify).
- `docs/E2E_CHECKLIST.md`: step-by-step pass/fail checklist (16 app steps, 6 two-user security steps) for the owner to fill in, locally and later on the deployed app.

### Not done (blocked on the owner or on pending items)

- Fresh-user end-to-end run on the deployed app: there is no deployed API yet (Render pending).
- Two-user security test online: Day 6 owner steps pending (migration 0004, service-role key, SQL checks).
- Release candidate tag: not created. Tag after the owner has filled in `docs/E2E_CHECKLIST.md` locally with no P0 or P1 failure.
- Feature freeze: from the moment the checklist passes, only bug fixes. Remaining open items are listed under "Pending".
- Open bug: Leaflet `Cannot read properties of undefined (reading 'save')` in the console (not reproduced; no visible effect).

### Day 8 close-out (2026-11-25)

- Owner reported "all passed" for `docs/E2E_CHECKLIST.md`. The individual results were not written into the checklist, and it was not stated whether the two-user security steps (S1 to S6) were included. Until the Day 6 steps are done, treat S1 to S6 as not verified.
- Release candidate tagged: `v0.1.0-rc1` on `main` at `7daa36e`, CI green on that commit. Environment: local only, not deployed.
- Feature freeze is now in effect: bug fixes only.

### Next session's starting point

(Superseded: see "Current state" at the top of this file.) Owner runs `docs/E2E_CHECKLIST.md` locally and reports failures. Fix P0 and P1 failures only. Then do the pending Day 6 steps and the host for the API, tag the release candidate, and start the Dec 1 packaging plan.

---

## Day 7: 2026-11-25 (started early), Frontend and product completeness (in progress)

Branch `docs/day6-pending-day7-start` (also carries the pending-items note above).

### Completed (code written; not rendered in a browser)

- Alerts page is now real: all findings across the user's shipments, with search (shipment, field, document), severity and decision filters, severity-first order, pagination (10 per page), loading, error with "Try again", empty and "no match" states. Each row opens that shipment's cross-check.
- Documents page is now real: all documents with search, status and type filters, pagination and the same states. Each row opens that shipment's documents.
- New read-only API endpoints `GET /api/discrepancies` and `GET /api/documents` (own shipments only, newest first, capped at 500, no storage paths).
- Pure helpers in `apps/web/src/lib/hubView.js`. Removed the unused `ShipmentHubList` component.

### Tests performed

- `apps/web/test/hubView.test.js` (8) and `apps/api/test/listAll.test.js` (3, including another user's rows never returned): pass. All other test files that load in the sandbox still pass. `prettier --check` and `scan:secrets` pass.
- NOT run: eslint, `vite build`, a browser at 1280px and 390px, Lighthouse, the zod/express suites.

### Not done (rest of Day 7)

- Browser check of the two new pages, Playwright pass on all pages at desktop and mobile.
- Badge contrast (WCAG AA), button sizes, keyboard and screen-reader pass, Lighthouse accessibility score, bundle size before/after (the `index` chunk was 828 kB on Day 1).
- Search, sort and pagination on the Shipments page.

---

## Day 6: 2026-11-25 (started early), Database security and document lifecycle (code merged, owner checks pending)

Branch `feat/day6-db-security`. Nothing here has run against a real Supabase project yet.

### Completed (code written; sandbox tests only)

- Migration `0004_protect_shipment_status.sql`: trigger `shipments_protect_status` rejects a change of `status` (and an insert with a status other than `submitted`) when the session role is `authenticated` or `anon`. `service_role` and the SQL Editor (`postgres`) are allowed. Rollback is in the file.
- API: `createStatusWriterClient` (service-role key) in `config/supabase.js`, used only by `syncShipmentStatus` for the single `update({ status })`; ownership is still checked first with the user's client. `server.js` sets it at startup. In production the API now refuses to start without `SUPABASE_SERVICE_ROLE_KEY`.
- `DELETE /api/documents/:id`: removes the stored file first, then line items from that document (the foreign key would only null them), the findings that compare that document type (any review state), clears the shipment's cross-check summary, deletes the document (extraction cascades), audits `document.deleted`, re-derives status. 409 while the document is being read. Safe to repeat after a failure.
- `supabase/checks/day6_security_checks.sql` (database checks, PASS/FAIL lines) and `docs/DAY6_SECURITY_TEST.md` (REST, Storage and app checks with two accounts, PowerShell).

### Tests performed

- `apps/api/test/documentDelete.test.js`: 8 tests, pass (delete cascade, other user gets 404 and nothing changes, busy document, storage failure keeps the row, repeat after failure, status written through the writer and never by the signed-in client, no writer call for someone else's shipment).
- Existing status sync (10), documents API (53), cross-check API (23), audit (5) still pass. `prettier --check` and `scan:secrets` pass.
- NOT run: suites that need zod/express (including the new `envProduction` test for the service key), eslint, a browser, and anything against a real database. The trigger SQL and the SQL checks are unexecuted.

### Open decision (needs the owner)

Option A only protects `status`. The API writes every other table as the signed-in user, so a user can still, through REST, set `documents.processing_status`, `discrepancies.review_status`, `shipments.cross_checked_at` and insert any `audit_logs` row of their own. Closing that means moving those writes to the service-role client (or SQL functions), which widens the service-key use beyond the approved "status only". Options: (1) accept for the hackathon and document it; (2) move cross-check, decision and review writes server-side. Not done.

### Not done

- Replace document (optional in the plan). No web button for delete yet (API only).
- Tighter policies on `documents`, `document_extractions`, `discrepancies`, `audit_logs` (see open decision).

### Next session's starting point

Owner runs `docs/DAY6_SECURITY_TEST.md` and reports the output; then decide the open question above.

---

## Day 5: 2026-11-24 (started early), Document intelligence and cross-checking

Two PRs. Each fix started with a failing test.

### Completed

PR 1 (core, #28): cross-checker false positives.

- Country aliases (Deutschland, Italia, Espana, Nederland, P.R. China; accents folded). Different countries still high.
- Ambiguous numbers (1.234 vs 1,234): compared under every reading; no finding when any reading agrees, a high finding with a note when none do. `500,000 g` vs `500 kg` still matches.
- One product listed on several lines of one document is added up before comparing. A real quantity gap is still found.
- Invoice total = lines + itemized freight, insurance, tax - discount. Without itemized charges a gap is medium and says it may be freight etc. (it was high). With itemized charges it stays high.
- Invoice date compared across documents (numeric dates read both ways).

PR 2 (this branch): extraction fields, evidence, UI, stale check.

- Schema version 3: optional `freight_charges`, `insurance_charges`, `tax_amount`, `discount_amount` on the invoice, optional `invoice_date` on the packing list and certificate. Mapped into the cross-check. Prompt gives a one-line meaning for each.
- Evidence now has to show the value, not just exist: `evidence_verified: 'unsupported_value'` when the quote is in the document but does not contain the value (formatting, dates, countries and currencies are tolerated). Status becomes uncertain, confidence at most 0.5. The review screen says "The quote is in the document but does not show this value".
- Stale cross-check: `GET /shipments/:id/discrepancies` and the run response return `stale`. True when a review was saved after the run or the approved set changed. The Cross-check page shows a warning and the run button. `isCrossCheckStale` is in core.

### Behaviour changes to know about

- `invoiceTotalVsLines` without itemized charges is medium, not high.
- Documents extracted before this change have schema version 2; they still work, the cache just will not reuse them (a re-run reads the new fields).

### Not done

- The review screen shows no totals arithmetic hint.
- A lane/weight unit conversion by the AI (for example 0.45 tonnes written as 450 kg) is flagged as unsupported, on purpose.
- Not run here: zod and Express based tests (no packages in the sandbox), full lint, the UI in a browser. CI runs them.

## Day 4: 2026-11-24 (started early), Crisis simulation frontend (in progress)

### Completed (PR from `feat/day4-scenario-ui`)

- Route page (`/shipments/:id/route`): new "What if?" panel (`ScenarioPanel.jsx`) to close a port or a lane, reopen it, switch between saved scenarios, delete one, or reset to the original route. Every change re-runs `POST /api/scenarios/:id/simulate`.
- `SimulationSummary.jsx`: status banner, the API's deterministic explanation, original and rerouted path, before/after cards for time, cost and risk with the change, and the illustrative label. Handled states: rerouted, unaffected, no alternative, origin closed, destination closed, no original route; loading, saving and error with "Try again".
- Map shows the original route, the rerouted route, closed lanes as blocked legs and closed ports as warning rings.
- New read-only `GET /api/ports/network` (ports and lanes with ids), because the UI needs ids to name what it closes. No migration.
- Pure logic in `lib/scenarioView.js` with 20 tests (pass); 3 API tests for the network endpoint (pass).

### Not done

- The Playwright run at 1280px and 390px with saved screenshots is NOT done: React and Vite cannot be installed in this sandbox and the app needs Supabase sign-in. Needs to be run on the owner's machine.
- The UI itself has not been rendered or clicked through anywhere yet. Syntax and the lint rules that can run here pass; CI runs the build.
- A lane effect closes one direction only; there is no "both directions" shortcut.

## Day 3: 2026-11-24 (started early), Crisis simulation backend (in progress)

### Completed (PR from `feat/day3-scenarios`)

- New module `apps/api/src/modules/scenarios/` (schemas, view, service, handlers, routes), mounted at `/api/scenarios` behind sign-in. Endpoints and result shape: `docs/API_SCENARIOS.md`.
- No migration needed: `disruption_scenarios`, `scenario_effects` and `route_results` from 0001 are enough. Limit: `route_results` cannot hold a "no route" outcome (its totals are NOT NULL), so those outcomes are returned and audit-logged, not stored.
- Uses core's `simulateDisruption` unchanged. Unknown ports and lanes give 422. Deleting a scenario first deletes its route results, because the foreign key would otherwise turn them into baseline rows.
- 27 tests in `apps/api/test/scenarios.test.js` (pass in the sandbox), plus schema and router tests in `scenarioSchemas.test.js` (need zod; not run here).

### Not done

- Full suite, lint and CI not run here (no zod, express or eslint in the sandbox). CI will run them.
- Frontend is Day 4.

## Day 2: 2026-11-24, Deployment and reliability (in progress)

### Completed (code written, not run)

- `app.set('trust proxy', TRUST_PROXY_HOPS)`, default 1; `createApp` takes `rateLimitMax` so tests can lower the limit. Tests added in `apps/api/test/app.test.js` for per-client rate-limit keys and for spoofed `X-Forwarded-For` prefixes.
- `.github/workflows/ci.yml`: secret scan, lint, format check, test, web build.
- `apps/web/vercel.json` (SPA rewrite), `render.yaml`, `docs/DEPLOYMENT.md` (click-by-click steps).
- `scripts/smoke-test.mjs` for the deployed API. `/api/health` already existed and is covered by `app.test.js`.
- `GEMINI_MODEL`: web search found no shutdown date for `gemini-3.5-flash-lite` (deprecations page snippets and third-party trackers say "no shutdown date announced"). Google's pages returned 403 to the fetch tool, so this is not read from the official page directly.

- ESLint React plugins added after CI failed on 205 false "unused" errors (PR #24 merged, CI green, 618 tests pass locally).
- Stuck documents (PR from `feat/day2-stuck-documents`): migration `0003_documents_processing_started_at.sql`; `markProcessing` stamps it; `failStaleDocuments` marks a document `failed` when it is read while `processing`, not running in this process, and older than 2 minutes (or has no timestamp). It uses the caller's own client, so no service-role key. This replaces the playbook's "startup sweep", which would need the service-role key at boot (approved only for the Day 6 status write). Tradeoff: a stuck document is fixed when someone opens it, not at boot.

### Not done

- Deployment: on hold (no card for Render or Vercel). The hackathon needs a live URL, so a card-free host is still to be chosen.
- Render's proxy hop count could not be confirmed from Render's docs (403). 1 is assumed; verification steps are in `docs/DEPLOYMENT.md`.

### Tests performed

- None. `node_modules` is not installed in this sandbox. Owner to run `npm ci && npm test && npm run lint && npm run format:check`; CI will do it on the PR.

## Day 1: 2026-11-22 (session run on Nov 22 for the Nov 23 plan), core correctness

Branch: `feat/day1-core-correctness`. Started from `main` at `c761043` (PRs #19 and #20 merged, working tree clean, level with `origin/main`).

### Environment limits in this session (read first)

- The sandbox network is `INTEGRATIONS_ONLY`. `npm install` fails with `403 Forbidden` for every package (`express`, `react`, `zod`, `eslint` all tested). So `node_modules` could not be installed.
- Because of that: no ESLint run, no web production build, no browser/Playwright test, no real Gemini call (Gemini host unreachable), no Supabase SQL check. None of these were run. They need to be done on the owner's machine or in CI.
- To run API tests that import `@portchimera/core`, a local symlink `node_modules/@portchimera/core -> packages/core` was created (what `npm install` does for workspaces). `node_modules` is git-ignored.

### Completed

- **Task 1, baseline** (see numbers below).
- **Task 7, shipment status derivation:** new pure function `deriveShipmentStatus` in `packages/core/src/shipment/status.js`. New `syncShipmentStatus` in `apps/api/src/modules/shipments/statusSync.js`, called after upload, extraction start, extraction finish or failure, document review, cross-check run, and discrepancy decision. Failures are logged and never undo the user's action. Each change is audited as `shipment.status_changed` (from, to). `cleared` is never derived and never overwritten.
- **Dashboard:** counts already came from the stored `status`, which is now truthful. Replaced the always-zero "Cleared" tile with "AI pre-cleared" (hint: internal label, not customs clearance). The "Cleared" badge only shows if a shipment has that status.
- **Task 9, error boundaries:** `ErrorBoundary` component. Root level in `main.jsx`; page level in `AppLayout.jsx` (sidebar and header stay usable; navigating clears the error). Helper `describeCrash` is unit-tested. The component itself was not rendered (no React install).
- **Task 6, diagnostics:** retry on timeout/429/5xx already existed and is tested. Added: an upstream 4xx now logs `HTTP <code>, <GOOGLE_STATUS>` (for example `HTTP 404, NOT_FOUND` for a retired model), never the message text. Zod validation issues already log path only.
- **Task 8, design only:** `docs/DESIGN_STATUS_PROTECTION.md`. Key finding: the API writes as the signed-in user, so the database cannot tell an API write from a forged REST write. Needs the owner's decision (Option A or D).
- **Docs:** `.kiro/steering/architecture.md` module layout now matches the code (no `controller.js` / `repo.js`).

### Status rules implemented (for the owner to confirm)

| Situation                                                                   | Status                                 |
| --------------------------------------------------------------------------- | -------------------------------------- |
| Any document being read by AI                                               | `ai_processing`                        |
| Any document extracted and waiting for approval                             | `requires_review`                      |
| Not all three required document types approved (includes none, failed)      | `submitted`                            |
| All approved, cross-check never run, or an approval is newer than the check | `requires_review`                      |
| Cross-check has an open discrepancy                                         | `requires_review`                      |
| All approved, check is current, no open discrepancy                         | `ai_pre_cleared` (internal label only) |

### Not done on Day 1 (needs the owner or a machine with network)

- Task 2 RLS/policy SQL check: the query must be run in the Supabase SQL Editor (not run).
- Task 3: GitHub "MIT License" detection and the 2026 Devpost rules (not checked; no GitHub web access from here).
- Task 4, Gemini model: official Google pages returned 403 to the fetch tool. Search results (third-party summaries quoting Google's models page) say Gemini 2.5 Flash and Pro are scheduled to be rerouted on 2026-12-01, and that Google recommends `gemini-3.8-flash` or 3.5 Flash-Lite for new projects. `GEMINI_MODEL` was NOT changed (it is an env var, not code). The owner must confirm the exact model code on the AI Studio page and set it in `apps/api/.env` and in Render.
- Task 5, real Gemini run on the three synthetic PDFs: not run (no network from the sandbox, and the key must stay local).
- Task 6 cache versioning: not changed. `SCHEMA_VERSION = 2` already gates cache hits; no change was needed from what was inspected.

### Pull requests

- https://github.com/Zee-hub-496/PortChimera/pull/21 (open, not merged).

### Files changed

- Added: `packages/core/src/shipment/status.js`, `packages/core/test/shipmentStatus.test.js`, `apps/api/src/modules/shipments/statusSync.js`, `apps/api/test/shipmentStatusSync.test.js`, `apps/web/src/components/ErrorBoundary.jsx`, `apps/web/src/lib/crashInfo.js`, `apps/web/test/crashInfo.test.js`, `docs/DESIGN_STATUS_PROTECTION.md`.
- Modified: `packages/core/src/index.js`, `apps/api/src/modules/documents/{service,handlers,processJob}.js`, `apps/api/src/modules/crosscheck/service.js`, `apps/api/src/ai/geminiProvider.js`, `apps/api/test/documents/documentsApi.test.js`, `apps/api/test/ai/geminiProvider.test.js`, `apps/web/src/main.jsx`, `apps/web/src/layouts/AppLayout.jsx`, `apps/web/src/pages/Dashboard.jsx`, `apps/web/test/overviewStats.test.js`, `.kiro/steering/architecture.md`, `docs/DAILY_PROGRESS.md` (also Prettier-formatted, it already failed the format check on `main`), `docs/PORTCHIMERA_EXECUTION_PLAYBOOK.md` (Prettier whitespace only).

### Database migrations

- None. No migration was written or applied.

### Tests performed (all are automated `node:test` with a fake database; no real Supabase, Gemini or browser)

Baseline on `main` (before changes), run per group because the API group cannot fully load:

| Group          | Tests | Pass | Fail | Note                                                                             |
| -------------- | ----- | ---- | ---- | -------------------------------------------------------------------------------- |
| core + scripts | 190   | 190  | 0    |                                                                                  |
| api            | 203   | 198  | 5    | `ERR_MODULE_NOT_FOUND` for `express` / `zod` (not installed). Not a code failure |
| web            | 147   | 147  | 0    |                                                                                  |
| **Total**      | 540   | 535  | 5    | The audit's "about 540" figure matches                                           |

After changes:

| Group          | Tests | Pass | Fail |
| -------------- | ----- | ---- | ---- |
| core + scripts | 213   | 213  | 0    |
| api            | 218   | 213  | 5    |
| web            | 151   | 151  | 0    |
| **Total**      | 582   | 577  | 5    |

- The same 5 API suites fail as in the baseline (`extractionSchema`, `app`, `authRoutes`, `envProduction`, `shipmentSchemas`), all because `express` / `zod` cannot be installed here. They must be run in CI or locally.
- New tests: 23 core (every status transition, approval revoked, all discrepancies resolved, stale check, input validation), 10 API status-sync (ownership, error handling, cleared preserved, full mismatch and consistent flows), 3 API document-flow status checks, 2 Gemini 4xx diagnostics, 3 `describeCrash`, 1 dashboard count consistency.
- `npm run scan:secrets`: passed (278 files).
- `prettier --check`: run on touched code and docs, see the PR for the final result.
- NOT run: `eslint` (missing `@eslint/js`), `vite build`, browser tests at 1280px and 390px, real Gemini, real Supabase, two-user isolation against a real database.

### Owner-run checks on Windows (Node 22, Prettier 3.10.1), branch `feat/day1-core-correctness`

- `npm test`: **615 tests, 615 pass, 0 fail** (the 5 suites that could not load in the sandbox load and pass here; that is why the count is higher than the sandbox's 582).
- `npm run build -w @portchimera/web`: built. Warning: `index` chunk is 828 kB (over 500 kB). Already planned for Day 7.
- `npm run format:check`: passed, after `git restore .` re-created 40 files that still had CRLF line endings from a checkout made before `.gitattributes` existed. No content changed.
- `npm run lint`: 208 errors. 2 were real unused variables in test files (fixed in commit `a357094`). The other 206 are false positives: `eslint.config.js` has no React/JSX support, so every component used only in JSX looks unused, plus one unknown `react-hooks/exhaustive-deps` rule. This predates Day 1. Fix needs `eslint-plugin-react` and `eslint-plugin-react-hooks` (new dev dependencies, owner approval pending).
- **Real end-to-end status flow (owner, local app, real Gemini, real Supabase, new user, demo PDFs):** shipment `DEMO-001` (CNSHA to PKKHI) went Submitted -> AI processing -> Requires review -> (3 approvals) -> Requires review -> cross-check -> Requires review (1 High finding: gross weight 500 kg vs 650 kg, 23.1%) -> Resolve -> **AI pre-cleared**. Dashboard: Total 1, Requires review 0, AI pre-cleared 1, badges match. Checked at desktop and at iPhone 16 width (393 px): layout fine. Screenshots shared in chat, not saved to the repo.
- **AI reading error seen:** Gemini returned wrong net weights on the demo invoice and packing list. The owner corrected them in review to the printed values (200 kg and 250 kg per line). After that, net weight was compared with no finding (invoice has no printed total net, so the line sum 450 kg was compared with the packing list total 450 kg). Exact AI values not yet recorded. Input for Day 5 (evidence must support the value).
- **Console error seen:** `Uncaught TypeError: Cannot read properties of undefined (reading 'save')` from `leaflet.js`, shown while on the Dashboard after using the device toolbar. Dashboard has no map, so it most likely comes from a Leaflet canvas map (`MaritimeMap.jsx`, unchanged by Day 1) being removed or resized during an animation. Not reproduced yet; no visible effect. Open issue.
- **Error boundary (owner, local browser, iPhone 16 width 393 px):** a temporary `throw new Error('test crash')` in `Settings.jsx` showed the page-level fallback card ("This page hit an unexpected problem", Try again, Go to dashboard) with the header still usable, not a white screen. Console showed React handing the error to `ErrorBoundary` and the `ui_crash` log with name and message only. The test line was not committed.
- The Leaflet `reading 'save'` console error appeared 3 more times during this session. Still open.
- Not yet done by the owner: Supabase RLS queries, AI Studio model names, GitHub license, Devpost rules.

### Unresolved bugs

- Everything in playbook section 6 for Days 2 to 7 is still open.
- Status cannot yet be protected in the database (design pending approval; ships Day 6).
- Status is recomputed by separate reads and one write, so two events at the very same moment can leave an older result until the next event. Low risk; documented in the code.
- Shipments created before this change still show `submitted` until their next event (upload, review, cross-check, decision).
- `product.md` steering still says "17-day MVP", "seven pages" and lists a crisis page as out of scope. Not edited; needs the owner's decision.

### Blockers

- None for Day 2 code. The Kiro Web sandbox cannot install npm packages or reach Gemini/Supabase, so every install, lint, build, browser and real-API check is run by the owner on Windows (`D:\KIRO\PortChimera`). Day 2 CI will take over the install/test/lint/build part.

### Day 1 close-out (PR #21 merged 2026-11-23 14:12 UTC as `c8b9bc9`)

- Day 1 acceptance criteria met and verified by the owner: tests green (615/615), status moves through every state with real data, dashboard counts match, error boundary shows a recoverable fallback.
- **Owner decisions (2026-11-23):**
  1. Status protection: **Option A approved** (service-role key on the server only, for the single status write). Ships Day 6. `docs/DESIGN_STATUS_PROTECTION.md` updated.
  2. `GEMINI_MODEL`: owner's working local value is **`gemini-3.5-flash-lite`** (the model that extracted the three demo PDFs). Use the same value in Render on Day 2. Not yet confirmed against Google's official deprecation page; Day 2 should re-check it with a web search.
  3. `product.md` steering: **updated** (sprint scope, crisis simulation in scope on the route page, HS-code module out of scope, real page list).
  4. ESLint React plugins: **not answered yet**. Ask at the start of Day 2; CI lint depends on it.
  5. Optional note on High/Critical decisions: not answered yet.
- **Owner checks still open:** Supabase RLS queries (tables with RLS off; `shipments` policies), GitHub "MIT license" detection, Devpost 2026 rules, the exact wrong net weights Gemini returned.
- **Safety note:** during testing the owner edited `apps/web/src/pages/Login.jsx` to show a personal login and password. This was not committed and was restored. Never commit real credentials; a demo account is a Dec 3 decision.

### Next session's starting point

1. Start from an updated `main` (Day 1 PR #21 and this close-out PR merged).
2. Ask the owner about the ESLint plugins (needed for CI lint) and the optional decision note. `GEMINI_MODEL` and status protection are decided.
3. Day 2 tasks from the playbook: GitHub Actions CI; `app.set('trust proxy', 1)` with a rate-limit test (check Render's proxy hop count); `/api/health` smoke test; startup sweep for documents stuck in `processing` (additive migration for `processing_started_at`, needs owner approval); Vercel (`vercel.json` SPA rewrite) and Render (`render.yaml` or documented settings); env vars in dashboards only; CORS set to the Vercel URL.
4. Deployment steps happen in the owner's Vercel, Render and Supabase dashboards. Give click-by-click instructions; never ask for secrets in chat.

---

## Project HQ setup: 2026-11-22

### Completed

- Read the repository: README, all `docs/`, all `.kiro/steering/` files, migrations, API and web structure.
- Spot-checked audit findings against the code (results in playbook section 6).
- Created `docs/PORTCHIMERA_EXECUTION_PLAYBOOK.md`, `docs/DAILY_PROGRESS.md`, `.kiro/steering/09-kiroween-execution.md`.
- No application source code, migration or existing steering file was changed.

### Pull requests

- Documentation-only PR from branch `docs/hq-execution-playbook` (link added after creation).

### Files changed

- Added: `LICENSE` (MIT), `docs/PORTCHIMERA_EXECUTION_PLAYBOOK.md`, `docs/DAILY_PROGRESS.md`, `.kiro/steering/09-kiroween-execution.md`.

### Tests performed

- None. `node_modules` is not installed in this workspace, so `npm test` was not run. Baseline is a Day 1 task. The "about 540 tests" figure is from the audit and is unverified.

### Findings confirmed in code (details in playbook)

- No shipment status writes; no React error boundary; no scenario API or UI; no `trust proxy`; in-memory `activeJobs` set; no document delete/replace route; no CI or deploy config.
- Shipment owners can update any column of their shipments through Supabase REST (RLS policy allows it).
- No `LICENSE` file.

### Unresolved bugs

- All items in the playbook section 6 table not yet fixed.

### Blockers

- None open. Owner confirmed: MIT license (holder `Zee-hub-496`); migrations 0001 and 0002 applied (16 tables, 0002 columns present); Gemini key set locally and extraction of all three PDFs works (owner-reported).

### Next session's starting point

Day 1 (Nov 23). Day 1 also runs the read-only RLS check: list tables with RLS off (expect none) and the `shipments` policies (expect `shipments_owner_update`, the known gap). Start with: `npm install`, `npm test`, record the baseline, then follow the Day 1 task list in the playbook.
