import test from 'node:test';
import assert from 'node:assert/strict';
import { EXPOSURE_STATES } from '../../../packages/core/src/v2.ts';
import {
  EXPOSURE_STATE_LABELS,
  EXPOSURE_STATE_MEANINGS,
  EXPOSURE_STATE_TONES,
  SIMULATION_STATUS_LABELS,
  describeAdded,
  describeNews,
  formatRoutePath,
  shipmentOptionLabel,
  simulationTone,
} from '../src/lib/exposureView.ts';
import { buildBreadcrumbs } from '../src/lib/breadcrumbs.js';
import { PAGE_ITEMS } from '../src/lib/search.js';

test('exposure states stay equal to core, each with a label, tone and meaning', () => {
  assert.deepEqual(Object.keys(EXPOSURE_STATE_LABELS).sort(), [...EXPOSURE_STATES].sort());
  assert.deepEqual(Object.keys(EXPOSURE_STATE_TONES).sort(), [...EXPOSURE_STATES].sort());
  assert.deepEqual(Object.keys(EXPOSURE_STATE_MEANINGS).sort(), [...EXPOSURE_STATES].sort());
});

test('no exposure never claims safety, and nothing says clear or cleared', () => {
  assert.match(EXPOSURE_STATE_MEANINGS.NO_KNOWN_EXPOSURE, /not a guarantee/);
  const all = [
    ...Object.values(EXPOSURE_STATE_LABELS),
    ...Object.values(EXPOSURE_STATE_MEANINGS),
  ].join(' ');
  assert.doesNotMatch(all, /\bsafe\b|\bcleared?\b|\bfraud\b/i);
});

test('only an official closure is shown as danger', () => {
  assert.equal(EXPOSURE_STATE_TONES.CONFIRMED_ROUTE_CLOSURE, 'danger');
  assert.notEqual(EXPOSURE_STATE_TONES.ROUTE_EXPOSURE, 'danger');
});

test('formatRoutePath and shipmentOptionLabel', () => {
  assert.equal(
    formatRoutePath([{ name: 'Shanghai' }, { name: 'Singapore' }, { name: 'Karachi' }]),
    'Shanghai > Singapore > Karachi',
  );
  assert.equal(formatRoutePath([]), '');
  assert.equal(
    shipmentOptionLabel({
      shipmentNumber: 'S-1',
      origin: { name: 'Shanghai' },
      destination: { name: 'Karachi' },
    }),
    'S-1: Shanghai to Karachi',
  );
  assert.equal(
    shipmentOptionLabel({ shipmentNumber: 'S-2', origin: null, destination: null }),
    'S-2: ports not set',
  );
});

test('describeNews: missing, snapshot, stale and normal news are told apart and none says live', () => {
  const base = {
    available: true,
    fetchedAt: '2026-11-28T09:00:00.000Z',
    ageSeconds: 600,
    stale: false,
    fromSnapshot: false,
    lastError: null,
  };
  const none = describeNews({ ...base, available: false, fetchedAt: null, ageSeconds: null }, 0);
  assert.equal(none.tone, 'warn');
  assert.match(none.text, /does not mean the route is clear/);
  const snap = describeNews({ ...base, fromSnapshot: true, stale: true }, 18);
  assert.equal(snap.tone, 'warn');
  assert.match(snap.text, /saved snapshot, not a live search/);
  assert.match(describeNews({ ...base, stale: true }, 5).text, /last refresh failed/);
  const ok = describeNews(base, 1);
  assert.equal(ok.tone, 'neutral');
  assert.match(
    ok.text,
    /Compared with 1 report from news found 28 Nov 2026, 09:00 UTC \(10 min ago\)/,
  );
  assert.doesNotMatch(`${none.text} ${snap.text} ${ok.text}`, /\blive (news|data|monitoring)\b/i);
});

test('describeAdded signs days, cost and risk', () => {
  assert.equal(describeAdded(null), null);
  assert.equal(
    describeAdded({ days: 2.64, costUsd: 300.4, risk: 0.123 }),
    '+2.6 days, +$300 freight, +0.12 risk score',
  );
  assert.equal(
    describeAdded({ days: -1, costUsd: -1500, risk: 0 }),
    '-1 days, -$1,500 freight, 0 risk score',
  );
  assert.equal(describeAdded({ days: 0, costUsd: 0, risk: 0 }), '0 days, $0 freight, 0 risk score');
});

test('simulation statuses have labels and sensible tones', () => {
  for (const s of [
    'rerouted',
    'unaffected',
    'no_route',
    'origin_closed',
    'destination_closed',
    'baseline_unavailable',
  ]) {
    assert.ok(SIMULATION_STATUS_LABELS[s], s);
  }
  assert.equal(simulationTone('unaffected'), 'success');
  assert.equal(simulationTone('rerouted'), 'warn');
  assert.equal(simulationTone('no_route'), 'danger');
});

test('breadcrumbs and search know the exposure page', () => {
  assert.deepEqual(buildBreadcrumbs('/intelligence/exposure'), [
    { label: 'Maritime Intelligence' },
    { label: 'Shipment Exposure' },
  ]);
  assert.ok(PAGE_ITEMS(true).some((p: { to: string }) => p.to === '/intelligence/exposure'));
  assert.ok(!PAGE_ITEMS(false).some((p: { to: string }) => p.to === '/intelligence/exposure'));
});
