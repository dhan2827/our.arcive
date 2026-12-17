import { state, selectFrame } from '../state.js';
import { CATEGORY_LABELS, FRAME_CATEGORIES, filterOverlayFrames, getOverlayFrame } from '../data/overlay-frames.js';
import { stopWebcam, stopDemoStream } from '../engine/camera.js';
import { refreshAllPreviews } from './shared.js';
import { renderStep2Slots } from './step2.js';
import { renderStep3Controls } from './step3.js';

export function enterStudio(step = 1) {
      document.getElementById('page-landing').classList.add('view-hidden');
      document.getElementById('page-studio').classList.remove('view-hidden');
      document.body.classList.add('studio-mode', state.theme === 'darkroom' ? 'theme-darkroom' : 'theme-paper');
      location.hash = 'studio';
      goToStep(step);
    }

    export function exitToLanding() {
      stopWebcam();
      stopDemoStream();
      document.getElementById('page-studio').classList.add('view-hidden');
      document.getElementById('page-landing').classList.remove('view-hidden');
      document.body.classList.remove('studio-mode', 'theme-darkroom', 'theme-paper');
      if (location.hash === '#studio') history.replaceState(null, '', '#beranda');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    export function toggleStudioTheme() {
      state.theme = state.theme === 'darkroom' ? 'paper' : 'darkroom';
      document.body.classList.toggle('theme-darkroom', state.theme === 'darkroom');
      document.body.classList.toggle('theme-paper', state.theme === 'paper');
      document.getElementById('theme-toggle-btn').textContent = state.theme === 'darkroom' ? '☀️' : '🌙';
    }

    export function goToStep(step) {
      state.step = step;
      const backButton = document.getElementById('studio-back-btn');
      if (backButton) {
        backButton.setAttribute('aria-label', step === 1 ? 'Kembali ke Beranda' : step === 2 ? 'Kembali ke Pilih Bingkai' : 'Kembali ke Ambil Pose');
      }
      [1, 2, 3].forEach(s => {
        document.getElementById(`studio-step-${s}`).classList.toggle('view-hidden', s !== step);
      });
      if (step === 1) renderStudioFrameGrid();
      if (step === 2) renderStep2Slots();
      if (step === 3) renderStep3Controls();
      refreshAllPreviews();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

export function goBackInStudio() {
  if (state.step > 1) goToStep(state.step - 1);
  else exitToLanding();
}

export function setStudioLayoutFilter(layout) {
  state.studioLayout = layout;
  renderStudioFrameGrid();
}

export function setStudioCategoryFilter(category) {
  state.studioCat = category;
  renderStudioFrameGrid();
}

function renderChips(container, values, activeValue, labels, onSelect) {
  container.replaceChildren();
  for (const value of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = labels[value] || value;
    button.className = `frame-filter-chip ${activeValue === value ? 'is-active' : ''}`;
    button.setAttribute('aria-pressed', String(activeValue === value));
    button.addEventListener('click', () => onSelect(value));
    container.append(button);
  }
}

export function renderStudioFrameGrid() {
  const grid = document.getElementById('studio-frame-grid');
  if (!grid) return;
  renderChips(document.getElementById('studio-layout-filters'), ['all', '3', '4', 'grid'], state.studioLayout,
    { all: 'Semua layout', '3': '3 Pose', '4': '4 Pose', grid: 'Grid 2×2' }, setStudioLayoutFilter);
  renderChips(document.getElementById('studio-category-filters'), ['all', ...FRAME_CATEGORIES], state.studioCat,
    { all: 'Semua kategori', ...CATEGORY_LABELS }, setStudioCategoryFilter);
  const frames = filterOverlayFrames(state.studioLayout, state.studioCat);
  grid.replaceChildren();
  for (const frame of frames) {
    const selected = state.frameId === frame.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `frame-gallery-card studio-frame-card ${selected ? 'is-selected' : ''}`;
    card.setAttribute('aria-pressed', String(selected));
    card.setAttribute('aria-label', `Pilih ${frame.name}, ${frame.poseCount} pose`);
    card.addEventListener('click', () => {
      selectFrame(frame.id);
      renderStudioFrameGrid();
      renderStep2Slots();
      refreshAllPreviews();
    });
    const image = document.createElement('img');
    image.src = frame.file;
    image.alt = '';
    image.loading = 'lazy';
    image.className = 'frame-gallery-art';
    const meta = document.createElement('div');
    meta.className = 'frame-gallery-meta';
    const title = document.createElement('strong');
    title.textContent = frame.name;
    const caption = document.createElement('span');
    caption.textContent = `${frame.poseCount} Pose · ${CATEGORY_LABELS[frame.category]}`;
    meta.append(title, caption);
    card.append(image, meta);
    grid.append(card);
  }
  if (!frames.length) {
    const empty = document.createElement('p');
    empty.className = 'frame-grid-empty';
    empty.textContent = 'Belum ada bingkai pada kombinasi ini. Pilih layout atau kategori lain.';
    grid.append(empty);
  }
  document.getElementById('studio-frame-count').textContent = `${frames.length} bingkai`;
  const selected = document.getElementById('mobile-selected-frame');
  const current = getOverlayFrame(state.frameId);
  if (selected) selected.textContent = current?.name || 'Bingkai terpilih';
}
