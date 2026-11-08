import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildings, departments, departmentBuildings } from '../data/buildings.ts';
import { sociologyMaps as maps, sociologyStairLinks as links } from '../data/sociology-smolny.ts';
import { sociologyDescriptions } from '../data/sociology-legend.ts';
import { destinationFloorIndex } from '../data/floor-maps.ts';
import { findBuildingRoute } from './building-routing.ts';
import { corridorSegment } from './corridor.ts';
import { containsPoint, roomAtPoint, roomCenter, roomNumberSize } from './map.ts';
import { findNarrowGaps } from './map-seams.ts';
import { exactRoomNumber, searchRooms } from './search.ts';
import { validateGraph } from './routing.ts';

const rooms = maps.flatMap(m => [...m.rooms, ...m.places]);
const graphs = maps.map(m => m.graph);
const entrance = maps[0].places[0].id;
const missingIds = ['sociology-smolny-f3-r323'];

test('исходный PDF неизменен; страницы и семантический каталог всех четырёх этажей поставляются локально', () => {
  const pdf = readFileSync(new URL('../../map-sources/sociology-smolny/Соцфак_карта Смольного.pdf', import.meta.url));
  assert.equal(createHash('sha256').update(pdf).digest('hex'), '1aed7837102b9ff2fdab182c2d263448b8dc8fe4b08e859bb080175c1eede3b5');
  assert.deepEqual(maps.map(m => m.rooms.length), [23,30,32,4]);
  assert.deepEqual(maps.map(m => m.floor.label), ['1 этаж','2 этаж','3 этаж','4 этаж']);
  const ids = buildings.flatMap(b=>b.maps.flatMap(m=>[m.floor.id,...m.rooms.map(r=>r.id),...m.places.map(p=>p.id),...m.areas.map(a=>a.id)]));
  assert.equal(new Set(ids).size, ids.length);
  for (const key of Object.keys(sociologyDescriptions)) assert.equal(rooms.filter(r=>r.id===key).length,1,key);
  for (const r of rooms) assert.match(r.id,/^[a-z0-9-]+$/);
  for (const [i,map] of maps.entries()) {
    const jpeg = readFileSync(new URL(`../../assets/maps/sociology-smolny/source-floor${i+1}.jpg`,import.meta.url));
    assert.equal(jpeg.readUInt16BE(),0xffd8);
    for (const r of [...map.rooms,...map.places]) {
      assert.equal(r.floorId,map.floor.id);
      assert.equal(r.source.verification,'image-only');
      assert.equal(destinationFloorIndex(r.id,maps),i);
      for (const p of r.geometry) {
        assert.ok(p.x>=map.floor.viewBox.x && p.x<=map.floor.viewBox.x+map.floor.viewBox.width);
        assert.ok(p.y>=map.floor.viewBox.y && p.y<=map.floor.viewBox.y+map.floor.viewBox.height);
      }
      if (r.number) {
        const center=roomCenter(r), size=roomNumberSize(r,map.numberLabelSize);
        assert.ok(size>0);
        for (const dx of [-1,1]) for (const dy of [-1,1]) {
          assert.ok(containsPoint(r.geometry,{x:center.x+dx*size*r.number.length*.325,y:center.y+dy*size/2}),r.id);
        }
      }
    }
    assert.deepEqual(findNarrowGaps(map.outlines,[],[...map.rooms,...map.areas.filter(a=>!a.walkable),...map.places.filter(p=>p.kind!=='entrance')]),[]);
  }
});

test('общие контуры и повторные 314 сохраняют семантику, буквенный номер ищется в обеих раскладках', () => {
  for (const query of ['101','103','334','336']) {
    const found=searchRooms(rooms,query);
    assert.equal(found.length,1);
    assert.ok(found[0].number?.includes('/'));
  }
  assert.equal(searchRooms(rooms,'314').length,2);
  assert.equal(exactRoomNumber(rooms,'314'),undefined);
  assert.deepEqual(searchRooms(rooms,'212a'),searchRooms(rooms,'212А'));
  assert.equal(searchRooms(rooms,'301a').length,1);
  assert.equal(searchRooms(rooms,'305a').length,1);
  assert.equal(searchRooms(rooms,'социальная клиника')[0].number,'218');
  assert.equal(searchRooms(rooms,'кафедра сравнительной')[0].number,'325');
  assert.equal(searchRooms(rooms,'кафедра экономической')[0].number,'202');
  assert.equal(exactRoomNumber(rooms,'Вход')?.id,entrance);
  assert.equal(searchRooms(rooms,'гардероб')[0].id,'sociology-smolny-f1-cloakroom');
  assert.equal(maps[3].areas.filter(a=>a.kind==='stairs').length,1);
});

