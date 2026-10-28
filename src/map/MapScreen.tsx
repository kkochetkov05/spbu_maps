import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapIcon } from '../ui/MapIcon';
import { colors, floatingShadow, fonts } from '../ui/theme';
import { department, floor, rooms } from '../data/philosophy';
import { roomAtPoint } from '../domain/map';
import { PilotMap } from './PilotMap';

import {
  constrain, fitImage, INITIAL_TRANSFORM, isTap, MAX_SCALE, MIN_SCALE, moveGesture, startGesture, viewportToMap,
  type Gesture, type Point, type Size, type Transform,
} from './viewport';

const source = require('../../assets/faculty-plan.jpg');
const sourceAsset = Image.resolveAssetSource(source);
const sourceSize = sourceAsset?.width && sourceAsset?.height
  ? { width: sourceAsset.width, height: sourceAsset.height }
  : undefined;

export function MapScreen({ fontsReady }: { fontsReady: boolean }) {
  const insets = useSafeAreaInsets();
  const [infoOpen, setInfoOpen] = useState(false);
  const [mode, setMode] = useState<'pilot' | 'source'>('pilot');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRoom = rooms.find((room) => room.id === selectedId);
  const [headerHeight, setHeaderHeight] = useState(48);
  const regularFont = fontsReady ? { fontFamily: fonts.regular } : undefined;
  const semiboldFont = fontsReady ? { fontFamily: fonts.semibold } : undefined;
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
  const [transform, setTransform] = useState(INITIAL_TRANSFORM);
  const [imageError, setImageError] = useState(!sourceSize);
  const current = useRef(INITIAL_TRANSFORM);
  const gesture = useRef<Gesture | null>(null);
  const tapStart = useRef<Point | null>(null);
  const position = useRef(new Animated.ValueXY()).current;
  const scale = useRef(new Animated.Value(1)).current;
  const mapSize = mode === 'pilot' ? floor.viewBox : sourceSize;
  const image = mapSize ? fitImage(mapSize, viewport) : { width: 0, height: 0 };
  const mapError = mode === 'source' && imageError;

  function apply(next: Transform) {
    current.current = constrain(next, image, viewport);
    position.setValue({ x: current.current.x, y: current.current.y });
    scale.setValue(current.current.scale);
  }

  function finishGesture() {
    gesture.current = null;
    setTransform(current.current);
  }

  function zoom(factor: number) {
    const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, current.current.scale * factor));
    const ratio = nextScale / current.current.scale;
    apply({ scale: nextScale, x: current.current.x * ratio, y: current.current.y * ratio });
    finishGesture();
  }

  function reset() {
    apply(INITIAL_TRANSFORM);
    finishGesture();
  }

  function openMap(next: 'pilot' | 'source') {
    setMode(next);
    setSelectedId(null);
    tapStart.current = null;
    reset();
    setInfoOpen(false);
  }

  function track(event: GestureResponderEvent) {
    const next = startGesture(event.nativeEvent.touches, current.current);
    if (!next) return;
    if (event.nativeEvent.touches.length !== 1 || (tapStart.current && !isTap(tapStart.current, next.center))) tapStart.current = null;
    if (!gesture.current || gesture.current.ids !== next.ids) {
      // Добавленный или убранный палец начинает новый отсчет без скачка карты.
      gesture.current = next;
      return;
    }
    apply(moveGesture(gesture.current, next, image, viewport));
  }

  function release(event: GestureResponderEvent) {
    const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
    if (mode === 'pilot' && tapStart.current && isTap(tapStart.current, point) && image.width > 0 && image.height > 0) {
      const mapPoint = viewportToMap(point, current.current, image, viewport, floor.viewBox);
      setSelectedId(roomAtPoint(rooms, floor.id, mapPoint)?.id ?? null);
    }
    tapStart.current = null;
    finishGesture();
  }

  // shortcut: жесты обрабатываются в JS; перейти к нативным жестам, если SVG в M0.2 начнет тормозить.
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      tapStart.current = event.nativeEvent.touches.length === 1
        ? { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY } : null;
      track(event);
    },
    onPanResponderStart: track,
    onPanResponderMove: track,
    onPanResponderEnd: track,
    onPanResponderRelease: release,
    onPanResponderTerminate: () => { tapStart.current = null; finishGesture(); },
  }), [viewport.width, viewport.height, mode]);

  return (
    <View style={styles.screen}>
      <View
        {...responder.panHandlers}
        style={[styles.viewport, {
          top: insets.top + headerHeight + 24,
          bottom: insets.bottom + 16,
          left: insets.left,
          right: insets.right,
        }]}
        onLayout={({ nativeEvent: { layout } }) => {
          setViewport({ width: layout.width, height: layout.height });
          position.setValue({ x: 0, y: 0 });
          scale.setValue(1);
          current.current = INITIAL_TRANSFORM;
          gesture.current = null;
          tapStart.current = null;
          setTransform(INITIAL_TRANSFORM);
        }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={mapError ? 'Не удалось открыть план.' : mode === 'pilot' ? 'Фрагмент второго этажа. Восемь помещений.' : 'Исходный план трех этажей'}
        accessibilityHint="Разведите пальцы для увеличения. Масштаб, перемещение и общий вид также доступны в действиях."
        accessibilityValue={{ text: `${Math.round(transform.scale * 100)} процентов${selectedRoom ? `, помещение ${selectedRoom.number}` : ''}` }}
        accessibilityActions={[
          { name: 'increment', label: 'Увеличить' },
          { name: 'decrement', label: 'Уменьшить' },
          { name: 'reset', label: 'Показать весь план' },
          { name: 'left', label: 'Посмотреть левее' },
          { name: 'right', label: 'Посмотреть правее' },
          { name: 'up', label: 'Посмотреть выше' },
          { name: 'down', label: 'Посмотреть ниже' },
          ...(mode === 'pilot' ? rooms.map((room) => ({ name: `room:${room.id}`, label: `Выбрать помещение ${room.number}, ${floor.label}` })) : []),
        ]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment') zoom(1.5);
          else if (actionName === 'decrement') zoom(1 / 1.5);
          else if (actionName === 'reset') reset();
          else if (actionName.startsWith('room:')) {
            const room = rooms.find((item) => actionName === `room:${item.id}`);
            if (mode === 'pilot' && room) setSelectedId(room.id);
          }
          else {
            apply({
              ...current.current,
              x: current.current.x + (actionName === 'left' ? 100 : actionName === 'right' ? -100 : 0),
              y: current.current.y + (actionName === 'up' ? 100 : actionName === 'down' ? -100 : 0),
            });
            finishGesture();
          }
        }}
      >
        {mapError ? (
          <Text accessibilityRole="alert" style={[styles.error, regularFont]}>Не удалось открыть карту. Попробуйте перезапустить приложение.</Text>
        ) : (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: (viewport.width - image.width) / 2,
              top: (viewport.height - image.height) / 2,
              width: image.width,
              height: image.height,
              transform: [{ translateX: position.x }, { translateY: position.y }, { scale }],
            }}
          >
            {mode === 'pilot' ? <PilotMap selectedId={selectedId} fontsReady={fontsReady} />
              : <Image source={source} style={styles.image} resizeMode="contain" onError={() => setImageError(true)} accessible={false} />}
          </Animated.View>
        )}
      </View>

      <View
        style={[styles.header, { top: insets.top + 12, left: insets.left + 16, right: insets.right + 16 }]}
        pointerEvents="box-none"
        onLayout={({ nativeEvent: { layout } }) => setHeaderHeight(layout.height)}
      >
        <View style={styles.buildingPill}>
          <Text accessibilityRole="header" style={[styles.buildingName, semiboldFont]}>{department.name}</Text>
          <Text style={[styles.contextLabel, regularFont]}>{mode === 'pilot' ? floor.label : 'Полная схема'}</Text>
        </View>
        <View style={styles.infoButton}>
          <MapButton icon="info" label="О карте" onPress={() => setInfoOpen(true)} accent />
        </View>
      </View>

      {selectedRoom && <View style={[styles.roomCard, {
        bottom: insets.bottom + 16, left: insets.left + 16, right: insets.right + 16,
      }]} accessibilityLiveRegion="polite">
        <View style={styles.roomDetails}>
          <Text accessibilityRole="header" style={[styles.sheetSubtitle, semiboldFont]}>Помещение {selectedRoom.number}</Text>
          <Text style={[styles.body, regularFont]}>{floor.label}</Text>
        </View>
        <MapButton icon="close" label="Закрыть карточку помещения" onPress={() => setSelectedId(null)} />
      </View>}

      <Modal visible={infoOpen} transparent animationType="none" onRequestClose={() => setInfoOpen(false)}>
        <View style={styles.modal}>
          <Pressable style={styles.backdrop} accessibilityRole="button" accessibilityLabel="Закрыть сведения о карте" onPress={() => setInfoOpen(false)} />
          <View style={[styles.infoSheet, {
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
            paddingBottom: Math.max(insets.bottom, 24),
          }]} accessibilityViewIsModal>
            <View style={styles.sheetHeader}>
              <Text accessibilityRole="header" style={[styles.sheetTitle, semiboldFont]}>О карте</Text>
              <MapButton icon="close" label="Закрыть сведения о карте" onPress={() => setInfoOpen(false)} />
            </View>
            <ScrollView contentContainerStyle={styles.infoContent}>
              <Text style={[styles.sheetSubtitle, semiboldFont]}>{department.name}</Text>
              <Text style={[styles.body, regularFont]}>На втором этаже доступен фрагмент с восемью помещениями. Коснитесь помещения, чтобы выбрать его. Приближайте карту двумя пальцами и перемещайте одним.</Text>
              {(['pilot', 'source'] as const).map((option) => <Pressable key={option} accessibilityRole="radio"
                accessibilityState={{ checked: mode === option }} onPress={() => openMap(option)}
                style={({ pressed }) => [styles.mapOption, pressed && styles.pressed]}>
                <View style={styles.radioRing}>{mode === option && <View style={styles.radioDot} />}</View>
                <Text style={[styles.optionLabel, regularFont]}>{option === 'pilot' ? 'Фрагмент 2 этажа' : 'Полная схема'}</Text>
              </Pressable>)}
              <Text style={[styles.body, regularFont]}>Актуальность схемы и обозначений ещё не подтверждена.</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function MapButton({ icon, label, onPress, accent = false }: {
  icon: 'info' | 'close';
  label: string;
  onPress: () => void;
  accent?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <MapIcon name={icon} color={accent ? colors.accent : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  viewport: { position: 'absolute', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  header: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  buildingPill: { flexShrink: 1, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, backgroundColor: colors.surface, ...floatingShadow },
  buildingName: { color: colors.text, fontSize: 14, lineHeight: 21 },
  infoButton: { backgroundColor: colors.surface, borderRadius: 24, ...floatingShadow },
  iconButton: { width: 48, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.separator },
  error: { color: colors.text, fontSize: 16, lineHeight: 25, margin: 24, alignSelf: 'center' },
  modal: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.25)' },
  infoSheet: { maxHeight: '85%', paddingTop: 16, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.surface },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingBottom: 16 },
  sheetTitle: { flex: 1, color: colors.text, fontSize: 24, lineHeight: 34 },
  infoContent: { gap: 16, paddingBottom: 8 },
  sheetSubtitle: { color: colors.text, fontSize: 17, lineHeight: 26 },
  body: { color: colors.secondary, fontSize: 15, lineHeight: 24 },
  contextLabel: { color: colors.secondary, fontSize: 12, lineHeight: 18 },
  roomCard: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surface, ...floatingShadow },
  roomDetails: { flex: 1 },
  mapOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 12 },
  optionLabel: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 24 },
  radioRing: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
});
