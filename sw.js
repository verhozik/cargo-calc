/* sw.js — офлайн-оболочка Карго Калькулятора.
   Кэш приложения, кэш последних данных сервера, внедрение app-shell.js
   в HTML на лету, обновление по сообщению SKIP_WAITING. */
var VERSION = 'cargo-v9';
var DATA = 'cargo-data-v1';
var SHELL = [
  './', 'index.html', 'cargo.html', 'account.html', 'pay.html', 'admin.html',
  'styles.css', 'calc/calc.css', 'nav.js', 'metrika.js', 'mailto-fix.js', 'subnote.js',
  'sale-config.js', 'app-shell.js', 'favicon.svg', 'manifest.json',
  'calc/core.js', 'calc/engine.js', 'calc/actions.js', 'calc/views.js', 'calc/app.js',
  'calc/cart-v2.js', 'calc/cart-ui.js', 'calc/buyer.js', 'calc/box-receive.js',
  'calc/quick.js', 'calc/backup.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.allSettled(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== VERSION && k !== DATA) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function injectShell(html) {
  if (html.indexOf('app-shell.js') >= 0) return html;
  var tag = '<script src="app-shell.js?v=1"><\/script>';
  if (html.indexOf('</body>') >= 0) return html.replace('</body>', tag + '</body>');
  return html + tag;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  /* навигация: сеть, затем кэш; в HTML внедряем оболочку */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        copy.text().then(function (txt) {
          var out = injectShell(txt);
          caches.open(VERSION).then(function (c) {
            c.put(req, new Response(out, { status: res.status, statusText: res.statusText, headers: res.headers }));
          });
        });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('cargo.html').then(function (h2) { return h2 || caches.match('index.html'); });
        });
      })
    );
    return;
  }

  /* данные сервера: сеть с кэш-запасом для офлайна */
  if (url.hostname.indexOf('apigw.yandexcloud.net') >= 0) {
    if (url.pathname.indexOf('/data') === 0 || url.pathname.indexOf('/public/config') === 0 || url.pathname.indexOf('/auth/me') === 0) {
      e.respondWith(
        fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(DATA).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () {
          return caches.match(req).then(function (hit) {
            return hit || new Response(JSON.stringify({ error: 'offline', offline: true }), { status: 503, headers: { 'Content-Type': 'application/json' } });
          });
        })
      );
    }
    return;
  }

  /* статика своего сайта: кэш с фоновым обновлением */
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var fetcher = fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(VERSION).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || fetcher;
      })
    );
  }
});
