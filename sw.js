/* sw.js — офлайн-оболочка приложения. Версия кэша: cargo-v9. */
const V = 'cargo-v9';
const API_CACHE = V + '-api';
const SHELL = [
  '/', '/index.html', '/cargo.html', '/account.html', '/pay.html', '/offline.html',
  '/manifest.json', '/nav.js', '/metrika.js', '/mailto-fix.js', '/styles.css',
  '/favicon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/icon-180.png',
  '/calc/calc.css', '/calc/core.js', '/calc/engine.js', '/calc/views.js', '/calc/actions.js',
  '/calc/app.js', '/calc/cart-v2.js', '/calc/cart-ui.js', '/calc/buyer.js',
  '/calc/box-receive.js', '/calc/quick.js', '/calc/backup.js', '/mobile.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(V).then(function (c) {
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== V && k !== API_CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function put(cacheName, req, res) {
  if (!res || !res.ok || res.type !== 'basic') return res;
  var clone = res.clone();
  caches.open(cacheName).then(function (c) { c.put(req, clone); });
  return res;
}
function networkFirst(req, cacheName) {
  return fetch(req).then(function (r) { return put(cacheName, req, r); })
    .catch(function () { return caches.match(req); });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (url.pathname.indexOf('/public/') === 0) {
      e.respondWith(networkFirst(req, API_CACHE));
    }
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) { return put(V, req, r); })
        .catch(function () {
          return caches.match(req).then(function (m) { return m || caches.match('/offline.html'); });
        })
    );
    return;
  }

  e.respondWith(
    caches.open(V).then(function (c) {
      return c.match(req).then(function (m) {
        var fresh = fetch(req).then(function (r) { return put(V, req, r); }).catch(function () { return m; });
        return m || fresh;
      });
    })
  );
});
