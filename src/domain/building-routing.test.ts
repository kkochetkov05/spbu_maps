import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findBuildingRoute, type StairLink } from './building-routing.ts';
import { findRoomRoute, type FloorGraph } from './routing.ts';
import { floorMaps } from '../data/floor-maps.ts';
import { stairLinks } from '../data/philosophy-stairs.ts';
import { corridorSegment } from './corridor.ts';
import { ROUTE_CLEARANCE } from './approximate-graph.ts';
import { routingObstacles as obstacles2 } from '../data/philosophy-routing.ts';
import { routingObstacles as obstacles3 } from '../data/philosophy-floor3-routing.ts';
import { containsPoint } from './map.ts';
import { exactRoomNumber, searchRooms } from './search.ts';

const upperMaps = floorMaps.filter((map) => map.floor.id !== 'floor-1');
const graphs = upperMaps.map((m) => m.graph);
const rooms = upperMaps.flatMap((m) => [...m.rooms]);
const id = (number: string) => exactRoomNumber(rooms, number)!.id;

test('все четыре пары лестниц доступны; выбирается выгодная лестница и путь делится по этажам', () => {
  const before = structuredClone(graphs);
  for (const [a, b, corner] of [['68', '125', 'nw'], ['50', '147', 'ne'], ['81', '89', 'sw'], ['25', '173', 'se']]) {
    for (const reverse of [false, true]) {
      const result = findBuildingRoute(graphs, stairLinks, id(reverse ? b : a), id(reverse ? a : b));
      assert.equal(result.status, 'found');
      if (result.status !== 'found') continue;
      assert.deepEqual(result.legs.map((l) => l.floorId), reverse ? ['floor-3', 'floor-2'] : ['floor-2', 'floor-3']);
      assert.equal(result.stairs.length, 1);
      assert.equal(result.stairs[0].linkId, `stairs-2-3-${corner}`);
      for (const leg of result.legs) {
        const map = floorMaps.find((m) => m.floor.id === leg.floorId)!;
        const obstacles = leg.floorId === 'floor-2' ? obstacles2 : obstacles3;
        assert.ok(leg.points.length > 1);
        for (let i = 1; i < leg.points.length; i++) assert.ok(corridorSegment(leg.points[i - 1], leg.points[i], map.outlines[0], obstacles, ROUTE_CLEARANCE));
      }
    }
  }
  assert.deepEqual(graphs, before);
});

test('каждая пара работает отдельно, отключённая лестница заменяется другой; все закрыты — пути нет', () => {
  for (const link of stairLinks) {
    const result = findBuildingRoute(graphs, stairLinks.map((l) => ({ ...l, enabled: l.id === link.id })), id('68'), id('173'));
    assert.equal(result.status, 'found');
    if (result.status === 'found') assert.equal(result.stairs[0].linkId, link.id);
  }
  const blocked = stairLinks.map((l) => ({ ...l, enabled: l.id !== 'stairs-2-3-nw' }));
  const alternative = findBuildingRoute(graphs, blocked, id('68'), id('125'));
  assert.equal(alternative.status, 'found');
  if (alternative.status === 'found') assert.notEqual(alternative.stairs[0].linkId, 'stairs-2-3-nw');
  assert.deepEqual(findBuildingRoute(graphs, stairLinks.map((l) => ({ ...l, enabled: false })), id('68'), id('125')),
    { status: 'unavailable', reason: 'no-path' });
});

test('на одном этаже путь/ошибки прежние, одинаковый кабинет и отсутствующий номер не подменяются', () => {
  for (const [a, b, map] of [['81', '25', upperMaps[0]], ['89', '150', upperMaps[1]]] as const) {
    const direct = findRoomRoute(map.graph, id(a), id(b));
    const result = findBuildingRoute(graphs, stairLinks, id(a), id(b));
    assert.equal(result.status, 'found');
    assert.equal(direct.status, 'found');
    if (result.status === 'found' && direct.status === 'found') {
      assert.equal(result.cost, direct.cost);
      assert.deepEqual(result.legs, [{ floorId: map.floor.id, points: direct.points }]);
      assert.deepEqual(result.stairs, []);
    }
  }
  assert.deepEqual(findBuildingRoute(graphs, stairLinks, id('68'), id('68')), { status: 'same-room' });
  assert.deepEqual(findBuildingRoute(graphs, stairLinks, 'missing', id('125')), { status: 'unavailable', reason: 'missing-entrance' });
});

