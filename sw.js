/* sw.js — офлайн-кэш. Кэширует только свои файлы своего домена.
   Ключ кэша — путь без query, поэтому ?v= не ломает офлайн. */
const CACHE = 'cargo-v11';
const FILES = [
  'index.html', 'cargo.html', 'account.html', 'pay.html', 'offline.html',
  'offer.html', 'privacy.html', 'refund.html', 'recovery.html', '404.html',
  'styles.css', 'manifest.json', 'favicon.svg',
  'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png',
  'nav.js', 'metrika.js', 'mailto-fix.js', 'mobile.js', 'subnote.js', 'sale-config.js', 'guard.js',
  'calc/calc.css', 'calc/core.js', 'calc/engine.js', 'calc/actions.js', 'calc/views.js',
  'calc/app.js', 'calc/cart-v2.js', 'calc/cart-ui.js', 'calc/buyer.js',
  'calc/box-receive.js', 'calc/quick.js', 'calc/backup.js', 'calc/sync.js', 'calc/photos.js'
];
function keyOf(req) { try { const u = new URL(req.url); return u.origin + u.pathname; } catch (e) { return req.url; } }
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  let url; try { url = new URL(e.request.url); } catch (err) { return; }
  if (e.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  const key = keyOf(e.request);
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(key).then(hit => hit || caches.match('offline.html')))
  );
});
