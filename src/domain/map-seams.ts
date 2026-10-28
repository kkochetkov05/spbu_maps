import { containsPoint, type Point } from './map.ts';
import { projectOnSegment } from './corridor.ts';

export type MapShape = { id: string; geometry: readonly Point[] };
export type GapCandidate = { a: string; b: string; edgeA: number; edgeB: number; width: number; at: Point };

// Диагностика близких стен, а не автоматическое закрытие: узкий проход тоже может быть настоящим.
export function findNarrowGaps(outlines: readonly (readonly Point[])[], courtyard: readonly Point[], shapes: readonly MapShape[], maxWidth = 2): GapCandidate[] {
  const boundaries = [...outlines.map((geometry, i) => ({ id: `outline:${i}`, geometry })),
    ...(courtyard.length ? [{ id: 'courtyard', geometry: courtyard }] : []), ...shapes];
  const free = (p: Point) => outlines.some((outline) => containsPoint(outline, p))
    && !containsPoint(courtyard, p) && !shapes.some((shape) => containsPoint(shape.geometry, p));
  const result: GapCandidate[] = [];
  for (let i = 0; i < boundaries.length; i++) for (let j = i + 1; j < boundaries.length; j++) {
    const a = boundaries[i], b = boundaries[j];
    a.geometry.forEach((a1, edgeA) => {
      const a2 = a.geometry[(edgeA + 1) % a.geometry.length];
      const length = Math.hypot(a2.x - a1.x, a2.y - a1.y);
      if (length < 2) return;
      const ux = (a2.x - a1.x) / length, uy = (a2.y - a1.y) / length;
      b.geometry.forEach((b1, edgeB) => {
        const b2 = b.geometry[(edgeB + 1) % b.geometry.length];
        const bLength = Math.hypot(b2.x - b1.x, b2.y - b1.y);
        if (bLength < 2 || Math.abs(ux * (b2.y - b1.y) - uy * (b2.x - b1.x)) / bLength > 0.1) return;
        const t1 = ux * (b1.x - a1.x) + uy * (b1.y - a1.y);
        const t2 = ux * (b2.x - a1.x) + uy * (b2.y - a1.y);
        const low = Math.max(0, Math.min(t1, t2)), high = Math.min(length, Math.max(t1, t2));
        if (high - low < 2) return;
        let widest: { width: number; at: Point } | undefined;
        for (const fraction of [0.1, 0.25, 0.5, 0.75, 0.9]) {
          const t = low + (high - low) * fraction;
          const p = { x: a1.x + ux * t, y: a1.y + uy * t }, q = projectOnSegment(p, b1, b2);
          const width = Math.hypot(p.x - q.x, p.y - q.y);
          const at = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
          if (width > 1e-6 && width <= maxWidth && free(at) && (!widest || width > widest.width)) widest = { width, at };
        }
        if (widest) result.push({ a: a.id, b: b.id, edgeA, edgeB, ...widest });
      });
    });
  }
  return result;
}
