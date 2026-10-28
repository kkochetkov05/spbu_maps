import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approximateEntrances, philosophyGraph, ROUTE_CLEARANCE, routingObstacles } from '../data/philosophy-routing.ts';
import { areas, floor, outline, rooms } from '../data/philosophy.ts';
import { containsPoint } from './map.ts';
import { corridorSegment } from './corridor.ts';
import { findRoomRoute, validateGraph } from './routing.ts';

test('для всех 66 кабинетов есть отдельный условный подход с внешней стороны стены', () => {
  assert.equal(philosophyGraph.verification, 'approximate');
  assert.equal(philosophyGraph.floorId, floor.id);
  assert.equal(approximateEntrances.length, rooms.length);
  assert.deepEqual(validateGraph(philosophyGraph), []);
  for (const room of rooms) {
    const entry = approximateEntrances.find((e) => e.roomId === room.id);
    assert.ok(entry, room.number);
    assert.equal(entry.verification, 'approximate');
    assert.ok(containsPoint(room.geometry, entry.door), room.number);
    assert.equal(containsPoint(room.geometry, entry.approach), false);
    assert.ok(corridorSegment(entry.approach, entry.approach, outline, routingObstacles, ROUTE_CLEARANCE));
  }
});

test('все рёбра графа проходят с запасом по коридору/холлу, не через кабинет, лестницу или двор', () => {
  const nodes = new Map(philosophyGraph.nodes.map((n) => [n.id, n]));
  for (const edge of philosophyGraph.edges) {
    assert.ok(corridorSegment(nodes.get(edge.from)!, nodes.get(edge.to)!, outline, routingObstacles, ROUTE_CLEARANCE), `${edge.from} → ${edge.to}`);
  }
});

test('каждый кабинет достижим по предварительному графу; юг не срезается через залы', () => {
  const id = (number: string) => rooms.find((r) => r.number === number)!.id;
  for (const room of rooms) {
    const result = findRoomRoute(philosophyGraph, id('68'), room.id);
    assert.equal(result.status, room.number === '68' ? 'same-room' : 'found', room.number);
  }
  const bottom = findRoomRoute(philosophyGraph, id('81'), id('25'));
  assert.equal(bottom.status, 'found');
  if (bottom.status === 'found') assert.ok(bottom.points.some((p) => p.y < 120));
  const hall = areas.find((a) => a.kind === 'hall')!;
  const lecture = findRoomRoute(philosophyGraph, id('68'), id('45'));
  assert.equal(lecture.status, 'found');
  if (lecture.status === 'found') assert.ok(lecture.points.some((p) => containsPoint(hall.geometry, p)));
});

test('третий этаж: условные подходы всех кабинетов и рёбра лежат вне комнат/двора/лестниц', async () => {
  const third = await import('../data/philosophy-floor3.ts');
  const { graph, approximateEntrances, routingObstacles } = await import('../data/philosophy-floor3-routing.ts');
  assert.equal(graph.floorId, third.floor.id);
  assert.equal(graph.verification, 'approximate');
  assert.deepEqual(validateGraph(graph), []);
  const missing = third.rooms.filter((r) => !approximateEntrances.some((e) => e.roomId === r.id));
  assert.deepEqual(missing.map((r) => r.number), []);
  assert.equal(approximateEntrances.length, third.rooms.length);
  for (const entry of approximateEntrances) {
    const room = third.rooms.find((r) => r.id === entry.roomId)!;
    assert.ok(containsPoint(room.geometry, entry.door), room.number);
    assert.equal(containsPoint(room.geometry, entry.approach), false);
  }
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const edge of graph.edges) {
    assert.ok(corridorSegment(nodes.get(edge.from)!, nodes.get(edge.to)!, third.outline, routingObstacles, ROUTE_CLEARANCE), `${edge.from} → ${edge.to}`);
  }
  const start = third.rooms.find((r) => r.number === '125')!;
  for (const room of third.rooms) {
    assert.equal(findRoomRoute(graph, start.id, room.id).status, room.id === start.id ? 'same-room' : 'found', room.number);
  }
  const left = third.rooms.find((r) => r.number === '89')!;
  const right = third.rooms.find((r) => r.number === '150')!;
  const across = findRoomRoute(graph, left.id, right.id);
  assert.equal(across.status, 'found');
  if (across.status === 'found') assert.ok(across.points.some((p) => p.y < 120));
  assert.equal(findRoomRoute(graph, rooms[0].id, right.id).status, 'unavailable');
});
