// Saves a real GDELT news result as the fallback snapshot the API shows when the live search is
// slow or refused. Run it when GDELT answers (see npm run probe:gdelt), then commit the file.
// Run: npm run snapshot:news     (can take a few minutes: GDELT is slow and rate limited)
// Writes: apps/api/data/news-snapshot.json. Nothing here is made up: it is what GDELT returned.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createNewsService } from '../apps/api/src/modules/intelligence/newsService.ts';
import { serializeSnapshot } from '../apps/api/src/modules/intelligence/snapshot.ts';

const service = createNewsService({
  fetchImpl: (url, init) => fetch(url, init),
  timeoutMs: 60_000,
  retries: 3,
  requestGapMs: 12_000,
  logger: { warn: (...a) => console.log('  warning:', ...a) },
});

console.log('Fetching from GDELT. This can take a few minutes. Please wait...');
try {
  const result = await service.getNews({ force: true });
  if (result.fromSnapshot || result.queriesOk === 0 || result.events.length === 0) {
    console.error('GDELT gave no usable result. Nothing was written. Try again in a few minutes.');
    process.exit(1);
  }
  const file = new URL('../apps/api/data/news-snapshot.json', import.meta.url);
  mkdirSync(new URL('../apps/api/data/', import.meta.url), { recursive: true });
  writeFileSync(file, serializeSnapshot(result));
  console.log(
    `Saved ${result.events.length} events from ${result.queriesOk} of ${result.queriesOk + result.queriesFailed} searches (fetched ${result.fetchedAt}).`,
  );
  console.log('File: apps/api/data/news-snapshot.json. Review it, then commit it.');
} catch (err) {
  console.error(`Failed: ${err?.message ?? err}. Nothing was written.`);
  process.exit(1);
}
