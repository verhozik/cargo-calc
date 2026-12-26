/* photos.js — облачные фото, чистая консоль, без петель.
   Перехватывает вставку HTML и присваивание img.src, чтобы браузер НИКОГДА
   не видел phkey: (иначе ERR_UNKNOWN_URL_SCHEME). Реальные адреса подставляются
   в фоне из Object Storage, по одному запросу на ключ (дедуп промисов).
   Подключается ПОСЛЕ calc/backup.js. Без подписки не активен.
   Миграция base64 → phkey: запускается при загрузке страницы, после каждого
   persist и после каждого render; при сбое показывает тост с причиной. */
(function (C) {
  "use strict";
  if (!C || !C.store) { console.warn('photos.js: core.js не загружен'); return; }

  var PREFIX = 'phkey:';
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var urlCache = {};    // key -> {url, exp}
  var pending  = {};    // key -> Promise (дедуп: один сетевой запрос на ключ)
  var inFlight = {};    // dataURL -> true (защита от повторной миграции)
  var migrating = false;

  function can() { return !C.S.demo && C.auth.tok() && C.auth.access(); }

  /* После каждого persist планируем миграцию base64 → phkey,
     чтобы фото ушли в облако даже если render не вызывался. */
  var origPersist = C.store.persist;
  C.store.persist = function () {
    var r = origPersist.apply(this, arguments);
    setTimeout(migratePass, 0);
    return r;
  };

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

  /* ---------- перенос старых base64 в облако (очередь по 2) ---------- */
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
            if (C.fx && C.fx.toast) C.fx.toast('Фото не загружено в облако: ' + e.message);
          }).then(function () { active--; i++; next(); });
        })(queue[i++]);
      }
    }
    next();
  }

  /* ---------- реальный URL по ключу: ОДИН запрос на ключ, дедуп промисов ---------- */
  function getUrl(key) {
    var c = urlCache[key];
    if (c && c.exp > Date.now()) return Promise.resolve(c.url);
    if (pending[key]) return pending[key];
    if (!can()) return Promise.reject(new Error('нет доступа'));
    var p = fetch(C.API + '/photo/read?key=' + encodeURIComponent(key), {
      headers: { 'Authorization': 'Bearer ' + C.auth.tok() }
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
        urlCache[key] = { url: d.url, exp: Date.now() + 50 * 60000 };
        delete pending[key];
        return d.url;
      });
    }).catch(function (e) {
      delete pending[key];
      throw e;
    });
    pending[key] = p;
    return p;
  }

  /* ---------- подмена реального URL на элемент ---------- */
  function resolveImg(img, key) {
    img.setAttribute('data-phkey', key);
    img.src = BLANK;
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
      if (c && c.exp > Date.now()) { if (img.src !== c.url) img.src = c.url; }
      else if (!pending[key]) { resolveImg(img, key); }
    }
  }

  /* ================= ПЕРЕХВАТЫ ================= */
  /* 1) img.src = "phkey:..." — программные присваивания */
  var srcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true,
    enumerable: srcDesc.enumerable,
    get: function () { return srcDesc.get.call(this); },
    set: function (v) {
      if (typeof v === 'string' && v.indexOf(PREFIX) === 0) { resolveImg(this, v.slice(PREFIX.length)); return; }
      srcDesc.set.call(this, v);
    }
  });

  /* 2) innerHTML с src="phkey:..." — подмена на заглушку + data-phkey ДО вставки. */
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

  /* 3) страховка по ДОБАВЛЕНИЮ узлов (не по атрибутам src — иначе петля). */
  var moTimer = null;
  new MutationObserver(function () {
    if (moTimer) return;
    moTimer = setTimeout(function () { moTimer = null; fixWithin(document); }, 60);
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- встраиваемся в отрисовку: миграция после render ---------- */
  var origRender = C.render;
  C.render = function () {
    var r = origRender.apply(this, arguments);
    setTimeout(migratePass, 0);
    return r;
  };

  /* ---------- миграция при загрузке страницы ---------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { if (can()) setTimeout(migratePass, 500); });
  } else {
    if (can()) setTimeout(migratePass, 500);
  }

  C.ph = { upload: uploadOne, getUrl: getUrl, migrate: migratePass, PREFIX: PREFIX };
})(window.CC);
