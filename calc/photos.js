/* photos.js — облачные фото, чистая консоль, без петель.
   Браузер НИКОГДА не видит phkey: (перехват innerHTML и img.src).
   Загрузка байтов идёт ЧЕРЕЗ ФУНКЦИЮ (/photo/upload с data, либо перехват
   браузерного PUT в Object Storage → /photo/put), чтобы не зависеть от CORS
   браузер→S3. Чтение — presigned GET в <img> (CORS не требует).
   Миграция base64 → phkey: при загрузке, после persist и после render. */
(function (C) {
  "use strict";
  if (!C || !C.store) { console.warn('photos.js: core.js не загружен'); return; }

  var PREFIX = 'phkey:';
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var urlCache = {};
  var pending  = {};
  var inFlight = {};
  var migrating = false;

  function can() { return !C.S.demo && C.auth.tok() && C.auth.access(); }

  function blobToBase64(b){
    return new Promise(function(res,rej){
      if (typeof b === 'string') { res(b); return; }
      var fr = new FileReader();
      fr.onload = function(){ res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(b);
    });
  }
  var nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var u = new URL(url);
      if (method === 'PUT' && /(^|\.)storage\.yandexcloud\.net$/.test(u.hostname)) {
        var key = decodeURIComponent(u.pathname.replace(/^\//, ''));
        return blobToBase64(init && init.body).then(function (dataUrl) {
          return nativeFetch(C.API + '/photo/put', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + C.auth.tok() },
            body: JSON.stringify({ key: key, data: dataUrl })
          });
        });
      }
    } catch (e) {}
    return nativeFetch(input, init);
  };

  var origPersist = C.store.persist;
  C.store.persist = function () {
    var r = origPersist.apply(this, arguments);
    setTimeout(migratePass, 0);
    return r;
  };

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
    return nativeFetch(C.API + '/photo/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + C.auth.tok() },
      body: JSON.stringify({ name: 'p.jpg', data: dataUrl })
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
        return d.key;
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
            if (C.fx && C.fx.toast) C.fx.toast('Фото не загружено в облако: ' + e.message);
          }).then(function () { active--; i++; next(); });
        })(queue[i++]);
      }
    }
    next();
  }

  function getUrl(key) {
    var c = urlCache[key];
    if (c && c.exp > Date.now()) return Promise.resolve(c.url);
    if (pending[key]) return pending[key];
    if (!can()) return Promise.reject(new Error('нет доступа'));
    var p = nativeFetch(C.API + '/photo/read?key=' + encodeURIComponent(key), {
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

  var moTimer = null;
  new MutationObserver(function () {
    if (moTimer) return;
    moTimer = setTimeout(function () { moTimer = null; fixWithin(document); }, 60);
  }).observe(document.documentElement, { childList: true, subtree: true });

  var origRender = C.render;
  C.render = function () {
    var r = origRender.apply(this, arguments);
    setTimeout(migratePass, 0);
    return r;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { if (can()) setTimeout(migratePass, 500); });
  } else {
    if (can()) setTimeout(migratePass, 500);
  }

  C.ph = { upload: uploadOne, getUrl: getUrl, migrate: migratePass, PREFIX: PREFIX };
})(window.CC);
