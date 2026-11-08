export type Point = { x: number; y: number };
export type MapArea = {
  id: string;
  geometry: readonly Point[];
  kind: 'stairs' | 'toilet' | 'toilet-male' | 'toilet-female' | 'hall' | 'unknown' | 'cloakroom';
  walkable?: boolean;
};
export type ViewBox = Point & { width: number; height: number };

export type Department = { id: string; name: string };
export type Building = { id: string; name: string; departmentIds: readonly string[] };
export type Floor = {
  id: string;
  buildingId: string;
  label: string;
  viewBox: ViewBox;
  resource: string;
};
export type Room = {
  id: string;
  floorId: string;
  number: string;
  name?: string;
  description?: string;
  aliases?: readonly string[];
  section?: string;
  geometry: readonly Point[];
  labelPoint?: Point;
  labelRotation?: -90;
  source: { file: string; verification: 'image-only'; checkedAt: string };
};

export type Place = Omit<Room, 'number'> & { kind: 'facility' | 'entrance' | 'toilet' | 'cloakroom'; name: string; number?: never };
export type Destination = Room | Place;
export function destinationTitle(destination: Destination): string {
  return destination.number ?? destination.name!;
}
export function isEntrance(destination: Destination): destination is Place & { kind: 'entrance' } {
  return 'kind' in destination && destination.kind === 'entrance';
}

export function containsPoint(polygon: readonly Point[], point: Point): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j];
    const b = polygon[i];
    const cross = (point.x - a.x) * (b.y - a.y) - (point.y - a.y) * (b.x - a.x);
    if (Math.abs(cross) < 1e-8 && point.x >= Math.min(a.x, b.x) && point.x <= Math.max(a.x, b.x)
      && point.y >= Math.min(a.y, b.y) && point.y <= Math.max(a.y, b.y)) return true;
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function roomAtPoint<T extends Destination>(rooms: readonly T[], floorId: string, point: Point): T | undefined {
  return rooms.find((room) => room.floorId === floorId && containsPoint(room.geometry, point));
}

export function selectionAfterTap(selectedId: string | null, tappedId: string | undefined): string | null {
  if (tappedId === undefined) return selectedId;
  return selectedId === tappedId ? null : tappedId;
}

export function roomCenter(room: Pick<Room, 'geometry' | 'labelPoint'>): Point {
  if (room.labelPoint) return room.labelPoint;
  // shortcut: среднее вершин для простых контуров; для сложных задавать labelPoint внутри.
  return {
    x: room.geometry.reduce((sum, p) => sum + p.x, 0) / room.geometry.length,
    y: room.geometry.reduce((sum, p) => sum + p.y, 0) / room.geometry.length,
  };
}

export function polygonPoints(points: readonly Point[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

export function mapLabelSize(room: Pick<Room, 'geometry' | 'labelPoint' | 'labelRotation'>, text: string, maxSize = 8): number {
  const width = Math.max(...room.geometry.map((p) => p.x)) - Math.min(...room.geometry.map((p) => p.x));
  const height = Math.max(...room.geometry.map((p) => p.y)) - Math.min(...room.geometry.map((p) => p.y));
  const labelWidth = room.labelRotation ? height : width;
  const labelHeight = room.labelRotation ? width : height;
  const center = roomCenter(room);
  function fits(size: number) {
    const halfWidth = (room.labelRotation ? size : size * text.length * 0.65) / 2 + 1;
    const halfHeight = (room.labelRotation ? size * text.length * 0.65 : size) / 2 + 1;
    const left = center.x - halfWidth, right = center.x + halfWidth;
    const top = center.y - halfHeight, bottom = center.y + halfHeight;
    if (![left, right].every(x => [top, bottom].every(y => containsPoint(room.geometry, { x, y })))) return false;
    // Углы могут попасть внутрь, а выемка — пересечь середину текста.
    return !room.geometry.some((a, i) => {
      const b = room.geometry[(i + 1) % room.geometry.length];
      let from = 0, to = 1;
      for (const [start, delta, low, high] of [[a.x, b.x - a.x, left, right], [a.y, b.y - a.y, top, bottom]]) {
        if (delta === 0) { if (start <= low || start >= high) return false; }
        else {
          const t1 = (low - start) / delta, t2 = (high - start) / delta;
          from = Math.max(from, Math.min(t1, t2));
          to = Math.min(to, Math.max(t1, t2));
        }
      }
      return from < to - 1e-8;
    });
  }
  let low = 0, high = Math.max(0, Math.min(maxSize, (labelWidth - 2) / (Math.max(1, text.length) * 0.65), labelHeight - 2));
  if (fits(high)) return high;
  for (let i = 0; i < 14; i++) {
    const size = (low + high) / 2;
    if (fits(size)) low = size;
    else high = size;
  }
  return low;
}

export const roomNumberSize = (room: Room, maxSize = 8) => mapLabelSize(room, room.number, maxSize);
export const placeNameSize = (place: Place, numberSize = 8) => mapLabelSize(place, place.name, Math.max(5.5, numberSize * 5.5 / 8));
