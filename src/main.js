import './style.css';
import { state } from './state.js';
import { triggerHeroCamera, filterLandingFrames, renderLandingFrameGrid } from './ui/landing.js';
import { enterStudio, exitToLanding, toggleStudioTheme, goToStep, goBackInStudio, initializeRouting, scrollLandingTo } from './ui/studio.js';
import { openLayoutModal, closeLayoutModal, setLayout, openFullscreenPreview, closeFullscreenPreview, openSlideshowModal, closeSlideshowModal, downloadSlideshow } from './ui/modal.js';
import { showToast, toggleSound, refreshAllPreviews } from './ui/shared.js';
import { loadDemoPosesIntoSlots, startWebcam, flipCamera, toggleMirror, cycleTimer, startDemoStream, captureAllSlots, captureSingleSlot, handleMultiUpload } from './engine/camera.js';
import { renderStep2Slots, toggleEditAccordion, updateSlotProp, rotateActiveSlot, flipActiveSlot, clearActiveSlot, proceedToStep3, confirmResetAllPoses } from './ui/step2.js';
import { initDecision, closeDecision } from './ui/confirm.js';
import { startNewSession, resetCurrentFrame, downloadLivePhoto } from './ui/step3.js';
import { initCropEditor, closeCropEditor } from './ui/crop.js';
import { downloadStripPNG, downloadStripJPG } from './engine/canvas.js';
import { initExportResult, closeExportResult, setDownloadToast } from './engine/download.js';

// Existing declarative HTML handlers call this small public UI bridge.
Object.assign(window, {
  state, triggerHeroCamera, filterLandingFrames, enterStudio, exitToLanding, goBackInStudio, scrollLandingTo,
  toggleStudioTheme, goToStep, openLayoutModal, closeLayoutModal, setLayout,
  openFullscreenPreview, closeFullscreenPreview, openSlideshowModal,
  closeSlideshowModal, toggleSound, refreshAllPreviews, loadDemoPosesIntoSlots,
  startWebcam, flipCamera, toggleMirror, cycleTimer, startDemoStream,
  captureAllSlots, captureSingleSlot, handleMultiUpload, renderStep2Slots,
  toggleEditAccordion, updateSlotProp, rotateActiveSlot, flipActiveSlot,
  clearActiveSlot, proceedToStep3, startNewSession, resetCurrentFrame, downloadStripPNG, downloadStripJPG,
  downloadSlideshow, downloadLivePhoto
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeFullscreenPreview();
    closeLayoutModal();
    closeSlideshowModal();
    closeDecision();
    closeExportResult();
    if (!document.getElementById('modal-crop').classList.contains('view-hidden')) closeCropEditor();
  }
});

renderLandingFrameGrid();
setDownloadToast(showToast);
initDecision();
initExportResult();
document.getElementById('step3-preview-toggle').addEventListener('click', event => {
  const body = document.getElementById('step3-mobile-preview-body');
  const hidden = body.classList.toggle('view-hidden');
  event.currentTarget.textContent = hidden ? 'Tampilkan Preview' : 'Sembunyikan Preview';
  event.currentTarget.setAttribute('aria-expanded', String(!hidden));
  if (!hidden) refreshAllPreviews();
});
document.getElementById('retake-all-btn').addEventListener('click', confirmResetAllPoses);
initCropEditor();
initializeRouting();
