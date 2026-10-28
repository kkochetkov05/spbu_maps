import type { Point } from './map.ts';
import { findRoomRoute, validateGraph, type FloorGraph, type RouteEdge, type RouteResult } from './routing.ts';

export type StairLanding = { floorId: string; stairId: string };
export type StairLink = {
  id: string; label: string; from: StairLanding; to: StairLanding; cost: number; enabled: boolean;
};
export type FloorLeg = { floorId: string; points: readonly Point[] };
export type StairStep = { linkId: string; label: string; from: StairLanding; to: StairLanding };
export type BuildingRoute = Exclude<RouteResult, { status: 'found' }> | {
  status: 'found'; cost: number; legs: readonly FloorLeg[]; stairs: readonly StairStep[];
};

export function findBuildingRoute(floors: readonly FloorGraph[], links: readonly StairLink[], from: string, to: string): BuildingRoute {
  const invalid = { status: 'unavailable', reason: 'invalid-graph' } as const;
  if (new Set(floors.map((f) => f.floorId)).size !== floors.length || floors.some((f) => validateGraph(f).length)
    || new Set(links.map((l) => l.id)).size !== links.length) return invalid;
  const nodeId = (floorId: string, id: string) => `${floorId}/${id}`;
  const hasLanding = (landing: StairLanding) => floors.some((f) => f.floorId === landing.floorId
    && f.entrances.some((entry) => entry.roomId === landing.stairId && entry.nodeId === `approach:${landing.stairId}`));
  const landingId = (landing: StairLanding) => nodeId(landing.floorId, `approach:${landing.stairId}`);
  const landings = new Set(links.flatMap((l) => [landingId(l.from), landingId(l.to)]));
  const nodeFloors = new Map(floors.flatMap((f) => f.nodes.map((n) => [nodeId(f.floorId, n.id), f.floorId] as const)));
  const edges: RouteEdge[] = floors.flatMap((f) => f.edges.map((e) => ({ ...e,
    from: nodeId(f.floorId, e.from), to: nodeId(f.floorId, e.to) })));
  const transfers = new Map<string, StairStep>();
  for (const link of links) {
    const a = landingId(link.from), b = landingId(link.to);
    if (!link.id || !link.label || link.from.floorId === link.to.floorId || !nodeFloors.has(a) || !nodeFloors.has(b) || !hasLanding(link.from) || !hasLanding(link.to)
      || !Number.isFinite(link.cost) || link.cost < 0 || typeof link.enabled !== 'boolean') return invalid;
    if (!link.enabled) continue;
    if (transfers.has(`${a}>${b}`)) return invalid;
    edges.push({ from: a, to: b, cost: link.cost, bidirectional: true, enabled: true });
    transfers.set(`${a}>${b}`, { linkId: link.id, label: link.label, from: link.from, to: link.to });
    transfers.set(`${b}>${a}`, { linkId: link.id, label: link.label, from: link.to, to: link.from });
  }
  // floorId адаптера не используется в результате: каждый узел сохраняет настоящий этаж отдельно.
  const graph: FloorGraph = {
    floorId: 'building', nodes: floors.flatMap((f) => f.nodes.map((n) => ({ ...n, id: nodeId(f.floorId, n.id) }))), edges,
    entrances: floors.flatMap((f) => f.entrances.map((e) => ({ ...e, nodeId: nodeId(f.floorId, e.nodeId) })))
      .filter((e) => !landings.has(e.nodeId)),
  };
  if (validateGraph(graph).length) return invalid;
  const startFloor = floors.find((f) => f.entrances.some((e) => e.roomId === from));
  const endFloor = floors.find((f) => f.entrances.some((e) => e.roomId === to));
  // Сохраняем одноэтажный путь, если он есть; раздельные крылья могут соединяться через лестницы.
  if (startFloor && startFloor === endFloor) {
    const route = findRoomRoute(startFloor, from, to);
    if (route.status === 'found') return { status: 'found', cost: route.cost,
      legs: [{ floorId: startFloor.floorId, points: route.points }], stairs: [] };
    if (route.status !== 'unavailable' || route.reason !== 'no-path') return route;
  }
  const route = findRoomRoute(graph, from, to);
  if (route.status !== 'found') return route;
  const legs: { floorId: string; points: Point[] }[] = [];
  const stairs: StairStep[] = [];
  route.nodeIds.forEach((id, i) => {
    const floorId = nodeFloors.get(id)!;
    if (!i || floorId !== legs[legs.length - 1].floorId) {
      if (i) stairs.push(transfers.get(`${route.nodeIds[i - 1]}>${id}`)!);
      legs.push({ floorId, points: [] });
    }
    legs[legs.length - 1].points.push(route.points[i]);
  });
  return { status: 'found', cost: route.cost, legs, stairs };
}
