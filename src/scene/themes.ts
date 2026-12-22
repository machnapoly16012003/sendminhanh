export type ThemeId = 'classic' | 'sakura' | 'sunset' | 'aurora';

export interface BouquetTheme {
  id: ThemeId;
  label: string;
  swatch: string;
  accentHex: string;
  textGradient: string;
  textGlow: string;
  subtitleColor: string;
  bgInner: string;
  bgOuter: string;
  flowerPalettes: Array<{
    inner: [number, number, number];
    mid: [number, number, number];
    tip: [number, number, number];
  }>;
  stamenColor: [number, number, number];
  babysBreathColor: [number, number, number];
  stemBase: [number, number, number];
  stemTip: [number, number, number];
  leafBase: [number, number, number];
  leafTip: [number, number, number];
  vaseBase: [number, number, number];
  vaseRim: [number, number, number];
  ribbonColor: [number, number, number];
  ribbonGlow: [number, number, number];
  butterflyCore: [number, number, number];
  butterflyEdge: [number, number, number];
  dustA: [number, number, number];
  dustB: [number, number, number];
}

export const BOUQUET_THEMES: Record<ThemeId, BouquetTheme> = {
  classic: {
    id: 'classic',
    label: 'Hồng Ngọt',
    swatch: 'linear-gradient(135deg, #ff5f9e, #ffd166)',
    accentHex: '#ff7eb6',
    textGradient: 'linear-gradient(110deg, #ffd1e8 0%, #ff79b4 28%, #ffe39a 56%, #ff8cc6 80%, #fff0f7 100%)',
    textGlow: 'rgba(255, 110, 175, 0.72)',
    subtitleColor: '#ffd9ec',
    bgInner: '#1c0c22',
    bgOuter: '#06040d',
    flowerPalettes: [
      { inner: [0.68, 0.06, 0.28], mid: [0.96, 0.24, 0.52], tip: [1.0, 0.62, 0.78] }, // Vivid Rose Pink
      { inner: [0.78, 0.38, 0.04], mid: [0.98, 0.72, 0.14], tip: [1.0, 0.90, 0.44] }, // Rich Golden Tulip
      { inner: [0.72, 0.14, 0.42], mid: [0.96, 0.42, 0.68], tip: [1.0, 0.78, 0.88] }, // Stargazer Pink Lily
      { inner: [0.80, 0.22, 0.24], mid: [0.98, 0.48, 0.44], tip: [1.0, 0.80, 0.72] }, // Velvet Coral Rose
    ],
    stamenColor: [1.0, 0.90, 0.36],
    babysBreathColor: [1.0, 0.95, 0.97],
    stemBase: [0.10, 0.36, 0.18],
    stemTip: [0.28, 0.72, 0.38],
    leafBase: [0.08, 0.42, 0.22],
    leafTip: [0.36, 0.86, 0.48],
    vaseBase: [0.78, 0.34, 0.54],
    vaseRim: [1.0, 0.80, 0.90],
    ribbonColor: [1.0, 0.44, 0.68],
    ribbonGlow: [1.0, 0.86, 0.94],
    butterflyCore: [0.60, 0.88, 1.0],
    butterflyEdge: [1.0, 0.68, 0.92],
    dustA: [1.0, 0.74, 0.88],
    dustB: [1.0, 0.90, 0.55],
  },
  sakura: {
    id: 'sakura',
    label: 'Anh Đào',
    swatch: 'linear-gradient(135deg, #ffb6d5, #c9a7ff)',
    accentHex: '#ffb3d6',
    textGradient: 'linear-gradient(110deg, #fff0f7 0%, #ffa8d0 28%, #d4b8ff 58%, #ffc6e3 84%, #ffffff 100%)',
    textGlow: 'rgba(220, 150, 255, 0.7)',
    subtitleColor: '#f1dfff',
    bgInner: '#1a0e29',
    bgOuter: '#06040e',
    flowerPalettes: [
      { inner: [0.74, 0.24, 0.50], mid: [0.98, 0.56, 0.78], tip: [1.0, 0.84, 0.94] },
      { inner: [0.46, 0.22, 0.82], mid: [0.74, 0.50, 0.98], tip: [0.92, 0.82, 1.0] },
      { inner: [0.80, 0.38, 0.62], mid: [0.98, 0.70, 0.86], tip: [1.0, 0.90, 0.96] },
    ],
    stamenColor: [1.0, 0.86, 0.62],
    babysBreathColor: [0.96, 0.95, 1.0],
    stemBase: [0.14, 0.38, 0.28],
    stemTip: [0.34, 0.76, 0.58],
    leafBase: [0.12, 0.44, 0.34],
    leafTip: [0.42, 0.84, 0.68],
    vaseBase: [0.76, 0.48, 0.78],
    vaseRim: [1.0, 0.86, 0.98],
    ribbonColor: [0.90, 0.56, 0.96],
    ribbonGlow: [1.0, 0.90, 1.0],
    butterflyCore: [1.0, 0.78, 0.94],
    butterflyEdge: [0.72, 0.88, 1.0],
    dustA: [1.0, 0.82, 0.94],
    dustB: [0.80, 0.72, 1.0],
  },
  sunset: {
    id: 'sunset',
    label: 'Hoàng Hôn',
    swatch: 'linear-gradient(135deg, #ff7b54, #ffd56b)',
    accentHex: '#ff9d6c',
    textGradient: 'linear-gradient(110deg, #fff1cf 0%, #ffb56b 30%, #ff7d91 60%, #ffe094 86%, #fff8ea 100%)',
    textGlow: 'rgba(255, 148, 92, 0.72)',
    subtitleColor: '#ffe7cb',
    bgInner: '#21100e',
    bgOuter: '#080408',
    flowerPalettes: [
      { inner: [0.72, 0.14, 0.12], mid: [0.98, 0.44, 0.22], tip: [1.0, 0.78, 0.46] },
      { inner: [0.80, 0.40, 0.04], mid: [0.98, 0.72, 0.16], tip: [1.0, 0.90, 0.56] },
      { inner: [0.70, 0.10, 0.30], mid: [0.96, 0.38, 0.48], tip: [1.0, 0.74, 0.68] },
    ],
    stamenColor: [1.0, 0.95, 0.48],
    babysBreathColor: [1.0, 0.94, 0.82],
    stemBase: [0.16, 0.34, 0.14],
    stemTip: [0.38, 0.68, 0.28],
    leafBase: [0.14, 0.40, 0.16],
    leafTip: [0.50, 0.78, 0.32],
    vaseBase: [0.82, 0.40, 0.34],
    vaseRim: [1.0, 0.82, 0.68],
    ribbonColor: [1.0, 0.62, 0.36],
    ribbonGlow: [1.0, 0.90, 0.74],
    butterflyCore: [1.0, 0.84, 0.46],
    butterflyEdge: [1.0, 0.52, 0.62],
    dustA: [1.0, 0.80, 0.56],
    dustB: [1.0, 0.58, 0.66],
  },
  aurora: {
    id: 'aurora',
    label: 'Dạ Quang',
    swatch: 'linear-gradient(135deg, #4df0ff, #ff64d8)',
    accentHex: '#6beeff',
    textGradient: 'linear-gradient(110deg, #b8fbff 0%, #6ee7ff 28%, #ff8ae8 58%, #9d9dff 84%, #e8ffff 100%)',
    textGlow: 'rgba(92, 226, 255, 0.7)',
    subtitleColor: '#d9faff',
    bgInner: '#081828',
    bgOuter: '#03050d',
    flowerPalettes: [
      { inner: [0.06, 0.38, 0.82], mid: [0.22, 0.78, 0.98], tip: [0.70, 0.96, 1.0] },
      { inner: [0.66, 0.08, 0.62], mid: [0.98, 0.34, 0.86], tip: [1.0, 0.76, 0.96] },
      { inner: [0.28, 0.14, 0.82], mid: [0.54, 0.42, 0.98], tip: [0.84, 0.80, 1.0] },
    ],
    stamenColor: [1.0, 0.94, 0.52],
    babysBreathColor: [0.88, 0.98, 1.0],
    stemBase: [0.06, 0.36, 0.38],
    stemTip: [0.18, 0.82, 0.74],
    leafBase: [0.06, 0.40, 0.44],
    leafTip: [0.24, 0.92, 0.82],
    vaseBase: [0.24, 0.48, 0.86],
    vaseRim: [0.74, 0.94, 1.0],
    ribbonColor: [0.96, 0.42, 0.92],
    ribbonGlow: [0.78, 0.96, 1.0],
    butterflyCore: [0.42, 1.0, 0.94],
    butterflyEdge: [1.0, 0.58, 0.96],
    dustA: [0.58, 0.94, 1.0],
    dustB: [1.0, 0.62, 0.94],
  },
};

export const THEME_LIST: BouquetTheme[] = [
  BOUQUET_THEMES.classic,
  BOUQUET_THEMES.sakura,
  BOUQUET_THEMES.sunset,
  BOUQUET_THEMES.aurora,
];
