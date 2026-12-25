import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildings } from '../data/buildings.ts';
import { galernayaDraftMaps } from '../data/galernaya-unconfirmed.ts';
import { politicsMaps } from '../data/politics-smolny.ts';
import { internationalMaps } from '../data/international-smolny.ts';
import { vo22Maps, vo22StairLinks } from '../data/vo22-unconfirmed.ts';
import { exactRoomNumber, searchRooms } from './search.ts';
import { containsPoint, roomCenter, roomNumberSize } from './map.ts';
import { findBuildingRoute } from './building-routing.ts';
import { symbolPaths } from '../map/symbols.ts';

const intakeJournal = new URL('../../map-sources/intake-additional-2026-11-05.json', import.meta.url);

test('дополнительные 15 JPG неизменны, исходные имена сохранены', {
 skip: existsSync(intakeJournal) ? false : 'Нет локального журнала второй партии исходников',
}, () => {
 const records=JSON.parse(readFileSync(intakeJournal,'utf8'));
 assert.equal(records.length,15);
 assert.equal(new Set(records.map((r:{path:string})=>r.path)).size,15);
 for(const r of records){
  const bytes=readFileSync(new URL('../../map-sources/'+r.path,import.meta.url));
  assert.equal(bytes.length,r.bytes,r.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256,r.path);
  assert.ok(r.originalPath.startsWith('map-sources/new/'));assert.ok(r.receivedFrom);
  assert.ok(readFileSync(new URL('../../assets/maps/'+r.path,import.meta.url)).length>0);
 }
 assert.equal(records.filter((r:{path:string})=>r.path.startsWith('oriental-unlocated/')).length,4);
});

test('неидентифицированные схемы отсутствуют в реестре зданий',()=>{
 assert.equal(buildings.some(b=>['philology-unlocated','galernaya-unconfirmed'].includes(b.building.id)),false);
});

test('Смольный: три подъезда не смешаны, источник каждого из новых факультетов содержит свой адрес',()=>{
 const entries=['politics-smolny','international-smolny','sociology-smolny'].map(id=>buildings.find(b=>b.building.id===id)!);
 assert.deepEqual(entries.map(b=>b.maps.length),[3,3,4]);
 for(const [i,b] of entries.entries())assert.ok(b.address!.includes(`${i+7}-й подъезд`));
 const ids=entries.flatMap(b=>b.maps.flatMap(m=>m.rooms.map(r=>r.id)));
 assert.equal(new Set(ids).size,ids.length);
});

test('международные отношения: общие контуры ищутся по отдельным номерам; 314 и пустые фигуры не выдуманы',()=>{
 const first=internationalMaps[0].rooms,third=internationalMaps[2].rooms;
 for(const q of ['150','151','152'])assert.ok(searchRooms(first,q).some(r=>r.number==='150–152'));
 for(const q of ['128','130','132'])assert.ok(searchRooms(first,q).some(r=>r.number===q));
 for(const q of ['310','311'])assert.ok(searchRooms(third,q).some(r=>r.number==='310–311'));
 assert.equal(searchRooms(third,'314').length,0);
 assert.ok(internationalMaps.every(m=>m.areas.some(a=>a.kind==='stairs' && a.walkable)));
});

test('политология: номера только по уверенным стрелкам, условный 132 не получает прохода через восточный выступ',()=>{
 assert.deepEqual(politicsMaps.map(m=>m.rooms.map(r=>r.number)),[['114А','132'],['206','210','213','218'],['310','316']]);
 assert.equal(exactRoomNumber(politicsMaps[0].rooms,'114A')?.number,'114А');
 const target=politicsMaps[0].rooms.find(r=>r.number==='132')!;
 assert.equal(politicsMaps[0].graph.entrances.some(e=>e.roomId===target.id),false);
 assert.ok(politicsMaps[2].areas.some(a=>a.id.endsWith('-unknown-central')));
});

test('22-я линия: юридический факультет, лестница в цоколь и атриум вне маршрутов',()=>{
 const entry=buildings.find(b=>b.building.id==='vo22-unconfirmed')!;
 assert.deepEqual(entry.building.departmentIds,['law']);assert.equal(entry.infoTitle,'Юридический факультет');
 assert.deepEqual(vo22Maps.map(m=>m.floor.label),['1 этаж','2 этаж','3 этаж','4 этаж','5 этаж','Цокольный этаж']);
 for(const [index,m] of vo22Maps.slice(0,5).entries()){
  const [west,stepStart,stepTop,east]=m.courtyard;
  assert.equal(m.courtyard.length,6);assert.equal((m.floorPath.match(/M /g)??[]).length,2);
  const y=(stepStart.y+stepTop.y)/2;
  assert.ok(containsPoint(m.courtyard,{x:(stepTop.x+east.x)/2,y}));
  assert.ok(!containsPoint(m.courtyard,{x:(west.x+stepStart.x)/2,y}));
  for(const node of m.graph.nodes)assert.equal(containsPoint(m.courtyard,node),false);
  for(const wc of m.areas.filter(a=>a.kind.startsWith('toilet'))){
   const facade=index===0?343:wc.kind==='toilet-female'?149:1109;
   // Туалеты первого этажа образуют одну примыкающую к фасаду группу.
   if(index!==0 || wc.kind==='toilet-male')assert.equal(wc.geometry.filter(p=>p.x===facade).length,2);
  }
 }
 const first=vo22Maps[0], basement=vo22Maps[5];
 const room10=first.rooms.find(r=>r.number==='10')!;
 const subscription=basement.places.find(p=>p.id.endsWith('-subscription'))!;
 const entrance=vo22Maps[0].places.find(p=>p.kind==='entrance')!;
 const graphs=vo22Maps.map(m=>m.graph);
 for(const [from,to] of [[room10,subscription],[subscription,room10]]){
  const route=findBuildingRoute(graphs,vo22StairLinks,from.id,to.id);
  assert.ok(route.status==='found');
  assert.deepEqual(route.stairs.map(step=>step.linkId),['vo22-unconfirmed-stairs-1-basement']);
  assert.ok(route.legs.some(leg=>leg.floorId===basement.floor.id && leg.points.length>2));
 }
 for(const [i,map] of vo22Maps.slice(1,5).entries()){
  const target=map.rooms.find(r=>r.number===String(67-i))!;
  const stairs=map.areas.find(a=>a.id.endsWith('-stairs-north'))!;
  assert.ok(stairs.walkable);
  for(const [from,to] of [[entrance,target],[target,entrance]]){
   const route=findBuildingRoute(graphs,vo22StairLinks,from.id,to.id);
   assert.ok(route.status==='found',target.number);
   assert.ok(route.legs.some(leg=>leg.floorId===map.floor.id && leg.points.some(p=>containsPoint(stairs.geometry,p))));
  }
 }
});

