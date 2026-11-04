export type Point = { x: number; y: number };
export type MapArea = {
  id: string;
  geometry: readonly Point[];
  kind: 'stairs' | 'toilet-male' | 'toilet-female' | 'hall' | 'unknown' | 'cloakroom';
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

export type Place = Omit<Room, 'number'> & { kind: 'facility' | 'entrance'; name: string; number?: never };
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

export function mapLabelSize(room: Pick<Room, 'geometry' | 'labelRotation'>, text: string, maxSize = 8): number {
  const width = Math.max(...room.geometry.map((p) => p.x)) - Math.min(...room.geometry.map((p) => p.x));
  const height = Math.max(...room.geometry.map((p) => p.y)) - Math.min(...room.geometry.map((p) => p.y));
  const labelWidth = room.labelRotation ? height : width;
  const labelHeight = room.labelRotation ? width : height;
  return Math.min(maxSize, (labelWidth - 2) / (text.length * 0.65), labelHeight - 2);
}

export const roomNumberSize = (room: Room, maxSize = 8) => mapLabelSize(room, room.number, maxSize);
