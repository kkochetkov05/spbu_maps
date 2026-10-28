import { atX, atY, betweenX, betweenY, betweenWalls, intersection, wall, type Wall } from './map-geometry.ts';
import type { Building, Department, Floor, Point, Room } from '../domain/map.ts';

export const department: Department = { id: 'philosophy', name: 'Факультет философии' };
export const building: Building = {
  id: 'source-building', name: 'Здание на предоставленной схеме', departmentIds: [department.id],
};
export const floor: Floor = {
  id: 'floor-2', buildingId: building.id, label: '2 этаж',
  viewBox: { x: 458, y: 56, width: 348, height: 456 },
  resource: 'assets/maps/philosophy-floor2.svg',
};

const source: Room['source'] = {
  file: 'план факультета философии.JPG', verification: 'image-only', checkedAt: '2026-10-28',
};
function room(id: number, number: string, geometry: readonly Point[], name?: string): Room {
  return { id: `phil-f2-r${String(id).padStart(3, '0')}`, floorId: floor.id, number, geometry, source, ...(name ? { name } : {}) };
}
function verticalRooms(firstId: number, numbers: readonly string[], levels: readonly number[], left: Wall, right: Wall): Room[] {
  return numbers.map((number, i) => room(firstId + i, number, betweenY(left, right, levels[i], levels[i + 1])));
}

// Опорные линии определены отдельно для каждого крыла по исходнику; это не сетка всего здания.
// Две стены принятого ряда и ID первых восьми комнат сохранены без изменения.
const northOuter = wall(507, 66, 720, 71.5);
const northInner = wall(507, 99, 720, 104);
const southOuter = wall(467, 503, 794, 490);
const westOuter = wall(470, atX(northOuter, 470).y, 467, 503);
const eastOuter = wall(798, atX(northOuter, 798).y, 794, 490);
const westOuterRooms = wall(498, 129, 496, 444);
const westInnerRooms = wall(516, 151, 515, 405);
const eastInnerRooms = wall(746, 156, 744, 399);
const eastOuterRooms = wall(768, 138, 765, 439);
const courtTop = wall(544, 151, 718, 155);
const courtLeft = wall(544, 151, 544, 426);
const courtRight = wall(718, 155, 714, 420);
const courtBottom = wall(544, 426, 714, 420);
const northLower = wall(544, 117, 718, 120);
const westBottom = wall(467, 456, 556, 454);
const eastBottom = wall(707, 441, atY(eastOuter, 439).x, 439);

// Пол — кольцо вокруг двора; эта геометрия не является графом доступных проходов.
export const outline: readonly Point[] = [intersection(westOuter, northOuter), intersection(eastOuter, northOuter), intersection(eastOuter, southOuter), intersection(westOuter, southOuter)];
export const courtyard: readonly Point[] = [courtLeft.start, courtRight.start, courtRight.end, courtLeft.end];
export const floorPath = [outline, courtyard].map((polygon) =>
  `M ${polygon.map((p) => `${p.x},${p.y}`).join(' L ')} Z`).join(' ');

const northCuts = [507, 531, 565, 598, 639, 654, 674, 703, 720, 738, 754];
const northNumbers = ['68', '66', '64', '62', '60', '58', '56', '54', '54а', '52'];
const northLowerCuts = [565, 626, 642, 656, 672, 701];
const northLowerNumbers = ['57', '55', '53', '51', '49'];

