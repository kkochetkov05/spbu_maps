import { useRef, useState } from 'react';
import {
  FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable,
  StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Floor, Destination } from '../domain/map';
import { destinationTitle } from '../domain/map';
import { exactRoomNumber, searchRooms } from '../domain/search';
import { colors, fonts } from '../ui/theme';

type Endpoint = 'start' | 'end';
export function RouteSearch({ rooms, initialStart, initialEnd, floors, fontsReady, onBuild, onClose }: {
  rooms: readonly Destination[];
  initialStart?: Destination;
  initialEnd?: Destination;
  floors: readonly Pick<Floor, 'id' | 'label'>[];
  fontsReady: boolean;
  onBuild: (startId: string, endId: string) => void;
  onClose: () => void;
}) {
  const floorLabel = (room: Destination) => floors.find((f) => f.id === room.floorId)?.label ?? 'Этаж не указан';
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [active, setActive] = useState<Endpoint>(initialStart ? 'end' : 'start');
  const [startQuery, setStartQuery] = useState(initialStart ? destinationTitle(initialStart) : '');
  const [endQuery, setEndQuery] = useState(initialEnd ? destinationTitle(initialEnd) : '');
  const [startChoice, setStartChoice] = useState<Destination | undefined>(initialStart);
  const [endChoice, setEndChoice] = useState<Destination | undefined>(initialEnd);
  const start = startChoice ?? exactRoomNumber(rooms, startQuery);
  const end = endChoice ?? exactRoomNumber(rooms, endQuery);
  const startInput = useRef<TextInputInstance>(null), endInput = useRef<TextInputInstance>(null);
  const query = active === 'start' ? startQuery : endQuery;
  const results = searchRooms(rooms, query);
  const regular = fontsReady ? { fontFamily: fonts.regular } : undefined;
  const semibold = fontsReady ? { fontFamily: fonts.semibold } : undefined;

  function choose(room: Destination) {
    if (active === 'start') {
      setStartChoice(room);
      setStartQuery(destinationTitle(room));
      endInput.current?.focus();
    } else {
      setEndChoice(room);
      setEndQuery(destinationTitle(room));
      Keyboard.dismiss();
    }
  }

  return <Modal visible supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.content, {
        paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12),
        paddingLeft: insets.left + 16, paddingRight: insets.right + 16,
      }]}>
        <View style={styles.header}>
          <Text maxFontSizeMultiplier={1.5} accessibilityRole="header" style={[styles.title, semibold]}>Маршрут</Text>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
            <Text maxFontSizeMultiplier={1.5} style={[styles.cancelText, regular]}>Отменить</Text>
          </Pressable>
        </View>
        <FlatList data={results} keyExtractor={(room) => room.id} style={styles.results}
          ListHeaderComponent={<View style={styles.form}>
            <View style={[styles.field, fontScale > 1.5 && styles.stackedField, active === 'start' && styles.activeField]}>
              <Text maxFontSizeMultiplier={2} style={[styles.fieldLabel, fontScale > 1.5 && styles.stackedLabel, regular]}>Откуда</Text>
              <TextInput ref={startInput} value={startQuery} onFocus={() => setActive('start')}
                onChangeText={(value) => { setStartQuery(value); setStartChoice(undefined); }}
                accessibilityLabel="Кабинет или вход отправления" placeholder="Номер или название" placeholderTextColor={colors.secondary}
                autoFocus={!initialStart} autoCorrect={false} autoCapitalize="none" selectTextOnFocus maxFontSizeMultiplier={2}
                returnKeyType="next" onSubmitEditing={() => endInput.current?.focus()}
                style={[styles.input, regular]} />
            </View>
            {start && <Text style={[styles.coverage, regular]}>Откуда: {destinationTitle(start)} · {[floorLabel(start), start.section].filter(Boolean).join(' · ')}</Text>}
            <View style={[styles.field, fontScale > 1.5 && styles.stackedField, active === 'end' && styles.activeField]}>
              <Text maxFontSizeMultiplier={2} style={[styles.fieldLabel, fontScale > 1.5 && styles.stackedLabel, regular]}>Куда</Text>
              <TextInput ref={endInput} value={endQuery} onFocus={() => setActive('end')}
                onChangeText={(value) => { setEndQuery(value); setEndChoice(undefined); }}
                accessibilityLabel="Кабинет или вход назначения" placeholder="Номер или название" placeholderTextColor={colors.secondary}
                autoFocus={Boolean(initialStart)} autoCorrect={false} autoCapitalize="none" selectTextOnFocus maxFontSizeMultiplier={2}
                returnKeyType="done" onSubmitEditing={() => Keyboard.dismiss()}
                style={[styles.input, regular]} />
            </View>
            {end && <Text style={[styles.coverage, regular]}>Куда: {destinationTitle(end)} · {[floorLabel(end), end.section].filter(Boolean).join(' · ')}</Text>}
            <Text style={[styles.coverage, regular]}>Карта · {floors.map((f) => f.label).join(' · ')}</Text>
          </View>}
          keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={<Text style={[styles.empty, regular]}>{query.trim()
            ? 'Ничего не найдено.' : 'Введите номер, название или «Вход». Можно выбрать результат из списка.'}</Text>}
          renderItem={({ item }) => <Pressable accessibilityRole="button"
            accessibilityLabel={`Выбрать помещение ${destinationTitle(item)}, ${floorLabel(item)}`}
            onPress={() => choose(item)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
            <Text style={[styles.number, semibold]}>{destinationTitle(item)}</Text>
            <Text style={[styles.details, regular]}>{[item.number ? item.name : undefined, item.section, floorLabel(item)].filter(Boolean).join(' · ')}</Text>
          </Pressable>} />
        <Pressable accessibilityRole="button" disabled={!start || !end}
          accessibilityState={{ disabled: !start || !end }}
          onPress={() => { if (start && end) { Keyboard.dismiss(); onBuild(start.id, end.id); } }}
          style={({ pressed }) => [styles.build, (!start || !end) && styles.disabled, pressed && styles.buildPressed]}>
          <Text maxFontSizeMultiplier={2} style={[styles.buildText, semibold]}>Построить маршрут</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { flex: 1, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, color: colors.text, fontSize: 24, lineHeight: 34 },
  cancel: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  cancelText: { color: colors.accent, fontSize: 15, lineHeight: 22 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wall, borderRadius: 12 },
  activeField: { borderColor: colors.accent },
  stackedField: { flexDirection: 'column', alignItems: 'stretch', paddingVertical: 8 },
  stackedLabel: { width: 'auto' },
  fieldLabel: { width: 60, color: colors.secondary, fontSize: 14, lineHeight: 22 },
  input: { flex: 1, minHeight: 48, paddingVertical: 8, color: colors.text, fontSize: 16 },
  coverage: { color: colors.secondary, fontSize: 12, lineHeight: 18, marginVertical: 4 },
  results: { flex: 1 },
  form: { gap: 8 },
  result: { minHeight: 64, justifyContent: 'center', gap: 2, paddingVertical: 10 },
  pressed: { backgroundColor: colors.separator },
  number: { color: colors.text, fontSize: 18, lineHeight: 26 },
  details: { color: colors.secondary, fontSize: 14, lineHeight: 22 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  empty: { color: colors.secondary, fontSize: 15, lineHeight: 24, paddingVertical: 16 },
  build: { minHeight: 48, padding: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  disabled: { backgroundColor: colors.secondary },
  buildPressed: { opacity: 0.8 },
  buildText: { color: colors.surface, fontSize: 15, lineHeight: 22 },
});
