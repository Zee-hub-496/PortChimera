import { expect, test } from '@playwright/test';

// Public pages: no account needed. Written, NOT RUN (Playwright is not installed in the agent sandbox).

test.describe('landing page and guest demo', () => {
  test('the landing page shows the headline and a working demo link', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Understand the disruption',
    );
    await page.getByRole('link', { name: 'Explore Interactive Demo' }).first().click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(page.getByText('DEMO MODE')).toBeVisible();
  });

  test('the demo finds the planted 500 kg against 650 kg difference', async ({ page }) => {
    await page.goto('/demo');
    await page.getByRole('button', { name: 'Run cross-check' }).click();
    await expect(page.getByText('500 kg').first()).toBeVisible();
    await expect(page.getByText(/650 kg/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Correct the packing list to 500 kg' }).click();
    await page.getByRole('button', { name: 'Run cross-check' }).click();
    await expect(page.getByText('No differences found')).toBeVisible();
  });

  test('closing a port on the demo route shows a before and after result', async ({ page }) => {
    await page.goto('/demo');
    await page.getByRole('tab', { name: /Route and crisis/ }).click();
    const close = page.getByRole('button', { name: /^Close / }).first();
    await close.click();
    await expect(page.getByText(/Before the closure/)).toBeVisible();
  });

  test('the demo tabs work with the keyboard and the demo never calls the API', async ({
    page,
  }) => {
    const apiCalls: string[] = [];
    page.on('request', (r) => {
      if (new URL(r.url()).pathname.startsWith('/api/') && !r.url().includes('/api/health')) {
        apiCalls.push(r.url());
      }
    });
    await page.goto('/demo');
    await page.getByRole('tab', { name: /Documents and cross-check/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Route and crisis/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(apiCalls).toEqual([]);
  });

  test('no horizontal scroll on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of ['/', '/demo', '/login']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
