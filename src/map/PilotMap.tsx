import Svg, { G, Polygon, Text } from 'react-native-svg';

import { corridor, floor, rooms } from '../data/philosophy';
import { polygonPoints, roomCenter } from '../domain/map';
import { colors, fonts } from '../ui/theme';

export function PilotMap({ selectedId, fontsReady }: { selectedId: string | null; fontsReady: boolean }) {
  const { x, y, width, height } = floor.viewBox;
  const selectedRoom = rooms.find((room) => room.id === selectedId);
  return (
    <Svg width="100%" height="100%" viewBox={`${x} ${y} ${width} ${height}`}>
      <Polygon points={polygonPoints(corridor)} fill={colors.corridor} />
      {rooms.map((room) => {
        const center = roomCenter(room);
        return (
          <G key={room.id} id={room.id}>
            <Polygon points={polygonPoints(room.geometry)} fill={colors.surface}
              stroke={colors.wall} strokeWidth={0.8} />
            <Text x={center.x} y={center.y + 2.5} textAnchor="middle" fill={colors.text} fontSize={8}
              fontFamily={fontsReady ? fonts.semibold : undefined}>{room.number}</Text>
          </G>
        );
      })}
      {selectedRoom && <Polygon points={polygonPoints(selectedRoom.geometry)} fill="none"
        stroke={colors.accent} strokeWidth={1.5} />}
    </Svg>
  );
}