test('каждое ребро социологии безопасно; недоступные подходы перечислены явно, остальные достижимы от входа', () => {
  const missing: string[]=[];
  for (const map of maps) {
    assert.deepEqual(validateGraph(map.graph),[]);
    const nodes=new Map(map.graph.nodes.map(n=>[n.id,n]));
    const obstacles=[...map.rooms,...map.areas.filter(a=>!a.walkable),...map.places.filter(p=>p.kind!=='entrance')].map(r=>r.geometry);
    for(const edge of map.graph.edges) assert.ok(corridorSegment(nodes.get(edge.from)!,nodes.get(edge.to)!,map.outlines[0],obstacles,1.5),`${map.floor.id} ${edge.from} → ${edge.to}`);
    for(const r of [...map.rooms,...map.places]) {
      const route=findBuildingRoute(graphs,links,entrance,r.id);
      if (!map.graph.entrances.some(e=>e.roomId===r.id)) {
        missing.push(r.id); assert.equal(route.status,'unavailable');
      } else assert.equal(route.status,r.id===entrance?'same-room':'found',r.id);
    }
  }
  assert.deepEqual(missing.sort(),missingIds.toSorted());
});

test('каждая предварительная пара лестниц работает в обе стороны; 4 этаж связан только северо-восточной', () => {
  assert.equal(links.length,9);
  for (const link of links) {
    const pair = maps.filter(m=>m.floor.id===link.from.floorId || m.floor.id===link.to.floorId);
    const from=pair[0].rooms.find(r=>pair[0].graph.entrances.some(e=>e.roomId===r.id))!;
    const to=pair[1].rooms.find(r=>pair[1].graph.entrances.some(e=>e.roomId===r.id))!;
    for(const [a,b] of [[from.id,to.id],[to.id,from.id]]) {
      const result=findBuildingRoute(pair.map(m=>m.graph),[link],a,b);
      assert.equal(result.status,'found',link.id);
      if(result.status==='found') {assert.equal(result.stairs.length,1); assert.equal(result.stairs[0].linkId,link.id);}
    }
  }
  const goal=maps[3].rooms[3].id;
  for(const [a,b] of [[entrance,goal],[goal,entrance]]) {
    const result=findBuildingRoute(graphs,links,a,b);
    assert.equal(result.status,'found');
    if(result.status==='found') {
      assert.equal(result.stairs.length,3);
      const point = a===entrance ? result.legs[0].points[0] : result.legs.at(-1)!.points.at(-1)!;
      assert.deepEqual(point,roomCenter(maps[0].places[0]));
    }
    assert.equal(findBuildingRoute(graphs,links.map(l=>({...l,enabled:false})),a,b).status,'unavailable');
  }
});

test('реестр разделяет подразделения и здания, поиск/граф не смешивают одноимённые помещения', () => {
  assert.ok(departments.some(d=>d.id==='sociology'));
  assert.ok(departments.some(d=>d.id==='philosophy'));
  for(const d of departments) assert.equal(departmentBuildings(d.id).length,1);
  assert.deepEqual(departmentBuildings('unknown'),[]);
  const philosophy=buildings[0];
  const philRooms=philosophy.maps.flatMap(m=>[...m.rooms,...m.places]);
  const philEntrance=searchRooms(philRooms,'Вход')[0];
  assert.ok(philEntrance);
  assert.notEqual(philEntrance.id,entrance);
  assert.equal(searchRooms(philRooms,'212a').length,0);
  assert.equal(searchRooms(rooms,'80').length,0);
  assert.equal(destinationFloorIndex(philEntrance.id,maps),-1);
  assert.equal(findBuildingRoute(graphs,links,philEntrance.id,maps[3].rooms[0].id).status,'unavailable');
  assert.equal(findBuildingRoute(philosophy.maps.map(m=>m.graph),philosophy.stairLinks,entrance,philRooms[0].id).status,'unavailable');
  // Один номер есть в обоих реальных наборах: совпадение не связывает их ID.
  const common=maps[0].rooms.find(r=>philRooms.some(p=>p.number===r.number))!;
  assert.ok(common);
  assert.ok(searchRooms(philRooms,common.number).every(r=>r.floorId.startsWith('floor-')));
  assert.ok(searchRooms(rooms,common.number).every(r=>r.floorId.startsWith('sociology-')));
});

