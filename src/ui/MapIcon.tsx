import { StyleSheet, View } from 'react-native';

type IconName = 'info' | 'close' | 'search' | 'chevron-up' | 'chevron-down' | 'check';

export function MapIcon({ name, color }: { name: IconName; color: string }) {
  return (
    <View style={styles.icon} accessible={false} pointerEvents="none">
      {name === 'info' && <>
        <View style={[styles.circle, { borderColor: color }]} />
        <View style={[styles.dot, { backgroundColor: color }]} />
        <View style={[styles.stem, { backgroundColor: color }]} />
      </>}
      {name === 'close' && <>
        <View style={[styles.horizontal, styles.slash, { backgroundColor: color }]} />
        <View style={[styles.horizontal, styles.backslash, { backgroundColor: color }]} />
      </>}
      {name === 'search' && <>
        <View style={[styles.searchCircle, { borderColor: color }]} />
        <View style={[styles.searchHandle, { backgroundColor: color }]} />
      </>}
      {name === 'check' && <View style={[styles.check, { borderColor: color }]} />}
      {(name === 'chevron-up' || name === 'chevron-down') && <View style={[styles.chevron, {
        borderColor: color, transform: [{ rotate: name === 'chevron-up' ? '-135deg' : '45deg' }],
      }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  check: { width: 7, height: 13, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }] },
  chevron: { width: 10, height: 10, borderRightWidth: 2, borderBottomWidth: 2 },
  horizontal: { position: 'absolute', width: 18, height: 2, borderRadius: 1 },
  circle: { position: 'absolute', width: 20, height: 20, borderWidth: 2, borderRadius: 10 },
  dot: { position: 'absolute', top: 6, width: 2, height: 2, borderRadius: 1 },
  stem: { position: 'absolute', top: 11, width: 2, height: 7, borderRadius: 1 },
  slash: { transform: [{ rotate: '45deg' }] },
  backslash: { transform: [{ rotate: '-45deg' }] },
  searchCircle: { position: 'absolute', top: 2, left: 2, width: 15, height: 15, borderWidth: 2, borderRadius: 8 },
  searchHandle: { position: 'absolute', top: 17, left: 14, width: 9, height: 2, borderRadius: 1, transform: [{ rotate: '45deg' }] },
});
