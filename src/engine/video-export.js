import { state } from '../state.js';
import { getOverlayFrame } from '../data/overlay-frames.js';
import { getSlotGeometry } from '../data/slot-geometry.js';
import { drawCoverToCanvas, loadImage } from '../data/frames-overlay.js';
import { FILTERS } from '../data/frames.js';
import { drawPhotoCrop } from './photo-crop.js';
import { renderStripToCanvas } from './canvas.js';
import { supportedVideoMime } from './live-media.js';

let activeController = null;
export function cancelVideoExport() { activeController?.abort(); activeController = null; }

function waitForVideo(video, signal) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener('loadeddata', ready);
      video.removeEventListener('error', failed);
      signal.removeEventListener('abort', cancelled);
      clearTimeout(timeout);
    };
    const ready = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error('Klip kamera tidak dapat dibaca.')); };
    const cancelled = () => { cleanup(); reject(new DOMException('Dibatalkan', 'AbortError')); };
    const timeout = setTimeout(failed, 5000);
    video.addEventListener('loadeddata', ready, { once: true });
    video.addEventListener('error', failed, { once: true });
    signal.addEventListener('abort', cancelled, { once: true });
    if (signal.aborted) cancelled(); else video.load();
  });
}

async function encodeFiveSeconds(canvas, draw, onProgress, controller) {
  const mimeType = supportedVideoMime();
  if (!mimeType || !canvas.captureStream) throw new Error('Browser ini belum mendukung ekspor video MP4/WebM.');
  await draw(0);
  if (controller.signal.aborted) throw new DOMException('Dibatalkan', 'AbortError');
  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1200000 });
  const chunks = [];
  let raf = 0;
  let timer = 0;
  let busy = false;
  const finished = new Promise((resolve, reject) => {
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = event => reject(event.error || new Error('Perekaman video gagal.'));
    recorder.onstop = () => controller.signal.aborted ? reject(new DOMException('Dibatalkan', 'AbortError')) : resolve(new Blob(chunks, { type: recorder.mimeType || mimeType }));
  });
  const abort = () => { if (recorder.state === 'recording') recorder.stop(); };
  controller.signal.addEventListener('abort', abort, { once: true });
  try {
    recorder.start(500);
    const start = performance.now();
    const tick = async () => {
      if (controller.signal.aborted || recorder.state !== 'recording') return;
      const elapsed = Math.min(5000, performance.now() - start);
      if (!busy) {
        busy = true;
        try { await draw(elapsed); onProgress?.(Math.min(99, Math.round(elapsed / 50))); }
        catch { /* Keep the preceding frame if one draw is late. */ }
        finally { busy = false; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 5000);
    const blob = await finished;
    if (!blob.size) throw new Error('Video kosong. Coba lagi.');
    onProgress?.(100);
    return blob;
  } finally {
    clearTimeout(timer); cancelAnimationFrame(raf);
    controller.signal.removeEventListener('abort', abort);
    stream.getTracks().forEach(track => track.stop());
  }
}

function downloadVideo(blob, basename) {
  const extension = blob.type.startsWith('video/mp4') ? 'mp4' : 'webm';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${basename}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function exportSlideshow(onProgress) {
  cancelVideoExport();
  const controller = new AbortController();
  activeController = controller;
  try {
    const frame = getOverlayFrame(state.frameId);
    const source = state.slots.map((slot, index) => ({ slot, index })).filter(({ slot }) => slot?.dataUrl);
    if (!source.length) throw new Error('Belum ada foto untuk slideshow.');
    const slides = await Promise.all(source.map(async ({ slot, index }) => {
      const geometry = getSlotGeometry(frame.id, index);
      const image = await loadImage(slot.dataUrl);
      const prepared = document.createElement('canvas');
      prepared.width = geometry.w; prepared.height = geometry.h;
      const context = prepared.getContext('2d');
      context.filter = FILTERS[state.filter]?.css || 'none';
      drawPhotoCrop(context, image, 0, 0, geometry.w, geometry.h, slot);
      return prepared;
    }));
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 480;
    const ctx = canvas.getContext('2d');
    const draw = elapsed => {
      const position = elapsed / 5000 * slides.length;
      const index = Math.min(slides.length - 1, Math.floor(position));
      const fraction = position - index;
      ctx.fillStyle = '#2B2623'; ctx.fillRect(0, 0, 640, 480);
      drawCoverToCanvas(ctx, slides[index], 0, 0, 640, 480);
      if (index + 1 < slides.length && fraction > .78) {
        ctx.save(); ctx.globalAlpha = (fraction - .78) / .22;
        drawCoverToCanvas(ctx, slides[index + 1], 0, 0, 640, 480); ctx.restore();
      }
      document.getElementById('slideshow-canvas').getContext('2d').drawImage(canvas, 0, 0);
    };
    onProgress?.(0);
    const blob = await encodeFiveSeconds(canvas, draw, onProgress, controller);
    downloadVideo(blob, 'our-arcive-slideshow');
  } finally { if (activeController === controller) activeController = null; }
}

export async function exportLivePhoto(onProgress) {
  cancelVideoExport();
  const controller = new AbortController();
  activeController = controller;
  const videos = [];
  try {
    const frame = getOverlayFrame(state.frameId);
    if (!frame || !state.slots.some(slot => slot?.liveClip?.url)) throw new Error('Khusus foto dari kamera.');
    const sources = state.slots.map((slot, index) => {
      if (!slot?.liveClip?.url) return null;
      const video = document.createElement('video');
      video.src = slot.liveClip.url;
      video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'auto';
      videos.push(video);
      return video;
    });
    await Promise.all(videos.map(video => waitForVideo(video, controller.signal)));
    if (controller.signal.aborted) throw new DOMException('Dibatalkan', 'AbortError');
    await Promise.all(videos.map(video => video.play()));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(frame.canvasWidth * .6);
    canvas.height = Math.round(frame.canvasHeight * .6);
    const prepared = document.createElement('canvas');
    const draw = async () => {
      await renderStripToCanvas(prepared, { frameId: frame.id, slots: state.slots, liveSources: sources, scale: .6 });
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(prepared, 0, 0);
    };
    onProgress?.(0);
    const blob = await encodeFiveSeconds(canvas, draw, onProgress, controller);
    downloadVideo(blob, `our-arcive-live-${frame.id}`);
  } finally {
    videos.forEach(video => { video.pause(); video.removeAttribute('src'); video.load(); });
    if (activeController === controller) activeController = null;
  }
}