test('уточнённые проходы у 313, под 337 и у столовой открыты, техническое помещение справа от 326 закрыто', () => {
  const third=maps[2];
  const obstacles=third.areas.filter(a=>!a.walkable);
  assert.ok(!obstacles.some(a=>containsPoint(a.geometry,{x:120,y:235})));
  assert.ok(![...third.rooms,...obstacles].some(a=>containsPoint(a.geometry,{x:90,y:439.5})));
  const combined=third.rooms.find(r=>r.number==='334/336')!;
  assert.ok(containsPoint(combined.geometry,{x:45,y:439.5}));
  assert.equal(containsPoint(combined.geometry,{x:90,y:439.5}),false);
  const technical=obstacles.find(a=>a.id==='sociology-smolny-f3-unknown-east')!;
  assert.ok(technical && containsPoint(technical.geometry,{x:530,y:300}));
  assert.equal(third.rooms.some(r=>containsPoint(r.geometry,{x:530,y:300})),false);
  const svg=readFileSync(new URL('../../'+third.floor.resource,import.meta.url),'utf8');
  assert.ok(svg.includes(`<g id="${technical.id}"><polygon`));
  const second=maps[1];
  assert.ok(!second.areas.some(a=>containsPoint(a.geometry,{x:788,y:65})));
  assert.ok(second.graph.nodes.some(n=>n.x===788 && n.y===65));
});

test('лестничная площадка социологии допускает доступ к примыкающему кабинету и сохраняет переходы', () => {
  for (const [floorIndex,number] of [[0,'142'],[1,'201'],[1,'202'],[2,'311'],[2,'302'],[2,'301']] as const) {
    const map=maps[floorIndex], room=map.rooms.find(r=>r.number===number)!;
    for (const [from,to] of [[entrance,room.id],[room.id,entrance]]) {
      const result=findBuildingRoute(graphs,links,from,to);
      assert.equal(result.status,'found',number);
      if(result.status==='found') {
        assert.ok(result.legs.some(leg=>leg.floorId===map.floor.id && leg.points.some(p=>map.areas.some(a=>a.kind==='stairs' && a.walkable && containsPoint(a.geometry,p)))),number);
      }
    }
  }
  for(const map of maps) for(const stair of map.areas.filter(a=>a.kind==='stairs')) {
    assert.equal(stair.walkable,true);
    const svg=readFileSync(new URL('../../'+map.floor.resource,import.meta.url),'utf8');
    assert.equal(svg.slice(svg.indexOf(`<g id="${stair.id}">`)).split('</g>')[0].includes('<polygon'),false);
  }
  assert.ok(buildings[0].maps.every(m=>m.areas.filter(a=>a.kind==='stairs').every(a=>!a.walkable)));
});


test('нижняя часть под 100 принадлежит тому же кабинету, а площадка слева остаётся проходом', () => {
  const map=maps[0], room=map.rooms.find(r=>r.number==='100')!;
  assert.equal(room.id,'sociology-smolny-f1-r100');
  for(const point of [{x:199.75,y:415.5},{x:240,y:470},{x:220,y:433.5},{x:220,y:434.5}]) {
    assert.equal(roomAtPoint(map.rooms,map.floor.id,point)?.id,room.id);
  }
  assert.equal(containsPoint(room.geometry,{x:180,y:470}),false);
  assert.ok(map.areas.some(a=>a.kind==='stairs' && a.walkable && containsPoint(a.geometry,{x:180,y:470})));
  assert.equal(map.areas.some(a=>a.id==='sociology-smolny-f1-unknown-south'),false);
  assert.equal(map.places.some(p=>containsPoint(p.geometry,{x:240,y:470})),false);
  for(const [from,to] of [[entrance,room.id],[room.id,entrance]]) {
    assert.equal(findBuildingRoute(graphs,links,from,to).status,'found');
  }
});
