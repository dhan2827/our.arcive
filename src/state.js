

import { OVERLAY_FRAMES, getOverlayFrame, MANIFEST_TO_LAYOUT } from './data/overlay-frames.js';
import { releaseLiveClips } from './engine/live-media.js';

const defaultEdit = () => ({
  filter: 'asli', colorPreset: 'default', customColor: null,
  showWashi: false, showDate: false, showGrain: false, showWatermark: false,
  sticker: 'none', caption: '', subtitle: '', dateText: '',
});

const editKeys = Object.keys(defaultEdit());

export const state = {
      step: 1,
      theme: 'darkroom',
      frameId: OVERLAY_FRAMES[0].id,
      layout: '4',
      filter: 'asli',
      colorPreset: 'default',
      customColor: null,
      showWashi: false,
      showDate: false,
      showGrain: false,
      showWatermark: false,
      sticker: 'none',
      caption: '',
      subtitle: '',
      dateText: '',
      timerSec: 3,
      mirror: true,
      facingMode: 'user',
      soundOn: true,
      activeSlot: 0,
      slots: [null, null, null, null],
      stream: null,
      demoStream: false,
      demoRAF: null,
      isCapturing: false,
      editOpen: false,
      landingCat: 'all',
      landingLayout: 'all',
      studioCat: 'all',
      studioLayout: 'all',
      editsByFrame: {},
      heroThemeIdx: 0
    };

export function persistFrameEdits() {
  if (!getOverlayFrame(state.frameId)) return;
  state.editsByFrame[state.frameId] = Object.fromEntries(editKeys.map(key => [key, state[key]]));
}

export function selectFrame(frameId) {
  const frame = getOverlayFrame(frameId);
  if (!frame) return false;
  if (frameId !== state.frameId) releaseLiveClips(state.slots);
  persistFrameEdits();
  state.frameId = frame.id;
  state.layout = MANIFEST_TO_LAYOUT[frame.layout];
  const edits = state.editsByFrame[frame.id] || defaultEdit();
  for (const key of editKeys) state[key] = edits[key];
  state.slots = Array.from({ length: frame.poseCount }, (_, index) => state.slots[index] || null);
  state.activeSlot = Math.min(state.activeSlot, frame.poseCount - 1);
  return true;
}

export function resetFrameEdits() {
  delete state.editsByFrame[state.frameId];
  Object.assign(state, defaultEdit());
}

export function isFrameEdited() {
  const baseline = defaultEdit();
  return editKeys.some(key => state[key] !== baseline[key]);
}

    const imgCache = new Map();
    export function releaseLoadedImage(src) { if (src) imgCache.delete(src); }
    let imageLoadCallback = () => {};
    export function setImageLoadCallback(callback) { imageLoadCallback = callback; }
    export function getLoadedImage(src) {
      if (!src) return null;
      if (imgCache.has(src)) return imgCache.get(src);
      const im = new Image();
      im.src = src;
      im.onload = () => imageLoadCallback();
      imgCache.set(src, im);
      return im;
    }
