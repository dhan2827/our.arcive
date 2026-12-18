import { state, getLoadedImage } from '../state.js';
import { COLOR_PRESETS } from '../data/frames.js';
import { applyAnalogFilter } from './analog-filter.js';
import { showToast } from '../ui/shared.js';
import { getOverlayFrame } from '../data/overlay-frames.js';
import { loadImage, renderFramedPhoto } from '../data/frames-overlay.js';
import { drawPhotoCrop } from './photo-crop.js';
import { recordExport } from '../data/admin-api.js';
import { saveExportFile } from './download.js';

const frameImagePromises = new Map();
const photoImagePromises = new Map();
const renderRevisions = new WeakMap();

function frameImageFor(frame) {
  if (!frameImagePromises.has(frame.id)) frameImagePromises.set(frame.id, loadImage(frame.file));
  return frameImagePromises.get(frame.id);
}

function photoImageFor(src) {
  if (!photoImagePromises.has(src)) {
    photoImagePromises.set(src, loadImage(src));
    if (photoImagePromises.size > 16) photoImagePromises.delete(photoImagePromises.keys().next().value);
  }
  return photoImagePromises.get(src);
}

async function renderOverlayFrame(canvas, frame, customState) {
  const revision = (renderRevisions.get(canvas) || 0) + 1;
  renderRevisions.set(canvas, revision);
  const scale = customState.scale || 1;
  const slots = customState.slots || state.slots;
  const [frameImage, ...images] = await Promise.all([
    frameImageFor(frame),
    ...frame.slots.map((_, i) => customState.liveSources?.[i] || (slots[i]?.dataUrl ? photoImageFor(slots[i].dataUrl) : null)),
  ]);
  const photos = images.map((image, index) => {
    if (!image) return null;
    const geometry = frame.slots[index];
    const slot = slots[index];
    const prepared = document.createElement('canvas');
    prepared.width = Math.round(geometry.w * scale);
    prepared.height = Math.round(geometry.h * scale);
    const ctx = prepared.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawPhotoCrop(ctx, image, 0, 0, prepared.width, prepared.height, slot);
    applyAnalogFilter(ctx, prepared.width, prepared.height, state.filter, slot);
    return prepared;
  });
  const output = document.createElement('canvas');
  const selectedColor = state.customColor || COLOR_PRESETS.find(color => color.key === state.colorPreset)?.hex;
  await renderFramedPhoto(output, frame, photos, {
    frameImage, scale, returnDataURL: false,
    bgColor: selectedColor || '#F4EFE6',
    frameTint: selectedColor || undefined,
    filter: 'none',
  });
  if (renderRevisions.get(canvas) !== revision) return;
  canvas.width = output.width;
  canvas.height = output.height;
  const finalCtx = canvas.getContext('2d');
  finalCtx.imageSmoothingEnabled = true;
  finalCtx.imageSmoothingQuality = 'high';
  finalCtx.drawImage(output, 0, 0);
}

export function drawCoverImage(ctx, img, x, y, w, h, slot) { drawPhotoCrop(ctx, img, x, y, w, h, slot); }
export function renderStripToCanvas(canvas, customState = {}) {
  const frame = getOverlayFrame(customState.frameId || state.frameId);
  if (!frame) throw new Error('Bingkai tidak ditemukan.');
  return renderOverlayFrame(canvas, frame, customState);
}

async function downloadPhoto(isDouble = false, format = 'png') {
      const single = document.createElement('canvas');
      try {
        await renderStripToCanvas(single, { isThumb: false, scale: getOverlayFrame(state.frameId)?.layout === 'poster' ? 1 : getOverlayFrame(state.frameId)?.canvasWidth === 1088 ? 1200 / 1088 : 1 });
      } catch (error) {
        console.error('Gagal merender bingkai:', error);
        showToast('Bingkai belum dapat dimuat. Coba unduh lagi.');
        return;
      }
      let out = single;
      if (isDouble) {
        out = document.createElement('canvas');
        const poster = getOverlayFrame(state.frameId)?.layout === 'poster';
        out.width = poster ? 3200 : single.width * 2;
        out.height = poster ? 2400 : single.height;
        const ctx = out.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#FBF8F3';
        ctx.fillRect(0, 0, out.width, out.height);
        if (poster) {
          ctx.drawImage(single, 0, 0, 1600, 2400);
          ctx.drawImage(single, 1600, 0, 1600, 2400);
        } else {
          ctx.drawImage(single, 0, 0);
          ctx.drawImage(single, single.width, 0);
        }
        ctx.strokeStyle = 'rgba(43,38,35,0.28)';
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(out.width / 2, 10); ctx.lineTo(out.width / 2, out.height - 10); ctx.stroke();
      }
      const jpg = format === 'jpg';
      if (jpg) {
        const ctx = out.getContext('2d');
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#FBF8F3';
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.restore();
      }
      const filename = jpg
        ? `our-arcive-${state.frameId}-${state.layout}-${isDouble ? 'sheet-2x-' : ''}hd.jpg`
        : isDouble
        ? `our-arcive-sheet-2x-${state.frameId}.png`
        : `our-arcive-${getOverlayFrame(state.frameId)?.layout === 'poster' ? 'poster' : 'strip'}-${state.frameId}.png`;
      let blob;
      try {
        const mime = jpg ? 'image/jpeg' : 'image/png';
        blob = await new Promise((resolve, reject) => out.toBlob(value => value ? resolve(value) : reject(new Error('File gambar gagal dibuat.')), mime, jpg ? 0.98 : undefined));
        if (blob.type !== mime) throw new Error('Format gambar tidak didukung browser ini.');
      } catch (error) {
        showToast(error.message);
        return;
      }
      const frame = getOverlayFrame(state.frameId);
      const layout = frame?.layout === 'poster' ? 'Poster 4R' : `Strip ${frame?.poseCount || state.slots.length} Pose`;
      const color = state.customColor || COLOR_PRESETS.find(preset => preset.key === state.colorPreset)?.hex || frame?.accent || '#C95B3D';
      void recordExport({ frameId: state.frameId, frameName: frame?.name || state.frameId, layout, color }).catch(() => {});
      try { await saveExportFile({ blob, filename, title: jpg ? 'JPG HD our.arcive' : isDouble ? 'Lembar Cetak our.arcive' : 'Strip Foto our.arcive', preferDownload: jpg }); }
      catch (error) { showToast(error.message || 'File gagal disiapkan.'); }
    }

export const downloadStripPNG = (isDouble = false) => downloadPhoto(isDouble, 'png');
export const downloadStripJPG = (isDouble = false) => downloadPhoto(isDouble, 'jpg');
