import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildings } from '../data/buildings.ts';
import { chemistryMaps, chemistryStairLinks } from '../data/chemistry-peterhof.ts';
import { corridorSegment } from './corridor.ts';
import { validateGraph, findRoomRoute } from './routing.ts';
import { findBuildingRoute } from './building-routing.ts';
import { searchRooms, exactRoomNumber } from './search.ts';

import { unlocatedMaps } from '../data/oriental-unlocated.ts';
import { roomCenter, roomAtPoint, containsPoint, roomNumberSize, placeNameSize } from './map.ts';

const added = buildings.filter(b=>!['source-building','sociology-smolny'].includes(b.building.id));

test('вход на оси коридора не разрывает маршрут между крыльями ФМО',()=>{
  const building=buildings.find(b=>b.building.id==='international-smolny')!;
  const start=building.maps[2].rooms.find(r=>r.number==='310–311')!;
  const end=building.maps[0].rooms.find(r=>r.number==='150–152')!;
  for(const [from,to] of [[start,end],[end,start]]) {
    const route=findBuildingRoute(building.maps.map(m=>m.graph),building.stairLinks,from.id,to.id);
    assert.equal(route.status,'found');
    if(route.status==='found')assert.equal(route.stairs.length,2);
  }
});

test('все новые оригиналы сохранены побайтово; исходные имена и происхождение записаны',()=>{
  const records=JSON.parse(readFileSync(new URL('../../map-sources/intake-2026-11-05.json',import.meta.url),'utf8'));
  assert.equal(records.length,10);
  for(const record of records) {
    const bytes=readFileSync(new URL('../../map-sources/'+record.path,import.meta.url));
    assert.equal(bytes.length,record.bytes,record.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256,record.path);
    assert.ok(record.originalPath && record.receivedFrom);
  }
});

test('новые графы не пересекают комнаты, служебные области и фасады; назначения изолированы по зданиям',()=>{
  for(const entry of added) for(const map of entry.maps) {
    assert.deepEqual(validateGraph(map.graph),[]);
    assert.equal(map.floor.buildingId,entry.building.id);
    const nodes=new Map(map.graph.nodes.map(n=>[n.id,n]));
    const obstacles=[...map.rooms,...map.areas.filter(a=>!a.walkable),...map.places.filter(p=>p.kind!=='entrance')].map(s=>s.geometry);
    if(map.courtyard.length)obstacles.push(map.courtyard);
    for(const edge of map.graph.edges) assert.ok(corridorSegment(nodes.get(edge.from)!,nodes.get(edge.to)!,map.outlines[0],obstacles,1.5),`${map.floor.id}: ${edge.from} → ${edge.to}`);
    const local=new Set([...map.rooms,...map.places,...map.areas.filter(a=>a.kind==='stairs')].map(r=>r.id));
    for(const e of map.graph.entrances)assert.ok(local.has(e.roomId),e.roomId);
    for(const destination of [...map.rooms,...map.places]) {
      assert.equal(destination.floorId,map.floor.id);
      assert.equal(destination.source.verification,'image-only');
      assert.ok(destination.id.startsWith(map.floor.id+'-'));
      assert.equal(findBuildingRoute(buildings[0].maps.map(m=>m.graph),buildings[0].stairLinks,buildings[0].maps[0].rooms[0].id,destination.id).status,'unavailable');
    }
  }
});

test('химия: все четыре этажа, групповые номера и оба 3231 сохранены; диапазоны не превращены в комнаты',()=>{
  assert.deepEqual(chemistryMaps.map(m=>m.rooms.length),[54,67,44,45]);
  for(const map of chemistryMaps.slice(0,2)) {
    assert.ok(map.areas.some(a=>a.kind==='hall' && a.walkable && containsPoint(a.geometry,{x:670,y:230})));
    assert.ok(containsPoint(map.courtyard,{x:680,y:350}));
  }
  const sports=chemistryMaps[1].places.find(p=>p.name==='Спортивный зал')!;
  assert.ok(sports && containsPoint(sports.geometry,{x:550,y:300}));
  assert.equal(chemistryMaps[1].graph.entrances.some(e=>e.roomId===sports.id),false);
  const all=chemistryMaps.flatMap(m=>[...m.rooms,...m.places]);
  assert.equal(searchRooms(chemistryMaps[2].rooms,'3231').length,2);
  assert.equal(exactRoomNumber(chemistryMaps[2].rooms,'3231'),undefined);
  for(const number of ['1161','1163','1165','1169','1173','1175']) {
    assert.ok(searchRooms(all,number).some(r=>r.number==='1161/1163/1165/1169/1173/1175'));
  }
  assert.equal(all.some(r=>r.number==='1167'),false);
  const entry=chemistryMaps[0].places.find(p=>p.kind==='entrance')!;
  const target=searchRooms(chemistryMaps[3].rooms,'4231')[0];
  for(const [a,b] of [[entry.id,target.id],[target.id,entry.id]]) {
    assert.equal(findBuildingRoute(chemistryMaps.map(m=>m.graph),chemistryStairLinks,a,b).status,'found');
    assert.equal(findBuildingRoute(chemistryMaps.map(m=>m.graph),[],a,b).status,'unavailable');
  }
});

