/* 飛答：離線快取。第一次有網路時把頁面和程式庫存起來，之後網路慢或斷線也能很快打開畫面。 */
const CACHE = 'feida-v1';
const CORE = ['./', 'index.html', 'config.js', 'lib/qrcode.js', 'lib/firebase-app-compat.js', 'lib/firebase-auth-compat.js', 'lib/firebase-database-compat.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(url.pathname.indexOf('/lib/') >= 0 ? cacheFirst(req) : networkFirst(req, e));
});
async function cacheFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
}
// 頁面本身：優先抓最新版；網路太慢（超過 3.5 秒）就先用快取版，背景繼續更新
async function networkFirst(req, e) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
  const hit = await c.match(req, { ignoreSearch: true });
  if (!hit) return net;
  e.waitUntil(net.catch(() => {}));
  return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 3500))]);
}
