/* guard.js v3 — привязка данных к аккаунту, защиты облака, политика паролей.
   1) JSON-экспорт получает _ownerEmail/_exportDate/_site.
   2) Импорт/восстановление чужого помеченного файла блокируется.
   3) PUT /data: чужой payload, пустой payload и перегруз блокируются
      на страницах без calc/sync.js; свой payload помечается владельцем.
   4) GET /data: чужое облако не отдаётся странице.
   5) POST /auth/register и /auth/change-password: пароль минимум 8 символов,
      буква и цифра (клиентская политика; серверная — в docs/backend-hardening.md).
   Адрес берётся из window.CC_API (config.js), литералов здесь нет. */
(function () {
  "use strict";
  var DATA_KEYS = ['cargo_boxes', 'cargo_cart_v1', 'cargo_cart_v2', 'cargo_favorites', 'cargo_history', 'cargo_companies', 'cargo_rates', 'cargo_current_box', 'cargo_view', 'cargo_views', 'cargo_cart_views'];
  var MAX_BYTES = 2200000;
  var NativeBlob = window.Blob, nativeParse = JSON.parse, nativeSet = Storage.prototype.setItem, nativeFetch = window.fetch;
  var pending = null, TTL = 15000;

  function api() { return window.CC_API || (window.SALE && window.SALE.api) || ''; }
  function owner() { try { return (localStorage.getItem('cargo_email') || '').trim().toLowerCase(); } catch (e) { return ''; } }
  function toast(msg) {
    if (window.CC && CC.fx && CC.fx.toast) { CC.fx.toast(msg); return; }
    var h = document.getElementById('toasts');
    if (!h) { h = document.createElement('div'); h.id = 'toasts'; h.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:700;display:flex;flex-direction:column;gap:6px;align-items:flex-end'; document.body.appendChild(h); }
    var t = document.createElement('div');
    t.style.cssText = 'background:#26251F;color:#F2F0E9;padding:8px 12px;border-left:3px solid #C08A2E;border-radius:3px;font:600 12px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;max-width:340px';
    t.textContent = msg; h.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, 6500);
  }
  function fresh() { return pending && (Date.now() - pending.at) < TTL; }
  function isBackup(o) { return o && typeof o === 'object' && !Array.isArray(o) && (o.cargo_boxes || o.boxes) && o._ownerEmail !== undefined; }
  function isEmptyData(d) {
    var n = 0;
    ['cargo_boxes', 'cargo_cart_v1', 'cargo_cart_v2', 'cargo_favorites', 'cargo_history'].forEach(function (k) { if (Array.isArray(d[k])) n += d[k].length; });
    return n === 0;
  }
  function jsonResp(obj, status) { return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } }); }
  function strongPass(p) { return typeof p === 'string' && p.length >= 8 && /[A-Za-zА-Яа-я]/.test(p) && /\d/.test(p); }

  JSON.parse = function (text, rev) {
    var r = nativeParse.call(JSON, text, rev);
    try { if (isBackup(r)) pending = { owner: String(r._ownerEmail || '').trim().toLowerCase(), at: Date.now() }; } catch (e) {}
    return r;
  };

  window.Blob = function (parts, opts) {
    try {
      var type = (opts && opts.type) || '';
      if (type.indexOf('json') >= 0 && parts && parts.length && typeof parts[0] === 'string' && parts[0].indexOf('"cargo_boxes"') >= 0) {
        var o = nativeParse.call(JSON, parts[0]);
        if (o && typeof o === 'object' && !Array.isArray(o)) {
          o._ownerEmail = owner(); o._exportDate = new Date().toISOString(); o._site = 'cargo-calc.ru';
          parts = [JSON.stringify(o, null, 2)].concat(Array.prototype.slice.call(parts, 1));
        }
      }
    } catch (e) {}
    return new NativeBlob(parts, opts);
  };
  window.Blob.prototype = NativeBlob.prototype;

  Storage.prototype.setItem = function (k, v) {
    if (DATA_KEYS.indexOf(k) >= 0 && fresh()) {
      var em = owner();
      if (pending.owner && em && pending.owner !== em) {
        toast('Файл помечен аккаунтом ' + pending.owner + '. Под аккаунтом ' + em + ' он не загружается.');
        throw new Error('Чужой аккаунт: файл помечен ' + pending.owner);
      }
      if (!pending.owner || pending.owner === em) pending = null;
    }
    return nativeSet.call(this, k, v);
  };

  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var base = api();
      var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (base && url.indexOf(base) === 0) {
        if (method === 'POST' && (url.indexOf('/auth/register') >= 0 || url.indexOf('/auth/change-password') >= 0) && init && typeof init.body === 'string') {
          var ab = nativeParse.call(JSON, init.body);
          var pw = ab && (ab.password !== undefined ? ab.password : ab.newPass);
          if (!strongPass(pw)) {
            toast('Пароль: минимум 8 символов, хотя бы одна буква и одна цифра.');
            return Promise.resolve(jsonResp({ error: 'Пароль: минимум 8 символов, буква и цифра' }, 400));
          }
        }
        if (url.indexOf('/data') >= 0) {
          if (method === 'PUT' && init && typeof init.body === 'string') {
            var b = nativeParse.call(JSON, init.body);
            if (b && b.data && typeof b.data === 'object') {
              var fo = String(b.data._ownerEmail || '').trim().toLowerCase(), em = owner();
              if (fo && em && fo !== em) {
                toast('Нельзя отправить в облако данные аккаунта ' + fo + ' под аккаунтом ' + em + '.');
                return Promise.resolve(jsonResp({ error: 'Файл принадлежит другому аккаунту (' + fo + ')' }, 403));
              }
              var hasSyncModule = window.CC && CC.syncReady;
              if (!hasSyncModule && isEmptyData(b.data) && !b.data._forceEmpty) {
                toast('Локально пусто: не отправляю пустоту в облако, чтобы не затереть данные. Подтвердите очистку в калькуляторе.');
                return Promise.resolve(jsonResp({ error: 'Пустой payload заблокирован защитой облака' }, 409));
              }
              if (init.body.length > MAX_BYTES) {
                toast('Данных слишком много для облака (' + Math.round(init.body.length / 1024) + ' КБ при лимите 2500 КБ). Локально всё сохранено.');
                return Promise.resolve(jsonResp({ error: 'Превышен размер payload облака' }, 413));
              }
              if (em) { b.data._ownerEmail = em; b.data._exportDate = new Date().toISOString(); }
              init = Object.assign({}, init, { body: JSON.stringify(b) });
            }
          }
          if (method === 'GET') {
            return nativeFetch.call(window, input, init).then(function (resp) {
              try {
                if ((resp.headers.get('content-type') || '').indexOf('json') >= 0) {
                  return resp.clone().json().then(function (j) {
                    var fo = j && j.data && String(j.data._ownerEmail || '').trim().toLowerCase(), em = owner();
                    if (fo && em && fo !== em) {
                      toast('В облаке данные аккаунта ' + fo + '. Под аккаунтом ' + em + ' они не загружаются.');
                      return jsonResp({ data: null, foreign: true, updatedAt: j.updatedAt });
                    }
                    return resp;
                  }).catch(function () { return resp; });
                }
              } catch (e) {}
              return resp;
            });
          }
        }
      }
    } catch (e) {}
    return nativeFetch.call(window, input, init);
  };

  window.Guard = { owner: owner, api: api, strongPass: strongPass };
})();
