import { state, releaseLoadedImage } from '../state.js';
import { LAYOUTS } from '../data/frames.js';
import { showToast, refreshAllPreviews } from '../ui/shared.js';
import { renderStep2Slots } from '../ui/step2.js';
import { goToStep } from '../ui/studio.js';
import { getSlotGeometry } from '../data/slot-geometry.js';
import { drawCoverToCanvas } from '../data/frames-overlay.js';
import { syncPosePreview } from '../ui/step2.js';
import { recordPoseClip, releaseLiveClip, releaseLiveClips } from './live-media.js';

let audioCtx = null;
let captureEpoch = 0;
let activeCaptureController = null;
    function getAC() {
      if (!state.soundOn) return null;
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
      } catch { return null; }
    }

    export function playShutterSFX() {
      const ctx = getAC();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const len = Math.floor(ctx.sampleRate * 0.08);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.013));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 1750;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(bp); bp.connect(g); g.connect(ctx.destination);
        src.start(now);
      } catch {}
    }

    export function playMotorEjectSFX() {
      const ctx = getAC();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.linearRampToValueAtTime(140, now + 0.45);
        g.gain.setValueAtTime(0.025, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.56);
      } catch {}
    }

    export function playBeepSFX(final = false) {
      const ctx = getAC();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(final ? 880 : 520, now);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.13);
      } catch {}
    }


