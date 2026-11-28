// Response shapes of the /api/intelligence endpoints. The API builds them and the web app reads
// them, so both import these types from here. Types only: nothing here runs.

import type { EnergySummary } from '../energy/series.ts';
import type { ExposureAssessment, SuggestedEffect } from '../exposure/assess.ts';
import type { DisruptionEvent, OilMarketRecord } from './types.ts';

export interface OfficialLink {
  readonly name: string;
  readonly url: string;
  readonly note: string;
}

export interface NewsMeta {
  /** When the server fetched the news from GDELT (ISO 8601). */
  readonly fetchedAt: string;
  readonly ageSeconds: number;
  readonly ttlSeconds: number;
  /** A refresh failed and older data is shown. */
  readonly stale: boolean;
  readonly lastError: string | null;
  /** A manual refresh came too soon and the cached data was returned. */
  readonly refreshThrottled: boolean;
  /** The list is a saved snapshot of real earlier results, not a live search. */
  readonly fromSnapshot: boolean;
  /** The server is fetching newer data in the background right now. */
  readonly refreshing: boolean;
  readonly queriesOk: number;
  readonly queriesFailed: number;
  readonly dropped: { readonly malformed: number; readonly irrelevant: number };
  readonly source: string;
  readonly officialLinks: readonly OfficialLink[];
}

export interface NewsPageResponse {
  readonly items: readonly DisruptionEvent[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly meta: NewsMeta;
}

export interface EnergyPayload {
  readonly state: 'OK' | 'NOT_CONFIGURED';
  readonly series: 'RBRTE';
  readonly label: string;
  readonly unit: string;
  readonly summary: EnergySummary | null;
  /** Oldest first, for charts. */
  readonly history: readonly OilMarketRecord[];
  /** When this server last fetched from EIA. Null when never. */
  readonly fetchedAt: string | null;
  /** The last refresh failed and older data is shown. */
  readonly stale: boolean;
  /** The newest price itself is old, whatever the cache state. */
  readonly dataStale: boolean;
  readonly lastError: string | null;
  readonly note: string;
}

export interface PortRef {
  readonly code: string;
  readonly name: string;
}

export interface ExposureNewsInfo {
  /** False when no news could be loaded at all, so nothing was compared. */
  readonly available: boolean;
  readonly fetchedAt: string | null;
  readonly ageSeconds: number | null;
  readonly stale: boolean;
  readonly fromSnapshot: boolean;
  readonly lastError: string | null;
}

/** Response of GET /api/intelligence/exposure/:shipmentId. Read only: it changes nothing. */
export interface ExposureResponse {
  readonly shipment: {
    readonly id: string;
    readonly shipmentNumber: string;
    readonly origin: PortRef | null;
    readonly destination: PortRef | null;
  };
  readonly route: {
    readonly status: 'found' | 'no_route';
    readonly objective: 'fastest';
    readonly path: readonly PortRef[];
    readonly dataLabel: string | null;
  };
  /** Null when the shipment has no route to compare. */
  readonly assessment: ExposureAssessment | null;
  readonly news: ExposureNewsInfo;
  readonly eventsChecked: number;
  /** Events the crisis simulator can model. The user still has to ask for the simulation. */
  readonly simulatableEventIds: readonly string[];
  readonly notice: string;
}

export interface SimulatedRoute {
  readonly path: readonly string[];
  readonly pathNames: readonly string[];
  readonly totals: {
    readonly transitDays: number;
    readonly freightCostUsd: number;
    readonly riskSum: number;
    readonly riskMax: number;
  };
}

/** Response of POST /api/intelligence/exposure/:shipmentId/simulate. Nothing is saved. */
export interface ExposureSimulationResponse {
  readonly shipmentId: string;
  readonly eventId: string;
  readonly headline: string;
  readonly effects: readonly SuggestedEffect[];
  readonly status: string;
  readonly explanation: string;
  readonly dataLabel: string | null;
  readonly baseline: SimulatedRoute | null;
  readonly disrupted: SimulatedRoute | null;
  readonly added: { readonly days: number; readonly costUsd: number; readonly risk: number } | null;
  readonly saved: false;
  readonly notice: string;
}

export interface AssistantSource {
  /** "S1", "S2": the marker the answer uses. */
  readonly id: string;
  readonly headline: string;
  /** Taken by the server from its own news data, never written by the model. */
  readonly url: string;
  readonly source: string;
  readonly sourceClass: 'OFFICIAL_SOURCE' | 'MEDIA_REPORT' | 'UNVERIFIED_REPORT';
  readonly publishedAt: string | null;
}

/** Response of POST /api/assistant/chat. */
export interface AssistantChatResponse {
  readonly answer: string;
  /** Only the sources the answer cites. */
  readonly sources: readonly AssistantSource[];
  readonly used: {
    readonly shipment: boolean;
    readonly reports: number;
    readonly approvedDocuments: number;
    readonly findings: number;
    readonly oilPrice: boolean;
    readonly newsIsSnapshot: boolean;
    readonly newsIsStale: boolean;
  };
  readonly model: string;
  readonly readOnly: true;
  readonly notice: string;
}
