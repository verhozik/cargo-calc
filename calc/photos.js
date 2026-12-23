/* photos.js — облачные фотографии.
   Автоматически переносит base64-фото в Object Storage и показывает их по ключу.
   Подключается ПОСЛЕ calc/backup.js. Без подписки не активен. */
(function (C) {
  "use strict";
  if (!C || !C.store) { console.warn('photos.js: core.js не загружен'); return; }

  var PREFIX = 'phkey:';
  var urlCache = {};
  var inFlight = {};
  var migrating = false;

  function can() { return !C.S.demo && C.auth.tok() && C.auth.access(); }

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
          }).then(function () {
            active--; i++; next();
          });
        })(queue[i++]);
      }
    }
    next();
  }

  /* Получить URL по ключу (возвращает Promise<string>) */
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

  function showUrl(img, key) {
    getUrl(key).then(function (u) { img.src = u; })
      .catch(function () {
        img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="%23E0DBCC"/><path d="M18 38l8-10 6 7 4-5 8 8z" fill="%239B9689"/></svg>';
        img.title = 'Фото в облаке недоступно (нужна подписка или сеть)';
      });
  }

  function displayPass() {
    document.querySelectorAll('img').forEach(function (img) {
      var s = img.getAttribute('src') || '';
      if (s.indexOf(PREFIX) === 0) showUrl(img, s.slice(PREFIX.length));
    });
  }

  var origRender = C.render;
  C.render = function () {
    var r = origRender.apply(this, arguments);
    setTimeout(function () { displayPass(); migratePass(); }, 0);
    return r;
  };
  setInterval(displayPass, 12000);
  setInterval(migratePass, 30000);

  /* Экспорт API */
  C.ph = {
    upload: uploadOne,
    getUrl: getUrl,
    migrate: migratePass,
    PREFIX: PREFIX
  };
     /* мгновенная починка картинок: ловим появление img с phkey: в DOM */
  var moTimer = null;
  new MutationObserver(function () {
    if (moTimer) return;
    moTimer = setTimeout(function () { moTimer = null; displayPass(); }, 30);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
})(window.CC);
