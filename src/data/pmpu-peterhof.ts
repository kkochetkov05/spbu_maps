import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const buildingId='pmpu-peterhof';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const row=(ns:readonly string[],xs:readonly number[],t:number,b:number,key:string):PlanRoom[]=>ns.map((number,i)=>({key:`${key}-${i}`,number,section:key.includes('left')?'Западный ряд':key.includes('right')?'Восточный ряд':undefined,geometry:rect(xs[i],t,xs[i+1],b)}));
const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number):PlanArea=>({key,kind,geometry:rect(l,t,r,b)});
const upper=48,lower=72,bottom=112;
const rooms2:PlanRoom[]=[
 ...row(['219','218'],[30,84,140],20,upper,'left-ext'),
 ...row(['221','222','224','225','226','227','228'],[140,168,193,214,309,350,370,450],0,upper,'left-n'),
 ...row(['233','234','235','236','237','238','239','240','241','242','243','244'],[600,626,650,700,726,750,777,811,850,874,897,919,940],0,upper,'right-n'),
 ...row(['247','246','245'],[940,966,1000,1040],20,upper,'right-ext'),
 ...row(['217','216'],[140,190,235],lower,bottom,'left-s1'),...row(['213','211'],[265,314,405],lower,bottom,'left-s2'),
 ...row(['254','253','252'],[650,700,730,795],lower,bottom,'right-s1'),...row(['249','248'],[840,867,940],lower,bottom,'right-s2'),
 {key:'far-r279',number:'279',geometry:rect(1115,-40,1170,5)},
 {key:'far-r280',number:'280',geometry:rect(1115,5,1170,upper)},
 {key:'far-r276',number:'276',geometry:rect(1040,-40,1080,5)},
 {key:'far-r281',number:'281',geometry:rect(1100,lower,1170,103)},
 {key:'far-r267',number:'267',geometry:rect(1040,lower,1080,103)},
];
const rooms3:PlanRoom[]=[
 ...row(['312','311'],[30,84,140],20,upper,'left-ext'),
 ...row(['314','316','317','318','319','320','321','322','324','325'],[140,164,187,225,247,285,312,339,370,398,450],0,upper,'left-n'),
 ...row(['329','330','331','333','334','335','336','337','338','339','340'],[600,627,654,681,722,749,787,841,865,890,916,940],0,upper,'right-n'),
 ...row(['342','343','344'],[940,966,1000,1040],20,upper,'right-ext'),
 ...row(['310','309'],[140,190,235],lower,bottom,'left-s1'),...row(['306','304','304'],[265,314,360,405],lower,bottom,'left-s2'),
 ...row(['353','351','350'],[650,700,730,795],lower,bottom,'right-s1'),...row(['346','345'],[840,867,940],lower,bottom,'right-s2'),
 {key:'r327',number:'327',name:'ЗУС',geometry:rect(500,0,580,upper)},
 {key:'far-r372',number:'372',geometry:rect(1040,-40,1080,5)},
 {key:'far-r368',number:'368',geometry:rect(1115,-40,1170,5)},
 {key:'far-r366',number:'366',geometry:rect(1115,5,1170,upper)},
 {key:'far-r365',number:'365',geometry:rect(1085,5,1115,upper)},
 {key:'far-r364',number:'364',geometry:rect(1100,lower,1170,103)},
];
const rooms4:PlanRoom[]=[
 ...row(['415','414'],[30,84,140],20,upper,'left-ext'),
 ...row(['416','417','419','420','421','422','423','424','425','426'],[140,164,187,211,235,310,337,365,410,430,450],0,upper,'left-n'),
 ...row(['431','430','432','433','434','435','457','438','439','440','441'],[600,627,672,698,728,750,777,809,835,886,912,940],0,upper,'right-n'),
 ...row(['413','412'],[140,190,235],lower,bottom,'left-s1'),...row(['409','407','406','405'],[265,304,336,350,405],lower,bottom,'left-s2'),
 ...row(['455','454','453','452'],[650,700,730,756,795],lower,bottom,'right-s1'),...row(['445','446','448','447'],[823,840,858,882,940],lower,bottom,'right-s2'),
 ...row(['427/1','427/2'],[494,530,580],50,75,'central').map(r=>({...r,aliases:[r.number]})),
 {key:'far-r471',number:'471',geometry:rect(1040,-40,1080,5)},
 {key:'far-r496',number:'496',geometry:rect(1115,-40,1170,5)},
 {key:'far-r468',number:'468',geometry:rect(1115,5,1170,27)},
 {key:'far-r467',number:'467',geometry:rect(1115,27,1170,upper)},
 {key:'far-r474',number:'474',geometry:rect(1085,5,1115,upper)},
 {key:'far-r464b',number:'464b',geometry:rect(1100,lower,1170,103)},
];
const firstAreas:PlanArea[]=[
 area('unknown-nw1','unknown',140,0,234,66),area('unknown-nw2','unknown',234,0,296,66),
 area('unknown-sw1','unknown',140,88,234,135),area('unknown-sw2','unknown',234,88,296,135),
 area('unknown-sw3','unknown',296,88,383,135),area('unknown-sw4','unknown',383,88,420,135),
 area('stairs-west','stairs',420,88,453,135),area('stairs-east','stairs',720,88,768,140),
 area('stairs-southwest','stairs',477,335,514,383),area('stairs-southeast','stairs',637,335,679,383),
 area('stairs-south','stairs',556,322,592,383),
];
const firstPlaces:PlanPlace[]=[{key:'accounting',name:'Бухгалтерия',geometry:rect(296,16,450,66)},
 {key:'medical',name:'Больничное крыло',geometry:rect(780,14,1040,140)},
 {key:'cloakroom',kind:'cloakroom',name:'Гардероб',geometry:rect(515,395,637,438)}];