test('22-я линия: маршруты проходят через коридоры библиотеки и зал 6',()=>{
 const library=vo22Maps[2], fifth=vo22Maps[4];
 const graphs=vo22Maps.map(m=>m.graph);
 const east=library.places.find(p=>p.id.endsWith('-reading-corner'))!;
 const south=library.places.find(p=>p.id.endsWith('-reading-main'))!;
 const cabinet66=library.rooms.find(r=>r.number==='66')!;
 const hall6=fifth.places.find(p=>p.id.endsWith('-hall6'))!;
 assert.ok(east.walkable && south.walkable && hall6.walkable);
 for(const key of ['reading-south','old-books','storage','computer','stairs-west','stairs-east']){
  const destination=`${library.floor.id}-${key}`;
  for(const [from,to] of [[cabinet66.id,destination],[destination,cabinet66.id]]){
   const route=findBuildingRoute(graphs,vo22StairLinks,from,to);
   assert.ok(route.status==='found',key);
   assert.equal(route.stairs.length,0);
   const {points}=route.legs[0];
   assert.ok(points.some(p=>containsPoint(east.geometry,p)),key);
   if(key!=='computer')assert.ok(points.some(p=>containsPoint(south.geometry,p)),key);
  }
 }
 const cabinet64=fifth.rooms.find(r=>r.number==='64')!;
 const cabinet53=fifth.rooms.find(r=>r.number==='53')!;
 const route=findBuildingRoute(graphs,vo22StairLinks,cabinet64.id,cabinet53.id);
 assert.ok(route.status==='found');
 assert.equal(route.stairs.length,0);
 assert.ok(route.legs[0].points.some(p=>containsPoint(hall6.geometry,p)));
});

test('цветной внутренний набор: этаж не выводится из номера, 202а и легенда сохранены; третьи фрагменты не склеены',()=>{
 assert.deepEqual(galernayaDraftMaps.map(m=>m.rooms.length),[33,53,6]);
 assert.equal(exactRoomNumber(galernayaDraftMaps[0].rooms,'304')?.number,'304');
 assert.equal(exactRoomNumber(galernayaDraftMaps[1].rooms,'202a')?.number,'202а');
 assert.ok(searchRooms(galernayaDraftMaps[1].rooms,'Системный администратор').some(r=>r.number==='341'));
 assert.equal(galernayaDraftMaps[2].outlines.length,2);
 for(const m of galernayaDraftMaps){assert.equal(m.graph.edges.length,0);assert.equal(m.graph.entrances.length,0);}
});

test('WC без указанного пола получает собственную нейтральную пиктограмму',()=>{
 assert.ok(symbolPaths.toilet);
 const maps=[...politicsMaps,...internationalMaps,...galernayaDraftMaps];
 const wc=maps.flatMap(m=>m.areas.filter(a=>a.kind==='toilet').map(a=>({a,m})));
 assert.ok(wc.length>0);
 for(const {a,m} of wc)assert.ok(m.symbols.some(s=>s.id===a.id && s.kind==='toilet'));
});

test('подписи новых номеров остаются внутри своих контуров, включая общие и Г-образные помещения',()=>{
 for(const m of [...vo22Maps,...politicsMaps,...internationalMaps,...galernayaDraftMaps])for(const r of m.rooms){
  const center=roomCenter(r),size=roomNumberSize(r,m.numberLabelSize);
  assert.ok(size>0,r.id);
  for(const dx of [-1,1])for(const dy of [-1,1])assert.ok(containsPoint(r.geometry,{x:center.x+dx*size*r.number.length*.325,y:center.y+dy*size/2}),r.id);
 }
});

test('новые здания: полные межэтажные пути в обе стороны, все закрытые лестницы исключают переход',()=>{
 for(const [id,number] of [['vo22-unconfirmed','64'],['politics-smolny','316'],['international-smolny','325']]){
  const b=buildings.find(b=>b.building.id===id)!;
  const from=b.maps.flatMap(m=>m.places).find(p=>p.kind==='entrance')!;
  const to=b.maps.flatMap(m=>m.rooms).find(r=>r.number===number)!;
  for(const [a,z] of [[from.id,to.id],[to.id,from.id]]){
   const result=findBuildingRoute(b.maps.map(m=>m.graph),b.stairLinks,a,z);
   assert.equal(result.status,'found',id);
   if(result.status==='found')assert.ok(result.legs.length>=3,id);
   assert.equal(findBuildingRoute(b.maps.map(m=>m.graph),b.stairLinks.map(l=>({...l,enabled:false})),a,z).status,'unavailable',id);
  }
 }
});
