import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  advanceGesture, constrain, fitImage, INITIAL_TRANSFORM, isTap, MAX_SCALE, moveGesture, relativeTouches, startGesture,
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
  assert.deepEqual(min, { scale: 1, x: 100, y: 100 });
  const max = constrain({ scale: 100, x: 10000, y: -10000 }, image, viewport);
  assert.equal(max.scale, MAX_SCALE);
  assert.equal(max.x, (image.width * MAX_SCALE + viewport.width) / 2 - 48);
  assert.equal(max.y, -((image.height * MAX_SCALE + viewport.height) / 2 - 48));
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
  assert.deepEqual(moveGesture(start, next, image, viewport), { scale: 2, x: 50, y: 20 });

  const zoomed = { scale: 4, x: 20, y: -10 };
  const a = gesture([touch(0, 130, 200), touch(1, 230, 200)], zoomed);
  const b = gesture([touch(0, 80, 200), touch(1, 280, 200)], zoomed);
  const moved = moveGesture(a, b, image, viewport);
  assert.equal((a.center.x - viewport.width / 2 - zoomed.x) / zoomed.scale,
    (b.center.x - viewport.width / 2 - moved.x) / moved.scale);
  assert.equal((a.center.y - viewport.height / 2 - zoomed.y) / zoomed.scale,
    (b.center.y - viewport.height / 2 - moved.y) / moved.scale);
});

test('сжатие до общего вида сохраняет точку под пальцами и не уменьшает ниже 1×', () => {
  const transform = { scale: 2, x: 80, y: 0 };
  const a = gesture([touch(0, 0, 300), touch(1, 400, 300)], transform);
  const b = gesture([touch(0, 190, 300), touch(1, 210, 300)], transform);
  const result = moveGesture(a, b, image, viewport);
  assert.equal(result.scale, 1);
  assert.equal(result.x, 40);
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

test('свободное перемещение работает в обе стороны при 1× и 8×', () => {
  for (const zoom of [1, MAX_SCALE]) {
    const transform = { scale: zoom, x: 0, y: 0 };
    const start = gesture([touch(0, 200, 300)], transform);
    for (const [x, y] of [[80, -120], [-80, 120]]) {
      const next = gesture([touch(0, 200 + x, 300 + y)], transform);
      assert.deepEqual(moveGesture(start, next, image, viewport), { scale: zoom, x, y });
    }
  }
});

test('нижнюю часть можно поднять над карточкой без увеличения, сохраняя край карты видимым', () => {
  const size = fitImage({ width: 348, height: 456 }, viewport);
  const result = constrain({ scale: 1, x: 0, y: -viewport.height * 0.55 }, size, viewport);
  assert.equal(result.y, -330);
  const bottom = viewport.height / 2 + result.y + size.height / 2;
  assert.ok(bottom >= 48 && bottom < viewport.height * 0.45);
});

test('после упора в любой угол обратное диагональное движение действует сразу при 1× и 8×', () => {
  for (const zoom of [1, MAX_SCALE]) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const corner = constrain({ scale: zoom, x: sx * 10000, y: sy * 10000 }, image, viewport);
      let step = advanceGesture(null, [touch(0, 200, 300)], corner, image, viewport)!;
      step = advanceGesture(step, [touch(0, 200 + sx * 150, 300 + sy * 100)], step.transform, image, viewport)!;
      assert.deepEqual(step.transform, corner);
      // Продолжаем тянуть за границу, затем возвращаем палец на несколько dp, не отпуская.
      step = advanceGesture(step, [touch(0, 200 + sx * 180, 300 + sy * 120)], step.transform, image, viewport)!;
      step = advanceGesture(step, [touch(0, 200 + sx * 175, 300 + sy * 113)], step.transform, image, viewport)!;
      assert.deepEqual(step.transform, { scale: zoom, x: corner.x - sx * 5, y: corner.y - sy * 7 });
      step = advanceGesture(step, [touch(0, 200 + sx * 165, 300 + sy * 103)], step.transform, image, viewport)!;
      assert.deepEqual(step.transform, { scale: zoom, x: corner.x - sx * 15, y: corner.y - sy * 17 });
    }
  }
});

