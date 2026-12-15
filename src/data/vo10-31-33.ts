import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const buildingId='vo10-31-33';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const room=(key:string,number:string,l:number,t:number,r:number,b:number,extra:Partial<PlanRoom>={}):PlanRoom=>({key,number,geometry:rect(l,t,r,b),...extra});
const row=(ns:readonly string[],xs:readonly number[],t:number,b:number)=>ns.map((n,i)=>room(`r${n.replace("В","v")}`,n,xs[i],t,xs[i+1],b));
const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number):PlanArea=>({key,kind,geometry:rect(l,t,r,b)});
const firstRooms:PlanRoom[]=[
 room('r4a-4','4А/4',407,66,514,84,{aliases:['4А','4']}),room('r5','5',407,84,514,103),room('r6','6',435,133,495,153),
 room('r5b','56',665,49,819,81,{name:'Феникс',description:'Отдел техподдержки'}),room('r55','55',915,114,999,137),
 ...row(['7','8','10'],[375,425,486,542],174,217),room('r9','9',542,167,639,217),
 room('r51-53','51–53',817,167,999,217,{name:'Учебный отдел',aliases:['51','52','53']}),
 ...row(['197','198'],[999,1054,1111],114,150),...row(['174','176'],[1145,1180,1217],114,150),
 ...row(['196','195','193','173','175'],[999,1043,1083,1127,1176,1252],180,217),
];
const firstAreas:PlanArea[]=[area('stairs-west','stairs',410,103,455,133),area('stairs-central','stairs',777,81,819,109),
 area('stairs-east','stairs',1111,114,1145,150),area('wc-west-f','toilet-female',328,12,368,43),area('wc-west-m','toilet-male',368,12,407,43),
 area('unknown-southwest','unknown',328,174,375,217),
 {key:'upper-level',kind:'other-level',
  geometry:[[328,0],[1252,0],[1252,114],[866,114],[866,109],[819,109],[819,49],[665,49],
   [665,113],[639,113],[639,133],[455,133],[455,103],[514,103],[514,66],[407,66],
   [407,56],[646,56],[646,28],[407,28],[407,12],[328,12]]},
 area('unknown-east','unknown',1217,114,1252,150),
 area('east-boundary','unknown',999,150,1001,180)];
const firstPlaces:PlanPlace[]=[{key:'cafe',name:'Кафе',geometry:rect(407,28,646,56)},
 {key:'watch',name:'Вахта',geometry:rect(677,167,772,189)},
 {key:'wc-east',kind:'toilet',name:'Туалет',geometry:rect(1217,150,1252,180)},
 {key:'entrance',kind:'entrance',name:'Вход',geometry:rect(704,191,748,217),labelPoint:[726,202]}];
const secondRooms:PlanRoom[]=[
 room('r16','16',338,40,407,56),...row(['18','17'],[338,365,439],63,80),room('r298','298',439,46,616,80,{description:'На плане: 12, 13, 13А, 14, 15, 15А; отдельных контуров нет'}),
 room('r19','19',338,88,392,105),room('r20','20',338,105,392,122),room('r65-7','65.7',484,0,687,34,{walkable:true,approachPoint:[659,20]}),
 room('r98','98',484,-37,553,0,{approachPoint:[519,2]}),
 room('r70','70',638,102,687,145),room('r21-23','21–23',328,145,553,217,{geometry:[[328,145],[506,145],[506,186],[553,186],[553,217],[328,217]],aliases:['21','22','23'],description:'Кафедра океанологии по исходной легенде'}),
 room('r72','72',506,145,553,186),room('r73','73',553,170,670,217,{description:'Дирекция по исходному плану'}),
 ...row(['74','75','76'],[670,829,880,924],170,217),room('r71','71',783,145,847,158),room('r189','189',885,128,924,158,{geometry:[[885,128],[924,128],[924,148],[914,158],[885,158]]}),
 room('r161','161',924,160,1097,217,{description:'Кафедра физической географии и ландшафтного планирования по исходной легенде'}),room('r170','170',1097,136,1252,217),
 room('r66','66',746,0,885,34),room('r68','68',746,53,860,92,{description:'Директор института по исходному плану'}),
 room('r69a','69А',746,92,826,110),room('r69','69',746,110,826,128),...row(['162','161В'],[980,1031,1068],137,155),
];
const secondAreas:PlanArea[]=[area('stairs-west','stairs',344,122,393,145),area('stairs-central','stairs',784,128,825,145),
 area('stairs-north','stairs',696,0,734,48),area('stairs-to80','stairs',926,100,990,118),area('stairs-east','stairs',1068,137,1097,155),
 area('stairs-local','stairs',616,46,663,63),area('unknown-by-16','unknown',407,34,439,56),
 {key:'upper-level-by-70',kind:'other-level',geometry:[[338,80],[687,80],[687,102],[638,102],[638,145],
  [393,145],[393,122],[392,122],[392,88],[338,88]]},
 {key:'upper-level-west',kind:'other-level',geometry:[[338,29],[450,29],[450,0],[484,0],[484,34],[687,34],
  [687,46],[439,46],[439,34],[407,34],[407,40],[338,40]]},
 {key:'upper-level-east',kind:'other-level',geometry:[[746,34],[885,34],[885,0],[1252,0],[1252,136],
  [1097,136],[1097,137],[980,137],[980,128],[1032,128],[1032,100],[1176,100],[1176,64],[1122,64],[1122,24],[984,24],[984,61],[926,61],
  [926,128],[885,128],[885,158],[847,158],[847,145],[825,145],[825,128],[826,128],[826,92],[860,92],
  [860,53],[746,53]]}];
