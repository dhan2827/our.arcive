import { state } from '../state.js';
import { getOverlayFrame } from '../data/overlay-frames.js';
import { getSlotGeometry, getSlotRatio } from '../data/slot-geometry.js';
import { loadImage } from '../data/frames-overlay.js';
import { cropMetrics, drawPhotoCrop } from '../engine/photo-crop.js';
import { refreshAllPreviews } from './shared.js';
import { renderStep2Slots } from './step2.js';

let editing = null;
let previousFocus = null;
let drag = null;
const clamp = value => Math.max(-1, Math.min(1, value));

function paint() {
  if (!editing) return;
  const { frame, index, image, overlay, draft } = editing;
  const slot = getSlotGeometry(frame.id, index);
  const canvas = document.getElementById('crop-canvas');
  canvas.width = slot.w;
  canvas.height = slot.h;
  canvas.style.aspectRatio = String(getSlotRatio(frame.id, index));
  const ctx = canvas.getContext('2d');
  drawPhotoCrop(ctx, image, 0, 0, slot.w, slot.h, draft);
  if (overlay) ctx.drawImage(overlay, slot.x, slot.y, slot.w, slot.h, 0, 0, slot.w, slot.h);
  document.getElementById('crop-zoom').value = draft.zoom;
  document.getElementById('crop-zoom-value').textContent = `${Number(draft.zoom).toFixed(1)}×`;
}

export async function openCropEditor(index) {
  const frame = getOverlayFrame(state.frameId);
  const photo = state.slots[index];
  if (!frame || !photo?.dataUrl) return;
  previousFocus = document.activeElement;
  const modal = document.getElementById('modal-crop');
  modal.classList.remove('view-hidden');
  document.getElementById('crop-title').textContent = `Atur Foto ${index + 1}`;
  document.getElementById('crop-save').focus();
  const token = {};
  editing = { token, frame, index, draft: { ...photo }, image: null, overlay: null };
  try {
    const [image, overlay] = await Promise.all([loadImage(photo.dataUrl), loadImage(frame.file)]);
    if (editing?.token !== token) return;
    Object.assign(editing, { image, overlay });
    paint();
  } catch {
    closeCropEditor();
  }
}

export function closeCropEditor(save = false) {
  if (save && editing?.image && state.frameId === editing.frame.id) {
    state.slots[editing.index] = editing.draft;
    renderStep2Slots();
    refreshAllPreviews();
  }
  editing = null;
  drag = null;
  document.getElementById('modal-crop').classList.add('view-hidden');
  previousFocus?.focus?.();
}

export function initCropEditor() {
  const canvas = document.getElementById('crop-canvas');
  document.getElementById('crop-zoom').addEventListener('input', event => {
    if (!editing?.image) return;
    editing.draft.zoom = Number(event.target.value);
    paint();
  });
  document.getElementById('crop-rotate').addEventListener('click', () => {
    if (!editing?.image) return;
    editing.draft.rotation = ((editing.draft.rotation || 0) + 90) % 360;
    editing.draft.panX = editing.draft.panY = 0;
    paint();
  });
  document.getElementById('crop-center').addEventListener('click', () => {
    if (!editing?.image) return;
    Object.assign(editing.draft, { panX: 0, panY: 0, zoom: 1 });
    paint();
  });
  document.getElementById('crop-cancel').addEventListener('click', () => closeCropEditor());
  document.getElementById('crop-save').addEventListener('click', () => closeCropEditor(true));
  canvas.addEventListener('pointerdown', event => {
    if (!editing?.image) return;
    drag = { x: event.clientX, y: event.clientY, panX: editing.draft.panX || 0, panY: editing.draft.panY || 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || !editing?.image) return;
    const rect = canvas.getBoundingClientRect();
    const slot = getSlotGeometry(editing.frame.id, editing.index);
    const { maxX, maxY } = cropMetrics(editing.image, slot.w, slot.h, editing.draft);
    if (maxX) editing.draft.panX = clamp(drag.panX + (event.clientX - drag.x) * slot.w / rect.width / maxX);
    if (maxY) editing.draft.panY = clamp(drag.panY + (event.clientY - drag.y) * slot.h / rect.height / maxY);
    paint();
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('wheel', event => {
    if (!editing?.image) return;
    event.preventDefault();
    editing.draft.zoom = Math.min(2.5, Math.max(1, (editing.draft.zoom || 1) - Math.sign(event.deltaY) * 0.05));
    paint();
  }, { passive: false });
}
