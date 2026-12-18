import { adminMe, adminLogin, adminLogout, adminExports } from '../data/admin-api.js';

const root = document.getElementById('page-admin');
let mounted = false;
let generation = 0;
let items = [];
let range = 'all';
const $ = selector => root.querySelector(selector);
const wibDay = value => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
const wibTime = value => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value));
const wibDate = value => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
const safeColor = value => /^#[\da-f]{6}$/i.test(value || '') ? value : '#C95B3D';

function mount() {
  if (mounted) return;
  mounted = true;
  root.innerHTML = `
    <header class="admin-topbar"><a href="/" class="admin-brand">our.arcive</a><span>Ruang Cetak Digital · Admin</span><a href="/" class="admin-back">← Kembali ke Web</a></header>
    <main class="admin-shell">
      <p id="admin-status" role="status" aria-live="polite">Memeriksa sesi admin…</p>
      <section id="admin-login" class="admin-login view-hidden" aria-labelledby="admin-login-title">
        <span class="admin-rail">ADMIN CONSOLE</span>
        <h1 id="admin-login-title">Masuk admin.</h1>
        <p>Pantau ekspor bingkai. Pengunjung photobooth tetap bebas memakai web tanpa login.</p>
        <form id="admin-login-form">
          <label>Username<input name="username" autocomplete="username" required /></label>
          <label>Password<input name="password" type="password" autocomplete="current-password" required /></label>
          <p id="admin-login-error" role="alert" class="admin-error view-hidden"></p>
          <button type="submit" class="admin-primary">Masuk</button>
        </form>
      </section>
      <section id="admin-dashboard" class="view-hidden" aria-labelledby="admin-title">
        <div class="admin-heading"><div><h1 id="admin-title">Ringkasan ekspor.</h1><p>Log hanya mencatat metadata bingkai dan waktu ekspor (WIB). Tidak ada foto disimpan.</p></div><div class="admin-actions"><button id="admin-refresh" type="button">Muat Ulang</button><button id="admin-logout" type="button">Keluar</button></div></div>
        <div class="admin-live">● Live Server · 0 Foto Disimpan</div>
        <div class="admin-kpis"><article><span>Total Ekspor</span><strong id="admin-total">0</strong></article><article><span>Hari Ini</span><strong id="admin-today">0</strong></article><article><span>7 Hari Terakhir</span><strong id="admin-week">0</strong></article><article><span>Privasi Foto</span><strong>0</strong></article></div>
        <div class="admin-insights"><section><h2>Bingkai Paling Sering Dipakai <small>Top 3</small></h2><div id="admin-top-frames"></div></section><section><h2>Distribusi Tata Letak</h2><div id="admin-layouts"></div><p>Jam paling aktif (WIB): <strong id="admin-peak">—</strong></p></section></div>
        <section class="admin-log"><h2>Riwayat Ekspor</h2><div class="admin-filters"><div id="admin-range" role="group" aria-label="Filter waktu"><button type="button" data-range="all" aria-pressed="true">Semua</button><button type="button" data-range="today" aria-pressed="false">Hari Ini</button><button type="button" data-range="7d" aria-pressed="false">7 Hari</button></div><select id="admin-layout" aria-label="Filter tata letak"><option value="all">Semua Tata Letak</option><option>Strip 1 Pose</option><option>Strip 2 Pose</option><option>Strip 3 Pose</option><option>Strip 4 Pose</option><option>Poster 4R</option></select><input id="admin-search" type="search" placeholder="Cari nama bingkai…" aria-label="Cari nama bingkai" /></div><p id="admin-count" class="admin-muted"></p><div class="admin-table-wrap"><table><thead><tr><th>ID</th><th>Jam &amp; Tanggal (WIB)</th><th>Bingkai</th><th>Tata Letak</th><th>Sumber</th></tr></thead><tbody id="admin-table-body"></tbody></table></div><div id="admin-cards" class="admin-cards"></div><p id="admin-empty" class="admin-empty view-hidden">Belum ada ekspor yang cocok dengan filter.</p></section>
        <footer class="admin-footer">our.arcive admin console · 0 foto disimpan</footer>
      </section>
    </main>`;
  $('#admin-login-form').addEventListener('submit', login);
  $('#admin-refresh').addEventListener('click', loadExports);
  $('#admin-logout').addEventListener('click', logout);
  $('#admin-range').addEventListener('click', event => {
    const button = event.target.closest('[data-range]');
    if (!button) return;
    range = button.dataset.range;
    root.querySelectorAll('[data-range]').forEach(node => node.setAttribute('aria-pressed', String(node === button)));
    renderData();
  });
  $('#admin-layout').addEventListener('change', renderData);
  $('#admin-search').addEventListener('input', renderData);
}

function show(view, message = '') {
  $('#admin-status').classList.toggle('view-hidden', !message);
  $('#admin-status').textContent = message;
  $('#admin-login').classList.toggle('view-hidden', view !== 'login');
  $('#admin-dashboard').classList.toggle('view-hidden', view !== 'dashboard');
}

export async function showAdmin() {
  mount();
  const token = ++generation;
  show('loading', 'Memeriksa sesi admin…');
  try {
    const session = await adminMe();
    if (token !== generation) return;
    if (!session.authenticated) { show('login'); return; }
    await loadExports();
  } catch (error) {
    if (token !== generation) return;
    if (error.status === 401) show('login');
    else show('login', `Tidak dapat memeriksa sesi: ${error.message}`);
  }
}

