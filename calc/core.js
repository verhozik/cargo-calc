/* core.js — константы, состояние, утилиты, хранилище, доступ, тосты и undo.
   Фотографии: сырые base64 НЕ уходят в /data (раздувают payload за лимит 2.2 МБ).
   calc/photos.js переносит их в Object Storage и заменяет ключами phkey:;
   в /data уходят только короткие ссылки phkey:, поэтому фото синхронизируются.
   В демо-режиме любые записи отключены.
   Текущая вкладка (view) сохраняется вместе с остальными данными.
   Брендирование экспорта и копирования — через C.brand.*
   Адрес API берётся из единой точки: config.js → window.CC_API.
   Версия 17: синхронизация phkey-ссылок без раздувания payload. */
window.CC = window.CC || {};
(function (C) {
  "use strict";
  C.API = window.CC_API || (window.SALE && window.SALE.api) || 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
  C.site = 'cargo-calc.ru';
  C.K = { rates:'cargo_rates', history:'cargo_history', settings:'cargo_settings', cargo:'cargo_companies',
          boxes:'cargo_boxes', currentBox:'cargo_current_box', favorites:'cargo_favorites',
          cart:'cargo_cart_v1', cartV2:'cargo_cart_v2', view:'cargo_view' };
  C.LEGACY_CART = ['cargo_cart_v1','cargo_ct_v1','cargo_cart','cargo_offers_v1','cargo_ct'];
  C.DAY = 864e5; C.TRIAL = 14;
  C.PHOTO_MAX = 6; C.PHOTO_PX = 420; C.PHOTO_Q = 0.6;

  C.S = { boxes:[], companies:[], settings:{}, favorites:[], history:[], cart:[],
          view:'boxes', boxId:null, q:'', status:'all', sort:'new', sel:{}, views:[], open:{},
          cartQ:'', cartSort:'name', cartFilter:'all', cartSel:{}, cartViews:[], demo:false };

  var UNDO = null, CART_UNDO = null, syncTimer = null;

  C.U = {
    $: function (id) { return document.getElementById(id); },
    N: function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); },
    fmt: function (n) { return (Math.round(C.U.N(n) * 100) / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
    read: function (k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } },
    write: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    hostOf: function (u) { try { return new URL(u).hostname.replace('www.', ''); } catch (e) { return ''; } },
    download: function (name, text, mime) {
      var b = new Blob([text], { type: mime || 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
    }
  };

  C.auth = {
    tok: function () { return localStorage.getItem('cargo_token'); },
    access: function () { return localStorage.getItem('cargo_access') === '1'; },
    trial: function () {
      var st = C.U.N(localStorage.getItem('cargo_demo_start'));
      if (!st || st > Date.now()) { st = Date.now(); localStorage.setItem('cargo_demo_start', String(st)); }
      var p = Math.floor((Date.now() - st) / C.DAY);
      return { left: Math.max(0, C.TRIAL - p), active: p < C.TRIAL };
    },
    locked: function () { return !C.auth.access() && !C.auth.trial().active; }
  };

  C.store = {
    persist: function () {
      if (C.S.demo) return;
      var S = C.S, w = C.U.write, K = C.K;
      w(K.boxes, S.boxes); w(K.cargo, S.companies); w(K.favorites, S.favorites);
      w(K.history, S.history); w(K.cart, S.cart); w(K.settings, S.settings);
      w('cargo_views', S.views); w('cargo_cart_views', S.cartViews);
      w(K.view, S.view);
      C.store.sync();
    },
    sync: function () {
      if (C.S.demo || !C.auth.tok() || !C.auth.access()) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(function () {
        var data = {};
        Object.keys(C.K).forEach(function (k) {
          var r = localStorage.getItem(C.K[k]);
          if (r !== null) { try { data[C.K[k]] = JSON.parse(r); } catch (e) {} }
        });
        // В /data уходят ТОЛЬКО ссылки phkey: (короткие). Сырые base64 не отправляем:
        // они мигрируют в Object Storage через photos.js и заменяются на phkey:,
        // после чего попадают в синхронизацию. Иначе payload > 2.2 МБ → 413 → ломается вся синхронизация.
        var body = JSON.stringify({ data: data }, function (key, val) {
          if (key === 'photos' && Array.isArray(val)) {
            return val.filter(function (s) { return typeof s === 'string' && s.indexOf('phkey:') === 0; });
          }
          return val;
        });
        fetch(C.API + '/data', { method:'PUT', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + C.auth.tok() }, body: body }).catch(function(){});
      }, 900);
    },
    load: function () {
      var S = C.S, r = C.U.read, K = C.K;
      S.boxes = r(K.boxes, []); if (!Array.isArray(S.boxes)) S.boxes = [];
      S.companies = r(K.cargo, []); if (!Array.isArray(S.companies)) S.companies = [];
      S.settings = r(K.settings, {});
      S.favorites = r(K.favorites, []); if (!Array.isArray(S.favorites)) S.favorites = [];
      S.history = r(K.history, []); if (!Array.isArray(S.history)) S.history = [];
      S.cart = C.E.migrateCart();
      S.views = r('cargo_views', []); if (!Array.isArray(S.views)) S.views = [];
      S.cartViews = r('cargo_cart_views', []); if (!Array.isArray(S.cartViews)) S.cartViews = [];
      S.boxId = r(K.currentBox, null);
      S.view = r(K.view, 'boxes');
    }
  };

  C.fx = {
    toast: function (msg, undo) {
      var t = document.createElement('div'); t.className = 'toast';
      t.innerHTML = '<span>' + C.U.esc(msg) + '</span>';
      if (undo) { var b = document.createElement('button'); b.textContent = 'Отменить'; b.onclick = function () { undo(); t.remove(); }; t.appendChild(b); }
      C.U.$('toasts').appendChild(t);
      setTimeout(function () { if (t.parentNode) t.remove(); }, 7000);
    },
    snap: function () { UNDO = JSON.stringify(C.S.boxes); },
    undo: function () { if (UNDO === null) return; C.S.boxes = JSON.parse(UNDO); UNDO = null; C.store.persist(); C.render(); C.fx.toast('Действие отменено'); },
    cartSnap: function () { CART_UNDO = JSON.stringify(C.S.cart); },
    cartUndo: function () { if (CART_UNDO === null) return; C.S.cart = JSON.parse(CART_UNDO); CART_UNDO = null; C.store.persist(); C.render(); C.fx.toast('Корзина восстановлена'); }
  };

  C.theme = function () {
    document.body.classList.toggle('dark', !!C.S.settings.dark);
    document.body.classList.toggle('compact', !!C.S.settings.compact);
    var b = C.U.$('themeBtn'); if (b) b.textContent = C.S.settings.dark ? 'Светлая тема' : 'Тёмная тема';
  };

  /* ---------- брендирование экспорта и копирования ----------
     - В подписке: ненавязчивая подпись с сайтом
     - В демо / на бесплатном тарифе: с намёком на подписку
     - В JSON-бэкап подпись сайта НЕ попадает (сломает импорт);
       метку владельца _ownerEmail добавляет guard.js при выгрузке */
  C.brand = {
    line: function () {
      var paid = C.auth.access();
      return paid
        ? 'Карго Калькулятор · ' + C.site
        : 'Карго Калькулятор · ' + C.site + ' · оформите подписку для полного доступа';
    },
    textFooter: function () {
      var paid = C.auth.access();
      var base = '\n\n—\nКарго Калькулятор · ' + C.site;
      if (!paid) base += '\nОформите подписку для полного доступа: экспорт, синхронизация и безлимит коробок.';
      return base;
    },
    csvHeader: function () {
      var paid = C.auth.access();
      var line1 = 'Карго Калькулятор · ' + C.site;
      var line2 = paid ? 'Подписка активна' : 'Оформите подписку для полного доступа';
      return '"' + line1 + '"\n"' + line2 + '"\n';
    },
    htmlHeader: function () {
      var paid = C.auth.access();
      return '<div style="grid-column:1/-1;border-bottom:2px solid #000;padding-bottom:4mm;margin-bottom:4mm;display:flex;justify-content:space-between;align-items:baseline">'
        + '<b style="font-size:16px">Карго Калькулятор</b>'
        + '<span style="font-size:11px">' + C.site + (paid ? '' : ' · подписка') + '</span>'
        + '</div>';
    }
  };
})(window.CC);
