import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';

const id='vo22-unconfirmed';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const room=(key:string,number:string,l:number,t:number,r:number,b:number,name?:string):PlanRoom=>({key,number,geometry:rect(l,t,r,b),name});
const area=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number):PlanArea=>({key,kind,geometry:rect(l,t,r,b)});
const place=(key:string,name:string,l:number,t:number,r:number,b:number):PlanPlace=>({key,name,geometry:rect(l,t,r,b)});
const atrium=(west:number,roomWall:number,east:number,top:number,step:number,bottom:number)=>
 [[west,top],[roomWall,top],[roomWall,step],[east,step],[east,bottom],[west,bottom]];

export const vo22Maps=[planFloor(id,1,'source-floor1.jpg',{
 outline:[[283,421],[1199,421],[1199,871],[1231,871],[1231,1063],[835,1063],[835,1050],[730,1050],[730,1063],[271,1063],[271,873],[428,873],[428,803],[343,803],[343,515],[283,515]],
 courtyard:atrium(619,899,1006,530,511,873),viewBox:{x:255,y:405,width:990,height:675},
 rooms:[room('r10','10',339,941,435,1063,'Управление по работе с молодёжью'),room('r14','14',619,421,899,530),room('r15','15',1077,421,1199,577),room('r16','16',1077,577,1199,668),room('r17','17',1077,668,1199,811,'Кафедра уголовного процесса и криминалистики')],
 areas:[
  area('stairs-north','stairs',899,421,1006,511),
  area('stairs-west','stairs',484,941,556,1063),area('stairs-east','stairs',1006,941,1077,1063),
  {...area('stairs-middle','stairs',702,941,760,1024),walkable:true},
  {...area('stairs-entry-east','stairs',806,941,862,1024),walkable:true},
  area('unknown-entry','unknown',760,941,806,1028),
  area('wc-m','toilet-male',343,758,386,803),area('wc-f','toilet-female',386,758,428,803),
  {key:'unknown-nw',kind:'unknown',geometry:[[283,421],[619,421],[619,560],[505,560],[505,583],[343,583],[343,515],[283,515]]},
  area('unknown-west','unknown',343,583,505,758),area('unknown-east','unknown',1077,811,1199,871),
  area('unknown-s1','unknown',271,873,339,1063),area('unknown-s2','unknown',435,941,484,1063),area('unknown-s3','unknown',556,941,702,1063),
 ],
 places:[
  place('canteen','Столовая',505,560,619,873),
  {key:'cloakroom',kind:'cloakroom',name:'Гардероб',geometry:rect(862,941,1006,1063)},
  place('hr','Отдел кадров',1077,941,1231,1063),
  {key:'entrance',name:'Вход',kind:'entrance',geometry:rect(772,1029,798,1049),labelPoint:[785,1040]},
 ],
 paths:[
  [[351,906],[473,906],[747,906],[1040,906],[1190,906]],
  [[747,906],[747,1040],[785,1040]],[[473,906],[473,835],[473,780],[437,780]],[[473,835],[498,835]],
  [[1040,906],[1040,506],[1040,473]],
 ],
 // На первом этаже в стене аудитории 14 рядом с лестницей нет показанного проёма.
 unroutedKeys:['r14'],
}), ...[2,3,4,5].map(n=>{
 const dy=n===4?45:0;
 const R=(key:string,num:string,l:number,t:number,r:number,b:number,name?:string)=>room(key,num,l,t+dy,r,b+dy,name);
 const A=(key:string,kind:PlanArea['kind'],l:number,t:number,r:number,b:number)=>area(key,kind,l,t+dy,r,b+dy);
 const P=(key:string,name:string,l:number,t:number,r:number,b:number)=>place(key,name,l,t+dy,r,b+dy);
 const rooms:PlanRoom[]=[R('r-north',String(69-n),n===2?594:497,461,777,570,
  n===2?'Кафедра гражданского права':n===3?'Зал судебных заседаний':n===5?'Зал учёного совета':undefined)];
 const areas:PlanArea[]=[{...A('stairs-north','stairs',777,461,884,551),walkable:true}];
 const places:PlanPlace[]=[];
 areas.push(A('stairs-west','stairs',360,981,435,1103),A('stairs-east','stairs',885,981,955,1103));
 if(n===2){
  rooms.push(R('r18','18',204,981,255,1103),R('r19','19',255,981,302,1103,'Диспетчерская'),R('r20','20',302,981,360,1103,'Международный отдел'),R('r21','21',491,981,583,1103,'Приёмная'),R('r22','22',729,981,833,1040),R('r23','23',955,981,1109,1103),R('r24','24',955,755,1077,912,'Учебный отдел'));
  places.push(P('hall1','Зал 1 (актовый зал)',306,461,497,912),P('hall2','Зал 2',955,461,1077,755));
  areas.push(A('unknown-nw','unknown',160,461,306,555),A('unknown-by-67','unknown',497,461,594,570),
   A('unknown-s0','unknown',149,981,204,1103),A('unknown-s1','unknown',435,981,491,1103),
   A('unknown-s2','unknown',583,981,676,1103),A('unknown-s3','unknown',676,981,729,1103),
   A('unknown-s4','unknown',729,1040,833,1103),A('unknown-s5','unknown',833,981,885,1103));
 }
 if(n===3){
  areas.push(A('unknown-nw','unknown',160,461,306,555),A('unknown-west','unknown',306,461,497,912),
   A('unknown-en','unknown',955,461,1077,613),A('unknown-es','unknown',955,852,1077,912),
   A('unknown-sw','unknown',149,981,204,1103),
   A('unknown-library-west-1','unknown',149,912,204,981),A('unknown-library-west-2','unknown',204,912,310,981),
   A('unknown-library-east','unknown',1004,912,1109,981));
  places.push({...P('reading-corner','Читательский зал',884,551,955,912),walkable:true,labelPoint:[910,730],labelRotation:-90,aliases:['Читальный зал']},
   {...P('reading-main','Читательский зал',310,912,1004,981),walkable:true,labelPoint:[657,946],aliases:['Читальный зал']},
   {...P('computer','Компьютерный зал',955,613,1077,852),labelRotation:-90},
   {...P('old-books','Зал старой книги',204,981,360,1103),approachPoint:[332,977]},
   {...P('reading-south','Читательский зал',435,981,885,1103),approachPoint:[680,977],aliases:['Читальный зал']},
   {...P('storage','Камера хранения',955,981,1109,1103),approachPoint:[979,977]});
 }
 if(n===4){
  rooms.push(R('r42','42',258,981,360,1103,'Кафедра коммерческого права'),R('r43','43',729,981,885,1103,'Кафедра теории и истории права и государства'),R('r44','44',955,981,1109,1103,'Кафедра гражданского процесса'),R('r45','45',1004,912,1109,981,'Кафедра конституционного и административного права'));
  const cuts=[461,557,613,699,804,912];const nums=['50','49','48','47','46'];
  nums.forEach((num,i)=>rooms.push(R('r'+num,num,955,cuts[i],1077,cuts[i+1])));
  areas.push(A('unknown-nw','unknown',160,461,497,555),A('unknown-west','unknown',306,555,497,912),
   A('unknown-sw','unknown',149,981,258,1103),A('unknown-wc','unknown',149,912,217,981));
  places.push(P('hall3','Зал 3',435,981,729,1103));
 }
 if(n===5){
  rooms.push(R('r51','51',213,981,267,1103),R('r52','52',267,981,360,1103),R('r53','53',955,981,1109,1103),R('r54','54',955,803,1077,912));
  places.push({...P('hall4','Зал 4',955,461,1077,803),approachPoint:[951,789]},P('hall5','Зал 5',435,981,642,1103),P('hall7','Зал 7',642,981,885,1103),
   {...P('hall6','Зал 6',884,461,955,757),walkable:true,labelPoint:[924,610],labelRotation:-90});
  areas.push(A('unknown-nw','unknown',160,461,497,555),A('unknown-west','unknown',306,555,497,912),A('unknown-sw','unknown',149,981,213,1103));
 }
 if(n===2||n===5)areas.push(A('wc-f','toilet-female',149,912,n===2?204:217,981),A('wc-m','toilet-male',1004,912,1109,981));

 const northStairs=[[791,492],[830,492],[875,492]];
 const southHall=[[231,946],[920,946],[991,946]];
 const paths=n===3?[
  [[791,492],[830,492],[830,513],[910,513],[910,730],[910,946]],
  [[332,946],[657,946],[680,946],[910,946],[979,946]],
  [[332,946],[332,977]],[[680,946],[680,977]],[[979,946],[979,977]],
 ]:n===5?[
  [[791,492],[830,492],[830,510],[924,510],[924,610],[924,757],[924,789],[924,946]],
  [[924,789],[951,789]],
  [[231,946],[924,946],[991,946]],
 ]:[southHall,[[920,946],[920,515],[920,492]],[[875,492],[920,492]],northStairs];
 return planFloor(id,n,`source-floor${n}.jpg`,{
  outline:[[160,461+dy],[1077,461+dy],[1077,912+dy],[1109,912+dy],[1109,1103+dy],[149,1103+dy],[149,912+dy],[306,912+dy],[306,555+dy],[160,555+dy]],
  courtyard:atrium(497,777,884,570+dy,551+dy,912+dy),
  rooms,areas,places,paths:paths.map(p=>p.map(([x,y])=>[x,y+dy])),
  stairLandings:{'stairs-north':[830,492+dy]},
  viewBox:{x:135,y:445+dy,width:990,height:675},
 });
}),planFloor(id,'basement','source-floor1.jpg',{
 label:'Цокольный этаж',outline:[[65,620],[248,620],[248,780],[140,780],[140,890],[65,890]],viewBox:{x:50,y:605,width:215,height:300},rooms:[],
 areas:[area('stairs-basement','stairs',65,792,140,890),area('unknown-basement','unknown',65,698,215,744)],
 places:[place('subscription','Научный абонемент',65,620,248,698)],
 paths:[[[100,789],[100,761],[231,761],[231,703]]],
})];

export const vo22StairLinks:StairLink[]=[
 ...[1,2,3,4].flatMap(n=>['north','west','east'].map(key=>({
  id:`${id}-stairs-${n}-${n+1}-${key}`,label:key==='north'?'Северная лестница':key==='west'?'Юго-западная лестница':'Юго-восточная лестница',from:{floorId:`${id}-f${n}`,stairId:`${id}-f${n}-stairs-${key}`},to:{floorId:`${id}-f${n+1}`,stairId:`${id}-f${n+1}-stairs-${key}`},cost:70,enabled:true,
 }))),
 {
  id:`${id}-stairs-1-basement`,label:'Лестница у аудитории 10',
  from:{floorId:`${id}-f1`,stairId:`${id}-f1-stairs-west`},
  to:{floorId:`${id}-fbasement`,stairId:`${id}-fbasement-stairs-basement`},
  cost:70,enabled:true,
 },
];
