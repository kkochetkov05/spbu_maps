import type { Floor, Point, Room } from '../domain/map.ts';
import { building, type MapArea } from './philosophy.ts';
import { atX, atY, betweenX, betweenY, intersection, wall, type Wall } from './map-geometry.ts';

export const floor: Floor = {
  id: 'floor-3', buildingId: building.id, label: '3 этаж',
  viewBox: { x: 850, y: 56, width: 338, height: 456 },
  resource: 'assets/maps/philosophy-floor3.svg',
};
const source: Room['source'] = {
  file: 'план факультета философии.JPG', verification: 'image-only', checkedAt: '2026-10-28',
};
function room(number: string, geometry: readonly Point[], labelPoint?: Point): Room {
  return { id: `phil-f3-r${number.replace('а', 'a').replace('б', 'b')}`, floorId: floor.id, number, geometry, source, ...(labelPoint ? { labelPoint } : {}) };
}
function verticalRooms(numbers: readonly string[], levels: readonly number[], left: Wall, right: Wall): Room[] {
  return numbers.map((number, i) => room(number, betweenY(left, right, levels[i], levels[i + 1])));
}

// Свои опорные линии третьего этажа: наклоны фасадов/двора и уступы не заимствуются со второго.
const northOuter = wall(860, 66, 1179, 74);
const northInner = wall(895, 100, 1134, 105.5);
const southOuter = wall(858, 503, 1175, 492);
const westOuter = wall(860, 66, 858, 503);
const eastOuter = wall(1179, 74, 1175, 492);
const westOuterRooms = wall(888, 138, 886, 439);
const westInnerRooms = wall(904, 151, 901, 453);
const eastInnerRooms = wall(1130, 130, 1127, 439);
const eastOuterRooms = wall(1152, 111, 1149, 466);
const courtTop = wall(931, 151, 1101, 155);
const courtLeft = wall(931, 151, 930, 426);
const courtRight = wall(1101, 155, 1098, 420);
const courtBottom = wall(930, 426, 1098, 420);
const northLower = wall(931, 118.5, 1101, 121);
const bottomWest = wall(882, 464, 944, 463);
const bottomEast = wall(1090, 456, 1149, 455);

export const outline: readonly Point[] = [intersection(westOuter, northOuter), intersection(eastOuter, northOuter), intersection(eastOuter, southOuter), intersection(westOuter, southOuter)];
export const courtyard: readonly Point[] = [courtLeft.start, courtRight.start, courtRight.end, courtLeft.end];
export const floorPath = [outline, courtyard].map((polygon) =>
  `M ${polygon.map((p) => `${p.x},${p.y}`).join(' L ')} Z`).join(' ');

const northCuts = [918, 950, 983, 998, 1012, 1028, 1042, 1057, 1072, 1089, 1118];
const northNumbers = ['129', '131', '133', '135', '137а', '137б', '139а', '139б', '141', '143а'];
const lowerCuts = [950, 966, 983, 998, 1012, 1028, 1057, 1085];
const lowerNumbers = ['112', '114', '116', '118', '120', '122', '122а'];

