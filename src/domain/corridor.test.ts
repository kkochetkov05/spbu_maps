import assert from 'node:assert/strict';
import { test } from 'node:test';
import { corridorSegment, projectOnSegment } from './corridor.ts';
const outline = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];

test('проверка всего отрезка ловит даже тонкое препятствие между доступными концами', () => {
  const obstacle = [{ x: 49.99, y: 10 }, { x: 50.01, y: 10 }, { x: 50.01, y: 90 }, { x: 49.99, y: 90 }];
  assert.equal(corridorSegment({ x: 20, y: 50 }, { x: 80, y: 50 }, outline, [obstacle], 1), false);
  assert.equal(corridorSegment({ x: 20, y: 5 }, { x: 80, y: 5 }, outline, [obstacle], 1), true);
});

test('сохраняется отступ от фасада, стен и углов; точка внутри комнаты не разрешается', () => {
  const room = [{ x: 40, y: 40 }, { x: 60, y: 40 }, { x: 60, y: 60 }, { x: 40, y: 60 }];
  assert.equal(corridorSegment({ x: 10, y: 39 }, { x: 90, y: 39 }, outline, [room], 1.5), false);
  assert.equal(corridorSegment({ x: 10, y: 38 }, { x: 90, y: 38 }, outline, [room], 1.5), true);
  assert.equal(corridorSegment({ x: 50, y: 50 }, { x: 50, y: 50 }, outline, [room], 1), false);
  assert.equal(corridorSegment({ x: -1, y: 10 }, { x: 20, y: 20 }, outline, [], 1), false);
  assert.equal(corridorSegment({ x: 0.5, y: 10 }, { x: 0.5, y: 90 }, outline, [], 1), false);
});

test('проекция на ось коридора ограничивается концами отрезка, нулевой отрезок допустим', () => {
  assert.deepEqual(projectOnSegment({ x: 5, y: 10 }, { x: 0, y: 0 }, { x: 10, y: 0 }), { x: 5, y: 0 });
  assert.deepEqual(projectOnSegment({ x: 15, y: 10 }, { x: 0, y: 0 }, { x: 10, y: 0 }), { x: 10, y: 0 });
  assert.deepEqual(projectOnSegment({ x: 5, y: 10 }, { x: 2, y: 3 }, { x: 2, y: 3 }), { x: 2, y: 3 });
});
