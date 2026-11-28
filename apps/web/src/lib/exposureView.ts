// Pure helpers for the Shipment Exposure page. No React and no fetch, so node:test can run them.
import type { ExposureResponse, ExposureSimulationResponse } from '@portchimera/core/v2';
import type { Tone } from './intelligenceView.ts';
import { formatAge, formatUtc } from './intelligenceView.ts';

// Duplicated from core on purpose (the browser bundle never imports core at runtime).
// apps/web/test/exposureView.test.ts checks these keys equal core's EXPOSURE_STATES.
export const EXPOSURE_STATE_LABELS = {
  NO_KNOWN_EXPOSURE: 'No known exposure',
  REGIONAL_MATCH: 'Regional match',
  ROUTE_EXPOSURE: 'Route exposure',
  CONFIRMED_ROUTE_CLOSURE: 'Official closure on the route',
} as const;
export type ExposureStateId = keyof typeof EXPOSURE_STATE_LABELS;

export const EXPOSURE_STATE_TONES: Record<ExposureStateId, Tone> = {
  NO_KNOWN_EXPOSURE: 'success',
  REGIONAL_MATCH: 'info',
  ROUTE_EXPOSURE: 'warn',
  CONFIRMED_ROUTE_CLOSURE: 'danger',
};

export const EXPOSURE_STATE_MEANINGS: Record<ExposureStateId, string> = {
  NO_KNOWN_EXPOSURE:
    'None of the reports checked point to a place on this route. This is not a guarantee: reports can be late, incomplete or missing.',
  REGIONAL_MATCH:
    'A report is in a sea region this route crosses, but it does not name a passage or port the route uses.',
  ROUTE_EXPOSURE:
    'A report names a passage or port that this route uses. Its effect on the shipment is not established.',
  CONFIRMED_ROUTE_CLOSURE:
    'An official source reports a closure at a place this route uses. Check the source and decide what to do.',
};

/** "Shanghai > Singapore > Karachi". */
export function formatRoutePath(path: ReadonlyArray<{ name: string }>): string {
  return path.map((p) => p.name).join(' > ');
}

export interface NewsNote {
  readonly tone: Tone;
  readonly text: string;
}

/** How the page describes the news that was compared. Never says "live". */
export function describeNews(news: ExposureResponse['news'], eventsChecked: number): NewsNote {
  if (!news.available) {
    return {
      tone: 'warn',
      text: 'No news could be loaded, so no reports were compared. This does not mean the route is clear.',
    };
  }
  const when = formatUtc(news.fetchedAt) ?? 'an unknown time';
  const age = news.ageSeconds === null ? '' : ` (${formatAge(news.ageSeconds)})`;
  const base = `Compared with ${eventsChecked} ${eventsChecked === 1 ? 'report' : 'reports'} from news found ${when}${age}.`;
  if (news.fromSnapshot) {
    return {
      tone: 'warn',
      text: `${base} This is a saved snapshot, not a live search, and may be outdated.`,
    };
  }
  if (news.stale)
    return {
      tone: 'warn',
      text: `${base} The list is older than usual because the last refresh failed.`,
    };
  return { tone: 'neutral', text: base };
}

const signed = (n: number, unit: string, digits: number): string => {
  const v = Number(n.toFixed(digits));
  return `${v > 0 ? '+' : ''}${v} ${unit}`;
};

/** "+2.6 days, +$300 freight, +0.12 risk score" from a simulation's added values. */
export function describeAdded(added: ExposureSimulationResponse['added']): string | null {
  if (added === null) return null;
  const cost = Number(added.costUsd.toFixed(0));
  return `${signed(added.days, 'days', 1)}, ${cost > 0 ? '+' : cost < 0 ? '-' : ''}$${Math.abs(cost).toLocaleString('en-US')} freight, ${signed(added.risk, 'risk score', 2)}`;
}

export const SIMULATION_STATUS_LABELS: Record<string, string> = {
  rerouted: 'A different route exists',
  unaffected: 'The route is unaffected',
  no_route: 'No alternative route',
  origin_closed: 'Origin port closed',
  destination_closed: 'Destination port closed',
  baseline_unavailable: 'No route before the event',
};

export function simulationTone(status: string): Tone {
  if (status === 'unaffected') return 'success';
  if (status === 'rerouted') return 'warn';
  return 'danger';
}

/** The shipments dropdown label. */
export function shipmentOptionLabel(s: {
  shipmentNumber: string;
  origin: { name: string } | null;
  destination: { name: string } | null;
}): string {
  const lane =
    s.origin && s.destination ? `${s.origin.name} to ${s.destination.name}` : 'ports not set';
  return `${s.shipmentNumber}: ${lane}`;
}
