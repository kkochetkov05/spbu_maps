import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const buildingId='decabristov16';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const row=(numbers:readonly string[],cuts:readonly number[],top:number,bottom:number):PlanRoom[]=>numbers.map((number,i)=>({key:`r${number}`,number,geometry:rect(cuts[i],top,cuts[i+1],bottom)}));
const top=0, upper=56, lower=87, bottom=143;
const floorRooms:readonly PlanRoom[][]=[
  [...row(['100','105','107','109','111','113','115','117','119'],[192,253,303,353,400,544,625,697,748,794],top,upper),
   ...row(['121','123'],[1011,1086,1140],top,upper),
   ...row(['106','108','110','112','114','118'],[236,303,354,544,589,639,794],lower,bottom),
   ...row(['122','124'],[1011,1140,1255],lower,bottom)],
  [...row(['201','203','205'],[188,231,334,400],top,upper),...row(['207','209','211'],[586,640,730,794],top,upper),
   ...row(['202','204','206','208','210','212','214','216','218'],[231,297,361,422,498,585,660,710,794,869],lower,bottom)],
  [...row(['301','303','305','307','309'],[188,256,393,532,634,794],top,upper),
   ...row(['302','304','306','308','310'],[236,391,541,628,794,869],lower,bottom)],
  [...row(['401','403','405','407'],[188,263,309,356,405],top,upper),
   ...row(['409','411','413','415'],[586,634,676,724,794],top,upper),
   ...row(['417','419','421','423','425'],[869,922,1010,1056,1135,1201],top,upper),
   ...row(['402','404','406','408','410','412','414','416','418','420','422','424','426','428','430','432'],[236,288,343,398,446,495,540,586,669,715,817,861,938,980,1099,1149,1201],lower,bottom)],
  [...row(['501','503','505','507','509'],[188,321,409,548,640,794],top,upper),
   ...row(['511','513','515','517'],[869,969,1057,1138,1201],top,upper),
   ...row(['502','504','506','508'],[236,393,552,663,798],lower,bottom),
   ...row(['510','512','514','516'],[857,971,1051,1145,1201],lower,bottom)],
];
export const decabristovMaps=floorRooms.map((rooms,i)=>{
  const n=i+1;
  const areas:PlanArea[]=[
    {key:'stairs-west',kind:'stairs',geometry:rect(144,top,188,upper)},
    {key:'stairs-central',kind:'stairs',geometry:rect(794,top,869,upper)},
    {key:'stairs-east',kind:'stairs',geometry:rect(1201,top,1255,upper)},
    {key:'wc-west-f',kind:'toilet-female',geometry:rect(144,lower,188,bottom)},
    {key:'wc-west-m',kind:'toilet-male',geometry:rect(188,lower,n===2?231:236,bottom)},
  ];
  if(n>=4)areas.push({key:'wc-east',kind:n===4?'toilet-female':'toilet-male',geometry:rect(1201,lower,1255,bottom)});
  if(n===5)areas.push({key:'unknown-south',kind:'unknown',geometry:rect(798,lower,857,bottom)});
  if(n===1) areas.push({key:'unknown-northeast',kind:'unknown',geometry:rect(1140,top,1201,upper)});
  if(n===2)areas.push({key:'unknown-east-n',kind:'unknown',geometry:rect(1054,top,1201,upper)},
    {key:'unknown-east-s',kind:'unknown',geometry:rect(1054,lower,1255,bottom)});
  const places:PlanPlace[]=[];
  if(n===1)places.push({key:'cloakroom',kind:'cloakroom',name:'Гардероб',geometry:rect(794,lower,839,bottom)},
    {key:'entrance',kind:'entrance',name:'Вход',geometry:rect(911,119,939,143),labelPoint:[925,131]});
  if(n===2||n===4)places.push({key:'workspace',walkable:true,name:'Рабочее пространство',geometry:rect(n===2?400:405,top,586,upper)});
  if(n===2) places.push({key:'canteen',walkable:true,name:'Столовая',labelPoint:[961.5,40],geometry:rect(869,top,1054,bottom)});
  if(n===3) places.push({key:'library',walkable:true,name:'Библиотека',labelPoint:[1050,40],geometry:[[869,top],[1201,top],[1201,upper],[1255,upper],[1255,bottom],[869,bottom]]});
  // Ориентир у подписи источника: это не восстановленный контур пристройки.
  if(n===1)places.push({key:'assembly',name:'Актовый зал',walkable:true,
    geometry:rect(869,top,1011,upper),labelPoint:[940,28]});
  const stops=[166,831,1228];
  const paths:number[][][]=[];
  for(const place of places.filter(p=>p.walkable || p.kind==='entrance')) {
    const point=place.labelPoint ?? [(place.geometry[0][0]+place.geometry[2][0])/2,(top+upper)/2];
    stops.push(point[0]);
    paths.push([[point[0],71],[point[0],point[1]]]);
  }
  paths.unshift([...new Set(stops)].sort((a,b)=>a-b).map(x=>[x,71]));
  return planFloor(buildingId,n,'source-floors1-5.jpg',{rooms,areas,places,paths,
    outline:rect(144,top,1255,bottom),viewBox:{x:136,y:-8,width:1127,height:159}});
});
export const decabristovStairLinks:StairLink[]=[1,2,3,4].flatMap(n=>['west','central',...(n===4?['east']:[])].map(key=>({
  id:`decabristov16-stairs-${n}-${n+1}-${key}`,label:({west:'Западная лестница',central:'Центральная лестница',east:'Восточная лестница'})[key]!,
  from:{floorId:`${buildingId}-f${n}`,stairId:`${buildingId}-f${n}-stairs-${key}`},
  to:{floorId:`${buildingId}-f${n+1}`,stairId:`${buildingId}-f${n+1}-stairs-${key}`},cost:40,enabled:true,
})));
