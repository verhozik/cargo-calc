/* mobile.js — мобильный слой: установка как приложение, нижняя навигация,
   жест «потянуть вниз», долгое нажатие на карточке, офлайн-подсказки. */
(function () {
  "use strict";
  var COARSE = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var deferred = null;

  function narrow() { return window.innerWidth <= 860; }
  function $(s) { return document.querySelector(s); }
  function mtoast(msg) {
    var host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; document.body.appendChild(host); }
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    host.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, 4500);
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }

  /* ---------- стили ---------- */
  var st = document.createElement('style');
  st.id = 'mobCss';
  st.textContent = [
    ':root{--mbar-h:58px}',
    'body.has-mbar{padding-bottom:calc(var(--mbar-h) + env(safe-area-inset-bottom))}',
    '#mbar{position:fixed;left:0;right:0;bottom:0;z-index:400;display:none;grid-template-columns:repeat(4,1fr);background:rgba(251,250,246,.94);backdrop-filter:blur(10px);border-top:1px solid var(--line,#E0DBCC);padding:5px 4px calc(5px + env(safe-area-inset-bottom))}',
    'body.dark #mbar{background:rgba(28,33,29,.94)}',
    'body.has-mbar #mbar{display:grid}',
    '#mbar button{display:flex;flex-direction:column;align-items:center;gap:3px;border:none;background:none;color:var(--ink2,#6B675B);font:600 10.5px/1.2 inherit;padding:6px 2px;min-height:46px;position:relative}',
    '#mbar button.on{color:var(--green-d,#2F5239)}',
    '#mbar button.on::before{content:"";position:absolute;top:0;left:24%;right:24%;height:2px;background:var(--grad,linear-gradient(112deg,#3F6B4C,#C08A2E))}',
    '#mbar .cnt{position:absolute;top:5px;right:calc(50% - 21px);min-width:15px;height:15px;border-radius:8px;background:var(--amber,#C08A2E);color:#241C08;font:700 9px/15px inherit;text-align:center;padding:0 3px}',
    '#mbar svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '#installPill{position:fixed;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:410;display:none;align-items:center;gap:7px;border:1px solid var(--green,#3F6B4C);background:var(--card,#fff);color:var(--green-d,#2F5239);border-radius:999px;padding:9px 14px;font:700 12.5px/1.2 inherit;box-shadow:0 6px 18px rgba(38,37,31,.16)}',
    'body.has-mbar #installPill{bottom:calc(var(--mbar-h) + env(safe-area-inset-bottom) + 10px)}',
    '#installPill.on{display:inline-flex}',
    '#msheet{position:fixed;inset:0;z-index:430;display:none;align-items:flex-end;justify-content:center;background:var(--scrim,rgba(28,26,20,.55))}',
    '#msheet.on{display:flex}',
    '#msheet .panel{width:min(560px,100%);background:var(--card,#fff);border:1px solid var(--line2,#CFC8B4);border-bottom:none;border-radius:14px 14px 0 0;padding:10px 12px calc(14px + env(safe-area-inset-bottom));max-height:78vh;overflow:auto}',
    '#msheet .grab{width:42px;height:4px;border-radius:2px;background:var(--line2,#CFC8B4);margin:0 auto 8px}',
    '#msheet h4{margin:2px 0 8px;font:700 13px/1.3 inherit;color:var(--green-d,#2F5239)}',
    '#msheet button.row{display:flex;align-items:center;gap:9px;width:100%;border:none;background:none;color:var(--ink,#26251F);font:600 14px/1.3 inherit;padding:12px 8px;border-radius:8px;text-align:left;min-height:46px}',
    '#msheet button.row:hover{background:var(--green-s,#E4EDE5)}',
    '#msheet button.row.dgr{color:var(--clay,#B4503C)}',
    '#msheet .txt{font-size:13px;color:var(--ink2,#6B675B);padding:6px 8px;line-height:1.55}',
    '#pull{position:fixed;top:calc(var(--nav-h,56px) + 6px);left:50%;transform:translateX(-50%);z-index:420;display:none;align-items:center;gap:8px;background:var(--card,#fff);border:1px solid var(--line,#E0DBCC);border-radius:999px;padding:7px 14px;font:600 12px/1.2 inherit;color:var(--ink2,#6B675B);box-shadow:0 4px 14px rgba(38,37,31,.10)}',
    '#pull.on{display:flex}',
    '#pull .spin{width:14px;height:14px;border:2px solid var(--line2,#CFC8B4);border-top-color:var(--green,#3F6B4C);border-radius:50%;animation:mspin .8s linear infinite}',
    '@keyframes mspin{to{transform:rotate(360deg)}}',
    '@media(max-width:860px){',
    'body.has-mbar .side{display:none}',
    'body.has-mbar .shell{grid-template-columns:1fr}',
    '.subnav{position:sticky;top:var(--nav-h,56px);z-index:35;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;background:var(--bg,#F2F0E9);padding:6px 2px}',
    '.subnav::-webkit-scrollbar{display:none}',
    '.prefsbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}',
    '.prefsbar::-webkit-scrollbar{display:none}',
    '.pb-item{flex:0 0 auto}',
    '.hero .sp{width:100%;justify-content:flex-start}',
    '}',
    '@media print{#mbar,#installPill,#msheet,#pull{display:none!important}}'
  ].join('\n');
  document.head.appendChild(st);

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!sessionStorage.getItem('swReloaded')) { sessionStorage.setItem('swReloaded', '1'); location.reload(); }
    });
  }

  /* ---------- нижняя шторка ---------- */
  var sheetEl = null;
  function closeSheet() { if (sheetEl) { sheetEl.classList.remove('on'); sheetEl = null; } }
  function openSheet(title, rows) {
    closeSheet();
    sheetEl = document.createElement('div'); sheetEl.id = 'msheet';
    var p = document.createElement('div'); p.className = 'panel';
    p.innerHTML = '<div class="grab"></div><h4>' + title + '</h4>';
    rows.forEach(function (r) {
      if (r.text) { var d = document.createElement('div'); d.className = 'txt'; d.innerHTML = r.text; p.appendChild(d); return; }
      var b = document.createElement('button'); b.type = 'button'; b.className = 'row' + (r.dgr ? ' dgr' : '');
      b.innerHTML = (r.icon || '') + '<span>' + r.label + '</span>';
      b.onclick = function () { closeSheet(); if (r.onclick) r.onclick(); };
      p.appendChild(b);
    });
    sheetEl.appendChild(p);
    sheetEl.addEventListener('click', function (e) { if (e.target === sheetEl) closeSheet(); });
    document.body.appendChild(sheetEl);
    requestAnimationFrame(function () { sheetEl.classList.add('on'); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  /* ---------- установка как приложение ---------- */
  var pill = document.createElement('button');
  pill.id = 'installPill'; pill.type = 'button';
  pill.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11M7 10l5 5 5-5M4 20h16"/></svg>Установить приложение';
  document.body.appendChild(pill);
  function showPill() { if (!standalone) pill.classList.add('on'); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; showPill(); });
  window.addEventListener('appinstalled', function () { pill.classList.remove('on'); deferred = null; mtoast('Приложение установлено'); });
  pill.onclick = function () {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function (r) { if (r && r.outcome === 'accepted') pill.classList.remove('on'); deferred = null; });
      return;
    }
    if (IOS) {
      openSheet('Установить на iPhone', [
        { text: '1. Нажмите кнопку «Поделиться» в Safari (квадрат со стрелкой вверх).<br>2. Выберите «На экран «Домой»».<br>3. Нажмите «Добавить» — значок появится на экране, сайт будет открываться как приложение без адресной строки.' },
        { label: 'Понятно', onclick: function () {} }
      ]);
      return;
    }
    mtoast('Меню браузера → «Установить приложение» или «Добавить на главный экран»');
  };
  if (IOS && !standalone) showPill();

  /* ---------- офлайн ---------- */
  window.addEventListener('offline', function () { mtoast('Нет сети: работаем с данными на устройстве'); });
  window.addEventListener('online', function () { mtoast('Сеть появилась: синхронизация доступна'); });

  /* ---------- ярлыки manifest (#cart и т.п.) ---------- */
  function hashRoute() {
    var h = location.hash.replace('#', '');
    if (!h || !window.CC || !CC.S) return;
    var map = { cart: 'cart', boxes: 'boxes', goods: 'goods', analytics: 'analytics', history: 'history', fav: 'fav', settings: 'settings', cargo: 'cargo' };
    if (map[h]) { CC.S.view = map[h]; CC.store.persist(); CC.render(); history.replaceState(null, '', location.pathname); }
  }

  /* ---------- нижняя навигация калькулятора ---------- */
  var IC = {
    box: '<svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M20 12l-8 8-9-9V4h7l10 8z"/><circle cx="7.5" cy="7.5" r="1"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 12h11.2L21 8H6"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17.5" cy="19.5" r="1.5"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>'
  };
  var bar = null;
  function buildBar() {
    if (bar || !window.CC || !CC.S) return;
    bar = document.createElement('nav'); bar.id = 'mbar'; bar.setAttribute('aria-label', 'Навигация');
    [['boxes', 'Коробки', IC.box], ['goods', 'Товар', IC.tag], ['cart', 'Корзина', IC.cart], ['more', 'Ещё', IC.dots]].forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-mv', t[0]);
      b.innerHTML = t[2] + '<span>' + t[1] + '</span>';
      if (t[0] === 'boxes') b.innerHTML = t[2] + '<span class="cnt" data-cnt="boxes" style="display:none">0</span><span>Коробки</span>';
      if (t[0] === 'cart') b.innerHTML = t[2] + '<span class="cnt" data-cnt="cart" style="display:none">0</span><span>Корзина</span>';
      b.onclick = function () {
        if (t[0] === 'more') { moreSheet(); return; }
        CC.S.view = t[0]; CC.store.persist(); CC.render();
      };
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    updateBar();
  }
  function moreSheet() {
    var rows = [
      { label: 'Аналитика', onclick: function () { CC.S.view = 'analytics'; CC.store.persist(); CC.render(); } },
      { label: 'История', onclick: function () { CC.S.view = 'history'; CC.store.persist(); CC.render(); } },
      { label: 'Избранное', onclick: function () { CC.S.view = 'fav'; CC.store.persist(); CC.render(); } },
      { label: 'Карго-компании', onclick: function () { CC.S.view = 'cargo'; CC.store.persist(); CC.render(); } },
      { label: 'Настройки', onclick: function () { CC.S.view = 'settings'; CC.store.persist(); CC.render(); } },
      { label: (document.body.classList.contains('dark') ? 'Светлая тема' : 'Тёмная тема'), onclick: function () { var b = document.getElementById('themeBtn'); if (b) b.click(); } },
      { label: 'Личный кабинет', onclick: function () { location.href = 'account.html'; } },
      { label: 'Главная', onclick: function () { location.href = 'index.html'; } }
    ];
    openSheet('Ещё', rows);
  }
  function updateBar() {
    if (!bar || !window.CC || !CC.S) return;
    bar.querySelectorAll('[data-mv]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-mv') === CC.S.view);
    });
    var cb = document.getElementById('cntBoxes'), cc = document.getElementById('cntCart');
    var nb = bar.querySelector('[data-cnt="boxes"]'), nc = bar.querySelector('[data-cnt="cart"]');
    if (nb && cb) { var v = parseInt(cb.textContent, 10) || 0; nb.textContent = v; nb.style.display = v ? '' : 'none'; }
    if (nc && cc) { var w = parseInt(cc.textContent, 10) || 0; nc.textContent = w; nc.style.display = w ? '' : 'none'; }
  }
  function syncBodyClass() {
    document.body.classList.toggle('has-mbar', !!bar && (narrow() || COARSE));
  }
  window.addEventListener('resize', syncBodyClass);

  /* ---------- долгое нажатие на карточке корзины ---------- */
  var lpTimer = null, lpTarget = null;
  document.addEventListener('touchstart', function (e) {
    var card = e.target.closest && e.target.closest('.cc-card');
    if (!card) return;
    lpTarget = card;
    lpTimer = setTimeout(function () { buzz(12); cardActions(card); lpTimer = null; }, 450);
  }, { passive: true });
  ['touchmove', 'touchend', 'touchcancel'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }, { passive: true });
  });
  document.addEventListener('contextmenu', function (e) {
    if (e.target.closest && e.target.closest('.cc-card')) e.preventDefault();
  });
  function cardActions(card) {
    if (!window.CC || !CC.CT) return;
    var id = card.getAttribute('data-item');
    var it = CC.CT.getItem(id); if (!it) return;
    var rows = [];
    CC.CT.getLists().forEach(function (l) {
      if (l.id === it.list) return;
      rows.push({ label: 'Переместить в «' + l.name + '»', onclick: function () {
        CC.CT.moveItemToList(id, l.id); CC.render(); mtoast('Перемещено в «' + l.name + '»');
      } });
    });
    rows.push({ label: 'Дублировать товар', onclick: function () {
      CC.CT.addItem({ name: it.name + ' (копия)', qty: it.qty, weightTotal: it.weightTotal, priceCNY: it.priceCNY, priceRUB: it.priceRUB, note: it.note, marketplaceUrl: it.marketplaceUrl, photos: (it.photos || []).slice(), tags: (it.tags || []).slice(), offers: JSON.parse(JSON.stringify(it.offers || [])), list: it.list, group: it.group });
      CC.render(); mtoast('Товар продублирован');
    } });
    rows.push({ label: 'Удалить товар', dgr: true, onclick: function () {
      var snap = JSON.parse(JSON.stringify(CC.S.cartV2.items));
      CC.CT.removeItem(id); CC.render();
      mtoast('Товар удалён');
      setTimeout(function () {}, 0);
      var undo = function () { CC.S.cartV2.items = snap; CC.CT.save(); CC.render(); };
      var host = document.getElementById('toasts');
      var t = host && host.lastElementChild;
      if (t) { var b = document.createElement('button'); b.textContent = 'Отменить'; b.onclick = function () { undo(); t.remove(); }; t.appendChild(b); }
    } });
    openSheet(it.name || 'Товар', rows);
  }

  /* ---------- потянуть вниз ---------- */
  var pull = document.createElement('div'); pull.id = 'pull';
  pull.innerHTML = '<span class="spin"></span><span id="pullTxt">Тяните вниз для обновления</span>';
  document.body.appendChild(pull);
  var py0 = null, pdy = 0, pready = false;
  document.addEventListener('touchstart', function (e) {
    if (window.scrollY > 1) return;
    if (e.target.closest && e.target.closest('input,textarea,select,.tblwrap,.cc-olist,#mbar,#msheet,.modal')) return;
    py0 = e.touches[0].clientY; pdy = 0; pready = false;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (py0 === null) return;
    pdy = e.touches[0].clientY - py0;
    if (pdy > 8 && window.scrollY <= 0) {
      e.preventDefault();
      pull.classList.add('on');
      pready = pdy > 70;
      document.getElementById('pullTxt').textContent = pready ? 'Отпустите для обновления' : 'Тяните вниз для обновления';
    }
  }, { passive: false });
  document.addEventListener('touchend', function () {
    if (py0 === null) return;
    py0 = null;
    pull.classList.remove('on');
    if (pready) doRefresh();
    pready = false; pdy = 0;
  }, { passive: true });
  function doRefresh() {
    buzz(10);
    if (window.CC && CC.render) { CC.render(); mtoast('Обновлено'); }
    var sr = document.getElementById('subRefresh'); if (sr) sr.click();
    var dr = document.getElementById('dRefresh'); if (dr) dr.click();
  }

  /* ---------- запуск ---------- */
  function boot() {
    hashRoute();
    if (window.CC && CC.S && document.querySelector('.shell')) {
      buildBar(); syncBodyClass();
      if (CC.render && !CC.__mobWrap) {
        CC.__mobWrap = 1;
        var orig = CC.render;
        CC.render = function () { var r = orig.apply(this, arguments); setTimeout(updateBar, 0); return r; };
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
