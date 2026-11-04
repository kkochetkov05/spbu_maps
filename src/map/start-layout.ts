export function startArtworkLayout(area: { width: number; height: number },
  insets: { left: number; right: number; bottom: number }, fontScale: number) {
  const width = Math.max(0, area.width - insets.left - insets.right - 64);
  const height = Math.max(0, area.height - insets.bottom - 32);
  const fontSize = Math.min(24 * fontScale, width / (11 * 0.65), height * 0.16);
  const lineHeight = fontSize * 1.42;
  const gap = Math.min(24, height * 0.05);
  const logoWidth = Math.max(0, Math.min(200, width * 0.55, (height - lineHeight - gap) * 481 / 582));
  const logoHeight = logoWidth * 582 / 481;
  const groupHeight = logoHeight + gap + lineHeight;
  return { logoWidth, logoHeight, fontSize, lineHeight, gap, groupHeight,
    top: 16 + Math.max(0, height - groupHeight) * 0.42 };
}
