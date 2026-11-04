import { roomCenter, type Floor, type MapArea, type Place, type Point, type Room } from '../domain/map.ts';
import type { FloorMap } from './floor-maps.ts';
import type { StairLink } from '../domain/building-routing.ts';
import { approximateFloorGraph } from '../domain/approximate-graph.ts';
import { sociologyDescriptions, sociologyNames } from './sociology-legend.ts';
import { createServiceSymbols } from '../map/symbols.ts';

// Опорные координаты общих стен: фасады, края рядов и поперечные границы.
const axes = {
  westFacade: 63,
  westRoomEdge: 130,
  westStairEdge: 134,
  westInner: 166,
  westCrossTop: 252,
  crossBottom: 316,
  southTop: 434,
  centralNotch: 461,
  eastRoomEdge: 500,
  eastInner: 571,
  eastFacade: 617,
  southBase: 495.5,
  westTop: 36.76,
  eastTop: 42.89,
  centralTop: 219.5,
  thirdWestFacade: 62.37,
  thirdWestStairEdge: 132.9,
  thirdWestInner: 164.58,
  thirdEastRoomEdge: 495.23,
  thirdEastInner: 565.51,
  thirdEastFacade: 611.05,
  thirdCentralNotch: 456.62,
  thirdCrossBottom: 316.5,
};

// Координаты PDF pt, начало сверху слева. Прямые общие стены сверены с векторными линиями PDF.
const polygon = (points: readonly (readonly [number, number])[]): readonly Point[] => points.map(([x, y]) => ({ x, y }));
const rect = (left: number, top: number, right: number, bottom: number) => polygon([[left, top], [right, top], [right, bottom], [left, bottom]]);
const source: Room['source'] = { file: 'Соцфак_карта Смольного.pdf', verification: 'image-only', checkedAt: '2026-11-04' };
const floorId = (n: number) => `sociology-smolny-f${n}`;
const id = (n: number, key: string) => `${floorId(n)}-${key}`;
function room(n: number, key: string, number: string, geometry: readonly Point[], extra: Partial<Room> = {}): Room {
  return { id: id(n, key), floorId: floorId(n), number, geometry, source, ...extra };
}
function row(n: number, numbers: readonly string[], cuts: readonly number[], top: number, bottom: number): Room[] {
  return numbers.map((number, i) => room(n, `r${number.replace('А', 'a')}`, number, rect(cuts[i], top, cuts[i + 1], bottom)));
}
function column(n: number, numbers: readonly string[], cuts: readonly number[], left: number, right: number): Room[] {
  return numbers.map((number, i) => room(n, `r${number.replace('А', 'a')}`, number, rect(left, cuts[i], right, cuts[i + 1])));
}
function area(n: number, key: string, kind: MapArea['kind'], geometry: readonly Point[]): MapArea {
  return { id: id(n, key), kind, geometry, ...(kind === 'stairs' ? { walkable: true } : {}) };
}
// Общая форма листов 1/2/4; локальная верхняя граница центрального крыла отличается на первом.
function outline(n: number) {
  const top = n === 1 ? 159 : 158.5;
  return polygon([[25,axes.westTop],[178,axes.westTop],[178,96],[axes.westInner,96],[axes.westInner,axes.centralTop],[204,axes.centralTop],
    [204,top],[axes.centralNotch,top],[axes.centralNotch,n === 4 ? axes.centralTop : 207.5],[axes.eastRoomEdge,n === 4 ? axes.centralTop : 207.5],
    [axes.eastRoomEdge,axes.eastTop],[764.5,axes.eastTop],[764.5,21],[813,21],[813,141.81],[axes.eastFacade,141.81],
    [axes.eastFacade,axes.southTop],[717,axes.southTop],[717,axes.southBase],[466,axes.southBase],[466,axes.southTop],[axes.eastRoomEdge,axes.southTop],
    [axes.eastRoomEdge,317],[axes.centralNotch,317],[axes.centralNotch,308.59],[266,308.59],[266,axes.crossBottom],[233.5,axes.crossBottom],
    [233.5,axes.southTop],[273,axes.southTop],[273,axes.southBase],[34,axes.southBase],[34,axes.southTop],[axes.westFacade,axes.southTop],
    [axes.westFacade,axes.crossBottom],[30,axes.crossBottom],[30,axes.westCrossTop],[axes.westFacade,axes.westCrossTop],[axes.westFacade,96],[25,96]]);
}

