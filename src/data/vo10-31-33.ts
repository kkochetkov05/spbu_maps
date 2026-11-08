import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const buildingId='vo10-31-33';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const room=(key:string,number:string,l:number,t:number,r:number,b:number,extra:Partial<PlanRoom>={}):PlanRoom=>({key,number,geometry:rect(l,t,r,b),...extra});
const row=(ns:readonly string[],xs:readonly number[],t:number,b:number)=>ns.map((n,i)=>room(`r${n.replace("В","v")}`,n,xs[i],t,xs[i+1],b));
const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number):PlanArea=>({key,kind,geometry:rect(l,t,r,b)});
const firstRooms:PlanRoom[]=[
 room('r4a-4','4А/4',408,66,514,84,{aliases:['4А','4']}),room('r5','5',408,84,514,103),room('r6','6',410,133,517,153),
 room('r5b','5Б',665,49,819,81,{name:'Феникс',description:'Отдел техподдержки'}),room('r55','55',914,114,999,137),
 ...row(['7','8','10','9'],[328,408,488,542,658],174,217),room('r51-53','51–53',817,167,999,217),
 ...row(['197','198','174','176'],[999,1054,1111,1145,1217],114,150),
 ...row(['196','195','193','173','175'],[999,1043,1083,1132,1177,1252],180,217),
];
const firstAreas:PlanArea[]=[area('stairs-west','stairs',410,103,455,133),area('stairs-central','stairs',777,81,819,109),
 area('stairs-east','stairs',1111,150,1145,180),area('wc-west-f','toilet-female',328,12,368,43),area('wc-west-m','toilet-male',368,12,407,43),
 area('unknown-northeast','unknown',819,0,1252,114),area('unknown-east','unknown',1217,114,1252,150)];
const firstPlaces:PlanPlace[]=[{key:'cafe',name:'Кафе',geometry:rect(407,28,646,56)},
 {key:'wc-east',kind:'toilet',name:'Туалет',geometry:rect(1217,150,1252,180)},
 {key:'entrance',kind:'entrance',name:'Вход',geometry:rect(704,191,748,217),labelPoint:[726,202]}];
const secondRooms:PlanRoom[]=[
 room('r16','16',338,29,439,58),...row(['18','17'],[338,396,439],63,80),room('r298','298',439,46,616,80,{description:'На плане: 12, 13, 13А, 14, 15, 15А; отдельных контуров нет'}),
 room('r19','19',338,88,392,105),room('r20','20',338,105,392,122),room('r65-7','65.7',484,0,687,34),room('r98','98',484,-37,553,0),
 room('r70','70',638,102,687,145),room('r21-23','21–23',328,145,506,217,{aliases:['21','23'],description:'Кафедра океанологии по исходной легенде'}),
 room('r72','72',506,145,553,186),room('r73','73',553,170,670,217,{description:'Дирекция по исходному плану'}),
 ...row(['74','75','76'],[670,829,880,924],170,217),room('r71','71',783,145,885,161),room('r189','189',885,128,924,157),
 room('r161','161',924,160,1097,217,{description:'Кафедра физической географии и ландшафтного планирования по исходной легенде'}),room('r170','170',1097,136,1252,217),
 room('r66','66',746,0,885,34),room('r68','68',746,53,860,92,{description:'Директор института по исходному плану'}),
 room('r69a','69А',746,92,818,110),room('r69','69',746,110,818,128),...row(['162','161В'],[980,1031,1068],137,160),
];
const secondAreas:PlanArea[]=[area('stairs-west','stairs',344,122,393,145),area('stairs-central','stairs',784,128,825,145),
 area('stairs-north','stairs',696,0,734,48),area('stairs-to80','stairs',926,100,975,118),area('stairs-east','stairs',1068,137,1097,160)];
const secondPlaces:PlanPlace[]=[{key:'wrestling',name:'Зал борьбы',geometry:rect(328,0,450,29)},
 {key:'assembly',name:'Актовый зал',geometry:[[984,24],[1122,24],[1122,64],[1176,64],[1176,100],[926,100],[926,61],[984,61]]},
 {key:'wc-west',kind:'toilet',name:'Туалет',geometry:rect(616,63,662,80)}];
