import { densify } from '../geo/geo.ts';
import type { LonLat } from '../geo/geo.ts';
import { LANE_STEP_KM, seaLanePath } from '../geo/seaLanes.ts';
import type { RouteInput, RouteSegment } from './assess.ts';

export interface PortPoint {
  readonly code: string;
  readonly lon: number;
  readonly lat: number;
}

/**
 * Geometry of a planned route for the exposure check: one segment per leg, drawn along the
 * hand-made sea lane when there is one, otherwise along a great circle. Throws on an unknown port
 * so a broken route can never look like "no exposure".
 */
export function buildRouteInput(
  portCodes: readonly string[],
  ports: ReadonlyMap<string, PortPoint>,
): RouteInput {
  const at = (code: string): LonLat => {
    const p = ports.get(code);
    if (p === undefined) throw new Error(`Unknown port ${code} in the route`);
    return [p.lon, p.lat];
  };
  const segments: RouteSegment[] = [];
  for (let i = 1; i < portCodes.length; i++) {
    const from = portCodes[i - 1] as string;
    const to = portCodes[i] as string;
    const start = at(from);
    const end = at(to);
    const path = seaLanePath(from, to, start, end) ?? densify([start, end], LANE_STEP_KM);
    segments.push({ from, to, path });
  }
  return { portCodes: [...portCodes], segments };
}
