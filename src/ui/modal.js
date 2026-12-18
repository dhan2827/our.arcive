import { state, getLoadedImage, selectFrame } from '../state.js';
import { LAYOUTS } from '../data/frames.js';
import { filterOverlayFrames, getOverlayFrame, frameLayoutKey } from '../data/overlay-frames.js';
import { renderStripToCanvas, drawCoverImage } from '../engine/canvas.js';
import { showToast, refreshAllPreviews } from './shared.js';
import { renderStep2Slots } from './step2.js';
import { renderStudioFrameGrid } from './studio.js';
import { renderStep3Controls } from './step3.js';
import { goToStep } from './studio.js';
import { exportSlideshow, cancelVideoExport } from '../engine/video-export.js';
import { applyAnalogFilter } from '../engine/analog-filter.js';

export function openLayoutModal() {
      const frame = getOverlayFrame(state.frameId);
      document.getElementById('modal-layout-eyebrow').textContent = frame?.name.toUpperCase() || 'OUR.ARCIVE';
      const wrap = document.getElementById('modal-layout-options');
      wrap.innerHTML = '';
      Object.values(LAYOUTS).forEach(lay => {
        const active = state.layout === lay.id;
        const example = filterOverlayFrames(lay.id)[0];
        const btn = document.createElement('button');
        btn.className = `rounded-2xl p-3.5 border-2 transition-all flex flex-col items-center gap-2.5 ${active ? 'bg-terracotta/15 border-terracotta' : 'bg-cream border-espresso/25 hover:border-terracotta'}`;
        btn.onclick = () => { setLayout(lay.id); closeLayoutModal(); goToStep(2); };
        const image = document.createElement('img');
        image.src = example.thumbnail;
        image.alt = '';
        image.className = 'max-h-[175px] w-auto max-w-full rounded-sm shadow-sm';
        const lbl = document.createElement('span');
        lbl.className = 'font-serif font-bold text-base text-espresso';
        lbl.textContent = lay.name;
        btn.appendChild(image);
        btn.appendChild(lbl);
        wrap.appendChild(btn);
      });
      document.getElementById('modal-layout').classList.remove('view-hidden');
    }
    export function closeLayoutModal() { document.getElementById('modal-layout').classList.add('view-hidden'); }

    export function setLayout(id) {
      if (!LAYOUTS[id]) return;
      const frame = getOverlayFrame(state.frameId);
      if (frame && frameLayoutKey(frame) !== id) {
        const next = filterOverlayFrames(id)[0];
        if (!next) return;
        selectFrame(next.id);
        state.studioCat = 'all';
        showToast(`Bingkai disesuaikan ke ${LAYOUTS[id].name}.`);
      }
      state.layout = id;
      state.studioLayout = id;
      renderStudioFrameGrid();
      renderStep2Slots();
      renderStep3Controls();
      refreshAllPreviews();
    }

export function openFullscreenPreview() {
      renderStripToCanvas(document.getElementById('fullscreen-canvas'), { isThumb: false, scale: 1 });
      document.getElementById('modal-fullscreen').classList.remove('view-hidden');
    }
    export function closeFullscreenPreview() { document.getElementById('modal-fullscreen').classList.add('view-hidden'); }

    let slideInterval = null;
    export function openSlideshowModal() {
      const filled = state.slots.filter(Boolean);
      if (!filled.length) { showToast('Belum ada foto untuk slideshow.'); return; }
      const c = document.getElementById('slideshow-canvas');
      const ctx = c.getContext('2d');
      let idx = 0;
      const drawSlide = () => {
        const s = filled[idx % filled.length];
        const im = getLoadedImage(s.dataUrl);
        if (im && im.complete) {
          const preview = document.createElement('canvas');
          preview.width = c.width; preview.height = c.height;
          const photoCtx = preview.getContext('2d');
          drawCoverImage(photoCtx, im, 0, 0, c.width, c.height, s);
          applyAnalogFilter(photoCtx, c.width, c.height, state.filter, s);
          ctx.drawImage(preview, 0, 0);
        }
        idx++;
      };
      drawSlide();
      clearInterval(slideInterval);
      slideInterval = setInterval(drawSlide, 700);
      document.getElementById('slideshow-status').textContent = '';
      document.getElementById('modal-slideshow').classList.remove('view-hidden');
    }
    export function closeSlideshowModal() {
      cancelVideoExport();
      clearInterval(slideInterval);
      document.getElementById('modal-slideshow').classList.add('view-hidden');
    }

export async function downloadSlideshow() {
  const button = document.getElementById('slideshow-download');
  const status = document.getElementById('slideshow-status');
  button.disabled = true;
  status.textContent = 'Menyiapkan video... 0%';
  try {
    await exportSlideshow(percent => { status.textContent = `Menyiapkan video... ${percent}%`; });
    status.textContent = 'Slideshow siap disimpan.';
  } catch (error) {
    status.textContent = error.name === 'AbortError' ? 'Dibatalkan.' : error.message;
  } finally { button.disabled = false; }
}
