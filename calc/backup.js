/* backup.js — напоминание о резервной копии для тех, чьи данные не синхронизируются.
   Подключается последним, сам встраивается в отрисовку, своих стилей не требует. */
(function (C) {
  "use strict";
  if (!C || C.BK) return;
  var U = C.U, S = C.S;
  var AT = 'cargo_backup_at', NEXT = 'cargo_backup_next', OFF = 'cargo_backup_off';
  var DAY = C.DAY || 864e5;

  function hasData() { return S.boxes.length > 0 || S.cart.length > 0 || S.favorites.length > 0; }
  function due() {
    if (localStorage.getItem(OFF) === '1') return false;
    if (C.auth.access()) return false;               // у подписчиков данные на сервере
    var next = U.N(localStorage.getItem(NEXT));
    if (next && Date.now() < next) return false;
    return hasData();
  }
  function mark() { localStorage.setItem(AT, String(Date.now())); }

  function inject() {
    var old = U.$('bkBanner'); if (old) old.remove();
    if (S.view !== 'boxes' || !due()) return;
    var main = U.$('main'); if (!main) return;
    var last = U.N(localStorage.getItem(AT));
    var txt = 'Ваши коробки, корзина и избранное хранятся только в этом браузере.'
      + (last ? ' Последняя копия: ' + new Date(last).toLocaleDateString('ru-RU') + '.'
              : ' Резервной копии ещё нет.');
    main.insertAdjacentHTML('afterbegin',
      '<div class="note warn" id="bkBanner">' + U.esc(txt) +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">' +
      '<button class="btn sm" data-bk="now">Скачать копию</button>' +
      '<button class="btn sm sec" data-bk="later">Напомнить через 2 дня</button>' +
      '<button class="btn sm sec" data-bk="off">Больше не напоминать</button>' +
      '</div></div>');
  }

  /* встраиваемся в отрисовку */
  var orig = C.render;
  C.render = function () { orig.apply(this, arguments); inject(); };

  /* фиксируем время копии при любом экспорте */
  var ob = C.A.backup;
  C.A.backup = function () { var r = ob.apply(this, arguments); mark(); return r; };

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bk]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var a = b.getAttribute('data-bk');
    if (a === 'now') { C.A.backup(); mark(); localStorage.setItem(NEXT, String(Date.now() + 30 * DAY)); C.fx.toast('Копия скачана, напомню через 30 дней'); }
    if (a === 'later') { localStorage.setItem(NEXT, String(Date.now() + 2 * DAY)); C.fx.toast('Напомню через 2 дня'); }
    if (a === 'off') { localStorage.setItem(OFF, '1'); C.fx.toast('Напоминание отключено'); }
    var el = U.$('bkBanner'); if (el) el.remove();
  }, true);

  C.BK = { due: due, mark: mark, inject: inject };
  inject();
})(window.CC);
