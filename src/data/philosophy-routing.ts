import { areas, courtyard, floor, outline, rooms } from './philosophy.ts';
import type { Point } from '../domain/map.ts';
import { approximateFloorGraph } from '../domain/approximate-graph.ts';
export { ROUTE_CLEARANCE } from '../domain/approximate-graph.ts';

// Холл лектория допускает подход к 45; через аудитории, санузлы и лестницы транзита нет.
export const routingObstacles = [courtyard, ...rooms.map((r) => r.geometry), ...areas.filter((a) => a.kind !== 'hall').map((a) => a.geometry)];
const paths: readonly (readonly Point[])[] = [
  // П-образный коридор: нижние залы не образуют сквозное южное кольцо.
  [{ x: 554, y: 446 }, { x: 505, y: 442 }, { x: 507, y: 140 }, { x: 512, y: 126 },
    { x: 513, y: 110 }, { x: 535, y: 108.8 }, { x: 743, y: 113 }, { x: 750, y: 127 },
    { x: 750, y: 135 }, { x: 753, y: 141 }, { x: 756, y: 147 }, { x: 754, y: 432 },
    { x: 751, y: 435 }, { x: 710, y: 435 }],
  [{ x: 554, y: 446 }, { x: 573, y: 446 }, { x: 573, y: 480 }],
];
export const { graph: philosophyGraph, approximateEntrances, stairApproaches } = approximateFloorGraph(floor.id, rooms, outline, routingObstacles, paths, undefined, areas.filter((area) => area.kind === 'stairs'));
