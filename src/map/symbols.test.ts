import { buildings } from '../data/buildings.ts';
import { galernayaDraftMaps } from '../data/galernaya-unconfirmed.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { floorMaps } from '../data/floor-maps.ts';
import { sociologyMaps } from '../data/sociology-smolny.ts';
import { areas, floor, rooms } from '../data/philosophy.ts';
import { containsPoint, roomAtPoint, roomCenter, roomNumberSize, type Point } from '../domain/map.ts';
import { symbolPaths, symbolPlacement, SYMBOL_PADDING } from './symbols.ts';
import { unlocatedMaps } from '../data/oriental-unlocated.ts';

test('все размеченные столовые имеют общий значок и сохраняются в каталоге', () => {
  for (const map of [...buildings.flatMap(b => b.maps), ...galernayaDraftMaps, ...unlocatedMaps]) {
    for (const place of map.places.filter(p => p.name === 'Столовая')) {
      const symbol = map.symbols.find(s => s.id === place.id);
      assert.ok(symbol, place.id);
      assert.equal(symbol.kind, 'canteen');
      assertFits(place.geometry, symbol);
    }
  }
});

function assertFits(polygon: readonly Point[], placement: NonNullable<ReturnType<typeof symbolPlacement>>) {
  const { center, size } = placement;
  assert.ok(size > 0 && size <= 18);
  // Проверяем весь край квадрата, а не только центр значка.
  for (let i = 0; i <= 40; i++) {
    const offset = size * (i / 40 - 0.5);
    for (const p of [
      { x: center.x + offset, y: center.y - size / 2 }, { x: center.x + offset, y: center.y + size / 2 },
      { x: center.x - size / 2, y: center.y + offset }, { x: center.x + size / 2, y: center.y + offset },
    ]) {
      assert.ok(containsPoint(polygon, p), `Иконка вышла из контура: ${JSON.stringify(p)}`);
      for (let j = 0; j < polygon.length; j++) {
        const a = polygon[j], b = polygon[(j + 1) % polygon.length];
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        assert.ok(Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) >= SYMBOL_PADDING - 1e-7);
      }
    }
  }
}

test('иконка центрируется в прямоугольнике; слишком узкая фигура не получает значок поверх стен', () => {
  const rectangle = [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }, { x: 0, y: 40 }];
  const placement = symbolPlacement(rectangle);
  assert.ok(placement);
  assert.deepEqual(placement.center, { x: 15, y: 20 });
  assertFits(rectangle, placement);
  assert.equal(symbolPlacement([]), null);
  assert.equal(symbolPlacement([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 20 }, { x: 0, y: 20 }]), null);
});

test('невыпуклые Г- и П-образные контуры: значок внутри свободной части, а не в выемке', () => {
  const shapes = [
    [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 28 }, { x: 40, y: 28 }, { x: 40, y: 40 }, { x: 0, y: 40 }],
    [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 40 }, { x: 28, y: 40 }, { x: 28, y: 12 }, { x: 12, y: 12 }, { x: 12, y: 40 }, { x: 0, y: 40 }],
  ];
  for (const shape of shapes) {
    assert.equal(containsPoint(shape, { x: 20, y: 20 }), false);
    const placement = symbolPlacement(shape);
    assert.ok(placement);
    assertFits(shape, placement);
  }
});

test('четыре лестницы и два разных туалета имеют безопасные иконки и тот же контрольный SVG', () => {
  for (const { areas, places, floor, symbols: serviceSymbols } of floorMaps) {
  assert.equal(serviceSymbols.length, floor.id === 'floor-1' ? 10 : 6);
  const svg = readFileSync(new URL('../../' + floor.resource, import.meta.url), 'utf8');
  for (const symbol of serviceSymbols) {
    const area = [...areas, ...places].find((a) => a.id === symbol.id);
    assert.ok(area);
    assertFits(area.geometry, symbol);
    assert.ok(svg.includes(`d="${symbolPaths[symbol.kind]}"`));
    assert.ok(svg.includes(`translate(${symbol.center.x - symbol.size / 2} ${symbol.center.y - symbol.size / 2}) scale(${symbol.size / 24})`));
  }
  const male = serviceSymbols.find((s) => s.kind === 'toilet-male');
  const female = serviceSymbols.find((s) => s.kind === 'toilet-female');
  assert.ok(male && female);
  assert.ok(male.center.x < female.center.x);
  assert.notEqual(symbolPaths[male.kind], symbolPaths[female.kind]);
  }
});

test('кабинет 23 выбирается отдельно от 24, подпись помещается в маленьком контуре', () => {
  const room = rooms.find((r) => r.number === '23');
  const hall = rooms.find((r) => r.number === '24');
  assert.ok(room && hall);
  const center = roomCenter(room);
  assert.ok(center.x > roomCenter(hall).x && center.y < roomCenter(hall).y);
  assert.equal(roomAtPoint(rooms, floor.id, center)?.id, room.id);
  assert.ok(roomNumberSize(room) > 0 && roomNumberSize(room) < 8);
  assert.equal(areas.some((a) => a.id === 'phil-f2-unknown-se'), false);
});

test('значки социологии имеют отступ от стен, включая вход и единственную лестницу 4 этажа', () => {
  for (const map of sociologyMaps) for (const symbol of map.symbols) {
    const shape = [...map.areas, ...map.places].find(s => s.id === symbol.id)!;
    assertFits(shape.geometry, symbol);
  }
  assert.equal(sociologyMaps[3].symbols.length, 1);
  assert.equal(sociologyMaps[3].symbols[0].kind, 'stairs');
});

test('значки всех дополнительных наборов и черновика не перекрывают границы фигур',()=>{
 const added=buildings.filter(b=>['vo22-unconfirmed','politics-smolny','international-smolny'].includes(b.building.id));
 for(const map of [...added.flatMap(b=>b.maps),...galernayaDraftMaps])for(const symbol of map.symbols){
  const shape=[...map.areas,...map.places].find(s=>s.id===symbol.id)!;
  assertFits(shape.geometry,symbol);
 }
});
