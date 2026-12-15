import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decabristovMaps } from '../data/decabristov16.ts';
import { containsPoint, roomAtPoint, roomCenter } from './map.ts';
import { searchRooms } from './search.ts';
import { findRoomRoute } from './routing.ts';

test('именованные проходные зоны Декабристов выбираются, ищутся и доступны в обе стороны', () => {
  for (const map of decabristovMaps) {
    const start = map.rooms[0];
    for (const place of map.places.filter(p => p.walkable)) {
      assert.equal(roomAtPoint(map.places, map.floor.id, roomCenter(place))?.id, place.id);
      assert.ok(searchRooms([...map.rooms, ...map.places], place.name).some(r => r.id === place.id));
      for (const [from, to] of [[start.id, place.id], [place.id, start.id]]) {
        assert.equal(findRoomRoute(map.graph, from, to).status, 'found', `${from} → ${to}`);
      }
    }
  }
  assert.equal(searchRooms(decabristovMaps[0].places, 'Актовый зал')[0]?.id, 'decabristov16-f1-assembly');
});

test('столовая и библиотека пропускают транзит к восточной лестнице', () => {
  for (const [index, key] of [[1, 'canteen'], [2, 'library']] as const) {
    const map = decabristovMaps[index];
    const place = map.places.find(p => p.id.endsWith(`-${key}`))!;
    const target = `${map.floor.id}-stairs-east`;
    for (const [from, to] of [[map.rooms[0].id, target], [target, map.rooms[0].id]]) {
      const result = findRoomRoute(map.graph, from, to);
      assert.equal(result.status, 'found');
      if (result.status === 'found') {
        assert.ok(result.points.some(point => containsPoint(place.geometry, point)));
        assert.ok(!result.nodeIds.includes(`approach:${place.id}`));
      }
    }
  }
});
