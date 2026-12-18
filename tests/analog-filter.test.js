import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTERS } from '../src/data/frames.js';
import { applyAnalogFilter } from '../src/engine/analog-filter.js';

test('all analog presets preserve alpha and produce distinct tones', () => {
  const outputs = new Set();
  for (const key of Object.keys(FILTERS)) {
    const image = { data: new Uint8ClampedArray([180, 120, 70, 212]) };
    const context = { getImageData: () => image, putImageData: () => {} };
    applyAnalogFilter(context, 1, 1, key);
    assert.equal(image.data[3], 212, key);
    outputs.add(image.data.subarray(0, 3).join(','));
  }
  assert.equal(outputs.size, 10);
});
