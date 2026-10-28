import type { Point } from './map.ts';

export type RouteNode = Point & { id: string };
export type RouteEdge = { from: string; to: string; cost: number; bidirectional: boolean; enabled: boolean };
export type FloorGraph = {
  floorId: string;
  nodes: readonly RouteNode[];
  edges: readonly RouteEdge[];
  entrances: readonly { roomId: string; nodeId: string }[];
};
export type RouteResult =
  | { status: 'found'; floorId: string; points: readonly Point[]; nodeIds: readonly string[]; cost: number }
  | { status: 'same-room' }
  | { status: 'unavailable'; reason: 'invalid-graph' | 'missing-entrance' | 'no-path' };

export function validateGraph(graph: FloorGraph): string[] {
  const errors: string[] = [];
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  if (!graph.floorId || nodes.size !== graph.nodes.length) errors.push('Этаж или повторяющиеся ID узлов');
  for (const node of graph.nodes) {
    if (!node.id || !Number.isFinite(node.x) || !Number.isFinite(node.y)) errors.push(`Некорректный узел ${node.id}`);
  }
  for (const edge of graph.edges) {
    if (!nodes.has(edge.from) || !nodes.has(edge.to) || !Number.isFinite(edge.cost) || edge.cost < 0
      || typeof edge.enabled !== 'boolean' || typeof edge.bidirectional !== 'boolean') errors.push(`Некорректное ребро ${edge.from} → ${edge.to}`);
  }
  const roomIds = new Set<string>();
  const doorIds = new Set<string>();
  for (const entry of graph.entrances) {
    if (!entry.roomId || roomIds.has(entry.roomId) || doorIds.has(entry.nodeId) || !nodes.has(entry.nodeId)) errors.push(`Некорректная привязка ${entry.roomId}`);
    roomIds.add(entry.roomId);
    doorIds.add(entry.nodeId);
  }
  return errors;
}

export function findRoomRoute(graph: FloorGraph, fromRoomId: string, toRoomId: string): RouteResult {
  if (validateGraph(graph).length) return { status: 'unavailable', reason: 'invalid-graph' };
  const start = graph.entrances.find((e) => e.roomId === fromRoomId)?.nodeId;
  const target = graph.entrances.find((e) => e.roomId === toRoomId)?.nodeId;
  if (!start || !target) return { status: 'unavailable', reason: 'missing-entrance' };
  if (fromRoomId === toRoomId) return { status: 'same-room' };
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const adjacent = new Map(graph.nodes.map((n) => [n.id, [] as { to: string; cost: number }[]]));
  for (const edge of graph.edges) {
    if (!edge.enabled) continue;
    adjacent.get(edge.from)!.push({ to: edge.to, cost: edge.cost });
    if (edge.bidirectional) adjacent.get(edge.to)!.push({ to: edge.from, cost: edge.cost });
  }
  const doors = new Set(graph.entrances.map((e) => e.nodeId));
  const distance = new Map<string, number>([[start, 0]]);
  const previous = new Map<string, string>();
  const visited = new Set<string>();
  // shortcut: линейный выбор ближайшего узла достаточен для текущего небольшого здания; очередь нужна при измеренном замедлении больших графов.
  while (true) {
    let current: string | undefined;
    let best = Infinity;
    for (const [id, cost] of distance) {
      if (!visited.has(id) && cost < best) { current = id; best = cost; }
    }
    if (current === undefined) return { status: 'unavailable', reason: 'no-path' };
    if (current === target) {
      const ids = [target];
      while (ids[ids.length - 1] !== start) ids.push(previous.get(ids[ids.length - 1])!);
      ids.reverse();
      return { status: 'found', floorId: graph.floorId, cost: best,
        nodeIds: ids, points: ids.map((id) => ({ x: nodes.get(id)!.x, y: nodes.get(id)!.y })) };
    }
    visited.add(current);
    // Условная дверь — конечная точка, через чужие кабинеты транзита нет.
    if (doors.has(current) && current !== start) continue;
    for (const edge of adjacent.get(current)!) {
      const next = best + edge.cost;
      if (!Number.isFinite(next)) return { status: 'unavailable', reason: 'invalid-graph' };
      if (next < (distance.get(edge.to) ?? Infinity)) { distance.set(edge.to, next); previous.set(edge.to, current); }
    }
  }
}
