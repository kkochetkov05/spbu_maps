import { wall, betweenWalls } from './map-geometry.ts';
import { planFloor, polygon, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
const id='galernaya-unconfirmed';
const footprints=[{"outlines":[[[696.0,622.0],[865.0,622.0],[865.0,528.0],[1032.0,528.0],[1032.0,622.0],[1032.0,1094.0],[870.0,1094.0],[870.0,1224.0],[1224.0,1224.0],[1224.0,622.0],[1224.0,143.0],[1038.0,143.0],[1038.0,290.0],[518.0,290.0],[518.0,143.0],[24.0,143.0],[24.0,438.0],[268.0,438.0],[268.0,528.0],[268.0,950.0],[398.0,950.0],[398.0,1224.0],[686.0,1224.0],[686.0,1094.0],[520.0,1094.0],[520.0,528.0],[696.0,528.0]],[[330.0,1224.0],[330.0,1062.0],[146.0,1062.0],[146.0,698.0],[24.0,698.0],[24.0,1224.0]]],"courtyard":[]},{"outlines":[[[707.0,534.0],[707.0,627.0],[880.0,627.0],[880.0,534.0],[1050.0,534.0],[1050.0,1110.0],[885.0,1110.0],[885.0,1242.0],[1244.0,1242.0],[1244.0,534.0],[1244.0,143.0],[1050.0,143.0],[1050.0,293.0],[530.0,293.0],[530.0,143.0],[28.0,143.0],[28.0,439.0],[28.0,1242.0],[335.0,1242.0],[697.0,1242.0],[697.0,1110.0],[529.0,1110.0],[529.0,534.0]]],"courtyard":[[276.0,534.0],[276.0,962.0],[335.0,962.0],[335.0,1077.0],[149.0,1077.0],[149.0,439.0],[276.0,439.0]]}];
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
// Набор без публичной идентичности: все фигуры подготовлены, граф не угадывается по цвету.
export const galernayaDraftMaps=[1,2,3].map(n=>{
 const rooms:PlanRoom[]=[],areas:PlanArea[]=[],places:PlanPlace[]=[];
 const room=(num:string,l:number,t:number,r:number,b:number,name?:string)=>rooms.push({key:'r'+num.replace('а','a'),number:num,geometry:rect(l,t,r,b),...(num==='202а'?{aliases:['202a']}:{}),name});
 const row=(nums:string[],cuts:number[],t:number,b:number)=>nums.forEach((num,i)=>room(num,cuts[i],t,cuts[i+1],b));
 const column=(nums:string[],cuts:number[],l:number,r:number)=>nums.forEach((num,i)=>room(num,l,cuts[i],r,cuts[i+1]));
 const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number)=>areas.push({key,kind,geometry:rect(l,t,r,b)});
 const place=(key:string,name:string,geometry:number[][])=>places.push({key,name,geometry});
 let outlines:number[][][]=[];
 if(n===1){
  row(['119','118'],[24,155,270],143,250);row(['111','110'],[309,400,518],143,250);
  room('120',24,250,106,438);room('121',106,306,234,438);room('109',400,250,518,397);row(['108','107'],[518,604,700],290,397);room('103',805,290,945,430);room('105',865,430,945,528);room('112',570,430,696,528);
  row(['311','310'],[430,475,520],528,632);rooms.push({key:'r321',number:'321',geometry:[[314,692],[398,692],[398,950],[268,950],[268,795],[314,795]],labelPoint:[344,850]});room('317',440,692,520,773);column(['318','319','304'],[773,915,1016,1094],398,520);room('305',398,1094,466,1224);
  column(['402','403','404','405'],[824,877,950,998,1062],68,146);room('504',146,1062,250,1134);row(['505','506','507'],[24,146,204,250],1164,1224);
  room('221',1032,690,1140,850);room('223',1032,850,1224,1094);room('224',1158,1094,1224,1224);room('225',1084,1175,1158,1224);room('226',935,1094,1032,1175);
  place('electrical','Щитовая',rect(309,250,400,397));area('stairs-b','stairs',696,430,865,622);area('stairs-c','stairs',388,430,570,484);area('stairs-d','stairs',24,698,146,774);place('lift-d','Лифт',rect(96,774,146,824));area('stairs-e','stairs',250,1062,330,1134);area('stairs-f','stairs',520,1094,580,1170);area('stairs-g','stairs',870,1094,935,1224);area('stairs-h','stairs',1032,622,1224,690);
  area('wc-red','toilet',268,528,388,651);area('wc-access-symbol','toilet',268,484,356,528);area('wc-east','toilet',1032,528,1224,622);area('wc-green','toilet',1032,1094,1118,1130);area('wc-blue','toilet',24,1032,68,1062);area('wc-darkblue','toilet',24,1062,146,1106);
  area('unknown-top-gap','unknown',270,143,309,250);area('unknown-mid','unknown',388,484,520,528);area('unknown-red','unknown',580,1094,686,1170);area('unknown-green','unknown',1140,690,1224,850);
  place('cloakroom','Гардероб',rect(700,290,762,397));place('canteen','Столовая',[[1038,143],[1224,143],[1224,528],[945,528],[945,290],[1038,290]]);
 }else if(n===2){
  row(['155','154','153','152'],[28,164,276,394,530],143,398);row(['148','145','144','143'],[530,707,817,925,1050],293,434);room('141',1050,143,1203,293);room('142',1203,143,1244,293);room('138',1050,293,1244,406);room('139',1128,406,1244,534);
  column(['335','336'],[534,605,677],276,415);column(['337','338','339'],[705,790,858,962],276,415);column(['333','332','331'],[534,646,709,790],455,529);room('340',335,962,415,1021);room('341',335,1021,415,1076);column(['330','329','328'],[933,989,1044,1110],454,529);room('327',335,1115,412,1242);row(['326','325'],[454,499,545],1150,1242);room('323',600,1110,697,1242);
  room('202а',1050,573,1149,627);room('202',1050,627,1175,716);column(['203','205','206','207','208','209','210'],[716,773,821,873,924,976,1013,1085],1050,1129);room('220',1175,785,1244,873);column(['218','217','216','215','214'],[924,983,1028,1077,1119,1242],1175,1244);room('213',949,1110,1050,1198);
  column(['409','408'],[439,599,677],69,149);room('411',69,835,149,904);room('412',28,904,149,1077);room('510',149,1077,212,1150);row(['513','514','515'],[28,149,254,335],1180,1242);
  area('stairs-a','stairs',395,434,530,534);area('stairs-b','stairs',707,434,880,627);area('stairs-c','stairs',28,705,149,785);place('lift-c','Лифт',rect(96,785,149,835));area('stairs-d','stairs',254,1077,335,1150);area('stairs-e','stairs',545,1150,600,1242);area('stairs-f','stairs',885,1110,949,1242);area('stairs-g','stairs',1175,627,1244,785);
  area('wc-blue','toilet',28,1077,149,1122);area('wc-green','toilet',1050,1085,1129,1172);
  area('unknown-north','unknown',276,439,395,534);area('unknown-east','unknown',1050,534,1244,573);area('unknown-west-n','unknown',28,439,69,677);area('unknown-west-s','unknown',28,785,69,904);
 }else{
  room('159',403,383,479,457);room('162',538,278,674,383,'Поддержка Sakai');room('163',538,417,674,520,'Поддержка Sakai');room('418',38,421,158,560);room('417',77,560,155,681);room('419',73,811,152,886);
  place('library','Библиотека',[[674,278],[1060,278],[1060,521],[934,521],[934,418],[712,418],[712,520],[674,520]]);
  area('stairs-a','stairs',479,383,538,457);area('stairs-b','stairs',73,681,155,759);place('lift-b','Лифт',rect(101,759,153,811));
  outlines=[[[403,383],[538,383],[538,278],[1060,278],[1060,521],[934,521],[934,418],[712,418],[712,520],[538,520],[538,457],[403,457]],[[38,421],[158,421],[152,886],[31,886]]];
 }
 if(n===3){
  const right=wall(158,421,152,886);
  for(const shape of [...rooms,...areas,...places].filter(s=>['r418','r417','r419','stairs-b','lift-b'].includes(s.key))){
   const xs=shape.geometry.map(p=>p[0]),ys=shape.geometry.map(p=>p[1]);
   shape.geometry=betweenWalls(shape.key==='r418'?wall(38,421,31,886):wall(Math.min(...xs),421,Math.min(...xs),886),right,wall(0,Math.min(...ys),1280,Math.min(...ys)),wall(0,Math.max(...ys),1280,Math.max(...ys))).map(p=>[p.x,p.y]);
  }
 }
 const descriptions:Record<string,string>=n===1?{'103':'Кафедра междисциплинарных исследований и практик в области искусств','120':'Копировальный центр','121':'Электрик; сантехник','310':'Охрана','305':'Комендант'}:n===2?{'139':'Кафедра проблем междисциплинарного синтеза в области социальных и гуманитарных наук','215':'Кафедра теории и методики преподавания искусств и гуманитарных наук','329':'Кафедра междисциплинарных исследований в области языков и литературы','341':'Системный администратор'}:{'417':'Кафедра проблем конвергенции естественных и гуманитарных наук','162':'Служба поддержки системы сетевого и дистанционного обучения Sakai','163':'Служба поддержки системы сетевого и дистанционного обучения Sakai'};
 for(const room of rooms)if(descriptions[room.number]){room.description=descriptions[room.number];room.name??=descriptions[room.number];}
 if(n===3)places.find(p=>p.key==='library')!.labelPoint=[840,350];
 const courtyard=n<3?footprints[n-1].courtyard:[];
 if(n<3)outlines=footprints[n-1].outlines;
 const map=planFloor(id,n,`source-floor${n}.jpg`,{outline:rect(0,0,1280,1280),rooms,areas,places,paths:[],viewBox:{x:10,y:125,width:1250,height:1130}});
 return {...map,outlines:outlines.map(polygon),courtyard:polygon(courtyard),floorPath:[...outlines,...(courtyard.length?[courtyard]:[])].map(ring=>`M ${ring.map(([x,y])=>`${x},${y}`).join(' L ')} Z`).join(' ')};
});
