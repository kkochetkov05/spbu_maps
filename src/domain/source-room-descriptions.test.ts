import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildings } from '../data/buildings.ts';
import { sourceRoomDescriptions } from '../data/source-room-descriptions.ts';

test('все подписи источников доходят до существующих комнат нужного здания и этажа', () => {
  const rooms = new Map(buildings.flatMap(b => b.maps.flatMap(m => m.rooms.map(r => [r.id, r] as const))));
  for (const [id, description] of Object.entries(sourceRoomDescriptions)) {
    assert.equal(rooms.get(id)?.description, description, id);
  }
  for (const [floor, number, description] of [
    [1, '111', 'Лаборатория экспертной минералогии'],
    [1, '121', 'Заведующий лабораторией'],
    [2, '203', 'Кафедра минералогии'],
    [2, '212', 'Кафедра геохимии'],
  ] as const) {
    assert.equal(rooms.get(`decabristov16-f${floor}-r${number}`)?.description, description);
  }
  assert.notEqual(rooms.get('international-smolny-f1-r-111')?.description,
    rooms.get('decabristov16-f1-r111')?.description);
  assert.equal(rooms.get('management-mikhailovka-f1-annex-right-n-r0')?.description, 'IT-служба');
  assert.equal(rooms.get('management-mikhailovka-f1-west-office-r0')?.description, 'Завхоз');
});