export const rooms: readonly Room[] = [
  room('125', [outline[0], atX(northOuter, 918), atX(northInner, 918), northInner.start,
    { x: 895, y: 138 }, atY(westOuter, 138)], { x: 878, y: 110 }),
  ...northNumbers.map((number, i) => room(number, betweenX(northOuter, northInner, northCuts[i], northCuts[i + 1]))),
  room('145', [atX(northOuter, 1118), outline[1], atY(eastOuter, 93), { x: 1134, y: 93 },
    northInner.end, atX(northInner, 1118)], { x: 1140, y: 84 }),
  room('147', [{ x: 1134, y: 93 }, atY(eastOuter, 93), atY(eastOuter, 111), { x: 1134, y: 111 }]),
  ...lowerNumbers.map((number, i) => room(number, betweenX(northLower, courtTop, lowerCuts[i], lowerCuts[i + 1]))),
  ...verticalRooms(['123', '121', '119', '117', '115', '113', '111', '109', '107', '105', '103'],
    [138, 155, 172, 190, 207, 235, 252, 265, 311, 357, 404, 439], westOuter, westOuterRooms),
  room('101', [atY(westOuter, 439), { x: 880, y: 439 }, { x: 880, y: 455 }, atY(westOuter, 455)]),
  room('99', [atY(westOuter, 455), { x: 882, y: 455 }, atX(southOuter, 882), outline[3]]),
  ...verticalRooms(['110', '108', '106', '104а', '104б', '102', '100', '98', '96', '94'],
    [151, 166, 195, 207, 224, 234, 248, 265, 311, 357, 404], westInnerRooms, courtLeft),
  room('92а', [atY(westInnerRooms, 438), { x: 930, y: 438 }, { x: 930, y: 453 }, westInnerRooms.end]),
  ...verticalRooms(['149', '151', '153', '155', '157', '159', '161', '163', '165', '167', '169', '171'],
    [111, 143, 159, 177, 209, 241, 273, 291, 317, 347, 365, 383, 414], eastOuterRooms, eastOuter),
  ...verticalRooms(['124', '126', '128', '130', '132', '134', '136', '138', '140', '142', '144', '146'],
    [143, 159, 177, 193, 209, 241, 257, 273, 291, 304, 317, 347, 373], courtRight, eastInnerRooms),
  room('87', [courtLeft.end, atX(courtBottom, 944), { x: 944, y: 452 }, { x: 930, y: 452 }]),
  room('89', betweenX(courtBottom, southOuter, 944, 976)),
  ...['97', '95', '93', '91'].map((number, i) => room(number,
    betweenX(bottomWest, southOuter, [882, 897, 912.5, 928][i], [897, 912.5, 928, 944][i]))),
  room('150', betweenX(courtBottom, southOuter, 1057, 1090)),
  { ...room('148', betweenX(courtBottom, wall(1090, 442, 1098, 442), 1090, 1098)), labelRotation: -90 },
  room('152', betweenX(bottomEast, southOuter, 1090, 1106)),
  room('154', betweenX(bottomEast, southOuter, 1122, 1138)),
  room('173', [atX(bottomEast, 1138), intersection(eastOuterRooms, bottomEast), eastOuterRooms.end,
    atY(eastOuter, 466), outline[2], atX(southOuter, 1138)], { x: 1158, y: 480 }),
];

// Пустые области источника сохранены, но не превращаются в придуманные кабинеты/проходы.
export const areas: readonly MapArea[] = [
  { id: 'phil-f3-stairs-nw', kind: 'stairs', geometry: betweenX(northLower, courtTop, 931, 950) },
  { id: 'phil-f3-stairs-ne', kind: 'stairs', geometry: betweenX(northLower, courtTop, 1085, 1101) },
  { id: 'phil-f3-stairs-sw', kind: 'stairs', geometry: [atY(westInnerRooms, 404), atY(courtLeft, 404),
    courtLeft.end, { x: 930, y: 438 }, atY(westInnerRooms, 438)] },
  { id: 'phil-f3-stairs-se', kind: 'stairs', geometry: [atY(courtRight, 390), atY(eastInnerRooms, 390),
    atY(eastInnerRooms, 424), { x: 1098, y: 424 }, courtRight.end] },
  { id: 'phil-f3-toilet-nw', kind: 'toilet-male', geometry: [
    { x: 904, y: 129 }, { x: 918, y: 129 }, { x: 918, y: 118.5 }, northLower.start,
    courtTop.start, westInnerRooms.start] },
  { id: 'phil-f3-toilet-ne', kind: 'toilet-female', geometry: [
    { x: 1101, y: 130 }, eastInnerRooms.start, atY(eastInnerRooms, 143), atY(courtRight, 143), courtRight.start] },
  { id: 'phil-f3-unknown-s', kind: 'unknown', geometry: betweenX(courtBottom, southOuter, 976, 1057) },
  { id: 'phil-f3-unknown-se1', kind: 'unknown', geometry: betweenY(courtRight, eastInnerRooms, 373, 390) },
  { id: 'phil-f3-unknown-se2', kind: 'unknown', geometry: betweenY(wall(1113, 424, 1113, 439), eastInnerRooms, 424, 439) },
  { id: 'phil-f3-unknown-se3', kind: 'unknown', geometry: betweenY(eastOuterRooms, eastOuter, 414, 431) },
  { id: 'phil-f3-unknown-se4', kind: 'unknown', geometry: betweenY(eastOuterRooms, eastOuter, 431, 466) },
  { id: 'phil-f3-unknown-se5', kind: 'unknown', geometry: betweenX(bottomEast, southOuter, 1106, 1122) },
];
