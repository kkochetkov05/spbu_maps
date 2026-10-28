import assert from 'node:assert/strict';
import { test } from 'node:test';
import { floorMaps } from '../data/floor-maps.ts';
import { legendEntries, withLegendDescriptions } from '../data/philosophy-legend.ts';
import { rooms as first } from '../data/philosophy-floor1.ts';
import { rooms as second } from '../data/philosophy.ts';
import { rooms as third } from '../data/philosophy-floor3.ts';

const rooms = floorMaps.flatMap((map) => [...map.rooms]);

test('37 подписей легенды: 33 однозначных ID соответствуют номерам и имеют описание в каталоге', () => {
  assert.equal(legendEntries.length, 37);
  assert.equal(new Set(legendEntries.map((e) => e.number)).size, 37);
  const assigned = legendEntries.filter((e) => e.roomId);
  assert.equal(assigned.length, 33);
  assert.equal(new Set(assigned.map((e) => e.roomId)).size, 33);
  assert.equal(rooms.filter((room) => room.description).length, 33);
  for (const entry of assigned) {
    const room = rooms.find((room) => room.id === entry.roomId);
    assert.ok(room, entry.roomId);
    assert.equal(room.number, entry.number);
    assert.equal(room.description, entry.description);
    assert.ok(entry.description.trim());
    assert.equal(room.source.verification, 'image-only');
  }
});

test('конфликтующие 17/22/23/24 не получают догадок; 15/18 имеют по одному соответствию', () => {
  assert.deepEqual(legendEntries.filter((e) => !e.roomId).map((e) => e.number).sort(), ['17', '22', '23', '24']);
  for (const number of ['17', '22', '23', '24']) {
    const matches = rooms.filter((room) => room.number === number);
    assert.equal(matches.length, 2, number);
    assert.ok(matches.every((room) => room.description === undefined), number);
  }
  for (const number of ['15', '18']) assert.equal(rooms.filter((room) => room.number === number).length, 1);
  assert.equal(rooms.find((room) => room.id === 'phil-f2-r064')!.name, 'Малый актовый зал');
  assert.equal(rooms.find((room) => room.id === 'phil-f3-r104a')!.description, 'Кафедра этики');
  assert.equal(rooms.find((room) => room.id === 'phil-f3-r104b')!.description, 'Кафедра логики');
  assert.ok(rooms.find((room) => room.number === '45а')!.description);
  assert.equal(rooms.find((room) => room.number === '45')!.description, undefined);
  assert.ok(rooms.find((room) => room.number === '73')!.description);
  assert.equal(rooms.find((room) => room.number === '73а')!.description, undefined);
});

test('добавление описания не меняет исходные комнаты, названия, геометрию или источник', () => {
  const raw = [...first, ...second, ...third], before = structuredClone(raw);
  const decorated = withLegendDescriptions(raw);
  assert.deepEqual(raw, before);
  decorated.forEach((room, i) => {
    const { description, ...rest } = room;
    assert.deepEqual(rest, raw[i]);
    assert.equal(room.geometry, raw[i].geometry);
  });
  const reading = decorated.find((room) => room.id === 'phil-f2-r062')!;
  assert.equal(reading.description, reading.name);
});
