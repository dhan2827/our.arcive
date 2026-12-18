import { state, releaseLoadedImage } from '../state.js';
import { refreshAllPreviews, showToast } from './shared.js';
import { loadDemoPosesIntoSlots } from '../engine/camera.js';
import { goToStep } from './studio.js';
import { getSlotRatio } from '../data/slot-geometry.js';
import { releaseLiveClip } from '../engine/live-media.js';
import { showDecision } from './confirm.js';
import { syncHistoryGuard } from './studio.js';

function scrollToCamera() {
  document.querySelector('.camera-preview-bounds')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export function clearPoseSlot(index, { retake = false } = {}) {
  if (state.isCapturing || index < 0 || index >= state.slots.length) return;
  releaseLiveClip(state.slots[index]);
  releaseLoadedImage(state.slots[index]?.dataUrl);
  state.slots[index] = null;
  state.activeSlot = index;
  const ready = document.getElementById('retake-ready-label');
  ready.textContent = retake ? `Siap foto ulang: Pose ${index + 1}` : '';
  ready.classList.toggle('view-hidden', !retake);
  renderStep2Slots();
  refreshAllPreviews();
  if (retake) scrollToCamera();
}

export function resetAllPoses({ scroll = false, force = false } = {}) {
  if (state.isCapturing && !force) { showToast('Tunggu pengambilan foto selesai.'); return; }
  if (force) state.isCapturing = false;
  state.slots.forEach(releaseLiveClip);
  state.slots.forEach(slot => releaseLoadedImage(slot?.dataUrl));
  state.slots = state.slots.map(() => null);
  state.activeSlot = 0;
  state.editOpen = false;
  document.getElementById('edit-accordion-body')?.classList.add('hidden');
  document.getElementById('accordion-arrow').textContent = '▸';
  document.getElementById('retake-ready-label')?.classList.add('view-hidden');
  renderStep2Slots();
  refreshAllPreviews();
  if (scroll) scrollToCamera();
}

export function confirmResetAllPoses() {
  if (!state.slots.some(Boolean)) return;
  if (state.isCapturing) { showToast('Tunggu pengambilan foto selesai.'); return; }
  showDecision({
    title: 'Ulang semua foto?',
    message: 'Semua pose saat ini akan dihapus.',
    acceptLabel: 'Ya, ulang semua',
    cancelLabel: 'Batal',
    onConfirm: () => resetAllPoses({ scroll: true }),
  });
}

export function syncPosePreview() {
  const frame = document.getElementById('camera-preview-frame');
  if (!frame) return;
  frame.style.setProperty('--slot-ratio', getSlotRatio(state.frameId, state.activeSlot));
  const image = document.getElementById('active-photo-preview');
  const slot = state.slots[state.activeSlot];
  const showPhoto = Boolean(slot?.dataUrl && !state.stream && !state.demoStream);
  image.classList.toggle('hidden', !showPhoto);
  image.style.backgroundImage = showPhoto ? `url("${slot.dataUrl}")` : '';
  document.getElementById('camera-idle-prompt').classList.toggle('hidden', showPhoto || Boolean(state.stream) || state.demoStream);
}

export function renderStep2Slots() {
      const grid = document.getElementById('step2-slots-grid');
      if (!grid) return;
      const count = state.slots.length;
      grid.className = `grid gap-2.5 ${count === 1 ? 'grid-cols-1 max-w-36' : count === 2 ? 'grid-cols-2' : count === 4 ? 'grid-cols-4' : 'grid-cols-3'}`;
      grid.innerHTML = '';
      state.slots.forEach((s, i) => {
        const active = state.activeSlot === i;
        const card = document.createElement('div');
        card.className = `pose-card ${active ? 'is-active' : ''}`;
        const select = document.createElement('button');
        select.type = 'button';
        select.className = 'pose-card-preview';
        select.style.aspectRatio = String(getSlotRatio(state.frameId, i));
        select.setAttribute('aria-label', `Pose ${i + 1}, ${s ? 'terisi' : 'kosong'}${active ? ', aktif' : ''}`);
        select.addEventListener('click', () => {
          state.activeSlot = i;
          document.getElementById('retake-ready-label').classList.add('view-hidden');
          renderStep2Slots();
        });
        if (s?.dataUrl) {
          const img = document.createElement('img');
          img.src = s.dataUrl;
          img.alt = '';
          select.append(img);
        } else {
          const plus = document.createElement('span');
          plus.className = 'pose-card-plus';
          plus.textContent = '+';
          select.append(plus);
        }
        const number = document.createElement('span');
        number.className = 'pose-card-number';
        number.textContent = String(i + 1);
        select.append(number);
        card.append(select);
        const status = document.createElement('span');
        status.className = 'pose-card-status';
        status.textContent = active ? 'Aktif' : s ? 'Terisi' : 'Kosong';
        card.append(status);
        if (s) {
          const actions = document.createElement('div');
          actions.className = 'pose-card-actions';
          for (const [label, retake] of [['Ulang', true], ['Hapus', false]]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = label;
            button.setAttribute('aria-label', `${label} Pose ${i + 1}`);
            button.addEventListener('click', () => clearPoseSlot(i, { retake }));
            actions.append(button);
          }
          card.append(actions);
        }
        grid.append(card);
      });
      document.getElementById('slot-count-label').textContent = `${state.slots.filter(Boolean).length}/${count}`;
      document.getElementById('pose-progress-pill').textContent = `Pose ${state.activeSlot + 1} dari ${count}`;
      document.getElementById('retake-all-btn').classList.toggle('view-hidden', !state.slots.some(Boolean));
      syncPosePreview();
      syncEditAccordion();
      syncHistoryGuard();
    }

    export function toggleEditAccordion() {
      state.editOpen = !state.editOpen;
      document.getElementById('edit-accordion-body').classList.toggle('hidden', !state.editOpen);
      document.getElementById('accordion-arrow').textContent = state.editOpen ? '▾' : '▸';
      syncEditAccordion();
    }

    export function syncEditAccordion() {
      document.getElementById('accordion-slot-label').textContent = `Slot ${state.activeSlot + 1}`;
      const s = state.slots[state.activeSlot];
      document.getElementById('edit-empty-hint').classList.toggle('hidden', Boolean(s));
      document.getElementById('edit-controls-wrap').classList.toggle('hidden', !s);
      if (s) {
        document.getElementById('slot-zoom-range').value = s.zoom || 1;
        document.getElementById('slot-panx-range').value = s.panX || 0;
        document.getElementById('slot-pany-range').value = s.panY || 0;
        document.getElementById('slot-bright-range').value = s.brightness ?? 100;
        document.getElementById('slot-contrast-range').value = s.contrast ?? 100;
      }
    }

    export function updateSlotProp(prop, val) {
      const s = state.slots[state.activeSlot];
      if (!s) return;
      s[prop] = val;
      refreshAllPreviews();
    }
    export function rotateActiveSlot() {
      const s = state.slots[state.activeSlot];
      if (!s) return;
      s.rotation = ((s.rotation || 0) + 90) % 360;
      refreshAllPreviews();
    }
    export function flipActiveSlot() {
      const s = state.slots[state.activeSlot];
      if (!s) return;
      s.flipX = !s.flipX;
      refreshAllPreviews();
    }
    export function clearActiveSlot() {
      clearPoseSlot(state.activeSlot);
    }

    export function proceedToStep3() {
      if (state.slots.filter(Boolean).length === 0) loadDemoPosesIntoSlots();
      goToStep(3);
    }
