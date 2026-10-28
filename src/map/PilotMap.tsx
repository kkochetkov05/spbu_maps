import Svg, { Circle, G, Path, Polygon, Polyline, Text } from 'react-native-svg';

import { areaLabels } from '../data/philosophy';
import type { FloorLeg } from '../domain/building-routing';
import type { FloorMap } from '../data/floor-maps';
import { containsPoint, isEntrance, mapLabelSize, polygonPoints, roomCenter, roomNumberSize } from '../domain/map';
import { colors, fonts } from '../ui/theme';
import { symbolPaths, SYMBOL_STROKE } from './symbols';

export function PilotMap({ data, selectedId, routeStartId, routeEndId, fontsReady, routeLegs, stairIds }: {
  data: FloorMap; selectedId: string | null; routeStartId: string | null; routeEndId: string | null;
  fontsReady: boolean; routeLegs: readonly FloorLeg[]; stairIds: readonly string[];
}) {
  const { floor, rooms, areas, floorPath, symbols, places } = data;
  const { x, y, width, height } = floor.viewBox;
  const highlightedRooms = [...rooms, ...places].filter((room) => room.id === selectedId || room.id === routeStartId || room.id === routeEndId);
  return (
    <Svg width="100%" height="100%" viewBox={`${x} ${y} ${width} ${height}`}>
      <Path d={floorPath} fill={colors.corridor} fillRule="evenodd" stroke={colors.wall} strokeWidth={0.8} />
      {areas.map((area) => {
        const center = roomCenter(area);
        const rotated = area.kind === 'stairs' || area.kind === 'hall';
        const routeUsesHall = area.kind === 'hall' && routeLegs.some((leg) => leg.points.some((p) => containsPoint(area.geometry, p)));
        return <G key={area.id} id={area.id}>
          <Polygon points={polygonPoints(area.geometry)} fill={colors.surface} stroke={colors.wall} strokeWidth={0.8} />
          {areaLabels[area.kind] && !routeUsesHall && <Text x={center.x} y={center.y} textAnchor="middle" alignmentBaseline="central"
            transform={rotated ? `rotate(-90 ${center.x} ${center.y})` : undefined}
            fontFamily={fontsReady ? fonts.regular : undefined} fontSize={5.5} fill={colors.secondary}>{areaLabels[area.kind]}</Text>}
        </G>;
      })}
      {places.filter((place) => !isEntrance(place)).map((place) => {
        const center = roomCenter(place);
        return <G key={place.id}>
          <Polygon points={polygonPoints(place.geometry)} fill={colors.surface} stroke={colors.wall} strokeWidth={0.8} />
          <Text x={center.x} y={center.y} textAnchor="middle" alignmentBaseline="central"
            transform={place.labelRotation ? `rotate(${place.labelRotation} ${center.x} ${center.y})` : undefined}
            fontFamily={fontsReady ? fonts.regular : undefined} fontSize={mapLabelSize(place, place.name, 5.5)} fill={colors.text}>{place.name}</Text>
        </G>;
      })}
      {symbols.filter((symbol) => symbol.kind !== 'entrance').map((symbol) => <G key={`${symbol.id}-icon`}
        transform={`translate(${symbol.center.x - symbol.size / 2} ${symbol.center.y - symbol.size / 2}) scale(${symbol.size / 24})`}>
        <Path d={symbolPaths[symbol.kind]} fill="none" stroke={stairIds.includes(symbol.id) ? colors.accent : colors.secondary} strokeWidth={SYMBOL_STROKE}
          strokeLinecap="round" strokeLinejoin="round" />
      </G>)}
      {rooms.map((room) => {
        const center = roomCenter(room);
        const numberSize = roomNumberSize(room);
        return (
          <G key={room.id} id={room.id}>
            <Polygon points={polygonPoints(room.geometry)} fill={colors.surface}
              stroke={colors.wall} strokeWidth={0.8} />
            <Text transform={room.labelRotation ? `rotate(${room.labelRotation} ${center.x} ${center.y})` : undefined} x={center.x} y={center.y + numberSize * 0.3125} textAnchor="middle" fill={colors.text} fontSize={numberSize}
              fontFamily={fontsReady ? fonts.semibold : undefined}>{room.number}</Text>
          </G>
        );
      })}
      {routeLegs.map(({ points: routePoints }, index) => routePoints.length > 1 && <G key={`leg:${index}`}>
        <Polyline points={polygonPoints(routePoints)} fill="none" stroke={colors.surface} strokeWidth={2.6}
          strokeLinecap="round" strokeLinejoin="round" />
        <Polyline points={polygonPoints(routePoints)} fill="none" stroke={colors.accent} strokeWidth={1.5}
          strokeDasharray="4 2" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={routePoints[0].x} cy={routePoints[0].y} r={1.2} fill={colors.surface} stroke={colors.accent} strokeWidth={0.5} />
        <Circle cx={routePoints[routePoints.length - 1].x} cy={routePoints[routePoints.length - 1].y} r={1.2} fill={colors.accent} />
      </G>)}
      {symbols.filter((symbol) => symbol.kind === 'entrance').map((symbol) => <G key={symbol.id}>
        <Circle cx={symbol.center.x} cy={symbol.center.y} r={6} fill={colors.surface} stroke={colors.wall} strokeWidth={0.8} />
        <G transform={`translate(${symbol.center.x - symbol.size / 2} ${symbol.center.y - symbol.size / 2}) scale(${symbol.size / 24})`}>
          <Path d={symbolPaths.entrance} fill="none" stroke={colors.text} strokeWidth={SYMBOL_STROKE} strokeLinecap="round" strokeLinejoin="round" />
        </G>
        <Text x={symbol.center.x - 9} y={symbol.center.y + 2} textAnchor="end" fontFamily={fontsReady ? fonts.semibold : undefined}
          fontSize={5.5} fill={colors.text}>Вход</Text>
      </G>)}
      {areas.filter((area) => stairIds.includes(area.id)).map((area) => <Polygon key={`stair:${area.id}`}
        points={polygonPoints(area.geometry)} fill="none" stroke={colors.accent} strokeWidth={1.5} strokeDasharray="3 2" />)}
      {highlightedRooms.map((room) => isEntrance(room) ? <Circle key={`highlight:${room.id}`} cx={roomCenter(room).x} cy={roomCenter(room).y} r={6}
        fill="none" stroke={colors.accent} strokeWidth={1.5} /> : <Polygon key={`highlight:${room.id}`} points={polygonPoints(room.geometry)} fill="none"
        stroke={colors.accent} strokeWidth={1.5} />)}
    </Svg>
  );
}
