// The guest demo runs the real engines from @portchimera/core in the browser, on synthetic data.
// There is no API call, no account and no stored record: every result is computed here from the
// files in ./seed. The seed files are copies of supabase/seed and fixtures/crosscheck, and
// test/demoEngine.test.ts fails if they drift.

import * as core from '@portchimera/core';
import { EDGES_SEED as edgesJson } from './seed/edges.ts';
import { PORTS_SEED as portsJson } from './seed/ports.ts';
import { DEMO_DOCUMENTS_SEED as documentsJson } from './seed/demoDocuments.ts';

export type Objective = 'fastest' | 'cheapest' | 'lowest_risk';
export const OBJECTIVE_LABELS: Record<Objective, string> = {
  fastest: 'Fastest',
  cheapest: 'Cheapest',
  lowest_risk: 'Lowest risk',
};

export interface DemoPort {
  code: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
}

export const DEMO_PORTS: readonly DemoPort[] = portsJson as DemoPort[];

export const DEMO_SHIPMENT = {
  number: 'DEMO-001',
  from: 'NLRTM',
  to: 'PKKHI',
  goods: "Men's cotton t-shirts and denim jeans (synthetic)",
} as const;

export interface RouteTotals {
  distanceKm: number;
  transitDays: number;
  freightCostUsd: number;
  riskScore: number;
}

export interface DemoRoute {
  status: 'found' | 'no_route';
  path: string[];
  names: string[];
  totals: RouteTotals | null;
}

export interface DemoFinding {
  key: string;
  field: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  /** Document type to the value that document states, e.g. packing_list: "650 kg". */
  values: Record<string, string>;
  explanation: string;
  recommendedAction: string;
}

export interface DemoReport {
  findings: DemoFinding[];
  documentsCompared: string[];
}

export type DemoDocuments = typeof documentsJson;

const graph = core.buildGraph(
  portsJson.map(({ code, name, lat, lon }) => ({ code, name, lat, lon })),
  edgesJson.map(({ from, to, distanceKm, transitDays, freightCostUsd, riskScore }) => ({
    from,
    to,
    distanceKm,
    transitDays,
    freightCostUsd,
    riskScore,
  })),
  { dataLabel: 'illustrative' },
) as never as {
  ports: Map<string, { code: string; name: string }>;
  dataLabel: string | null;
};

const nameOf = (code: string): string => graph.ports.get(code)?.name ?? code;

/** Plans a route with the real A* search. Never throws for "no route": that is a normal result. */
export function planDemoRoute(from: string, to: string, objective: Objective): DemoRoute {
  const r = core.findRoute(graph as never, from, to, objective) as {
    status: string;
    path?: string[];
    totals?: RouteTotals;
  };
  if (r.status !== 'found' || !r.path)
    return { status: 'no_route', path: [], names: [], totals: null };
  return {
    status: 'found',
    path: r.path,
    names: r.path.map(nameOf),
    totals: r.totals ?? null,
  };
}

export interface DemoSimulation {
  status: string;
  explanation: string;
  baseline: DemoRoute | null;
  disrupted: DemoRoute | null;
  closedPortCodes: string[];
}

/** Closes one port (a port strike) and asks the real simulator what happens to the route. */
export function simulateDemoPortClosure(
  portCode: string,
  from: string,
  to: string,
  objective: Objective,
): DemoSimulation {
  const sim = core.simulateDisruption(
    graph as never,
    [{ type: 'port_strike', portCode }],
    from,
    to,
    objective,
  ) as {
    status: string;
    explanation: string;
    baseline: { path: string[]; totals: RouteTotals } | null;
    disrupted: { path: string[]; totals: RouteTotals } | null;
  };
  const toRoute = (r: { path: string[]; totals: RouteTotals } | null): DemoRoute | null =>
    r === null
      ? null
      : { status: 'found', path: r.path, names: r.path.map(nameOf), totals: r.totals };
  return {
    status: sim.status,
    explanation: sim.explanation,
    baseline: toRoute(sim.baseline),
    disrupted: toRoute(sim.disrupted),
    closedPortCodes: [portCode],
  };
}

/**
 * Runs the real deterministic cross-check on the synthetic documents.
 * `fixWeight` swaps the packing list's gross weight for the invoice's, to show a clean result.
 */
export function runDemoCrossCheck(fixWeight: boolean): DemoReport {
  const docs = structuredClone(documentsJson) as Record<string, Record<string, unknown>>;
  if (fixWeight && docs.packing_list) docs.packing_list.grossWeight = { value: '500', unit: 'kg' };
  const report = core.crossCheck(docs as never) as unknown as {
    findings: DemoFinding[];
    summary: { documentsCompared: string[] };
  };
  return {
    findings: report.findings.map((f) => ({
      key: f.key,
      field: f.field,
      category: f.category,
      severity: f.severity,
      values: f.values,
      explanation: f.explanation,
      recommendedAction: f.recommendedAction,
    })),
    documentsCompared: report.summary.documentsCompared,
  };
}

export const DEMO_DOCUMENTS: DemoDocuments = documentsJson;
