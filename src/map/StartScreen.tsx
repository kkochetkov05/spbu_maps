import { useState } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BuildingMap } from '../data/buildings';
import { colors, fonts } from '../ui/theme';
import { BuildingChoice } from './BuildingChoice';
import { startArtworkLayout } from './start-layout';

export function StartScreen({ fontsReady, onChoose }: { fontsReady: boolean; onChoose: (building: BuildingMap) => void }) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const layout = startArtworkLayout(area, insets, fontScale);
  return <View style={styles.screen}>
    <View style={[styles.header, { paddingTop: insets.top + 12, paddingLeft: insets.left + 16, paddingRight: insets.right + 16 }]}>
      <BuildingChoice onChoose={onChoose} fontsReady={fontsReady} />
    </View>
    <View style={styles.body} onLayout={({ nativeEvent: { layout } }) => setArea({ width: layout.width, height: layout.height })}>
      {area.width > 0 && area.height > 0 && <View style={[styles.artwork, {
        top: layout.top, height: layout.groupHeight, left: insets.left + 32, right: insets.right + 32,
      }]}>
        <Image source={require('../../assets/brand/spbu-coat-gray.png')} resizeMode="contain"
          style={{ width: layout.logoWidth, height: layout.logoHeight, marginBottom: layout.gap }}
          accessible accessibilityLabel="Герб СПбГУ" />
        {/* fontScale уже включён в расчёт размера, повторное системное масштабирование не нужно. */}
        <Text accessibilityRole="header" numberOfLines={1} allowFontScaling={false}
          style={[styles.title, { fontSize: layout.fontSize, lineHeight: layout.lineHeight, height: layout.lineHeight }, fontsReady && { fontFamily: fonts.semibold }]}>
          Карты СПбГУ
        </Text>
      </View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: { alignItems: 'flex-start', paddingBottom: 12 },
  body: { flex: 1 },
  artwork: { position: 'absolute', alignItems: 'center' },
  title: { color: colors.emblem, textAlign: 'center', includeFontPadding: false },
});
