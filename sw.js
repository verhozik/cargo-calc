/* sw.js — оффлайн-кэш. Кэширует ТОЛЬКО свои файлы своего домена. */
const CACHE = 'cargo-v10';
const FILES = [
  'index.html', 'cargo.html', 'account.html', 'pay.html', 'offline.html',
  'offer.html', 'privacy.html', 'refund.html', 'recovery.html',
  'styles.css', 'manifest.json', 'sw.js',
  'favicon.svg', 'icon-192.png', 'icon-512.png',
  'nav.js', 'metrika.js', 'mailto-fix.js', 'mobile.js', 'subnote.js', 'sale-config.js',
  'calc/calc.css', 'calc/cart.css',
  'calc/core.js', 'calc/engine.js', 'calc/actions.js', 'calc/views.js',
  'calc/app.js', 'calc/cart-v2.js', 'calc/cart-ui.js', 'calc/cart-dnd.js',
  'calc/buyer.js', 'calc/box-receive.js', 'calc/quick.js', 'calc/backup.js', 'calc/parsers.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      Promise.all(FILES.map(f => c.add(f).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  let url;
  try { url = new URL(e.request.url); } catch (err) { return; }
  if (e.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() =>
      caches.match(e.request).then(hit => hit || caches.match('offline.html'))
    )
  );
});
