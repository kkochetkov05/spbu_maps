import { roomCenter, type MapArea, type Place, type Point, type Room } from '../domain/map.ts';
import { approximateFloorGraph } from '../domain/approximate-graph.ts';
import type { FloorMap } from './floor-maps.ts';
import { createServiceSymbols } from '../map/symbols.ts';

export const polygon = (coordinates: readonly (readonly number[])[]): Point[] => coordinates.map(([x,y])=>({x,y}));
export type PlanShape = { key: string; geometry: readonly (readonly number[])[]; labelPoint?: readonly number[]; labelRotation?: -90 };
export type PlanRoom = PlanShape & { number: string; aliases?: readonly string[]; name?: string; description?: string; section?: string };
export type PlanArea = PlanShape & { kind: MapArea['kind']; walkable?: boolean };
export type PlanPlace = PlanShape & { name: string; kind?: Place['kind']; aliases?: readonly string[] };

// Общий перевод подготовленных координат в существующую модель; рендер и жесты не меняются.
export function planFloor(buildingId: string, n: number | string, file: string, raw: {
  outline: readonly (readonly number[])[]; rooms: readonly PlanRoom[]; areas: readonly PlanArea[];
  courtyard?: readonly (readonly number[])[];
  places?: readonly PlanPlace[]; paths: readonly (readonly (readonly number[])[])[];
  unroutedKeys?: readonly string[];
  viewBox: { x: number; y: number; width: number; height: number }; label?: string;
}): FloorMap {
  const floorId = `${buildingId}-f${n}`;
  const shape = (s: PlanShape) => ({id:`${floorId}-${s.key}`,geometry:polygon(s.geometry),
    labelPoint:s.labelPoint ? {x:s.labelPoint[0],y:s.labelPoint[1]} : undefined,
    ...(s.labelRotation ? {labelRotation:s.labelRotation} : {})});
  const source: Room['source'] = { file, verification:'image-only', checkedAt:'2026-11-05' };
  const rooms: Room[] = raw.rooms.map(s=>({...s,...shape(s),floorId,source}));
  const areas: MapArea[] = raw.areas.map(s=>({...s,...shape(s)}));
  const places: Place[] = (raw.places??[]).map(s=>({...shape(s),name:s.name,aliases:s.aliases,kind:s.kind??'facility',floorId,source}));
  const outside = polygon(raw.outline);
  const courtyard = polygon(raw.courtyard??[]);
  const obstacles = [...rooms,...areas.filter(a=>!a.walkable),...places.filter(p=>p.kind!=='entrance')].map(s=>s.geometry);
  if (courtyard.length) obstacles.push(courtyard);
  const excluded=new Set((raw.unroutedKeys??[]).map(key=>`${floorId}-${key}`));
  const {graph} = approximateFloorGraph(floorId,[...rooms,...places.filter(p=>p.kind!=='entrance')].filter(r=>!excluded.has(r.id)),outside,obstacles,raw.paths.map(polygon),
    undefined,areas.filter(a=>a.kind==='stairs'));
  for (const place of places.filter(p=>p.kind==='entrance')) {
    const point=roomCenter(place), node=graph.nodes.find(p=>p.x===point.x && p.y===point.y);
    if (!node) throw new Error(`Вход ${place.id} не совпадает с осью коридора`);
    // Конечная точка входа не должна запрещать транзит через узел коридора.
    const nodeId=`approach:${place.id}`;
    graph.nodes=[...graph.nodes,{id:nodeId,...point}];
    graph.edges=[...graph.edges,{from:nodeId,to:node.id,cost:0,bidirectional:true,enabled:true}];
    graph.entrances = [...graph.entrances,{roomId:place.id,nodeId}];
  }
  return {floor:{id:floorId,buildingId,label:raw.label??`${n} этаж`,viewBox:raw.viewBox,resource:`assets/maps/${buildingId}/floor${n}.svg`},
    rooms,areas,places,outlines:[outside],courtyard,floorPath:[outside,...(courtyard.length?[courtyard]:[])].map(ring=>`M ${ring.map(p=>`${p.x},${p.y}`).join(' L ')} Z`).join(' '),
    symbols:createServiceSymbols([...areas,...places]),graph,areaLabels:{},numberLabelSize:18};
}
