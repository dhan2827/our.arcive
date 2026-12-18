export const LAYOUTS = {
  strip12: { id: 'strip12', name: 'Strip 1–2 Pose' },
  strip3: { id: 'strip3', name: 'Strip 3 Pose' },
  strip4: { id: 'strip4', name: 'Strip 4 Pose' },
  poster: { id: 'poster', name: 'Poster 4R' },
};
export const FILTERS = {
  asli: { name: 'Asli', css: 'none', brightness: 0, contrast: 1, saturation: 1 },
  clean: { name: 'Clean Glow', css: 'brightness(1.08) contrast(.94) saturate(1.05)', brightness: 13, contrast: .94, saturation: 1.05 },
  warm: { name: 'Warm Film', css: 'sepia(.18) saturate(1.12) contrast(.97)', brightness: 3, contrast: .97, saturation: 1.12, tint: [10, 5, -5] },
  cool: { name: 'Cool Mist', css: 'saturate(.92) brightness(1.04) hue-rotate(8deg)', brightness: 6, contrast: .96, saturation: .92, tint: [-5, 1, 9] },
  peach: { name: 'Soft Peach', css: 'sepia(.1) saturate(1.06) brightness(1.04)', brightness: 5, contrast: .95, saturation: 1.06, tint: [9, 1, 2] },
  vintage: { name: 'Vintage Fade', css: 'sepia(.16) contrast(.82) saturate(.8) brightness(1.06)', brightness: 12, contrast: .82, saturation: .8, tint: [5, 3, -2] },
  cinema: { name: 'Cinema Mood', css: 'contrast(1.16) saturate(.95)', brightness: -3, contrast: 1.16, saturation: .95, tint: [2, 0, 4] },
  sepia: { name: 'Sepia Klasik', css: 'sepia(.7) contrast(1.02)', brightness: 0, contrast: 1.02, saturation: .85, sepia: .7 },
  bw: { name: 'B&W Studio', css: 'grayscale(1) contrast(1.06)', brightness: 0, contrast: 1.06, saturation: 0 },
  noir: { name: 'Noir Drama', css: 'grayscale(1) contrast(1.35)', brightness: -5, contrast: 1.35, saturation: 0 },
};
export const COLOR_PRESETS = [
  { key: 'default', name: 'Default Tema', hex: null },
  { key: 'krem', name: 'Krem Arsip', hex: '#FBF8F3' },
  { key: 'espresso', name: 'Espresso', hex: '#2B2623' },
  { key: 'terakota', name: 'Terakota', hex: '#C95B3D' },
  { key: 'sage', name: 'Sage', hex: '#6D7C68' },
];
export const HERO_STRIP_THEMES = [
  { bg: '#FBF8F3', cap: 'momen manis' },
  { bg: '#DCE5D7', cap: 'sore santai' },
  { bg: '#F3D2C7', cap: 'tawa hangat' },
];
