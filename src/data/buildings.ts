import type { Building, Department } from '../domain/map.ts';
import type { StairLink } from '../domain/building-routing.ts';
import { floorMaps, type FloorMap } from './floor-maps.ts';
import { building, department } from './philosophy.ts';
import { buildingStairLinks } from './philosophy-stairs.ts';
import { sociologyMaps, sociologyStairLinks } from './sociology-smolny.ts';

export type BuildingMap = {
  building: Building;
  infoTitle: string;
  address?: string;
  maps: readonly FloorMap[];
  stairLinks: readonly StairLink[];
};
export const departments: readonly Department[] = [department,{id:'sociology',name:'Факультет социологии'}];
export const buildings: readonly BuildingMap[] = [
  {building,infoTitle:'Институт философии',address:'Санкт-Петербург, Менделеевская линия, д. 5',maps:floorMaps,stairLinks:buildingStairLinks},
  {building:{id:'sociology-smolny',name:'Смольный',departmentIds:['sociology']},infoTitle:'Факультет социологии',address:'Санкт-Петербург, ул. Смольного, д. 1/3, 9-й подъезд',maps:sociologyMaps,stairLinks:sociologyStairLinks},
];
export const departmentBuildings = (departmentId: string) => buildings.filter(b=>b.building.departmentIds.includes(departmentId));
