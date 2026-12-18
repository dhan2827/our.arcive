import test from 'node:test';
import assert from 'node:assert/strict';
import { printSizeInfo } from '../src/data/print-size.js';
import { supportedVideoMime, releaseLiveClip } from '../src/engine/live-media.js';

test('print labels follow the actual strip and square canvas dimensions', () => {
  assert.deepEqual(printSizeInfo({ layout: '4pose', canvasWidth: 600, canvasHeight: 1800 }), {
    label: '5 × 15 cm', detail: '2×6″ · 1200×3600 px',
  });
  assert.deepEqual(printSizeInfo({ layout: '2x2', canvasWidth: 1200, canvasHeight: 1200 }), {
    label: '10 × 10 cm', detail: 'proporsional · 2000×2000 px',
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
