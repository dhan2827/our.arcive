import manifest from './frames-manifest.json' with { type: 'json' };

export const OVERLAY_FRAMES = manifest;
export const OVERLAY_BY_ID = new Map(manifest.map(frame => [frame.id, frame]));
export const FRAME_CATEGORIES = ['editorial', 'retro-red', 'analog', 'cute', 'travel', 'grid2x2'];
export const CATEGORY_LABELS = {
  editorial: 'Editorial',
  'retro-red': 'Retro Red',
  analog: 'Analog',
  cute: 'Cute',
  travel: 'Travel',
  grid2x2: 'Grid 2×2',
};
export const LAYOUT_TO_MANIFEST = { '3': '3pose', '4': '4pose', grid: '2x2' };
export const MANIFEST_TO_LAYOUT = { '3pose': '3', '4pose': '4', '2x2': 'grid' };

export function getOverlayFrame(id) {
  return OVERLAY_BY_ID.get(id) || null;
}

export function filterOverlayFrames(layout = 'all', category = 'all') {
  return manifest.filter(frame =>
    (layout === 'all' || frame.layout === LAYOUT_TO_MANIFEST[layout]) &&
    (category === 'all' || frame.category === category)
  );
}
