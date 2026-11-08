import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  Modal,
  PanResponder,
  PixelRatio,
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
import { destinationFloorIndex } from '../data/floor-maps';
import type { BuildingMap } from '../data/buildings';
import { mapSources } from './map-sources';
import { destinationTitle, isEntrance, roomAtPoint, roomCenter, selectionAfterTap } from '../domain/map';
import { findBuildingRoute } from '../domain/building-routing';
import { PilotMap } from './PilotMap';
import { EntranceMarker } from './EntranceMarker';
import { RouteSearch } from './RouteSearch';
import { StartScreen } from './StartScreen';
import { BuildingChoice } from './BuildingChoice';
import { DropdownHost, MapDropdown } from './MapDropdown';

import {
  advanceGesture, constrain, fitImage, fitMapPoints, INITIAL_TRANSFORM, isTap, MAX_DETAIL_SCALE, MAX_SCALE, MIN_SCALE, prerenderScale, relativeTouches, viewportToMap,
  type Gesture, type Point, type Size, type Transform,
} from './viewport';

export function MapScreen({ fontsReady }: { fontsReady: boolean }) {
  const [dataset, setDataset] = useState<BuildingMap | null>(null);
  return <DropdownHost>{dataset ? <BuildingMapScreen key={dataset.building.id} fontsReady={fontsReady}
    dataset={dataset} onChoose={setDataset} /> : <StartScreen fontsReady={fontsReady} onChoose={setDataset} />}</DropdownHost>;
}