const firstRooms: Room[] = [
  room(1,'r115','115',rect(25,axes.westTop,96.5,96)),
  ...column(1,['113','111','109','107'],[96,126.06,157.13,187.78,axes.centralTop],axes.westFacade,axes.westRoomEdge),
  room(1,'r105','105',rect(30,axes.westCrossTop,93.58,axes.crossBottom)),
  room(1,'r101-103','101/103',rect(axes.westFacade,axes.crossBottom,axes.westStairEdge,axes.southTop),{ aliases:['101','103'], name:'Центр прикладной социологии' }),
  ...column(1,['104','102'],[axes.crossBottom,360.68,397.01],axes.westInner,233.5),
  room(1,'r100','100',polygon([[axes.westInner,397.01],[233.5,397.01],[233.5,axes.southTop],
    [273,axes.southTop],[273,axes.southBase],[208.5,axes.southBase],[208.5,axes.southTop],[axes.westInner,axes.southTop]]),
    {labelPoint:{x:199.75,y:415.5}}),
  room(1,'r106','106',rect(213,252.12,266,axes.crossBottom)),
  room(1,'r108','108',rect(266,243.8,403,308.59),{ description:'Аудитория' }),
  room(1,'r110','110',rect(403,243.8,axes.centralNotch,308.59)),
  room(1,'r112','112',rect(axes.centralNotch,260,axes.eastRoomEdge,317),{name:'Управление по работе с молодежью'}),
  room(1,'r114','114',rect(axes.eastRoomEdge,260,545,axes.crossBottom)),
  ...column(1,['137','138'],[358,397,axes.southTop],axes.eastRoomEdge,axes.eastInner),
  room(1,'r135','135',rect(615.5,axes.southTop,717,axes.southBase),{ description:'Аудитория' }),
  ...column(1,['142','140'],[axes.eastTop,97.17,170],axes.eastRoomEdge,axes.eastInner),
  ...row(1,['143','144'],[614.5,713,764.5],axes.eastTop,97.17),
  room(1,'r145','145',polygon([[764.5,21],[813,21],[813,141.81],[764.5,141.81]])),
];
const firstAreas = [
  area(1,'stairs-west','stairs',rect(93.58,axes.westCrossTop,axes.westStairEdge,axes.crossBottom)),
  area(1,'stairs-southwest','stairs',rect(axes.westStairEdge,axes.southTop,208.5,axes.southBase)),
  area(1,'stairs-central','stairs',rect(412.5,159,axes.centralNotch,axes.centralTop)),
  area(1,'stairs-northeast','stairs',rect(axes.eastInner,axes.eastTop,614.5,97.17)),
  area(1,'wc-north','toilet-male',rect(axes.eastRoomEdge,170,axes.eastInner,209)),
  area(1,'wc-south','toilet-female',rect(axes.eastRoomEdge,axes.crossBottom,axes.eastInner,358)),
  area(1,'unknown-north','unknown',rect(204,159,412.5,axes.centralTop)),
  area(1,'unknown-southwest','unknown',rect(34,axes.southTop,axes.westStairEdge,axes.southBase)),
  area(1,'unknown-middle','unknown',rect(545,260,axes.eastInner,axes.crossBottom)),
];
const entrance: Place = { id:id(1,'entrance'),floorId:floorId(1),kind:'entrance',name:'Вход',
  geometry:rect(585,478,603,494),labelPoint:{x:594,y:486},source };

const cloakroom: Place = { id:id(1,'cloakroom'),floorId:floorId(1),kind:'facility',name:'Гардероб',
  geometry:rect(466,axes.southTop,axes.eastInner,axes.southBase),source };

