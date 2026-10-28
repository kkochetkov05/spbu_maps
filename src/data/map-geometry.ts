import type { Point } from '../domain/map.ts';

export type Wall = { start: Point; end: Point };
export const wall = (x1: number, y1: number, x2: number, y2: number): Wall => ({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 } });

// Угол вычисляется из двух общих стен, а не хранится третьей независимой координатой.
export function intersection(a: Wall, b: Wall): Point {
  const ax = a.end.x - a.start.x, ay = a.end.y - a.start.y;
  const bx = b.end.x - b.start.x, by = b.end.y - b.start.y;
  const cross = ax * by - ay * bx;
  if (![a.start, a.end, b.start, b.end].every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    || !Math.hypot(ax, ay) || !Math.hypot(bx, by) || Math.abs(cross) <= Math.hypot(ax, ay) * Math.hypot(bx, by) * 1e-12) {
    throw new Error('Стены не задают однозначный угол');
  }
  const t = ((b.start.x - a.start.x) * by - (b.start.y - a.start.y) * bx) / cross;
  return { x: a.start.x + ax * t, y: a.start.y + ay * t };
}

export function betweenWalls(left: Wall, right: Wall, top: Wall, bottom: Wall): readonly Point[] {
  return [intersection(left, top), intersection(right, top), intersection(right, bottom), intersection(left, bottom)];
}

export function atX(line: Wall, x: number): Point {
  const { start, end } = line;
  return { x, y: start.y + (x - start.x) * (end.y - start.y) / (end.x - start.x) };
}
export function atY(line: Wall, y: number): Point {
  const { start, end } = line;
  return { x: start.x + (y - start.y) * (end.x - start.x) / (end.y - start.y), y };
}
export function betweenX(top: Wall, bottom: Wall, left: number, right: number): readonly Point[] {
  return [atX(top, left), atX(top, right), atX(bottom, right), atX(bottom, left)];
}
export function betweenY(left: Wall, right: Wall, top: number, bottom: number): readonly Point[] {
  return [atY(left, top), atY(right, top), atY(right, bottom), atY(left, bottom)];
}
