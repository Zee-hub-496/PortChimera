import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export interface Account {
  email: string;
  password: string;
}

/** Reads a test account from the environment. Returns null when it is not set. */
export function account(prefix: 'E2E_USER' | 'E2E_USER2'): Account | null {
  const email = process.env[`${prefix}_EMAIL`];
  const password = process.env[`${prefix}_PASSWORD`];
  return email && password ? { email, password } : null;
}

export const SKIP_REASON =
  'Set E2E_USER_EMAIL, E2E_USER_PASSWORD, E2E_USER2_EMAIL and E2E_USER2_PASSWORD to run this test.';

/** Where the API is. Defaults to the web address, which proxies /api in local development. */
export const API_URL =
  process.env.E2E_API_URL ?? process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export async function signIn(page: Page, who: Account): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password', { exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  // The first request can wake a sleeping API, so allow a long wait.
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 90_000 });
}

/** Creates a shipment through the form and returns its number and id (read from the address). */
export async function createShipment(
  page: Page,
  from = 'NLRTM',
  to = 'PKKHI',
): Promise<{ number: string; id: string }> {
  const number = `E2E-${Date.now().toString(36).toUpperCase()}`;
  await page.goto('/shipments');
  await page.getByLabel('Shipment number').fill(number);
  await page.getByLabel('Origin port').selectOption(from);
  await page.getByLabel('Destination port').selectOption(to);
  await page.getByRole('button', { name: 'Create shipment' }).click();
  await page
    .getByRole('link', { name: new RegExp(number) })
    .first()
    .click();
  await expect(page).toHaveURL(/\/shipments\/[0-9a-f-]{36}/);
  const id = /\/shipments\/([0-9a-f-]{36})/.exec(page.url())?.[1];
  if (!id) throw new Error('Could not read the shipment id from the address');
  return { number, id };
}

/** The signed-in user's access token, read from the browser's Supabase session. */
export async function accessToken(page: Page): Promise<string> {
  const token = await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (/^sb-.+-auth-token$/.test(key)) {
        const parsed = JSON.parse(localStorage.getItem(key) ?? 'null') as {
          access_token?: string;
        } | null;
        if (parsed?.access_token) return parsed.access_token;
      }
    }
    return null;
  });
  if (!token) throw new Error('No Supabase session found in the browser');
  return token;
}
