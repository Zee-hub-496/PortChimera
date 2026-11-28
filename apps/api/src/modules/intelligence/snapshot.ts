import {
  EVENT_CATEGORIES,
  RELEVANCE_LEVELS,
  classifySource,
  cleanText,
  hasClosureLanguage,
  matchGeography,
  normalizeUrl,
  scoreRelevance,
} from '@portchimera/core/v2';
import type { DisruptionEvent } from '@portchimera/core/v2';
import type { NewsSnapshot } from './newsService.ts';

export const SNAPSHOT_KIND = 'portchimera-news-snapshot';
const MAX_FILE_CHARS = 1_500_000;
const MAX_EVENTS = 300;

const isStr = (v: unknown): v is string => typeof v === 'string';
const strArray = (v: unknown): string[] | null =>
  Array.isArray(v) && v.every(isStr) ? (v as string[]) : null;

/**
 * Reads the saved news snapshot (a JSON file shipped with the app, written by
 * `npm run snapshot:news` from real GDELT results). The file is checked like any other input:
 * bad events are dropped, text is cleaned again and the source class is recomputed from the URL,
 * so editing the file cannot make an item "official". Returns null if nothing usable is left.
 */
export function loadNewsSnapshot(text: string): NewsSnapshot | null {
  if (text.length > MAX_FILE_CHARS) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const file = raw as {
    kind?: unknown;
    version?: unknown;
    fetchedAt?: unknown;
    events?: unknown;
  } | null;
  if (
    file === null ||
    typeof file !== 'object' ||
    file.kind !== SNAPSHOT_KIND ||
    file.version !== 1
  )
    return null;
  if (!isStr(file.fetchedAt) || !Number.isFinite(Date.parse(file.fetchedAt))) return null;
  if (!Array.isArray(file.events)) return null;

  const events: DisruptionEvent[] = [];
  let malformed = 0;
  for (const item of file.events.slice(0, MAX_EVENTS)) {
    const e = item as Record<string, unknown> | null;
    const regionIds = strArray(e?.regionIds);
    const chokepointIds = strArray(e?.chokepointIds);
    const portCodes = strArray(e?.portCodes);
    const loc = e?.location as { lat?: unknown; lon?: unknown } | null | undefined;
    const location =
      loc === null || loc === undefined
        ? null
        : typeof loc.lat === 'number' && typeof loc.lon === 'number'
          ? { lat: loc.lat, lon: loc.lon }
          : undefined;
    if (
      e === null ||
      typeof e !== 'object' ||
      !isStr(e.id) ||
      !isStr(e.headline) ||
      !isStr(e.url) ||
      !isStr(e.source) ||
      !isStr(e.retrievedAt) ||
      !(e.publishedAt === null || isStr(e.publishedAt)) ||
      !(e.region === null || isStr(e.region)) ||
      !EVENT_CATEGORIES.includes(e.category as never) ||
      !RELEVANCE_LEVELS.includes(e.relevance as never) ||
      typeof e.closureLanguage !== 'boolean' ||
      regionIds === null ||
      chokepointIds === null ||
      portCodes === null ||
      location === undefined ||
      normalizeUrl(e.url) === null ||
      cleanText(e.headline) === ''
    ) {
      malformed += 1;
      continue;
    }
    // Places, relevance and closure wording are recomputed from the headline, so the file never
    // depends on the version of the place list that was current when it was saved.
    const headline = cleanText(e.headline);
    const geo = matchGeography(headline);
    const category = e.category as DisruptionEvent['category'];
    events.push({
      id: e.id,
      headline,
      source: cleanText(e.source, 100),
      url: e.url,
      publishedAt: e.publishedAt,
      retrievedAt: e.retrievedAt,
      region: geo.regionName,
      regionIds: geo.regionIds,
      category,
      summary: '',
      sourceClass: classifySource(e.url, 'aggregator'),
      relevance: scoreRelevance(category, geo, portCodes),
      location: geo.location,
      chokepointIds: geo.chokepointIds,
      portCodes,
      closureLanguage: hasClosureLanguage(headline),
    });
  }
  if (events.length === 0) return null;
  return {
    events,
    fetchedAt: file.fetchedAt,
    queriesOk: 0,
    queriesFailed: 0,
    malformed,
    irrelevant: 0,
  };
}

/** The file format written by the snapshot script. */
export function serializeSnapshot(s: NewsSnapshot): string {
  return `${JSON.stringify({ kind: SNAPSHOT_KIND, version: 1, fetchedAt: s.fetchedAt, queriesOk: s.queriesOk, events: s.events }, null, 1)}\n`;
}
