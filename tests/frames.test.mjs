import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OVERLAY_FRAMES, filterOverlayFrames, MANIFEST_TO_LAYOUT } from '../src/data/overlay-frames.js';
import { state, selectFrame, persistFrameEdits, resetFrameEdits } from '../src/state.js';

test('32 PNG frames match manifest dimensions, slots, and layout', () => {
  assert.equal(OVERLAY_FRAMES.length, 32);
  assert.equal(new Set(OVERLAY_FRAMES.map(frame => frame.id)).size, 32);
  for (const frame of OVERLAY_FRAMES) {
    const png = readFileSync(new URL(`../public${frame.file}`, import.meta.url));
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), frame.canvasWidth, frame.id);
    assert.equal(png.readUInt32BE(20), frame.canvasHeight, frame.id);
    assert.equal(frame.slots.length, frame.poseCount, frame.id);
    assert.equal(frame.poseCount, frame.layout === '3pose' ? 3 : 4, frame.id);
    for (const slot of frame.slots) {
      assert.ok(slot.x >= 0 && slot.y >= 0 && slot.w > 0 && slot.h > 0, frame.id);
      assert.ok(slot.x + slot.w <= frame.canvasWidth && slot.y + slot.h <= frame.canvasHeight, frame.id);
    }
  }
});

test('layout and category filters return matching manifest entries', () => {
  const grid = filterOverlayFrames('grid', 'grid2x2');
  assert.equal(grid.length, 4);
  assert.ok(grid.every(frame => MANIFEST_TO_LAYOUT[frame.layout] === 'grid' && frame.category === 'grid2x2'));
  assert.ok(filterOverlayFrames('3', 'travel').every(frame => frame.layout === '3pose' && frame.category === 'travel'));
});

test('edits are kept per frame and reset affects only the current frame', () => {
  const [first, second] = OVERLAY_FRAMES;
  selectFrame(first.id);
  state.caption = 'Arsip A';
  state.filter = 'sepia';
  persistFrameEdits();
  selectFrame(second.id);
  assert.equal(state.caption, '');
  assert.equal(state.filter, 'asli');
  state.caption = 'Arsip B';
  persistFrameEdits();
  selectFrame(first.id);
  assert.equal(state.caption, 'Arsip A');
  assert.equal(state.filter, 'sepia');
  resetFrameEdits();
  assert.equal(state.caption, '');
  selectFrame(second.id);
  assert.equal(state.caption, 'Arsip B');
  assert.equal(state.slots.length, second.poseCount);
});
