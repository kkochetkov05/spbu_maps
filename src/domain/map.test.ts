import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { building, corridor, department, floor, rooms } from '../data/philosophy.ts';
import { containsPoint, polygonPoints, roomAtPoint, roomCenter } from './map.ts';
import { fitImage, viewportToMap } from '../map/viewport.ts';

test('восемь комнат пилота имеют уникальные ID, этаж и происхождение; все координаты внутри viewBox', () => {
  assert.equal(floor.buildingId, building.id);
  assert.ok(building.departmentIds.includes(department.id));
  assert.notEqual(building.id, department.id);
  assert.equal(new Set(rooms.map((r) => r.id)).size, rooms.length);
  assert.deepEqual(rooms.map((r) => r.number), ['68', '66', '64', '62', '60', '58', '56', '54']);
  for (const room of rooms) {
    assert.equal(room.floorId, floor.id);
    assert.equal(room.source.verification, 'image-only');
    assert.equal(room.source.file, 'план факультета философии.JPG');
    assert.match(room.id, /^[a-z0-9-]+$/);
    assert.match(room.number, /^[0-9]+$/);
    assert.ok(room.geometry.length >= 3);
    assert.ok(containsPoint(room.geometry, roomCenter(room)));
    assert.equal(roomAtPoint(rooms, floor.id, roomCenter(room))?.id, room.id);
  }
  for (const point of [...rooms.flatMap((r) => [...r.geometry]), ...corridor]) {
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    assert.ok(point.x >= floor.viewBox.x && point.x <= floor.viewBox.x + floor.viewBox.width);
    assert.ok(point.y >= floor.viewBox.y && point.y <= floor.viewBox.y + floor.viewBox.height);
  }
});

test('попадание работает на наклонных стенах, границе и в невыпуклом контуре', () => {
  const polygon = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 5, y: 5 }, { x: 0, y: 10 }];
  assert.ok(containsPoint(polygon, { x: 5, y: 2 }));
  assert.ok(containsPoint(polygon, { x: 0, y: 0 }));
  assert.ok(containsPoint(polygon, { x: 7, y: 7 }));
  assert.equal(containsPoint(polygon, { x: 5, y: 8 }), false);
  assert.equal(containsPoint(polygon, { x: -1, y: 5 }), false);
  assert.equal(roomAtPoint(rooms, 'floor-1', roomCenter(rooms[0])), undefined);
  assert.equal(roomAtPoint(rooms, floor.id, { x: 600, y: 110 }), undefined);
  assert.equal(roomAtPoint(rooms, floor.id, { x: 499, y: 58 }), undefined);
});

test('внешняя и внутренняя стены ряда прямые, стыки соседей и коридора совпадают', () => {
  for (const [left, right] of [[0, 1], [3, 2]]) {
    const start = rooms[0].geometry[left];
    const end = rooms[rooms.length - 1].geometry[right];
    for (let i = 0; i < rooms.length; i++) {
      for (const point of [rooms[i].geometry[left], rooms[i].geometry[right]]) {
        const cross = (point.x - start.x) * (end.y - start.y) - (point.y - start.y) * (end.x - start.x);
        assert.ok(Math.abs(cross) < 1e-8, `Стена помещения ${rooms[i].number} имеет излом`);
      }
      if (i > 0) assert.deepEqual(rooms[i - 1].geometry[right], rooms[i].geometry[left]);
    }
  }
  assert.deepEqual(corridor.slice(0, rooms.length + 1), [rooms[0].geometry[3], ...rooms.map((room) => room.geometry[2])]);
});

test('после масштаба/переноса и в двух ориентациях каждая экранная точка выбирает ту же комнату', () => {
  for (const viewport of [{ width: 390, height: 680 }, { width: 760, height: 250 }]) {
    const image = fitImage(floor.viewBox, viewport);
    for (const transform of [{ scale: 1, x: 0, y: 0 }, { scale: 2.5, x: -110, y: 40 }, { scale: 8, x: 350, y: -120 }]) {
      for (const room of rooms) {
        const point = roomCenter(room);
        const screen = {
          x: viewport.width / 2 + transform.x + ((point.x - floor.viewBox.x) * image.width / floor.viewBox.width - image.width / 2) * transform.scale,
          y: viewport.height / 2 + transform.y + ((point.y - floor.viewBox.y) * image.height / floor.viewBox.height - image.height / 2) * transform.scale,
        };
        const recovered = viewportToMap(screen, transform, image, viewport, floor.viewBox);
        assert.ok(Math.abs(point.x - recovered.x) < 1e-8);
        assert.ok(Math.abs(point.y - recovered.y) < 1e-8);
        assert.equal(roomAtPoint(rooms, floor.id, recovered)?.id, room.id);
      }
    }
  }
});

test('контрольный SVG соответствует единственному набору геометрии и не содержит растра', () => {
  const svg = readFileSync(new URL('../../' + floor.resource, import.meta.url), 'utf8');
  assert.equal(svg.includes('<image'), false);
  for (const room of rooms) {
    assert.ok(svg.includes(`id="${room.id}"`));
    assert.ok(svg.includes(`points="${polygonPoints(room.geometry)}"`));
  }
});
