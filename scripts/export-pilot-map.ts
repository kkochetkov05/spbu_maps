import { writeFileSync } from 'node:fs';
import { corridor, floor, rooms } from '../src/data/philosophy.ts';
import { polygonPoints, roomCenter } from '../src/domain/map.ts';
import { colors } from '../src/ui/theme.ts';

const { x, y, width, height } = floor.viewBox;
const elements = rooms.map((room) => {
  const center = roomCenter(room);
  return `  <g id="${room.id}"><polygon points="${polygonPoints(room.geometry)}" fill="${colors.surface}" stroke="${colors.wall}" stroke-width="0.8"/><text x="${center.x}" y="${center.y + 2.5}" text-anchor="middle" font-family="sans-serif" font-size="8" fill="${colors.text}">${room.number}</text></g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}">
  <polygon points="${polygonPoints(corridor)}" fill="${colors.corridor}"/>
${elements.join('\n')}
</svg>
`;
writeFileSync(new URL('../' + floor.resource, import.meta.url), svg);
console.log(`Exported ${floor.resource}: ${rooms.length} rooms`);
