import type { Building, Department, Floor, Point, Room } from '../domain/map.ts';

export const department: Department = { id: 'philosophy', name: 'Факультет философии' };
export const building: Building = {
  id: 'source-building', name: 'Здание на предоставленной схеме', departmentIds: [department.id],
};
export const floor: Floor = {
  id: 'floor-2',
  buildingId: building.id,
  label: '2 этаж',
  viewBox: { x: 499, y: 58, width: 229, height: 74 },
  resource: 'assets/maps/philosophy-floor2-pilot.svg',
};

const source: Room['source'] = {
  file: 'план факультета философии.JPG',
  verification: 'image-only',
  checkedAt: '2026-10-28',
};

const outerWall = { start: { x: 507, y: 66 }, end: { x: 720, y: 71.5 } };
const innerWall = { start: { x: 507, y: 99 }, end: { x: 720, y: 104 } };
function wallPoint(wall: typeof outerWall, x: number): Point {
  const { start, end } = wall;
  return { x, y: start.y + (x - start.x) * (end.y - start.y) / (end.x - start.x) };
}

// Для этого ряда общие протяжённые стены прямые; перегородки задаются сечениями по X.
function roomGeometry(left: number, right: number): readonly Point[] {
  return [wallPoint(outerWall, left), wallPoint(outerWall, right), wallPoint(innerWall, right), wallPoint(innerWall, left)];
}

// Координаты в пикселях исходного JPG, без метрического масштаба и восстановленных дверей.
export const rooms: readonly Room[] = [
  { id: 'phil-f2-r001', floorId: floor.id, number: '68', source,
    geometry: roomGeometry(507, 531) },
  { id: 'phil-f2-r002', floorId: floor.id, number: '66', source,
    geometry: roomGeometry(531, 565) },
  { id: 'phil-f2-r003', floorId: floor.id, number: '64', source,
    geometry: roomGeometry(565, 598) },
  { id: 'phil-f2-r004', floorId: floor.id, number: '62', source,
    geometry: roomGeometry(598, 639) },
  { id: 'phil-f2-r005', floorId: floor.id, number: '60', source,
    geometry: roomGeometry(639, 654) },
  { id: 'phil-f2-r006', floorId: floor.id, number: '58', source,
    geometry: roomGeometry(654, 674) },
  { id: 'phil-f2-r007', floorId: floor.id, number: '56', source,
    geometry: roomGeometry(674, 703) },
  { id: 'phil-f2-r008', floorId: floor.id, number: '54', source,
    geometry: roomGeometry(703, 720) },
];

// Только видимая на исходнике полоса коридора; это не ребро навигационного графа.
export const corridor: readonly Point[] = [
  rooms[0].geometry[3], ...rooms.map((room) => room.geometry[2]),
  { x: 720, y: 120 }, { x: 507, y: 115 },
];
