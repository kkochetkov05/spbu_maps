import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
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

test('дополнительные 15 JPG неизменны, исходные имена сохранены, альтернативные листы не создают дубликат здания',()=>{
 const records=JSON.parse(readFileSync(new URL('../../map-sources/intake-additional-2026-11-05.json',import.meta.url),'utf8'));
 assert.equal(records.length,15);
 assert.equal(new Set(records.map((r:{path:string})=>r.path)).size,15);
 for(const r of records){
  const bytes=readFileSync(new URL('../../map-sources/'+r.path,import.meta.url));
  assert.equal(bytes.length,r.bytes,r.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256,r.path);
  assert.ok(r.originalPath.startsWith('map-sources/new/'));assert.ok(r.receivedFrom);
  assert.ok(readFileSync(new URL('../../assets/maps/'+r.path,import.meta.url)).length>0);
 }
 assert.equal(records.filter((r:{path:string})=>r.path.startsWith('oriental-unlocated/')).length,4);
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
 for(const q of ['128','130','132'])assert.ok(searchRooms(first,q).some(r=>r.number==='128/130/132'));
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

test('22-я линия: адресная подпись, цоколь отдельно, атриум не заливка и не проход, библиотека без транзита',()=>{
 const entry=buildings.find(b=>b.building.id==='vo22-unconfirmed')!;
 assert.deepEqual(entry.building.departmentIds,[]);assert.equal(entry.infoTitle,'22-я линия В.О.');
 assert.deepEqual(vo22Maps.map(m=>m.floor.label),['1 этаж','2 этаж','3 этаж','4 этаж','5 этаж','Цокольный фрагмент']);
 for(const m of vo22Maps.slice(0,5)){
  assert.ok(m.courtyard.length>=4);assert.equal((m.floorPath.match(/M /g)??[]).length,2);
  for(const node of m.graph.nodes)assert.equal(containsPoint(m.courtyard,node),false);
 }
 const basement=vo22Maps[5];assert.equal(basement.graph.edges.length,0);
 assert.equal(vo22StairLinks.some(l=>[l.from.floorId,l.to.floorId].includes(basement.floor.id)),false);
 const entrance=vo22Maps[0].places.find(p=>p.kind==='entrance')!;
 for(const n of [2,4]){
  const target=vo22Maps[n].rooms.find(r=>r.id.endsWith('-r-north'))!;
  assert.equal(findBuildingRoute(vo22Maps.map(m=>m.graph),vo22StairLinks,entrance.id,target.id).status,'found');
 }
 const reading=vo22Maps[2].places.find(p=>p.id.endsWith('-reading-south'))!;
 assert.equal(findBuildingRoute(vo22Maps.map(m=>m.graph),vo22StairLinks,entrance.id,reading.id).status,'unavailable');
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
