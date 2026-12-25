import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildings } from '../data/buildings.ts';
import { chemistryMaps, chemistryStairLinks } from '../data/chemistry-peterhof.ts';
import { corridorSegment } from './corridor.ts';
import { validateGraph, findRoomRoute } from './routing.ts';
import { findBuildingRoute } from './building-routing.ts';
import { searchRooms, exactRoomNumber } from './search.ts';

import { unlocatedMaps } from '../data/oriental-unlocated.ts';
import { roomCenter, roomAtPoint, containsPoint, roomNumberSize, placeNameSize, placeLabelLayout } from './map.ts';

const added = buildings.filter(b=>!['source-building','sociology-smolny'].includes(b.building.id));
const intakeJournal = new URL('../../map-sources/intake-2026-11-05.json', import.meta.url);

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

test('все новые оригиналы сохранены побайтово; исходные имена и происхождение записаны', {
  skip: existsSync(intakeJournal) ? false : 'Нет локального журнала первой партии исходников',
}, () => {
  const records=JSON.parse(readFileSync(intakeJournal,'utf8'));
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
    const obstacles=[...map.rooms.filter(r=>!r.walkable),...map.areas.filter(a=>!a.walkable),...map.places.filter(p=>p.kind!=='entrance' && !p.walkable)];
    for(const edge of map.graph.edges) {
      const gymApproach = edge.to==='approach:chemistry-peterhof-f2-blocked-sports-1'
        && ['approach:chemistry-peterhof-f2-a047','approach:chemistry-peterhof-f2-a062'].includes(edge.from);
      const blocked = obstacles.filter(s=>!gymApproach || ![edge.from,edge.to].includes(`approach:${s.id}`)).map(s=>s.geometry);
      if(map.courtyard.length)blocked.push(map.courtyard);
      assert.ok(corridorSegment(nodes.get(edge.from)!,nodes.get(edge.to)!,map.outlines[0],blocked,1.5),`${map.floor.id}: ${edge.from} → ${edge.to}`);
    }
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

test('химия: вход с Солнечной и обе лестницы над раздевалками ведут в спортзал',()=>{
  const [first,second] = chemistryMaps;
  const west = first.places.find(p=>p.id.endsWith('-entrance-west'))!;
  const south = first.places.find(p=>p.id.endsWith('-entrance'))!;
  const gym = second.places.find(p=>p.name==='Спортивный зал')!;
  const graphs = chemistryMaps.map(m=>m.graph);
  assert.equal(west.kind,'entrance');
  assert.ok(first.symbols.some(s=>s.id===west.id && s.kind==='entrance'));
  assert.ok(!first.areas.some(a=>a.kind==='stairs' && containsPoint(a.geometry,roomCenter(west))));
  assert.equal(findRoomRoute(first.graph,west.id,south.id).status,'found');
  assert.equal(findBuildingRoute(graphs,chemistryStairLinks.filter(s=>!s.id.includes('-gym-')),west.id,gym.id).status,'unavailable');
  for(const [id,entrance] of [['chemistry-stairs-gym-1',west],['chemistry-stairs-gym-2',south]] as const) {
    const link = chemistryStairLinks.find(s=>s.id===id)!;
    for(const [from,to] of [[entrance,gym],[gym,entrance]]) {
      const route = findBuildingRoute(graphs,[link],from.id,to.id);
      assert.ok(route.status==='found',id);
      assert.deepEqual(route.stairs.map(s=>s.linkId),[id]);
      const gymLeg = route.legs.find(leg=>leg.floorId===second.floor.id)!;
      const landing = second.areas.find(a=>a.id===link.to.stairId)!;
      assert.equal(landing.kind,'stairs');
      assert.ok(gymLeg.points.some(p=>containsPoint(landing.geometry,p)));
      assert.ok(gymLeg.points.some(p=>containsPoint(gym.geometry,p)));
    }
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
  const [first,second]=buildings.find(b=>b.building.id==='management-mikhailovka')!.maps;
  const room1215=exactRoomNumber(first.rooms,'1215')!;
  const kitchen=first.places.find(p=>p.id.endsWith('-kitchen'))!;
  assert.ok(containsPoint(room1215.geometry,{x:573,y:440}));
  assert.ok(!containsPoint(room1215.geometry,{x:573,y:477}));
  assert.deepEqual(kitchen.labelLines,['Холодильник','и микроволновка']);
  assert.ok(placeNameSize(kitchen,first.numberLabelSize)>placeNameSize({...kitchen,labelLines:undefined},first.numberLabelSize));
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

test('ВШМ: проходы между блоками ведут к обоим рядам кабинетов, подпись библиотеки вынесена за контур',()=>{
  const building=buildings.find(b=>b.building.id==='management-mikhailovka')!;
  const [first,second]=building.maps;
  const entrance=first.places.find(p=>p.kind==='entrance')!;
  const library=first.places.find(p=>p.kind==='library')!;
  assert.ok(placeLabelLayout(library,first.numberLabelSize).center.x>Math.max(...library.geometry.map(p=>p.x)));
  for(const r of first.rooms.filter(r=>['1305','1304','1310','1311'].includes(r.number))){
    assert.ok(roomNumberSize(r,first.numberLabelSize)>10,r.number);
  }
  const rooms=second.rooms.filter(r=>r.id.includes('-top-duplicate-')||r.id.includes('-bottom-duplicate-'));
  assert.equal(rooms.length,24);
  for(const room of rooms){
    assert.equal(findBuildingRoute(building.maps.map(m=>m.graph),building.stairLinks,entrance.id,room.id).status,'found',room.id);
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
  assert.deepEqual(buildings.find(b=>b.building.id==='decabristov16')!.building.departmentIds,[]);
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

test('10-я линия: «Феникс» подписан номером 56, вход в восточное крыло через второй этаж',()=>{
  const building=buildings.find(b=>b.building.id==='vo10-31-33')!;
  const first=building.maps[0];
  assert.equal(building.infoTitle,'Институт наук о Земле');
  assert.equal(exactRoomNumber(first.rooms,'56')?.name,'Феникс');
  const upperLevel=first.areas.find(area=>area.kind==='other-level')!;
  assert.equal(first.areaLabels['other-level'],undefined);
  assert.ok(containsPoint(upperLevel.geometry,{x:540,y:97}));
  assert.ok(containsPoint(upperLevel.geometry,{x:1037,y:53}));
  assert.ok(!containsPoint(upperLevel.geometry,roomCenter(exactRoomNumber(first.rooms,'56')!)));
  assert.ok(first.graph.nodes.every(node=>!containsPoint(upperLevel.geometry,node)));
  const entrance=first.places.find(p=>p.kind==='entrance')!;
  const target=exactRoomNumber(first.rooms,'174')!;
  const route=findBuildingRoute(building.maps.map(m=>m.graph),building.stairLinks,entrance.id,target.id);
  assert.ok(route.status==='found');
  assert.equal(route.stairs.at(-1)?.linkId,'vo10-stairs-1-2-east');
});

test('10-я линия: верхний ряд доступен со второго этажа, 98 — через 65.7',()=>{
  const vo=buildings.find(b=>b.building.id==='vo10-31-33')!;
  const [first,second,third]=vo.maps;
  const graphs=vo.maps.map(m=>m.graph);
  const entrance=first.places.find(p=>p.kind==='entrance')!;
  const upper=[...third.rooms.filter(r=>r.number.startsWith('97')||['412','52'].includes(r.number)),
    third.places.find(p=>p.name==='Open Space')!];
  assert.equal(upper.length,8);
  assert.ok(!third.areas.some(a=>a.id.endsWith('-stairs-upper')));
  for(const target of upper) for(const [from,to] of [[entrance,target],[target,entrance]]){
    const route=findBuildingRoute(graphs,vo.stairLinks,from.id,to.id);
    assert.ok(route.status==='found',target.id);
    assert.ok(route.stairs.some(s=>s.linkId==='vo10-stairs-2-3-north'));
  }
  const passage=exactRoomNumber(second.rooms,'65.7')!;
  const room98=exactRoomNumber(second.rooms,'98')!;
  const route=findBuildingRoute(graphs,vo.stairLinks,entrance.id,room98.id);
  assert.ok(route.status==='found');
  assert.ok(route.legs.some(leg=>leg.floorId===second.floor.id && leg.points.some(p=>containsPoint(passage.geometry,p))));
});

test('ВШМ: конференц-зал, библиотека и боковые галереи имеют отдельные подходы',()=>{
  const mg=buildings.find(b=>b.building.id==='management-mikhailovka')!;
  const first=mg.maps[0],entry=first.places.find(p=>p.kind==='entrance')!;
  const graphs=mg.maps.map(m=>m.graph);
  for(const [number,x,y] of [['1301',528,199],['009',392,213],['010',392,213],['1305',470,145],['1313',588,145]] as const){
    const room=exactRoomNumber(first.rooms,number)!;
    for(const [from,to] of [[entry,room],[room,entry]]){
      const route=findBuildingRoute(graphs,mg.stairLinks,from.id,to.id);
      assert.ok(route.status==='found',number);
      assert.ok(route.legs.some(leg=>leg.floorId===first.floor.id&&leg.points.some(p=>p.x===x&&p.y===y)),number);
    }
  }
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
  for(const map of [...added.flatMap(b=>b.maps),...unlocatedMaps])for(const shape of [...map.rooms,...map.areas,...map.places.filter(p=>p.kind!=='entrance' && !p.walkable)]) {
    for(const [i,a] of shape.geometry.entries()) {
      const b=shape.geometry[(i+1)%shape.geometry.length],middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      assert.ok(map.outlines.some(outline=>containsPoint(outline,middle)),shape.id);
    }
  }
});
