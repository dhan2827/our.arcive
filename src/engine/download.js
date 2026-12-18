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
  const extension = mime.startsWith('video/mp4') ? 'mp4' : mime.startsWith('video/') ? 'webm' : mime === 'image/jpeg' ? 'jpg' : 'png';
  return `${basename.replace(/\.(?:png|jpe?g|webm|mp4)$/i, '')}.${extension}`;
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

function openExportResult(file, title, platform, preferDownload = false) {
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
  document.getElementById('export-result-hint').textContent = preferDownload && platform.isIOS
    ? 'Pilih "Simpan ke File" agar tersimpan utuh sebagai dokumen (bukan kompresi foto).'
    : platform.isInAppBrowser
    ? video ? 'Gunakan Simpan / Bagikan, atau buka di Safari/Chrome untuk menyimpan video.'
      : 'Tekan & tahan gambar untuk menyimpan, atau buka di Safari/Chrome.'
    : video ? 'Putar hasilnya, lalu pilih Simpan / Bagikan atau Unduh File.'
      : 'Tekan & tahan gambar → Simpan ke Foto';
  document.getElementById('export-result-share').hidden = !canShare(file);
  document.getElementById('export-result-share').textContent = preferDownload ? 'Simpan ke File / Bagikan' : 'Simpan / Bagikan';
  document.getElementById('export-result-download').textContent = preferDownload ? 'Unduh File (.jpg)' : 'Unduh File';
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

export async function saveExportFile({ blob, filename, title, forceModal = false, preferDownload = false }) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('File ekspor kosong. Coba lagi.');
  const fallbackType = filename.toLowerCase().endsWith('.jpg') ? 'image/jpeg' : filename.toLowerCase().endsWith('.png') ? 'image/png' : 'video/webm';
  const file = new File([blob], filename, { type: blob.type || fallbackType });
  const platform = detectPlatform();
  if (forceModal || platform.isInAppBrowser || (preferDownload && platform.isIOS)) {
    openExportResult(file, title, platform, preferDownload);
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
  if (platform.isAndroid && !preferDownload) openExportResult(file, title, platform);
  return 'download';
}