test('подписанные WC и гардеробы имеют значки; двор ПМ-ПУ не выглядит помещением',()=>{
  for(const building of buildings)for(const map of building.maps)for(const place of map.places) {
    const kind=place.name==='Туалет'?'toilet':place.name.startsWith('Гардероб')?'cloakroom':null;
    if(kind)assert.ok(map.symbols.some(symbol=>symbol.id===place.id && symbol.kind===kind),place.id);
  }
  const map=buildings.find(b=>b.building.id==='pmpu-peterhof')!.maps[0];
  const point={x:580,y:75};
  assert.ok(containsPoint(map.courtyard,point));
  assert.equal(map.areas.some(area=>containsPoint(area.geometry,point)),false);
  const second=buildings.find(b=>b.building.id==='management-mikhailovka')!.maps[1];
  const narrow=second.rooms.filter(room=>room.id.includes('-left-inner-')||room.id.includes('-right-inner-s-'));
  assert.equal(narrow.length,12);
  for(const room of narrow) {
    assert.equal(room.labelRotation,-90);
    assert.ok(roomNumberSize(room,second.numberLabelSize)>10,room.id);
  }
  const library=buildings.find(b=>b.building.id==='vo22-unconfirmed')!.maps[2];
  const reading=library.places.filter(place=>place.name==='Читательский зал');
  assert.equal(reading.length,3);
  for(const query of ['Читательский зал','Читальный зал']) {
    assert.deepEqual(searchRooms(library.places,query).map(place=>place.id).sort(),reading.map(place=>place.id).sort());
  }
  for(const key of ['reading-corner','computer']) {
    const place=library.places.find(place=>place.id.endsWith('-'+key))!;
    assert.equal(place.labelRotation,-90);
    assert.ok(placeNameSize(place,library.numberLabelSize)>10,place.id);
  }
});

test('химия: нейтральные WC, полосатые лестницы и подписи всех номеров внутри стен',()=>{
  for(const map of chemistryMaps) {
    for(const place of map.places.filter(p=>p.name==='Туалет')) {
      assert.equal(place.kind,'toilet');
      assert.ok(map.symbols.some(s=>s.id===place.id && s.kind==='toilet'));
    }
    for(const point of [{x:511.5,y:432},{x:741.75,y:193.75},{x:741.5,y:267.25},{x:79,y:394.25}]) {
      assert.ok(map.areas.some(a=>a.kind==='stairs' && containsPoint(a.geometry,point)));
    }
    for(const room of map.rooms) {
      const center=roomCenter(room),size=roomNumberSize(room,map.numberLabelSize);
      assert.ok(size>0 && size<=6,room.id);
      // Проверяем все края текста, в том числе выемку 313 и смещённые 3116/3124.
      const hw=size*room.number.length*.325,hh=size/2;
      for(let i=0;i<=20;i++) for(const [dx,dy] of [[-hw+2*hw*i/20,-hh],[-hw+2*hw*i/20,hh],[-hw,-hh+2*hh*i/20],[hw,-hh+2*hh*i/20]]) {
        const p=room.labelRotation?{x:center.x+dy,y:center.y-dx}:{x:center.x+dx,y:center.y+dy};
        assert.ok(containsPoint(room.geometry,p),room.id);
      }
    }
  }
});

test('каждая новая пара лестниц существует и проходима в обе стороны только при включённом переходе',()=>{
  for(const entry of added) for(const link of entry.stairLinks) {
    const pair=entry.maps.filter(m=>[link.from.floorId,link.to.floorId].includes(m.floor.id));
    assert.equal(pair.length,2);
    for(const landing of [link.from,link.to]) {
      const map=pair.find(m=>m.floor.id===landing.floorId)!;
      assert.ok(map.areas.some(a=>a.id===landing.stairId && a.kind==='stairs'));
      assert.ok(map.graph.entrances.some(e=>e.roomId===landing.stairId));
    }
    const ends=[link.from,link.to].map(l=>{
      const m=pair.find(m=>m.floor.id===l.floorId)!;
      const room=[...m.rooms,...m.places].find(r=>findRoomRoute(m.graph,r.id,l.stairId).status==='found');
      assert.ok(room,link.id); return room.id;
    });
    for(const [a,b] of [[ends[0],ends[1]],[ends[1],ends[0]]]) {
      assert.equal(findBuildingRoute(pair.map(m=>m.graph),[link],a,b).status,'found',link.id);
      assert.equal(findBuildingRoute(pair.map(m=>m.graph),[{...link,enabled:false}],a,b).status,'unavailable');
    }
  }
});


