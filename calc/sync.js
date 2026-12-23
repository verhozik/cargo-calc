/* sync.js — облачная синхронизация: индикатор, защита от затирания, повторы.
   Подключается ПОСЛЕ calc/core.js. Безопасно подменяет C.store.sync.
   Фото в payload не попадают (лимит шлюза 2,5 МБ). */
(function (C) {
  "use strict";
  if (!C || !C.store) { console.warn('sync.js: core.js не загружен, синхронизация отключена'); return; }

  var MIN_GAP = 4000;        // минимальная пауза между отправками
  var MAX_BYTES = 2200000;   // запас до лимита шлюза 2,5 МБ
  var timer = null, busy = false, again = false, retry = 0, lastSent = 0;
  var forceAllowed = false, emptyBlock = false, syncBlock = '';

  /* ---------- индикатор в правом нижнем углу ---------- */
  function chip(text, kind) {
    var c = document.getElementById('ccSyncChip');
    if (!c) {
      c = document.createElement('div');
      c.id = 'ccSyncChip';
      c.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:120;padding:6px 11px;border-radius:20px;' +
        'font:600 11.5px/1.2 -apple-system,Segoe UI,Roboto,sans-serif;color:#fff;box-shadow:0 4px 14px rgba(20,18,12,.25);' +
        'cursor:pointer;max-width:250px';
      c.title = 'Облачная синхронизация. Нажмите, чтобы повторить сейчас.';
      c.onclick = onChipClick;
      document.body.appendChild(c);
    }
    c.textContent = text;
    c.style.background = kind === 'ok' ? '#3F6B4C' : kind === 'wait' ? '#C08A2E' : kind === 'off' ? '#6B675B' : '#B4503C';
  }
  function onChipClick() {
    if (emptyBlock) {
      if (confirm('На этом устройстве нет данных, а в облаке они есть.\nОтправить пустоту и удалить данные в облаке?')) {
        forceAllowed = true; flush();
      }
      return;
    }
    if (syncBlock) { C.fx.toast(syncBlock); return; }
    flush();
  }

  function canSync() { return !C.S.demo && C.auth.tok() && C.auth.access(); }

  function payload() {
    var data = {};
    Object.keys(C.K).forEach(function (k) {
      var r = localStorage.getItem(C.K[k]);
      if (r !== null) { try { data[C.K[k]] = JSON.parse(r); } catch (e) {} }
    });
    ['cargo_views', 'cargo_cart_views'].forEach(function (k) {
      var r = localStorage.getItem(k);
      if (r !== null) { try { data[k] = JSON.parse(r); } catch (e) {} }
    });
    return data;
  }

  function isEmpty(p) {
    var n = 0;
    ['cargo_boxes', 'cargo_cart_v1', 'cargo_cart_v2', 'cargo_favorites', 'cargo_history'].forEach(function (k) {
      if (Array.isArray(p[k])) n += p[k].length;
    });
    return n === 0;
  }

  /* ---------- отложенная отправка ---------- */
  function schedule() {
    if (!canSync()) return;
    clearTimeout(timer);
    timer = setTimeout(flush, 900);
  }

  function flush() {
    clearTimeout(timer); timer = null;
    if (!canSync()) return;
    if (busy) { again = true; return; }

    var data = payload();
    if (!Object.keys(data).length) return;

    /* ЗАЩИТА: локально пусто и мы ещё ничего не слали в этой сессии —
       не отправляем, чтобы не затереть облако пустотой */
    if (isEmpty(data)) {
      if (!forceAllowed && lastSent === 0) {
        emptyBlock = true;
        chip('Облако: локально пусто — не отправляю', 'off');
        return;
      }
    } else {
      forceAllowed = false; emptyBlock = false;
    }

     var body = JSON.stringify({ data: data }, function (key, val) {
      if (key !== 'photos') return val;
      if (!Array.isArray(val)) return undefined;
      return val.filter(function (s) { return typeof s === 'string' && s.indexOf('phkey:') === 0; });
    });
    if (body.length > MAX_BYTES) {
      syncBlock = 'Данных слишком много для облака (' + Math.round(body.length / 1024) + ' КБ при лимите 2500 КБ). Локально всё сохранено.';
      chip('Облако: превышен размер', 'bad');
      return;
    }

    var since = Date.now() - lastSent;
    if (since < MIN_GAP) { clearTimeout(timer); timer = setTimeout(flush, MIN_GAP - since); return; }

    busy = true;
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
      retry = 0; syncBlock = ''; emptyBlock = false; lastSent = Date.now();
      try { localStorage.setItem('cargo_sync_at', String(Date.now())); } catch (e) {}
      chip('Облако: синхронизировано', 'ok');
    }).catch(function (err) {
      retry++;
      syncBlock = 'Не удалось отправить данные: ' + err.message + '. Повторю автоматически.';
      chip('Облако: нет связи, повторю', 'bad');
      setTimeout(flush, Math.min(60000, 5000 * Math.pow(2, Math.min(retry, 3))));
    }).then(function () {
      busy = false;
      if (again) { again = false; schedule(); }
    });
  }

  /* ---------- подменяем синхронизацию core.js ---------- */
  C.store.sync = schedule;
  C.store.flush = flush;

  window.addEventListener('online', function () { schedule(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);

  C.syncReady = true;
})(window.CC);
