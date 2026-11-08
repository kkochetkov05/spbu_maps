import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  advanceGesture, constrain, fitImage, fitMapPoints, INITIAL_TRANSFORM, isTap, MAX_DETAIL_SCALE, MAX_SCALE, moveGesture, prerenderScale, relativeTouches, startGesture, viewportToMap,
  type Gesture, type Transform,
} from './viewport.ts';
import { floorMaps } from '../data/floor-maps.ts';
import { buildingStairLinks } from '../data/philosophy-stairs.ts';
import { findBuildingRoute } from '../domain/building-routing.ts';
import { exactRoomNumber } from '../domain/search.ts';
import type { Point, ViewBox } from '../domain/map.ts';
import { roomAtPoint, roomCenter } from '../domain/map.ts';

function assertFramed(points: readonly Point[], box: ViewBox, viewport: { width: number; height: number }, maxScale = MAX_SCALE) {
  const image = fitImage(box, { width: viewport.width - 48, height: viewport.height - 48 });
  const transform = fitMapPoints(points, box, image, viewport, 24, maxScale);
  assert.ok(transform);
  assert.ok(transform.scale >= 1 && transform.scale <= maxScale);
  const topLeft = viewportToMap({ x: 24, y: 24 }, transform, image, viewport, box);
  const bottomRight = viewportToMap({ x: viewport.width - 24, y: viewport.height - 24 }, transform, image, viewport, box);
  for (const point of points) {
    assert.ok(point.x >= topLeft.x - 1e-8 && point.x <= bottomRight.x + 1e-8, `x=${point.x}`);
    assert.ok(point.y >= topLeft.y - 1e-8 && point.y <= bottomRight.y + 1e-8, `y=${point.y}`);
  }
  return transform;
}

test('приближение до 16× не требует увеличения бюджета подготовленного слоя', () => {
  const viewport={width:400,height:600},box={x:35,y:105,width:772,height:385};
  const image=fitImage(box,viewport),next={x:-200,y:90,scale:MAX_DETAIL_SCALE};
  assert.ok(MAX_DETAIL_SCALE>prerenderScale(image,3));
  assert.equal(constrain(next,image,viewport,MAX_DETAIL_SCALE).scale,MAX_DETAIL_SCALE);
});

test('запас разрешения учитывает плотность экрана и ограничивает один слой 4096 px / 24 МиБ', () => {
  for (const image of [{ width: 100, height: 60 }, { width: 400, height: 600 },
    { width: 800, height: 240 }, { width: 2400, height: 1800 }]) {
    for (const density of [1, 2, 2.625, 3, 4]) {
      const scale = prerenderScale(image, density);
      assert.ok(scale > 0 && scale <= MAX_SCALE);
      const width = Math.ceil(image.width * density * scale - 1e-8);
      const height = Math.ceil(image.height * density * scale - 1e-8);
      assert.ok(width <= 4096 && height <= 4096);
      assert.ok(width * height * 4 <= 24 * 1024 * 1024);
    }
  }
  assert.equal(prerenderScale({ width: 100, height: 60 }, 1), MAX_SCALE);
  assert.ok(prerenderScale({ width: 400, height: 600 }, 3) < prerenderScale({ width: 400, height: 600 }, 1));
});

test('до измерения карты и при некорректной плотности запас разрешения конечен', () => {
  assert.equal(prerenderScale({ width: 0, height: 0 }, 3), 1);
  assert.equal(prerenderScale({ width: 400, height: 600 }, NaN), 1);
});

test('повышенное разрешение не сдвигает попадания во все кабинеты и входы', () => {
  const viewport = { width: 400, height: 600 };
  for (const map of floorMaps) {
    const image = fitImage(map.floor.viewBox, viewport);
    const renderScale = prerenderScale(image, 3);
    const destinations = [...map.rooms, ...map.places];
    for (const scale of [1, Math.max(1, renderScale)]) {
      const transform = { scale, x: 50, y: -60 };
      for (const destination of destinations) {
        const point = roomCenter(destination);
        const screen = {
          x: viewport.width / 2 + transform.x
            + ((point.x - map.floor.viewBox.x) * image.width * renderScale / map.floor.viewBox.width - image.width * renderScale / 2) * scale / renderScale,
          y: viewport.height / 2 + transform.y
            + ((point.y - map.floor.viewBox.y) * image.height * renderScale / map.floor.viewBox.height - image.height * renderScale / 2) * scale / renderScale,
        };
        const recovered = viewportToMap(screen, transform, image, viewport, map.floor.viewBox);
        assert.equal(roomAtPoint(destinations, map.floor.id, recovered)?.id, destination.id);
      }
    }
  }
});

