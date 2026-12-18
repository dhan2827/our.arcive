import test from 'node:test';
import assert from 'node:assert/strict';
import { cropMetrics } from '../src/engine/photo-crop.js';

test('cover crop fills landscape, portrait, and rotated slots without gaps', () => {
  const image = { width: 1200, height: 800 };
  for (const [width, height, rotation] of [[400, 300, 0], [240, 420, 0], [400, 300, 90]]) {
    for (const zoom of [1, 1.5, 2.5]) {
      const result = cropMetrics(image, width, height, { zoom, rotation });
      const rotatedWidth = rotation === 90 ? image.height : image.width;
      const rotatedHeight = rotation === 90 ? image.width : image.height;
      assert.ok(rotatedWidth * result.scale >= width);
      assert.ok(rotatedHeight * result.scale >= height);
      assert.ok(result.maxX >= 0 && result.maxY >= 0);
    }
  }
});
