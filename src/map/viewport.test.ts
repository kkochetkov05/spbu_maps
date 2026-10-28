import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  constrain, fitImage, INITIAL_TRANSFORM, isTap, MAX_SCALE, moveGesture, startGesture,
  type Gesture, type Transform,
} from './viewport.ts';

const viewport = { width: 400, height: 600 };
const image = fitImage({ width: 1280, height: 910 }, viewport);
const touch = (identifier: number, locationX: number, locationY: number) => ({ identifier, locationX, locationY });
test('порог касания измеряется на экране и отличает касание от перетаскивания', () => {
  assert.equal(isTap({ x: 10, y: 10 }, { x: 10, y: 10 }), true);
  assert.equal(isTap({ x: 10, y: 10 }, { x: 18, y: 10 }), true);
  assert.equal(isTap({ x: 10, y: 10 }, { x: 19, y: 10 }), false);
  assert.equal(isTap({ x: 10, y: 10 }, { x: 16, y: 16 }), false);
});
function gesture(touches: ReturnType<typeof touch>[], transform: Transform = INITIAL_TRANSFORM): Gesture {
  const result = startGesture(touches, transform);
  assert.ok(result);
  return result;
}

test('весь исходный лист помещается без искажения в портретный и альбомный экран', () => {
  assert.equal(image.width, 400);
  assert.equal(image.height, 284.375);
  const landscape = fitImage({ width: 1280, height: 910 }, { width: 800, height: 300 });
  assert.equal(landscape.height, 300);
  assert.ok(Math.abs(landscape.width / landscape.height - 1280 / 910) < 1e-10);
});

test('масштаб ограничен; изображение нельзя потерять за границей экрана', () => {
  const min = constrain({ scale: 0.1, x: 100, y: 100 }, image, viewport);
  assert.deepEqual(min, INITIAL_TRANSFORM);
  const max = constrain({ scale: 100, x: 10000, y: -10000 }, image, viewport);
  assert.equal(max.scale, MAX_SCALE);
  assert.equal(max.x, (image.width * MAX_SCALE - viewport.width) / 2);
  assert.equal(max.y, -(image.height * MAX_SCALE - viewport.height) / 2);
});

test('перемещение одним пальцем сохраняет масштаб и следует за пальцем', () => {
  const transform = { scale: 4, x: 0, y: 0 };
  const start = gesture([touch(0, 200, 300)], transform);
  const next = gesture([touch(0, 240, 270)], transform);
  assert.deepEqual(moveGesture(start, next, image, viewport), { scale: 4, x: 40, y: -30 });
});

test('увеличение удерживает точку под пальцами, в том числе вне центра', () => {
  const start = gesture([touch(0, 150, 280), touch(1, 250, 280)]);
  const next = gesture([touch(0, 150, 280), touch(1, 350, 280)]);
  assert.deepEqual(moveGesture(start, next, image, viewport), { scale: 2, x: 50, y: 0 });

  const zoomed = { scale: 4, x: 20, y: -10 };
  const a = gesture([touch(0, 130, 200), touch(1, 230, 200)], zoomed);
  const b = gesture([touch(0, 80, 200), touch(1, 280, 200)], zoomed);
  const moved = moveGesture(a, b, image, viewport);
  assert.equal((a.center.x - viewport.width / 2 - zoomed.x) / zoomed.scale,
    (b.center.x - viewport.width / 2 - moved.x) / moved.scale);
  assert.equal((a.center.y - viewport.height / 2 - zoomed.y) / zoomed.scale,
    (b.center.y - viewport.height / 2 - moved.y) / moved.scale);
});

test('сжатие до общего вида центрирует лист и не дает уменьшить его дальше', () => {
  const transform = { scale: 2, x: 80, y: 0 };
  const a = gesture([touch(0, 0, 300), touch(1, 400, 300)], transform);
  const b = gesture([touch(0, 190, 300), touch(1, 210, 300)], transform);
  const result = moveGesture(a, b, image, viewport);
  assert.equal(result.scale, 1);
  assert.equal(Math.abs(result.x), 0);
  assert.equal(Math.abs(result.y), 0);
});

test('порядок пальцев не влияет на жест; смена пальца видна по ID; пустой жест допустим', () => {
  const touches = [touch(5, 100, 100), touch(2, 200, 200)];
  assert.deepEqual(startGesture(touches, INITIAL_TRANSFORM), startGesture([...touches].reverse(), INITIAL_TRANSFORM));
  assert.notEqual(gesture(touches).ids, gesture([touch(2, 200, 200)]).ids);
  assert.equal(startGesture([], INITIAL_TRANSFORM), null);
  const coincident = gesture([touch(0, 100, 100), touch(1, 100, 100)]);
  const result = moveGesture(coincident, coincident, image, viewport);
  assert.ok(Number.isFinite(result.scale));
});