export function hideAdmin() { generation++; }

async function login(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const errorNode = $('#admin-login-error');
  const username = form.elements.username.value.trim();
  const password = form.elements.password.value;
  button.disabled = true;
  errorNode.classList.add('view-hidden');
  try {
    await adminLogin(username, password);
    form.elements.password.value = '';
    await adminMe();
    await loadExports();
  } catch (error) {
    errorNode.textContent = error.status === 429 ? `Terlalu banyak percobaan. ${error.message}` : error.status === 401 ? `Login gagal. ${error.message}` : `Tidak dapat masuk: ${error.message}`;
    errorNode.classList.remove('view-hidden');
  } finally { button.disabled = false; }
}

async function logout() {
  try { await adminLogout(); show('login'); }
  catch (error) {
    if (error.status === 401) { show('login'); return; }
    $('#admin-status').textContent = `Gagal keluar: ${error.message}`;
    $('#admin-status').classList.remove('view-hidden');
  }
}

async function loadExports() {
  const token = generation;
  show('loading', 'Memuat ekspor dari server…');
  try {
    const data = await adminExports();
    if (token !== generation) return;
    items = Array.isArray(data.items) ? data.items.filter(item => Number.isFinite(Date.parse(item.exportedAt))) : [];
    items.sort((a, b) => Date.parse(b.exportedAt) - Date.parse(a.exportedAt));
    show('dashboard');
    renderData();
  } catch (error) {
    if (token !== generation) return;
    if (error.status === 401) { items = []; show('login', 'Sesi berakhir. Silakan masuk lagi.'); }
    else { show('dashboard', `Gagal memuat data: ${error.message}`); }
  }
}

function renderData() {
  const now = Date.now();
  const today = wibDay(now);
  const todayItems = items.filter(item => wibDay(item.exportedAt) === today);
  const weekItems = items.filter(item => Date.parse(item.exportedAt) >= now - 7 * 86400000);
  $('#admin-total').textContent = items.length;
  $('#admin-today').textContent = todayItems.length;
  $('#admin-week').textContent = weekItems.length;
  const frameCounts = new Map();
  const layoutCounts = new Map();
  const hours = new Map();
  for (const item of items) {
    frameCounts.set(item.frameName || item.frameId, (frameCounts.get(item.frameName || item.frameId) || 0) + 1);
    layoutCounts.set(item.layout, (layoutCounts.get(item.layout) || 0) + 1);
    const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: '2-digit', hourCycle: 'h23' }).format(new Date(item.exportedAt)));
    hours.set(hour, (hours.get(hour) || 0) + 1);
  }
  const top = [...frameCounts].sort((a, b) => b[1] - a[1]).slice(0, 3);
  $('#admin-top-frames').replaceChildren(...top.map(([name, count]) => { const p = document.createElement('p'); p.textContent = `${name} · ${count}×`; return p; }));
  if (!top.length) $('#admin-top-frames').textContent = 'Belum ada ekspor.';
  $('#admin-layouts').replaceChildren(...[...layoutCounts].map(([name, count]) => { const span = document.createElement('span'); span.textContent = `${name}: ${count}`; return span; }));
  if (!layoutCounts.size) $('#admin-layouts').textContent = 'Belum ada data.';
  const peak = [...hours].sort((a, b) => b[1] - a[1])[0];
  $('#admin-peak').textContent = peak ? `${String(peak[0]).padStart(2, '0')}.00–${String((peak[0] + 1) % 24).padStart(2, '0')}.00` : '—';
  const layout = $('#admin-layout').value;
  const query = $('#admin-search').value.trim().toLocaleLowerCase('id-ID');
  const filtered = items.filter(item => (range === 'all' || range === 'today' && wibDay(item.exportedAt) === today || range === '7d' && Date.parse(item.exportedAt) >= now - 7 * 86400000) && (layout === 'all' || item.layout === layout) && `${item.frameName} ${item.frameId}`.toLocaleLowerCase('id-ID').includes(query));
  $('#admin-count').textContent = `Menampilkan ${filtered.length} dari ${items.length} ekspor · terbaru di atas · WIB`;
  $('#admin-empty').classList.toggle('view-hidden', filtered.length > 0);
  const tbody = $('#admin-table-body');
  const cards = $('#admin-cards');
  tbody.replaceChildren(); cards.replaceChildren();
  for (const item of filtered) {
    const values = [item.id, `${wibTime(item.exportedAt)} · ${wibDate(item.exportedAt)}`, item.frameName || item.frameId, item.layout, 'Server'];
    const row = document.createElement('tr');
    values.forEach((value, index) => { const cell = document.createElement('td'); cell.textContent = value ?? '—'; if (index === 2) cell.style.setProperty('--swatch', safeColor(item.color)); row.append(cell); });
    tbody.append(row);
    const card = document.createElement('article');
    card.className = 'admin-log-card';
    const name = document.createElement('strong'); name.textContent = item.frameName || item.frameId;
    const detail = document.createElement('span'); detail.textContent = `${values[1]} · ${item.layout} · Server`;
    card.append(name, detail); cards.append(card);
  }
}
