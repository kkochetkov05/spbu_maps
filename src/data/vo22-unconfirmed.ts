import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const id='vo22-unconfirmed';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const room=(key:string,number:string,l:number,t:number,r:number,b:number,name?:string):PlanRoom=>({key,number,geometry:rect(l,t,r,b),name});
const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number):PlanArea=>({key,kind,geometry:rect(l,t,r,b)});
const place=(key:string,name:string,l:number,t:number,r:number,b:number):PlanPlace=>({key,name,geometry:rect(l,t,r,b)});
export const vo22Maps=[planFloor(id,1,'source-floor1.jpg',{
 outline:[[280,420],[1200,420],[1200,875],[1230,875],[1230,1065],[270,1065],[270,875],[430,875],[430,800],[335,800],[335,515],[280,515]],
 courtyard:rect(620,525,1005,875),viewBox:{x:255,y:405,width:990,height:675},
 rooms:[room('r10','10',335,940,435,1065,'Управление по работе с молодёжью'),room('r14','14',620,420,900,525),room('r15','15',1075,420,1200,575),room('r16','16',1075,575,1200,670),room('r17','17',1075,670,1200,810,'Кафедра уголовного процесса и криминалистики')],
 areas:[area('stairs-north','stairs',900,420,1005,510),area('stairs-west','stairs',480,940,560,1065),area('stairs-middle','stairs',700,940,760,1065),area('stairs-east','stairs',1005,940,1075,1065),
 area('wc-m','toilet-male',350,760,385,800),area('wc-f','toilet-female',385,760,420,800),
 {key:'unknown-nw',kind:'unknown',geometry:[[280,420],[620,420],[620,560],[505,560],[505,580],[335,580],[335,515],[280,515]]},
 area('unknown-west','unknown',335,580,505,760),area('unknown-east','unknown',1075,810,1200,875),area('unknown-s1','unknown',270,940,335,1065),area('unknown-s2','unknown',435,940,480,1065),area('unknown-s3','unknown',560,940,700,1065)],
 places:[place('canteen','Столовая',505,560,620,875),{key:'cloakroom',kind:'cloakroom',name:'Гардероб',geometry:rect(870,940,1005,1065)},place('hr','Отдел кадров',1075,940,1230,1065),{key:'entrance',name:'Вход',kind:'entrance',geometry:rect(777,1025,803,1055),labelPoint:[790,1040]}],
 paths:[[[310,905],[460,905],[790,905],[1040,905],[1190,905]],[[790,905],[790,1040]],[[1040,905],[1040,545],[1040,465]]],
}), ...[2,3,4,5].map(n=>{
 const dy=n===4?45:0;
 // Общие координаты фасадов, атриума и рядов задают все смежные границы.
 const R=(key:string,num:string,l:number,t:number,r:number,b:number,name?:string)=>room(key,num,l,t+dy,r,b+dy,name);
 const A=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number)=>area(key,kind,l,t+dy,r,b+dy);
 const P=(key:string,name:string,l:number,t:number,r:number,b:number)=>place(key,name,l,t+dy,r,b+dy);
 const rooms:PlanRoom[]=[R('r-north',String(69-n),495,460,780,570,n===2?'Кафедра гражданского права':n===3?'Зал судебных заседаний':n===5?'Зал учёного совета':undefined)];
 const areas:PlanArea[]=[A('stairs-north','stairs',780,460,880,550),A('stairs-west','stairs',360,980,435,1105),A('stairs-east','stairs',885,980,955,1105)];
 const places:PlanPlace[]=[];
 if(n===2){
  rooms.push(R('r18','18',210,980,255,1105),R('r19','19',255,980,305,1105,'Диспетчерская'),R('r20','20',305,980,360,1105,'Международный отдел'),R('r21','21',490,980,585,1105,'Приёмная'),R('r22','22',730,980,835,1040),R('r23','23',955,980,1110,1105),R('r24','24',955,755,1080,910,'Учебный отдел'));
  places.push(P('hall1','Зал 1 (актовый зал)',305,460,495,910),P('hall2','Зал 2',955,460,1080,755));
  areas.push(A('unknown-nw','unknown',160,460,305,555),A('unknown-s0','unknown',150,980,210,1105),A('unknown-s1','unknown',435,980,490,1105),A('unknown-s2','unknown',585,980,680,1105),A('unknown-s3','unknown',680,980,730,1105),A('unknown-s4','unknown',730,1040,835,1105),A('unknown-s5','unknown',835,980,885,1105));
 }
 if(n===3){
  areas.push(A('unknown-nw','unknown',160,460,305,555),A('unknown-west','unknown',305,460,495,910),A('unknown-en','unknown',955,460,1080,610),A('unknown-es','unknown',955,850,1080,910),A('unknown-sw','unknown',150,980,210,1105));
  places.push({...P('reading-corner','Читательский зал',880,550,955,910),labelRotation:-90,aliases:['Читальный зал']},
   {...P('reading-main','Читательский зал',210,910,955,980),aliases:['Читальный зал']},
   {...P('computer','Компьютерный зал',955,610,1080,850),labelRotation:-90},P('old-books','Зал старой книги',210,980,360,1105),
   {...P('reading-south','Читательский зал',435,980,885,1105),aliases:['Читальный зал']},P('storage','Камера хранения',955,980,1110,1105));
 }
 if(n===4){
  rooms.push(R('r42','42',255,980,360,1105,'Кафедра коммерческого права'),R('r43','43',730,980,885,1105,'Кафедра теории и истории права и государства'),R('r44','44',955,980,1110,1105,'Кафедра гражданского процесса'),R('r45','45',1005,910,1110,980,'Кафедра конституционного и административного права'));
  const cuts=[460,555,610,700,805,910];const nums=['50','49','48','47','46'];
  nums.forEach((num,i)=>rooms.push(R('r'+num,num,955,cuts[i],1080,cuts[i+1])));
  areas.push(A('unknown-nw','unknown',160,460,495,555),A('unknown-west','unknown',305,555,495,910),A('unknown-sw','unknown',150,980,255,1105),A('unknown-wc','unknown',150,910,220,980));
  places.push(P('hall3','Зал 3',435,980,730,1105));
 }
 if(n===5){
  rooms.push(R('r51','51',210,980,270,1105),R('r52','52',270,980,360,1105),R('r53','53',955,980,1110,1105),R('r54','54',955,805,1080,910));
  places.push(P('hall4','Зал 4',955,460,1080,805),P('hall5','Зал 5',435,980,645,1105),P('hall7','Зал 7',645,980,885,1105),P('hall6','Зал 6',895,550,955,725));
  areas.push(A('unknown-nw','unknown',160,460,495,555),A('unknown-west','unknown',305,555,495,910),A('unknown-sw','unknown',150,980,210,1105));
 }
 if(n===2||n===5)areas.push(A('wc-f','toilet-female',150,910,210,970),A('wc-m','toilet-male',1005,910,1110,980));
 const paths=n===3?[[[917,490],[917,540]],[[830,560],[875,560]]]:[[[230,945],[917,945],[990,945]],[[917,945],[917,775],[917,540],[917,490]]];
 // На пятом зал 6 занимает часть восточной полосы: ось южнее зала, северная часть — отдельно.
 if(n===5)paths.splice(1,1,[[917,945],[917,775],[917,745]],[[917,490],[917,535]],[[830,560],[875,560]]);
 return planFloor(id,n,`source-floor${n}.jpg`,{outline:[[160,460+dy],[1080,460+dy],[1080,910+dy],[1110,910+dy],[1110,1105+dy],[150,1105+dy],[150,910+dy],[305,910+dy],[305,555+dy],[160,555+dy]],courtyard:rect(495,570+dy,880,910+dy),rooms,areas,places,paths:paths.map(p=>p.map(([x,y])=>[x,y+dy])),viewBox:{x:135,y:445+dy,width:990,height:675}});
}),planFloor(id,'basement','source-floor1.jpg',{
 label:'Цокольный фрагмент',outline:[[65,620],[250,620],[250,780],[140,780],[140,890],[65,890]],viewBox:{x:50,y:605,width:215,height:300},rooms:[],
 areas:[area('stairs-basement','stairs',65,780,140,890),area('unknown-basement','unknown',65,700,215,740)],
 places:[place('subscription','Научный абонемент',65,620,250,700)],paths:[],
})];
export const vo22StairLinks:StairLink[]=[1,2,3,4].flatMap(n=>['north',...(n===1||n===4?['west','east']:[])].map(key=>({
 id:`${id}-stairs-${n}-${n+1}-${key}`,label:key==='north'?'Северная лестница':key==='west'?'Юго-западная лестница':'Юго-восточная лестница',from:{floorId:`${id}-f${n}`,stairId:`${id}-f${n}-stairs-${key}`},to:{floorId:`${id}-f${n+1}`,stairId:`${id}-f${n+1}-stairs-${key}`},cost:70,enabled:true,
})));
