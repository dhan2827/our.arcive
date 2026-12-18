import test from 'node:test';
import assert from 'node:assert/strict';
import { printSizeInfo } from '../src/data/print-size.js';
import { supportedVideoMime, releaseLiveClip } from '../src/engine/live-media.js';

test('print labels follow the actual strip and square canvas dimensions', () => {
  assert.deepEqual(printSizeInfo({ layout: 'strip', canvasWidth: 1200, canvasHeight: 3600 }), {
    label: '5 × 15 cm', detail: '2×6″ · 1200×3600 px',
  });
  assert.deepEqual(printSizeInfo({ layout: 'poster', canvasWidth: 2400, canvasHeight: 3600 }), {
    label: '10 × 15 cm', detail: '4R / 4×6″ · 2400×3600 px',
  });
});

test('video MIME picks MP4 when available, otherwise WebM', () => {
  const original = globalThis.MediaRecorder;
  try {
    globalThis.MediaRecorder = { isTypeSupported: mime => mime === 'video/mp4' || mime === 'video/webm' };
    assert.equal(supportedVideoMime(), 'video/mp4');
    globalThis.MediaRecorder = { isTypeSupported: mime => mime === 'video/webm' };
    assert.equal(supportedVideoMime(), 'video/webm');
  } finally { globalThis.MediaRecorder = original; }
});

test('replacing a pose revokes its temporary live clip URL', () => {
  const original = URL.revokeObjectURL;
  let revoked;
  URL.revokeObjectURL = url => { revoked = url; };
  try {
    const slot = { liveClip: { url: 'blob:temporary' } };
    releaseLiveClip(slot);
    assert.equal(revoked, 'blob:temporary');
    assert.equal(slot.liveClip, undefined);
  } finally { URL.revokeObjectURL = original; }
});
