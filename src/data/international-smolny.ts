import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const id='international-smolny';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const row=(numbers:readonly string[],cuts:readonly number[],top:number,bottom:number):PlanRoom[]=>numbers.map((number,i)=>({key:`r-${number.replace(/[^0-9]/g,'-')}`,number,geometry:rect(cuts[i],top,cuts[i+1],bottom)}));
const column=(numbers:readonly string[],cuts:readonly number[],left:number,right:number):PlanRoom[]=>numbers.map((number,i)=>({key:`r${number}`,number,geometry:rect(left,cuts[i],right,cuts[i+1])}));
export const internationalMaps=[1,2,3].map(n=>{
 const rooms:PlanRoom[]=[],areas:PlanArea[]=[],places:PlanPlace[]=[];
 const stairs=(key:string,l:number,t:number,r:number,b:number)=>areas.push({key,kind:'stairs',walkable:true,geometry:rect(l,t,r,b)});
 if(n===1){
  rooms.push(...row(['110','111'],[94,119,142],0,26),{key:'r109',number:'109',geometry:rect(47,0,76,26)},...row(['113','114'],[168,191,215],-27,26),{key:'r115',number:'115',geometry:rect(215,12,239,26)},...row(['116','117'],[239,273,292],-12,12),...row(['129','131','133'],[311,332,350,369],-12,12),...row(['134','135','136','137','138','139'],[401,420,438,455,473,490,508],0,32),
   ...column(['108','107','106','105'],[26,52,77,101,125],47,76),...column(['140','141','142'],[-112,-76,-37,0],526,557),...column(['143','144','145'],[42,74,98,125],526,557),
   {key:'r123',number:'123',geometry:rect(273,-65,292,-41)}, {key:'r124',number:'124',geometry:rect(273,-117,292,-91)},{key:'r125',number:'125',geometry:rect(310,-117,330,-91)},
   {key:'r118',number:'118',geometry:rect(254,32,273,58)},
   {key:'r128-132',number:'128/130/132',aliases:['128','130','132'],geometry:rect(311,32,369,58)},
   {key:'r100',number:'100',geometry:[[47,125],[111,125],[111,132],[117,132],[117,154],[106,154],[106,169],[94,169],[94,177],[71,177],[71,169],[63,169],[63,154],[47,154]]},
   {key:'r150-152',number:'150–152',labelPoint:[523,143],aliases:['150','151','152'],geometry:[[489,131],[526,131],[526,125],[557,125],[557,154],[542,154],[542,169],[529,169],[529,177],[506,177],[506,169],[498,169],[498,154],[489,154]]});
  areas.push({key:'wc-n-m',kind:'toilet-male',geometry:rect(273,-91,292,-78)},{key:'wc-n-f',kind:'toilet-female',geometry:rect(273,-78,292,-65)},
   {key:'wc-e-m',kind:'toilet-male',geometry:rect(537,4,557,24)},{key:'wc-e-f',kind:'toilet-female',geometry:rect(537,24,557,42)},
   {key:'unknown-nw',kind:'unknown',geometry:rect(142,-27,168,26)},{key:'unknown-119',kind:'unknown',geometry:rect(273,32,292,58)});
  stairs('stairs-west',76,0,94,20);stairs('stairs-central',215,-12,239,12);stairs('stairs-east',508,0,526,12);
  places.push({key:'entrance',name:'Вход',kind:'entrance',geometry:rect(292,14,310,30),labelPoint:[301,22]});
 }else if(n===2){
  rooms.push(...column(['208','207','206','205'],[0,27,52,77,98],47,76),...row(['209','210','211','212'],[94,115,135,154,177],0,26),...row(['213','214'],[143,194,215],-30,0),{key:'r215',number:'215',geometry:rect(215,-14,254,0)},
   {key:'r216',number:'216',name:'Актовый зал',geometry:rect(254,-18,358,58)},
   {key:'r217',number:'217',geometry:rect(358,0,376,32)},...row(['218','219','220','221','222','223','224'],[387,405,424,442,460,479,496,513],0,32),
   ...column(['225','226','227','228','229','230','231'],[-113,-96,-78,-60,-41,-21,-2,18],526,557),...column(['232','233','234','235'],[43,65,88,109,127],526,557));
  areas.push({key:'wc-west-f',kind:'toilet-female',geometry:rect(177,0,195,26)},{key:'wc-west-m',kind:'toilet-male',geometry:rect(195,0,215,26)},
   {key:'wc-east-m',kind:'toilet-male',geometry:rect(537,18,557,34)},{key:'wc-east-f',kind:'toilet-female',geometry:rect(537,34,557,43)},
   {key:'unknown-sw',kind:'unknown',geometry:[[47,127],[109,127],[109,134],[117,134],[117,154],[106,154],[106,170],[94,170],[94,177],[71,177],[71,170],[63,170],[63,154],[47,154]]},
   {key:'unknown-se',kind:'unknown',geometry:[[489,134],[526,134],[526,127],[557,127],[557,154],[542,154],[542,170],[529,170],[529,177],[506,177],[506,170],[498,170],[498,154],[489,154]]});
  stairs('stairs-west',76,0,94,20);stairs('stairs-central',215,0,239,26);stairs('stairs-east',513,-6,526,18);
 }else{
  rooms.push(...column(['307','306','305','304','303','302'],[0,23,47,72,95,110,126],47,76),...row(['308','309'],[94,119,143],0,24),
   {key:'r310-311',number:'310–311',aliases:['310','311'],name:'Читальный зал',geometry:rect(143,-29,215,24)}, {key:'r312',number:'312',geometry:rect(215,-13,254,24)},
   ...row(['313','315','316','317','318','319'],[358,386,412,437,461,486,513],0,31),...column(['320','321','322','323','324','325'],[10,29,49,69,89,108,127],526,557));
  areas.push({key:'unknown-central',kind:'unknown',geometry:rect(254,-13,358,56)},
   {key:'wc-east',kind:'toilet',geometry:rect(537,-7,557,10)},
   {key:'unknown-sw',kind:'unknown',geometry:[[47,126],[109,126],[109,134],[117,134],[117,154],[106,154],[106,170],[94,170],[94,177],[71,177],[71,170],[63,170],[63,154],[47,154]]},
   {key:'unknown-se',kind:'unknown',geometry:[[489,134],[526,134],[526,127],[557,127],[557,154],[542,154],[542,170],[529,170],[529,177],[506,177],[506,170],[498,170],[498,154],[489,154]]});
  stairs('stairs-west',76,0,94,20);stairs('stairs-east',513,-7,537,10);
 }
 const westBottom=n===1?125:n===2?127:126;
 // Наружный контур следует двум Г-крыльям, северному выступу и южным ризалитам.
 const outline=n===1?[[47,0],[142,0],[142,-27],[215,-27],[215,-12],[273,-12],[273,-117],[330,-117],[330,-91],[311,-91],[311,-12],[369,-12],[369,0],[508,0],[508,-112],[557,-112],[557,154],[542,154],[542,169],[529,169],[529,177],[506,177],[506,169],[498,169],[498,154],[489,154],[489,131],[508,131],[508,64],[369,64],[369,58],[311,58],[311,32],[292,32],[292,58],[254,58],[254,42],[98,42],[98,125],[111,125],[111,132],[117,132],[117,154],[106,154],[106,169],[94,169],[94,177],[71,177],[71,169],[63,169],[63,154],[47,154]]:
 [[47,0],[143,0],[143,n===2?-30:-29],[215,n===2?-30:-29],[215,n===2?-14:-13],[254,n===2?-14:-13],[254,n===2?-18:-13],[358,n===2?-18:-13],[358,0],[508,0],[508,n===2?-113:-7],[557,n===2?-113:-7],[557,154],[542,154],[542,170],[529,170],[529,177],[506,177],[506,170],[498,170],[498,154],[489,154],[489,134],[508,134],[508,64],[358,64],[358,n===2?58:56],[254,n===2?58:56],[254,42],[98,42],[98,westBottom],[109,westBottom],[109,134],[117,134],[117,154],[106,154],[106,170],[94,170],[94,177],[71,177],[71,170],[63,170],[63,154],[47,154]];
 const paths=n===1?[[[86,30],[86,115]],[[86,30],[246,30],[246,22],[301,22],[379,22],[379,44],[516,44],[516,112]],[[301,22],[301,-31],[301,-105]],[[516,44],[516,-90]]]:[[[86,36],[86,115]],[[86,36],[246,36]],[[379,44],[516,44],[516,112]],...(n===2?[[[516,44],[516,-90]]]:[])];
 return planFloor(id,n,'source-floors1-3-screenshot.jpg',{outline,rooms,areas,places,paths,viewBox:{x:38,y:-125,width:528,height:312}});
});
export const internationalStairLinks:StairLink[]=[1,2].flatMap(n=>['west','east'].map(key=>({id:`${id}-stairs-${n}-${n+1}-${key}`,label:key==='west'?'Западная лестница':'Восточная лестница',from:{floorId:`${id}-f${n}`,stairId:`${id}-f${n}-stairs-${key}`},to:{floorId:`${id}-f${n+1}`,stairId:`${id}-f${n+1}-stairs-${key}`},cost:40,enabled:true})));
