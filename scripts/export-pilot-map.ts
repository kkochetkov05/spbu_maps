import { galernayaDraftMaps } from '../src/data/galernaya-unconfirmed.ts';
import { writeFileSync } from 'node:fs';
import { unlocatedMaps } from '../src/data/oriental-unlocated.ts';
import { buildings } from '../src/data/buildings.ts';
import { isEntrance, placeNameSize, polygonPoints, roomCenter, roomNumberSize } from '../src/domain/map.ts';
import { colors } from '../src/ui/theme.ts';
import { symbolPaths, SYMBOL_STROKE } from '../src/map/symbols.ts';

for (const { floor, areas, rooms, floorPath, symbols, places, areaLabels, numberLabelSize } of [...buildings.flatMap(b => b.maps),...unlocatedMaps,...galernayaDraftMaps]) {
  const { x, y, width, height } = floor.viewBox;
  const areaElements = areas.map((area) => {
    const center = roomCenter(area);
    const transform = area.kind === 'stairs' || area.kind === 'hall' ? ` transform="rotate(-90 ${center.x} ${center.y})"` : '';
    return `  <g id="${area.id}">${area.walkable ? '' : `<polygon points="${polygonPoints(area.geometry)}" fill="${colors.surface}" stroke="${colors.wall}" stroke-width="0.8"/>`}<text x="${center.x}" y="${center.y}" text-anchor="middle" dominant-baseline="central"${transform} font-family="sans-serif" font-size="5.5" fill="${colors.secondary}">${areaLabels[area.kind] ?? ''}</text></g>`;
  });
  const elements = rooms.map((room) => {
    const center = roomCenter(room);
    const rotation = room.labelRotation ? ` transform="rotate(${room.labelRotation} ${center.x} ${center.y})"` : '';
    const numberSize = roomNumberSize(room, numberLabelSize);
    return `  <g id="${room.id}"><polygon points="${polygonPoints(room.geometry)}" fill="${colors.surface}" stroke="${colors.wall}" stroke-width="0.8"/><clipPath id="label-${room.id}"><polygon points="${polygonPoints(room.geometry)}"/></clipPath><g clip-path="url(#label-${room.id})"><text${rotation} x="${center.x}" y="${center.y + numberSize * 0.3125}" text-anchor="middle" font-family="sans-serif" font-size="${numberSize}" fill="${colors.text}">${room.number}</text></g></g>`;
  });
  const placeElements = places.filter((place) => !isEntrance(place)).map((place) => {
    const center = roomCenter(place);
    const rotation = place.labelRotation ? ` transform="rotate(${place.labelRotation} ${center.x} ${center.y})"` : '';
    return `<g id="${place.id}"><polygon points="${polygonPoints(place.geometry)}" fill="${colors.surface}" stroke="${colors.wall}" stroke-width="0.8"/><text x="${center.x}" y="${center.y}" text-anchor="middle" dominant-baseline="central"${rotation} font-family="sans-serif" font-size="${placeNameSize(place, numberLabelSize)}" fill="${colors.text}">${symbols.some(s => s.id === place.id) ? '' : place.name}</text></g>`;
  });
  const iconElements = symbols.filter((s) => s.kind !== 'entrance').map((symbol) =>
    `  <g transform="translate(${symbol.center.x - symbol.size / 2} ${symbol.center.y - symbol.size / 2}) scale(${symbol.size / 24})"><path d="${symbolPaths[symbol.kind]}" fill="none" stroke="${colors.secondary}" stroke-width="${SYMBOL_STROKE}" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  const entranceElements = symbols.filter((s) => s.kind === 'entrance').map((s) =>
    `<g id="${s.id}"><circle cx="${s.center.x}" cy="${s.center.y}" r="6" fill="${colors.surface}" stroke="${colors.wall}" stroke-width="0.8"/><g transform="translate(${s.center.x - s.size / 2} ${s.center.y - s.size / 2}) scale(${s.size / 24})"><path d="${symbolPaths.entrance}" fill="none" stroke="${colors.text}" stroke-width="${SYMBOL_STROKE}" stroke-linecap="round" stroke-linejoin="round"/></g><text x="${s.center.x - 9}" y="${s.center.y + 2}" text-anchor="end" font-family="sans-serif" font-size="5.5" fill="${colors.text}">Вход</text></g>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}">
    <path d="${floorPath}" fill="${colors.corridor}" fill-rule="evenodd" stroke="${colors.wall}" stroke-width="0.8"/>
  ${areaElements.join('\n')}
  ${placeElements.join('\n')}
  ${iconElements.join('\n')}
  ${elements.join('\n')}
  ${entranceElements.join('\n')}
  </svg>
  `;
  writeFileSync(new URL('../' + floor.resource, import.meta.url), svg.replace(/[ \t]+$/gm, '').trimEnd() + '\n');
  console.log(`Exported ${floor.resource}: ${rooms.length} rooms`);
}
