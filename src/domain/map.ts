export type Point = { x: number; y: number };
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
  aliases?: readonly string[];
  geometry: readonly Point[];
  source: { file: string; verification: 'image-only'; checkedAt: string };
};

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

export function roomAtPoint(rooms: readonly Room[], floorId: string, point: Point): Room | undefined {
  return rooms.find((room) => room.floorId === floorId && containsPoint(room.geometry, point));
}

export function roomCenter(room: Room): Point {
  // shortcut: среднее вершин подходит для выпуклых комнат пилота; для сложных контуров задать точку подписи внутри.
  return {
    x: room.geometry.reduce((sum, p) => sum + p.x, 0) / room.geometry.length,
    y: room.geometry.reduce((sum, p) => sum + p.y, 0) / room.geometry.length,
  };
}

export function polygonPoints(points: readonly Point[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}
