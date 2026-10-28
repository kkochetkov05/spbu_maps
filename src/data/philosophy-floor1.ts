import type { Floor, Place, Point, Room } from '../domain/map.ts';
import { building, type MapArea } from './philosophy.ts';
import { atX, atY, betweenX, betweenY, betweenWalls, intersection, wall } from './map-geometry.ts';

export const floor: Floor = {
  id: 'floor-1', buildingId: building.id, label: '1 этаж',
  viewBox: { x: 80, y: 74, width: 330, height: 430 }, resource: 'assets/maps/philosophy-floor1.svg',
};
const source: Room['source'] = { file: 'план факультета философии.JPG', verification: 'image-only', checkedAt: '2026-10-28' };
const rect = (x1: number, y1: number, x2: number, y2: number): readonly Point[] =>
  [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }];
function room(id: string, number: string, geometry: readonly Point[], section: string, labelPoint?: Point): Room {
  return { id: `phil-f1-${id}`, floorId: floor.id, number, geometry, source, section, ...(labelPoint ? { labelPoint } : {}) };
}
function place(id: string, name: string, geometry: readonly Point[], labelPoint?: Point): Place {
  return { id: `phil-f1-${id}`, floorId: floor.id, name, geometry, source, kind: 'facility', ...(labelPoint ? { labelPoint } : {}) };
}

// Три раздельные связные области в двух разнесённых по вертикали фрагментах листа.
// Пустое пространство между ними не дорисовывается как коридор.
const libraryTop = wall(98, 88, 219, 90);
const libraryWest = wall(98, 88, 97, 269);
const libraryEast = wall(219, 90, 219, 156);
const librarySouth = wall(97, 269, 154, 270);
const printingTop = wall(99, 311, 154, 312);
const printingRight = wall(154, 312, 154, 430);
const southWest = wall(99, 311, 99, 492);
const northWingWest = wall(328, 164, 328, 274);
const northWingBottom = wall(328, 274, 394, 275);
const northWingTop = wall(328, 164, 398, 164);
const libraryBottom = wall(154, 156, 219, 156);
const libraryInner = wall(154, 100, 154, 270);
const northWest = wall(249, 91, 248, 161);
const northBottom = wall(248, 161, 328, 164);
const printingBottom = wall(99, 429, 154, 430);
const northTop = wall(249, 91, 398, 94);
const northRow = wall(249, 118, 315, 119);
const southBottom = wall(99, 492, 392, 484);
const southRowBottom = wall(162, 445, 328, 441);
const eastWingTop = wall(328, 315, 394, 317);
const northEast = wall(398, 94, 394, 275);
const northUnknownBottom = { start: { x: 346, y: 114 }, end: atY(northEast, 115) };
const eastOuter = wall(394, 317, 392, 484);
const eastRooms = wall(371, atX(eastWingTop, 371).y, 367, 451);
const innerRooms = wall(354, atX(eastWingTop, 354).y, 352, 420);
const innerWest = wall(328, 315, 327, 425);
const southRowTop = { start: intersection(printingRight, printingBottom), end: innerWest.end };

export const outlines: readonly (readonly Point[])[] = [
  [intersection(libraryTop, libraryWest), intersection(libraryTop, libraryEast), intersection(libraryEast, libraryBottom),
    intersection(libraryBottom, libraryInner), intersection(libraryInner, librarySouth), intersection(librarySouth, libraryWest)],
  [intersection(northTop, northWest), intersection(northTop, northEast), intersection(northEast, northWingBottom),
    intersection(northWingBottom, northWingWest), intersection(northWingWest, northBottom), intersection(northBottom, northWest)],
  [intersection(printingTop, southWest), intersection(printingTop, printingRight), intersection(printingRight, southRowTop),
    intersection(southRowTop, innerWest), intersection(innerWest, eastWingTop), intersection(eastWingTop, eastOuter),
    intersection(eastOuter, southBottom), intersection(southBottom, southWest)],
];
export const floorPath = outlines.map((polygon) => `M ${polygon.map((p) => `${p.x},${p.y}`).join(' L ')} Z`).join(' ');

