import test from 'node:test';
import assert from 'node:assert/strict';
import { detectPlatform, exportFilename } from '../src/engine/download.js';

test('detects iOS including iPad desktop user agent and in-app browsers', () => {
  assert.equal(detectPlatform({ userAgent: 'CriOS iPhone', platform: 'iPhone', maxTouchPoints: 5 }).isIOS, true);
  assert.equal(detectPlatform({ userAgent: 'Safari', platform: 'MacIntel', maxTouchPoints: 5 }).isIOS, true);
  assert.equal(detectPlatform({ userAgent: 'Android WhatsApp', platform: 'Linux', maxTouchPoints: 5 }).isInAppBrowser, true);
  assert.equal(detectPlatform({ userAgent: 'Android Chrome', platform: 'Linux', maxTouchPoints: 5 }).isAndroid, true);
});

test('export filename follows encoded video type', () => {
  assert.equal(exportFilename('our-arcive-live', 'video/mp4'), 'our-arcive-live.mp4');
  assert.equal(exportFilename('our-arcive-live', 'video/webm'), 'our-arcive-live.webm');
  assert.equal(exportFilename('our-arcive-strip', 'image/png'), 'our-arcive-strip.png');
  assert.equal(exportFilename('our-arcive-strip', 'image/jpeg'), 'our-arcive-strip.jpg');
  assert.equal(exportFilename('our-arcive-strip.png', 'image/jpeg'), 'our-arcive-strip.jpg');
});
