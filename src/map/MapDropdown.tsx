import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dropdownLayout, type MenuAnchor } from './dropdown';
import { MapIcon } from '../ui/MapIcon';
import { colors, floatingShadow, fonts } from '../ui/theme';

type Option = { id: string; label: string; detail?: string };
type MenuRequest = {
  id: string; trigger: ViewInstance; options: readonly Option[]; value?: string;
  onSelect: (id: string) => void; fontsReady: boolean;
};
const DropdownContext = createContext<{
  open: (request: MenuRequest) => void; activeId: string | null;
} | null>(null);

export function DropdownHost({ children }: { children: ReactNode }) {
  const root = useRef<ViewInstance>(null);
  const firstOption = useRef<ViewInstance>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [menu, setMenu] = useState<{ request: MenuRequest; anchor: MenuAnchor } | null>(null);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const close = useCallback(() => {
    setMenu(null);
    if (menu) requestAnimationFrame(() => AccessibilityInfo.sendAccessibilityEvent(menu.request.trigger, 'focus'));
  }, [menu]);
  const open = useCallback((request: MenuRequest) => {
    if (!root.current) return;
    // Кнопка и список находятся в одном native-корне, без преобразования между окнами Modal.
    request.trigger.measureLayout(root.current, (x, y, _width, height) => {
      setMenu({ request, anchor: { x, y, height } });
    }, () => setMenu(null));
  }, []);
  useEffect(() => setMenu(null), [window.width, window.height, window.fontScale]);
  useEffect(() => {
    if (!menu) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => subscription.remove();
  }, [menu, close]);
  const context = useMemo(() => ({ open, activeId: menu?.request.id ?? null }), [open, menu?.request.id]);
  const regularFont = menu?.request.fontsReady ? { fontFamily: fonts.regular } : undefined;
  return <View ref={root} collapsable={false} style={styles.host}
    onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}>
    <DropdownContext.Provider value={context}>
      <View style={styles.host} accessibilityElementsHidden={!!menu} importantForAccessibility={menu ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {menu && <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Закрыть меню" onPress={close} />
        <View accessibilityViewIsModal onAccessibilityEscape={close} style={[styles.menu, dropdownLayout(menu.anchor, size, insets)]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            {menu.request.options.map((option, index) => <Pressable key={option.id} ref={index === 0 ? firstOption : undefined}
              onLayout={index === 0 ? () => { if (firstOption.current) AccessibilityInfo.sendAccessibilityEvent(firstOption.current, 'focus'); } : undefined}
              accessibilityRole="radio" accessibilityState={{ checked: menu.request.value === option.id }}
              onPress={() => { setMenu(null); menu.request.onSelect(option.id); }}
              style={({ pressed }) => [styles.option, menu.request.value === option.id && styles.selected, pressed && styles.pressed]}>
              <View style={styles.optionContent}>
                <Text maxFontSizeMultiplier={2} style={[styles.optionText, menu.request.value === option.id && styles.selectedText, regularFont]}>{option.label}</Text>
                {option.detail && <Text maxFontSizeMultiplier={2} style={[styles.detail, regularFont]}>{option.detail}</Text>}
              </View>
              <View style={styles.indicator}>{menu.request.value === option.id && <MapIcon name="check" color={colors.accent} />}</View>
            </Pressable>)}
          </ScrollView>
        </View>
      </View>}
    </DropdownContext.Provider>
  </View>;
}

export function MapDropdown({ label, options, value, onSelect, fontsReady }: {
  label: string; options: readonly Option[]; value?: string; onSelect: (id: string) => void; fontsReady: boolean;
}) {
  const host = useContext(DropdownContext);
  const trigger = useRef<ViewInstance>(null);
  const id = useId();
  if (!host) throw new Error('MapDropdown должен находиться внутри DropdownHost');
  return <Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ expanded: host.activeId === id }}
    onPress={() => { if (trigger.current) host.open({ id, trigger: trigger.current, options, value, onSelect, fontsReady }); }}
    style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}>
    <Text numberOfLines={2} maxFontSizeMultiplier={1.5} style={[styles.label, fontsReady && { fontFamily: fonts.regular }]}>{label}</Text>
    <MapIcon name="chevron-down" color={colors.secondary} />
  </Pressable>;
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  trigger: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 24, backgroundColor: colors.surface, ...floatingShadow },
  label: { flexShrink: 1, color: colors.text, fontSize: 14, lineHeight: 21 },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, elevation: 10 },
  menu: { position: 'absolute', borderRadius: 16, backgroundColor: colors.surface, overflow: 'hidden', ...floatingShadow },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12,
    marginHorizontal: 8, marginVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: 'transparent' },
  optionContent: { flex: 1, gap: 4 },
  indicator: { width: 24, alignItems: 'center' },
  optionText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  detail: { color: colors.secondary, fontSize: 12, lineHeight: 18 },
  selected: { backgroundColor: colors.surface, borderColor: colors.accent },
  selectedText: { color: colors.accent },
  pressed: { backgroundColor: colors.separator },
});
