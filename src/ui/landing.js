import { state } from '../state.js';
import { HERO_STRIP_THEMES } from '../data/frames.js';
import { CATEGORY_LABELS, FRAME_CATEGORIES, filterOverlayFrames, MANIFEST_TO_LAYOUT } from '../data/overlay-frames.js';
import { selectFrame } from '../state.js';
import { playShutterSFX, playMotorEjectSFX } from '../engine/camera.js';
import { enterStudio } from './studio.js';

let heroBusy = false;
    export function triggerHeroCamera() {
      if (heroBusy) return;
      heroBusy = true;
      const sh = document.getElementById('mk2-shutter-btn');
      const fl = document.getElementById('mk2-lens-flash');
      const led = document.getElementById('mk2-led');
      const lt = document.getElementById('mk2-led-text');
      const strip = document.getElementById('mk2-output-strip');
      const bg = document.getElementById('mk2-strip-bg');
      const cap = document.getElementById('mk2-strip-caption');
      const btn = document.getElementById('mk2-open-studio-btn');

      const theme = HERO_STRIP_THEMES[state.heroThemeIdx % HERO_STRIP_THEMES.length];
      state.heroThemeIdx++;
      bg.setAttribute('fill', theme.bg);
      cap.textContent = theme.cap;

      strip.classList.remove('ejected');
      void strip.offsetWidth;
      sh.classList.add('shutter-pressed');
      setTimeout(() => sh.classList.remove('shutter-pressed'), 140);
      playShutterSFX();
      fl.classList.remove('lens-flash-active');
      void fl.offsetWidth;
      fl.classList.add('lens-flash-active');
      led.setAttribute('fill', '#E05A3C'); lt.textContent = 'CETAK';

      setTimeout(() => {
        playMotorEjectSFX();
        strip.classList.add('ejected');
        btn.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
        btn.classList.add('opacity-100', 'translate-y-0');
      }, 170);

      setTimeout(() => {
        led.setAttribute('fill', '#6D7C68'); lt.textContent = 'SIAP';
        heroBusy = false;
      }, 1050);
    }

export function filterLandingFrames(category) {
  state.landingCat = category;
  renderLandingFrameGrid();
}

export function filterLandingLayout(layout) {
  state.landingLayout = layout;
  renderLandingFrameGrid();
}

function renderFilterChips(container, values, selected, onSelect, labels) {
  container.replaceChildren();
  for (const value of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = labels[value] || value;
    button.className = `frame-filter-chip ${selected === value ? 'is-active' : ''}`;
    button.setAttribute('aria-pressed', String(selected === value));
    button.addEventListener('click', () => onSelect(value));
    container.append(button);
  }
}

export function renderLandingFrameGrid() {
  const grid = document.getElementById('landing-frame-grid');
  if (!grid) return;
  renderFilterChips(document.getElementById('landing-layout-filters'), ['all', '3', '4', 'grid'], state.landingLayout, filterLandingLayout,
    { all: 'Semua layout', '3': '3 Pose', '4': '4 Pose', grid: 'Grid 2×2' });
  renderFilterChips(document.getElementById('landing-filter-chips'), ['all', ...FRAME_CATEGORIES], state.landingCat, filterLandingFrames,
    { all: 'Semua kategori', ...CATEGORY_LABELS });
  const frames = filterOverlayFrames(state.landingLayout, state.landingCat);
  grid.replaceChildren();
  for (const frame of frames) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'frame-gallery-card';
    card.setAttribute('aria-label', `Pilih ${frame.name}, ${frame.poseCount} pose`);
    card.addEventListener('click', () => {
      selectFrame(frame.id);
      state.studioLayout = MANIFEST_TO_LAYOUT[frame.layout];
      state.studioCat = 'all';
      enterStudio(1);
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
  document.getElementById('landing-frame-count').textContent = `${frames.length} dari 32 bingkai`;
}
