import { assessExposure, buildRouteInput, matchPorts } from '@portchimera/core/v2';
import type {
  DisruptionEvent,
  ExposureResponse,
  ExposureSimulationResponse,
  PortPoint,
  SimulatedRoute,
} from '@portchimera/core/v2';
import { AppError } from '../../middleware/errorHandler.js';
import { mapRowsToGraphInput } from '../routes/mapRows.js';
import { getShipmentRow } from '../shipments/service.js';
import type { NewsService } from './newsService.ts';

/** The routing engine from @portchimera/core, injected like the other API services. */
export interface RoutingEngine {
  buildGraph: (ports: unknown[], edges: unknown[], opts?: { dataLabel?: string | null }) => any;
  findRoute: (graph: any, from: string, to: string, objective?: string) => any;
  simulateDisruption: (
    graph: any,
    effects: unknown[],
    from: string,
    to: string,
    objective?: string,
  ) => any;
  RoutingInputError: new (...a: any[]) => Error;
}

export interface ExposureService {
  getExposure(db: any, userId: string, shipmentId: string): Promise<ExposureResponse>;
  simulate(
    db: any,
    userId: string,
    shipmentId: string,
    eventId: string,
  ): Promise<ExposureSimulationResponse>;
}

export const EXPOSURE_NOTICE =
  'This compares reported events with the planned route. It does not predict delays and it never changes a shipment, a route or a status. Any decision stays with you.';

export const SIMULATION_NOTICE =
  'This is a what-if calculation on illustrative data. Nothing was saved and no shipment was changed.';

interface Loaded {
  shipment: any;
  graph: any;
  graphInput: {
    ports: Array<{ code: string; name: string; lat: number; lon: number }>;
    dataLabel: string | null;
  };
  from: string;
  to: string;
  route: any;
}

const pickRoute = (r: any): SimulatedRoute | null =>
  r ? { path: r.path, pathNames: r.pathNames, totals: r.totals } : null;

