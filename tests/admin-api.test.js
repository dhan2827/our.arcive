import test from 'node:test';
import assert from 'node:assert/strict';
import { recordExport, adminMe, adminExports } from '../src/data/admin-api.js';

test('export request sends only frame metadata with same-origin credentials', async () => {
  const original = globalThis.fetch;
  let call;
  globalThis.fetch = async (url, options) => {
    call = { url, options };
    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  };
  try {
    await recordExport({ frameId: 'frame-1', frameName: 'Frame 1', layout: '3 Pose', color: '#C95B3D', photo: 'data:image/png;base64,private' });
    assert.equal(call.url, '/api/exports');
    assert.equal(call.options.credentials, 'same-origin');
    assert.deepEqual(JSON.parse(call.options.body), { frameId: 'frame-1', frameName: 'Frame 1', layout: '3 Pose', color: '#C95B3D' });
  } finally { globalThis.fetch = original; }
});

test('admin API rejects HTML fallback as live server data', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('<html>fallback</html>', { headers: { 'Content-Type': 'text/html' } });
  try {
    await assert.rejects(adminMe(), /respons yang tidak valid/);
    await assert.rejects(adminExports(), /respons yang tidak valid/);
  } finally { globalThis.fetch = original; }
});