function BuildingMapScreen({ fontsReady, dataset, onChoose }: {
  fontsReady: boolean; dataset: BuildingMap;
  onChoose: (dataset: BuildingMap) => void;
}) {
  const floorMaps = dataset.maps;
  const allRooms = useMemo(() => floorMaps.flatMap((map) => [...map.rooms, ...map.places]), [floorMaps]);
  const floors = useMemo(() => floorMaps.map(map => map.floor), [floorMaps]);
  const graphs = useMemo(() => floorMaps.map(map => map.graph), [floorMaps]);
  const buildingStairLinks = dataset.stairLinks;
  const floorLabel = (id: string) => floors.find(floor => floor.id === id)?.label ?? 'Этаж не указан';
  const roomLabel = (room: typeof allRooms[number]) => `${destinationTitle(room)} (${[floorLabel(room.floorId), room.section].filter(Boolean).join(', ')})`;
  const insets = useSafeAreaInsets();
  const [infoOpen, setInfoOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [floorIndex, setFloorIndex] = useState(0);
  const sources = mapSources[dataset.building.id];
  const source = sources[sources.length === 1 ? 0 : floorIndex];
  const sourceAsset = Image.resolveAssetSource(source);
  const sourceSize = sourceAsset?.width && sourceAsset?.height ? { width: sourceAsset.width, height: sourceAsset.height } : undefined;
  const data = floorMaps[floorIndex];
  const { floor, rooms: numberedRooms, places } = data;
  const rooms = [...numberedRooms, ...places];
  const [mode, setMode] = useState<'pilot' | 'source'>('pilot');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRoom = rooms.find((room) => room.id === selectedId);
  const [routeStartId, setRouteStartId] = useState<string | null>(null);
  const [routeEndId, setRouteEndId] = useState<string | null>(null);
  const routeStart = allRooms.find((room) => room.id === routeStartId);
  const routeEnd = allRooms.find((room) => room.id === routeEndId);
  const route = useMemo(() => routeStartId && routeEndId
    ? findBuildingRoute(graphs, buildingStairLinks, routeStartId, routeEndId) : null, [routeStartId, routeEndId, graphs, buildingStairLinks]);
  const hasRoute = route?.status === 'found';
  const [routeDetailsOpen, setRouteDetailsOpen] = useState(false);
  const [routeToggleHeight, setRouteToggleHeight] = useState(48);
  const floorLegs = route?.status === 'found' ? route.legs.filter((leg) => leg.floorId === floor.id) : [];
  const stairSteps = route?.status === 'found' ? route.stairs.filter((step) => step.from.floorId === floor.id || step.to.floorId === floor.id) : [];
  const routeMessage = route?.status === 'same-room' ? 'Начало и цель совпадают.'
    : route?.status === 'unavailable' ? 'Не удалось построить путь по коридору.'
    : route?.status === 'found' ? (floorLegs.length ? 'Путь показан пунктиром.' : 'На этом этаже нет участка маршрута. Выберите этаж маршрута.')
    : routeStartId ? 'Выберите назначение на карте или через поиск.' : 'Выберите начало маршрута на карте или через поиск.';
  const [headerHeight, setHeaderHeight] = useState(48);
  const regularFont = fontsReady ? { fontFamily: fonts.regular } : undefined;
  const semiboldFont = fontsReady ? { fontFamily: fonts.semibold } : undefined;
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
  const [transform, setTransform] = useState(INITIAL_TRANSFORM);
  const [imageError, setImageError] = useState(!sourceSize);
  const current = useRef(INITIAL_TRANSFORM);
  const gesture = useRef<Gesture | null>(null);
  const tapStart = useRef<Point | null>(null);
  const touchOrigin = useRef<Point>({ x: 0, y: 0 });
  const position = useRef(new Animated.ValueXY()).current;
  const scale = useRef(new Animated.Value(1)).current;
  const mapSize = mode === 'pilot' ? floor.viewBox : sourceSize;
  const routePadding = hasRoute && mode === 'pilot' ? 24 : 0;
  const image = mapSize ? fitImage(mapSize, {
    width: Math.max(0, viewport.width - routePadding * 2), height: Math.max(0, viewport.height - routePadding * 2),
  }) : { width: 0, height: 0 };
  const renderScale = mode === 'pilot' ? prerenderScale(image, PixelRatio.get()) : 1;
  const maxScale = mode === 'pilot' ? MAX_DETAIL_SCALE : MAX_SCALE;
  const renderSize = { width: image.width * renderScale, height: image.height * renderScale };
  const displayScale = useMemo(() => Animated.divide(scale, renderScale), [scale, renderScale]);
  const mapError = mode === 'source' && imageError;

  function clearRoute() {
    setRouteStartId(null);
    setRouteEndId(null);
    setRouteDetailsOpen(false);
  }

  function chooseRoute(startId: string | null, endId: string | null) {
    setRouteStartId(startId);
    setRouteEndId(endId);
    setSelectedId(null);
    setRouteDetailsOpen(false);
    if (startId && endId) openFloor(destinationFloorIndex(startId, floorMaps));
  }

  function frameRoute() {
    const points = route?.status === 'found' && mode === 'pilot'
      ? [
        ...route.legs.filter((leg) => leg.floorId === floor.id).flatMap((leg) => leg.points),
        ...rooms.filter((room) => room.id === routeStartId || room.id === routeEndId).flatMap((room) => room.geometry),
        ...data.areas.filter((area) => stairSteps.some((step) => step.from.stairId === area.id || step.to.stairId === area.id))
          .flatMap((area) => area.geometry),
      ] : [];
    apply(fitMapPoints(points, floor.viewBox, image, viewport, 24, maxScale) ?? INITIAL_TRANSFORM);
    tapStart.current = null;
    finishGesture();
  }

  useEffect(frameRoute, [route, floorIndex, mode, viewport.width, viewport.height, image.width, image.height, maxScale]);

  useEffect(() => {
    if (!selectedId && !routeStartId && !routeEndId) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedId) setSelectedId(null);
      else if (routeDetailsOpen) setRouteDetailsOpen(false);
      else clearRoute();
      return true;
    });
    return () => subscription.remove();
  }, [selectedId, routeStartId, routeEndId, routeDetailsOpen]);

  function apply(next: Transform) {
    current.current = constrain(next, image, viewport, maxScale);
    position.setValue({ x: current.current.x, y: current.current.y });
    scale.setValue(current.current.scale);
  }

  function finishGesture() {
    gesture.current = null;
    setTransform(current.current);
  }

  function zoom(factor: number) {
    const nextScale = Math.max(MIN_SCALE, Math.min(maxScale, current.current.scale * factor));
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
    if (next === mode) frameRoute();
    else reset();
    setInfoOpen(false);
    setImageError(!sourceSize);
  }

  function openFloor(index: number, nextMode: 'pilot' | 'source' = 'pilot') {
    if (!floorMaps[index]) return;
    setFloorIndex(index);
    setRouteDetailsOpen(false);
    openMap(nextMode);
  }

  function track(event: GestureResponderEvent) {
    const touches = relativeTouches(event.nativeEvent.touches, touchOrigin.current);
    const next = advanceGesture(gesture.current, touches, current.current, image, viewport, maxScale);
    if (!next) return;
    if (event.nativeEvent.touches.length !== 1 || (tapStart.current && !isTap(tapStart.current, next.center))) tapStart.current = null;
    gesture.current = next;
    apply(next.transform);
  }

  function release(event: GestureResponderEvent) {
    const point = { x: event.nativeEvent.pageX - touchOrigin.current.x, y: event.nativeEvent.pageY - touchOrigin.current.y };
    if (mode === 'pilot' && tapStart.current && isTap(tapStart.current, point) && image.width > 0 && image.height > 0) {
      const mapPoint = viewportToMap(point, current.current, image, viewport, floor.viewBox);
      const tappedId = roomAtPoint(rooms, floor.id, mapPoint)?.id;
      setSelectedId((previous) => selectionAfterTap(previous, tappedId));
    }
    tapStart.current = null;
    finishGesture();
  }

  // shortcut: жесты обрабатываются в JS; перейти к нативным жестам, если SVG в M0.2 начнет тормозить.
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      // Фиксируем систему координат на весь жест, независимо от локальных координат следующих событий.
      touchOrigin.current = {
        x: event.nativeEvent.pageX - event.nativeEvent.locationX,
        y: event.nativeEvent.pageY - event.nativeEvent.locationY,
      };
      tapStart.current = event.nativeEvent.touches.length === 1
        ? { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY } : null;
      track(event);
    },
    onPanResponderStart: track,
    onPanResponderMove: track,
    onPanResponderEnd: track,
    onPanResponderRelease: release,
    onPanResponderTerminate: () => { tapStart.current = null; finishGesture(); },
  }), [viewport.width, viewport.height, image.width, image.height, maxScale, mode, floorIndex]);

  return (
    <View style={styles.screen}>
      <View
        {...responder.panHandlers}
        style={[styles.viewport, {
          top: insets.top + headerHeight + 24,
          bottom: insets.bottom + 16 + (hasRoute ? routeToggleHeight + 12 : 0),
          left: insets.left,
          right: insets.right,
        }]}
        onLayout={({ nativeEvent: { layout } }) => {
          setViewport({ width: layout.width, height: layout.height });
        }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={mapError ? 'Не удалось открыть план.' : mode === 'pilot' ? `${floor.label}. ${rooms.length} объектов карты. ${data.areas.filter(a => a.kind === 'stairs').length} лестничных площадок. Туалеты обозначены значками.` : 'Исходный план здания'}
        accessibilityHint="Разведите пальцы для увеличения. Масштаб, перемещение и общий вид также доступны в действиях."
        accessibilityValue={{ text: `${Math.round(transform.scale * 100)} процентов${selectedRoom ? `, помещение ${destinationTitle(selectedRoom)}` : ''}` }}
        accessibilityActions={[
          { name: 'increment', label: 'Увеличить' },
          { name: 'decrement', label: 'Уменьшить' },
          { name: 'reset', label: 'Показать весь план' },
          { name: 'left', label: 'Посмотреть левее' },
          { name: 'right', label: 'Посмотреть правее' },
          { name: 'up', label: 'Посмотреть выше' },
          { name: 'down', label: 'Посмотреть ниже' },
          ...(mode === 'pilot' ? rooms.map((room) => ({ name: `room:${room.id}`, label: `${selectedId === room.id ? 'Снять выбор помещения' : 'Выбрать помещение'} ${destinationTitle(room)}, ${floor.label}` })) : []),
        ]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment') zoom(1.5);
          else if (actionName === 'decrement') zoom(1 / 1.5);
          else if (actionName === 'reset') reset();
          else if (actionName.startsWith('room:')) {
            const room = rooms.find((item) => actionName === `room:${item.id}`);
            if (mode === 'pilot' && room) setSelectedId((previous) => selectionAfterTap(previous, room.id));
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
            renderToHardwareTextureAndroid={mode === 'pilot'}
            shouldRasterizeIOS={mode === 'pilot'}
            style={{
              position: 'absolute',
              left: (viewport.width - renderSize.width) / 2,
              top: (viewport.height - renderSize.height) / 2,
              width: renderSize.width,
              height: renderSize.height,
              transform: [{ translateX: position.x }, { translateY: position.y }, { scale: displayScale }],
            }}
          >
            {mode === 'pilot' ? <PilotMap data={data} selectedId={selectedId} fontsReady={fontsReady}
              routeStartId={routeStartId} routeEndId={routeEndId}
              routeLegs={floorLegs} stairIds={stairSteps.map((step) => step.from.floorId === floor.id ? step.from.stairId : step.to.stairId)} />
              : <Image source={source} style={styles.image} resizeMode="contain" onError={() => setImageError(true)} accessible={false} />}
          </Animated.View>
        )}
      </View>

      {mode === 'pilot' && image.width > 0 && <View pointerEvents="box-none" style={[styles.viewport, {
        top: insets.top + headerHeight + 24,
        bottom: insets.bottom + 16 + (hasRoute ? routeToggleHeight + 12 : 0),
        left: insets.left, right: insets.right,
      }]}>
        {places.filter(isEntrance).map(entrance => <EntranceMarker key={entrance.id} point={roomCenter(entrance)}
          image={image} viewport={viewport} viewBox={floor.viewBox} position={position} scale={scale} fontsReady={fontsReady}
          selected={entrance.id === selectedId || entrance.id === routeStartId || entrance.id === routeEndId}
          onPress={() => setSelectedId(previous => selectionAfterTap(previous, entrance.id))} />)}
      </View>}

      <View
        style={[styles.header, { top: insets.top + 12, left: insets.left + 16, right: insets.right + 16 }]}
        pointerEvents="box-none"
        onLayout={({ nativeEvent: { layout } }) => setHeaderHeight(layout.height)}
      >
        <View style={styles.contextChoices}>
          <BuildingChoice value={dataset} onChoose={onChoose} fontsReady={fontsReady} />
          {(mode === 'pilot' || sources.length > 1) && <View style={styles.floorMenu}>
            <MapDropdown label={floor.label} value={floor.id} fontsReady={fontsReady}
              options={floors.map(item => ({ id: item.id, label: item.label }))}
              onSelect={id => { const index = floors.findIndex(item => item.id === id); if (index !== floorIndex) openFloor(index, mode); }} />
          </View>}
        </View>
        <View style={styles.headerActions}>
        <View style={styles.infoButton}>
          <MapButton icon="search" label="Найти помещение или вход и построить маршрут" onPress={() => setSearchOpen(true)} />
        </View>
        <View style={styles.infoButton}>
          <MapButton icon="info" label="О карте" onPress={() => setInfoOpen(true)} accent />
        </View>
        </View>
      </View>

      {hasRoute && !routeDetailsOpen && !selectedRoom && <View pointerEvents="box-none" style={[styles.routeTogglePosition, {
        bottom: insets.bottom + 16, left: insets.left + 16, right: insets.right + 16,
      }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Показать детали маршрута" accessibilityState={{ expanded: false }}
          onPress={() => setRouteDetailsOpen(true)} onLayout={({ nativeEvent: { layout } }) => setRouteToggleHeight(layout.height)}
          style={({ pressed }) => [styles.routeToggle, pressed && styles.pressed]}>
          <MapIcon name="chevron-up" color={colors.accent} />
          <Text maxFontSizeMultiplier={2} style={[styles.routeButtonText, styles.routeToggleText, semiboldFont]}>Детали маршрута</Text>
        </Pressable>
      </View>}

      {(selectedRoom || ((routeStart || routeEnd) && (!hasRoute || routeDetailsOpen))) && <View style={[styles.roomCard, {
        bottom: insets.bottom + 16, left: insets.left + 16, right: insets.right + 16,
      }]} accessibilityLiveRegion="polite">
        {hasRoute && routeDetailsOpen && <Pressable accessibilityRole="button" accessibilityLabel="Свернуть детали маршрута"
          accessibilityState={{ expanded: true }} onPress={() => { setRouteDetailsOpen(false); frameRoute(); }}
          style={({ pressed }) => [styles.collapseRoute, pressed && styles.pressed]}>
          <MapIcon name="chevron-down" color={colors.accent} />
          <Text maxFontSizeMultiplier={2} style={[styles.routeButtonText, semiboldFont]}>Свернуть</Text>
        </Pressable>}
        <ScrollView style={styles.cardScroll} contentContainerStyle={styles.cardContent}>
          {selectedRoom && <>
            <View style={styles.cardRow}>
              <View style={styles.roomDetails}>
                <Text maxFontSizeMultiplier={2} accessibilityRole="header" style={[styles.sheetSubtitle, semiboldFont]}>{selectedRoom.number ? `Помещение ${selectedRoom.number}` : selectedRoom.name}</Text>
                {selectedRoom.number && selectedRoom.name && <Text style={[styles.body, regularFont]}>{selectedRoom.name}</Text>}
                {selectedRoom.description && selectedRoom.description !== selectedRoom.name && <Text style={[styles.body, regularFont]}>{selectedRoom.description}</Text>}
                <Text style={[styles.body, regularFont]}>{[floor.label, selectedRoom.section].filter(Boolean).join(' · ')}</Text>
              </View>
              <MapButton icon="close" label="Закрыть карточку помещения" onPress={() => setSelectedId(null)} />
            </View>
            <View style={styles.cardRow}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Начать маршрут от помещения ${destinationTitle(selectedRoom)}`}
                onPress={() => chooseRoute(selectedRoom.id, routeEndId)}
                style={({ pressed }) => [styles.routeButton, pressed && styles.pressed]}>
                <Text maxFontSizeMultiplier={2} style={[styles.routeButtonText, semiboldFont]}>Отсюда</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Построить маршрут к помещению ${destinationTitle(selectedRoom)}`}
                onPress={() => chooseRoute(routeStartId, selectedRoom.id)}
                style={({ pressed }) => [styles.routeButton, pressed && styles.pressed]}>
                <Text maxFontSizeMultiplier={2} style={[styles.routeButtonText, semiboldFont]}>Сюда</Text>
              </Pressable>
            </View>
          </>}
          {(routeStart || routeEnd) && (!hasRoute || routeDetailsOpen) && <>
            <View style={styles.cardRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Изменить начало и цель по номерам кабинетов"
                onPress={() => setSearchOpen(true)} style={styles.routeSummaryButton}>
                <Text maxFontSizeMultiplier={2} style={[styles.routeSummary, semiboldFont]}>{routeStart ? roomLabel(routeStart) : 'Начало'} → {routeEnd ? roomLabel(routeEnd) : 'Цель'}</Text>
              </Pressable>
              <MapButton icon="close" label="Сбросить маршрут" onPress={clearRoute} />
            </View>
            <Text style={[styles.body, regularFont]}>{routeMessage}</Text>
            {stairSteps.map((step) => {
              const departing = step.from.floorId === floor.id;
              const otherId = departing ? step.to.floorId : step.from.floorId;
              return <View key={step.linkId} style={styles.stairStep}>
                <Text style={[styles.body, regularFont]}>{departing
                  ? `${step.label}: ${floors.findIndex((f) => f.id === step.to.floorId) > floors.findIndex((f) => f.id === step.from.floorId) ? 'поднимитесь' : 'спуститесь'} на ${floorLabel(otherId)}.`
                  : `Продолжение пути: ${step.label} (${floorLabel(step.from.floorId)} → ${floorLabel(step.to.floorId)}).`}</Text>
                <Pressable accessibilityRole="button" onPress={() => openFloor(floorMaps.findIndex((map) => map.floor.id === otherId))}
                  style={({ pressed }) => [styles.routeButton, pressed && styles.pressed]}>
                  <Text maxFontSizeMultiplier={2} style={[styles.routeButtonText, semiboldFont]}>Показать {floorLabel(otherId)}</Text>
                </Pressable>
              </View>;
            })}
          </>}
        </ScrollView>
      </View>}

      <Modal visible={infoOpen} supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} transparent statusBarTranslucent navigationBarTranslucent
        animationType="none" onRequestClose={() => setInfoOpen(false)}>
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
              <Text style={[styles.sheetSubtitle, semiboldFont]}>{dataset.infoTitle}</Text>
              {dataset.address && <Text style={[styles.body, regularFont]}>{dataset.address}</Text>}
              <Pressable accessibilityRole="radio" accessibilityState={{ checked: mode === 'pilot' }} onPress={() => openMap('pilot')}
                style={({ pressed }) => [styles.mapOption, pressed && styles.pressed]}>
                <View style={styles.radioRing}>{mode === 'pilot' && <View style={styles.radioDot} />}</View>
                <Text style={[styles.optionLabel, regularFont]}>Карта этажа</Text>
              </Pressable>
              {(['source'] as const).map((option) => <Pressable key={option} accessibilityRole="radio"
                accessibilityState={{ checked: mode === option }} onPress={() => openMap(option)}
                style={({ pressed }) => [styles.mapOption, pressed && styles.pressed]}>
                <View style={styles.radioRing}>{mode === option && <View style={styles.radioDot} />}</View>
                <Text style={[styles.optionLabel, regularFont]}>Полная схема</Text>
              </Pressable>)}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {searchOpen && <RouteSearch rooms={allRooms} initialStart={routeStart} initialEnd={routeEnd}
        floors={floors} fontsReady={fontsReady} onClose={() => setSearchOpen(false)}
        onBuild={(startId, endId) => {
          chooseRoute(startId, endId);
          setSearchOpen(false);
        }} />}
    </View>
  );
}

function MapButton({ icon, label, onPress, accent = false }: {
  icon: 'info' | 'close' | 'search';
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
  contextChoices: { flexShrink: 1, alignItems: 'flex-start', gap: 8 },
  floorMenu: { maxWidth: '100%' },
  infoButton: { backgroundColor: colors.surface, borderRadius: 24, ...floatingShadow },
  headerActions: { flexDirection: 'row', gap: 8 },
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
  roomCard: { position: 'absolute', maxHeight: '55%', padding: 16, borderRadius: 20, backgroundColor: colors.surface, ...floatingShadow },
  routeTogglePosition: { position: 'absolute', alignItems: 'center' },
  routeToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48,
    maxWidth: '100%', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, backgroundColor: colors.surface, ...floatingShadow },
  routeToggleText: { flexShrink: 1 },
  collapseRoute: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 12, marginBottom: 8 },
  cardContent: { gap: 8 },
  cardScroll: { flexShrink: 1 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  routeButton: { flex: 1, minHeight: 48, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.wall, alignItems: 'center', justifyContent: 'center' },
  routeButtonText: { color: colors.accent, fontSize: 15, lineHeight: 22 },
  routeSummaryButton: { flex: 1, minHeight: 48, justifyContent: 'center' },
  routeSummary: { color: colors.text, fontSize: 17, lineHeight: 26 },
  stairStep: { gap: 8 },
  roomDetails: { flex: 1 },
  mapOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 12 },
  optionLabel: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 24 },
  radioRing: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
});
