import { drawCoverToCanvas } from '../data/frames-overlay.js';
import { getSlotGeometry } from '../data/slot-geometry.js';

export function releaseLiveClip(slot) {
  if (slot?.liveClip?.url) URL.revokeObjectURL(slot.liveClip.url);
  if (slot) delete slot.liveClip;
}

export function releaseLiveClips(slots) { slots.forEach(releaseLiveClip); }

export function supportedVideoMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const mime of ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

export async function recordPoseClip(video, frameId, index, mirror, durationMs = 2700, signal) {
  const mimeType = supportedVideoMime();
  if (!mimeType || !HTMLCanvasElement.prototype.captureStream || !video.videoWidth) return null;
  const slot = getSlotGeometry(frameId, index);
  const scale = Math.min(1, 720 / Math.max(slot.w, slot.h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(slot.w * scale / 2) * 2);
  canvas.height = Math.max(2, Math.round(slot.h * scale / 2) * 2);
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(24);
  let recorder;
  try { recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1000000 }); }
  catch { stream.getTracks().forEach(track => track.stop()); return null; }
  const chunks = [];
  const result = new Promise(resolve => {
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => resolve(null);
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType;
      const blob = chunks.length ? new Blob(chunks, { type }) : null;
      resolve(blob ? { blob, url: URL.createObjectURL(blob), durationMs } : null);
    };
  });
  let raf;
  let timer;
  const cancelled = () => { if (recorder.state === 'recording') recorder.stop(); };
  signal?.addEventListener('abort', cancelled, { once: true });
  const draw = () => {
    if (recorder.state !== 'recording') return;
    drawCoverToCanvas(ctx, video, 0, 0, canvas.width, canvas.height, mirror);
    raf = requestAnimationFrame(draw);
  };
  try {
    recorder.start();
    draw();
    await new Promise(resolve => { timer = setTimeout(resolve, durationMs); signal?.addEventListener('abort', resolve, { once: true }); });
    if (recorder.state === 'recording') recorder.stop();
    const clip = await result;
    if (signal?.aborted) { releaseLiveClip({ liveClip: clip }); return null; }
    return clip;
  } catch { return null; }
  finally { clearTimeout(timer); signal?.removeEventListener('abort', cancelled); cancelAnimationFrame(raf); stream.getTracks().forEach(track => track.stop()); }
}
