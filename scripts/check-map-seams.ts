import { galernayaDraftMaps } from '../src/data/galernaya-unconfirmed.ts';
import { mkdirSync, writeFileSync } from 'node:fs';
import { unlocatedMaps } from '../src/data/oriental-unlocated.ts';
import { buildings } from '../src/data/buildings.ts';
import { findNarrowGaps } from '../src/domain/map-seams.ts';
import { polygonPoints } from '../src/domain/map.ts';

const directory = new URL('../dist/review/seams/', import.meta.url);
mkdirSync(directory, { recursive: true });
const reports = [...buildings.flatMap(b => b.maps),...unlocatedMaps,...galernayaDraftMaps].map((map) => {
  const shapes = [...map.rooms, ...map.areas.filter(a => !a.walkable), ...map.places.filter((p) => p.kind !== 'entrance' && !p.walkable)];
  const gaps = findNarrowGaps(map.outlines, map.courtyard, shapes);
  const { x, y, width, height } = map.floor.viewBox;
  const polygons = [...map.outlines, ...shapes.map((s) => s.geometry), ...(map.courtyard.length ? [map.courtyard] : [])];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}">
${polygons.map((p) => `<polygon points="${polygonPoints(p)}" fill="none" stroke="#A8ADB4" stroke-width="0.4"/>`).join('\n')}
${gaps.map((g, i) => `<circle cx="${g.at.x}" cy="${g.at.y}" r="2" fill="none" stroke="#CA0610" stroke-width="0.5"/><text x="${g.at.x + 2}" y="${g.at.y}" font-size="4" fill="#CA0610">${i + 1}</text>`).join('\n')}
</svg>`;
  writeFileSync(new URL(`${map.floor.id}.svg`, directory), svg);
  console.log(`${map.floor.buildingId} / ${map.floor.label}: ${gaps.length} подозрительных стыков`);
  for (const gap of gaps) console.log(`  ${gap.a}[${gap.edgeA}] / ${gap.b}[${gap.edgeB}]: ${gap.width.toFixed(4)} @ ${gap.at.x.toFixed(2)},${gap.at.y.toFixed(2)}`);
  return { buildingId: map.floor.buildingId, floorId: map.floor.id, maxWidth: 2, gaps };
});
writeFileSync(new URL('report.json', directory), JSON.stringify(reports, null, 2) + '\n');
if (reports.some((r) => r.gaps.length)) process.exitCode = 1;
