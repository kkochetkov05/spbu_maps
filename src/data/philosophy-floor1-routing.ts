import { areas, floor, outlines, places, rooms } from './philosophy-floor1.ts';
import { approximateFloorGraph, ROUTE_CLEARANCE } from '../domain/approximate-graph.ts';
import { corridorSegment } from '../domain/corridor.ts';
import { containsPoint, roomCenter } from '../domain/map.ts';
import type { FloorGraph } from '../domain/routing.ts';

const paths = [
  [[165, 103], [171, 103], [171, 149], [156, 149]],
  [[251, 124], [282, 124], [308, 124], [308, 155], [350, 156], [351, 123], [362, 122]],
  [[138, 433], [138, 454], [165, 454], [165, 460], [244, 460], [310, 449.5], [360, 449.5], [360, 444], [362, 322]],
].map((path) => path.map(([x, y]) => ({ x, y })));
const destinations = [...rooms, ...places.filter((p) => p.kind !== 'entrance')];
export const obstacles = [...rooms.map((r) => r.geometry), ...areas.map((a) => a.geometry),
  ...places.filter((p) => p.kind !== 'entrance').map((p) => p.geometry)];
// Отдельные оси/границы: никакого пути через белый разрыв исходного листа.
const components = outlines.map((outline, i) => {
  const componentRooms = destinations.filter((room) => room.geometry.every((p) =>
    // Граница помещения может совпадать с контуром; используется тот же containsPoint, что для выбора.
    containsPoint(outline, p)));
  const stairs = areas.filter((area) => area.kind === 'stairs' && area.geometry.every((p) => containsPoint(outline, p)));
  const branches = i === 1 ? [paths[i], [{ x: 282, y: 124 }, { x: 282, y: 145 }]] : [paths[i]];
  return approximateFloorGraph(floor.id, componentRooms, outline, obstacles, branches,
    [0.5, 0.25, 0.75, 0.125, 0.875, 0.1875, 0.8125, 0.375, 0.625, 0.4375, 0.5625], stairs);
});

const base = {
  floorId: floor.id, verification: 'approximate' as const,
  nodes: components.flatMap((part) => part.graph.nodes), edges: components.flatMap((part) => part.graph.edges),
  entrances: components.flatMap((part) => part.graph.entrances),
};
const entrance = places.find((p) => p.kind === 'entrance')!;
const point = roomCenter(entrance), junction = { x: 244, y: 460 };
if (!corridorSegment(point, junction, outlines[2], obstacles, ROUTE_CLEARANCE)) throw new Error('Вход не связан с вестибюлем');
export const graph: FloorGraph & { verification: 'approximate' } = {
  ...base, nodes: [...base.nodes, { id: entrance.id, ...point }],
  edges: [...base.edges, { from: entrance.id, to: 'corridor:244:460', cost: Math.hypot(point.x - junction.x, point.y - junction.y), bidirectional: true, enabled: true }],
  entrances: [...base.entrances, { roomId: entrance.id, nodeId: entrance.id }],
};
export const approximateEntrances = components.flatMap((part) => part.approximateEntrances);
export const stairApproaches = components.flatMap((part) => part.stairApproaches);
