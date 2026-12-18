import { state, selectFrame } from '../state.js';
import { CATEGORY_LABELS, FRAME_CATEGORIES, filterOverlayFrames, getOverlayFrame } from '../data/overlay-frames.js';
import { stopWebcam, stopDemoStream } from '../engine/camera.js';
import { refreshAllPreviews } from './shared.js';
import { renderStep2Slots, resetAllPoses } from './step2.js';
import { renderStep3Controls } from './step3.js';
import { showAdmin, hideAdmin } from './admin.js';
import { releaseLiveClips } from '../engine/live-media.js';
import { cancelVideoExport } from '../engine/video-export.js';
import { showDecision } from './confirm.js';

const STEP_PATHS = { 1: '/pilih-frame', 2: '/kamera', 3: '/edit' };
const PATH_STEPS = { '/pilih-frame': 1, '/kamera': 2, '/edit': 3 };
let activePath = null;

function hasProtectedPhotos() {
  return ['/kamera', '/edit'].includes(activePath) && state.slots.some(Boolean);
}

export function syncHistoryGuard() {
  if (!hasProtectedPhotos() || history.state?.arciveSentinel) return;
  history.pushState({ ...history.state, arciveSentinel: true }, '', location.pathname);
}

function confirmBack(target, fromSentinel = false) {
  showDecision({
    title: 'Kembali ke pilih bingkai?',
    message: 'Jika iya, semua foto saat ini akan dihapus otomatis.',
    acceptLabel: 'Ya, kembali & ulang',
    onConfirm: () => {
      stopWebcam();
      stopDemoStream();
      resetAllPoses({ force: true });
      if (fromSentinel && history.state?.arciveFrom === target) history.go(-2);
      else navigate(target);
    },
  });
}

function renderPath(path, { smooth = false, guide = false } = {}) {
  if (activePath === '/edit' && path !== '/edit') cancelVideoExport();
  if (activePath === '/kamera' && path !== '/kamera') {
    stopWebcam();
    stopDemoStream();
  }
  if (activePath && ['/pilih-frame', '/kamera', '/edit'].includes(activePath) && !['/pilih-frame', '/kamera', '/edit'].includes(path)) releaseLiveClips(state.slots);
  activePath = path;
  const admin = path === '/admin';
  document.getElementById('page-admin').classList.toggle('view-hidden', !admin);
  let robots = document.querySelector('meta[name="robots"]');
  if (admin) {
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.append(robots); }
    robots.content = 'noindex, nofollow';
    showAdmin();
  } else {
    robots?.remove();
    hideAdmin();
  }
  const step = PATH_STEPS[path];
  const studio = Boolean(step);
  document.getElementById('page-landing').classList.toggle('view-hidden', studio || admin);
  document.getElementById('page-studio').classList.toggle('view-hidden', !studio);
  document.body.classList.toggle('studio-mode', studio);
  document.body.classList.toggle('theme-darkroom', studio && state.theme === 'darkroom');
  document.body.classList.toggle('theme-paper', studio && state.theme === 'paper');
  document.title = `${admin ? 'Admin Console' : studio ? ['','Pilih Bingkai','Ambil Pose','Sentuhan Akhir'][step] : path === '/panduan' ? 'Panduan' : 'Beranda'} — our.arcive`;
  if (studio) {
    state.step = step;
    document.getElementById('studio-back-btn').setAttribute('aria-label', step === 1 ? 'Kembali ke Beranda' : step === 2 ? 'Kembali ke Pilih Bingkai' : 'Kembali ke Ambil Pose');
    [1, 2, 3].forEach(s => document.getElementById(`studio-step-${s}`).classList.toggle('view-hidden', s !== step));
    if (step === 1) renderStudioFrameGrid();
    if (step === 2) renderStep2Slots();
    if (step === 3) renderStep3Controls();
    refreshAllPreviews();
    syncHistoryGuard();
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
  } else if (admin) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  } else if (guide) {
    requestAnimationFrame(() => document.getElementById('cara-kerja').scrollIntoView({ behavior: 'smooth' }));
  } else {
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
  }
}

function navigate(path) {
  if (path === '/edit' && !state.slots.some(Boolean)) path = '/pilih-frame';
  if (location.pathname !== path || location.hash) history.pushState({ arciveFrom: activePath }, '', path);
  renderPath(path, { smooth: true });
}

export function initializeRouting() {
  let path = location.pathname.replace(/\/+$/, '') || '/';
  const legacyGuide = location.hash === '#cara-kerja';
  if (location.hash === '#studio') path = '/pilih-frame';
  else if (legacyGuide) path = '/';
  if (!(path in PATH_STEPS) && !['/', '/panduan', '/admin'].includes(path)) path = '/';
  if (path === '/edit' && !state.slots.some(Boolean)) path = '/pilih-frame';
  if (location.pathname !== path || location.hash) history.replaceState({ arciveFrom: null }, '', path);
  renderPath(path, { guide: legacyGuide || path === '/panduan' });
  window.addEventListener('popstate', () => {
    let next = location.pathname.replace(/\/+$/, '') || '/';
    if (next === activePath && !history.state?.arciveSentinel) {
      const previous = history.state?.arciveFrom;
      if (hasProtectedPhotos() && !['/kamera', '/edit'].includes(previous)) {
        syncHistoryGuard();
        confirmBack(previous === '/' ? '/' : '/pilih-frame', Boolean(previous));
      } else {
        history.back();
      }
      return;
    }
    if (hasProtectedPhotos() && ['/', '/pilih-frame'].includes(next)) {
      history.pushState({ arciveFrom: next, arciveSentinel: true }, '', activePath);
      confirmBack(next);
      return;
    }
    if (!(next in PATH_STEPS) && !['/', '/panduan', '/admin'].includes(next)) next = '/';
    if (next === '/edit' && !state.slots.some(Boolean)) next = '/pilih-frame';
    if (location.pathname !== next || location.hash) history.replaceState(null, '', next);
    renderPath(next, { guide: next === '/panduan' });
  });
  window.addEventListener('beforeunload', event => {
    if (!hasProtectedPhotos()) return;
    event.preventDefault();
    event.returnValue = '';
  });
}

export function scrollLandingTo(id) {
  if (activePath !== '/') navigate('/');
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }));
}

export function enterStudio(step = 1) { navigate(STEP_PATHS[step] || STEP_PATHS[1]); }
export function exitToLanding() { navigate('/'); }

    export function toggleStudioTheme() {
      state.theme = state.theme === 'darkroom' ? 'paper' : 'darkroom';
      document.body.classList.toggle('theme-darkroom', state.theme === 'darkroom');
      document.body.classList.toggle('theme-paper', state.theme === 'paper');
      document.getElementById('theme-toggle-btn').textContent = state.theme === 'darkroom' ? '☀️' : '🌙';
    }

export function goToStep(step) { if (STEP_PATHS[step]) navigate(STEP_PATHS[step]); }

export function goBackInStudio() {
  if (state.step === 2 && hasProtectedPhotos()) {
    syncHistoryGuard();
    confirmBack('/pilih-frame', true);
    return;
  }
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