test('лестничные подходы находятся снаружи площадок, внутри безопасного коридора', () => {
  for (const map of upperMaps) for (const area of map.areas.filter((a) => a.kind === 'stairs')) {
    const entry = map.graph.entrances.find((e) => e.roomId === area.id)!;
    assert.ok(entry);
    const node = map.graph.nodes.find((n) => n.id === entry.nodeId)!;
    assert.equal(containsPoint(area.geometry, node), false);
    assert.ok(corridorSegment(node, node, map.outlines[0], map.floor.id === 'floor-2' ? obstacles2 : obstacles3, ROUTE_CLEARANCE));
  }
});

test('общий поиск даёт настоящие этажи и позволяет задать межэтажные начало/цель', () => {
  assert.equal(exactRoomNumber(rooms, '68')?.floorId, 'floor-2');
  assert.equal(exactRoomNumber(rooms, '137Б')?.floorId, 'floor-3');
  assert.ok(searchRooms(rooms, '8').some((r) => r.floorId === 'floor-2'));
  assert.ok(searchRooms(rooms, '8').some((r) => r.floorId === 'floor-3'));
  const duplicate = { ...rooms[0], id: 'duplicate', floorId: 'floor-3' };
  assert.equal(exactRoomNumber([...rooms, duplicate], rooms[0].number), undefined);
});

function tinyFloor(floorId: string): FloorGraph {
  return { floorId, nodes: [{ id: 'room', x: 0, y: 0 }, { id: 'approach:stairs', x: 1, y: 0 }],
    entrances: [{ roomId: `${floorId}-room`, nodeId: 'room' }, { roomId: 'stairs', nodeId: 'approach:stairs' }],
    edges: [{ from: 'room', to: 'approach:stairs', cost: 1, enabled: true, bidirectional: true }] };
}
const link = (a: string, b: string): StairLink => ({ id: `${a}-${b}`, label: 'Лестница',
  from: { floorId: a, stairId: 'stairs' }, to: { floorId: b, stairId: 'stairs' }, cost: 10, enabled: true });

test('граф объединяет одинаковые локальные ID без склейки координат и поддерживает цепочку трёх этажей', () => {
  const floors = ['one', 'two', 'three'].map(tinyFloor);
  const result = findBuildingRoute(floors, [link('one', 'two'), link('two', 'three')], 'one-room', 'three-room');
  assert.equal(result.status, 'found');
  if (result.status === 'found') {
    assert.equal(result.cost, 22);
    assert.deepEqual(result.legs.map((l) => l.floorId), ['one', 'two', 'three']);
    assert.equal(result.stairs.length, 2);
  }
});

test('повреждённые/повторяющиеся этажи, привязки лестниц и веса отклоняются', () => {
  const floors = [tinyFloor('one'), tinyFloor('two')];
  const valid = link('one', 'two');
  for (const links of [[{ ...valid, cost: -1 }], [{ ...valid, cost: Infinity }], [valid, valid],
    [{ ...valid, to: { floorId: 'missing', stairId: 'stairs' } }], [{ ...valid, to: valid.from }]]) {
    assert.deepEqual(findBuildingRoute(floors, links, 'one-room', 'two-room'), { status: 'unavailable', reason: 'invalid-graph' });
  }
  const unbound = { ...floors[1], entrances: floors[1].entrances.filter((e) => e.roomId !== 'stairs') };
  assert.deepEqual(findBuildingRoute([floors[0], unbound], [valid], 'one-room', 'two-room'), { status: 'unavailable', reason: 'invalid-graph' });
  assert.deepEqual(findBuildingRoute([floors[0], floors[0]], [], 'one-room', 'one-room'), { status: 'unavailable', reason: 'invalid-graph' });
  const duplicate = { ...floors[1], entrances: [{ roomId: 'one-room', nodeId: 'room' }, floors[1].entrances[1]] };
  assert.deepEqual(findBuildingRoute([floors[0], duplicate], [valid], 'one-room', 'one-room'), { status: 'unavailable', reason: 'invalid-graph' });
});