const thirdRooms:PlanRoom[]=[
 room('r34ab','34А/34Б',328,0,504,58,{aliases:['34А','34Б']}),...row(['32','30','28'],[362,444,550,611],58,79),
 ...row(['33','31','29'],[396,480,577,611],79,103),room('r36','36',362,112,430,130),room('r37','37',362,130,430,148),
 room('r40-41','40/41',328,170,572,217,{aliases:['40','41']}),room('r88','88',572,170,661,217),room('r86','86',661,157,693,176),
 ...row(['89','90','91'],[661,706,774,855],184,217),room('r92','92',855,170,942,217),room('r87','87',774,157,855,175),
 room('r93','93',733,100,819,123,{description:'УСИТ по исходному плану'}),room('r94','94',733,123,819,143),room('r95','95',733,59,913,100),
 ...row(['97Б','97В','97Г','97Д','97Е'],[740,782,824,866,919,995],20,47).map((r,i)=>({...r,key:`r97-${i}`})),
 room('r80','80',942,101,1163,130),room('r80a','80А',942,170,1252,217),
 room('r412','412',1164,0,1252,20,{description:'Полоса перехода между 3 и 4 этажами; уровень и подход не подтверждены'}),
 room('r52','52',1209,23,1252,44,{description:'Полоса перехода между 3 и 4 этажами; уровень и подход не подтверждены'}),
];
const thirdAreas:PlanArea[]=[area('stairs-west','stairs',370,148,418,170),area('stairs-central','stairs',774,143,819,157),
 area('stairs-north','stairs',693,0,740,47),area('stairs-to80','stairs',952,141,1005,160),area('stairs-local','stairs',611,58,664,79),
 area('wc-west-f','toilet-female',362,79,396,103),area('wc-west-m','toilet-male',611,79,664,103),
 area('unknown-northeast','unknown',995,0,1061,47)];
const thirdPlaces:PlanPlace[]=[{key:'openspace',name:'Open Space',geometry:rect(1061,0,1164,20)}];
export const vo10Maps=[
 planFloor(buildingId,1,'source-floors1-3.jpg',{rooms:firstRooms,areas:firstAreas,places:firstPlaces,
  outline:rect(328,0,1252,217),viewBox:{x:320,y:-8,width:940,height:233},
  paths:[[[350,165],[680,165],[726,165],[1100,165]],[[1160,165],[1205,165]],[[680,165],[680,118],[755,118],[755,95]],[[726,165],[726,202]]]}),
 planFloor(buildingId,2,'source-floors1-3.jpg',{rooms:secondRooms,areas:secondAreas,places:secondPlaces,
  outline:[[328,0],[484,0],[484,-37],[687,-37],[687,0],[1252,0],[1252,217],[328,217]],viewBox:{x:320,y:-45,width:940,height:270},
  paths:[[[420,133],[630,133],[630,92],[716,92]],[[716,52],[716,92],[716,133],[716,158],[775,158],[775,164],[914,164]],[[940,122],[1240,122]]]}),
 planFloor(buildingId,3,'source-floors1-3.jpg',{rooms:thirdRooms,areas:thirdAreas,places:thirdPlaces,unroutedKeys:['r412','r52','openspace'],
  outline:rect(328,0,1252,217),viewBox:{x:320,y:-8,width:940,height:233},
  paths:[[[345,110],[345,146]],[[450,146],[716,146]],[[716,52],[716,146],[716,179]],[[716,179],[760,179]],
   [[960,164],[1175,164],[1240,164]],[[930,135],[1175,135],[1175,164]],[[510,30],[510,51],[680,51],[716,51],[716,52]]]}),
];
export const vo10StairLinks:StairLink[]=[
 ...[1,2].flatMap(n=>['west','central'].map(key=>({id:`vo10-stairs-${n}-${n+1}-${key}`,label:key==='west'?'Западная лестница':'Центральная лестница',
  from:{floorId:`${buildingId}-f${n}`,stairId:`${buildingId}-f${n}-stairs-${key}`},to:{floorId:`${buildingId}-f${n+1}`,stairId:`${buildingId}-f${n+1}-stairs-${key}`},cost:40,enabled:true}))),
 {id:'vo10-stairs-1-2-east',label:'Спуск к 193–198',from:{floorId:`${buildingId}-f1`,stairId:`${buildingId}-f1-stairs-east`},to:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-east`},cost:40,enabled:true},
 {id:'vo10-stairs-2-3-to80',label:'Подъём к 80',from:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-to80`},to:{floorId:`${buildingId}-f3`,stairId:`${buildingId}-f3-stairs-to80`},cost:40,enabled:true},
];