const DEMO_POSES = [
      { bg: '#EBD9A8', accent: '#C95B3D', shirt: '#6D7C68', skin: '#F2CEB1', hair: '#2B2623', kind: 'peace' },
      { bg: '#D5DFE4', accent: '#6E8898', shirt: '#C95B3D', skin: '#ECC4A7', hair: '#3B2F2A', kind: 'wave' },
      { bg: '#EAD2C7', accent: '#D9A75A', shirt: '#2B2623', skin: '#F4D5BC', hair: '#2B2623', kind: 'duo' },
      { bg: '#DCE5D7', accent: '#6D7C68', shirt: '#B44D31', skin: '#E9BF9F', hair: '#322620', kind: 'wink' }
    ];

    export function drawDemoPortraitToCtx(ctx, w, h, idx, time = 0) {
      const p = DEMO_POSES[idx % DEMO_POSES.length];
      ctx.save();
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.45, Math.min(w, h) * 0.34 + Math.sin(time * 2) * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const bob = Math.sin(time * 2.2) * (h * 0.008);
      if (p.kind === 'duo') {
        // Two cute heads side by side
        [0.37, 0.63].forEach((cx, k) => {
          ctx.fillStyle = k === 0 ? '#2B2623' : '#C95B3D';
          ctx.beginPath(); ctx.ellipse(w * cx, h * 0.96 + bob, w * 0.16, h * 0.25, 0, Math.PI, Math.PI * 2); ctx.fill();
          ctx.fillStyle = k === 0 ? '#F4D5BC' : '#ECC4A7';
          ctx.beginPath(); ctx.arc(w * cx, h * 0.5 + bob, Math.min(w, h) * 0.13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#2B2623';
          ctx.beginPath(); ctx.arc(w * cx, h * 0.46 + bob, Math.min(w, h) * 0.132, Math.PI, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(w * (cx - 0.03), h * 0.5 + bob, 2.8, 0, Math.PI * 2); ctx.arc(w * (cx + 0.03), h * 0.5 + bob, 2.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#2B2623'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(w * cx, h * 0.54 + bob, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        });
      } else {
        ctx.fillStyle = p.shirt;
        ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.96 + bob, w * 0.24, h * 0.28, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.skin;
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.48 + bob, Math.min(w, h) * 0.17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.hair;
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.43 + bob, Math.min(w, h) * 0.175, Math.PI, Math.PI * 2); ctx.fill();

        // Eyes
        ctx.fillStyle = '#2B2623';
        ctx.beginPath(); ctx.arc(w * 0.45, h * 0.47 + bob, Math.min(w, h) * 0.014, 0, Math.PI * 2); ctx.fill();
        if (p.kind === 'wink') {
          ctx.strokeStyle = '#2B2623'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(w * 0.53, h * 0.47 + bob); ctx.lineTo(w * 0.57, h * 0.47 + bob); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(w * 0.55, h * 0.47 + bob, Math.min(w, h) * 0.014, 0, Math.PI * 2); ctx.fill();
        }

        // Smile
        ctx.strokeStyle = '#2B2623'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.53 + bob, Math.min(w, h) * 0.036, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

        // Blush
        ctx.fillStyle = 'rgba(201, 91, 61, 0.24)';
        ctx.beginPath();
        ctx.ellipse(w * 0.41, h * 0.52 + bob, w * 0.025, h * 0.016, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.59, h * 0.52 + bob, w * 0.025, h * 0.016, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tiny sparkle for wink/peace
        ctx.fillStyle = p.accent;
        ctx.font = `${Math.round(Math.min(w, h) * 0.09)}px serif`;
        ctx.fillText(p.kind === 'wink' ? '♥' : '✦', w * 0.72, h * 0.34 + bob);
      }
      ctx.restore();
    }

    function generateDemoDataUrl(idx) {
      const c = document.createElement('canvas');
      c.width = 640; c.height = 480;
      drawDemoPortraitToCtx(c.getContext('2d'), 640, 480, idx, idx);
      return c.toDataURL('image/png');
    }

    export function loadDemoPosesIntoSlots(jumpToPreview = false) {
      releaseLiveClips(state.slots);
      state.slots.forEach(slot => releaseLoadedImage(slot?.dataUrl));
      const count = LAYOUTS[state.layout].count;
      state.slots = Array.from({ length: count }, (_, i) => ({
        dataUrl: generateDemoDataUrl(i),
        zoom: 1, panX: 0, panY: 0, brightness: 100, contrast: 100, rotation: 0, flipX: false
      }));
      showToast('Foto contoh dimuat!');
      if (state.step === 2) renderStep2Slots();
      refreshAllPreviews();
      if (jumpToPreview && state.step === 1) goToStep(3);
    }


export async function startWebcam() {
      stopDemoStream();
      const err = document.getElementById('camera-error-msg');
      err.classList.add('hidden');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        err.textContent = 'Browser tidak mendukung kamera. Unggah foto untuk melanjutkan.';
        err.classList.remove('hidden');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: state.facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false
        });
        state.stream = stream;
        const v = document.getElementById('webcam-video');
        v.srcObject = stream;
        v.classList.remove('hidden');
        document.getElementById('camera-idle-prompt').classList.add('hidden');
        syncPosePreview();
        showToast('Kamera aktif.');
      } catch {
        err.textContent = 'Izin kamera ditolak. Unggah foto untuk melanjutkan.';
        err.classList.remove('hidden');
      }
    }

    export function stopWebcam() {
      captureEpoch++;
      activeCaptureController?.abort();
      if (state.stream) {
        state.stream.getTracks().forEach(t => t.stop());
        state.stream = null;
      }
      document.getElementById('webcam-video').classList.add('hidden');
      syncPosePreview();
    }

    export function flipCamera() {
      state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
      if (state.stream) { stopWebcam(); startWebcam(); }
      else showToast(`Kamera: ${state.facingMode === 'user' ? 'Depan' : 'Belakang'}`);
    }

    export function toggleMirror() {
      state.mirror = !state.mirror;
      document.getElementById('webcam-video').classList.toggle('video-mirror', state.mirror);
      document.getElementById('mirror-btn').textContent = state.mirror ? '⇄ Cermin' : '⇄ Normal';
    }

    export function cycleTimer() {
      const seq = [3, 5, 1, 0];
      state.timerSec = seq[(seq.indexOf(state.timerSec) + 1) % seq.length];
      document.getElementById('timer-cycle-btn').textContent = `⏱ ${state.timerSec}d`;
    }

    let demoClock = 0;
    export function startDemoStream() {
      stopWebcam();
      state.demoStream = true;
      const c = document.getElementById('demo-stream-canvas');
      c.classList.remove('hidden');
      document.getElementById('camera-idle-prompt').classList.add('hidden');
      syncPosePreview();
      function tick() {
        if (!state.demoStream) return;
        demoClock += 0.03;
        drawDemoPortraitToCtx(c.getContext('2d'), c.width, c.height, state.activeSlot, demoClock);
        state.demoRAF = requestAnimationFrame(tick);
      }
      tick();
    }

    export function stopDemoStream() {
      state.demoStream = false;
      if (state.demoRAF) cancelAnimationFrame(state.demoRAF);
      document.getElementById('demo-stream-canvas').classList.add('hidden');
    }

    function captureRawDataUrl(index = state.activeSlot) {
      const c = document.createElement('canvas');
      const slot = getSlotGeometry(state.frameId, index);
      const video = state.stream ? document.getElementById('webcam-video') : null;
      const sourceWidth = video?.videoWidth || slot.w * 3;
      const sourceHeight = video?.videoHeight || slot.h * 3;
      const availableWidth = Math.min(sourceWidth, sourceHeight * slot.w / slot.h);
      c.width = Math.max(1, Math.round(Math.min(slot.w * 3, availableWidth)));
      c.height = Math.max(1, Math.round(c.width * slot.h / slot.w));
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (state.stream) {
        drawCoverToCanvas(ctx, video, 0, 0, c.width, c.height, state.mirror);
      } else {
        drawDemoPortraitToCtx(ctx, c.width, c.height, index, demoClock);
      }
      return c.toDataURL('image/png');
    }

    function triggerFlash() {
      playShutterSFX();
      const f = document.getElementById('studio-flash');
      f.classList.remove('flash-active');
      void f.offsetWidth;
      f.classList.add('flash-active');
    }

    async function runCountdown(sec) {
      if (sec <= 0) return;
      const ov = document.getElementById('countdown-overlay');
      const num = document.getElementById('countdown-number');
      ov.classList.remove('hidden');
      for (let i = sec; i >= 1; i--) {
        num.textContent = i;
        playBeepSFX(false);
        await new Promise(r => setTimeout(r, 750));
      }
      playBeepSFX(true);
      ov.classList.add('hidden');
    }

    export async function captureSingleSlot() {
      if (state.isCapturing) return;
      if (state.slots[state.activeSlot]) {
        showToast('Pilih pose kosong atau tekan Ulang pada pose ini.');
        return;
      }
      state.isCapturing = true;
      if (!state.stream && !state.demoStream) startDemoStream();
      const epoch = captureEpoch;
      const controller = new AbortController();
      activeCaptureController = controller;
      const index = state.activeSlot;
      const clipPromise = state.stream ? recordPoseClip(document.getElementById('webcam-video'), state.frameId, index, state.mirror, 2700, controller.signal) : Promise.resolve(null);
      const [, clip] = await Promise.all([runCountdown(state.timerSec), clipPromise]);
      if (epoch !== captureEpoch) { releaseLiveClip({ liveClip: clip }); state.isCapturing = false; activeCaptureController = null; return; }
      triggerFlash();
      releaseLiveClip(state.slots[index]);
      state.slots[index] = { dataUrl: captureRawDataUrl(index), liveClip: clip, zoom: 1, panX: 0, panY: 0, brightness: 100, contrast: 100, rotation: 0, flipX: false };
      document.getElementById('retake-ready-label').classList.add('view-hidden');
      const nextEmpty = state.slots.findIndex(s => !s);
      if (nextEmpty !== -1) state.activeSlot = nextEmpty;
      renderStep2Slots();
      refreshAllPreviews();
      showToast('Foto tersimpan!');
      state.isCapturing = false;
      activeCaptureController = null;
    }

    export async function captureAllSlots() {
      if (state.isCapturing) return;
      state.isCapturing = true;
      if (!state.stream && !state.demoStream) startDemoStream();
      const epoch = captureEpoch;
      const controller = new AbortController();
      activeCaptureController = controller;
      for (let i = 0; i < state.slots.length; i++) {
        if (!state.slots[i]) {
          state.activeSlot = i;
          renderStep2Slots();
          const clipPromise = state.stream ? recordPoseClip(document.getElementById('webcam-video'), state.frameId, i, state.mirror, 2700, controller.signal) : Promise.resolve(null);
          const [, clip] = await Promise.all([runCountdown(state.timerSec), clipPromise]);
          if (epoch !== captureEpoch) { releaseLiveClip({ liveClip: clip }); break; }
          triggerFlash();
          state.slots[i] = { dataUrl: captureRawDataUrl(i), liveClip: clip, zoom: 1, panX: 0, panY: 0, brightness: 100, contrast: 100, rotation: 0, flipX: false };
          document.getElementById('retake-ready-label').classList.add('view-hidden');
          renderStep2Slots();
          refreshAllPreviews();
          await new Promise(r => setTimeout(r, 300));
        }
      }
      state.isCapturing = false;
      activeCaptureController = null;
      showToast('Semua pose selesai!');
    }

    export function handleMultiUpload(e) {
      stopWebcam();
      stopDemoStream();
      Array.from(e.target.files || []).forEach(file => {
        const reader = new FileReader();
        reader.onload = ev => {
          const emptyIdx = !state.slots[state.activeSlot] ? state.activeSlot : state.slots.findIndex(s => !s);
          const idx = emptyIdx !== -1 ? emptyIdx : state.activeSlot;
          releaseLiveClip(state.slots[idx]);
          releaseLoadedImage(state.slots[idx]?.dataUrl);
          state.slots[idx] = { dataUrl: ev.target.result, zoom: 1, panX: 0, panY: 0, brightness: 100, contrast: 100, rotation: 0, flipX: false };
          document.getElementById('retake-ready-label').classList.add('view-hidden');
          state.activeSlot = idx;
          renderStep2Slots();
          refreshAllPreviews();
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
      showToast('Foto ditambahkan!');
    }
