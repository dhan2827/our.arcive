import { getOverlayFrame } from './overlay-frames.js';

export function getSlotGeometry(frameId, index) {
  const slot = getOverlayFrame(frameId)?.slots[index];
  return slot && slot.w > 0 && slot.h > 0 ? slot : { w: 4, h: 3 };
}

export function getSlotRatio(frameId, index) {
  const { w, h } = getSlotGeometry(frameId, index);
  return w / h; // Manifest slots use absolute canvas pixels.
}
