import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import { managementOutlines, managementAnnex, managementNorthVoids } from './management-outlines.ts';
import type { StairLink } from '../domain/building-routing.ts';
const buildingId='management-mikhailovka';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const rowBetween=(ns:readonly string[],spans:readonly (readonly [number,number])[],t:number,b:number,key:string):PlanRoom[]=>ns.map((number,i)=>({key:`${key}-r${i}`,number,section:key.startsWith('east')?'Восточное крыло':key.startsWith('west')?'Западное крыло':key.startsWith('annex')?'Северный корпус':undefined,geometry:rect(spans[i][0],t,spans[i][1],b),...(ns.filter(v=>v===number).length>1?{section:i===0?'Левый контур':'Правый контур'}:{})}));
const row=(ns:readonly string[],xs:readonly number[],t:number,b:number,key:string)=>
 rowBetween(ns,xs.slice(0,-1).map((x,i)=>[x,xs[i+1]] as const),t,b,key);
const column=(ns:readonly string[],ys:readonly number[],l:number,r:number,key:string):PlanRoom[]=>ns.map((number,i)=>({key:`${key}-r${i}`,number,section:key.startsWith('east')?'Восточное крыло':'Западное крыло',geometry:rect(l,ys[i],r,ys[i+1])}));
const numbers=(start:number,count:number,step=1)=>Array.from({length:count},(_,i)=>String(start+i*step));
const cuts=(start:number,count:number,step:number)=>Array.from({length:count+1},(_,i)=>start+i*step);
const r=(number:string,l:number,t:number,right:number,b:number,name?:string):PlanRoom=>({key:`main-r${number}`,number,geometry:rect(l,t,right,b),...(name?{name}:{})});
const annexLabelPoints: Readonly<Record<string, readonly [number,number]>> = {
 '1305':[388,122],'1304':[388,167],'1310':[674,122],'1311':[674,167],'1301':[528,138],
};
const annexAisles: readonly { axis:number; columns:readonly (readonly [number,string,string])[] }[] = [
 {axis:470, columns:[[388,'1305','1304'],[419,'1306','1303'],[450,'1307','1302']]},
 {axis:588, columns:[[610,'1308','1313'],[642,'1309','1312'],[674,'1310','1311']]},
];
const annexApproaches: Readonly<Record<string, readonly [number,number]>> = {
 '009':[326,177],'010':[367,128],'1301':[528,199],
 ...Object.fromEntries(annexAisles.flatMap(({columns})=>columns.flatMap(([x,north,south])=>[
  [north,[x,131]] as const,[south,[x,158]] as const,
 ]))),
};
const first:PlanRoom[]=[
 ...managementAnnex.rooms.map(room=>({...room,labelPoint:annexLabelPoints[room.number],approachPoint:annexApproaches[room.number],
  mapAccent:room.number==='009'||room.number==='010',mapTitle:room.number==='1301'})),
 ...row(['1124'],[302,374],305,329,'annex-left'),...row(['1129','1130','1131'],[647,683,719,755],305,329,'annex-right-n'),
 ...row(['1132','1133','1134'],[647,683,719,755],354,379,'annex-right-s'),
 ...row(['1211','1212','1213'],[71,140,209,278],422,491,'left-n'),...row(['1216','1217','1218'],[780,849,918,985],422,491,'right-n'),
 r('1214',444,422,494,491),
 {key:'main-r1215',number:'1215',geometry:[[563,422],[614,422],[614,491],[583,491],[583,462],[563,462]],labelPoint:[599,479]},
 ...row(['1210','1209','1208'],[71,140,209,278],529,598,'left-s'),r('1207',302,529,410,598),r('1206',444,529,494,598),
 {key:'main-r1222',number:'1222',name:'Малая лекционная аудитория',geometry:[[563,529],[614,529],[614,598],[583,598],[583,578],[563,578]],labelPoint:[588,552]},
 ...row(['1239','1238','1235'],[647,683,718,755],529,563,'right-sn'),...row(['1236','1237'],[647,683,755],563,598,'right-ss'),
 ...row(['1221','1220','1219'],[780,849,918,985],529,598,'right-s').map(a=>a.number==='1219'?{...a,name:'Компьютерный класс'}:a),
 ...column(['1103','1104','1105'],[624,647,670,693],302,342,'east-office'),...column(['1129','1130','1131'],[624,647,670,693],715,755,'west-office'),
 ...column(numbers(1106,9),cuts(706,9,23),302,342,'east-long'),...column(['1115','1116'],[943,966,989],302,342,'east-bottom'),
 ...row(['1127','1126','1125','1124','1123'],[374,397,420,443,466,489],943,981,'east-upper'),...row(['1117','1118','1119','1120','1121','1122'],[302,326,349,372,395,418,489],1005,1045,'east'),
 ...column(numbers(1132,8),cuts(728,8,23),715,755,'west-long'),...column(['1140','1141'],[943,966,989],715,755,'west-bottom'),
 ...row(['1148','1149','1150','1151','1152'],[568,591,614,637,660,683],943,981,'west-upper'),...row(['1147','1146','1145','1144','1143','1142'],[568,638,661,684,707,730,755],1005,1045,'west'),
];
const lowerEastSpans=[[71,102],[110,139],[139,169],[178,208],[208,238],[247,278]] as const;
const lowerWestSpans=[[780,810],[819,849],[849,879],[888,918],[918,947],[955,985]] as const;
const lowerPassages=[lowerEastSpans,lowerWestSpans].flatMap(spans=>spans.slice(1).flatMap(([left],i)=>{
 const right=spans[i][1];
 return left>right?[(left+right)/2]:[];
}));
const second:PlanRoom[]=[
 r('2223',302,305,374,379),r('2224',374,305,410,329),r('2227',647,305,683,329),r('2228',683,305,755,379),
 ...column(['2217','2216'],[422,456,491],71,114,'east-upper-main'),...column(['2219','2218'],[422,456,491],132,174,'east-office-main'),
 ...row(['2220','2221'],[174,209,278],422,491,'left-n'),r('2222',302,422,410,491),r('2225',444,422,512,491),r('2226',545,443,614,491),
 r('2229',647,422,755,491,'Гибридная аудитория'),r('2230',780,422,849,491,'Офис программ бакалавриата'),r('2231',849,422,883,491),
 ...column(['2233','2232'],[422,456,491],883,924,'west-office-main'),...column(['2235','2234'],[422,456,491],944,985,'west-top-main'),
 ...rowBetween(['2247','2246','2243','2242','2239','2238'],lowerEastSpans,529,565,'east-top-duplicate'),
 ...rowBetween(['2245','2244','2241','2240','2237','2236'],lowerEastSpans,565,598,'east-bottom-duplicate'),
 ...row(['2203','2203'],[302,354,406],529,562,'east-main-duplicate'),...row(['2106','2105','2104','2103','2102','2101'],[302,319,337,354,372,389,406],562,598,'left-inner').map(room=>({...room,labelRotation:-90 as const})),
 r('2201',444,529,512,598),r('2250',545,529,614,578),...row(['2249','2248'],[647,702,755],529,563,'right-inner-n'),
 ...row(['2134','2135','2136','2137','2138','2139'],[647,665,683,701,719,737,755],563,598,'right-inner-s').map(room=>({...room,labelRotation:-90 as const})),
 ...rowBetween(['2247','2246','2243','2242','2239','2238'],lowerWestSpans,529,565,'west-top-duplicate'),
 ...rowBetween(['2245','2244','2241','2240','2237','2236'],lowerWestSpans,565,598,'west-bottom-duplicate'),
 ...column(numbers(2107,4,2),cuts(624,4,17.25),302,342,'east-upper-left'),...column(numbers(2108,4,2),cuts(624,4,17.25),374,414,'east-upper-right'),
 ...column(numbers(2115,8),cuts(707,8,23),302,342,'east-long'),...column(['2123','2124'],[943,966,989],302,342,'east-lower'),
 ...row(['2133','2132','2131'],[374,397,420,489],943,981,'east-upper'),...row(['2125','2126','2127','2128','2129','2130'],[302,326,349,372,395,418,489],1005,1045,'east'),
 ...column(numbers(2140,4,2),cuts(624,4,17.25),647,686,'west-upper-left'),...column(numbers(2141,4,2),cuts(624,4,17.25),716,755,'west-upper-right'),
 ...column(numbers(2148,8),cuts(738,8,21.75),716,755,'west-long'),...column(['2156','2157'],[943,966,989],716,755,'west-bottom'),
 ...row(['2164','2165','2166','2167','2168'],[568,591,614,637,660,683],943,981,'west-upper'),...row(['2163','2162','2161','2160','2159','2158'],[568,638,661,684,707,730,755],1005,1045,'west'),
];
export const managementMaps=[first,second].map((rooms,i)=>{
 const n=i+1;
 const areas:PlanArea[]=[];
 if(n===1)areas.push({key:'unknown-north-west',kind:'unknown',geometry:managementNorthVoids[0]},
  {key:'unknown-north-east',kind:'unknown',geometry:managementNorthVoids[1]},
  {key:'unknown-middle-west',kind:'unknown',geometry:rect(444,305,512,329)},
  {key:'unknown-middle-east',kind:'unknown',geometry:rect(545,305,614,329)},
  {key:'unknown-middle-sw',kind:'unknown',geometry:rect(444,354,512,379)},
  {key:'unknown-middle-se',kind:'unknown',geometry:rect(545,354,614,379)},
  {key:'unknown-orange-left',kind:'unknown',geometry:rect(444,670,513,693)},
  {key:'unknown-orange-right',kind:'unknown',geometry:rect(545,670,614,693)});
 else areas.push({key:'unknown-north',kind:'unknown',geometry:rect(444,305,614,379)},
  {key:'unknown-southwest-window',kind:'unknown',geometry:rect(444,617,512,653)},
  {key:'unknown-southeast-window',kind:'unknown',geometry:rect(545,617,614,653)});
 for(const [key,x] of [['far-west',100],['west',388],['east',660],['far-east',960]] as const)areas.push({key:`stairs-${key}`,kind:'stairs',walkable:true,geometry:rect(x-12,493,x+12,527)});
 for(const [key,x]of [['southwest',356],['southeast',702]]as const)areas.push({key:`stairs-${key}`,kind:'stairs',walkable:true,geometry:rect(x-12,982,x+12,1005)});
 const places:PlanPlace[]=[];
 const wc=(key:string,l:number,t:number,r:number,b:number)=>places.push({key,kind:'toilet',name:'Туалет',geometry:rect(l,t,r,b)});
 wc('wc-nw',278,422,302,491);wc('wc-sw',278,529,302,598);wc('wc-ne',755,422,780,491);wc('wc-se',755,529,780,598);
 wc('wc-east-wing',302,913,342,943);wc('wc-west-wing',715,912,755,943);
 if(n===1){wc('wc-core-n',563,462,583,491);wc('wc-core-s',563,578,583,598);
  places.push({key:'cafe',name:'Кафе',geometry:rect(302,422,410,491)},
   {key:'kitchen',name:'Холодильник и микроволновка',labelLines:['Холодильник','и микроволновка'],geometry:rect(647,422,755,491)},
   {key:'cloakroom',kind:'cloakroom',name:'Гардероб',geometry:rect(444,624,513,653)},{key:'cloakroom-self',kind:'cloakroom',name:'Гардероб самообслуживания',geometry:rect(545,624,614,653)},
   {key:'library',kind:'library',name:'Библиотека',labelNumber:'014',aliases:['014'],geometry:managementAnnex.library,labelPoint:[730,145],
    walkable:true,approachPoint:[392,213],passageOverlay:rect(512,212,545,239)},
   {key:'entrance',kind:'entrance',name:'Главный вход',geometry:rect(413,668,437,692),labelPoint:[425,680]});
 }else{wc('wc-core-n',545,422,614,443);wc('wc-core-s',545,578,614,598);}
 const rowAxis=[90,388,428,528,630,660,970,...(n===2?lowerPassages:[])].sort((a,b)=>a-b);
 const paths=[rowAxis.map(x=>[x,510]),
  [[428,510],[428,610]],[[630,510],[630,610]],[[528,n===1?379:400],[528,510],[528,610]],
  [[356,610],[428,610],[528,610],[630,610],[702,610]],[[356,610],[356,994],[477,994]],[[702,610],[702,994],[580,994]]];
 if(n===2)paths.push([[400,400],[528,400],[630,400]],...lowerPassages.map(x=>[[x,510],[x,594]]));
 if(n===1)paths.push([[528,199],[528,341],[528,379]],[[320,341],[428,341],[528,341],[630,341],[735,341]],
  [[470,145],[470,198],[428,222],[428,341],[428,400],[428,510]],
  [[588,145],[588,198],[630,222],[630,341],[630,400],[630,510]],
  ...annexAisles.flatMap(({axis,columns})=>[
   [axis,...columns.map(([x])=>x)].sort((a,b)=>a-b).map(x=>[x,145]),
   ...columns.map(([x])=>[[x,131],[x,145],[x,158]]),
  ]),
  [[428,222],[392,213],[360,199],[333,184],[326,177]],[[392,213],[380,200],[367,179],[365,145],[367,128]],
  [[428,610],[425,610],[425,680]]);
 return planFloor(buildingId,n,'Exkursia_DOD_01_11.pdf',{rooms,areas,places,paths,outline:managementOutlines[i],viewBox:{x:60,y:n===1?45:295,width:940,height:n===1?1010:760}});
});
export const managementStairLinks:StairLink[]=['far-west','west','east','far-east','southwest','southeast'].map(key=>({
 id:`management-stairs-${key}`,label:'Лестница',from:{floorId:`${buildingId}-f1`,stairId:`${buildingId}-f1-stairs-${key}`},
 to:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-${key}`},cost:40,enabled:true,
}));
