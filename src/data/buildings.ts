import type { Building, Department } from '../domain/map.ts';
import type { StairLink } from '../domain/building-routing.ts';
import { floorMaps, type FloorMap } from './floor-maps.ts';
import { building, department } from './philosophy.ts';
import { buildingStairLinks } from './philosophy-stairs.ts';
import { sociologyMaps, sociologyStairLinks } from './sociology-smolny.ts';

import { chemistryMaps, chemistryStairLinks } from './chemistry-peterhof.ts';

import { decabristovMaps, decabristovStairLinks } from './decabristov16.ts';

import { vo10Maps, vo10StairLinks } from './vo10-31-33.ts';

import { managementMaps, managementStairLinks } from './management-mikhailovka.ts';

import { pmpuMaps, pmpuStairLinks } from './pmpu-peterhof.ts';
import { politicsMaps, politicsStairLinks } from './politics-smolny.ts';
import { internationalMaps, internationalStairLinks } from './international-smolny.ts';
import { vo22Maps, vo22StairLinks } from './vo22-unconfirmed.ts';

export type BuildingMap = {
  building: Building;
  infoTitle: string;
  address?: string;
  maps: readonly FloorMap[];
  stairLinks: readonly StairLink[];
};
export const departments: readonly Department[] = [department,{id:'sociology',name:'Факультет социологии'},{id:'chemistry',name:'Институт химии'},{id:'earth-sciences',name:'Институт наук о Земле'},{id:'management',name:'Высшая школа менеджмента'},{id:'pmpu',name:'Факультет ПМ-ПУ'},{id:'law',name:'Юридический факультет'},{id:'politics',name:'Факультет политологии'},{id:'international-relations',name:'Факультет международных отношений'}];
export const buildings: readonly BuildingMap[] = [
  {building,infoTitle:'Институт философии',address:'Санкт-Петербург, Менделеевская линия, д. 5',maps:floorMaps,stairLinks:buildingStairLinks},
  {building:{id:'sociology-smolny',name:'Смольный',departmentIds:['sociology']},infoTitle:'Факультет социологии',address:'Санкт-Петербург, ул. Смольного, д. 1/3, 9-й подъезд',maps:sociologyMaps,stairLinks:sociologyStairLinks},
  {building:{id:'chemistry-peterhof',name:'Университетский проспект, 26',departmentIds:['chemistry']},infoTitle:'Институт химии',address:'Петергоф, Университетский проспект, 26',maps:chemistryMaps,stairLinks:chemistryStairLinks},
  {building:{id:'decabristov16',name:'Переулок Декабристов, 16',departmentIds:[]},infoTitle:'Переулок Декабристов, 16',maps:decabristovMaps,stairLinks:decabristovStairLinks},
  {building:{id:'vo10-31-33',name:'10-я линия В.О., 31–33',departmentIds:['earth-sciences']},infoTitle:'Институт наук о Земле',address:'Санкт-Петербург, 10-я линия В.О., 31–33',maps:vo10Maps,stairLinks:vo10StairLinks},
  {building:{id:'management-mikhailovka',name:'Михайловская дача, главный учебный корпус',departmentIds:['management']},infoTitle:'Высшая школа менеджмента',address:'Петергоф, Санкт-Петербургское шоссе, 109',maps:managementMaps,stairLinks:managementStairLinks},
  {building:{id:'pmpu-peterhof',name:'Корпуса А/Д/Е по исторической схеме',departmentIds:['pmpu']},infoTitle:'Факультет ПМ-ПУ',address:'Петергоф, Университетский проспект, 35',maps:pmpuMaps,stairLinks:pmpuStairLinks},
  {building:{id:'vo22-unconfirmed',name:'22-я линия В.О.',departmentIds:['law']},infoTitle:'Юридический факультет',address:'Санкт-Петербург, 22-я линия В.О.',maps:vo22Maps,stairLinks:vo22StairLinks},
  {building:{id:'politics-smolny',name:'Смольный, 7-й подъезд',departmentIds:['politics']},infoTitle:'Факультет политологии',address:'Санкт-Петербург, ул. Смольного, д. 1/3, 7-й подъезд',maps:politicsMaps,stairLinks:politicsStairLinks},
  {building:{id:'international-smolny',name:'Смольный, 8-й подъезд',departmentIds:['international-relations']},infoTitle:'Факультет международных отношений',address:'Санкт-Петербург, ул. Смольного, д. 1/3, 8-й подъезд',maps:internationalMaps,stairLinks:internationalStairLinks},
];
export const departmentBuildings = (departmentId: string) => buildings.filter(b=>b.building.departmentIds.includes(departmentId));
