/* metrika.js — Яндекс Метрика: тег, хиты SPA, цели проекта.
   РФ-сервис (mc.yandex.ru), внешних зависимостей нет.
   Номер счётчика — одна строка ниже. Подключён на всех страницах сайта. */
(function () {
  "use strict";

  /* >>> Номер счётчика: Метрика → Настройки → «Код счётчика», число после ym( … , "init"). */
  var COUNTER_ID = 115212869;

  var PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (PAGE === "") PAGE = "index.html";

  var GOALS = {
    demo_click:      '#gateDemo, a[href*="demo=1"], .dhint a, [data-track="demo_click"]',
    tariff_click:    '[data-buy], [data-track="tariff_click"]',
    pay_start:       '#payGo, #payBtn, [data-track="pay_start"]',
    cancel_rebill:   '#cancelYes, [data-track="cancel_rebill"]',
    support_click:   'a[href^="mailto:"], [data-mf="send"], [data-track="support_click"]',
    backup_download: '#dExport, [data-track="backup_download"]',
    export_csv:      '#dCsv, #dCsvSel, [data-act="csv"], [data-track="export_csv"]',
    sync_send:       '#syncUp, #dSyncUp, [data-track="sync_send"]',
    sync_pull:       '#syncDown, #dSyncDown, [data-track="sync_pull"]',
    restore_apply:   '#restoreYes, [data-track="restore_apply"]',
    item_save:       '#eSave, [data-track="item_save"]',
    offer_add:       '#oSave, [data-track="offer_add"]',
    box_create:      '[data-act="makebox"], [data-track="box_create"]',
    compare_open:    '[data-compare], [data-track="compare_open"]',
    referral_copy:   '#refCopy, [data-track="referral_copy"]'
  };

  var warned = false;
  function track(name, params) {
    if (!COUNTER_ID) {
      if (!warned) { warned = true; console.warn('Метрика: не задан COUNTER_ID в metrika.js'); }
      return;
    }
    try { window.ym(COUNTER_ID, 'reachGoal', name, params || {}); } catch (e) {}
  }
  window.track = track;

  function hit(url, title) {
    if (!COUNTER_ID) return;
    try {
      window.ym(COUNTER_ID, 'hit', url || (location.pathname + location.search), {
        title: title || document.title,
        params: { site: 'cargo-calc', section: PAGE }
      });
    } catch (e) {}
  }
  window.ymHit = hit;

  function init() {
    if (!COUNTER_ID) { console.warn('Метрика: не задан COUNTER_ID в metrika.js'); return; }
    window.ym = window.ym || function () { (ym.a = ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    window.ym(COUNTER_ID, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
      trackHash: true,
      params: { site: 'cargo-calc', section: PAGE }
    });
    var s = document.createElement('script');
    s.type = 'text/javascript';
    s.async = true;
    s.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + COUNTER_ID;
    (document.getElementsByTagName('head')[0] || document.body).appendChild(s);
  }

  /* цели: ловим клик раньше остальных обработчиков */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    for (var name in GOALS) {
      var el = t.closest(GOALS[name]);
      if (el) { track(name, { url: location.pathname, section: PAGE }); return; }
    }
  }, true);

  /* SPA калькулятора: хит на каждую смену вкладки */
  var VIEW_NAMES = { boxes: 'Коробки', editor: 'Коробка', goods: 'Товар', cart: 'Корзина', cargo: 'Карго-компании', analytics: 'Аналитика', history: 'История', fav: 'Избранное', settings: 'Настройки' };
  var wrapped = false, tries = 0;
  function wrapCargo() {
    if (wrapped || PAGE !== 'cargo.html') return;
    var CC = window.CC;
    if (!CC || !CC.render || !CC.S) { if (++tries < 40) setTimeout(wrapCargo, 250); return; }
    wrapped = true;
    var orig = CC.render;
    var lastView = null;
    CC.render = function () {
      var r = orig.apply(this, arguments);
      try {
        var v = CC.S.view || 'boxes';
        if (v !== lastView) {
          lastView = v;
          hit('/cargo.html#' + v, 'Калькулятор · ' + (VIEW_NAMES[v] || v));
        }
      } catch (e) {}
      return r;
    };
    try { lastView = CC.S.view || 'boxes'; hit('/cargo.html#' + lastView, 'Калькулятор · ' + (VIEW_NAMES[lastView] || lastView)); } catch (e) {}
  }

  /* SPA кабинета: хит на вход и на выход из сессии */
  function watchAccount() {
    if (PAGE !== 'account.html') return;
    var app = document.getElementById('appView');
    if (!app) { setTimeout(watchAccount, 300); return; }
    var last = null;
    function send() {
      var on = app.classList.contains('on');
      if (on === last) return;
      last = on;
      hit(on ? '/account.html#app' : '/account.html#login', on ? 'Кабинет · обзор' : 'Кабинет · вход');
    }
    if (window.MutationObserver) new MutationObserver(send).observe(app, { attributes: true, attributeFilter: ['class'] });
    send();
  }

  /* конверсии по состоянию сессии: вход и подтверждённая оплата */
  function readUntil() { return parseInt(localStorage.getItem('cargo_sub_until') || '0', 10) || 0; }
  var lastTok = localStorage.getItem('cargo_token');
  var lastUntil = readUntil();
  function watchSession() {
    var t = localStorage.getItem('cargo_token');
    if (t && t !== lastTok) track('login_success', { section: PAGE });
    lastTok = t;
    var u = readUntil();
    if (u > lastUntil) {
      track('pay_success', { until: u, section: PAGE });
      hit('/account.html#paid', 'Подписка активна');
    }
    lastUntil = u;
  }
  setInterval(watchSession, 4000);
  window.addEventListener('storage', function (e) {
    if (e.key === 'cargo_token' || e.key === 'cargo_sub_until') watchSession();
  });

  /* одна ошибка скрипта на страницу — для здоровья продукта */
  var errSent = false;
  window.addEventListener('error', function (e) {
    if (errSent) return;
    errSent = true;
    track('js_error', { msg: String(e.message || '').slice(0, 120), file: String(e.filename || '').split('/').pop(), section: PAGE });
  }, true);

  /* на главной добавляем кнопку демо, если её ещё нет — под цель demo_click */
  function addDemoButton() {
    var row = document.querySelector('.cta-row');
    if (!row || document.querySelector('[data-track="demo_click"]')) return;
    var a = document.createElement('a');
    a.className = 'btn sec';
    a.href = 'cargo.html?demo=1';
    a.setAttribute('data-track', 'demo_click');
    a.textContent = 'Демо без регистрации';
    var first = row.querySelector('.btn');
    if (first && first.nextSibling) row.insertBefore(a, first.nextSibling);
    else row.appendChild(a);
  }

  function boot() { addDemoButton(); init(); wrapCargo(); watchAccount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.CC_METRIKA = { id: COUNTER_ID, track: track, hit: hit };
})();
