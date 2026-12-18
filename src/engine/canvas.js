import { state, getLoadedImage } from '../state.js';
import { FRAMES, LAYOUTS, FILTERS, COLOR_PRESETS } from '../data/frames.js';
import { drawDemoPortraitToCtx } from './camera.js';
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

function drawOverlayAccessories(ctx, frame, scale) {
  const { canvasWidth: width, canvasHeight: height } = frame;
  ctx.save();
  ctx.scale(scale, scale);
  if (state.showWashi) {
    const first = frame.slots[0];
    ctx.save();
    ctx.translate(first.x - 6, first.y - 8);
    ctx.rotate(-0.24);
    ctx.fillStyle = 'rgba(217,167,90,0.75)';
    ctx.fillRect(-14, -17, 118, 34);
    ctx.restore();
  }
  if (state.showGrain) {
    let seed = 217;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(43,38,35,0.11)';
    for (let i = 0; i < 2600; i++) ctx.fillRect(random() * width, random() * height, 1.3, 1.3);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (state.showDate || state.dateText.trim()) {
    const date = state.dateText.trim() || new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());
    ctx.font = `700 ${Math.max(18, width * 0.025)}px "Space Mono", monospace`;
    ctx.textAlign = 'right';
    const textWidth = ctx.measureText(date).width;
    ctx.fillStyle = 'rgba(251,248,243,0.94)';
    ctx.fillRect(width - textWidth - 48, height - 54, textWidth + 32, 34);
    ctx.fillStyle = '#2B2623';
    ctx.fillText(date, width - 32, height - 31);
  }
  if (state.showWatermark) {
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(18, width * 0.026)}px "Fraunces", Georgia, serif`;
    ctx.fillStyle = 'rgba(251,248,243,0.94)';
    ctx.fillRect(width / 2 - 86, height - 46, 172, 30);
    ctx.fillStyle = '#2B2623';
    ctx.fillText('our.arcive', width / 2, height - 25);
  }
  if (state.sticker !== 'none') {
    const symbols = { star: '✦', heart: '♥', cap26: "'26", flower: '✿' };
    ctx.save();
    ctx.translate(width - 54, 62);
    ctx.rotate(0.12);
    ctx.fillStyle = '#C95B3D';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FBF8F3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 32px "Fraunces", Georgia, serif`;
    ctx.fillText(symbols[state.sticker], 0, 1);
    ctx.restore();
  }
  ctx.restore();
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
    ctx.filter = `brightness(${slot.brightness ?? 100}%) contrast(${slot.contrast ?? 100}%)`;
    drawPhotoCrop(ctx, image, 0, 0, prepared.width, prepared.height, slot);
    return prepared;
  });
  const output = document.createElement('canvas');
  const selectedColor = state.customColor || COLOR_PRESETS.find(color => color.key === state.colorPreset)?.hex;
  await renderFramedPhoto(output, frame, photos, {
    frameImage, scale, returnDataURL: false,
    bgColor: selectedColor || '#F4EFE6',
    frameTint: selectedColor || undefined,
    filter: FILTERS[state.filter]?.css || 'none',
    showText: Boolean(state.caption.trim() || state.subtitle.trim()),
    title: state.caption.trim(), subtitle: state.subtitle.trim(),
  });
  if (!customState.isThumb) drawOverlayAccessories(output.getContext('2d'), frame, scale);
  if (renderRevisions.get(canvas) !== revision) return;
  canvas.width = output.width;
  canvas.height = output.height;
  const finalCtx = canvas.getContext('2d');
  finalCtx.imageSmoothingEnabled = true;
  finalCtx.imageSmoothingQuality = 'high';
  finalCtx.drawImage(output, 0, 0);
}