export function createExposureService(deps: {
  news: NewsService;
  engine: RoutingEngine;
  logger?: { warn(...a: unknown[]): void };
}): ExposureService {
  const { news, engine } = deps;
  const logger = deps.logger ?? console;

  /** Loads the caller's shipment, the shipping network and the fastest route. */
  async function load(db: any, userId: string, shipmentId: string): Promise<Loaded> {
    const shipment = await getShipmentRow(db, userId, shipmentId);
    if (!shipment) throw new AppError(404, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
    if (!shipment.origin_port_id || !shipment.destination_port_id) {
      throw new AppError(
        422,
        'SHIPMENT_HAS_NO_PORTS',
        'This shipment has no origin or destination port',
      );
    }
    const [portsRes, edgesRes] = await Promise.all([
      db.from('ports').select('id, code, name, lat, lon, data_label'),
      db
        .from('shipping_edges')
        .select(
          'id, source_port_id, destination_port_id, distance_km, transit_days, freight_cost_usd, risk_score, data_label',
        ),
    ]);
    if (portsRes.error || edgesRes.error) {
      throw new AppError(500, 'ROUTE_DATA_FAILED', 'Could not load the shipping network');
    }
    const portRows: any[] = portsRes.data ?? [];
    const codeById = new Map<string, string>(portRows.map((p) => [p.id, p.code]));
    const from = codeById.get(shipment.origin_port_id);
    const to = codeById.get(shipment.destination_port_id);
    if (!from || !to)
      throw new AppError(422, 'UNKNOWN_PORT', 'The shipment ports are not in the network');
    try {
      const graphInput = mapRowsToGraphInput(portRows, edgesRes.data ?? []);
      const graph = engine.buildGraph(graphInput.ports, graphInput.edges, {
        dataLabel: graphInput.dataLabel,
      });
      return {
        shipment,
        graph,
        graphInput: graphInput as Loaded['graphInput'],
        from,
        to,
        route: engine.findRoute(graph, from, to, 'fastest'),
      };
    } catch (err) {
      if (err instanceof engine.RoutingInputError)
        throw new AppError(422, 'ROUTING_INPUT_INVALID', err.message);
      throw err;
    }
  }

  /** Recent events, each with the network ports its headline names. Never throws. */
  async function loadEvents(
    l: Loaded,
  ): Promise<{ events: DisruptionEvent[]; info: ExposureResponse['news'] }> {
    try {
      const result = await news.getNews();
      const events = result.events.map((e) => {
        const named = matchPorts(e.headline, l.graphInput.ports);
        return named.length === 0
          ? e
          : { ...e, portCodes: [...new Set([...e.portCodes, ...named])] };
      });
      return {
        events,
        info: {
          available: true,
          fetchedAt: result.fetchedAt,
          ageSeconds: result.ageSeconds,
          stale: result.stale,
          fromSnapshot: result.fromSnapshot,
          lastError: result.lastError,
        },
      };
    } catch {
      logger.warn('exposure_news_unavailable');
      return {
        events: [],
        info: {
          available: false,
          fetchedAt: null,
          ageSeconds: null,
          stale: false,
          fromSnapshot: false,
          lastError: 'UNAVAILABLE',
        },
      };
    }
  }

  function portRefs(l: Loaded, codes: readonly string[]) {
    const byCode = new Map(l.graphInput.ports.map((p) => [p.code, p]));
    return codes.map((code) => ({ code, name: byCode.get(code)?.name ?? code }));
  }

  function assess(l: Loaded, events: DisruptionEvent[]) {
    const points = new Map<string, PortPoint>(
      l.graphInput.ports.map((p) => [p.code, { code: p.code, lon: p.lon, lat: p.lat }]),
    );
    return assessExposure(buildRouteInput(l.route.path, points), events);
  }

  return {
    async getExposure(db, userId, shipmentId) {
      const l = await load(db, userId, shipmentId);
      const { events, info } = await loadEvents(l);
      const shipmentView = {
        id: l.shipment.id as string,
        shipmentNumber: l.shipment.shipment_number as string,
        origin: portRefs(l, [l.from])[0] ?? null,
        destination: portRefs(l, [l.to])[0] ?? null,
      };
      if (l.route.status !== 'found') {
        return {
          shipment: shipmentView,
          route: {
            status: 'no_route',
            objective: 'fastest',
            path: [],
            dataLabel: l.graphInput.dataLabel,
          },
          assessment: null,
          news: info,
          eventsChecked: events.length,
          simulatableEventIds: [],
          notice: EXPOSURE_NOTICE,
        };
      }
      const assessment = assess(l, events);
      return {
        shipment: shipmentView,
        route: {
          status: 'found',
          objective: 'fastest',
          path: portRefs(l, l.route.path),
          dataLabel: l.graphInput.dataLabel,
        },
        assessment,
        news: info,
        eventsChecked: events.length,
        simulatableEventIds: assessment.items
          .filter((i) => i.suggestedEffects.length > 0)
          .map((i) => i.eventId),
        notice: EXPOSURE_NOTICE,
      };
    },

    async simulate(db, userId, shipmentId, eventId) {
      const l = await load(db, userId, shipmentId);
      if (l.route.status !== 'found') {
        throw new AppError(422, 'NO_ROUTE', 'This shipment has no route to simulate');
      }
      const { events } = await loadEvents(l);
      const item = assess(l, events).items.find((i) => i.eventId === eventId);
      if (!item)
        throw new AppError(
          404,
          'EVENT_NOT_FOUND',
          'This report is not part of the shipment exposure right now',
        );
      if (item.suggestedEffects.length === 0) {
        throw new AppError(
          422,
          'NOT_SIMULATABLE',
          'This report does not map to a closure or port disruption that the simulator can model.',
        );
      }
      let sim: any;
      try {
        sim = engine.simulateDisruption(
          l.graph,
          [...item.suggestedEffects],
          l.from,
          l.to,
          'fastest',
        );
      } catch (err) {
        if (err instanceof engine.RoutingInputError)
          throw new AppError(422, 'ROUTING_INPUT_INVALID', err.message);
        throw err;
      }
      return {
        shipmentId,
        eventId,
        headline: item.headline,
        effects: item.suggestedEffects,
        status: sim.status,
        explanation: sim.explanation,
        dataLabel: sim.dataLabel ?? null,
        baseline: pickRoute(sim.baseline),
        disrupted: pickRoute(sim.disrupted),
        added: sim.added ?? null,
        saved: false,
        notice: SIMULATION_NOTICE,
      };
    },
  };
}
