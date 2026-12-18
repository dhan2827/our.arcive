const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function cropMetrics(image, width, height, crop = {}) {
  const sourceWidth = image.naturalWidth || image.videoWidth || image.width;
  const sourceHeight = image.naturalHeight || image.videoHeight || image.height;
  const rotation = ((crop.rotation || 0) % 360 + 360) % 360;
  const quarterTurn = rotation === 90 || rotation === 270;
  const rotatedWidth = quarterTurn ? sourceHeight : sourceWidth;
  const rotatedHeight = quarterTurn ? sourceWidth : sourceHeight;
  const zoom = clamp(Number(crop.zoom) || 1, 1, 2.5);
  const scale = Math.max(width / rotatedWidth, height / rotatedHeight) * zoom;
  return {
    scale, rotation,
    maxX: Math.max(0, (rotatedWidth * scale - width) / 2),
    maxY: Math.max(0, (rotatedHeight * scale - height) / 2),
  };
}

export function drawPhotoCrop(ctx, image, x, y, width, height, crop = {}) {
  const { scale, rotation, maxX, maxY } = cropMetrics(image, width, height, crop);
  const sourceWidth = image.naturalWidth || image.videoWidth || image.width;
  const sourceHeight = image.naturalHeight || image.videoHeight || image.height;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.translate(
    x + width / 2 + clamp(Number(crop.panX) || 0, -1, 1) * maxX,
    y + height / 2 + clamp(Number(crop.panY) || 0, -1, 1) * maxY,
  );
  ctx.rotate(rotation * Math.PI / 180);
  ctx.scale(crop.flipX ? -scale : scale, scale);
  ctx.drawImage(image, -sourceWidth / 2, -sourceHeight / 2);
  ctx.restore();
}
