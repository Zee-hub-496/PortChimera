import type {
  EnergyPayload,
  ExposureResponse,
  ExposureSimulationResponse,
  NewsPageResponse,
} from '@portchimera/core/v2';
import { apiGet, apiPost } from './api.js';
import { buildNewsPath } from './intelligenceView.ts';
import type { NewsFilters } from './intelligenceView.ts';

export function getNews(filters: NewsFilters): Promise<NewsPageResponse> {
  return apiGet(buildNewsPath(filters)) as Promise<NewsPageResponse>;
}

export function getEnergy(): Promise<EnergyPayload> {
  return apiGet('/api/intelligence/energy') as Promise<EnergyPayload>;
}

export interface ShipmentChoice {
  id: string;
  shipmentNumber: string;
  origin: { code: string; name: string } | null;
  destination: { code: string; name: string } | null;
}

export function listShipmentChoices(): Promise<ShipmentChoice[]> {
  return apiGet('/api/shipments') as Promise<ShipmentChoice[]>;
}

export function getExposure(shipmentId: string): Promise<ExposureResponse> {
  return apiGet(
    `/api/intelligence/exposure/${encodeURIComponent(shipmentId)}`,
  ) as Promise<ExposureResponse>;
}

/** What-if only: the server saves nothing. The user presses the button, never the page itself. */
export function simulateExposure(
  shipmentId: string,
  eventId: string,
): Promise<ExposureSimulationResponse> {
  return apiPost(`/api/intelligence/exposure/${encodeURIComponent(shipmentId)}/simulate`, {
    eventId,
  }) as Promise<ExposureSimulationResponse>;
}
