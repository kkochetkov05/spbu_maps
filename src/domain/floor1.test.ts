import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { floorMaps } from '../data/floor-maps.ts';
import { floor, outlines, rooms, places, areas } from '../data/philosophy-floor1.ts';
import { graph, obstacles, stairApproaches } from '../data/philosophy-floor1-routing.ts';
import { buildingStairLinks, firstFloorStairLinks } from '../data/philosophy-stairs.ts';
import { findRoomRoute, validateGraph } from './routing.ts';
import { findBuildingRoute } from './building-routing.ts';
import { containsPoint, destinationTitle, isEntrance, mapLabelSize, roomAtPoint, roomCenter } from './map.ts';
import { corridorSegment } from './corridor.ts';
import { ROUTE_CLEARANCE } from './approximate-graph.ts';
import { searchRooms, exactRoomNumber } from './search.ts';
import { fitImage, viewportToMap } from '../map/viewport.ts';

const destinations = [...rooms, ...places];
const entry = places.find(isEntrance)!;
const graphs = floorMaps.map((map) => map.graph);

test('первый этаж: три раздельных контура, 27 номеров, четыре названных помещения и отдельный вход', () => {
  assert.equal(outlines.length, 3);
  assert.equal(rooms.length, 27);
  assert.equal(places.filter((p) => !isEntrance(p)).length, 4);
  assert.equal(places.filter(isEntrance).length, 1);
  assert.equal(areas.filter((a) => a.kind === 'cloakroom').length, 2);
  assert.equal(rooms.some((room) => room.id === entry.id), false);
  const all = floorMaps.flatMap((map) => [...map.rooms, ...map.places, ...map.areas]);
  assert.equal(new Set(all.map((p) => p.id)).size, all.length);
  for (const shape of [...destinations, ...areas]) for (const p of shape.geometry) {
    assert.ok(p.x >= floor.viewBox.x && p.x <= floor.viewBox.x + floor.viewBox.width);
    assert.ok(p.y >= floor.viewBox.y && p.y <= floor.viewBox.y + floor.viewBox.height);
  }
  for (const p of [{ x: 200, y: 290 }, { x: 230, y: 120 }, { x: 250, y: 380 }]) {
    assert.equal(outlines.some((outline) => containsPoint(outline, p)), false);
    assert.equal(roomAtPoint(destinations, floor.id, p), undefined);
  }
});

test('повторяющиеся номера требуют выбора участка; вход и названия находятся без фиктивного номера', () => {
  for (const n of ['17', '19', '20', '22', '14']) {
    const matches = searchRooms(rooms, n).filter((room) => room.number === n);
    assert.equal(matches.length, 2, n);
    assert.ok(matches.every((room) => room.section));
    assert.equal(exactRoomNumber(rooms, n), undefined);
  }
  assert.equal(exactRoomNumber(destinations, '  ВХОД  ')?.id, entry.id);
  assert.equal(searchRooms(destinations, 'библиотека')[0].id, 'phil-f1-library');
  for (const place of places) assert.equal(exactRoomNumber(destinations, destinationTitle(place))?.id, place.id);
});

test('вход и названные помещения выбираются после масштаба/переноса; подписи внутри своих контуров', () => {
  for (const place of places) {
    const center = roomCenter(place);
    assert.equal(roomAtPoint(destinations, floor.id, center)?.id, place.id);
    if (!isEntrance(place)) {
      const size = mapLabelSize(place, place.name, 5.5), hw = place.name.length * size * 0.65 / 2;
      for (const dx of [-hw, hw]) for (const dy of [-size / 2, size / 2]) {
        assert.ok(containsPoint(place.geometry, place.labelRotation ? { x: center.x + dy, y: center.y - dx }
          : { x: center.x + dx, y: center.y + dy }), place.id);
      }
    }
  }
  for (const viewport of [{ width: 390, height: 660 }, { width: 760, height: 250 }]) {
    const image = fitImage(floor.viewBox, viewport);
    for (const scale of [1, 3, 8]) {
      const center = roomCenter(entry), transform = { scale, x: 40, y: -70 };
      const screen = {
        x: viewport.width / 2 + transform.x + ((center.x - floor.viewBox.x) * image.width / floor.viewBox.width - image.width / 2) * scale,
        y: viewport.height / 2 + transform.y + ((center.y - floor.viewBox.y) * image.height / floor.viewBox.height - image.height / 2) * scale,
      };
      assert.equal(roomAtPoint(destinations, floor.id, viewportToMap(screen, transform, image, viewport, floor.viewBox))?.id, entry.id);
    }
  }
});

test('каждое локальное ребро целиком внутри одного контура и проходит с запасом мимо стен', () => {
  assert.deepEqual(validateGraph(graph), []);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const edge of graph.edges) {
    assert.ok(outlines.some((outline) => corridorSegment(nodes.get(edge.from)!, nodes.get(edge.to)!, outline, obstacles, ROUTE_CLEARANCE)), `${edge.from} → ${edge.to}`);
  }
  assert.equal(stairApproaches.length, 4);
  assert.equal(firstFloorStairLinks.length, 4);
});

test('из входа достижимы размеченные помещения/верхние этажи, кроме неясного подхода к 27', () => {
  for (const destination of [...destinations, ...floorMaps[1].rooms, ...floorMaps[2].rooms]) {
    const result = findBuildingRoute(graphs, buildingStairLinks, entry.id, destination.id);
    assert.equal(result.status, destination.id === entry.id ? 'same-room' : destination.id === 'phil-f1-north-27' ? 'unavailable' : 'found', destination.id);
  }
  assert.deepEqual(findBuildingRoute(graphs, buildingStairLinks, entry.id, 'phil-f1-north-27'), { status: 'unavailable', reason: 'missing-entrance' });
  const allClosed = buildingStairLinks.map((link) => ({ ...link, enabled: !link.id.startsWith('stairs-1-2-') }));
  assert.equal(findBuildingRoute(graphs, allClosed, entry.id, floorMaps[1].rooms[0].id).status, 'unavailable');
});

test('разнесённые участки первого этажа соединяются через второй, без линии через разрыв листа', () => {
  assert.equal(findRoomRoute(graph, entry.id, 'phil-f1-library').status, 'unavailable');
  const result = findBuildingRoute(graphs, buildingStairLinks, entry.id, 'phil-f1-library');
  assert.equal(result.status, 'found');
  if (result.status === 'found') {
    assert.deepEqual(result.legs.map((leg) => leg.floorId), ['floor-1', 'floor-2', 'floor-1']);
    assert.equal(result.stairs.length, 2);
    assert.equal(result.legs.filter((leg) => leg.floorId === 'floor-1').length, 2);
  }
});

test('вход и названные помещения есть в контрольном SVG; источник остаётся неизменённым', () => {
  const svg = readFileSync(new URL('../../' + floor.resource, import.meta.url), 'utf8');
  for (const place of places) assert.ok(svg.includes(`id="${place.id}"`));
  assert.ok(svg.includes('>Вход</text>'));
  assert.equal(svg.includes('<image'), false);
});
