import type { MapArea } from '../domain/map.ts';
import { containsPoint, type Point, type Place } from '../domain/map.ts';

// Собственные пиктограммы в квадрате 24×24, включая запас под обводку.
export const symbolPaths = {
  // Tabler Icons hanger (MIT), локальная копия и лицензия — assets/icons.
  cloakroom: 'M14 6a2 2 0 1 0 -4 0c0 1.667 .67 3 2 4h-.008l7.971 4.428a2 2 0 0 1 1.029 1.749v.823a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-.823a2 2 0 0 1 1.029 -1.749l7.971 -4.428',
  canteen: 'M4 3v6a3 3 0 0 0 6 0V3 M7 3v18 M18 3c-4 0-4 9 0 9h2V3h-2 M20 12v9',
  entrance: 'M13 3h7v18h-7 M3 12h12 M10 7l5 5-5 5',
  stairs: 'M3 21h6v-6h6V9h6V3 M3 15 15 3',
  toilet: 'M2 7l2 10 4-7 4 7 2-10 M22 8c-6-4-9 10 0 8',
  'toilet-male': 'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M7 13v-2a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2 M9 11v5h6v-5 M10 16v5 M14 16v5',
  'toilet-female': 'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M7 12l3-4h4l3 4 M10 8l-3 9h10l-3-9 M10 17v4 M14 17v4',
};
export type SymbolKind = keyof typeof symbolPaths;
export const SYMBOL_PADDING = 2;
export const SYMBOL_STROKE = 1.7;

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

export function symbolPlacement(polygon: readonly Point[]): { center: Point; size: number } | null {
  if (polygon.length < 3) return null;
  const left = Math.min(...polygon.map((p) => p.x)), right = Math.max(...polygon.map((p) => p.x));
  const top = Math.min(...polygon.map((p) => p.y)), bottom = Math.max(...polygon.map((p) => p.y));
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const clearance = (p: Point) => {
    const distance = Math.min(...polygon.map((a, i) => distanceToSegment(p, a, polygon[(i + 1) % polygon.length])));
    return containsPoint(polygon, p) ? distance : -distance;
  };
  let center = middle, radius = clearance(center);
  function consider(p: Point) {
    const distance = clearance(p);
    if (distance > radius + 1e-7 || (Math.abs(distance - radius) < 1e-7
      && Math.hypot(p.x - middle.x, p.y - middle.y) < Math.hypot(center.x - middle.x, center.y - middle.y))) {
      center = p;
      radius = distance;
    }
  }
  // Ищем центр наиболее свободной области, а не среднее вершин, которое может попасть в выемку.
  for (let y = top; y <= bottom; y += 2) {
    for (let x = left; x <= right; x += 2) consider({ x, y });
  }
  for (const step of [1, 0.5, 0.25, 0.125]) {
    const origin = center;
    for (const dy of [-step, 0, step]) {
      for (const dx of [-step, 0, step]) consider({ x: origin.x + dx, y: origin.y + dy });
    }
  }
  // Весь квадрат иконки вписан в свободный круг с отступом от стены, включая невыпуклые контуры.
  const size = Math.min(18, (radius - SYMBOL_PADDING) * Math.SQRT2);
  return size > 0 ? { center, size } : null;
}

export const createServiceSymbols = (areas: readonly (MapArea | Place)[]) => areas.flatMap<{
  id: string; kind: SymbolKind; center: Point; size: number;
}>((area) => {
  const kind = 'name' in area && area.name === 'Столовая' ? 'canteen' : area.kind;
  if (kind === 'hall' || kind === 'unknown' || kind === 'facility' || kind === 'other-level' || kind === 'wall' || kind === 'library') return [];
  const placement = symbolPlacement(area.geometry);
  return placement ? [{ id: area.id, kind, ...placement,
    center: area.kind === 'entrance' && area.labelPoint ? area.labelPoint : placement.center }] : [];
});
