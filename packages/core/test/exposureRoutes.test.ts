import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGraph, findRoute, simulateDisruption } from '../src/index.js';
import { SEA_LANES } from '../src/geo/seaLanes.ts';
import { buildRouteInput } from '../src/exposure/routeInput.ts';
import { assessExposure } from '../src/exposure/assess.ts';
import type { PortPoint } from '../src/exposure/routeInput.ts';
import {
  classifySource,
  hasClosureLanguage,
  matchGeography,
  matchPorts,
  scoreRelevance,
} from '../src/intelligence/classify.ts';
import { stableId } from '../src/intelligence/url.ts';
import type { DisruptionEvent } from '../src/intelligence/types.ts';

interface Sim {
  status: string;
  disrupted: { path: string[]; pathNames: string[] } | null;
  added: { days: number } | null;
}
const simulate = (effects: readonly object[], from: string, to: string): Sim =>
  simulateDisruption(graph, [...effects], from, to, 'fastest') as unknown as Sim;
import { SEA_LANES as WEB_SEA_LANES } from '../../../apps/web/src/lib/seaLanes.js';

const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../supabase/seed/${name}.json`, import.meta.url), 'utf8'));
const PORTS: Array<PortPoint & { name: string }> = read('ports');
const graph = buildGraph(read('ports'), read('edges'), { dataLabel: 'illustrative' });
const portMap = new Map<string, PortPoint>(PORTS.map((p) => [p.code, p]));

/** Builds an event from a headline the same way the news parser does. */
function eventFrom(
  headline: string,
  url: string,
  category: DisruptionEvent['category'],
): DisruptionEvent {
  const geo = matchGeography(headline);
  const portCodes = matchPorts(headline, PORTS);
  return {
    id: stableId(url),
    headline,
    source: new URL(url).hostname,
    url,
    publishedAt: '2026-11-28T10:00:00Z',
    retrievedAt: '2026-11-28T11:00:00Z',
    region: geo.regionName,
    regionIds: geo.regionIds,
    category,
    summary: '',
    sourceClass: classifySource(url, 'aggregator'),
    relevance: scoreRelevance(category, geo, portCodes),
    location: geo.location,
    chokepointIds: geo.chokepointIds,
    portCodes,
    closureLanguage: hasClosureLanguage(headline),
  };
}

function routeFor(from: string, to: string) {
  const result = findRoute(graph, from, to, 'fastest') as { status: string; path: string[] };
  assert.equal(result.status, 'found');
  return { result, input: buildRouteInput(result.path, portMap) };
}

test('the browser copy of the sea lanes equals the core copy', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(SEA_LANES)),
    JSON.parse(JSON.stringify(WEB_SEA_LANES)),
  );
});

test('every leg of every seeded lane has drawn geometry', () => {
  for (const e of read('edges') as Array<{ from: string; to: string }>) {
    const input = buildRouteInput([e.from, e.to], portMap);
    assert.ok((input.segments[0]?.path.length ?? 0) >= 2, `${e.from}-${e.to}`);
  }
});

test('Shanghai to Karachi passes Malacca and is exposed to a Malacca report, not to a Suez report', () => {
  const { input } = routeFor('CNSHA', 'PKKHI');
  const malacca = eventFrom(
    'Tanker attacked in the Strait of Malacca',
    'https://news.example.com/malacca',
    'SECURITY_INCIDENT',
  );
  const suez = eventFrom(
    'Container ship runs aground in the Suez Canal',
    'https://news.example.com/suez',
    'ROUTE_DISRUPTION',
  );
  const r = assessExposure(input, [malacca, suez]);
  assert.ok(r.routeChokepointIds.includes('malacca'));
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0]?.eventId, malacca.id);
  assert.equal(r.state, 'ROUTE_EXPOSURE');
});

test('Rotterdam to Karachi passes Suez and Bab-el-Mandeb: a Somali coast hijacking is a regional match, a Suez report is a route match', () => {
  const { input } = routeFor('NLRTM', 'PKKHI');
  assert.ok(input.segments.length >= 3);
  const r0 = assessExposure(input, []);
  assert.ok(r0.routeChokepointIds.includes('suez'));
  assert.ok(r0.routeChokepointIds.includes('bab-el-mandeb'));

  const hijack = eventFrom(
    'Armed men hijack UAE-owned cargo ship off Somali coast',
    'https://news.example.com/somali',
    'HIJACKING',
  );
  assert.ok(hijack.regionIds.includes('gulf-of-aden'));
  assert.deepEqual(hijack.chokepointIds, []);
  const a = assessExposure(input, [hijack]);
  assert.equal(a.state, 'REGIONAL_MATCH');
  assert.deepEqual(a.items[0]?.suggestedEffects, []);

  const suez = eventFrom(
    'Suez Canal blocked after container ship runs aground',
    'https://news.example.com/suez2',
    'ROUTE_DISRUPTION',
  );
  assert.equal(assessExposure(input, [suez]).state, 'ROUTE_EXPOSURE');
});

test('an official Suez closure on a Suez route gives lane effects that the crisis simulator accepts and reroutes around Africa', () => {
  const { input, result } = routeFor('NLRTM', 'PKKHI');
  const official = eventFrom(
    'IMO: Suez Canal closed to all shipping',
    'https://www.imo.org/en/news/suez',
    'ROUTE_DISRUPTION',
  );
  assert.equal(official.sourceClass, 'OFFICIAL_SOURCE');
  const a = assessExposure(input, [official]);
  assert.equal(a.state, 'CONFIRMED_ROUTE_CLOSURE');
  const effects = a.items[0]?.suggestedEffects ?? [];
  assert.ok(effects.length >= 2);
  assert.ok(effects.every((e) => e.type === 'connection_failure'));

  const sim = simulate(effects, 'NLRTM', 'PKKHI');
  assert.equal(sim.status, 'rerouted');
  assert.ok(sim.disrupted?.pathNames.includes('Cape Town'));
  assert.ok((sim.added?.days ?? 0) > 0);
  assert.notDeepEqual(sim.disrupted?.path, result.path);
});

test('a port strike at a port on the route suggests that port; at an unrelated port it does nothing', () => {
  const { input } = routeFor('CNSHA', 'PKKHI');
  const onRoute = eventFrom(
    'Dockworkers strike at Singapore port',
    'https://news.example.com/sin',
    'PORT_DISRUPTION',
  );
  assert.deepEqual(onRoute.portCodes, ['SGSIN']);
  const a = assessExposure(input, [onRoute]);
  assert.equal(a.state, 'ROUTE_EXPOSURE');
  assert.deepEqual(a.items[0]?.suggestedEffects, [{ type: 'port_strike', portCode: 'SGSIN' }]);
  const sim = simulateDisruption(
    graph,
    a.items[0]?.suggestedEffects ?? [],
    'CNSHA',
    'PKKHI',
    'fastest',
  );
  assert.equal(sim.status, 'rerouted');

  const elsewhere = eventFrom(
    'Dockworkers strike at Los Angeles port',
    'https://news.example.com/la',
    'PORT_DISRUPTION',
  );
  assert.equal(assessExposure(input, [elsewhere]).state, 'NO_KNOWN_EXPOSURE');
});

test('a route with an unknown port is an error, never "no exposure"', () => {
  assert.throws(() => buildRouteInput(['CNSHA', 'XXXXX'], portMap), /Unknown port XXXXX/);
});
