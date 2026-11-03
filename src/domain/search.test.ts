import assert from 'node:assert/strict';
import { test } from 'node:test';
import { destinationFloorIndex, floorMaps } from '../data/floor-maps.ts';
import { buildingStairLinks } from '../data/philosophy-stairs.ts';
import { findBuildingRoute } from './building-routing.ts';
import { rooms } from '../data/philosophy.ts';
import { philosophyGraph } from '../data/philosophy-routing.ts';
import { findRoomRoute } from './routing.ts';
import { exactRoomNumber, searchRooms } from './search.ts';

test('этаж результата поиска определяется для кабинетов, именованных мест и входа', () => {
  for (const [index, map] of floorMaps.entries()) {
    for (const destination of [...map.rooms, ...map.places]) {
      assert.equal(destinationFloorIndex(destination.id), index, destination.id);
    }
  }
  assert.equal(destinationFloorIndex('missing-destination'), -1);
});

test('поиск Вход → 80/125 и обратно определяет этаж отправления и строит межэтажный путь', () => {
  const destinations = floorMaps.flatMap((map) => [...map.rooms, ...map.places]);
  for (const [from, to] of [['Вход', '80'], ['80', 'Вход'], ['Вход', '125'], ['125', 'Вход']]) {
    const start = exactRoomNumber(destinations, from), end = exactRoomNumber(destinations, to);
    assert.ok(start && end);
    const map = floorMaps[destinationFloorIndex(start.id)];
    assert.ok(map);
    assert.equal(map.floor.id, start.floorId);
    const route = findBuildingRoute(floorMaps.map((map) => map.graph), buildingStairLinks, start.id, end.id);
    assert.equal(route.status, 'found');
    if (route.status !== 'found') return;
    assert.equal(route.legs[0].floorId, start.floorId);
    assert.equal(route.legs.at(-1)!.floorId, end.floorId);
  }
});

test('все номера трёх этажей находятся, повторяющиеся номера сохраняют свои ID', () => {
  for (const { rooms } of floorMaps) {
  const before = rooms.map((r) => r.id);
  for (const room of rooms) assert.ok(searchRooms(rooms, room.number).some((result) => result.id === room.id));

  assert.deepEqual(rooms.map((r) => r.id), before);
  }
  assert.deepEqual(searchRooms(rooms, '54').map((r) => r.number), ['54', '54а']);
  const third = floorMaps.find((map) => map.floor.id === 'floor-3')!.rooms;
  for (const query of ['137а', '137б', '139а', '139б', '104Б', '92A']) assert.ok(exactRoomNumber(third, query));
  assert.equal(exactRoomNumber(third, '68'), undefined);
  assert.equal(exactRoomNumber(rooms, '125'), undefined);
});

test('поиск учитывает пробелы, регистр и латинскую a в буквенном номере', () => {
  for (const query of [' 54а ', '54А', '54a', ' 5 4 A ', '５４а']) {
    assert.equal(searchRooms(rooms, query)[0]?.number, '54а');
  }
});

test('пустой и неизвестный номер не подменяются чужим кабинетом', () => {
  for (const query of ['', '   ', '999', 'кабинет', '4а']) assert.deepEqual(searchRooms(rooms, query), []);
  assert.deepEqual(searchRooms(rooms, '2').map((r) => r.number), ['23', '24', '25', '26', '27', '28', '28а', '29']);
});

test('одинаковые номера на разных этажах остаются отдельными результатами', () => {
  const a = rooms[0], b = { ...a, id: 'other-floor-room', floorId: 'floor-3' };
  assert.deepEqual(searchRooms([a, b], a.number).map((r) => r.id), [a.id, b.id]);
});


test('для маршрута автоматически разрешается только точный уникальный номер', () => {
  assert.equal(exactRoomNumber(rooms, '54')?.number, '54');
  assert.equal(exactRoomNumber(rooms, '54A')?.number, '54а');
  for (const query of ['', '2', '999']) assert.equal(exactRoomNumber(rooms, query), undefined);
  assert.equal(exactRoomNumber([rooms[0], { ...rooms[0], id: 'duplicate', floorId: 'floor-3' }], rooms[0].number), undefined);
});

test('выбор по номеру строит тот же путь, что и выбор тех же кабинетов на карте', () => {
  for (const [from, to] of [['81', '25'], [' 54A ', '23']]) {
    const start = exactRoomNumber(rooms, from), end = exactRoomNumber(rooms, to);
    assert.ok(start && end);
    const route = findRoomRoute(philosophyGraph, start.id, end.id);
    assert.equal(route.status, 'found');
    assert.deepEqual(route, findRoomRoute(philosophyGraph,
      rooms.find((r) => r.number === start.number)!.id, rooms.find((r) => r.number === end.number)!.id));
  }
});