export function drawCoverImage(ctx, img, x, y, w, h, slot) {
      drawPhotoCrop(ctx, img, x, y, w, h, slot);
    }

    export function renderStripToCanvas(canvas, customState = {}) {
      const overlayFrame = getOverlayFrame(customState.frameId || state.frameId);
      if (overlayFrame) return renderOverlayFrame(canvas, overlayFrame, customState);
      const frame = FRAMES.find(f => f.id === (customState.frameId || state.frameId)) || FRAMES[0];
      const layout = LAYOUTS[customState.layout || state.layout] || LAYOUTS['4'];
      const slots = customState.slots || state.slots;
      const isThumb = Boolean(customState.isThumb);
      const showDemoIfEmpty = Boolean(customState.showDemoIfEmpty);
      const scale = customState.scale || 1;

      const presetHex = COLOR_PRESETS.find(c => c.key === state.colorPreset)?.hex;
      const overrideBg = customState.isThumb ? null : (state.customColor || presetHex);
      let bgHex = overrideBg || frame.bg;
      let inkHex = frame.ink;
      let mutedHex = frame.muted;
      let accentHex = frame.accent;
      if (overrideBg) {
        const darkBg = ['#2B2623', '#C95B3D', '#6D7C68', '#26324A', '#1D1B1A', '#1B2138'].includes(overrideBg.toUpperCase());
        inkHex = darkBg ? '#FBF8F3' : '#2B2623';
        mutedHex = darkBg ? 'rgba(251,248,243,0.78)' : '#6B5F57';
        accentHex = darkBg ? '#EBD9A8' : '#C95B3D';
      }

      const isGrid = layout.id === 'grid';
      const cols = isGrid ? 2 : 1;
      const rows = isGrid ? 2 : layout.count;

      const pad = Math.round((frame.id === 'klip-film' ? 46 : 34) * scale);
      const gap = Math.round(18 * scale);
      const headerH = Math.round(62 * scale);
      const footerH = Math.round((frame.id === 'kertas-polaroid' ? 116 : 92) * scale);
      const pW = Math.round((isGrid ? 280 : 356) * scale);
      const pH = Math.round((isGrid ? 228 : 244) * scale);

      canvas.width = pad * 2 + cols * pW + (cols - 1) * gap;
      canvas.height = headerH + rows * pH + (rows - 1) * gap + footerH;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Frame-specific decorations
      if (frame.id === 'arsip-klasik' && !overrideBg) {
        ctx.strokeStyle = 'rgba(43,38,35,0.22)';
        ctx.lineWidth = 1.5 * scale;
        ctx.strokeRect(10 * scale, 10 * scale, canvas.width - 20 * scale, canvas.height - 20 * scale);
        ctx.strokeRect(15 * scale, 15 * scale, canvas.width - 30 * scale, canvas.height - 30 * scale);
      } else if (frame.id === 'klip-film') {
        ctx.fillStyle = '#F4EFE6';
        for (let y = 24 * scale; y < canvas.height - 20 * scale; y += 34 * scale) {
          ctx.fillRect(10 * scale, y, 16 * scale, 22 * scale);
          ctx.fillRect(canvas.width - 26 * scale, y, 16 * scale, 22 * scale);
        }
      } else if (frame.id === 'langit-pagi' && !overrideBg) {
        const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grd.addColorStop(0, '#CFE4F2');
        grd.addColorStop(1, '#FBF8F3');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#D9A75A';
        ctx.beginPath(); ctx.arc(canvas.width - 42 * scale, 34 * scale, 14 * scale, 0, Math.PI * 2); ctx.fill();
      } else if (frame.id === 'malam-bintang' && !overrideBg) {
        ctx.fillStyle = '#EBD9A8';
        for (let s = 0; s < 26; s++) {
          ctx.beginPath();
          ctx.arc((s * 97) % canvas.width, (s * 173) % canvas.height, (s % 3 === 0 ? 2.4 : 1.3) * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath(); ctx.arc(canvas.width - 36 * scale, 32 * scale, 11 * scale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = bgHex;
        ctx.beginPath(); ctx.arc(canvas.width - 30 * scale, 29 * scale, 9 * scale, 0, Math.PI * 2); ctx.fill();
      } else if (frame.id === 'studio-polka' && !overrideBg) {
        ctx.fillStyle = 'rgba(201,91,61,0.18)';
        for (let y = 16 * scale; y < canvas.height; y += 34 * scale) {
          for (let x = 16 * scale; x < canvas.width; x += 34 * scale) {
            ctx.beginPath(); ctx.arc(x + ((y / (34 * scale)) % 2) * 16 * scale, y, 4.5 * scale, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (frame.id === 'pesta-bunga' && !overrideBg) {
        ctx.fillStyle = 'rgba(109, 124, 104, 0.16)';
        ctx.fillRect(0, 0, canvas.width, 16 * scale);
        ctx.fillStyle = '#FBF8F3';
        for (let f = 0; f < 10; f++) {
          ctx.beginPath(); ctx.arc(24 * scale + f * 40 * scale, canvas.height - 20 * scale, 5 * scale, 0, Math.PI * 2); ctx.fill();
        }
      } else if (frame.id === 'jurnal-nusantara' && !overrideBg) {
        ctx.strokeStyle = 'rgba(217,167,90,0.35)';
        ctx.lineWidth = 1.6 * scale;
        for (let y = 20 * scale; y < canvas.height; y += 48 * scale) {
          for (let x = 20 * scale; x < canvas.width; x += 48 * scale) {
            ctx.beginPath();
            ctx.moveTo(x, y - 9 * scale); ctx.lineTo(x + 9 * scale, y);
            ctx.lineTo(x, y + 9 * scale); ctx.lineTo(x - 9 * scale, y);
            ctx.closePath(); ctx.stroke();
          }
        }
      } else if (frame.id === 'pastel-y2k') {
        ctx.fillStyle = '#5B567A';
        ctx.fillRect(0, 0, canvas.width, 24 * scale);
        ctx.fillStyle = '#FBF8F3';
        [14, 28, 42].forEach(cx => { ctx.beginPath(); ctx.arc(cx * scale, 12 * scale, 3.8 * scale, 0, Math.PI * 2); ctx.fill(); });
      }

      // Header
      ctx.textAlign = 'center';
      ctx.fillStyle = inkHex;
      ctx.font = frame.id === 'arsip-klasik'
        ? `italic 700 ${19 * scale}px "Fraunces", Georgia, serif`
        : `700 ${13 * scale}px "Space Mono", monospace`;
      ctx.fillText(frame.header, canvas.width / 2, (frame.id === 'pastel-y2k' ? 46 : 38) * scale);

      if (frame.id === 'tiket-senja') {
        ctx.strokeStyle = 'rgba(43,38,35,0.28)';
        ctx.setLineDash([5 * scale, 4 * scale]);
        ctx.beginPath(); ctx.moveTo(14 * scale, headerH - 8 * scale); ctx.lineTo(canvas.width - 14 * scale, headerH - 8 * scale); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Slots
      const fCssBase = FILTERS[state.filter]?.css || 'none';
      for (let i = 0; i < layout.count; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = pad + c * (pW + gap);
        const y = headerH + r * (pH + gap);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, pW, pH);
        ctx.clip();

        const slot = slots[i];
        if (slot && slot.dataUrl) {
          const im = getLoadedImage(slot.dataUrl);
          if (im && im.complete && im.naturalWidth > 0) {
            let fStr = fCssBase === 'none' ? '' : fCssBase;
            if (slot.brightness !== 100) fStr += ` brightness(${slot.brightness}%)`;
            if (slot.contrast !== 100) fStr += ` contrast(${slot.contrast}%)`;
            ctx.filter = fStr.trim() || 'none';
            drawCoverImage(ctx, im, x, y, pW, pH, slot);
          } else {
            ctx.fillStyle = '#E5DDD0'; ctx.fillRect(x, y, pW, pH);
          }
        } else if (showDemoIfEmpty) {
          const tmp = document.createElement('canvas');
          tmp.width = pW; tmp.height = pH;
          drawDemoPortraitToCtx(tmp.getContext('2d'), pW, pH, i, i);
          ctx.drawImage(tmp, x, y);
        } else {
          ctx.fillStyle = frame.id === 'klip-film' ? '#2F2A28' : '#E7DFD3';
          ctx.fillRect(x, y, pW, pH);
          ctx.fillStyle = frame.id === 'klip-film' ? '#D9A75A' : '#8A7F76';
          ctx.font = `700 ${26 * scale}px "Space Mono", monospace`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(i + 1), x + pW / 2, y + pH / 2);
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(43,38,35,0.22)';
        ctx.lineWidth = 1.5 * scale;
        ctx.strokeRect(x, y, pW, pH);

        if (frame.id === 'klip-film') {
          ctx.fillStyle = '#D9A75A';
          ctx.font = `700 ${9 * scale}px "Space Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.fillText(`0${i + 1}A`, x + 4 * scale, y + pH + 12 * scale);
        }
      }

      // Film Grain
      if (!isThumb && state.showGrain) {
        ctx.fillStyle = 'rgba(251,248,243,0.06)';
        for (let g = 0; g < 160; g++) ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2 * scale, 2 * scale);
      }

      // Washi Tape
      if (!isThumb && state.showWashi) {
        ctx.save();
        ctx.translate(canvas.width / 2, 12 * scale);
        ctx.rotate(-0.025);
        ctx.fillStyle = 'rgba(235, 217, 168, 0.85)';
        ctx.fillRect(-52 * scale, -10 * scale, 104 * scale, 18 * scale);
        ctx.restore();
      }

      // Footer
      const fy = canvas.height - footerH;
      if (frame.id === 'tiket-senja') {
        ctx.fillStyle = inkHex;
        const bw = 110 * scale, bx = (canvas.width - bw) / 2;
        for (let k = 0; k < 28; k++) {
          if (k % 3 !== 0) ctx.fillRect(bx + k * (bw / 28), fy + 52 * scale, (k % 2 === 0 ? 2.4 : 1.3) * scale, 16 * scale);
        }
      }

      ctx.fillStyle = inkHex;
      ctx.textAlign = 'center';
      ctx.font = frame.id === 'kertas-polaroid'
        ? `600 ${28 * scale}px "Caveat", cursive`
        : `italic 500 ${20 * scale}px "Fraunces", Georgia, serif`;
      ctx.fillText(String(state.caption || 'momen kita'), canvas.width / 2, fy + 36 * scale);

      const d = new Date();
      const dateStr = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getFullYear()).slice(-2)}`;
      const footerLine = [
        state.showWatermark ? 'our.arcive' : '',
        state.subtitle.trim() ? state.subtitle.trim() : (state.showDate ? dateStr : '')
      ].filter(Boolean).join('  ·  ');

      if (footerLine) {
        ctx.fillStyle = mutedHex;
        ctx.font = `400 ${10 * scale}px "Space Mono", monospace`;
        ctx.fillText(footerLine, canvas.width / 2, canvas.height - 14 * scale);
      }

      // Sticker Stamp
      if (!isThumb && state.sticker !== 'none') {
        ctx.save();
        ctx.translate(canvas.width - 48 * scale, canvas.height - 48 * scale);
        ctx.rotate(-0.18);
        ctx.fillStyle = accentHex;
        ctx.font = `700 ${20 * scale}px "Space Mono", monospace`;
        ctx.textAlign = 'center';
        const map = { star: '✦', heart: '♥', cap26: "'26", flower: '✿' };
        ctx.fillText(map[state.sticker] || '', 0, 6 * scale);
        ctx.restore();
      }
    }


async function downloadPhoto(isDouble = false, format = 'png') {
      const single = document.createElement('canvas');
      try {
        await renderStripToCanvas(single, { isThumb: false, scale: getOverlayFrame(state.frameId)?.layout === '2x2' ? 5 / 3 : 2 });
      } catch (error) {
        console.error('Gagal merender bingkai:', error);
        showToast('Bingkai belum dapat dimuat. Coba unduh lagi.');
        return;
      }
      let out = single;
      if (isDouble) {
        out = document.createElement('canvas');
        out.width = single.width * 2;
        out.height = single.height;
        const ctx = out.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#FBF8F3';
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(single, 0, 0);
        ctx.drawImage(single, single.width, 0);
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
        ? `our-arcive-${state.frameId}-${state.layout === 'grid' ? 'grid2x2' : `${state.layout}pose`}-${isDouble ? 'sheet-2x-' : ''}hd.jpg`
        : isDouble
        ? `our-arcive-sheet-2x-${state.frameId}.png`
        : `our-arcive-strip-${state.frameId}.png`;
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
      const layout = { '3': '3 Pose', '4': '4 Pose', grid: 'Grid 2x2' }[state.layout];
      const color = state.customColor || COLOR_PRESETS.find(preset => preset.key === state.colorPreset)?.hex || frame?.accent || '#C95B3D';
      void recordExport({ frameId: state.frameId, frameName: frame?.name || FRAMES.find(item => item.id === state.frameId)?.name || state.frameId, layout, color }).catch(() => {});
      try { await saveExportFile({ blob, filename, title: jpg ? 'JPG HD our.arcive' : isDouble ? 'Lembar Cetak our.arcive' : 'Strip Foto our.arcive', preferDownload: jpg }); }
      catch (error) { showToast(error.message || 'File gagal disiapkan.'); }
    }

export const downloadStripPNG = (isDouble = false) => downloadPhoto(isDouble, 'png');
export const downloadStripJPG = (isDouble = false) => downloadPhoto(isDouble, 'jpg');
