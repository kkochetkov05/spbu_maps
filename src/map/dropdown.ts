export type MenuAnchor = { x: number; y: number; height: number };

export function dropdownLayout(anchor: MenuAnchor, window: { width: number; height: number },
  insets: { top: number; bottom: number; left: number; right: number }) {
  const leftEdge = insets.left + 16;
  const width = Math.min(300, Math.max(0, window.width - leftEdge - insets.right - 16));
  const bottom = window.height - insets.bottom - 16;
  const below = anchor.y + anchor.height + 8;
  const opensBelow = bottom - below >= 48;
  const top = opensBelow ? below : insets.top + 16;
  return {
    width, top,
    left: Math.max(leftEdge, Math.min(anchor.x, window.width - insets.right - 16 - width)),
    maxHeight: Math.max(0, (opensBelow ? bottom : anchor.y - 8) - top),
  };
}
