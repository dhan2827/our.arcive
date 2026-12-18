import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OVERLAY_FRAMES, filterOverlayFrames, frameLayoutKey } from '../src/data/overlay-frames.js';
import { FILTERS } from '../src/data/frames.js';
import { state, selectFrame, persistFrameEdits, resetFrameEdits } from '../src/state.js';

test('24 lossless WebP frames have valid manifest slots and thumbnails', () => {
  assert.equal(OVERLAY_FRAMES.length, 24);
  assert.equal(new Set(OVERLAY_FRAMES.map(frame => frame.id)).size, 24);
  for (const frame of OVERLAY_FRAMES) {
    const webp = readFileSync(new URL(`../public${frame.file}`, import.meta.url));
    assert.equal(webp.subarray(0, 4).toString(), 'RIFF');
    assert.equal(webp.subarray(8, 12).toString(), 'WEBP');
    assert.equal(frame.slots.length, frame.poseCount);
    assert.ok(frame.poseCount >= 1 && frame.poseCount <= 5);
    assert.ok(frame.thumbnail.startsWith('/frames/thumbs/'));
    readFileSync(new URL(`../public${frame.thumbnail}`, import.meta.url));
    for (const slot of frame.slots) {
      assert.ok(slot.x >= 0 && slot.y >= 0 && slot.w > 0 && slot.h > 0, frame.id);
      assert.ok(slot.x + slot.w <= frame.canvasWidth && slot.y + slot.h <= frame.canvasHeight, frame.id);
    }
  }
});

test('layout filters cover strip and poster variants', () => {
  for (const key of ['strip12', 'strip3', 'strip4', 'poster']) {
    assert.ok(filterOverlayFrames(key).length > 0);
    assert.ok(filterOverlayFrames(key).every(frame => frameLayoutKey(frame) === key));
  }
  assert.deepEqual([...new Set(OVERLAY_FRAMES.filter(frame => frame.layout === 'poster').map(frame => frame.poseCount))].sort(), [1, 2, 3, 5]);
  assert.equal(Object.keys(FILTERS).length, 10);
});

test('filter and color edits are kept per frame', () => {
  const [first, second] = OVERLAY_FRAMES;
  selectFrame(first.id);
  state.filter = 'sepia';
  persistFrameEdits();
  selectFrame(second.id);
  assert.equal(state.filter, 'asli');
  state.filter = 'noir';
  persistFrameEdits();
  selectFrame(first.id);
  assert.equal(state.filter, 'sepia');
  resetFrameEdits();
  assert.equal(state.filter, 'asli');
  selectFrame(second.id);
  assert.equal(state.filter, 'noir');
  assert.equal(state.slots.length, second.poseCount);
});
