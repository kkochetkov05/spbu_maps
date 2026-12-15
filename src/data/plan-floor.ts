import { sourceRoomDescriptions } from './source-room-descriptions.ts';
import { containsPoint, roomCenter, type MapArea, type Place, type Point, type Room } from '../domain/map.ts';
import { approximateFloorGraph } from '../domain/approximate-graph.ts';
import type { FloorMap } from './floor-maps.ts';
import { createServiceSymbols } from '../map/symbols.ts';

export const polygon = (coordinates: readonly (readonly number[])[]): Point[] => coordinates.map(([x,y])=>({x,y}));
export type PlanShape = { key: string; geometry: readonly (readonly number[])[]; labelPoint?: readonly number[]; labelRotation?: -90 };
export type PlanRoom = PlanShape & { number: string; aliases?: readonly string[]; name?: string; description?: string; section?: string; walkable?: boolean; approachPoint?: readonly [number, number]; mapAccent?: Room['mapAccent']; mapTitle?: Room['mapTitle'] };
export type PlanArea = PlanShape & { kind: MapArea['kind']; walkable?: boolean };
export type PlanPlace = PlanShape & { name: string; kind?: Place['kind']; aliases?: readonly string[]; walkable?: boolean; approachPoint?: readonly [number, number]; labelLines?: Place['labelLines']; labelNumber?: Place['labelNumber']; passageOverlay?: PlanShape['geometry'] };

// Общий перевод подготовленных координат в существующую модель; рендер и жесты не меняются.
export function planFloor(buildingId: string, n: number | string, file: string, raw: {
  outline: readonly (readonly number[])[]; rooms: readonly PlanRoom[]; areas: readonly PlanArea[];
  courtyard?: readonly (readonly number[])[];
  places?: readonly PlanPlace[]; paths: readonly (readonly (readonly number[])[])[];
  unroutedKeys?: readonly string[]; wallPositions?: readonly number[];
  stairLandings?: Readonly<Record<string, readonly [number, number]>>;
  viewBox: { x: number; y: number; width: number; height: number }; label?: string;
}): FloorMap {
  const floorId = `${buildingId}-f${n}`;
  const shape = (s: PlanShape) => ({id:`${floorId}-${s.key}`,geometry:polygon(s.geometry),
    labelPoint:s.labelPoint ? {x:s.labelPoint[0],y:s.labelPoint[1]} : undefined,
    ...(s.labelRotation ? {labelRotation:s.labelRotation} : {})});
  const source: Room['source'] = { file, verification:'image-only', checkedAt:'2026-11-05' };
  const rooms: Room[] = raw.rooms.map(s=>({...s,...shape(s),floorId,source,description:sourceRoomDescriptions[`${floorId}-${s.key}`] ?? s.description}));
  const areas: MapArea[] = raw.areas.map(s=>({...s,...shape(s)}));
  const places: Place[] = (raw.places??[]).map(s=>({...shape(s),name:s.name,aliases:s.aliases,walkable:s.walkable,labelLines:s.labelLines,labelNumber:s.labelNumber,
    passageOverlay:s.passageOverlay?polygon(s.passageOverlay):undefined,kind:s.kind??'facility',floorId,source}));
  const outside = polygon(raw.outline);
  const courtyard = polygon(raw.courtyard??[]);
  const obstacles = [...rooms.filter(r=>!r.walkable),...areas.filter(a=>!a.walkable),...places.filter(p=>p.kind!=='entrance' && !p.walkable)].map(s=>s.geometry);
  if (courtyard.length) obstacles.push(courtyard);
  const fixedApproaches=[...raw.rooms,...(raw.places??[])].flatMap(destination=>destination.approachPoint?
    [{id:`${floorId}-${destination.key}`,point:{x:destination.approachPoint[0],y:destination.approachPoint[1]}}]:[]);
  const excluded=new Set([...(raw.unroutedKeys??[]).map(key=>`${floorId}-${key}`),...fixedApproaches.map(p=>p.id)]);
  const stairLandings=Object.entries(raw.stairLandings??{}).map(([key,[x,y]])=>({id:`${floorId}-${key}`,point:{x,y}}));
  const {graph} = approximateFloorGraph(floorId,[...rooms,...places.filter(p=>p.kind!=='entrance' && !p.walkable)].filter(r=>!excluded.has(r.id)),outside,obstacles,raw.paths.map(polygon),
    raw.wallPositions,areas.filter(a=>a.kind==='stairs' && !stairLandings.some(landing=>landing.id===a.id)));
  function attachToCorridor(id: string, point: Point) {
    const node=graph.nodes.find(p=>p.x===point.x && p.y===point.y);
    if (!node) throw new Error(`Точка ${id} не совпадает с осью коридора`);
    // Отдельный узел сохраняет транзит через совпадающую точку оси.
    const nodeId=`approach:${id}`;
    graph.nodes=[...graph.nodes,{id:nodeId,...point}];
    graph.edges=[...graph.edges,{from:nodeId,to:node.id,cost:0,bidirectional:true,enabled:true}];
    graph.entrances = [...graph.entrances,{roomId:id,nodeId}];
  }
  for (const place of places.filter(p=>(p.kind==='entrance' || p.walkable) && !fixedApproaches.some(approach=>approach.id===p.id))) {
    attachToCorridor(place.id,roomCenter(place));
  }
  for (const {id,point} of fixedApproaches) attachToCorridor(id,point);
  for (const {id,point} of stairLandings) {
    const stair=areas.find(a=>a.id===id && a.kind==='stairs' && a.walkable);
    if (!stair || !containsPoint(stair.geometry,point)) throw new Error(`Точка ${id} вне проходной лестницы`);
    attachToCorridor(id,point);
  }
  return {floor:{id:floorId,buildingId,label:raw.label??`${n} этаж`,viewBox:raw.viewBox,resource:`assets/maps/${buildingId}/floor${n}.svg`},
    rooms,areas,places,outlines:[outside],courtyard,floorPath:[outside,...(courtyard.length?[courtyard]:[])].map(ring=>`M ${ring.map(p=>`${p.x},${p.y}`).join(' L ')} Z`).join(' '),
    symbols:createServiceSymbols([...areas,...places]),graph,areaLabels:{},numberLabelSize:18};
}
