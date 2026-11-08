import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const id='politics-smolny';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
export const politicsMaps=[1,2,3].map(n=>{
 const rooms:PlanRoom[]=[],areas:PlanArea[]=[],places:PlanPlace[]=[];
 const room=(key:string,number:string,l:number,t:number,r:number,b:number,aliases?:string[])=>rooms.push({key,number,geometry:rect(l,t,r,b),aliases});
 const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number)=>areas.push({key,kind,geometry:rect(l,t,r,b)});
 const place=(key:string,name:string,l:number,t:number,r:number,b:number)=>places.push({key,name,geometry:rect(l,t,r,b)});
 const top=0, inner=35, corridor=59,left=n===1?119:113,right=n===1?969:963,turn=n===1?154:151;
 const cuts=n===1?[119,154,188,222,252,282,315,345,377,400,438,469,489,512,542,565,594,654,684,713,739,766,794,823,851,880,914,938,969]:
 n===2?[113,154,184,215,245,275,305,335,374,409,438,474,510,548,607,647,677,705,735,765,795,824,854,884,908,938,963]:
 [113,161,186,212,239,267,294,321,335,365,410,464,647,677,707,736,766,795,825,853,879,909,935,963];
 const stairRanges=n===1?[[377,400],[654,684],[914,938]]:n===2?[[374,409],[647,677],[908,938]]:[[365,410],[677,707],[909,935]];
 for(let i=0;i<cuts.length-1;i++){
  const l=cuts[i],r=cuts[i+1];
  if(stairRanges.some(([a,b])=>l>=a && r<=b))continue;
  if(n===1 && l===512)room('r114a','114А',l,top,r,inner,['114A','114а']);
  else if(n===2 && l===154)room('r206','206',l,top,r,inner);
  else if(n===2 && l===305)room('r210','210',l,top,r,inner);
  else if(n===2 && l===438)room('r213','213',l,top,r,inner);
  else if(n===2 && l===705)room('r218','218',l,top,r,inner);
  else if(n===3 && l===335)room('r310','310',l,top,r,inner);
  else if(n===3 && l===879)room('r316','316',l,top,r,inner);
  else if((n===1 && l===938)||(n===2 && l===938))area('wc-east','toilet',l,top,r,inner);
  else if(n===3 && l===113)area('wc-west','toilet',l,top,r,inner);
  else if(n===1 && l===154)place('canteen','Столовая',l,top,r,inner);
  else if(n===1 && l===188)place('seating','Места для еды',l,top,r,inner);
  else if(n===1 && l===345)place('certificates','Справки, копирование, аспирантура',l,top,r,inner);
  else if(n===1 && l===400)place('schedule','Информбюро (учотдел)',l,top,r,inner);
  else if(n===1 && l===542)places.push({key:'cloakroom',kind:'cloakroom',name:'Гардероб',geometry:rect(l,top,r,inner)});
  else if(n===1 && l===565)place('timetable','Расписание',l,top,r,inner);
  else if(n===1 && l===684)place('study-office','Учотдел',l,top,r,inner);
  else if(n===1 && l===739)place('checkpoint','КПП',l,top,r,inner);
  else if(n===2 && l===510)place('dean','Деканат',l,top,r,inner);
  else if(n===2 && l===548)place('hall-large','Большой зал',l,top,r,corridor);
  else if(n===2 && l===607)place('hall-small','Малый зал',l,top,r,corridor);
  else if(n===3 && l===464)area('unknown-central','unknown',l,top,r,corridor);
  else area(`unknown-top-${i}`,'unknown',l,top,r,inner);
 }
 area('stairs-west-top','stairs',stairRanges[0][0],top,stairRanges[0][1],inner);
 area('stairs-east','stairs',stairRanges[2][0],top,stairRanges[2][1],inner);
 area('stairs-central','stairs',stairRanges[1][0],top,stairRanges[1][1],inner);
 const end=n===1?163:163;
 const westCuts=n===1?[35,60,85,110,135]:[35,60,85,110,135];
 for(let i=0;i<westCuts.length-1;i++)area(`unknown-west-${i}`,'unknown',left,westCuts[i],turn,westCuts[i+1]);
 area('stairs-west-bottom','stairs',left,135,turn,151);
 area('unknown-west-bottom','unknown',turn,151,183,end);
 if(n===1){
  area('unknown-east-upper','unknown',938,35,969,84);area('unknown-east-lower','unknown',914,104,939,128);
  place('plato','Пещера Платона',939,104,963,167);
  place('great-britain','Great Britain',895,128,924,167);
  room('r132','132',914,167,963,197);
  places.push({key:'entrance',name:'Вход',kind:'entrance',geometry:rect(543,40,567,56),labelPoint:[555,48]});
 }
 const outline=n===1?[[left,0],[right,0],[right,84],[939,84],[939,104],[963,104],[963,128],[993,128],[993,177],[963,177],[963,197],[914,197],[914,167],[895,167],[895,128],[914,128],[914,59],[183,59],[183,188],[154,188],[154,163],[119,163]]:
 [[left,0],[right,0],[right,59],[183,59],[183,end],[left,end]];
 const paths=n===1?[[[170,48],[390,48],[555,48],[670,48],[925,48]],[[170,48],[170,140]]]:n===2?[[[170,48],[390,48],[535,48]],[[660,48],[925,48]],[[170,48],[170,140]]]:[[[170,48],[390,48],[450,48]],[[660,48],[925,48]],[[170,48],[170,140]]];
 return planFloor(id,n,'source-floors1-3.jpg',{outline,rooms,areas,places,paths,unroutedKeys:n===1?['r132','plato','great-britain']:[],viewBox:{x:103,y:-10,width:900,height:n===1?217:183}});
});
export const politicsStairLinks:StairLink[]=[1,2].flatMap(n=>['west-top','west-bottom','east'].map(key=>({id:`${id}-stairs-${n}-${n+1}-${key}`,label:key==='east'?'Восточная лестница':key==='west-top'?'Лестница у западного поворота':'Лестница западного крыла',from:{floorId:`${id}-f${n}`,stairId:`${id}-f${n}-stairs-${key}`},to:{floorId:`${id}-f${n+1}`,stairId:`${id}-f${n+1}-stairs-${key}`},cost:50,enabled:true})));
