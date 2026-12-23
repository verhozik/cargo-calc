/* photos.js — облачные фото + чистая консоль.
   Перехватывает вставку HTML и присваивание img.src, чтобы браузер НИКОГДА
   не видел служебный префикс phkey: (иначе ERR_UNKNOWN_URL_SCHEME).
   Реальные адреса подставляются в фоне из Object Storage.
   Подключается ПОСЛЕ calc/backup.js. Без подписки не активен. */
(function (C) {
  "use strict";
  if (!C || !C.store) { console.warn('photos.js: core.js не загружен'); return; }

  var PREFIX = 'phkey:';
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var urlCache = {};      // key -> {url, exp}
  var inFlight = {};      // dataURL -> true
  var migrating = false;

  function can() { return !C.S.demo && C.auth.tok() && C.auth.access(); }

  /* ---------- все места, где лежат фото ---------- */
  function eachPhoto(cb) {
    (C.S.boxes || []).forEach(function (b) {
      (b.tracks || []).forEach(function (t) {
        (t.items || []).forEach(function (it) {
          if (Array.isArray(it.photos)) it.photos.forEach(function (s, pi) { cb(it.photos, pi); });
        });
      });
    });
    (C.S.history || []).forEach(function (h) {
      var d = h.data; if (!d) return;
      (d.tracks || []).forEach(function (t) {
        (t.items || []).forEach(function (it) {
          if (Array.isArray(it.photos)) it.photos.forEach(function (s, pi) { cb(it.photos, pi); });
        });
      });
    });
    (C.S.favorites || []).forEach(function (f) {
      if (Array.isArray(f.photos)) f.photos.forEach(function (s, pi) { cb(f.photos, pi); });
    });
    (C.S.cart || []).forEach(function (it) {
      if (Array.isArray(it.photos)) it.photos.forEach(function (s, pi) { cb(it.photos, pi); });
    });
  }
  function replaceEverywhere(from, to) {
    eachPhoto(function (arr, pi) { if (arr[pi] === from) arr[pi] = to; });
  }

  /* ---------- загрузка одного фото в облако ---------- */
  function uploadOne(dataUrl) {
    return fetch(C.API + '/photo/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + C.auth.tok() },
      body: JSON.stringify({ name: 'p.jpg' })
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
        return d;
      });
    }).then(function (d) {
      return fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
        return fetch(d.uploadUrl, { method: 'PUT', body: blob, headers: { 'Content-Type': 'image/jpeg' } })
          .then(function (r2) {
            if (!r2.ok) throw new Error('PUT ' + r2.status);
            return d.key;
          });
      });
    });
  }

  /* ---------- перенос старых base64 в облако ---------- */
  function migratePass() {
    if (!can() || migrating) return;
    var queue = [];
    eachPhoto(function (arr, pi) {
      var s = arr[pi];
      if (typeof s === 'string' && s.indexOf('data:image') === 0 && !inFlight[s]) {
        inFlight[s] = true; queue.push(s);
      }
    });
    if (!queue.length) return;
    migrating = true;
    var i = 0, active = 0, changed = false;
    function next() {
      if (i >= queue.length && active === 0) {
        migrating = false;
        if (changed) { C.store.persist(); C.render(); }
        return;
      }
      while (active < 2 && i < queue.length) {
        (function (src) {
          active++;
          uploadOne(src).then(function (key) {
            replaceEverywhere(src, PREFIX + key);
            changed = true;
          }).catch(function (e) {
            console.warn('photos.js: не удалось загрузить фото', e.message);
            delete inFlight[src];
          }).then(function () { active--; i++; next(); });
        })(queue[i++]);
      }
    }
    next();
  }

  /* ---------- реальный URL по ключу (с кэшем) ---------- */
  function getUrl(key) {
    var c = urlCache[key];
    if (c && c.exp > Date.now()) return Promise.resolve(c.url);
    return fetch(C.API + '/photo/read?key=' + encodeURIComponent(key), {
      headers: { 'Authorization': 'Bearer ' + C.auth.tok() }
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
        urlCache[key] = { url: d.url, exp: Date.now() + 50 * 60000 };
        return d.url;
      });
    });
  }
  /* предзаполняем кэш для всех ключей, что есть в данных */
  function warmCache() {
    if (!can()) return;
    eachPhoto(function (arr, pi) {
      var s = arr[pi];
      if (typeof s === 'string' && s.indexOf(PREFIX) === 0) {
        var key = s.slice(PREFIX.length);
        if (!urlCache[key] || urlCache[key].exp <= Date.now()) {
          getUrl(key).catch(function () {});
        }
      }
    });
  }

  /* ---------- подмена реального URL на элемент ---------- */
  function resolveImg(img, key) {
    img.setAttribute('data-phkey', key);
    img.src = BLANK;                       // прозрачный пиксель, без ошибки
    getUrl(key).then(function (u) {
      if (img.getAttribute('data-phkey') === key) img.src = u;
    }).catch(function () {
      img.title = 'Фото недоступно (нужна подписка или сеть)';
    });
  }
  function fixWithin(root) {
    var list = (root || document).querySelectorAll('img[data-phkey]');
    for (var i = 0; i < list.length; i++) {
      var img = list[i], key = img.getAttribute('data-phkey');
      var c = urlCache[key];
      if (c && c.exp > Date.now()) { img.src = c.url; }
      else { resolveImg(img, key); }
    }
  }

  /* ================= ПЕРЕХВАТ ================= */
  /* 1) img.src = "phkey:..." — программные присваивания (photoView и др.) */
  var srcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true,
    enumerable: srcDesc.enumerable,
    get: function () { return srcDesc.get.call(this); },
    set: function (v) {
      if (typeof v === 'string' && v.indexOf(PREFIX) === 0) {
        resolveImg(this, v.slice(PREFIX.length));
        return;
      }
      srcDesc.set.call(this, v);
    }
  });

  /* 2) innerHTML с src="phkey:..." — превью в карточках, корзине, избранном.
        Подменяем на заглушку + data-phkey ДО вставки в DOM, поэтому браузер
        никогда не видит phkey: и не пишет ERR_UNKNOWN_URL_SCHEME. */
  var ihDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  var RE_SRC = /src=(["'])phkey:([^"']+)\1/g;
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true,
    get: function () { return ihDesc.get.call(this); },
    set: function (html) {
      if (typeof html === 'string' && html.indexOf(PREFIX) >= 0) {
        html = html.replace(RE_SRC, function (m, q, key) {
          return 'src=' + q + BLANK + q + ' data-phkey="' + key + '"';
        });
      }
      ihDesc.set.call(this, html);
      fixWithin(this);
    }
  });

  /* 3) страховка: ловим img, появившиеся другими путями (createElement+append) */
  var moTimer = null;
  new MutationObserver(function () {
    if (moTimer) return;
    moTimer = setTimeout(function () { moTimer = null; fixWithin(document); }, 30);
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phkey', 'src'] });

  /* ---------- встраиваемся в отрисовку ---------- */
  var origRender = C.render;
  C.render = function () {
    var r = origRender.apply(this, arguments);
    warmCache();
    return r;
  };

  C.ph = {
    upload: uploadOne,
    getUrl: getUrl,
    migrate: migratePass,
    warm: warmCache,
    PREFIX: PREFIX
  };

  /* первый прогрев кэша после загрузки данных */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(warmCache, 300); });
  } else {
    setTimeout(warmCache, 300);
  }
})(window.CC);
