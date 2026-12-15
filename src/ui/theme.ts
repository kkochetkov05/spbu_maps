export const colors = {
  canvas: '#E5E8EA',
  surface: '#FFFFFF',
  text: '#202124',
  secondary: '#62666B',
  accent: '#CA0610',
  emblem: '#5B6771',
  separator: '#E5E8EA',
  wall: '#A8ADB4',
  corridor: '#D3D9DD',
};

export const fonts = {
  regular: 'OpenSans-Regular',
  semibold: 'OpenSans-SemiBold',
};

export const otherLevelHatch = {
  id: 'other-level-hatch',
  size: 12,
  path: 'M-1 1L1 -1 M0 12L12 0 M11 13L13 11',
  background: colors.canvas,
  stroke: colors.wall,
};

export const floatingShadow = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 16,
  elevation: 3,
};
