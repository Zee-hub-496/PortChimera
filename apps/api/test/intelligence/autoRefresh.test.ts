import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAutoRefresh } from '../../src/modules/intelligence/autoRefresh.ts';

const quiet = { warn() {} };

test('asks news and energy once at start and again on every tick', async () => {
  let news = 0;
  let energy = 0;
  const auto = startAutoRefresh({
    news: { getNews: async () => ((news += 1), {} as never) },
    energy: { getEnergy: async () => ((energy += 1), {} as never) },
    intervalMs: 3_600_000,
    logger: quiet,
  });
  await auto.tick();
  assert.equal(news, 1);
  assert.equal(energy, 1);
  await auto.tick();
  assert.equal(news, 2);
  assert.equal(energy, 2);
  auto.stop();
});

test('a failing news call is logged and does not stop the energy call', async () => {
  const logs: unknown[][] = [];
  let energy = 0;
  const auto = startAutoRefresh({
    news: { getNews: async () => Promise.reject(new Error('boom')) },
    energy: { getEnergy: async () => ((energy += 1), {} as never) },
    intervalMs: 3_600_000,
    logger: { warn: (...a: unknown[]) => void logs.push(a) },
  });
  await auto.tick();
  assert.equal(energy, 1);
  assert.equal(logs[0]?.[0], 'auto_refresh_failed');
  auto.stop();
});

test('overlapping ticks share one round', async () => {
  let news = 0;
  const auto = startAutoRefresh({
    news: { getNews: async () => ((news += 1), {} as never) },
    energy: { getEnergy: async () => ({}) as never },
    intervalMs: 3_600_000,
    logger: quiet,
  });
  await Promise.all([auto.tick(), auto.tick()]);
  assert.equal(news, 1);
  auto.stop();
});
