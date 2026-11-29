// Typed view of the Leaflet map wrapper (MaritimeMapLazy.jsx) for the TypeScript pages.
import type { ComponentType } from 'react';
import MaritimeMapLazyRaw from './MaritimeMapLazy.jsx';

export interface MapStop {
  code: string;
  name: string;
  lat: number;
  lon: number;
}
export interface MapRoute {
  id: string;
  tone: 'primary' | 'alternative' | 'blocked';
  stops: MapStop[];
}
export interface MapProps {
  ports?: readonly MapStop[];
  route?: readonly MapStop[];
  routes?: MapRoute[];
  disruptedCodes?: string[];
  highlightCodes?: string[];
  height?: number;
  interactive?: boolean;
  showChokepoints?: boolean;
  fit?: 'route' | 'ports' | 'world';
  ariaLabel?: string;
}

export const MaritimeMapLazy = MaritimeMapLazyRaw as unknown as ComponentType<MapProps>;