test('предел подготовленного слоя соблюдается жестами, ограничителем и автоподбором', () => {
  const viewport = { width: 400, height: 600 };
  const box = { x: 100, y: 200, width: 500, height: 300 };
  const image = fitImage(box, { width: viewport.width - 48, height: viewport.height - 48 });
  const cap = Math.max(1, prerenderScale(image, 3));
  assert.ok(cap < MAX_SCALE);
  assert.equal(constrain({ x: 0, y: 0, scale: 100 }, image, viewport, cap).scale, cap);
  let step = advanceGesture(null, [touch(0, 150, 300), touch(1, 250, 300)], INITIAL_TRANSFORM, image, viewport, cap)!;
  step = advanceGesture(step, [touch(0, -500, 300), touch(1, 900, 300)], step.transform, image, viewport, cap)!;
  assert.equal(step.transform.scale, cap);
  step = advanceGesture(step, [touch(0, -490, 300), touch(1, 890, 300)], step.transform, image, viewport, cap)!;
  assert.ok(step.transform.scale < cap);
  assert.equal(assertFramed([{ x: 500, y: 400 }], box, viewport, cap).scale, cap);
});

test('автомасштаб вмещает горизонтальный, вертикальный и точечный путь с отступами', () => {
  const box = { x: 100, y: 200, width: 500, height: 300 };
  for (const points of [
    [{ x: 100, y: 500 }, { x: 600, y: 500 }],
    [{ x: 590, y: 200 }, { x: 590, y: 500 }],
    [{ x: 599, y: 499 }],
    [{ x: 100, y: 200 }, { x: 600, y: 500 }],
  ]) {
    for (const viewport of [{ width: 320, height: 480 }, { width: 800, height: 240 }]) assertFramed(points, box, viewport);
  }
  const transform = assertFramed([{ x: 599, y: 499 }], box, { width: 320, height: 480 });
  assert.equal(transform.scale, MAX_SCALE);
});

test('после автоподбора можно двигать карту и менять масштаб жестами', () => {
  const box = { x: 0, y: 0, width: 500, height: 500 };
  const image = fitImage(box, { width: viewport.width - 48, height: viewport.height - 48 });
  const transform = assertFramed([{ x: 300, y: 300 }, { x: 340, y: 320 }],
    box, viewport);
  const start = gesture([touch(0, 200, 300)], transform);
  const next = gesture([touch(0, 220, 320)], transform);
  const moved = moveGesture(start, next, image, viewport);
  assert.equal(moved.scale, transform.scale);
  assert.equal(moved.x, transform.x + 20);
  assert.equal(moved.y, transform.y + 20);
  const pinchStart = gesture([touch(0, 150, 280), touch(1, 250, 280)], moved);
  const pinchEnd = gesture([touch(0, 175, 280), touch(1, 225, 280)], moved);
  assert.equal(moveGesture(pinchStart, pinchEnd, image, viewport).scale, Math.max(1, moved.scale / 2));
});

test('автомасштаб не вычисляется для пустого пути и ещё не измеренного экрана', () => {
  const box = { x: 0, y: 0, width: 100, height: 100 };
  assert.equal(fitMapPoints([], box, image, viewport), null);
  assert.equal(fitMapPoints([{ x: NaN, y: 1 }], box, image, viewport), null);
  assert.equal(fitMapPoints([{ x: 1, y: 1 }], box, image, { width: 0, height: 0 }), null);
});

test('все части реальных маршрутов этажа, рамки концов и лестницы помещаются над кнопкой', () => {
  const destinations = floorMaps.flatMap((map) => [...map.rooms, ...map.places]);
  const entrance = exactRoomNumber(destinations, 'Вход')!;
  const library = floorMaps[0].places.find((place) => place.name.includes('Библиотека'))!;
  assert.ok(library);
  for (const end of [exactRoomNumber(destinations, '7')!, exactRoomNumber(destinations, '80')!,
    exactRoomNumber(destinations, '125')!, library]) {
    assert.ok(end);
    const route = findBuildingRoute(floorMaps.map((map) => map.graph), buildingStairLinks, entrance.id, end.id);
    assert.equal(route.status, 'found');
    if (route.status !== 'found') continue;
    for (const map of floorMaps) {
      const legs = route.legs.filter((leg) => leg.floorId === map.floor.id);
      if (!legs.length) continue;
      const points = [
        ...legs.flatMap((leg) => leg.points),
        ...[entrance, end].filter((place) => place.floorId === map.floor.id).flatMap((place) => place.geometry),
        ...map.areas.filter((area) => route.stairs.some((step) => step.from.stairId === area.id || step.to.stairId === area.id))
          .flatMap((area) => area.geometry),
      ];
      for (const viewport of [{ width: 320, height: 460 }, { width: 800, height: 180 }]) {
        assertFramed(points, map.floor.viewBox, viewport);
        const image = fitImage(map.floor.viewBox, { width: viewport.width - 48, height: viewport.height - 48 });
        assertFramed(points, map.floor.viewBox, viewport, Math.max(1, prerenderScale(image, 3)));
      }
    }
  }
});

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
