/* core.js — константы, состояние, утилиты, хранилище, доступ, тосты и undo.
   Фотографии без подписки хранятся только локально; при активной подписке
   calc/photos.js переносит их в облако РФ и заменяет base64 ключами phkey:,
   которые и попадают в серверную синхронизацию (сами изображения — нет).
   (для них будет отдельное хранилище в Object Storage).
   В демо-режиме любые записи отключены.
   Версия 15: синхронизация со статусом, повторами и защитой от затирания. */
window.CC = window.CC || {};
(function (C) {
  "use strict";
  C.API = window.CC_API || (window.SALE && window.SALE.api) || 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
  C.site = 'cargo-calc.ru';
  C.K = { rates:'cargo_rates', history:'cargo_history', settings:'cargo_settings', cargo:'cargo_companies',
          boxes:'cargo_boxes', currentBox:'cargo_current_box', favorites:'cargo_favorites',
          cart:'cargo_cart_v1', cartV2:'cargo_cart_v2', view:'cargo_view' };
  /* Ключи вне K, которые тоже нужно синхронизировать */
  C.SYNC_EXTRA = ['cargo_views', 'cargo_cart_views'];
  C.LEGACY_CART = ['cargo_cart_v1','cargo_ct_v1','cargo_cart','cargo_offers_v1','cargo_ct'];
  C.DAY = 864e5; C.TRIAL = 14;
  C.PHOTO_MAX = 6; C.PHOTO_PX = 420; C.PHOTO_Q = 0.6;
  var SYNC_MIN_GAP = 4000;      // не чаще раза в 4 секунды
  var SYNC_MAX_BYTES = 2200000; // запас до лимита шлюза 2,5 МБ

  C.S = { boxes:[], companies:[], settings:{}, favorites:[], history:[], cart:[],
          view:'boxes', boxId:null, q:'', status:'all', sort:'new', sel:{}, views:[], open:{},
          cartQ:'', cartSort:'name', cartFilter:'all', cartSel:{}, cartViews:[], demo:false };

  var UNDO = null, CART_UNDO = null, syncTimer = null;
  var syncBusy = false, syncAgain = false, syncRetry = 0, lastSent = 0, syncBlock = '';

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

  /* ---------- индикатор синхронизации ---------- */
  function chip(text, kind) {
    var c = C.U.$('ccSyncChip');
    if (!c) {
      c = document.createElement('div');
      c.id = 'ccSyncChip';
      c.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:120;padding:6px 11px;border-radius:20px;' +
        'font:600 11.5px/1.2 -apple-system,Segoe UI,Roboto,sans-serif;color:#fff;box-shadow:0 4px 14px rgba(20,18,12,.25);' +
        'cursor:pointer;max-width:240px';
      c.title = 'Состояние облачной синхронизации. Нажмите, чтобы повторить.';
      c.onclick = function () { if (syncBlock) { C.fx.toast(syncBlock); } else { C.store.flush(); } };
      document.body.appendChild(c);
    }
    c.textContent = text;
    c.style.background = kind === 'ok' ? '#3F6B4C' : kind === 'wait' ? '#C08A2E' : kind === 'off' ? '#6B675B' : '#B4503C';
  }
  C.syncChip = chip;

  /* ---------- сборка payload ---------- */
  function payload() {
    var data = {};
    Object.keys(C.K).forEach(function (k) {
      var r = localStorage.getItem(C.K[k]);
      if (r !== null) { try { data[C.K[k]] = JSON.parse(r); } catch (e) {} }
    });
    C.SYNC_EXTRA.forEach(function (k) {
      var r = localStorage.getItem(k);
      if (r !== null) { try { data[k] = JSON.parse(r); } catch (e) {} }
    });
    return data;
  }
  function isEmpty(p) {
    var n = 0;
    ['cargo_boxes','cargo_cart_v1','cargo_cart_v2','cargo_favorites','cargo_history'].forEach(function (k) {
      var v = p[k];
      if (Array.isArray(v)) n += v.length;
    });
    return n === 0;
  }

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

    /* отложенная отправка */
    sync: function () {
      if (C.S.demo || !C.auth.tok() || !C.auth.access()) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(function () { C.store.flush(); }, 900);
    },

    flush: function () {
      clearTimeout(syncTimer); syncTimer = null;
      if (C.S.demo || !C.auth.tok() || !C.auth.access()) return;
      if (syncBusy) { syncAgain = true; return; }

      var data = payload();
      if (!Object.keys(data).length) return;
      /* ЗАЩИТА: локально пусто — не отправляем, чтобы не затереть облако */
      if (isEmpty(data)) { chip('Облако: локально пусто, не отправлено', 'off'); return; }

      var body = JSON.stringify({ data: data }, function (key, val) { return key === 'photos' ? undefined : val; });
      if (body.length > SYNC_MAX_BYTES) {
        syncBlock = 'Данных слишком много для облака (' + Math.round(body.length / 1024) + ' КБ при лимите 2500 КБ). ' +
          'Локально всё сохранено. Обычно причина — очень много товаров; фото в облако пока не переносятся.';
        chip('Облако: превышен размер', 'bad');
        return;
      }

      var since = Date.now() - lastSent;
      if (since < SYNC_MIN_GAP) {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(function () { C.store.flush(); }, SYNC_MIN_GAP - since);
        return;
      }

      syncBusy = true;
      chip('Облако: сохраняю…', 'wait');
      fetch(C.API + '/data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + C.auth.tok() },
        body: body
      }).then(function (r) {
        if (r.status === 401) { syncBlock = 'Сессия истекла или вход выполнен на другом устройстве. Войдите заново.'; chip('Облако: войдите снова', 'bad'); return null; }
        if (r.status === 402) { syncBlock = 'Облачная синхронизация доступна при активной подписке.'; chip('Облако: только в подписке', 'off'); return null; }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (d) {
        if (!d) return;
        syncRetry = 0; syncBlock = ''; lastSent = Date.now();
        try { localStorage.setItem('cargo_sync_at', String(Date.now())); } catch (e) {}
        chip('Облако: синхронизировано', 'ok');
      }).catch(function (err) {
        syncRetry++;
        syncBlock = 'Не удалось отправить данные: ' + err.message + '. Повторю автоматически.';
        chip('Облако: нет связи, повторю', 'bad');
        var pause = Math.min(60000, 5000 * Math.pow(2, Math.min(syncRetry, 3)));
        setTimeout(function () { C.store.flush(); }, pause);
      }).then(function () {
        syncBusy = false;
        if (syncAgain) { syncAgain = false; C.store.sync(); }
      });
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

  /* доотправка при уходе со страницы и при возврате сети */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') C.store.flush();
  });
  window.addEventListener('pagehide', function () { C.store.flush(); });
  window.addEventListener('online', function () { C.store.flush(); });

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

  /* ---------- брендирование экспорта и копирования ---------- */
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