const secondPlaces:PlanPlace[]=[{key:'wrestling',name:'Зал борьбы',geometry:rect(328,0,450,29),approachPoint:[333,32]},
 {key:'assembly',name:'Актовый зал',geometry:[[984,24],[1122,24],[1122,64],[1176,64],[1176,100],[926,100],[926,61],[984,61]],approachPoint:[996,104]},
 {key:'wc-west',kind:'toilet',name:'Туалет',geometry:rect(616,63,687,80)}];
const thirdRooms:PlanRoom[]=[
 room('r34ab','34А/34Б',328,0,504,56,{aliases:['34А','34Б']}),room('r32','32',362,56,445,75),...row(['30','28'],[477,577,611],56,75),
 ...row(['33','31','29'],[398,483,577,611],79,103),room('r36','36',362,112,430,130),room('r37','37',362,130,430,148),
 room('r40-41','40/41',328,170,572,217,{aliases:['40','41']}),room('r88','88',572,170,661,217),room('r86','86',661,157,693,176),
 ...row(['89','90','91'],[661,706,774,855],184,217),room('r92','92',855,170,942,217),room('r87','87',774,157,855,175),
 room('r93','93',733,100,819,123,{description:'УСИТ по исходному плану'}),room('r94','94',733,123,819,143),room('r95','95',733,59,913,100),
 ...row(['97Б','97В','97Г','97Д','97Е'],[740,782,824,866,919,995],20,47).map((r,i)=>({...r,key:`r97-${i}`})),
 room('r80','80',942,101,1163,130,{geometry:[[942,101],[1163,101],[1163,130],[1005,130],[1005,143],[942,143]]}),room('r80a','80А',942,170,1252,217),
 room('r412','412',1164,0,1252,20,{description:'Полоса перехода между 3 и 4 этажами'}),
 room('r52','52',1209,23,1252,44,{description:'Полоса перехода между 3 и 4 этажами',approachPoint:[1230,21.5]}),
];
const thirdAreas:PlanArea[]=[area('stairs-west','stairs',370,148,418,170),area('stairs-central','stairs',774,143,819,157),
 {...area('stairs-north','stairs',693,0,740,37),walkable:true},area('stairs-to80','stairs',952,143,1005,162),area('stairs-local','stairs',611,58,664,79),
 area('wall-by-north-stair','wall',693,58.6,733,59.4),
 area('wc-west-f','toilet-female',362,79,398,91),area('wc-west-blue','toilet-male',362,91,398,103),
 area('wc-west-m','toilet-female',611,79,664,98),
 {key:'upper-level-northwest',kind:'other-level',geometry:[[504,0],[693,0],[693,59],[664,59],[664,58],[611,58],[611,56],[504,56]]},
 {key:'upper-level-southwest',kind:'other-level',geometry:[[362,103],[611,103],[611,98],[693,98],[693,157],
  [661,157],[661,170],[418,170],[418,148],[430,148],[430,112],[362,112]]},
 {key:'upper-level-east',kind:'other-level',geometry:[[740,47],[995,47],[995,26],[1209,26],[1209,44],[1252,44],
  [1252,170],[1005,170],[1005,130],[1163,130],[1163,101],[942,101],[942,170],[855,170],[855,157],
  [819,157],[819,100],[913,100],[913,59],[733,59]]}];
