/* app-shell.js — мобильная и PWA-оболочка Карго Калькулятора.
   Нижняя навигация, нижние шторки, карточки таблиц на телефоне,
   установка приложения, офлайн-индикатор, обновление одной кнопкой.
   Подключается одной строкой перед </body>; далее внедряется через sw.js. */
(function () {
  "use strict";
  if (window.__ccShell) return;
  window.__ccShell = true;

  var MQ = window.matchMedia('(max-width:860px)');
  var MQS = window.matchMedia('(max-width:640px)');
  var STANDALONE = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (PAGE === '') PAGE = 'index.html';
  var deferredPrompt = null;
  var refreshing = false;

  function ic(n, s) {
    s = s || 18;
    var P = {
      box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/>',
      calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>',
      cart: '<path d="M3 4h2l2.4 12h11.2L21 8H6"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17.5" cy="19.5" r="1.5"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
      user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/>',
      home: '<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z"/>',
      tag: '<path d="M20 12l-8 8-9-9V4h7l10 8z"/><circle cx="7.5" cy="7.5" r="1"/>',
      shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
      help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.7.3-.9.8-.9 1.7M12 17h.01"/>',
      down: '<path d="M12 4v11M6 11l6 6 6-6M4 20h16"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
      wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19h.01"/>',
      wifioff: '<path d="M2 9a15 15 0 0 1 6-3.5M12 5c3.5 0 7 1.4 10 4M5.5 12.5a10 10 0 0 1 4-2.4M12 10c2.5 0 4.8 1 6.5 2.5M9 16a5 5 0 0 1 6 0M12 19h.01M3 3l18 18"/>',
      share: '<path d="M12 3v12M8 7l4-4 4 4M5 12v8h14v-8"/>'
    }[n] || '';
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P + '</svg>';
  }

  /* ---------- стили оболочки ---------- */
  var st = document.createElement('style');
  st.id = 'ccShellCss';
  st.textContent = [
    ':root{--cc-bnav-h:58px}',
    'body{-webkit-tap-highlight-color:transparent}',
    'body.cc-has-bnav{padding-bottom:calc(var(--cc-bnav-h) + env(safe-area-inset-bottom) + 12px)}',
    'body.cc-standalone #cnv{padding-top:env(safe-area-inset-top);height:calc(var(--nav-h,56px) + env(safe-area-inset-top))}',
    'body.cc-standalone{padding-top:calc(var(--nav-h,56px) + env(safe-area-inset-top) + 12px)}',
    '.cc-bnav{position:fixed;left:0;right:0;bottom:0;z-index:480;display:none;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--surface,#FBFAF6);border-top:1px solid var(--line2,#CFC8B4);padding:4px 4px calc(4px + env(safe-area-inset-bottom));box-shadow:0 -4px 18px rgba(38,37,31,.10)}',
    'body.cc-has-bnav .cc-bnav{display:grid}',
    '.cc-bnav button,.cc-bnav a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:none;background:none;color:var(--ink2,#6B675B);font:600 10px/1.2 inherit;padding:6px 2px;min-height:46px;border-radius:8px;text-decoration:none;cursor:pointer;transition:color .12s,background .12s}',
    '.cc-bnav button:active,.cc-bnav a:active{background:var(--green-s,#E4EDE5);transform:scale(.96)}',
    '.cc-bnav .on{color:var(--green-d,#2F5239)}',
    '.cc-bnav .on svg{stroke:var(--green,#3F6B4C)}',
    '.cc-bnav .bdg{position:absolute;transform:translate(14px,-14px);background:var(--clay,#B4503C);color:#fff;font:700 9px/1 inherit;padding:2px 5px;border-radius:999px}',
    '@media(min-width:861px){.cc-bnav{display:none!important}body.cc-has-bnav{padding-bottom:70px}}',
    /* нижние шторки */
    '@media(max-width:640px){',
    '.modal{align-items:flex-end;padding:0}',
    '.modal .box,.modal-content{width:100%;max-width:100%;max-height:88vh;border-radius:14px 14px 0 0;border-left:none;border-right:none;border-bottom:none;padding:18px 16px calc(18px + env(safe-area-inset-bottom));animation:ccSheet .22s cubic-bezier(.32,.72,.28,1)}',
    '.modal .box::before{content:"";display:block;width:40px;height:4px;border-radius:2px;background:var(--line2,#CFC8B4);margin:0 auto 12px}',
    '@keyframes ccSheet{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}',
    '.modal .acts{position:sticky;bottom:0;background:var(--card,#fff);padding-top:10px;margin-top:12px}',
    '.modal .acts .btn{min-height:46px}',
    '.btn{min-height:40px}',
    '.btn.sm{min-height:34px}',
    '.cc-foot{bottom:calc(var(--cc-bnav-h) + env(safe-area-inset-bottom))!important}',
    '.prefsbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
    '.prefsbar::-webkit-scrollbar{display:none}',
    '.prefsbar .pb-item{flex:0 0 auto}',
    '.hero h1{font-size:16px}',
    '.subnav{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:4px}',
    '.subnav::-webkit-scrollbar{display:none}',
    '.subnav a{flex:0 0 auto;min-height:36px;display:inline-flex;align-items:center}',
    /* таблицы как карточки */
    'table.cc-cards,table.cc-cards tbody,table.cc-cards tr,table.cc-cards td{display:block;width:100%}',
    'table.cc-cards thead{display:none}',
    'table.cc-cards tr{border:1px solid var(--line,#E0DBCC);border-radius:10px;margin:0 0 8px;padding:10px 12px;background:var(--card,#fff);position:relative}',
    'table.cc-cards td{border:none;padding:3px 0;display:flex;justify-content:space-between;align-items:center;gap:10px;white-space:normal;text-align:right}',
    'table.cc-cards td::before{content:attr(data-label);color:var(--ink3,#8D887B);font-size:11px;font-weight:600;flex:none;text-align:left}',
    'table.cc-cards td[data-label=""]::before{display:none}',
    'table.cc-cards td:first-child{position:absolute;top:10px;right:10px;width:auto;padding:0}',
    'table.cc-cards td:nth-child(2){display:block;text-align:left;font-size:13.5px;font-weight:700;padding:0 34px 6px 0;border-bottom:1px dashed var(--line,#E0DBCC);margin-bottom:4px}',
    'table.cc-cards td:nth-child(2)::before{display:none}',
    'table.cc-cards td:last-child{justify-content:flex-end;flex-wrap:wrap;padding-top:8px;border-top:1px dashed var(--line,#E0DBCC);margin-top:6px}',
    'table.cc-cards td:last-child::before{display:none}',
    'table.cc-cards td[colspan]{display:block;text-align:center;padding:18px 8px}',
    'table.cc-cards td[colspan]::before{display:none}',
    '.tblwrap{max-height:none;overflow:visible;border:none;background:none}',
    '}',
    /* служебные полосы */
    '.cc-net{position:fixed;top:calc(var(--nav-h,56px) + 8px);right:10px;z-index:490;display:none;align-items:center;gap:6px;background:var(--clay,#B4503C);color:#fff;font:700 11px/1 inherit;padding:7px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(38,37,31,.25)}',
    '.cc-net.on{display:inline-flex}',
    '.cc-upd{position:fixed;left:10px;right:10px;top:calc(var(--nav-h,56px) + 8px);z-index:495;display:none;align-items:center;gap:10px;background:var(--ink,#26251F);color:var(--bg,#F2F0E9);padding:10px 12px;border-radius:10px;border-left:3px solid var(--amber,#C08A2E);box-shadow:0 8px 24px rgba(38,37,31,.3);font:600 12.5px/1.4 inherit}',
    '.cc-upd.on{display:flex}',
    '.cc-upd button{border:1px solid currentColor;background:none;color:inherit;border-radius:6px;padding:6px 10px;font:700 11.5px/1 inherit;cursor:pointer;min-height:32px}',
    '.cc-upd .go{background:var(--amber,#C08A2E);border-color:var(--amber,#C08A2E);color:#241C08}',
    '.cc-inst{position:fixed;left:10px;right:10px;bottom:calc(var(--cc-bnav-h) + env(safe-area-inset-bottom) + 10px);z-index:470;display:none;align-items:center;gap:10px;background:var(--card,#fff);border:1px solid var(--green,#3F6B4C);border-left:3px solid var(--green,#3F6B4C);border-radius:10px;padding:10px 12px;box-shadow:0 8px 24px rgba(38,37,31,.18);font:600 12.5px/1.4 inherit;color:var(--ink,#26251F)}',
    '.cc-inst.on{display:flex}',
    '.cc-inst .tx{flex:1;min-width:0}',
    '.cc-inst .tx small{display:block;color:var(--ink3,#8D887B);font-weight:500}',
    '.cc-inst .go{background:var(--grad,linear-gradient(112deg,#3F6B4C,#6B8F3E 54%,#C08A2E));color:#fff;border:none;border-radius:8px;padding:9px 12px;font:700 12px/1 inherit;cursor:pointer;min-height:38px;white-space:nowrap}',
    '.cc-inst .no{border:none;background:none;color:var(--ink3,#8D887B);cursor:pointer;padding:6px;min-height:32px}',
    '@media(min-width:861px){.cc-inst{bottom:14px;left:auto;right:14px;max-width:380px}}',
    '.cc-ios{display:grid;gap:10px;font:500 13px/1.55 inherit;color:var(--ink2,#6B675B)}',
    '.cc-ios .step{display:flex;gap:10px;align-items:flex-start}',
    '.cc-ios .n{flex:none;width:22px;height:22px;border-radius:999px;background:var(--green-s,#E4EDE5);color:var(--green-d,#2F5239);font:800 12px/22px inherit;text-align:center}',
    '*{scrollbar-width:thin;scrollbar-color:var(--line2,#CFC8B4) transparent}',
    '.modal .box::-webkit-scrollbar,.cc-bnav::-webkit-scrollbar{width:6px;height:6px}',
    '.modal .box::-webkit-scrollbar-thumb{background:var(--line2,#CFC8B4);border-radius:3px}',
    '.modal .box::-webkit-scrollbar-thumb:hover{background:var(--green,#3F6B4C)}'
  ].join('\n');
  document.head.appendChild(st);

  /* ---------- viewport и мета для приложения ---------- */
  var vp = document.querySelector('meta[name="viewport"]');
  if (vp && vp.content.indexOf('viewport-fit') < 0) vp.content += ', viewport-fit=cover';
  function link(rel, href, extra) {
    var l = document.createElement('link');
    l.rel = rel; l.href = href;
    if (extra) Object.keys(extra).forEach(function (k) { l.setAttribute(k, extra[k]); });
    document.head.appendChild(l);
  }
  if (!document.querySelector('link[rel="manifest"]')) link('manifest', 'manifest.json');
  if (!document.querySelector('link[rel="apple-touch-icon"]')) {
    try {
      var cv = document.createElement('canvas'); cv.width = 180; cv.height = 180;
      var g = cv.getContext('2d');
      g.fillStyle = '#3F6B4C'; g.fillRect(0, 0, 180, 180);
      g.strokeStyle = '#F2F0E9'; g.lineWidth = 10; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(90, 34); g.lineTo(140, 62); g.lineTo(140, 118); g.lineTo(90, 146); g.lineTo(40, 118); g.lineTo(40, 62); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(40, 62); g.lineTo(90, 90); g.lineTo(140, 62); g.moveTo(90, 90); g.lineTo(90, 146); g.stroke();
      link('apple-touch-icon', cv.toDataURL('image/png'));
    } catch (e) { link('apple-touch-icon', 'favicon.svg'); }
  }
  if (!document.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
    var m1 = document.createElement('meta'); m1.name = 'apple-mobile-web-app-capable'; m1.content = 'yes'; document.head.appendChild(m1);
    var m2 = document.createElement('meta'); m2.name = 'apple-mobile-web-app-status-bar-style'; m2.content = 'default'; document.head.appendChild(m2);
    var m3 = document.createElement('meta'); m3.name = 'apple-mobile-web-app-title'; m3.content = 'Карго'; document.head.appendChild(m3);
  }
  if (STANDALONE) document.body.classList.add('cc-standalone');

  /* ---------- нижняя навигация ---------- */
  var bnav = document.createElement('nav');
  bnav.className = 'cc-bnav';
  bnav.setAttribute('aria-label', 'Основная навигация');
  document.body.appendChild(bnav);

  function items() {
    if (PAGE === 'cargo.html') return [
      { v: 'boxes', t: 'Коробки', i: 'box' },
      { v: 'goods', t: 'Товар', i: 'calc' },
      { v: 'cart', t: 'Корзина', i: 'cart' },
      { v: 'analytics', t: 'Аналитика', i: 'chart' },
      { href: 'account.html', t: 'Кабинет', i: 'user' }
    ];
    if (PAGE === 'account.html') return [
      { href: '#sec-data', t: 'Данные', i: 'box', spy: 'sec-data' },
      { href: '#sec-promo', t: 'Промокод', i: 'tag', spy: 'sec-promo' },
      { href: '#sec-security', t: 'Защита', i: 'shield', spy: 'sec-security' },
      { href: '#sec-help', t: 'Помощь', i: 'help', spy: 'sec-help' },
      { href: 'cargo.html', t: 'Калькулятор', i: 'calc' }
    ];
    return [
      { href: 'index.html', t: 'Главная', i: 'home' },
      { href: 'index.html#price', t: 'Тарифы', i: 'tag' },
      { href: 'cargo.html', t: 'Калькулятор', i: 'calc' },
      { href: 'account.html', t: 'Кабинет', i: 'user' }
    ];
  }

  function buildNav() {
    bnav.innerHTML = '';
    items().forEach(function (it) {
      var el;
      if (it.v) {
        el = document.createElement('button');
        el.type = 'button';
        el.setAttribute('data-view', it.v);
        el.onclick = function () {
          var target = document.querySelector('.nav[data-view="' + it.v + '"]');
          if (target) target.click();
          buzz();
        };
      } else {
        el = document.createElement('a');
        el.href = it.href;
        if (it.spy) el.setAttribute('data-spy', it.spy);
      }
      el.innerHTML = ic(it.i, 19) + '<span>' + it.t + '</span>';
      bnav.appendChild(el);
    });
    syncNav();
  }

  function syncNav() {
    var cur = null;
    if (PAGE === 'cargo.html' && window.CC && CC.S) cur = CC.S.view;
    bnav.querySelectorAll('[data-view]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-view') === cur);
    });
    if (PAGE === 'cargo.html') {
      var cartBtn = bnav.querySelector('[data-view="cart"]');
      if (cartBtn) {
        var n = 0;
        try {
          var c = JSON.parse(localStorage.getItem('cargo_cart_v2') || 'null');
          n = c && c.items ? c.items.length : (JSON.parse(localStorage.getItem('cargo_cart_v1') || '[]') || []).length;
        } catch (e) {}
        var old = cartBtn.querySelector('.bdg'); if (old) old.remove();
        if (n > 0) { var s = document.createElement('span'); s.className = 'bdg'; s.textContent = n; cartBtn.appendChild(s); }
      }
    }
  }

  function spy() {
    if (PAGE !== 'account.html') return;
    var best = null, bestTop = Infinity;
    bnav.querySelectorAll('[data-spy]').forEach(function (a) {
      var sec = document.getElementById(a.getAttribute('data-spy'));
      if (!sec) return;
      var r = sec.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.5 && r.bottom > 80) {
        if (r.top < bestTop) { bestTop = r.top; best = a; }
      }
    });
    bnav.querySelectorAll('[data-spy]').forEach(function (a) { a.classList.toggle('on', a === best); });
  }

  function applyMQ() {
    var on = MQ.matches;
    document.body.classList.toggle('cc-has-bnav', on);
    if (on) buildNav(); 
    applyCards();
    spy();
  }
  MQ.addEventListener ? MQ.addEventListener('change', applyMQ) : MQ.addListener(applyMQ);
  MQS.addEventListener ? MQS.addEventListener('change', applyCards) : MQS.addListener(applyCards);
  window.addEventListener('scroll', spy, { passive: true });
  setInterval(function () { if (MQ.matches && PAGE === 'cargo.html') syncNav(); }, 600);

  /* ---------- таблицы в карточки на телефоне ---------- */
  function applyCards() {
    var t = document.getElementById('dTable');
    if (!t) return;
    var on = MQS.matches;
    t.classList.toggle('cc-cards', on);
    if (!on) return;
    var heads = [].map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
    [].forEach.call(t.querySelectorAll('tbody tr'), function (tr) {
      if (tr.querySelector('td[colspan]')) return;
      [].forEach.call(tr.children, function (td, i) {
        td.setAttribute('data-label', heads[i] || '');
      });
    });
  }
  var mo = new MutationObserver(function () { applyCards(); });
  function watchTable() {
    var t = document.getElementById('dTable');
    if (t) { mo.observe(t, { childList: true, subtree: true }); applyCards(); }
    else setTimeout(watchTable, 700);
  }
  watchTable();

  /* ---------- шторки: свайп вниз закрывает ---------- */
  var sheetY = null, sheetBox = null;
  document.addEventListener('touchstart', function (e) {
    if (!MQS.matches) return;
    var box = e.target.closest && e.target.closest('.modal.on .box');
    if (!box) return;
    var r = box.getBoundingClientRect();
    if (e.touches[0].clientY - r.top > 40) return;
    sheetY = e.touches[0].clientY; sheetBox = box;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (sheetY === null || !sheetBox) return;
    var dy = e.touches[0].clientY - sheetY;
    if (dy > 0) sheetBox.style.transform = 'translateY(' + dy + 'px)';
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (sheetY === null || !sheetBox) return;
    var dy = (e.changedTouches[0].clientY - sheetY);
    var box = sheetBox; sheetY = null; sheetBox = null;
    box.style.transform = '';
    if (dy > 90) { var m = box.closest('.modal'); if (m) m.classList.remove('on'); }
  }, { passive: true });

  /* ---------- тактильный отклик главных действий ---------- */
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) {} }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.btn:not(.sec):not(.dgr)');
    if (b && !b.disabled) buzz();
  }, true);

  /* ---------- офлайн-индикатор ---------- */
  var net = document.createElement('div');
  net.className = 'cc-net';
  net.innerHTML = ic('wifioff', 13) + '<span>Офлайн · данные из кэша</span>';
  document.body.appendChild(net);
  function netSync() {
    var off = !navigator.onLine;
    net.classList.toggle('on', off);
    document.body.classList.toggle('cc-offline', off);
  }
  window.addEventListener('online', function () { netSync(); toastShell('Сеть снова есть — можно отправлять данные в облако'); });
  window.addEventListener('offline', netSync);
  netSync();

  function toastShell(msg) {
    var host = document.getElementById('toasts');
    if (!host) return;
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span></span>';
    t.firstChild.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 5000);
  }

  /* ---------- обновление приложения ---------- */
  var upd = document.createElement('div');
  upd.className = 'cc-upd';
  upd.innerHTML = '<span style="flex:1">Доступна новая версия приложения</span><button class="go" type="button">' + ic('refresh', 13) + ' Обновить</button><button type="button" class="no">Позже</button>';
  document.body.appendChild(upd);
  upd.querySelector('.go').onclick = function () {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
    }
    refreshing = true;
    setTimeout(function () { location.reload(); }, 400);
  };
  upd.querySelector('.no').onclick = function () { upd.classList.remove('on'); };

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting) upd.classList.add('on');
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', function () {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) upd.classList.add('on');
        });
      });
    }).catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing) return;
      refreshing = true;
      location.reload();
    });
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'SW_READY') upd.classList.remove('on');
    });
  }

  /* ---------- установка приложения ---------- */
  var inst = document.createElement('div');
  inst.className = 'cc-inst';
  inst.innerHTML = '<div class="tx">Установить приложение<small>Работает офлайн, открывается с домашнего экрана</small></div><button class="go" type="button">' + ic('down', 14) + ' Установить</button><button class="no" type="button" aria-label="Скрыть">' + ic('x', 14) + '</button>';
  document.body.appendChild(inst);
  var instDismissed = sessionStorage.getItem('cc_inst_hide') === '1';
  function showInst() {
    if (STANDALONE || instDismissed) return;
    inst.classList.add('on');
  }
  inst.querySelector('.no').onclick = function () { inst.classList.remove('on'); sessionStorage.setItem('cc_inst_hide', '1'); };
  inst.querySelector('.go').onclick = function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (ch) {
        if (ch.outcome === 'accepted') { inst.classList.remove('on'); toastShell('Приложение устанавливается'); }
        deferredPrompt = null;
      });
    } else {
      openIOS();
    }
  };
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInst();
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    inst.classList.remove('on');
    toastShell('Приложение установлено — ярлык на домашнем экране');
  });
  var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  if (IOS && !STANDALONE) setTimeout(showInst, 2500);
  else if (!STANDALONE && !('onbeforeinstallprompt' in window)) setTimeout(showInst, 4000);

  function openIOS() {
    var m = document.createElement('div');
    m.className = 'modal on';
    m.innerHTML = '<div class="box"><h3>Установить на iPhone</h3><div class="cc-ios">'
      + '<div class="step"><span class="n">1</span><span>Нажмите кнопку «Поделиться» ' + ic('share', 14) + ' в нижней панели Safari.</span></div>'
      + '<div class="step"><span class="n">2</span><span>Выберите «На экран “Домой”» в списке действий.</span></div>'
      + '<div class="step"><span class="n">3</span><span>Подтвердите «Добавить» — приложение появится рядом с остальными и будет работать офлайн.</span></div>'
      + '</div><div class="acts"><button class="btn sec" type="button" style="width:100%">Понятно</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.btn')) m.remove(); });
  }

  applyMQ();
})();