const secondRooms: Room[] = [
  room(2,'r222','222',rect(117,axes.westTop,178,96),{ name:'Студенческий совет' }),
  ...column(2,['219','215','211'],[96,136,177.75,axes.centralTop],axes.westFacade,axes.westRoomEdge),
  room(2,'r209','209',rect(30,axes.westCrossTop,93.58,axes.crossBottom)),
  ...column(2,['207','205','203'],[axes.crossBottom,356.5,395.16,axes.southTop],axes.westFacade,axes.westStairEdge),
  room(2,'r201','201',polygon([[34,axes.southTop],[axes.westStairEdge,axes.southTop],[axes.westStairEdge,axes.southBase],[34,axes.southBase]])),
  room(2,'r202','202',rect(207,axes.southTop,273,axes.southBase)),
  room(2,'r204','204',rect(axes.westInner,403,233.5,axes.southTop)),
  ...column(2,['208','206'],[343.25,373.12,403],184,233.5),
  room(2,'r210','210',rect(axes.westInner,axes.crossBottom,233.5,343.25)),
  ...row(2,['212А','212'],[axes.westInner,213,266],252.12,axes.crossBottom),
  room(2,'r216','216',rect(266,243.8,axes.centralNotch,308.59)),
  room(2,'r218','218',rect(axes.centralNotch,260,axes.eastRoomEdge,317),{name:'Социальная клиника'}),
  ...row(2,['223','225','227','229'],[204,255.25,306.5,358,409.5],158.5,axes.centralTop),
  ...column(2,['244','243'],[axes.eastTop,119,170],axes.eastRoomEdge,axes.eastInner),
  ...row(2,['242','248'],[614.5,701,764.5],axes.eastTop,97.17),
  room(2,'r256','256',rect(axes.eastRoomEdge,353.5,axes.eastInner,axes.southTop)),
  room(2,'r259','259',rect(466,axes.southTop,520,axes.southBase),{description:'Деканат'}),
  room(2,'r260','260',rect(520,458,580.5,axes.southBase),{description:'Деканат'}),
  room(2,'r262','262',polygon([[615.5,axes.southTop],[717,axes.southTop],[717,axes.southBase],[580.5,axes.southBase],[580.5,458],[615.5,458]]),{labelPoint:{x:662,y:472},description:'Деканат'}),
];
const secondAreas = [
  area(2,'stairs-west','stairs',rect(93.58,axes.westCrossTop,axes.westStairEdge,axes.crossBottom)),
  area(2,'stairs-southwest','stairs',rect(axes.westStairEdge,axes.southTop,207,axes.southBase)),
  area(2,'stairs-central','stairs',rect(409.5,158.5,axes.centralNotch,axes.centralTop)),
  area(2,'stairs-northeast','stairs',rect(axes.eastInner,axes.eastTop,614.5,97.17)),
  area(2,'wc-north','toilet-female',rect(axes.eastRoomEdge,170,axes.eastInner,209)),
  area(2,'wc-south','toilet-male',rect(axes.eastRoomEdge,axes.crossBottom,axes.eastInner,353.5)),
  area(2,'unknown-northwest','unknown',rect(25,axes.westTop,117,96)),
  area(2,'unknown-east','unknown',rect(axes.eastRoomEdge,260,axes.eastInner,axes.crossBottom)),
];

const thirdOutline = polygon([[25,axes.westTop],[176.46,axes.westTop],[176.46,96],[axes.thirdWestInner,96],[axes.thirdWestInner,axes.centralTop],
  [202.2,axes.centralTop],[202.2,158.5],[axes.thirdCentralNotch,158.5],[axes.thirdCentralNotch,axes.centralTop],[axes.thirdEastRoomEdge,axes.centralTop],
  [axes.thirdEastRoomEdge,axes.eastTop],[755.58,axes.eastTop],[755.58,21],[805.08,21],[805.08,141.81],[axes.thirdEastFacade,141.81],
  [axes.thirdEastFacade,axes.southTop],[710.05,axes.southTop],[710.05,axes.southBase],[461.57,axes.southBase],[461.57,axes.southTop],
  [axes.thirdEastRoomEdge,axes.southTop],[axes.thirdEastRoomEdge,317],[axes.thirdCentralNotch,317],[axes.thirdCentralNotch,308.59],[263.58,308.59],[263.58,axes.thirdCrossBottom],
  [231.4,axes.thirdCrossBottom],[231.4,axes.southTop],[270.51,axes.southTop],[270.51,axes.southBase],[33.93,axes.southBase],[33.93,axes.southTop],
  [axes.thirdWestFacade,axes.southTop],[axes.thirdWestFacade,axes.crossBottom],[29.93,axes.crossBottom],[29.93,axes.westCrossTop],[axes.thirdWestFacade,axes.westCrossTop],[axes.thirdWestFacade,96],[25,96]]);
