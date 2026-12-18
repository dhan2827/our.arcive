let showToast = () => {};
export function setDownloadToast(callback) { showToast = callback; }

export function detectPlatform(nav = navigator) {
  const agent = nav.userAgent || '';
  return {
    isIOS: /iPad|iPhone|iPod/.test(agent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1),
    isAndroid: /Android/i.test(agent),
    isInAppBrowser: /Instagram|FBAN|FBAV|TikTok|Line\/|MicroMessenger|WhatsApp/i.test(agent),
  };
}

export function exportFilename(basename, mime) {
  const extension = mime.startsWith('video/mp4') ? 'mp4' : mime.startsWith('video/') ? 'webm' : 'png';
  return `${basename}.${extension}`;
}

let current = null;
function canShare(file) {
  try { return Boolean(navigator.share && navigator.canShare?.({ files: [file] })); }
  catch { return false; }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  setTimeout(() => anchor.remove(), 400);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  showToast('Unduhan dimulai — cek folder Download');
}

export function closeExportResult() {
  const modal = document.getElementById('modal-export-result');
  modal.classList.add('view-hidden');
  modal.querySelector('.export-result-media').replaceChildren();
  if (current?.url) URL.revokeObjectURL(current.url);
  current = null;
}

function openExportResult(file, title, platform) {
  closeExportResult();
  const blob = file;
  const url = URL.createObjectURL(blob);
  current = { file, url, title };
  const modal = document.getElementById('modal-export-result');
  const media = modal.querySelector('.export-result-media');
  const video = file.type.startsWith('video/');
  const preview = document.createElement(video ? 'video' : 'img');
  preview.src = url;
  if (video) {
    preview.controls = true;
    preview.playsInline = true;
    preview.loop = true;
    preview.muted = true;
  } else preview.alt = title;
  media.append(preview);
  document.getElementById('export-result-hint').textContent = platform.isInAppBrowser
    ? video ? 'Gunakan Simpan / Bagikan, atau buka di Safari/Chrome untuk menyimpan video.'
      : 'Tekan & tahan gambar untuk menyimpan, atau buka di Safari/Chrome.'
    : video ? 'Putar hasilnya, lalu pilih Simpan / Bagikan atau Unduh File.'
      : 'Tekan & tahan gambar → Simpan ke Foto';
  document.getElementById('export-result-share').hidden = !canShare(file);
  modal.classList.remove('view-hidden');
  showToast('File siap disimpan');
}

export function initExportResult() {
  document.getElementById('export-result-close').addEventListener('click', closeExportResult);
  document.getElementById('export-result-download').addEventListener('click', () => {
    if (current) triggerDownload(current.file, current.file.name);
  });
  document.getElementById('export-result-share').addEventListener('click', async () => {
    if (!current) return;
    try {
      await navigator.share({ files: [current.file], title: current.title });
      showToast('Berhasil dibagikan / disimpan');
    } catch (error) {
      if (error?.name !== 'AbortError') showToast('Bagikan gagal. Coba Unduh File.');
    }
  });
}

export async function saveExportFile({ blob, filename, title, forceModal = false }) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('File ekspor kosong. Coba lagi.');
  const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
  const platform = detectPlatform();
  if (forceModal || platform.isInAppBrowser) {
    openExportResult(file, title, platform);
    return 'modal';
  }
  if (platform.isIOS) {
    if (canShare(file)) {
      try {
        await navigator.share({ files: [file], title });
        showToast('Berhasil dibagikan / disimpan');
        return 'shared';
      } catch (error) {
        if (error?.name === 'AbortError') return 'cancelled';
      }
    }
    openExportResult(file, title, platform);
    return 'modal';
  }
  triggerDownload(file, filename);
  if (platform.isAndroid) openExportResult(file, title, platform);
  return 'download';
}
