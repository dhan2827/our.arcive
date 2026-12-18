import { state, setImageLoadCallback, persistFrameEdits, isFrameEdited } from '../state.js';
import { renderStripToCanvas } from '../engine/canvas.js';

let toastTimer = null;
    export function showToast(msg) {
      const el = document.getElementById('toast');
      document.getElementById('toast-text').textContent = msg;
      el.classList.remove('opacity-0', 'translate-y-3');
      el.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-3');
        el.classList.remove('opacity-100', 'translate-y-0');
      }, 2400);
    }

    export function toggleSound() {
      state.soundOn = !state.soundOn;
      document.getElementById('sound-btn').textContent = state.soundOn ? '🔊' : '🔇';
      showToast(state.soundOn ? 'Suara aktif' : 'Suara dimatikan');
    }

export function refreshAllPreviews() {
      persistFrameEdits();
      const editStatus = document.getElementById('step3-edit-status');
      if (editStatus) editStatus.textContent = isFrameEdited() ? 'Mode kustom aktif' : 'Desain bawaan frame';
      if (!document.body.classList.contains('studio-mode')) return;
      const c1 = document.getElementById('preview-canvas-step1');
      if (c1 && state.step === 1) renderStripToCanvas(c1, { isThumb: false, scale: 0.45 });
      const c2 = document.getElementById('preview-canvas-step2');
      if (c2 && state.step === 2) renderStripToCanvas(c2, { isThumb: false, scale: 0.45 });
      const c3 = document.getElementById('preview-canvas-step3');
      if (c3 && state.step === 3) renderStripToCanvas(c3, { isThumb: false, scale: window.matchMedia('(max-width: 639px)').matches ? 0.45 : 0.75 });
      const cm = document.getElementById('preview-canvas-step3-mobile');
      if (cm && state.step === 3 && !document.getElementById('step3-mobile-preview-body').classList.contains('view-hidden')) renderStripToCanvas(cm, { isThumb: false, scale: 0.35 });
      updateProgressDots();
    }

    export function updateProgressDots() {
      const count = state.slots.length;
      const filled = state.slots.filter(Boolean).length;
      const html = Array.from({ length: count }, (_, i) =>
        `<span class="w-2.5 h-2.5 rounded-full border border-espresso ${state.slots[i] ? 'bg-ivory' : 'bg-espresso/30'}"></span>`
      ).join('');
      const d1 = document.getElementById('step1-dots');
      const d2 = document.getElementById('step2-dots');
      if (d1) d1.innerHTML = html;
      if (d2) d2.innerHTML = html;
      const bar = document.getElementById('step2-progress-bar');
      if (bar) bar.style.width = `${Math.round((filled / count) * 100)}%`;
    }


setImageLoadCallback(refreshAllPreviews);
