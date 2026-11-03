import type { Place, Point } from '../domain/map.ts';
import * as first from './philosophy-floor1.ts';
import { graph as firstGraph } from './philosophy-floor1-routing.ts';
import * as second from './philosophy.ts';
import * as third from './philosophy-floor3.ts';
import { philosophyGraph } from './philosophy-routing.ts';
import { graph } from './philosophy-floor3-routing.ts';
import { withLegendDescriptions } from './philosophy-legend.ts';
import { createServiceSymbols } from '../map/symbols.ts';

const maps = [
  { ...first, courtyard: [] as readonly Point[], symbols: createServiceSymbols([...first.areas, ...first.places]), graph: firstGraph },
  { ...second, outlines: [second.outline], places: [] as readonly Place[], symbols: createServiceSymbols(second.areas), graph: philosophyGraph },
  { ...third, outlines: [third.outline], places: [] as readonly Place[], symbols: createServiceSymbols(third.areas), graph },
] as const;
export const floorMaps = maps.map((map) => ({ ...map, rooms: withLegendDescriptions(map.rooms) }));
export type FloorMap = typeof floorMaps[number];

export function destinationFloorIndex(destinationId: string): number {
  return floorMaps.findIndex((map) => [...map.rooms, ...map.places].some((place) => place.id === destinationId));
}