const northSection = 'Северное крыло';
const southSection = 'Южное крыло';
const innerNumbers = ['19', '20', '20а', '21', '22', '10'];
const innerLevels = [315, 332, 349, 367, 385, 403, 420];
const outerNumbers = ['12', '13', '14', '15', '16', '17', '15а'];
const outerLevels = [317, 334, 351, 370, 389, 407, 423, 437];
export const rooms: readonly Room[] = [
  room('north-17', '17', betweenWalls(northWest, wall(267, 91, 267, 119), wall(249, 104, 267, 104), northRow), northSection),
  room('north-18', '18', [outlines[1][0], atX(northTop, 285), atX(northRow, 285),
    atX(northRow, 267), { x: 267, y: 104 }, atY(northWest, 104)], northSection, { x: 276, y: 109 }),
  room('north-19', '19', betweenX(northTop, northRow, 285, 303), northSection),
  room('north-20', '20', betweenX(northTop, northRow, 303, 315), northSection),
  room('north-27', '27', betweenX(northTop, wall(315, 103, 329, 103), 315, 329), northSection),
  room('north-26', '26', betweenWalls(northWest, wall(279, 128, 279, 147), wall(249, 128, 279, 128), wall(249, 147, 279, 147)), northSection),
  room('north-25', '25', betweenX(wall(267, 147, 285, 147), northBottom, 267, 285), northSection),
  room('north-24', '24', betweenX(wall(285, 130, 302, 130), northBottom, 285, 302), northSection),
  room('north-22', '22', [{ x: 356, y: 135 }, atY(northEast, 135), atY(northEast, 151), { x: 356, y: 151 }], northSection),
  room('north-23', '23', [{ x: 356, y: 151 }, atY(northEast, 151), atY(northEast, 164), { x: 356, y: 164 }], northSection),
  ...innerNumbers.map((number, i) => room(`south-inner-${number.replace('а', 'a')}`, number,
    i === 0 ? [innerWest.start, innerRooms.start, atY(innerRooms, innerLevels[1]), atY(innerWest, innerLevels[1])]
      : betweenY(innerWest, innerRooms, innerLevels[i], innerLevels[i + 1]), southSection)),
  ...outerNumbers.map((number, i) => room(`south-outer-${number.replace('а', 'a')}`, number,
    i === 0 ? [eastRooms.start, eastOuter.start, atY(eastOuter, outerLevels[1]), atY(eastRooms, outerLevels[1])]
      : betweenY(eastRooms, eastOuter, outerLevels[i], outerLevels[i + 1]), southSection)),
  room('south-14', '14', betweenX(southRowTop, southRowBottom, 185, 201), southSection),
  room('south-7', '7', betweenX(southRowTop, southRowBottom, 246, 279), southSection),
  room('south-1', '1', betweenX(wall(155, 469, 174, 469), southBottom, 155, 174), southSection),
  room('south-8', '8', [{ x: 286, y: 463 }, { x: 320, y: 463 }, atX(southBottom, 320), atX(southBottom, 268),
    { x: 268, y: 484 }, { x: 286, y: 484 }], southSection, { x: 303, y: 476 }),
];
export const places: readonly Place[] = [
  { ...place('library', 'Библиотека общественных наук', [outlines[0][0], atX(libraryTop, 174), { x: 174, y: 100 },
    libraryInner.start, outlines[0][4], outlines[0][5]], { x: 125, y: 180 }), labelRotation: -90 },
  { ...place('printing', 'Типография', betweenWalls(southWest, printingRight, printingTop, printingBottom)), labelRotation: -90 },
  place('military', 'Военная кафедра', [intersection(printingBottom, southWest), atX(printingBottom, 133), { x: 133, y: 456 }, { x: 163, y: 456 },
    { x: 163, y: 469 }, { x: 155, y: 469 }, atX(southBottom, 155), outlines[2][7]], { x: 126, y: 477 }),
  place('dining', 'Столовая', [{ x: 320, y: 451 }, atY(eastOuter, 451), outlines[2][6], atX(southBottom, 320)]),
  // Точка входа в южном вестибюле; квадрат — зона касания, не придуманная комната/дверной проём.
  { ...place('entrance', 'Вход', rect(220, 468, 253, 486)), kind: 'entrance', labelPoint: { x: 244, y: 477 } },
];
export const areas: readonly MapArea[] = [
  { id: 'phil-f1-stairs-nw', kind: 'stairs', geometry: betweenWalls(libraryInner, wall(169, 108, 169, 132), wall(154, 108, 169, 108), wall(154, 132, 169, 132)) },
  { id: 'phil-f1-stairs-ne', kind: 'stairs', geometry: rect(315, 110, 329, 150) },
  { id: 'phil-f1-stairs-sw', kind: 'stairs', geometry: [atX(printingBottom, 143), southRowTop.start, atX(southRowTop, 162), { x: 162, y: 450 }, { x: 143, y: 450 }] },
  { id: 'phil-f1-stairs-se', kind: 'stairs', geometry: [atY(innerWest, 420), innerRooms.end,
    { x: 352, y: 448 }, atY(innerWest, 448)] },
  { id: 'phil-f1-cloakroom-n', kind: 'cloakroom', geometry: betweenX(southRowTop, southRowBottom, 201, 232) },
  { id: 'phil-f1-cloakroom-s', kind: 'cloakroom', geometry: betweenX(wall(174, 469, 190, 469), southBottom, 174, 190) },
  { id: 'phil-f1-toilet-s-male', kind: 'toilet-male', geometry: betweenX(southRowTop, southRowBottom, 279, 302) },
  { id: 'phil-f1-toilet-s-female', kind: 'toilet-female', geometry: [atX(southRowTop, 302), atY(innerWest, 425), atY(innerWest, 441), atX(southRowBottom, 302)] },
  { id: 'phil-f1-unknown-nw', kind: 'unknown', geometry: betweenWalls(wall(174, 88, 174, 156), libraryEast, libraryTop, libraryBottom) },
  { id: 'phil-f1-unknown-ne-top', kind: 'unknown', geometry: [atX(northTop, 346), outlines[1][1], atY(northEast, 115), { x: 346, y: 114 }] },
  { id: 'phil-f1-unknown-ne-inner', kind: 'unknown', geometry: betweenX(northTop, wall(329, 139, 346, 139), 329, 346) },
  { id: 'phil-f1-unknown-ne-inner-lower', kind: 'unknown', geometry: rect(329, 139, 346, 150) },
  { id: 'phil-f1-unknown-ne-east', kind: 'unknown', geometry: [atX(northUnknownBottom, 368), atY(northEast, 115), atY(northEast, 135), { x: 368, y: 135 }] },
  { id: 'phil-f1-unknown-ne-left', kind: 'unknown', geometry: betweenWalls(northWest, wall(267, 147, 267, 162), wall(249, 147, 267, 147), northBottom) },
  { id: 'phil-f1-unknown-ne-wing', kind: 'unknown', geometry: betweenWalls(northWingWest, northEast, northWingTop, northWingBottom) },
  { id: 'phil-f1-unknown-east', kind: 'unknown', geometry: betweenY(eastRooms, eastOuter, 437, 451) },
  // Номер слева от 14 на этой копии не прочитан уверенно: фигура остаётся без номера.
  { id: 'phil-f1-unknown-south-number', kind: 'unknown', geometry: betweenX(southRowTop, southRowBottom, 162, 185) },
  { id: 'phil-f1-unknown-south-service', kind: 'unknown', geometry: [{ x: 190, y: 469 }, { x: 205, y: 469 },
    { x: 205, y: 485 }, { x: 223, y: 485 }, atX(southBottom, 223), atX(southBottom, 190)] },
];
