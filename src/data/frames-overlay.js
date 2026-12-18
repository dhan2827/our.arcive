// Komposit foto, frame transparan, dan teks yang dapat diedit dalam Canvas 2D.

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r || 0, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawCoverToCanvas(ctx, img, x, y, w, h, mirror = false) {
  const width = img.naturalWidth || img.videoWidth || img.width;
  const height = img.naturalHeight || img.videoHeight || img.height;
  const imgRatio = width / height;
  const boxRatio = w / h;
  let sx = 0, sy = 0, sw = width, sh = height;
  if (imgRatio > boxRatio) {
    sw = height * boxRatio;
    sx = (width - sw) / 2;
  } else {
    sh = width / boxRatio;
    sy = (height - sh) / 2;
  }
  ctx.save();
  if (mirror) {
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  ctx.restore();
}

const textFonts = {
  serif: 'Georgia, serif',
  headline: 'bold Georgia, serif',
  italic: 'bold italic Georgia, serif',
  sans: 'Arial, sans-serif',
  bold: 'bold Arial, sans-serif',
  mono: '"Courier New", monospace',
};

function drawFrameText(ctx, layer, override) {
  if (!layer) return;
  const value = String(override ?? layer.default ?? '').replace(/\s+/g, ' ').trim();
  if (!value) return;

  const { x, y, width, height, color, font, fontSize, align = 'center', angle = 0 } = layer;
  const vertical = Math.abs(angle) === 90;
  const maxWidth = vertical ? height : width;
  const maxHeight = vertical ? width : height;
  const fontFor = (size) => (textFonts[font] || textFonts.serif).replace(
    /^((?:bold |italic )*)/,
    '$1' + size + 'px ',
  );
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(angle * Math.PI / 180);
  ctx.beginPath();
  ctx.rect(-maxWidth / 2, -maxHeight / 2, maxWidth, maxHeight);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = align;
  let size = fontSize;
  ctx.font = fontFor(size);
  const preferredWidth = ctx.measureText(value).width;
  size = Math.min(size, Math.max(Math.min(14, fontSize), Math.floor(size * maxWidth / preferredWidth)));
  ctx.font = fontFor(size);
  let text = value;
  if (ctx.measureText(text).width > maxWidth) {
    const chars = Array.from(text);
    let low = 0;
    let high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (ctx.measureText(chars.slice(0, mid).join('') + '…').width <= maxWidth) low = mid;
      else high = mid - 1;
    }
    text = chars.slice(0, low).join('') + '…';
  }
  const metrics = ctx.measureText(text);
  const anchor = align === 'left' ? -maxWidth / 2 : align === 'right' ? maxWidth / 2 : 0;
  const baseline = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  ctx.fillText(text, anchor, baseline, maxWidth);
  ctx.restore();
}

/**
 * Render hasil akhir strip/grid ke canvas dan kembalikan Data URL PNG.
 * @param {HTMLCanvasElement} canvas
 * @param {object} frameMeta - Satu entry dari frames-manifest.json
 * @param {Array<string|HTMLImageElement|HTMLCanvasElement>} photos
 * @param {{ bgColor?: string, filter?: string, mirror?: boolean, scale?: number,
 *   title?: string, subtitle?: string, dateText?: string, showText?: boolean,
 *   frameImage?: HTMLImageElement, frameTint?: string, returnDataURL?: boolean }} opts
 */
export async function renderFramedPhoto(canvas, frameMeta, photos, opts = {}) {
  const { bgColor = '#F4EFE6', filter = 'none', mirror = false, scale = 1 } = opts;
  const [frameImg, ...images] = await Promise.all([
    opts.frameImage || loadImage(frameMeta.file),
    ...frameMeta.slots.map((_, i) => typeof photos[i] === 'string' && photos[i]
      ? loadImage(photos[i])
      : photos[i]),
  ]);
  const W = frameMeta.canvasWidth;
  const H = frameMeta.canvasHeight;
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.scale(scale, scale);

  // Opaque paper base keeps the outside edge straight even where source PNG is translucent.
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < frameMeta.slots.length; i++) {
    const s = frameMeta.slots[i];
    ctx.save();
    drawRoundedRectPath(ctx, s.x, s.y, s.w, s.h, s.radius || 0);
    ctx.clip();
    ctx.fillStyle = bgColor;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    const img = images[i];
    if (img) {
      ctx.filter = filter;
      drawCoverToCanvas(ctx, img, s.x, s.y, s.w, s.h, mirror);
      ctx.filter = 'none';
    }
    ctx.restore();
  }

  // 2. Overlay PNG frame transparan di atas foto
  if (opts.frameTint) {
    const tinted = document.createElement('canvas');
    tinted.width = W;
    tinted.height = H;
    const tintCtx = tinted.getContext('2d');
    tintCtx.imageSmoothingEnabled = true;
    tintCtx.imageSmoothingQuality = 'high';
    tintCtx.drawImage(frameImg, 1, 1, W - 2, H - 2, 0, 0, W, H);
    tintCtx.globalCompositeOperation = 'source-atop';
    tintCtx.globalAlpha = 0.28;
    tintCtx.fillStyle = opts.frameTint;
    tintCtx.fillRect(0, 0, W, H);
    ctx.drawImage(tinted, 0, 0);
  } else {
    ctx.drawImage(frameImg, 1, 1, W - 2, H - 2, 0, 0, W, H);
  }

  if (opts.showText !== false) {
    drawFrameText(ctx, frameMeta.text?.title, opts.title);
    drawFrameText(ctx, frameMeta.text?.subtitle, opts.subtitle ?? opts.dateText);
  }
  ctx.restore();
  return opts.returnDataURL === false ? undefined : canvas.toDataURL('image/png', 1.0);
}
