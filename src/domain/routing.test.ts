import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findRoomRoute, validateGraph, type FloorGraph } from './routing.ts';

function graph(): FloorGraph {
  return {
    floorId: 'test-floor',
    nodes: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, x: i, y: 0 })),
    edges: [
      { from: 'a', to: 'd', cost: 10, bidirectional: true, enabled: true },
      { from: 'a', to: 'b', cost: 2, bidirectional: true, enabled: true },
      { from: 'b', to: 'c', cost: 1, bidirectional: true, enabled: true },
      { from: 'c', to: 'd', cost: 2, bidirectional: true, enabled: true },
    ], entrances: [{ roomId: 'room-a', nodeId: 'a' }, { roomId: 'room-d', nodeId: 'd' }],
  };
}

test('Дейкстра выбирает меньшую стоимость, а не меньшее число рёбер; входные данные не меняются', () => {
  const input = graph(), before = structuredClone(input);
  const route = findRoomRoute(input, 'room-a', 'room-d');
  assert.equal(route.status, 'found');
  if (route.status !== 'found') return;
  assert.equal(route.cost, 5);
  assert.deepEqual(route.points, input.nodes.map(({ x, y }) => ({ x, y })));
  assert.deepEqual(input, before);
});

test('закрытые и направленные рёбра, нулевые веса и отсутствие пути', () => {
  const input = graph();
  const directed = { ...input, edges: input.edges.map((e) => ({ ...e, bidirectional: false })) };
  assert.equal(findRoomRoute(directed, 'room-a', 'room-d').status, 'found');
  assert.deepEqual(findRoomRoute(directed, 'room-d', 'room-a'), { status: 'unavailable', reason: 'no-path' });
  const closed = { ...input, edges: input.edges.map((e) => ({ ...e, enabled: e.from !== 'a' })) };
  assert.deepEqual(findRoomRoute(closed, 'room-a', 'room-d'), { status: 'unavailable', reason: 'no-path' });
  const zero = { ...input, edges: input.edges.map((e) => ({ ...e, cost: 0 })) };
  const result = findRoomRoute(zero, 'room-a', 'room-d');
  assert.equal(result.status, 'found');
  if (result.status === 'found') assert.equal(result.cost, 0);
});

test('равные начало/цель и неизвестный кабинет обрабатываются отдельно', () => {
  assert.deepEqual(findRoomRoute(graph(), 'room-a', 'room-a'), { status: 'same-room' });
  assert.deepEqual(findRoomRoute(graph(), 'missing', 'room-d'), { status: 'unavailable', reason: 'missing-entrance' });
});

test('отрицательные/неконечные веса, дубли и повреждённые ссылки отклоняются', () => {
  const input = graph();
  const invalid: FloorGraph[] = [
    ...[-1, NaN, Infinity].map((cost) => ({ ...input, edges: [{ ...input.edges[0], cost }] })),
    { ...input, floorId: '' },
    { ...input, nodes: [...input.nodes, input.nodes[0]] },
    { ...input, nodes: [{ ...input.nodes[0], x: NaN }, ...input.nodes.slice(1)] },
    { ...input, edges: [{ ...input.edges[0], to: 'missing' }] },
    { ...input, entrances: [...input.entrances, input.entrances[0]] },
    { ...input, entrances: [{ roomId: 'a', nodeId: 'missing' }] },
    { ...input, entrances: [...input.entrances, { roomId: 'another', nodeId: 'a' }] },
  ];
  for (const bad of invalid) {
    assert.ok(validateGraph(bad).length);
    assert.deepEqual(findRoomRoute(bad, 'room-a', 'room-d'), { status: 'unavailable', reason: 'invalid-graph' });
  }
});

test('дверь постороннего кабинета не превращается в транзитный проход', () => {
  const input = graph();
  const blocked = { ...input, edges: input.edges.slice(1), entrances: [...input.entrances, { roomId: 'third-room', nodeId: 'b' }] };
  assert.deepEqual(findRoomRoute(blocked, 'room-a', 'room-d'), { status: 'unavailable', reason: 'no-path' });
});

test('переполнение суммы весов не выдаётся за найденный путь или обычную недостижимость', () => {
  const input = graph();
  const huge = { ...input, edges: input.edges.slice(1).map((e) => ({ ...e, cost: Number.MAX_VALUE })) };
  assert.deepEqual(findRoomRoute(huge, 'room-a', 'room-d'), { status: 'unavailable', reason: 'invalid-graph' });
});
