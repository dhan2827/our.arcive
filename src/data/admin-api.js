async function request(path, options = {}) {
  const response = await fetch(path, { credentials: 'same-origin', ...options });
  let body = {};
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('json')) {
    try { body = await response.json(); } catch { /* Server may return an empty error body. */ }
  } else if (response.ok) {
    throw new Error('Server API mengembalikan respons yang tidak valid.');
  }
  if (!response.ok) {
    const error = new Error(body.message || body.error || (response.status === 429 ? 'Terlalu banyak percobaan. Coba lagi nanti.' : response.status === 401 ? 'Sesi tidak valid atau kredensial salah.' : 'Server sedang tidak tersedia.'));
    error.status = response.status;
    throw error;
  }
  return body;
}

const jsonPost = (path, data) => request(path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
});

export const adminMe = async () => {
  const body = await request('/api/admin/me');
  if (body.authenticated !== true) throw new Error('Respons sesi admin tidak valid.');
  return body;
};
export const adminLogin = async (username, password) => {
  const body = await jsonPost('/api/admin/login', { username, password });
  if (body.ok !== true) throw new Error('Respons login tidak valid.');
  return body;
};
export const adminLogout = () => request('/api/admin/logout', { method: 'POST' });
export const adminExports = async () => {
  const body = await request('/api/admin/exports');
  if (!Array.isArray(body.items)) throw new Error('Data ekspor dari server tidak valid.');
  return body;
};
export const recordExport = ({ frameId, frameName, layout, color }) => jsonPost('/api/exports', { frameId, frameName, layout, color });