test('адресные здания не получают выдуманный факультет; ВШМ использует два уровня, не номер PDF-страницы',()=>{
  assert.equal(added.length,8);
  for(const id of ['decabristov16','vo10-31-33']) assert.deepEqual(buildings.find(b=>b.building.id===id)!.building.departmentIds,[]);
  assert.deepEqual(buildings.find(b=>b.building.id==='management-mikhailovka')!.maps.map(m=>m.floor.label),['1 этаж','2 этаж']);
  const management=buildings.find(b=>b.building.id==='management-mikhailovka')!;
  const repeats=searchRooms(management.maps[1].rooms,'2203');
  assert.equal(repeats.length,2);
  assert.equal(new Set(repeats.map(r=>r.section)).size,2);
  const pmpu=buildings.find(b=>b.building.id==='pmpu-peterhof')!;
  assert.equal(searchRooms(pmpu.maps[2].rooms,'304').length,2);
  assert.equal(exactRoomNumber(pmpu.maps[2].rooms,'304'),undefined);
  assert.ok(searchRooms(pmpu.maps[3].rooms,'457').some(r=>r.number==='457'));
  assert.ok(searchRooms(pmpu.maps[3].rooms,'427/1').some(r=>r.number==='427/1'));
});

test('переход между 3–4 на 10-й линии и библиотечный зал ВШМ видны/ищутся без выдуманного маршрута',()=>{
  const vo=buildings.find(b=>b.building.id==='vo10-31-33')!,third=vo.maps[2];
  for(const key of ['r412','r52','openspace']) {
    const target=[...third.rooms,...third.places].find(r=>r.id.endsWith('-'+key))!;
    assert.ok(target);
    assert.equal(third.graph.entrances.some(e=>e.roomId===target.id),false);
    assert.equal(findBuildingRoute(vo.maps.map(m=>m.graph),vo.stairLinks,vo.maps[0].places.find(p=>p.kind==='entrance')!.id,target.id).status,'unavailable');
  }
  const mg=buildings.find(b=>b.building.id==='management-mikhailovka')!;
  const hall=searchRooms(mg.maps[0].rooms,'1301')[0];
  assert.ok(hall);
  assert.equal(mg.maps[0].graph.entrances.some(e=>e.roomId===hall.id),false);
});

test('неидентифицированные листы остаются зональными черновиками вне реестра, без комнат из диапазонов',()=>{
  assert.equal(buildings.some(b=>b.building.id==='oriental-unlocated'),false);
  assert.deepEqual(unlocatedMaps.map(m=>m.floor.label),['0–1 этаж','2 этаж','3 этаж','4 этаж']);
  for(const map of unlocatedMaps) {
    assert.equal(map.rooms.length,0);
    assert.equal(map.graph.nodes.length,0);
    assert.deepEqual(validateGraph(map.graph),[]);
    for(const p of map.places)assert.ok(containsPoint(p.geometry,roomCenter(p)),p.id);
    const svg=readFileSync(new URL('../../'+map.floor.resource,import.meta.url),'utf8');
    assert.ok(!svg.includes('<image'));
    assert.ok(svg.includes(map.floorPath));
  }
});

test('все новые назначения имеют различимые ID, точку выбора и явно записанные источники',()=>{
  const ids=buildings.flatMap(b=>b.maps.flatMap(m=>[m.floor.id,...m.rooms.map(r=>r.id),...m.places.map(p=>p.id),...m.areas.map(a=>a.id)]));
  assert.equal(ids.length,new Set(ids).size);
  for(const entry of added)for(const map of entry.maps)for(const d of [...map.rooms,...map.places]) {
    assert.match(d.id,/^[a-z0-9-]+$/);
    assert.equal(d.source.checkedAt,'2026-11-05');
    assert.ok(d.source.file);
    assert.equal(roomAtPoint([...map.rooms,...map.places],map.floor.id,roomCenter(d))?.id,d.id);
    for(const p of d.geometry)assert.ok(p.x>=map.floor.viewBox.x && p.x<=map.floor.viewBox.x+map.floor.viewBox.width && p.y>=map.floor.viewBox.y && p.y<=map.floor.viewBox.y+map.floor.viewBox.height);
  }
});


test('рёбра контуров не срезают выемки фасада: проверяются и середины, а не только углы',()=>{
  for(const map of [...added.flatMap(b=>b.maps),...unlocatedMaps])for(const shape of [...map.rooms,...map.areas,...map.places.filter(p=>p.kind!=='entrance')]) {
    for(const [i,a] of shape.geometry.entries()) {
      const b=shape.geometry[(i+1)%shape.geometry.length],middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      assert.ok(map.outlines.some(outline=>containsPoint(outline,middle)),shape.id);
    }
  }
});