const firstOutline=[[60,30],[140,30],[140,0],[460,0],[460,30],[515,30],[515,10],[650,10],[650,30],[720,30],[720,0],[1040,0],[1040,30],[1100,30],[1100,0],[1170,0],[1170,115],[1100,115],[1100,92],[1040,92],[1040,140],[720,140],[720,115],[705,115],[705,420],[637,420],[637,438],[515,438],[515,420],[468,420],[468,135],[140,135],[140,92],[60,92]];
export const pmpuMaps=[
 planFloor(buildingId,1,'karta_pmpu.pdf',{rooms:[],areas:firstAreas,places:firstPlaces,outline:firstOutline,courtyard:rect(515,14,650,140),
  viewBox:{x:20,y:-10,width:1160,height:460},paths:[[[160,76],[490,76],[490,155],[690,155],[690,76],[770,76]],[[490,155],[490,310],[535,310],[535,390],[620,390],[690,390],[690,155]]]}),
 ...[rooms2,rooms3,rooms4].map((rooms,i)=>{
  const n=i+2;
  const areas:PlanArea[]=[area('stairs-west','stairs',405,112,450,145),area('stairs-east','stairs',600,112,650,145),
   area('wc-west','toilet-male',405,lower,450,bottom),area('wc-east',n===2?'unknown':'toilet-female',600,lower,650,bottom),
   area('wc-far','unknown',1040,5,1080,upper),area('stairs-far','stairs',1040,103,1080,132),
   area('unknown-left-s','unknown',235,lower,265,bottom),area('unknown-right-s','unknown',795,lower,n===4?823:840,bottom)];
  if(n===2)areas.push(area('unknown-east-column','unknown',1080,-40,1115,upper));
  if(n===3)areas.push(area('unknown-east-column','unknown',1080,-40,1115,5));
  if(n===4)areas.push(area('unknown-east-column','unknown',1080,-40,1115,5),area('unknown-below-427','unknown',494,75,580,190));
  else areas.push(area('courtyard','unknown',500,lower,580,n===2?150:190));
  const places:PlanPlace[]=[];
  if(n===2)places.push({key:'hall-a',name:'Холл корпуса А',geometry:rect(492,160,566,280)});
  const outline=[[30,20],[140,20],[140,0],[450,0],[450,n===4?0:48],[500,n===4?0:48],[500,n===2?48:0],[580,n===2?48:0],[580,0],[940,0],[940,20],[1040,20],[1040,-40],[1170,-40],[1170,103],[1080,103],[1080,132],[1040,132],[1040,lower],[940,lower],[940,bottom],[650,bottom],[650,145],[600,145],[600,n===2?340:196],[450,n===2?340:196],[450,145],[405,145],[405,bottom],[140,bottom],[140,lower],[30,lower]];
  const paths=[[[50,60],[465,60],[485,60]],[[590,60],[620,60],[1060,60],[1150,60]]];
  if(n===4)paths.push([[485,60],[485,30],[590,30],[590,60]]);
  else paths.push([[485,60],[590,60]]);
  if(n===2)paths.push([[465,60],[465,320],[590,320],[590,60]]);
  return planFloor(buildingId,n,'karta_pmpu.pdf',{rooms,areas,places,outline,paths,viewBox:{x:20,y:-50,width:1160,height:n===2?400:256}});
 }),
];
export const pmpuStairLinks:StairLink[]=[1,2,3].flatMap(n=>['west','east'].map(key=>({
 id:`pmpu-stairs-${n}-${n+1}-${key}`,label:key==='west'?'Западная лестница':'Восточная лестница',
 from:{floorId:`${buildingId}-f${n}`,stairId:`${buildingId}-f${n}-stairs-${key}`},to:{floorId:`${buildingId}-f${n+1}`,stairId:`${buildingId}-f${n+1}-stairs-${key}`},cost:40,enabled:true,
})));
