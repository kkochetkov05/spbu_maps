import { chemistryGeometry } from './chemistry-geometry.ts';
import { planFloor, polygon, type PlanArea } from './plan-floor.ts';
import { containsPoint } from '../domain/map.ts';
import type { StairLink } from '../domain/building-routing.ts';

const buildingId='chemistry-peterhof';
// Сопоставленные по шахтам нижнего коридора. Все пары предварительные, не обследованные.
const stairPoints = [[291,441],[482,442],[574,432],[633,442],[748,421]] as const;
export const chemistryMaps = chemistryGeometry.map(raw=>{
  const areas: PlanArea[] = raw.areas.map(a=>({...a}));
  for (const [i,[x,y]] of stairPoints.entries()) {
    const area=areas.find(a=>!a.key.startsWith('blocked-') && containsPoint(polygon(a.geometry),{x,y}));
    if(area) { area.kind='stairs'; area.key=`stairs-south-${i}`; }
  }
  const paths = [[[90,454],[547,454],[772,454]],[[772,150],[772,454]],[[90,180],[90,454]]];
  if(raw.n===1) paths.push([[547,330],[547,454]],[[547,454],[547,465]]);
  return { ...planFloor(buildingId,raw.n,'Karta_Instituta_khimii.pdf',{
    ...raw,areas,rooms:raw.rooms.map(r=>({...r,aliases:r.aliases.flatMap(s=>s.split('/')), ...(raw.n===3 && r.number==='3231'?{section:r.key==='r005'?'Верхний западный контур':'Нижний западный контур'}:{})})),paths,
    places:[...raw.places,...(raw.n===1?[{key:'entrance',kind:'entrance' as const,name:'Вход',geometry:[[541,459],[553,459],[553,471],[541,471]],labelPoint:[547,465]}]:[])],
    viewBox:{x:35,y:105,width:772,height:385},
    unroutedKeys: raw.places.filter(p=>p.key.startsWith('blocked-sports-')).map(p=>p.key),
  }), numberLabelSize: 6 };
});
export const chemistryStairLinks: StairLink[] = [1,2,3].flatMap(n=>stairPoints.flatMap((_,i)=>{
  const stairId=`stairs-south-${i}`,from=chemistryMaps[n-1],to=chemistryMaps[n];
  const a=`${from.floor.id}-${stairId}`,b=`${to.floor.id}-${stairId}`;
  if(!from.graph.entrances.some(e=>e.roomId===a)||!to.graph.entrances.some(e=>e.roomId===b))return [];
  return [{id:`chemistry-stairs-${n}-${n+1}-${i}`,label:`Лестница ${i+1}`,from:{floorId:from.floor.id,stairId:a},to:{floorId:to.floor.id,stairId:b},cost:40,enabled:true}];
}));
