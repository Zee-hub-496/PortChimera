# Browser smoke tests (Playwright)

Status: written, **NOT RUN yet** (the agent sandbox cannot install Playwright). Run them on a machine with internet access. Nothing here is marked PASS until someone runs it and writes the result in `docs/E2E_CHECKLIST.md`.

## Set up once

```powershell
npm install --save-dev @playwright/test
npx playwright install chromium
```

Commit the changed `package.json` and `package-lock.json`.

## Test accounts

Use two dedicated TEST accounts in your Supabase project (for example `alice@example.com` and `bob@example.com`). Never use a real person's account and never commit passwords. Set them in PowerShell for the current window only:

```powershell
$env:E2E_USER_EMAIL = "alice@example.com"
$env:E2E_USER_PASSWORD = "..."
$env:E2E_USER2_EMAIL = "bob@example.com"
$env:E2E_USER2_PASSWORD = "..."
```

## Run

Start the API and the web app first (`npm run dev:api`, `npm run dev:web`), then:

```powershell
npm run e2e
```

Tests that need an account are skipped (not passed) when the variables are missing. The Copilot answer test spends one Gemini request and runs only with `$env:E2E_COPILOT = "1"`.

To test a deployed copy: `$env:E2E_BASE_URL = "https://port-chimera.vercel.app"` and `$env:E2E_API_URL = "https://portchimera.onrender.com"`. The first sign-in can take about a minute while the API wakes up.

The tests create shipments named `E2E-...` in the test accounts. Delete them in Supabase when you want a clean slate. Reports are written to `playwright-report/` and `test-results/` (both ignored by Git).
