import { chemistryGeometry } from './chemistry-geometry.ts';
import { planFloor, polygon, type PlanArea } from './plan-floor.ts';
import { containsPoint, roomCenter } from '../domain/map.ts';
import type { StairLink } from '../domain/building-routing.ts';

const buildingId='chemistry-peterhof';
// Сопоставленные по шахтам нижнего коридора. Все пары предварительные, не обследованные.
const stairPoints = [[291,441],[482,442],[574,432],[633,442],[748,421]] as const;
const sportsStairs = [['a037','a047'],['a059','a062']] as const;
export const chemistryMaps = chemistryGeometry.map(raw=>{
  const areas: PlanArea[] = raw.areas.filter(a=>raw.n!==1 || a.key!=='a007').map(a=>({...a}));
  for (const [i,[x,y]] of stairPoints.entries()) {
    const area=areas.find(a=>!a.key.startsWith('blocked-') && containsPoint(polygon(a.geometry),{x,y}));
    if(area) { area.kind='stairs'; area.key=`stairs-south-${i}`; }
  }
  const westCorridor = raw.n===1 ? [[90,180],[90,288.75],[90,454]] : [[90,180],[90,454]];
  const paths = [[[90,454],[547,454],[772,454]],[[772,150],[772,454]],westCorridor];
  if(raw.n===1) paths.push([[547,330],[547,454]],[[547,454],[547,465]],[[90,288.75],[80,288.75]]);
  const map = planFloor(buildingId,raw.n,'Karta_Instituta_khimii.pdf',{
    ...raw,areas,rooms:raw.rooms.map(r=>({...r,aliases:r.aliases.flatMap(s=>s.split('/')), ...(raw.n===3 && r.number==='3231'?{section:r.key==='r005'?'Верхний западный контур':'Нижний западный контур'}:{})})),paths,
    places:[...raw.places,...(raw.n===1?[
      {key:'entrance',kind:'entrance' as const,name:'Вход',geometry:[[541,459],[553,459],[553,471],[541,471]],labelPoint:[547,465]},
      {key:'entrance-west',kind:'entrance' as const,name:'Вход с Солнечной улицы',geometry:[[74.5,277.5],[85.5,277.5],[85.5,300],[74.5,300]],labelPoint:[80,288.75]},
    ]:[])],
    viewBox:{x:35,y:105,width:772,height:385},
    unroutedKeys: raw.places.filter(p=>p.key.startsWith('blocked-sports-')).map(p=>p.key),
  });
  if(raw.n===2) {
    // У зала свои лестницы: площадки ведут к конечной точке внутри зала.
    const gymId = `${map.floor.id}-blocked-sports-1`;
    const gym = {id:`approach:${gymId}`,x:545.75,y:348.25};
    const landings = sportsStairs.map(([,key])=>{
      const stairId = `${map.floor.id}-${key}`;
      const area = map.areas.find(area=>area.id===stairId)!;
      return {stairId,node:{id:`approach:${stairId}`,...roomCenter(area)}};
    });
    map.graph.nodes = [...map.graph.nodes,gym,...landings.map(({node})=>node)];
    map.graph.edges = [...map.graph.edges,...landings.map(({node})=>({
      from:node.id,to:gym.id,cost:Math.hypot(node.x-gym.x,node.y-gym.y),bidirectional:true,enabled:true,
    }))];
    map.graph.entrances = [...map.graph.entrances,{roomId:gymId,nodeId:gym.id},
      ...landings.map(({stairId,node})=>({roomId:stairId,nodeId:node.id}))];
  }
  return { ...map, numberLabelSize: 6 };
});
export const chemistryStairLinks: StairLink[] = [1,2,3].flatMap(n=>stairPoints.flatMap((_,i)=>{
  const stairId=`stairs-south-${i}`,from=chemistryMaps[n-1],to=chemistryMaps[n];
  const a=`${from.floor.id}-${stairId}`,b=`${to.floor.id}-${stairId}`;
  if(!from.graph.entrances.some(e=>e.roomId===a)||!to.graph.entrances.some(e=>e.roomId===b))return [];
  return [{id:`chemistry-stairs-${n}-${n+1}-${i}`,label:`Лестница ${i+1}`,from:{floorId:from.floor.id,stairId:a},to:{floorId:to.floor.id,stairId:b},cost:40,enabled:true}];
}));
chemistryStairLinks.push(...sportsStairs.map(([lower,upper],index)=>({
  id:`chemistry-stairs-gym-${index+1}`,label:'Лестница к спортивному залу',
  from:{floorId:`${buildingId}-f1`,stairId:`${buildingId}-f1-${lower}`},
  to:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-${upper}`},
  cost:40,enabled:true,
})));