const thirdRooms: Room[] = [
  ...row(3,['323','325'],[25,97.27,176.46],axes.westTop,96),
  ...column(3,['321','319','317','315'],[96,126.06,157.13,187.78,218.5],axes.thirdWestFacade,128.94),
  room(3,'r313','313',rect(axes.thirdWestFacade,218.5,108.65,axes.westCrossTop)),
  room(3,'r311','311',rect(29.93,axes.westCrossTop,92.89,axes.crossBottom)),
  ...column(3,['309','307','337'],[axes.crossBottom,356.5,395.16,axes.southTop],axes.thirdWestFacade,axes.thirdWestStairEdge),
  room(3,'r334-336','334/336',polygon([[33.93,axes.southTop],[axes.thirdWestFacade,axes.southTop],[axes.thirdWestFacade,445],[axes.thirdWestStairEdge,445],[axes.thirdWestStairEdge,axes.southBase],[33.93,axes.southBase]]),{aliases:['334','336'],name:'Кафедра теории и истории социологии',labelPoint:{x:83.4,y:470}}),
  room(3,'r302','302',rect(205.17,axes.southTop,270.51,axes.southBase),{name:'Кафедра социологии культуры и коммуникаций'}),
  room(3,'r304','304',rect(axes.thirdWestInner,345,231.4,axes.southTop)),
  room(3,'r314-south','314',rect(axes.thirdWestInner,axes.thirdCrossBottom,231.4,345),{section:'Южный ряд'}),
  ...row(3,['318','316'],[axes.thirdWestInner,197.25,229.92],252.12,axes.thirdCrossBottom),
  room(3,'r314-north','314',rect(229.92,252.12,263.58,axes.thirdCrossBottom),{section:'Центральный ряд'}),
  ...row(3,['320','322','324'],[263.58,322.73,381.88,axes.thirdCentralNotch],243.8,308.59),
  room(3,'r326','326',rect(axes.thirdCentralNotch,265,axes.thirdEastRoomEdge,317)),
  room(3,'r327','327',rect(202.2,158.5,282.07,215),{name:'Кафедра социологии молодежи и молодежной политики'}),
  room(3,'r329','329',rect(282.07,158.5,406.09,215)),
  ...column(3,['301','301А'],[axes.eastTop,77,119],axes.thirdEastRoomEdge,axes.thirdEastInner),
  room(3,'r342','342',rect(axes.thirdEastRoomEdge,170,axes.thirdEastInner,221)),
  ...column(3,['328','330'],[358,397,axes.southTop],axes.thirdEastRoomEdge,axes.thirdEastInner),
  room(3,'r332','332',rect(461.57,axes.southTop,515.03,axes.southBase)),
  room(3,'r305a','305А',rect(515.03,458,609.57,axes.southBase)),
  room(3,'r305','305',rect(609.57,axes.southTop,710.05,axes.southBase),{name:'Кафедра культурной антропологии и этнической социологии'}),
];
const thirdAreas = [
  area(3,'stairs-west','stairs',rect(92.89,axes.westCrossTop,axes.thirdWestStairEdge,axes.crossBottom)),
  area(3,'stairs-southwest','stairs',rect(axes.thirdWestStairEdge,axes.southTop,205.17,axes.southBase)),
  area(3,'stairs-central','stairs',rect(406.09,158.5,axes.thirdCentralNotch,215)),
  area(3,'stairs-northeast','stairs',rect(axes.thirdEastInner,axes.eastTop,609.57,97.17)),
  area(3,'wc-north','toilet-female',rect(axes.thirdEastRoomEdge,119,axes.thirdEastInner,170)),
  area(3,'wc-south','toilet-male',rect(axes.thirdEastRoomEdge,axes.crossBottom,axes.thirdEastInner,358)),
  area(3,'unknown-east','unknown',rect(axes.thirdEastRoomEdge,283,axes.thirdEastInner,axes.crossBottom)),
];
const fourthRooms = column(4,['403','404','405','406'],[170,234.5,295.5,364.75,axes.southTop],axes.eastRoomEdge,axes.eastInner);
const fourthAreas = [
  area(4,'stairs-northeast','stairs',rect(axes.eastInner,axes.eastTop,615.5,97.17)),
  area(4,'unknown-north','unknown',rect(axes.eastRoomEdge,axes.eastTop,axes.eastInner,170)),
  area(4,'unknown-east','unknown',polygon([[615.5,axes.eastTop],[764.5,axes.eastTop],[764.5,21],[813,21],[813,141.81],[axes.eastFacade,141.81],[axes.eastFacade,axes.southTop],[615.5,axes.southTop]])),
  // Серое крыло без подписей/лестниц не становится транзитом; контур остаётся виден.
  area(4,'unknown-wing','unknown',polygon([[25,axes.westTop],[178,axes.westTop],[178,96],[axes.westInner,96],[axes.westInner,axes.centralTop],
    [204,axes.centralTop],[204,158.5],[axes.centralNotch,158.5],[axes.centralNotch,axes.centralTop],[axes.eastRoomEdge,axes.centralTop],[axes.eastRoomEdge,317],[axes.centralNotch,317],[axes.centralNotch,308.59],
    [266,308.59],[266,axes.crossBottom],[233.5,axes.crossBottom],[233.5,axes.southTop],[273,axes.southTop],[273,axes.southBase],[34,axes.southBase],
    [34,axes.southTop],[axes.westFacade,axes.southTop],[axes.westFacade,axes.crossBottom],[30,axes.crossBottom],[30,axes.westCrossTop],[axes.westFacade,axes.westCrossTop],[axes.westFacade,96],[25,96]])),
  area(4,'unknown-south','unknown',polygon([[466,axes.southTop],[717,axes.southTop],[717,axes.southBase],[466,axes.southBase]])),
];

