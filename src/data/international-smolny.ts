import { planFloor, type PlanRoom, type PlanArea, type PlanPlace } from './plan-floor.ts';
import type { StairLink } from '../domain/building-routing.ts';
const id='international-smolny';
const rect=(l:number,t:number,r:number,b:number)=>[[l,t],[r,t],[r,b],[l,b]];
const row=(numbers:readonly string[],cuts:readonly number[],top:number,bottom:number):PlanRoom[]=>numbers.map((number,i)=>({key:`r-${number.replace(/[^0-9]/g,'-')}`,number,geometry:rect(cuts[i],top,cuts[i+1],bottom)}));
const column=(numbers:readonly string[],cuts:readonly number[],left:number,right:number):PlanRoom[]=>numbers.map((number,i)=>({key:`r${number}`,number,geometry:rect(left,cuts[i],right,cuts[i+1])}));
// Общий ступенчатый профиль южных выступов; слева — зеркальное отражение.
const southProfile=[[486,0],[557,0],[557,30],[540,30],[540,42],[533,42],[533,46],[511,46],[511,42],[502,42],[502,31],[486,31],[486,25],[482,25],[482,6],[486,6]];
const southProjection=(top:number,height:number,west=false)=>southProfile.map(([x,y])=>[west?604-x:x,top+y*height/46]);
export const internationalMaps=[1,2,3].map(n=>{
 const rooms:PlanRoom[]=[],areas:PlanArea[]=[],places:PlanPlace[]=[];
 const westBottom=n===1?125:n===2?127:126;
 const eastTop=n===1?132:134;
 const southWest=southProjection(westBottom,177-westBottom,true);
 const southEast=southProjection(eastTop,n===1?46:43);
 const stairs=(key:string,l:number,t:number,r:number,b:number)=>areas.push({key,kind:'stairs',walkable:true,geometry:rect(l,t,r,b)});
 if(n===1){
  rooms.push(...row(['110','111'],[94,119,142],0,26),{key:'r109',number:'109',geometry:rect(47,0,76,26)},...row(['113','114'],[168,191,215],-27,26),{key:'r115',number:'115',geometry:rect(215,12,239,26)},{key:'r-116',number:'116',geometry:rect(239,-12,254,0)},{key:'r-117',number:'117',geometry:rect(254,-12,273,12)},...row(['129','131','133'],[311,332,350,369],-12,12),...row(['134','135','136','137','138','139'],[401,420,438,455,473,490,508],0,32),
   ...column(['108','107','106','105'],[26,52,77,101,125],47,76),...column(['140','141','142'],[-112,-74,-36,4],535,557),...column(['143','144','145'],[44,66,88,110],525,557),
   {key:'r123',number:'123',geometry:rect(273,-65,292,-41)}, {key:'r124',number:'124',geometry:rect(273,-117,292,-91)},{key:'r125',number:'125',geometry:rect(310,-117,330,-91)},
   {key:'r118',number:'118',geometry:rect(254,32,273,58)},
   ...row(['128','130','132'],[311,332,350,369],32,58),
   {key:'r100',number:'100',labelPoint:[82,145],geometry:southWest},
   {key:'r150-152',number:'150–152',labelPoint:[521,146],aliases:['150','151','152'],geometry:southEast});
  areas.push({key:'wc-n-m',kind:'toilet-male',geometry:rect(273,-91,292,-78)},{key:'wc-n-f',kind:'toilet-female',geometry:rect(273,-78,292,-65)},
   {key:'wc-e-m',kind:'toilet-male',geometry:rect(535,4,557,24)},{key:'wc-e-f',kind:'toilet-female',geometry:rect(525,24,557,44)},
   {key:'transition',kind:'unknown',geometry:rect(525,110,557,132)});
  stairs('stairs-west',76,0,94,20);stairs('stairs-central',215,-12,239,12);stairs('stairs-east',508,-7,535,12);
  places.push({key:'canteen-west',name:'Столовая',geometry:rect(142,-27,168,0)},
   {key:'canteen-north',name:'Столовая',geometry:rect(273,-12,292,12)},
   {key:'cloakroom',name:'Гардероб',kind:'cloakroom',geometry:rect(273,32,292,58)});
  places.push({key:'entrance',name:'Вход',kind:'entrance',geometry:rect(292,14,310,30),labelPoint:[301,22]});
 }else if(n===2){
  rooms.push(...column(['208','207','206','205'],[0,27,52,77,98],47,76),...row(['209','210','211','212'],[94,115,135,154,171],0,26),...row(['213','214'],[143,194,215],-30,0),{key:'r215',number:'215',geometry:rect(215,-14,254,0)},
   {key:'r216',number:'216',name:'Актовый зал',geometry:rect(254,-18,358,58)},
   {key:'r217',number:'217',geometry:rect(358,0,376,32)},...row(['218','219','220','221','222','223','224'],[387,404,422,439,457,474,491,508],0,32),
   {key:'r225',number:'225',geometry:rect(525,-113,557,-98)},...column(['226','227','228','229','230','231'],[-98,-82,-66,-50,-34,-18,0],535,557),...column(['232','233','234','235'],[43,64,85,106,eastTop],525,557));
  areas.push({key:'wc-west-f',kind:'toilet-female',geometry:rect(177,0,195,26)},{key:'wc-west-m',kind:'toilet-male',geometry:rect(195,0,209,26)},
   {key:'wc-east-m',kind:'toilet-male',geometry:rect(535,0,557,21)},{key:'wc-east-f',kind:'toilet-female',geometry:rect(525,21,557,43)},
   {key:'unknown-sw',kind:'unknown',geometry:southWest},
   {key:'unknown-se',kind:'unknown',geometry:southEast});
  stairs('stairs-west',76,0,94,20);stairs('stairs-central',215,0,239,26);stairs('stairs-east',508,-10,535,12);stairs('stairs-between',376,0,387,30);
 }else{
  rooms.push(...column(['307','306','305','304','303','302'],[0,23,47,72,95,110,126],47,76),...row(['308','309'],[94,119,143],0,24),
   {key:'r310-311',number:'310–311',aliases:['310','311'],name:'Читальный зал',geometry:rect(143,-29,215,24)}, {key:'r312',number:'312',geometry:rect(215,-13,254,24)},
   ...row(['313','315','316','317','318','319'],[358,383,408,433,458,483,508],0,31),...column(['320','321','322','323','324','325'],[10,29,49,69,89,108,eastTop],525,557));
  areas.push({key:'unknown-central',kind:'unknown',geometry:rect(254,-13,358,56)},
   {key:'wc-east',kind:'toilet',geometry:rect(535,-7,557,10)},
   {key:'unknown-sw',kind:'unknown',geometry:southWest},
   {key:'unknown-se',kind:'unknown',geometry:southEast});
  stairs('stairs-west',76,0,94,20);stairs('stairs-east',508,-7,535,10);
 }
 // Наружный контур следует двум Г-крыльям, северному выступу и южным ризалитам.
 const outline=n===1?[[47,0],[142,0],[142,-27],[215,-27],[215,-12],[292,-12],[292,-41],[273,-41],[273,-117],[330,-117],[330,-91],[311,-91],[311,-12],[369,-12],[369,0],[508,0],[508,-7],[525,-7],[525,-112],[557,-112],...southEast.slice(2),southEast[0],[508,eastTop],[508,52],[369,52],[369,58],[311,58],[311,32],[292,32],[292,58],[254,58],[254,42],[98,42],[98,westBottom],southWest[0],...southWest.slice(2).reverse(),southWest[1]]:
 [[47,0],[143,0],[143,n===2?-30:-29],[215,n===2?-30:-29],[215,n===2?-14:-13],[254,n===2?-14:-13],[254,n===2?-18:-13],[358,n===2?-18:-13],[358,0],[508,0],[508,n===2?-10:-7],...(n===2?[[525,-10],[525,-113],[557,-113]]:[[557,-7]]),...southEast.slice(2),southEast[0],[508,eastTop],[508,n===2?48:56],[358,n===2?48:56],[358,n===2?58:56],[254,n===2?58:56],[254,42],[98,42],[98,westBottom],southWest[0],...southWest.slice(2).reverse(),southWest[1]];
 const paths=n===1?[[[86,30],[86,115]],[[86,30],[246,30],[246,22],[301,22],[379,22],[379,44],[516,44],[516,112]],[[301,22],[301,-31],[301,-105]],[[516,44],[516,-2],[530,-2],[530,-90]]]:[[[86,36],[86,115]],[[86,36],[174,36],[212,36],[246,36]],[[379,40],[516,40],[516,112]],...(n===2?[[[516,40],[516,-4],[530,-4],[530,-94]],[[174,36],[174,2]],[[212,36],[212,2]]]:[])];
 return planFloor(id,n,'source-floors1-3-screenshot.jpg',{outline,rooms,areas,places,paths,wallPositions:[0.5,0.25,0.75,0.125,0.875,0.1875,0.8125,0.375,0.625],viewBox:{x:38,y:-125,width:528,height:312}});
});
export const internationalStairLinks:StairLink[]=[1,2].flatMap(n=>['west','east'].map(key=>({id:`${id}-stairs-${n}-${n+1}-${key}`,label:key==='west'?'Западная лестница':'Восточная лестница',from:{floorId:`${id}-f${n}`,stairId:`${id}-f${n}-stairs-${key}`},to:{floorId:`${id}-f${n+1}`,stairId:`${id}-f${n+1}-stairs-${key}`},cost:40,enabled:true})));
