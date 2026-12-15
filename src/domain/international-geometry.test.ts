import assert from 'node:assert/strict';
import { test } from 'node:test';
import { internationalMaps as maps, internationalStairLinks } from '../data/international-smolny.ts';
import { containsPoint, roomAtPoint, roomCenter } from './map.ts';
import { exactRoomNumber, searchRooms } from './search.ts';
import { findBuildingRoute } from './building-routing.ts';

test('ФМО: шесть южных выступов имеют общий профиль, слева зеркальный, фасад совпадает с фигурами', () => {
  const reference = maps[0].rooms.find(r => r.number === '150–152')!.geometry;
  const normalize = (points: typeof reference, west = false) => {
    const top = Math.min(...points.map(p => p.y)), bottom = Math.max(...points.map(p => p.y));
    return points.map(p => [west ? 604-p.x : p.x, Math.round((p.y-top)/(bottom-top)*1000000)]);
  };
  for (const [index,map] of maps.entries()) {
    const west = index === 0 ? map.rooms.find(r => r.number === '100')!
      : map.areas.find(a => a.id.endsWith('-unknown-sw'))!;
    const east = index === 0 ? map.rooms.find(r => r.number === '150–152')!
      : map.areas.find(a => a.id.endsWith('-unknown-se'))!;
    assert.deepEqual(normalize(east.geometry), normalize(reference));
    assert.deepEqual(normalize(west.geometry,true), normalize(reference));
    for (const shape of [west,east]) for (const point of shape.geometry.slice(2)) {
      assert.ok(map.outlines[0].some(p => p.x === point.x && p.y === point.y), shape.id);
    }
  }
});

test('ФМО: отдельные 128/130/132, две столовые, гардероб справа от 118 и вырез под 123', () => {
  const map = maps[0];
  for (const number of ['128', '130', '132']) {
    const room = exactRoomNumber(map.rooms, number)!;
    assert.equal(room.number, number);
    assert.equal(roomAtPoint(map.rooms, map.floor.id, roomCenter(room))?.id, room.id);
  }
  assert.equal(searchRooms(map.places, 'Столовая').length, 2);
  assert.ok(map.symbols.filter(s => s.kind === 'canteen').length === 2);
  const cloakroom = map.places.find(p => p.kind === 'cloakroom')!;
  assert.ok(roomCenter(cloakroom).x > roomCenter(exactRoomNumber(map.rooms, '118')!).x);
  assert.equal(containsPoint(map.outlines[0], {x:280,y:-25}), false);
  assert.equal(containsPoint(map.outlines[0], {x:155,y:15}), true);
  assert.ok(![...map.rooms, ...map.places, ...map.areas].some(s => containsPoint(s.geometry, {x:155,y:15})));
  const small = exactRoomNumber(map.rooms, '116')!, big = exactRoomNumber(map.rooms, '117')!;
  assert.ok((small.geometry[2].x-small.geometry[0].x)*(small.geometry[2].y-small.geometry[0].y)
    < (big.geometry[2].x-big.geometry[0].x)*(big.geometry[2].y-big.geometry[0].y));
  const room142 = exactRoomNumber(map.rooms, '142')!;
  const male = map.areas.find(a => a.id.endsWith('-wc-e-m'))!;
  assert.equal(room142.geometry[2].y, male.geometry[0].y);
  assert.ok(map.areas.some(a => a.id.endsWith('-transition') && a.kind === 'unknown'));
});

test('ФМО: узкие проходы к 213/214, левый подход к 216 и нижний подход к 225', () => {
  const map = maps[1];
  const entrance = maps[0].places.find(p => p.kind === 'entrance')!;
  for (const number of ['213', '214', '216', '225']) {
    const room = exactRoomNumber(map.rooms, number)!;
    for (const [from,to] of [[entrance.id,room.id],[room.id,entrance.id]]) {
      assert.equal(findBuildingRoute(maps.map(m=>m.graph),internationalStairLinks,from,to).status, 'found', number);
    }
  }
  const hall = exactRoomNumber(map.rooms, '216')!;
  const hallApproach = map.graph.nodes.find(n => n.id === `approach:${hall.id}`)!;
  assert.ok(hallApproach.x < Math.min(...hall.geometry.map(p => p.x)));
  const end = exactRoomNumber(map.rooms, '225')!;
  const approach = map.graph.nodes.find(n => n.id === `approach:${end.id}`)!;
  assert.ok(approach.y > Math.max(...end.geometry.map(p => p.y)));
  assert.ok(map.areas.some(a => a.id.endsWith('-stairs-between')));
  for (const [index,number] of [[1,'224'],[2,'319']] as const) {
    assert.ok(Math.max(...exactRoomNumber(maps[index].rooms,number)!.geometry.map(p=>p.x)) <= 508);
  }
});

test('ФМО: 235 и 325 стыкуются с нижним выступом, номер 100 в широкой верхней части', () => {
  for (const [index,number] of [[1,'235'],[2,'325']] as const) {
    const map = maps[index];
    const room = exactRoomNumber(map.rooms,number)!;
    const projection = map.areas.find(a => a.id.endsWith('-unknown-se'))!;
    assert.equal(Math.max(...room.geometry.map(p=>p.y)),Math.min(...projection.geometry.map(p=>p.y)));
    assert.ok(containsPoint(room.geometry,{x:540,y:133}));
    assert.ok(containsPoint(projection.geometry,{x:540,y:135}));
  }
  const room = exactRoomNumber(maps[0].rooms,'100')!;
  assert.deepEqual(roomCenter(room),{x:82,y:145});
  assert.ok(containsPoint(room.geometry,roomCenter(room)));
});
