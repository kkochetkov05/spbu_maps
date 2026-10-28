import assert from 'node:assert/strict';
import { test } from 'node:test';
import { betweenWalls, intersection, wall } from '../data/map-geometry.ts';
import { floorMaps } from '../data/floor-maps.ts';
import { findNarrowGaps } from './map-seams.ts';
import type { Point } from './map.ts';

const rect = (x1: number, y1: number, x2: number, y2: number): readonly Point[] =>
  [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }];

test('углы между наклонными общими стенами вычисляются совместно и следуют изменению стены', () => {
  for (const top of [wall(0, 0, 20, 4), wall(0, 1, 20, 7)]) {
    const left = wall(0, 0, 2, 20), middle = wall(10, 0, 10, 20), right = wall(20, 0, 18, 20);
    const bottom = wall(0, 20, 20, 18);
    const a = betweenWalls(left, middle, top, bottom), b = betweenWalls(middle, right, top, bottom);
    assert.deepEqual(a[1], b[0]);
    assert.deepEqual(a[2], b[3]);
    for (const p of [a[0], a[1], b[1]]) {
      assert.ok(Math.abs((p.x - top.start.x) * (top.end.y - top.start.y)
        - (p.y - top.start.y) * (top.end.x - top.start.x)) < 1e-8);
    }
  }
  assert.deepEqual(intersection(wall(0, 0, 10, 10), wall(0, 10, 10, 0)), { x: 5, y: 5 });
});

test('параллельные/нулевые/неконечные стены не дают скрытых NaN вместо угла', () => {
  for (const bad of [wall(0, 1, 10, 1), wall(0, 0, 10, 0), wall(1, 1, 1, 1), wall(NaN, 0, 1, 1)]) {
    assert.throws(() => intersection(wall(0, 0, 10, 0), bad));
  }
});

test('диагностика находит параллельную и треугольную щель, но не изменяет даже настоящий узкий проход', () => {
  const outline = rect(0, 0, 21, 20);
  const shapes = [{ id: 'a', geometry: rect(0, 0, 10, 20) }, { id: 'b', geometry: rect(11, 0, 21, 20) }];
  const before = structuredClone(shapes);
  assert.ok(findNarrowGaps([outline], [], shapes).some((g) => g.a === 'a' && g.b === 'b' && Math.abs(g.width - 1) < 1e-8));
  assert.deepEqual(shapes, before);
  const wedge = [{ id: 'a', geometry: [{ x: 0, y: 0 }, { x: 21, y: 0 }, { x: 21, y: 19 }, { x: 0, y: 20 }] }];
  assert.ok(findNarrowGaps([outline], [], wedge).some((g) => g.a === 'outline:0' && g.b === 'a'));
});

test('точный стык, заполненная полоска, широкий коридор и разрыв вне здания не считаются щелью', () => {
  const outline = rect(0, 0, 21, 20);
  const touching = [{ id: 'a', geometry: rect(0, 0, 10, 20) }, { id: 'b', geometry: rect(10, 0, 21, 20) }];
  assert.deepEqual(findNarrowGaps([outline], [], touching), []);
  const strip = [{ id: 'a', geometry: rect(0, 0, 10, 20) }, { id: 'b', geometry: rect(11, 0, 21, 20) },
    { id: 'filled', geometry: rect(10, 0, 11, 20) }];
  assert.deepEqual(findNarrowGaps([outline], [], strip), []);
  assert.deepEqual(findNarrowGaps([outline], [], [{ id: 'a', geometry: rect(0, 0, 8, 20) }, { id: 'b', geometry: rect(12, 0, 21, 20) }]), []);
  const separate = [rect(0, 0, 10, 20), rect(11, 0, 21, 20)];
  assert.deepEqual(findNarrowGaps(separate, [], separate.map((geometry, i) => ({ id: String(i), geometry }))), []);
});

test('в трёх текущих этажах нет узких свободных полос между почти совпадающими границами', () => {
  for (const map of floorMaps) {
    const shapes = [...map.rooms, ...map.areas, ...map.places.filter((p) => p.kind !== 'entrance')];
    assert.deepEqual(findNarrowGaps(map.outlines, map.courtyard, shapes), [], map.floor.label);
  }
});

test('возврат прежнего дефекта каждого этажа обнаруживается, не меняя исходные данные', () => {
  const cases = [
    { index: 0, id: 'phil-f1-unknown-nw', vertex: 3, point: { x: 174, y: 155 } },
    { index: 1, id: 'phil-f2-r051', vertex: 3, point: { x: 765, y: 439 } },
    { index: 2, id: 'phil-f3-r173', vertex: 1, point: { x: 1149, y: 455 } },
  ];
  for (const c of cases) {
    const map = floorMaps[c.index];
    const shapes = structuredClone([...map.rooms, ...map.areas, ...map.places.filter((p) => p.kind !== 'entrance')]);
    const shape = shapes.find((s) => s.id === c.id)!;
    shape.geometry = shape.geometry.map((p, i) => i === c.vertex ? c.point : p);
    assert.ok(findNarrowGaps(map.outlines, map.courtyard, shapes).some((gap) => gap.a === c.id || gap.b === c.id), c.id);
  }
});
