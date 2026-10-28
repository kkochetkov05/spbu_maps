import type { Point, Room } from './map.ts';
import { corridorSegment, projectOnSegment } from './corridor.ts';
import type { FloorGraph, RouteEdge, RouteNode } from './routing.ts';

export const ROUTE_CLEARANCE = 1.5;
export function approximateFloorGraph(floorId: string, rooms: readonly Pick<Room, 'id' | 'geometry'>[], outline: readonly Point[],
  routingObstacles: readonly (readonly Point[])[], paths: readonly (readonly Point[])[],
  wallPositions: readonly number[] = [0.5, 0.25, 0.75, 0.125, 0.875, 0.1875, 0.8125],
  stairs: readonly Pick<Room, 'id' | 'geometry'>[] = []) {
  const segments = paths.flatMap((path) => path.slice(1).map((b, i) => ({ a: path[i], b })));
  const clear = (a: Point, b: Point) => corridorSegment(a, b, outline, routingObstacles, ROUTE_CLEARANCE);
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

  // Точки — предположение для предварительного маршрута, не найденные реальные дверные проёмы.
  const approaches = [...rooms, ...stairs].flatMap((room) => {
    const polygon = room.geometry;
    const winding = Math.sign(polygon.reduce((sum, p, i) => {
      const q = polygon[(i + 1) % polygon.length];
      return sum + p.x * q.y - q.x * p.y;
    }, 0));
    let best: { roomId: string; door: Point; approach: Point; junction: Point; segmentIndex: number; score: number; verification: 'approximate' } | undefined;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      const length = distance(a, b);
      if (!length) continue;
      // shortcut: фиксированные положения на стене; если кабинет не получает подход, уточнить кандидаты/ось коридора.
      for (const t of wallPositions) {
        const door = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
        const approach = { x: door.x + winding * (b.y - a.y) * 2 / length, y: door.y - winding * (b.x - a.x) * 2 / length };
        if (!clear(approach, approach)) continue;
        segments.forEach((segment, segmentIndex) => {
          const junction = projectOnSegment(approach, segment.a, segment.b);
          const score = distance(approach, junction) + Math.abs(t - 0.5) * length * 0.2;
          if ((!best || score < best.score) && clear(approach, junction)) {
            best = { roomId: room.id, door, approach, junction, segmentIndex, score, verification: 'approximate' };
          }
        });
      }
    }
    return best ? [best] : [];
  });

  const nodes = new Map<string, RouteNode>();
  const edges: RouteEdge[] = [];
  function addNode(id: string, point: Point): string {
    nodes.set(id, { id, x: point.x, y: point.y });
    return id;
  }
  function addEdge(from: string, to: string) {
    edges.push({ from, to, cost: distance(nodes.get(from)!, nodes.get(to)!), bidirectional: true, enabled: true });
  }
  segments.forEach((segment, segmentIndex) => {
    const entries = approaches.filter((entry) => entry.segmentIndex === segmentIndex);
    const stops = [
      { id: `corridor:${segment.a.x}:${segment.a.y}`, point: segment.a },
      ...entries.map((entry) => ({ id: `junction:${entry.roomId}`, point: entry.junction })),
      { id: `corridor:${segment.b.x}:${segment.b.y}`, point: segment.b },
    ].sort((a, b) => distance(segment.a, a.point) - distance(segment.a, b.point));
    stops.forEach((stop) => addNode(stop.id, stop.point));
    stops.slice(1).forEach((stop, i) => addEdge(stops[i].id, stop.id));
    for (const entry of entries) {
      addNode(`approach:${entry.roomId}`, entry.approach);
      addEdge(`approach:${entry.roomId}`, `junction:${entry.roomId}`);
    }
  });

  const graph: FloorGraph & { verification: 'approximate' } = {
    floorId, verification: 'approximate', nodes: [...nodes.values()], edges,
    entrances: approaches.map((entry) => ({ roomId: entry.roomId, nodeId: `approach:${entry.roomId}` })),
  };

  return { graph, approximateEntrances: approaches.filter((entry) => rooms.some((room) => room.id === entry.roomId)),
    stairApproaches: approaches.filter((entry) => stairs.some((stair) => stair.id === entry.roomId)) };
}
