import { state, resetFrameEdits, isFrameEdited } from '../state.js';
import { LAYOUTS, FILTERS, COLOR_PRESETS, STICKERS } from '../data/frames.js';
import { getOverlayFrame } from '../data/overlay-frames.js';
import { refreshAllPreviews } from './shared.js';
import { goToStep } from './studio.js';
import { openCropEditor } from './crop.js';
import { releaseLiveClips } from '../engine/live-media.js';
import { exportLivePhoto } from '../engine/video-export.js';
import { printSizeInfo } from '../data/print-size.js';

export function renderStep3Controls() {
      const frameForCrop = getOverlayFrame(state.frameId);
      const printSize = printSizeInfo(frameForCrop);
      document.getElementById('step3-print-size').textContent = `Ukuran cetak: ${printSize.label} (${printSize.detail.split(' · ')[0]})`;
      document.getElementById('step3-print-detail').textContent = `${printSize.label} · ${printSize.detail}`;
      const liveButton = document.getElementById('live-photo-download');
      const hasLive = state.slots.some(slot => slot?.liveClip?.url);
      liveButton.disabled = !hasLive;
      liveButton.title = hasLive ? 'Unduh bingkai bergerak 5 detik' : 'Khusus foto dari kamera';
      document.getElementById('live-photo-hint').textContent = hasLive ? 'Semua pose bergerak bersama dalam bingkai.' : 'Khusus foto dari kamera';
      const photoButtons = document.getElementById('step3-photo-buttons');
      const targets = document.getElementById('step3-slot-targets');
      const mobileTargets = document.getElementById('step3-mobile-slot-targets');
      document.querySelector('.step3-print-wrap').style.setProperty('--frame-ratio', frameForCrop ? frameForCrop.canvasWidth / frameForCrop.canvasHeight : 1);
      document.querySelector('.step3-mobile-print-wrap').style.setProperty('--frame-ratio', frameForCrop ? frameForCrop.canvasWidth / frameForCrop.canvasHeight : 1);
      photoButtons.replaceChildren();
      targets.replaceChildren();
      mobileTargets.replaceChildren();
      frameForCrop?.slots.forEach((slot, index) => {
        const hasPhoto = Boolean(state.slots[index]?.dataUrl);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'step3-photo-button';
        button.textContent = `Foto ${index + 1}`;
        button.disabled = !hasPhoto;
        button.title = hasPhoto ? `Atur Foto ${index + 1}` : 'Foto belum diisi';
        button.onclick = () => openCropEditor(index);
        photoButtons.append(button);
        if (hasPhoto) {
          const target = document.createElement('button');
          target.type = 'button';
          target.className = 'step3-slot-target';
          target.setAttribute('aria-label', `Atur Foto ${index + 1} di LIVE PRINT`);
          target.style.left = `${slot.x / frameForCrop.canvasWidth * 100}%`;
          target.style.top = `${slot.y / frameForCrop.canvasHeight * 100}%`;
          target.style.width = `${slot.w / frameForCrop.canvasWidth * 100}%`;
          target.style.height = `${slot.h / frameForCrop.canvasHeight * 100}%`;
          target.onclick = () => openCropEditor(index);
          targets.append(target);
          mobileTargets.append(target.cloneNode(true));
          mobileTargets.lastChild.onclick = () => openCropEditor(index);
        }
      });
      const fp = document.getElementById('step3-filter-pills');
      fp.innerHTML = '';
      Object.entries(FILTERS).forEach(([k, v]) => {
        const active = state.filter === k;
        const b = document.createElement('button');
        b.className = active
          ? 'px-3 py-1.5 rounded-full text-xs font-bold bg-terracotta text-ivory'
          : 'px-3 py-1.5 rounded-full text-xs bg-darkroom/40 border border-cream/15 hover:border-cream/40';
        b.textContent = v.name;
        const thumb = document.createElement('span');
        thumb.className = 'step3-filter-thumb';
        if (state.slots[0]?.dataUrl) {
          const image = document.createElement('img');
          image.src = state.slots[0].dataUrl;
          image.alt = '';
          image.style.filter = v.css;
          thumb.append(image);
        } else thumb.style.background = k === 'asli' ? '#EBD9A8' : '#C95B3D';
        b.prepend(thumb);
        b.onclick = () => { state.filter = k; renderStep3Controls(); refreshAllPreviews(); };
        fp.appendChild(b);
      });

      const sw = document.getElementById('step3-color-swatches');
      sw.innerHTML = '';
      COLOR_PRESETS.forEach(p => {
        const active = state.colorPreset === p.key && !state.customColor;
        const b = document.createElement('button');
        b.title = p.key === 'default' ? 'Bawaan Frame' : p.name;
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(active));
        b.style.background = p.hex || 'conic-gradient(#C95B3D, #EBD9A8, #6D7C68, #26324A, #C95B3D)';
        b.className = `w-8 h-8 rounded-full border-2 transition-transform ${active ? 'scale-110 border-ivory ring-2 ring-terracotta' : 'border-cream/35'}`;
        b.onclick = () => { state.colorPreset = p.key; state.customColor = null; renderStep3Controls(); refreshAllPreviews(); };
        sw.appendChild(b);
      });
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.value = state.customColor || '#FBF8F3';
      picker.title = 'Pilih Warna Bebas';
      picker.className = 'w-8 h-8 rounded-full border border-cream/40 cursor-pointer bg-transparent';
      picker.oninput = e => { state.colorPreset = 'custom'; state.customColor = e.target.value; refreshAllPreviews(); };
      sw.appendChild(picker);

      document.querySelectorAll('.s3-layout-btn').forEach(btn => {
        const active = btn.dataset.l === state.layout;
        btn.className = active
          ? 's3-layout-btn rounded-xl py-2 text-xs font-bold bg-terracotta text-ivory border border-espresso'
          : 's3-layout-btn rounded-xl py-2 text-xs font-semibold bg-darkroom/40 border border-cream/15';
      });

      const st = document.getElementById('step3-sticker-pills');
      st.innerHTML = '';
      STICKERS.forEach(s => {
        const active = state.sticker === s.id;
        const b = document.createElement('button');
        b.className = active
          ? 'px-3 py-1 rounded-full text-xs font-bold bg-terracotta text-ivory'
          : 'px-3 py-1 rounded-full text-xs bg-darkroom/40 border border-cream/15';
        b.textContent = s.label;
        b.onclick = () => { state.sticker = s.id; renderStep3Controls(); refreshAllPreviews(); };
        st.appendChild(b);
      });

      document.getElementById('input-caption').value = state.caption;
      document.getElementById('input-subtitle').value = state.subtitle;
      document.getElementById('input-date').value = state.dateText;
      for (const [id, key] of [['chk-washi', 'showWashi'], ['chk-date', 'showDate'], ['chk-grain', 'showGrain'], ['chk-watermark', 'showWatermark']]) {
        document.getElementById(id).checked = state[key];
      }
      const frame = getOverlayFrame(state.frameId);
      document.getElementById('step3-frame-name').textContent = frame?.name || 'Bingkai terpilih';
      document.getElementById('step3-edit-status').textContent = isFrameEdited() ? 'Mode kustom aktif' : 'Desain bawaan frame';
    }

export function resetCurrentFrame() {
  resetFrameEdits();
  renderStep3Controls();
  refreshAllPreviews();
}

export async function downloadLivePhoto() {
  const button = document.getElementById('live-photo-download');
  const status = document.getElementById('live-photo-status');
  button.disabled = true;
  status.textContent = 'Menyiapkan video... 0%';
  try {
    await exportLivePhoto(percent => { status.textContent = `Menyiapkan video... ${percent}%`; });
    status.textContent = 'Live Photo siap disimpan.';
  } catch (error) {
    status.textContent = error.name === 'AbortError' ? 'Dibatalkan.' : error.message;
  } finally { renderStep3Controls(); }
}

export function startNewSession() {
      releaseLiveClips(state.slots);
      state.slots = Array.from({ length: LAYOUTS[state.layout].count }, () => null);
      state.activeSlot = 0;
      goToStep(1);
    }
