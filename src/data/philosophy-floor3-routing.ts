import { areas, courtyard, floor, outline, rooms } from './philosophy-floor3.ts';
import { approximateFloorGraph } from '../domain/approximate-graph.ts';

// В отличие от второго этажа южный зал не подписан как холл: транзит через него запрещён.
export const routingObstacles = [courtyard, ...rooms.map((r) => r.geometry), ...areas.map((a) => a.geometry)];
const paths = [[
  { x: 941, y: 458 }, { x: 893, y: 458 }, { x: 895, y: 145 }, { x: 900, y: 130 },
  { x: 900, y: 111 }, { x: 914, y: 110 }, { x: 1139, y: 115 }, { x: 1139, y: 138 },
  { x: 1139, y: 448 }, { x: 1100, y: 448 }, { x: 1096, y: 450 },
]];
export const { graph, approximateEntrances, stairApproaches } = approximateFloorGraph(floor.id, rooms, outline, routingObstacles, paths,
  // У 89/150 только короткая часть длинной стены обращена в коридор.
  [0.5, 0.25, 0.75, 0.125, 0.875, 0.1875, 0.8125, 0.375, 0.625, 0.4375, 0.5625], areas.filter((area) => area.kind === 'stairs'));
