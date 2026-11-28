import { defineConfig } from '@playwright/test';

// Browser smoke tests. They need Playwright installed (see e2e/README.md) and two TEST accounts
// that exist in Supabase. Credentials come from environment variables and are never committed.
// Run against the local app (default) or a deployed copy by setting E2E_BASE_URL.
export default defineConfig({
  testDir: './e2e',
  timeout: 120_000, // the free API host can take about a minute to wake up
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1, // the tests share two accounts
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    viewport: { width: 1366, height: 768 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
