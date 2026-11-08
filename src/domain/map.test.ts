import { galernayaDraftMaps } from '../data/galernaya-unconfirmed.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { areas, building, courtyard, department, floor, floorPath, outline, rooms } from '../data/philosophy.ts';
import { containsPoint, polygonPoints, roomAtPoint, roomCenter, roomNumberSize, selectionAfterTap } from './map.ts';
import type { Point } from './map.ts';
import { floorMaps } from '../data/floor-maps.ts';
import { buildings } from '../data/buildings.ts';
import { unlocatedMaps } from '../data/oriental-unlocated.ts';
const registeredMaps = [...buildings.flatMap(b => b.maps),...unlocatedMaps,...galernayaDraftMaps];
import { fitImage, viewportToMap } from '../map/viewport.ts';

test('66 помещений второго этажа имеют уникальные ID, этаж и происхождение; координаты внутри viewBox', () => {
  assert.equal(floor.buildingId, building.id);
  assert.ok(building.departmentIds.includes(department.id));
  assert.notEqual(building.id, department.id);
  assert.equal(new Set(rooms.map((r) => r.id)).size, rooms.length);
  assert.equal(rooms.length, 66);
  assert.deepEqual(rooms.slice(0, 8).map((r) => [r.id, r.number]),
    ['68', '66', '64', '62', '60', '58', '56', '54'].map((n, i) => [`phil-f2-r00${i + 1}`, n]));
  assert.equal(new Set(rooms.map((r) => r.number)).size, rooms.length);
  for (const number of ['54а', '45а', '73а', '30а', '28а', '81', '45', '24', '25', '23']) {
    assert.ok(rooms.some((r) => r.number === number), number);
  }
  for (const room of rooms) {
    assert.equal(room.floorId, floor.id);
    assert.equal(room.source.verification, 'image-only');
    assert.equal(room.source.file, 'план факультета философии.JPG');
    assert.match(room.id, /^[a-z0-9-]+$/);
    assert.match(room.number, /^[0-9]+[а-я]?$/);
    assert.ok(room.geometry.length >= 3);
    assert.ok(containsPoint(room.geometry, roomCenter(room)));
    assert.equal(roomAtPoint(rooms, floor.id, roomCenter(room))?.id, room.id);
  }
  for (const point of [...rooms.flatMap((r) => [...r.geometry]), ...areas.flatMap((a) => [...a.geometry]), ...outline, ...courtyard]) {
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

test('стены верхнего ряда прямые, стыки совпадают; принятые восемь контуров сохранены', () => {
  const row = rooms.slice(0, 10);
  for (const [left, right] of [[0, 1], [3, 2]]) {
    const start = rooms[0].geometry[left];
    const end = row[row.length - 1].geometry[right];
    for (let i = 0; i < row.length; i++) {
      for (const point of [rooms[i].geometry[left], rooms[i].geometry[right]]) {
        const cross = (point.x - start.x) * (end.y - start.y) - (point.y - start.y) * (end.x - start.x);
        assert.ok(Math.abs(cross) < 1e-8, `Стена помещения ${rooms[i].number} имеет излом`);
      }
      if (i > 0) assert.deepEqual(rooms[i - 1].geometry[right], rooms[i].geometry[left]);
    }
  }
  const cuts = [507, 531, 565, 598, 639, 654, 674, 703, 720];
  const outer = (x: number) => ({ x, y: 66 + (x - 507) * 5.5 / 213 });
  const inner = (x: number) => ({ x, y: 99 + (x - 507) * 5 / 213 });
  for (let i = 0; i < 8; i++) {
    assert.deepEqual(rooms[i].geometry, [outer(cuts[i]), outer(cuts[i + 1]), inner(cuts[i + 1]), inner(cuts[i])]);
  }
});

test('после масштаба/переноса и в двух ориентациях каждая экранная точка выбирает ту же комнату', () => {
  for (const { floor, rooms } of registeredMaps) for (const viewport of [{ width: 390, height: 680 }, { width: 760, height: 250 }]) {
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

test('повторное касание комнаты снимает выбор, другая комната переключает его, коридор сохраняет', () => {
  const first = rooms[0].id;
  const second = rooms[1].id;
  assert.equal(selectionAfterTap(null, first), first);
  assert.equal(selectionAfterTap(first, first), null);
  assert.equal(selectionAfterTap(first, second), second);
  const corridorHit = roomAtPoint(rooms, floor.id, { x: 600, y: 110 })?.id;
  assert.equal(selectionAfterTap(first, corridorHit), first);
  assert.equal(selectionAfterTap(null, corridorHit), null);
});

test('контрольный SVG соответствует единственному набору геометрии и не содержит растра', () => {
  for (const { floor, rooms, areas, places, floorPath } of registeredMaps) {
  const svg = readFileSync(new URL('../../' + floor.resource, import.meta.url), 'utf8');
  assert.equal(svg.includes('<image'), false);
  assert.ok(svg.includes('fill-rule="evenodd"'));
  assert.ok(svg.includes(`d="${floorPath}"`));
  assert.equal((svg.match(/<g id=/g) ?? []).length, rooms.length + areas.length + places.length);
  for (const room of [...rooms, ...areas]) {
    assert.ok(svg.includes(`id="${room.id}"`));
    if (!('walkable' in room && room.walkable)) assert.ok(svg.includes(`points="${polygonPoints(room.geometry)}"`));
  }
  }
});

function cross(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function strictlyInside(polygon: readonly Point[], p: Point): boolean {
  return containsPoint(polygon, p) && !polygon.some((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    return Math.abs(cross(a, b, p)) < 1e-7 && p.x >= Math.min(a.x, b.x) - 1e-7
      && p.x <= Math.max(a.x, b.x) + 1e-7 && p.y >= Math.min(a.y, b.y) - 1e-7 && p.y <= Math.max(a.y, b.y) + 1e-7;
  });
}
function crossing(a: Point, b: Point, c: Point, d: Point): boolean {
  const opposite = (x: number, y: number) => (x > 1e-7 && y < -1e-7) || (x < -1e-7 && y > 1e-7);
  return opposite(cross(a, b, c), cross(a, b, d)) && opposite(cross(c, d, a), cross(c, d, b));
}
function overlap(a: readonly Point[], b: readonly Point[]): boolean {
  const probeInsideBoth = (polygon: readonly Point[], other: readonly Point[]) => polygon.some((p, i) => {
    const q = polygon[(i + 1) % polygon.length], length = Math.hypot(q.x - p.x, q.y - p.y);
    if (!length) return false;
    return [-1e-4, 1e-4].some((offset) => {
      const probe = { x: (p.x + q.x) / 2 - (q.y - p.y) / length * offset,
        y: (p.y + q.y) / 2 + (q.x - p.x) / length * offset };
      return strictlyInside(polygon, probe) && strictlyInside(other, probe);
    });
  });
  return a.some((p) => strictlyInside(b, p)) || b.some((p) => strictlyInside(a, p))
    || probeInsideBoth(a, b) || probeInsideBoth(b, a)
    || a.some((p, i) => b.some((q, j) => crossing(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length])));
}

test('проверка наложений учитывает невыпуклые фигуры, включая полностью совпадающие контуры', () => {
  const a = [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 8 }, { x: 0, y: 8 }];
  const b = [{ x: 2, y: 2 }, { x: 8, y: 2 }, { x: 8, y: 8 }, { x: 2, y: 8 }];
  assert.equal(overlap(a, b), false);
  assert.equal(overlap(a, a), true);
  assert.equal(overlap(a, [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 3 }, { x: 1, y: 3 }]), true);
});

test('помещения и служебные фигуры не пересекаются, не заходят во двор и не выходят за фасад', () => {
  for (const { rooms, areas, places, outlines, courtyard } of registeredMaps) {
  const shapes = [...rooms, ...areas, ...places.filter((p) => p.kind !== 'entrance')];
  assert.equal(new Set(shapes.map((s) => s.id)).size, shapes.length);
  for (let i = 0; i < shapes.length; i++) {
    const shape = shapes[i];
    if ('number' in shape || 'name' in shape) assert.ok(containsPoint(shape.geometry, roomCenter(shape)), `Центр вне ${shape.id}`);
    assert.ok(outlines.some((outline) => shape.geometry.every((p) => containsPoint(outline, p))), `За фасадом: ${shape.id}`);
    assert.equal(overlap(shape.geometry, courtyard), false, `Во дворе: ${shape.id}`);
    for (let j = i + 1; j < shapes.length; j++) {
      assert.equal(overlap(shape.geometry, shapes[j].geometry), false, `${shape.id} пересекает ${shapes[j].id}`);
    }
    for (let a = 0; a < shape.geometry.length; a++) {
      for (let b = a + 2; b < shape.geometry.length; b++) {
        if (a === 0 && b === shape.geometry.length - 1) continue;
        assert.equal(crossing(shape.geometry[a], shape.geometry[(a + 1) % shape.geometry.length],
          shape.geometry[b], shape.geometry[(b + 1) % shape.geometry.length]), false, `Самопересечение ${shape.id}`);
      }
    }
  }
  }
});

test('ненумерованные площадки отделены от каталога и номера не выдуманы', () => {
  assert.equal(areas.filter((a) => a.kind === 'stairs').length, 4);
  assert.equal(areas.filter((a) => a.kind === 'toilet-male' || a.kind === 'toilet-female').length, 2);
  assert.equal(areas.filter((a) => a.kind === 'unknown').length, 2);
  assert.equal(areas.filter((a) => a.kind === 'hall').length, 1);
  for (const area of areas) assert.equal(roomAtPoint(rooms, floor.id, roomCenter(area)), undefined);
  assert.equal(roomAtPoint(rooms, floor.id, roomCenter({ geometry: courtyard })), undefined);
});


test('третий этаж размечен отдельно: уникальные номера/ID, выбор, подписи и границы viewBox', () => {
  const { floor, rooms, areas, outlines, courtyard } = floorMaps.find((map) => map.floor.id === 'floor-3')!;
  assert.equal(floor.id, 'floor-3');
  assert.equal(rooms.length, 79);
  assert.equal(rooms.length, new Set(rooms.map((r) => r.number)).size);
  assert.equal(areas.filter((a) => a.kind === 'stairs').length, 4);
  assert.equal(areas.filter((a) => a.kind.startsWith('toilet-')).length, 2);
  assert.equal(areas.filter((a) => a.kind === 'unknown').length, 6);
  for (const number of ['87', '89', '92а', '104а', '104б', '122а', '125', '137а', '137б', '139а', '139б', '143а', '145', '147', '148', '173']) {
    assert.ok(rooms.some((r) => r.number === number), number);
  }
  const allIds = floorMaps.flatMap((m) => [...m.rooms, ...m.areas].map((s) => s.id));
  assert.equal(allIds.length, new Set(allIds).size);
  for (const room of rooms) {
    assert.equal(room.floorId, floor.id);
    assert.equal(room.source.verification, 'image-only');
    assert.match(room.id, /^[a-z0-9-]+$/);
    assert.ok(containsPoint(room.geometry, roomCenter(room)), room.number);
    assert.equal(roomAtPoint(rooms, floor.id, roomCenter(room))?.id, room.id);
    assert.ok(containsPoint(room.geometry, roomCenter(room)));
  }
  for (const point of [...rooms.flatMap((r) => [...r.geometry]), ...areas.flatMap((a) => [...a.geometry]), ...outlines.flat(), ...courtyard]) {
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    assert.ok(point.x >= floor.viewBox.x && point.x <= floor.viewBox.x + floor.viewBox.width);
    assert.ok(point.y >= floor.viewBox.y && point.y <= floor.viewBox.y + floor.viewBox.height);
  }
});


test('подписи комнат обоих этажей вписаны внутрь, включая Г-образные комнаты и узкий 148', () => {
  for (const { rooms } of floorMaps) for (const room of rooms) {
    const center = roomCenter(room), size = roomNumberSize(room);
    assert.ok(size > 0, room.number);
    const halfWidth = size * room.number.length * 0.65 / 2, halfHeight = size / 2;
    for (const dx of [-halfWidth, halfWidth]) for (const dy of [-halfHeight, halfHeight]) {
      const point = room.labelRotation ? { x: center.x + dy, y: center.y - dx } : { x: center.x + dx, y: center.y + dy };
      assert.ok(containsPoint(room.geometry, point), room.id);
    }
  }
});
