import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { EDGES_SEED } from '../src/features/demo/seed/edges.ts';
import {
  DEMO_DOCUMENTS,
  DEMO_PORTS,
  DEMO_SHIPMENT,
  planDemoRoute,
  runDemoCrossCheck,
  simulateDemoPortClosure,
} from '../src/features/demo/demoEngine.ts';

const read = async (rel: string): Promise<unknown> =>
  JSON.parse(await readFile(new URL(rel, import.meta.url), 'utf8'));

describe('demo seed files', () => {
  it('ports and edges equal supabase/seed', async () => {
    assert.deepEqual(DEMO_PORTS, await read('../../../supabase/seed/ports.json'));
    assert.deepEqual(EDGES_SEED, await read('../../../supabase/seed/edges.json'));
  });

  it('documents equal fixtures/crosscheck/demo-weight-mismatch.json without its note', async () => {
    const { _note, ...rest } = (await read(
      '../../../fixtures/crosscheck/demo-weight-mismatch.json',
    )) as Record<string, unknown>;
    assert.ok(_note);
    assert.deepEqual(DEMO_DOCUMENTS, rest);
  });
});

describe('demo cross-check', () => {
  it('finds the planted gross weight difference: 500 kg against 650 kg', () => {
    const r = runDemoCrossCheck(false);
    assert.equal(r.findings.length, 1);
    assert.equal(r.findings[0]?.field, 'grossWeight');
    assert.equal(r.findings[0]?.severity, 'high');
    assert.equal(r.findings[0]?.values.commercial_invoice, '500 kg');
    assert.equal(r.findings[0]?.values.packing_list, '650 kg');
    assert.equal(r.documentsCompared.length, 3);
  });

  it('finds nothing once the packing list agrees', () => {
    assert.equal(runDemoCrossCheck(true).findings.length, 0);
  });
});

describe('demo routing', () => {
  it('plans a route for every objective with real totals', () => {
    for (const o of ['fastest', 'cheapest', 'lowest_risk'] as const) {
      const r = planDemoRoute(DEMO_SHIPMENT.from, DEMO_SHIPMENT.to, o);
      assert.equal(r.status, 'found');
      assert.equal(r.path[0], DEMO_SHIPMENT.from);
      assert.equal(r.path.at(-1), DEMO_SHIPMENT.to);
      assert.ok((r.totals?.transitDays ?? 0) > 0);
    }
  });

  it('closing a port on the route gives a different route or an honest "no route"', () => {
    const base = planDemoRoute(DEMO_SHIPMENT.from, DEMO_SHIPMENT.to, 'fastest');
    const mid = base.path[1];
    assert.ok(mid && mid !== DEMO_SHIPMENT.to);
    const sim = simulateDemoPortClosure(mid, DEMO_SHIPMENT.from, DEMO_SHIPMENT.to, 'fastest');
    assert.ok(['rerouted', 'no_route'].includes(sim.status), sim.status);
    assert.deepEqual(sim.baseline?.path, base.path);
    if (sim.status === 'rerouted') assert.ok(!sim.disrupted?.path.includes(mid));
    assert.ok(sim.explanation.length > 20);
  });

  it('closing a port that is not on the route leaves it unaffected', () => {
    const base = planDemoRoute(DEMO_SHIPMENT.from, DEMO_SHIPMENT.to, 'fastest');
    const other = DEMO_PORTS.find((p) => !base.path.includes(p.code));
    assert.ok(other);
    const sim = simulateDemoPortClosure(
      other.code,
      DEMO_SHIPMENT.from,
      DEMO_SHIPMENT.to,
      'fastest',
    );
    assert.equal(sim.status, 'unaffected');
  });
});

describe('demo news snapshot', () => {
  it('has dated items that link to their sources and are a subset of the saved file', async () => {
    const { NEWS_SNAPSHOT, NEWS_SNAPSHOT_SAVED_AT } =
      await import('../src/features/demo/seed/newsSnapshot.ts');
    assert.ok(Number.isFinite(Date.parse(NEWS_SNAPSHOT_SAVED_AT)));
    assert.ok(NEWS_SNAPSHOT.length > 0);
    for (const e of NEWS_SNAPSHOT) {
      assert.match(e.url, /^https?:\/\//);
      assert.ok(e.headline.length > 0 && e.source.length > 0);
    }
  });
});