const thirdPlaces:PlanPlace[]=[{key:'openspace',name:'Open Space',geometry:rect(1061,0,1164,20)}];
export const vo10Maps=[
 planFloor(buildingId,1,'source-floors1-3.jpg',{rooms:firstRooms,areas:firstAreas,places:firstPlaces,
  outline:rect(328,0,1252,217),viewBox:{x:320,y:-8,width:940,height:233},
  paths:[[[350,165],[390,165],[664,165],[680,165],[975,165]],[[1007,164],[1160,164],[1205,164]],
   [[390,165],[390,48]],[[680,165],[680,118],[755,118],[755,95]],[[664,165],[664,202],[726,202]]]}),
 planFloor(buildingId,2,'source-floors1-3.jpg',{rooms:secondRooms,areas:secondAreas,places:secondPlaces,
  outline:[[328,0],[484,0],[484,-37],[687,-37],[687,0],[1252,0],[1252,217],[328,217]],viewBox:{x:320,y:-45,width:940,height:270},
  // Дополнительные доли попадают в узкие свободные полосы у 298, 21–23 и 170.
  wallPositions:[0.5,0.25,0.75,0.125,0.875,0.1875,0.8125,0.625,0.03125,0.734375],
  paths:[[[690,55],[690,92],[716,92]],[[690,55],[675,55]],
   [[690,55],[690,20],[659,20],[519,20],[519,2]],
   [[333,143],[333,59.5],[333,32]],[[333,59.5],[437,59.5]],
   [[716,52],[716,92],[716,133],[716,158],[775,158],[775,164],[914,164],[920,164],[920,157],[935,154],[935,123],[996,123],[996,104]],
   [[716,158],[558,158]],[[935,154],[935,157.5],[1095,157.5]]]}),
 planFloor(buildingId,3,'source-floors1-3.jpg',{rooms:thirdRooms,areas:thirdAreas,places:thirdPlaces,
  outline:rect(328,0,1252,217),viewBox:{x:320,y:-8,width:940,height:233},
  stairLandings:{'stairs-north':[716,30]},
  paths:[[[345,59],[345,77],[345,146]],[[345,77],[609,77]],[[716,30],[716,10],[1038,10],[1038,23],[1206,23],[1206,21.5],[1230,21.5]],
   [[716,69],[716,179]],
   [[716,69],[669,69]],[[668,179],[716,179],[760,179]],[[947,147],[947,166],[1002,166]]]}),
];
export const vo10StairLinks:StairLink[]=[
 ...[1,2].flatMap(n=>['west','central'].map(key=>({id:`vo10-stairs-${n}-${n+1}-${key}`,label:key==='west'?'Западная лестница':'Центральная лестница',
  from:{floorId:`${buildingId}-f${n}`,stairId:`${buildingId}-f${n}-stairs-${key}`},to:{floorId:`${buildingId}-f${n+1}`,stairId:`${buildingId}-f${n+1}-stairs-${key}`},cost:40,enabled:true}))),
 {id:'vo10-stairs-1-2-east',label:'Спуск к 193–198',from:{floorId:`${buildingId}-f1`,stairId:`${buildingId}-f1-stairs-east`},to:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-east`},cost:40,enabled:true},
 {id:'vo10-stairs-2-3-to80',label:'Подъём к 80',from:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-to80`},to:{floorId:`${buildingId}-f3`,stairId:`${buildingId}-f3-stairs-to80`},cost:40,enabled:true},
 {id:'vo10-stairs-2-3-local',label:'Лестница у 298 и 28',from:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-local`},to:{floorId:`${buildingId}-f3`,stairId:`${buildingId}-f3-stairs-local`},cost:40,enabled:true},
 {id:'vo10-stairs-2-3-north',label:'Лестница к кабинетам 97',from:{floorId:`${buildingId}-f2`,stairId:`${buildingId}-f2-stairs-north`},to:{floorId:`${buildingId}-f3`,stairId:`${buildingId}-f3-stairs-north`},cost:40,enabled:true},
];