export const rooms: readonly Room[] = [
  ...northNumbers.map((number, i) => room(i + 1, number, betweenX(northOuter, northInner, northCuts[i], northCuts[i + 1]))),
  room(11, '70', [outline[0], atX(northOuter, 507), { x: 507, y: 129 }, atY(westOuter, 129)]),
  room(12, '50', [atX(northOuter, 754), outline[1], atY(eastOuter, 138), { x: 754, y: 138 }]),
  ...northLowerNumbers.map((number, i) => room(i + 13, number, betweenX(northLower, courtTop, northLowerCuts[i], northLowerCuts[i + 1]))),
  ...verticalRooms(18, ['72', '74', '76', '80', '82', '84', '86', '88', '90', '92'],
    [129, 165, 201, 237, 273, 297, 330, 363, 384, 405, 444], westOuter, westOuterRooms),
  ...verticalRooms(28, ['61', '65', '67', '69', '71', '73а', '73', '75', '77', '79'],
    [151, 185, 203, 239, 257, 274, 298, 331, 365, 386, 405], westInnerRooms, courtLeft),
  ...verticalRooms(38, ['48', '46', '44', '42', '40', '38', '36', '34', '32', '30а', '30', '28а', '28'],
    [138, 176, 214, 251, 270, 289, 307, 326, 345, 364, 383, 396, 409, 421], eastOuterRooms, eastOuter),
  room(51, '26', betweenWalls(eastOuterRooms, eastOuter, wall(765, 421, 795, 421), eastBottom)),
  ...verticalRooms(52, ['47', '45а', '43', '41', '39', '37'],
    [156, 175, 194, 213, 251, 270, 289], courtRight, eastInnerRooms),
  ...verticalRooms(58, ['35', '31', '29', '27'],
    [307, 326, 345, 364, 383], courtRight, eastInnerRooms),
  room(62, '81', [atY(westOuter, 456), atX(westBottom, 556), atX(southOuter, 556), outline[3]], 'Читальный зал'),
  room(63, '45', betweenX(courtBottom, southOuter, 590, 674), 'Лекторий'),
  room(64, '24', betweenX(courtBottom, southOuter, 674, 707), 'Малый актовый зал'),
  room(65, '25', [atX(eastBottom, 707), atY(eastOuter, 439), outline[2], atX(southOuter, 707)]),
  room(66, '23', betweenX(courtBottom, wall(707, 430, 714, 430), 707, 714)),
];

// Ненумерованные фигуры не попадают в каталог помещений и не получают выдуманных номеров.
export type MapArea = {
  id: string;
  geometry: readonly Point[];
  kind: 'stairs' | 'toilet-male' | 'toilet-female' | 'hall' | 'unknown' | 'cloakroom';
};
export const areas: readonly MapArea[] = [
  { id: 'phil-f2-stairs-nw', kind: 'stairs', geometry: betweenX(northLower, courtTop, 544, 565) },
  { id: 'phil-f2-stairs-ne', kind: 'stairs', geometry: betweenX(northLower, courtTop, 701, 718) },
  { id: 'phil-f2-stairs-sw', kind: 'stairs', geometry: [
    { x: 511, y: 405 }, atY(westInnerRooms, 405), atY(courtLeft, 405), { x: 544, y: 437 }, { x: 511, y: 437 },
  ] },
  { id: 'phil-f2-stairs-se', kind: 'stairs', geometry: [
    atY(courtRight, 399), atY(eastInnerRooms, 399), { x: 744, y: 430 }, { x: 714, y: 430 }, atY(courtRight, 420),
  ] },
  { id: 'phil-f2-toilet-nw', kind: 'toilet-male', geometry: [
    { x: 516, y: 129 }, { x: 531, y: 129 }, { x: 531, y: 117 }, atX(northLower, 544), atX(courtTop, 544), atY(westInnerRooms, 151),
  ] },
  { id: 'phil-f2-toilet-ne', kind: 'toilet-female', geometry: [
    { x: 718, y: 138 }, { x: 746, y: 138 }, atY(eastInnerRooms, 156), atY(courtRight, 156), courtRight.start,
  ] },
  { id: 'phil-f2-unknown-e1', kind: 'unknown', geometry: betweenY(courtRight, eastInnerRooms, 289, 307) },
  { id: 'phil-f2-unknown-e2', kind: 'unknown', geometry: betweenY(courtRight, eastInnerRooms, 383, 399) },
  { id: 'phil-f2-hall', kind: 'hall', geometry: betweenX(courtBottom, southOuter, 556, 590) },
];

export const areaLabels: Record<MapArea['kind'], string> = {
  stairs: '', 'toilet-male': '', 'toilet-female': '', hall: 'Холл лектория', unknown: '', cloakroom: '',
};
