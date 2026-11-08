import { useMemo } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Point, ViewBox } from '../domain/map';
import { colors, floatingShadow, fonts } from '../ui/theme';
import { mapPointOffset, type Size } from './viewport';
import { symbolPaths, SYMBOL_STROKE } from './symbols';

export function EntranceMarker({ point, image, viewport, viewBox, position, scale, selected, fontsReady, onPress }: {
  point: Point; image: Size; viewport: Size; viewBox: ViewBox;
  position: Animated.ValueXY; scale: Animated.Value;
  selected: boolean; fontsReady: boolean; onPress: () => void;
}) {
  const offset = mapPointOffset(point, image, viewBox);
  const x = useMemo(() => Animated.add(position.x, Animated.multiply(scale, offset.x)), [position, scale, offset.x]);
  const y = useMemo(() => Animated.add(position.y, Animated.multiply(scale, offset.y)), [position, scale, offset.y]);
  return <Animated.View style={[styles.position, {
    left: viewport.width / 2 - 24, top: viewport.height / 2 - 24,
    transform: [{ translateX: x }, { translateY: y }],
  }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Выбрать вход" accessibilityState={{ selected }}
      onPress={onPress} style={styles.hitArea}>
      <View style={[styles.circle, selected && styles.selected]}>
        <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}>
          <Path d={symbolPaths.entrance} fill="none" stroke={colors.accent} strokeWidth={SYMBOL_STROKE} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
    <View pointerEvents="none" style={styles.label}>
      <Text numberOfLines={1} style={[styles.text, fontsReady && { fontFamily: fonts.semibold }]}>Вход</Text>
    </View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  position: { position: 'absolute', width: 48, height: 48 },
  hitArea: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16,
    backgroundColor: colors.surface, ...floatingShadow },
  selected: { borderColor: colors.accent, borderWidth: 2 },
  label: { position: 'absolute', top: 44, left: -56, width: 160, alignItems: 'center' },
  text: { color: colors.accent, fontSize: 13, lineHeight: 20, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 12, backgroundColor: colors.surface, ...floatingShadow },
});