// Оси только явно нарисованных коридоров; у каждого ответвления общий узел.
const westPaths = (x: number, lowerX: number, centralX: number, northY: number, startY: number, southY: number) => [
  polygon([[x,startY],[x,235],[centralX,235],[594,235],[594,111],[594,65]]),
  polygon([[x,235],[lowerX,235],[lowerX,465]]),
  polygon([[centralX,235],[centralX,northY]]),
  polygon([[594,235],[594,southY]]),
  polygon([[594,111],[742,111]]),
];
function makeMap(n: number, rooms: readonly Room[], areas: readonly MapArea[], outside: readonly Point[], paths: readonly (readonly Point[])[], places: readonly Place[] = []): FloorMap {
  const floor: Floor = {id:floorId(n),buildingId:'sociology-smolny',label:`${n} этаж`,
    viewBox:{x:15,y:11,width:808,height:495},resource:`assets/maps/sociology-smolny/floor${n}.svg`};
  const routingObstacles = [...rooms.map(r=>r.geometry),...areas.filter(a=>!a.walkable).map(a=>a.geometry),...places.filter(p=>p.kind!=='entrance').map(p=>p.geometry)];
  const {graph} = approximateFloorGraph(floor.id,[...rooms,...places.filter(p=>p.kind!=='entrance')],outside,routingObstacles,paths,
    [0.5,0.25,0.75,0.125,0.875,0.0625,0.9375],areas.filter(a=>a.kind==='stairs'));
  // Вход — точка коридора, а не условная дверь снаружи зоны касания.
  for (const place of places.filter(p=>p.kind==='entrance')) {
    const point = roomCenter(place);
    const node = graph.nodes.find(node=>node.x===point.x && node.y===point.y);
    if (!node) throw new Error(`Вход ${place.id} не совпадает с узлом коридора`);
    graph.entrances = [...graph.entrances, {roomId:place.id,nodeId:node.id}];
  }
  return {floor,rooms:rooms.map(r=>({...r,
    ...(sociologyDescriptions[r.id]?{description:sociologyDescriptions[r.id]}:{}),
    ...(sociologyNames[r.id]?{name:sociologyNames[r.id]}:{}),
  })),areas,places,outlines:[outside],courtyard:[],
    floorPath:`M ${outside.map(p=>`${p.x},${p.y}`).join(' L ')} Z`,
    symbols:createServiceSymbols([...areas,...places.filter(p=>p.id!==cloakroom.id),...places.filter(p=>p.id===cloakroom.id).map(p=>({...p,kind:'cloakroom' as const}))]),graph,areaLabels:{},numberLabelSize:24};
}
export const sociologyMaps: readonly FloorMap[] = [
  makeMap(1,firstRooms,firstAreas,outline(1),westPaths(148,149,437,222,65,486),[entrance,cloakroom]),
  makeMap(2,secondRooms,secondAreas,outline(2), [...westPaths(148,149,435,222,100,455),polygon([[742,111],[788,111],[788,65]])]),
  makeMap(3,thirdRooms,thirdAreas,thirdOutline,[
    polygon([[146,100],[146,235],[432,235],[588,235],[588,111],[588,65]]),
    polygon([[146,235],[148,235],[148,465]]),
    polygon([[432,235],[432,217]]),
    polygon([[588,235],[588,450],[588,456]]),
  ]),
  makeMap(4,fourthRooms,fourthAreas,outline(4),[polygon([[594,65],[594,420]])]),
];
// Повторяемость крыльев и положение относительно соседних комнат — основание предварительных пар.
// На 4 этаже есть только северо-восточная лестница. Обследованных связей нет.
export const sociologyStairLinks: readonly StairLink[] = [1,2,3].flatMap(n =>
  (n===3?['northeast']:['west','southwest','central','northeast']).map(key=>({
    id:`sociology-stairs-${n}-${n+1}-${key}`,label:({west:'Западная лестница',southwest:'Юго-западная лестница',central:'Центральная лестница',northeast:'Северо-восточная лестница'})[key]!,
    from:{floorId:floorId(n),stairId:id(n,`stairs-${key}`)},to:{floorId:floorId(n+1),stairId:id(n+1,`stairs-${key}`)},
    cost:40,enabled:true,
  })));
