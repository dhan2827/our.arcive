import { state } from '../state.js';
import { LAYOUTS } from '../data/frames.js';
import { refreshAllPreviews } from './shared.js';
import { loadDemoPosesIntoSlots } from '../engine/camera.js';
import { goToStep } from './studio.js';
import { getSlotRatio } from '../data/slot-geometry.js';
import { releaseLiveClip } from '../engine/live-media.js';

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
      const count = LAYOUTS[state.layout].count;
      grid.className = `grid gap-2.5 ${count === 3 ? 'grid-cols-3' : 'grid-cols-4'}`;
      grid.innerHTML = '';
      state.slots.forEach((s, i) => {
        const active = state.activeSlot === i;
        const btn = document.createElement('button');
        btn.className = `relative rounded-xl overflow-hidden border-2 transition-all flex items-center justify-center ${active ? 'border-espresso ring-2 ring-ivory bg-[#F5DFCE]' : 'border-espresso/45 bg-ivory/90 hover:border-espresso'}`;
        btn.style.aspectRatio = String(getSlotRatio(state.frameId, i));
        btn.onclick = () => { state.activeSlot = i; renderStep2Slots(); syncEditAccordion(); };
        btn.innerHTML = s && s.dataUrl
          ? `<img src="${s.dataUrl}" class="w-full h-full object-cover" /><span class="absolute top-1 left-1 bg-espresso text-ivory font-mono text-[9px] font-bold px-1.5 rounded">${i + 1}</span>`
          : `<span class="text-espresso/60 text-lg font-bold">+</span><span class="absolute top-1 left-1 bg-espresso/20 text-espresso font-mono text-[9px] font-bold px-1.5 rounded">${i + 1}</span>`;
        grid.appendChild(btn);
      });
      document.getElementById('slot-count-label').textContent = `${state.slots.filter(Boolean).length}/${count}`;
      document.getElementById('pose-progress-pill').textContent = `Pose ${state.activeSlot + 1} dari ${count}`;
      syncPosePreview();
      syncEditAccordion();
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
      releaseLiveClip(state.slots[state.activeSlot]);
      state.slots[state.activeSlot] = null;
      renderStep2Slots();
      refreshAllPreviews();
    }

    export function proceedToStep3() {
      if (state.slots.filter(Boolean).length === 0) loadDemoPosesIntoSlots();
      goToStep(3);
    }
