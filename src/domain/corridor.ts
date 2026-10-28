import { containsPoint, type Point } from './map.ts';

export function projectOnSegment(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x, dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared)) : 0;
  return { x: a.x + t * dx, y: a.y + t * dy };
}
function pointDistance(p: Point, a: Point, b: Point): number {
  const q = projectOnSegment(p, a, b);
  return Math.hypot(p.x - q.x, p.y - q.y);
}
function segmentDistance(a: Point, b: Point, c: Point, d: Point): number {
  const cross = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  if (cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0
    && Math.max(a.x, b.x) >= Math.min(c.x, d.x) && Math.max(c.x, d.x) >= Math.min(a.x, b.x)
    && Math.max(a.y, b.y) >= Math.min(c.y, d.y) && Math.max(c.y, d.y) >= Math.min(a.y, b.y)) return 0;
  return Math.min(pointDistance(a, c, d), pointDistance(b, c, d), pointDistance(c, a, b), pointDistance(d, a, b));
}

export function corridorSegment(a: Point, b: Point, outline: readonly Point[], obstacles: readonly (readonly Point[])[], padding: number): boolean {
  if (![a.x, a.y, b.x, b.y, padding].every(Number.isFinite) || padding <= 0) return false;
  if (!containsPoint(outline, a) || !containsPoint(outline, b)) return false;
  for (const polygon of [outline, ...obstacles]) {
    if (polygon !== outline && (containsPoint(polygon, a) || containsPoint(polygon, b))) return false;
    for (let i = 0; i < polygon.length; i++) {
      if (segmentDistance(a, b, polygon[i], polygon[(i + 1) % polygon.length]) < padding - 1e-7) return false;
    }
  }
  return true;
}
