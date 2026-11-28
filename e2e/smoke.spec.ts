import { expect, test } from '@playwright/test';
import { API_URL, SKIP_REASON, account, accessToken, createShipment, signIn } from './helpers.ts';

const A = account('E2E_USER');
const B = account('E2E_USER2');

test.describe('without an account', () => {
  test('a signed-out visitor is sent to the login page from every new page', async ({ page }) => {
    for (const path of [
      '/intelligence/world-monitor',
      '/intelligence/energy',
      '/intelligence/exposure',
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('the API refuses the intelligence and assistant routes without a token', async ({
    request,
  }) => {
    for (const [method, path] of [
      ['GET', '/api/intelligence/news'],
      ['GET', '/api/intelligence/energy'],
      ['GET', '/api/intelligence/exposure/6f1c1b0e-7a58-4a52-9b9a-0f3f3a1c2d3e'],
      ['POST', '/api/assistant/chat'],
    ] as const) {
      const res = await request.fetch(`${API_URL}${path}`, {
        method,
        data: method === 'POST' ? { message: 'hi' } : undefined,
      });
      expect(res.status(), `${method} ${path}`).toBe(401);
    }
  });
});

test.describe('signed in', () => {
  test.skip(!A, SKIP_REASON);

  test.beforeEach(async ({ page }) => {
    await signIn(page, A!);
  });

  test('World Monitor shows reports or an honest state, with official links and no "LIVE" badge', async ({
    page,
  }) => {
    await page.goto('/intelligence/world-monitor');
    await expect(page.getByRole('heading', { name: 'World Monitor' })).toBeVisible();
    // Either reports, an empty state or an error state. All three are honest answers.
    const reports = page.locator('article');
    const noEvents = page.getByText('No shipping events found right now');
    const noMatch = page.getByText('No events match these filters');
    const feedError = page.getByText('The news feed is not available');
    await expect(reports.first().or(noEvents).or(noMatch).or(feedError)).toBeVisible({
      timeout: 90_000,
    });
    await expect(page.getByRole('link', { name: /UKMTO/ }).first()).toBeVisible();
    await expect(page.getByText(/^live$/i)).toHaveCount(0);
    // Each report links to its original source in a new tab.
    const first = page.locator('article h3 a').first();
    if (await first.count()) {
      await expect(first).toHaveAttribute('target', '_blank');
      await expect(first).toHaveAttribute('rel', /noopener/);
    }
  });

  test('World Monitor search narrows the list and can be cleared', async ({ page }) => {
    await page.goto('/intelligence/world-monitor');
    await expect(page.locator('article').first()).toBeVisible({ timeout: 90_000 });
    const before = await page.locator('article').count();
    await page.getByLabel('Search headlines').fill('zzzz-no-such-headline');
    await expect(page.getByText('No events match these filters')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.locator('article')).toHaveCount(before);
  });

  test('Energy Watch shows prices from EIA or says it is not set up, never an invented number', async ({
    page,
  }) => {
    await page.goto('/intelligence/energy');
    await expect(page.getByRole('heading', { name: 'Energy Watch' })).toBeVisible();
    const notSetUp = page.getByText('Energy data is not set up yet');
    const price = page.getByText('USD per barrel');
    const failed = page.getByText('Energy data is not available');
    await expect(notSetUp.or(price).or(failed)).toBeVisible({ timeout: 60_000 });
    if (await price.count()) await expect(page.getByText(/not a freight rate/)).toBeVisible();
  });

  test('Shipment Exposure compares a new Rotterdam to Karachi shipment with the news', async ({
    page,
  }) => {
    const made = await createShipment(page, 'NLRTM', 'PKKHI');
    await page.goto(`/intelligence/exposure?shipment=${made.id}`);
    await expect(page.getByRole('heading', { name: 'Shipment Exposure' })).toBeVisible();
    await expect(page.getByText('Rotterdam >')).toBeVisible({ timeout: 90_000 });
    await expect(
      page
        .getByText(/No known exposure|Regional match|Route exposure|Official closure on the route/)
        .first(),
    ).toBeVisible();
    await expect(page.getByText(/never changes a shipment/)).toBeVisible();
    await expect(
      page.getByText(/Compared with \d+ reports?|No news could be loaded/),
    ).toBeVisible();
  });

  test('Chimera Copilot opens with suggestions and a privacy notice, and Escape closes it', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Open Chimera Copilot' }).click();
    const dialog = page.getByRole('dialog', { name: 'Chimera Copilot' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Privacy:/)).toBeVisible();
    await expect(dialog.getByText('What is happening in the Gulf?')).toBeVisible();
    // Questions about a shipment are only offered when a shipment is on screen.
    await expect(dialog.getByText('Explain the document discrepancy.')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open Chimera Copilot' })).toBeFocused();
  });

  test('Chimera Copilot answers a general question (uses Gemini quota, set E2E_COPILOT=1)', async ({
    page,
  }) => {
    test.skip(process.env.E2E_COPILOT !== '1', 'Set E2E_COPILOT=1 to spend one Gemini request.');
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Open Chimera Copilot' }).click();
    await page.getByRole('button', { name: 'Summarize recent maritime incidents.' }).click();
    const log = page.getByRole('log', { name: 'Conversation' });
    await expect(log.getByText('Copilot says:')).toBeVisible({ timeout: 60_000 });
    await expect(log).not.toContainText(/https?:\/\//);
  });

  test('on a phone the menu opens as a drawer with the Maritime Intelligence group', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Navigation' });
    await expect(drawer.getByText('Maritime Intelligence')).toBeVisible();
    await drawer.getByRole('link', { name: 'World Monitor' }).click();
    await expect(page).toHaveURL(/\/intelligence\/world-monitor/);
    await expect(drawer).toBeHidden();
    // No sideways scrolling on the new page.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('on a phone the Copilot fills the screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Open Chimera Copilot' }).click();
    const box = await page.getByRole('dialog', { name: 'Chimera Copilot' }).boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(385);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(840);
  });
});

test.describe('two users', () => {
  test.skip(!A || !B, SKIP_REASON);

  test("a second user cannot see or use the first user's shipment anywhere", async ({
    browser,
  }) => {
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();
    try {
      await signIn(pageA, A!);
      const shipment = await createShipment(pageA, 'NLRTM', 'PKKHI');

      await signIn(pageB, B!);
      // The page for that shipment says it does not exist.
      await pageB.goto(`/shipments/${shipment.id}`);
      await expect(pageB.getByText('Shipment not found')).toBeVisible({ timeout: 60_000 });
      // It is not offered in the exposure picker.
      await pageB.goto('/intelligence/exposure');
      await expect(pageB.getByRole('heading', { name: 'Shipment Exposure' })).toBeVisible();
      await expect(pageB.getByRole('option', { name: new RegExp(shipment.number) })).toHaveCount(0);

      // The API answers 404 for the exposure, the simulation and the Copilot.
      const token = await accessToken(pageB);
      const headers = { Authorization: `Bearer ${token}` };
      const exposure = await pageB.request.get(
        `${API_URL}/api/intelligence/exposure/${shipment.id}`,
        { headers },
      );
      expect(exposure.status()).toBe(404);
      const simulate = await pageB.request.post(
        `${API_URL}/api/intelligence/exposure/${shipment.id}/simulate`,
        { headers, data: { eventId: 'deadbeef' } },
      );
      expect(simulate.status()).toBe(404);
      const chat = await pageB.request.post(`${API_URL}/api/assistant/chat`, {
        headers,
        data: { message: 'Explain my shipment', shipmentId: shipment.id },
      });
      expect([404, 503]).toContain(chat.status()); // 503 only if the assistant is not set up
      if (chat.status() === 503)
        test.info().annotations.push({
          type: 'note',
          description: 'Copilot not configured: 404 check for chat not exercised',
        });
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });
});
