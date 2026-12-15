import { galernayaDraftMaps } from '../src/data/galernaya-unconfirmed.ts';
import { writeFileSync } from 'node:fs';
import { unlocatedMaps } from '../src/data/oriental-unlocated.ts';
import { buildings } from '../src/data/buildings.ts';
import { isEntrance, placeLabelLayout, polygonPoints, roomCenter, roomNumberSize, roomTitleLabel } from '../src/domain/map.ts';
import { colors, otherLevelHatch } from '../src/ui/theme.ts';
import { symbolPaths, SYMBOL_STROKE } from '../src/map/symbols.ts';

for (const { floor, areas, rooms, floorPath, symbols, places, areaLabels, numberLabelSize } of [...buildings.flatMap(b => b.maps),...unlocatedMaps,...galernayaDraftMaps]) {
  const { x, y, width, height } = floor.viewBox;
  const areaElements = areas.map((area) => {
    const center = roomCenter(area);
    const transform = area.kind === 'stairs' || area.kind === 'hall' ? ` transform="rotate(-90 ${center.x} ${center.y})"` : '';
    const otherLevel = area.kind === 'other-level';
    const wall = area.kind === 'wall';
    const fill = otherLevel ? `url(#${otherLevelHatch.id})` : wall ? colors.wall : colors.surface;
    return `  <g id="${area.id}">${area.walkable ? '' : `<polygon points="${polygonPoints(area.geometry)}" fill="${fill}" stroke="${wall ? 'none' : colors.wall}" stroke-width="0.8"/>`}<text x="${center.x}" y="${center.y}" text-anchor="middle" dominant-baseline="central"${transform} font-family="sans-serif" font-size="5.5" fill="${colors.secondary}">${areaLabels[area.kind] ?? ''}</text></g>`;
  });
  const elements = rooms.map((room) => {
    const center = roomCenter(room);
    const rotation = room.labelRotation ? ` transform="rotate(${room.labelRotation} ${center.x} ${center.y})"` : '';
    const numberSize = roomNumberSize(room, numberLabelSize);
    const title = roomTitleLabel(room, numberSize);
    const caption = title ? `<text x="${title.x}" y="${title.y}" text-anchor="middle" font-family="sans-serif" font-size="${title.size}" fill="${colors.accent}">${title.text}</text>` : '';
    return `  <g id="${room.id}"><polygon points="${polygonPoints(room.geometry)}" fill="${room.mapAccent ? colors.accent : colors.surface}" stroke="${room.mapAccent ? colors.surface : colors.wall}" stroke-width="0.8"/><clipPath id="label-${room.id}"><polygon points="${polygonPoints(room.geometry)}"/></clipPath><g clip-path="url(#label-${room.id})"><text${rotation} x="${center.x}" y="${center.y + numberSize * 0.3125}" text-anchor="middle" font-family="sans-serif" font-size="${numberSize}" fill="${room.mapAccent ? colors.surface : title ? colors.accent : colors.text}">${room.number}</text>${caption}</g></g>`;
  });
  const placeElements = places.filter((place) => !isEntrance(place)).map((place) => {
    const { center, size, badge, number, lines } = placeLabelLayout(place, numberLabelSize);
    const rotation = place.labelRotation ? ` transform="rotate(${place.labelRotation} ${center.x} ${center.y})"` : '';
    const hasSymbol = symbols.some(s => s.id === place.id);
    const library = place.kind === 'library';
    const label = lines.map(({ text, y }) => `<text x="${center.x}" y="${y}" text-anchor="middle"${library ? '' : ' dominant-baseline="central"'}${rotation} font-family="sans-serif"${place.walkable || library ? ' font-weight="600"' : ''} font-size="${size}" fill="${library ? colors.surface : colors.text}">${hasSymbol ? '' : text}</text>`).join('');
    const badgeElement = badge ? `<rect x="${badge.x}" y="${badge.y}" width="${badge.width}" height="${badge.height}" rx="${badge.height / 2}" fill="${colors.accent}"/>` : '';
    const numberElement = number ? `<text x="${number.x}" y="${number.y}" text-anchor="middle" font-family="sans-serif" font-weight="600" font-size="${number.size}" fill="${colors.surface}">${number.text}</text>` : '';
    const overlay = place.passageOverlay
      ? `<clipPath id="passage-${place.id}"><polygon points="${polygonPoints(place.geometry)}"/></clipPath><polygon points="${polygonPoints(place.passageOverlay)}" fill="${colors.surface}" fill-opacity="0.45" stroke="${colors.surface}" stroke-width="0.8" stroke-dasharray="3 2" clip-path="url(#passage-${place.id})"/>` : '';
    return `<g id="${place.id}">${place.walkable && !library ? '' : `<polygon points="${polygonPoints(place.geometry)}" fill="${library ? colors.accent : colors.surface}" stroke="${library ? colors.surface : colors.wall}" stroke-width="0.8"/>`}${overlay}${badgeElement}${numberElement}${label}</g>`;
  });
  const iconElements = symbols.filter((s) => s.kind !== 'entrance').map((symbol) =>
    `  <g transform="translate(${symbol.center.x - symbol.size / 2} ${symbol.center.y - symbol.size / 2}) scale(${symbol.size / 24})"><path d="${symbolPaths[symbol.kind]}" fill="none" stroke="${colors.secondary}" stroke-width="${SYMBOL_STROKE}" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  const entranceElements = symbols.filter((s) => s.kind === 'entrance').map((s) =>
    `<g id="${s.id}"><circle cx="${s.center.x}" cy="${s.center.y}" r="6" fill="${colors.surface}" stroke="${colors.wall}" stroke-width="0.8"/><g transform="translate(${s.center.x - s.size / 2} ${s.center.y - s.size / 2}) scale(${s.size / 24})"><path d="${symbolPaths.entrance}" fill="none" stroke="${colors.text}" stroke-width="${SYMBOL_STROKE}" stroke-linecap="round" stroke-linejoin="round"/></g><text x="${s.center.x - 9}" y="${s.center.y + 2}" text-anchor="end" font-family="sans-serif" font-size="5.5" fill="${colors.text}">Вход</text></g>`);
  const hatch = areas.some((area) => area.kind === 'other-level')
    ? `\n    <defs><pattern id="${otherLevelHatch.id}" patternUnits="userSpaceOnUse" width="${otherLevelHatch.size}" height="${otherLevelHatch.size}"><rect width="${otherLevelHatch.size}" height="${otherLevelHatch.size}" fill="${otherLevelHatch.background}"/><path d="${otherLevelHatch.path}" stroke="${otherLevelHatch.stroke}" stroke-width="1"/></pattern></defs>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}">${hatch}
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
