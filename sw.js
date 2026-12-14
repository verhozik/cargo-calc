/* sw.js — оффлайн-кэш. Кэширует ТОЛЬКО свои файлы своего домена. */
const CACHE = 'cargo-v6';
const FILES = [
  'cargo.html', 'index.html', 'styles.css',
  'app.js', 'box.js', 'calc.js', 'modal.js', 'export.js',
  'icons.js', 'money.js', 'engine.js', 'labels.js', 'check.js',
  'manifest.json', 'sw.js'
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
  if (url.origin !== self.location.origin) return;   // чужие домены и расширения не трогаем
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE)
          .then(c => c.put(e.request, copy))
          .catch(() => {});                            // ошибка кэша не должна ломать страницу
      }
      return res;
    }).catch(() =>
      caches.match(e.request).then(hit => hit || caches.match('cargo.html'))
    )
  );
});
