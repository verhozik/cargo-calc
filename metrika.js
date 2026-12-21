/* metrika.js — Яндекс Метрика: загрузка тега + цели проекта.
   РФ-сервис (mc.yandex.ru), внешних зависимостей нет.
   ВСТАВЬТЕ НОМЕР СЧЁТЧИКА В ОДНУ СТРОКУ НИЖЕ — больше нигде ничего не нужно. */
(function () {
  "use strict";

  /* >>> Номер счётчика: Метрика → шестерёнка «Настройки» → «Код счётчика»,
         число после ym( … , "init"). Пока стоит 0 — цели не отправляются. */
  var COUNTER_ID = 115212869;

  var GOALS = {
    demo_click:    '#gateDemo, a[href*="demo=1"], .dhint a, [data-track="demo_click"]',
    tariff_click:  '[data-buy], [data-track="tariff_click"]',
    support_click: 'a[href^="mailto:"], [data-mf="send"], [data-track="support_click"]'
  };

  /* если на странице уже есть старый инлайновый счётчик — переиспользуем его номер */
  if (!COUNTER_ID) {
    for (var k in window) {
      if (Object.prototype.hasOwnProperty.call(window, k) && /^yaCounter\d+$/.test(k)) {
        COUNTER_ID = parseInt(k.replace('yaCounter', ''), 10);
        break;
      }
    }
  }

  var warned = false;
  function track(name, params) {
    if (!COUNTER_ID) {
      if (!warned) { warned = true; console.warn('Метрика: не задан COUNTER_ID в metrika.js'); }
      return;
    }
    try { window.ym(COUNTER_ID, 'reachGoal', name, params || {}); } catch (e) {}
  }
  window.track = track;

  function init() {
    if (!COUNTER_ID) { console.warn('Метрика: не задан COUNTER_ID в metrika.js'); return; }
    window.ym = window.ym || function () { (ym.a = ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    window.ym(COUNTER_ID, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
      params: { site: 'cargo-calc' }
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
      if (el) { track(name, { url: location.pathname }); return; }
    }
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { addDemoButton(); init(); });
  else { addDemoButton(); init(); }
})();