test('при упоре одной оси другая продолжает двигаться; неподвижный палец не вызывает возврат', () => {
  const corner = constrain({ scale: 1, x: 10000, y: 0 }, image, viewport);
  let step = advanceGesture(null, [touch(0, 200, 300)], corner, image, viewport)!;
  step = advanceGesture(step, [touch(0, 300, 250)], step.transform, image, viewport)!;
  assert.deepEqual(step.transform, { ...corner, y: -50 });
  const actual = step.transform;
  for (let i = 0; i < 10; i++) step = advanceGesture(step, [touch(0, 300, 250)], step.transform, image, viewport)!;
  assert.deepEqual(step.transform, actual);
  step = advanceGesture(step, [touch(0, 295, 255)], step.transform, image, viewport)!;
  assert.deepEqual(step.transform, { ...corner, x: corner.x - 5, y: -45 });
});

test('координаты pageX/pageY защищают движение от скачков locationX/locationY', () => {
  const origin = { x: 16, y: 140 };
  const nativeTouches = [
    { identifier: 0, pageX: 216, pageY: 440, locationX: -900, locationY: 800 },
    { identifier: 1, pageX: 316, pageY: 440, locationX: 1200, locationY: -100 },
  ];
  assert.deepEqual(relativeTouches(nativeTouches, origin), [touch(0, 200, 300), touch(1, 300, 300)]);
  const corner = constrain({ scale: 1, x: 10000, y: 10000 }, image, viewport);
  let step = advanceGesture(null, relativeTouches(nativeTouches.slice(0, 1), origin), corner, image, viewport)!;
  const changed = { ...nativeTouches[0], pageX: 211, pageY: 433, locationX: 9999 };
  step = advanceGesture(step, relativeTouches([changed], origin), step.transform, image, viewport)!;
  assert.deepEqual(step.transform, { scale: 1, x: corner.x - 5, y: corner.y - 7 });
});

test('смена одного/двух пальцев не даёт скачка, уменьшение после упора в 8× действует сразу', () => {
  const transform = { scale: 8, x: 10, y: -10 };
  let step = advanceGesture(null, [touch(0, 150, 300)], transform, image, viewport)!;
  step = advanceGesture(step, [touch(0, 150, 300), touch(1, 250, 300)], step.transform, image, viewport)!;
  assert.deepEqual(step.transform, transform);
  step = advanceGesture(step, [touch(0, 100, 300), touch(1, 300, 300)], step.transform, image, viewport)!;
  assert.equal(step.transform.scale, 8);
  step = advanceGesture(step, [touch(0, 101, 300), touch(1, 299, 300)], step.transform, image, viewport)!;
  assert.equal(step.transform.scale, 7.92);
  const before = step.transform;
  step = advanceGesture(step, [touch(1, 299, 300)], step.transform, image, viewport)!;
  assert.deepEqual(step.transform, before);
  assert.equal(advanceGesture(step, [], step.transform, image, viewport), null);
});

test('пошаговый щипок вне границ сохраняет координату карты под серединой пальцев', () => {
  let step = advanceGesture(null, [touch(0, 150, 280), touch(1, 250, 280)], { scale: 2, x: 20, y: 10 }, image, viewport)!;
  for (const touches of [
    [touch(0, 130, 270), touch(1, 250, 270)],
    [touch(0, 155, 290), touch(1, 245, 290)],
    [touch(0, 110, 300), touch(1, 290, 300)],
  ]) {
    const previous = step;
    step = advanceGesture(previous, touches, previous.transform, image, viewport)!;
    for (const axis of ['x', 'y'] as const) {
      const half = axis === 'x' ? viewport.width / 2 : viewport.height / 2;
      const before = (previous.center[axis] - half - previous.transform[axis]) / previous.transform.scale;
      const after = (step.center[axis] - half - step.transform[axis]) / step.transform.scale;
      assert.ok(Math.abs(before - after) < 1e-10);
    }
  }
});
