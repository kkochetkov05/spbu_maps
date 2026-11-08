import type { Point, ViewBox } from '../domain/map.ts';
export type { Point } from '../domain/map.ts';

export type Size = { width: number; height: number };
export type Transform = Point & { scale: number };
export type Touch = { identifier: number; locationX: number; locationY: number };
export type Gesture = {
  ids: string;
  center: Point;
  distance: number;
  transform: Transform;
};

export const MIN_SCALE = 1;
export const MAX_SCALE = 8;
export const MAX_DETAIL_SCALE = 16;
export const INITIAL_TRANSFORM: Transform = { x: 0, y: 0, scale: 1 };

export function isTap(start: Point, end: Point): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) <= 8;
}

export function mapPointOffset(point: Point, image: Size, viewBox: ViewBox): Point {
  return {
    x: (point.x - viewBox.x) * image.width / viewBox.width - image.width / 2,
    y: (point.y - viewBox.y) * image.height / viewBox.height - image.height / 2,
  };
}

export function viewportToMap(point: Point, transform: Transform, image: Size, viewport: Size, viewBox: ViewBox): Point {
  return {
    x: viewBox.x + ((point.x - viewport.width / 2 - transform.x) / transform.scale + image.width / 2) * viewBox.width / image.width,
    y: viewBox.y + ((point.y - viewport.height / 2 - transform.y) / transform.scale + image.height / 2) * viewBox.height / image.height,
  };
}

export function fitImage(image: Size, viewport: Size): Size {
  const ratio = Math.min(viewport.width / image.width, viewport.height / image.height);
  return { width: image.width * ratio, height: image.height * ratio };
}

// shortcut: бюджет одного RGBA-слоя, не всей памяти приложения; уточнить по профилю телефонов.
export function prerenderScale(image: Size, pixelRatio: number): number {
  if (![image.width, image.height, pixelRatio].every((value) => Number.isFinite(value) && value > 0)) return 1;
  const width = image.width * pixelRatio, height = image.height * pixelRatio;
  const scale = Math.min(MAX_SCALE, 4096 / width, 4096 / height, Math.sqrt(24 * 1024 * 1024 / (4 * width * height)));
  return Math.min(scale, Math.max(1, Math.floor(width * scale)) / width, Math.max(1, Math.floor(height * scale)) / height);
}

export function fitMapPoints(points: readonly Point[], viewBox: ViewBox, image: Size, viewport: Size, padding = 24, maxScale = MAX_SCALE): Transform | null {
  if (!points.length || ![viewBox.width, viewBox.height, image.width, image.height,
    viewport.width - padding * 2, viewport.height - padding * 2].every((size) => Number.isFinite(size) && size > 0)
    || points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) return null;
  const xs = points.map((point) => (point.x - viewBox.x) * image.width / viewBox.width - image.width / 2);
  const ys = points.map((point) => (point.y - viewBox.y) * image.height / viewBox.height - image.height / 2);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const scale = Math.max(MIN_SCALE, Math.min(maxScale,
    (viewport.width - padding * 2) / (right - left), (viewport.height - padding * 2) / (bottom - top)));
  return constrain({ scale, x: -(left + right) / 2 * scale, y: -(top + bottom) / 2 * scale }, image, viewport, maxScale);
}

export function constrain(transform: Transform, image: Size, viewport: Size, maxScale = MAX_SCALE): Transform {
  const scale = Math.max(MIN_SCALE, Math.min(maxScale, transform.scale));
  // Оставляем край карты видимым, но разрешаем сдвигать её из-под плавающей карточки даже при 1×.
  const maxX = Math.max(0, (image.width * scale + viewport.width) / 2 - Math.min(48, image.width * scale, viewport.width));
  const maxY = Math.max(0, (image.height * scale + viewport.height) / 2 - Math.min(48, image.height * scale, viewport.height));
  return {
    scale,
    x: Math.max(-maxX, Math.min(maxX, transform.x)),
    y: Math.max(-maxY, Math.min(maxY, transform.y)),
  };
}

export function startGesture(touches: readonly Touch[], transform: Transform): Gesture | null {
  const fingers = touches.slice(0, 2);
  const first = fingers[0];
  if (!first) return null;
  const second = fingers[1] ?? first;
  return {
    ids: fingers.map((touch) => touch.identifier).sort().join(','),
    center: {
      x: (first.locationX + second.locationX) / 2,
      y: (first.locationY + second.locationY) / 2,
    },
    distance: Math.hypot(first.locationX - second.locationX, first.locationY - second.locationY),
    transform,
  };
}

export function relativeTouches(touches: readonly { identifier: number; pageX: number; pageY: number }[], origin: Point): Touch[] {
  return touches.map((touch) => ({
    identifier: touch.identifier, locationX: touch.pageX - origin.x, locationY: touch.pageY - origin.y,
  }));
}

export function advanceGesture(previous: Gesture | null, touches: readonly Touch[], transform: Transform, image: Size, viewport: Size, maxScale = MAX_SCALE): Gesture | null {
  const next = startGesture(touches, transform);
  if (!next) return null;
  const moved = previous?.ids === next.ids ? moveGesture(previous, next, image, viewport, maxScale) : transform;
  // Новый отсчёт после каждого шага не накапливает движение за пределами карты/масштаба.
  return { ...next, transform: moved };
}

export function moveGesture(start: Gesture, current: Gesture, image: Size, viewport: Size, maxScale = MAX_SCALE): Transform {
  const scale = Math.max(MIN_SCALE, Math.min(maxScale,
    start.distance > 0 ? start.transform.scale * current.distance / start.distance : start.transform.scale,
  ));
  const ratio = scale / start.transform.scale;
  // Координата карты под серединой пальцев остается под ней и при увеличении.
  return constrain({
    scale,
    x: current.center.x - viewport.width / 2 - (start.center.x - viewport.width / 2 - start.transform.x) * ratio,
    y: current.center.y - viewport.height / 2 - (start.center.y - viewport.height / 2 - start.transform.y) * ratio,
  }, image, viewport, maxScale);
}
