import manifest from './frames-manifest.json' with { type: 'json' };

export const OVERLAY_FRAMES = manifest;
export const OVERLAY_BY_ID = new Map(manifest.map(frame => [frame.id, frame]));
export const FRAME_CATEGORIES = ['alkateri', 'dongker', 'the1975', 'poster', 'lainnya'];
export const CATEGORY_LABELS = { alkateri: 'Alkateri', dongker: 'Dongker', the1975: 'The 1975', poster: 'Poster 4R', lainnya: 'Lainnya' };
export const LAYOUT_LABELS = { all: 'Semua', strip12: 'Strip 1–2 Pose', strip3: 'Strip 3 Pose', strip4: 'Strip 4 Pose', poster: 'Poster 4R' };
export const LAYOUT_KEYS = Object.keys(LAYOUT_LABELS);
export function frameLayoutKey(frame) { return frame.layout === 'poster' ? 'poster' : frame.poseCount <= 2 ? 'strip12' : frame.poseCount === 3 ? 'strip3' : 'strip4'; }
export function getOverlayFrame(id) { return OVERLAY_BY_ID.get(id) || null; }
export function filterOverlayFrames(layout = 'all', category = 'all') {
  return manifest.filter(frame => (layout === 'all' || frameLayoutKey(frame) === layout) && (category === 'all' || frame.category === category));
}
