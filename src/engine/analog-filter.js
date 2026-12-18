import { FILTERS } from '../data/frames.js';

// Pixel processing is shared by previews, PNG/JPG, slideshow, and Live Photo.
export function applyAnalogFilter(ctx, width, height, key, adjustments = {}) {
  const preset = FILTERS[key] || FILTERS.asli;
  if (key === 'asli' && (adjustments.brightness ?? 100) === 100 && (adjustments.contrast ?? 100) === 100) return;
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const tint = preset.tint || [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i], g = data[i + 1], b = data[i + 2];
    if (preset.sepia) {
      const t = preset.sepia;
      const sr = .393 * r + .769 * g + .189 * b;
      const sg = .349 * r + .686 * g + .168 * b;
      const sb = .272 * r + .534 * g + .131 * b;
      r += (sr - r) * t; g += (sg - g) * t; b += (sb - b) * t;
    }
    const gray = .2126 * r + .7152 * g + .0722 * b;
    const sat = preset.saturation;
    r = gray + (r - gray) * sat;
    g = gray + (g - gray) * sat;
    b = gray + (b - gray) * sat;
    const contrast = preset.contrast * ((adjustments.contrast ?? 100) / 100);
    const brightness = preset.brightness + ((adjustments.brightness ?? 100) - 100) * 2.55;
    data[i] = (r - 128) * contrast + 128 + brightness + tint[0];
    data[i + 1] = (g - 128) * contrast + 128 + brightness + tint[1];
    data[i + 2] = (b - 128) * contrast + 128 + brightness + tint[2];
  }
  ctx.putImageData(image, 0, 0);
}
