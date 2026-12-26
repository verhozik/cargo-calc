/* mobile.js v8 — мобильный слой.
   Нижняя панелька калькулятора включается ТОЛЬКО на калькуляторе
   (проверка по его кнопкам вкладок), чтобы не прятать меню кабинета.
   Универсальные вещи (установка как приложение, офлайн-подсказки,
   потянуть-вниз, вход на главной/калькуляторе) работают на всех страницах. */
(function () {
  "use strict";
  var COARSE = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var deferred = null;
  var API = window.CC_API || '';
  var PASS_RE = /^(?=.*[A-Za-zА-Яа-я])(?=.*\d).{8,}$/;

  /* калькулятор опознаём по его собственным кнопкам вкладок в боковой колонке */
  function isCalc() {
    return !!(window.CC && window.CC.S && document.querySelector('.side .nav[data-view]'));
  }

  function narrow() { return window.innerWidth <= 860; }
  function mtoast(msg) {
    var host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; document.body.appendChild(host); }
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    host.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, 5000);
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }
  function deviceName() {
    var u = navigator.userAgent, b = 'Браузер', o = 'Устройство';
    if (/Edg\//.test(u)) b = 'Edge'; else if (/OPR\//.test(u)) b = 'Opera'; else if (/YaBrowser\//.test(u)) b = 'Яндекс.Браузер'; else if (/Chrome\//.test(u)) b = 'Chrome'; else if (/Firefox\//.test(u)) b = 'Firefox'; else if (/Safari\//.test(u)) b = 'Safari';
    if (/Windows/.test(u)) o = 'Windows'; else if (/Android/.test(u)) o = 'Android'; else if (/iPhone|iPad/.test(u)) o = 'iOS'; else if (/Mac OS/.test(u)) o = 'macOS'; else if (/Linux/.test(u)) o = 'Linux';
    return b + ' · ' + o;
  }
  function anchorTrial(createdAt) { if (createdAt) { try { localStorage.setItem('cargo_demo_start', String(createdAt)); } catch (e) {} } }
  function storeVerified(d) { try { localStorage.setItem('cargo_email_verified', d && d.emailVerified === false ? '0' : '1'); } catch (e) {} }
  function stripParams(keys) {
    var u = new URL(location.href), changed = false;
    keys.forEach(function (k) { if (u.searchParams.has(k)) { u.searchParams.delete(k); changed = true; } });
    if (changed) history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '') + u.hash);
  }
  function handleConfirm() {
    var p = new URLSearchParams(location.search);
    if (p.get('confirmed') === '1') {
      try { localStorage.setItem('cargo_email_verified', '1'); } catch (e) {}
      mtoast('Email подтверждён, спасибо');
      stripParams(['confirmed']);
      return;
    }
    var tok = p.get('confirm');
    if (tok) {
      fetch(API + '/auth/confirm?token=' + encodeURIComponent(tok))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.confirmed) { try { localStorage.setItem('cargo_email_verified', '1'); } catch (e) {} mtoast('Email подтверждён, спасибо'); }
          else mtoast((d && d.error) || 'Ссылка подтверждения недействительна');
          stripParams(['confirm']);
        })
        .catch(function () { mtoast('Не удалось подтвердить email'); stripParams(['confirm']); });
    }
  }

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
    '#gate .box{width:min(420px,100%);max-height:calc(100vh - 32px);overflow:auto}',
    '#gateAuth{text-align:left;margin-top:6px}',
    '#gateAuth label{display:block;font:600 12px/1.3 inherit;color:var(--ink2,#6B675B);margin:10px 0 4px}',
    '#gateAuth input{width:100%;padding:10px;border:1px solid var(--line,#E0DBCC);background:var(--card,#fff);color:var(--ink,#26251F);font:14px inherit;border-radius:3px}',
    '#gateAuth input:focus{outline:none;border-color:var(--green,#3F6B4C);box-shadow:inset 0 0 0 1px var(--green,#3F6B4C)}',
    '.gtabs{display:flex;gap:6px;margin:4px 0 6px}',
    '.gtabs button{flex:1;border:1px solid var(--line,#E0DBCC);background:var(--surface,#FBFAF6);color:var(--ink2,#6B675B);padding:9px;font:700 13px inherit;border-radius:3px;cursor:pointer}',
    '.gtabs button.on{background:var(--green-s,#E4EDE5);color:var(--green-d,#2F5239);border-color:var(--green,#3F6B4C)}',
    '.passrow{position:relative}',
    '.passrow button{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:none;background:none;color:var(--ink3,#9B9689);font:600 12px inherit;padding:6px;cursor:pointer}',
    '.err{color:var(--clay,#B4503C);font:600 12.5px/1.4 inherit;margin-top:8px;min-height:16px}',
    '.btn.w100{width:100%}',
    '#gateActions{margin-top:10px}',
    '#verifyBar{margin:0 0 10px}',
    '.pw-rules{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 2px}',
    '.pw-rules span{font:600 10.5px/1.4 inherit;padding:2px 8px;border-radius:999px;border:1px solid var(--line,#E0DBCC);color:var(--ink3,#9B9689);background:var(--sunk,#F6F4EC);transition:all .15s}',
    '.pw-rules span.ok{border-color:var(--green,#3F6B4C);color:var(--green-d,#2F5239);background:var(--green-s,#E4EDE5)}',
    '.pw-rules span.ok::before{content:"✓ "}',
    '.m-forgot{display:inline-block;border:none;background:none;color:var(--steel,#3E6B8A);font:600 12px inherit;padding:6px 0;cursor:pointer;text-decoration:underline}',
    '@media(max-width:860px){',
    'body.has-mbar .side{display:none}',
    'body.has-mbar .shell{grid-template-columns:1fr}',
    '.prefsbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}',
    '.prefsbar::-webkit-scrollbar{display:none}',
    '.pb-item{flex:0 0 auto}',
    '}',
    '@media(pointer:coarse){#gateAuth input{min-height:46px}.gtabs button{min-height:44px}}',
    '@media print{#mbar,#installPill,#msheet,#pull,#verifyBar{display:none!important}}'
  ].join('\n');
  document.head.appendChild(st);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!sessionStorage.getItem('swReloaded')) { sessionStorage.setItem('swReloaded', '1'); location.reload(); }
    });
  }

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

  var pill = document.createElement('button');
  pill.id = 'installPill'; pill.type = 'button';
  pill.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11M7 10l5 5 5-5M4 20h16"/></svg>Установить приложение';
  document.body.appendChild(pill);
  function showPill() { if (!standalone) pill.classList.add('on'); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; showPill(); });
  window.addEventListener('appinstalled', function () { pill.classList.remove('on'); deferred = null; mtoast('Приложение установлено'); });
  pill.onclick = function () {
    if (deferred) { deferred.prompt(); deferred.userChoice.then(function (r) { if (r && r.outcome === 'accepted') pill.classList.remove('on'); deferred = null; }); return; }
    if (IOS) { openSheet('Установить на iPhone', [{ text: '1. Нажмите «Поделиться» в Safari.<br>2. Выберите «На экран «Домой»».<br>3. Нажмите «Добавить».' }, { label: 'Понятно', onclick: function () {} }]); return; }
    mtoast('Меню браузера → «Установить приложение»');
  };
  if (IOS && !standalone) showPill();

  window.addEventListener('offline', function () { mtoast('Нет сети: работаем с данными на устройстве'); });
  window.addEventListener('online', function () { mtoast('Сеть появилась: синхронизация доступна'); });

  function hashRoute() {
    var h = location.hash.replace('#', '');
    if (!h || !window.CC || !CC.S || !CC.render) return;
    var map = { cart: 'cart', boxes: 'boxes', goods: 'goods', analytics: 'analytics', history: 'history', fav: 'fav', settings: 'settings', cargo: 'cargo' };
    if (map[h]) { CC.S.view = map[h]; CC.store.persist(); CC.render(); history.replaceState(null, '', location.pathname); }
  }

  function mountRules(input, afterEl, id) {
    if (!input || !afterEl || document.getElementById(id)) return null;
    var box = document.createElement('div');
    box.className = 'pw-rules'; box.id = id;
    box.innerHTML = '<span data-r="len">8+ символов</span><span data-r="let">буква</span><span data-r="dig">цифра</span>';
    afterEl.parentNode.insertBefore(box, afterEl.nextSibling);
    function upd() {
      var v = input.value;
      var stt = { len: v.length >= 8, let: /[A-Za-zА-Яа-я]/.test(v), dig: /\d/.test(v) };
      box.querySelectorAll('span').forEach(function (s) { s.classList.toggle('ok', !!stt[s.getAttribute('data-r')]); });
    }
    input.addEventListener('input', upd); upd();
    return box;
  }
  function mountForgot(afterEl, id) {
    if (!afterEl || document.getElementById(id)) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'm-forgot'; b.id = id; b.textContent = 'Забыли пароль?';
    b.onclick = function () { location.href = 'account.html?forgot=1'; };
    afterEl.parentNode.insertBefore(b, afterEl.nextSibling);
  }

  function verifyBanner() {
    var main = document.getElementById('main');
    if (!main || !isCalc()) return;
    var need = false;
    try { need = localStorage.getItem('cargo_email_verified') === '0' && !!localStorage.getItem('cargo_token'); } catch (e) {}
    if (!need) return;
    var old = document.getElementById('verifyBar'); if (old) old.remove();
    var email = ''; try { email = localStorage.getItem('cargo_email') || ''; } catch (e) {}
    var bar = document.createElement('div');
    bar.id = 'verifyBar'; bar.className = 'note warn';
    bar.innerHTML = 'Подтвердите email <b>' + email + '</b>: без подтверждения оплата подписки недоступна.'
      + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">'
      + '<button class="btn sm" data-vb="resend">Отправить письмо повторно</button>'
      + '<button class="btn sm sec" data-vb="done">Я подтвердил</button></div>';
    main.insertBefore(bar, main.firstChild);
    bar.querySelector('[data-vb="resend"]').onclick = function () {
      var b = this; b.disabled = true;
      fetch(API + '/auth/resend', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ email: email }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.alreadyVerified) { try { localStorage.setItem('cargo_email_verified', '1'); } catch (e) {} bar.remove(); mtoast('Email уже подтверждён'); }
          else if (d && d.mailSent === false) mtoast('Письмо не отправлено: ' + (d.mailError || 'почта не настроена'));
          else mtoast('Письмо отправлено повторно');
        })
        .catch(function () { mtoast('Не удалось отправить письмо'); })
        .then(function () { b.disabled = false; });
    };
    bar.querySelector('[data-vb="done"]').onclick = function () {
      fetch(API + '/auth/me', { headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('cargo_token') || '') } })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.emailVerified !== false) { try { localStorage.setItem('cargo_email_verified', '1'); } catch (e) {} bar.remove(); mtoast('Email подтверждён'); }
          else mtoast('Подтверждение ещё не получено: проверьте почту');
        })
        .catch(function () { mtoast('Не удалось проверить статус'); });
    };
  }

  function gateAuth() {
    var g = document.getElementById('gate');
    var form = document.getElementById('gateAuth');
    if (!g || !form) return;
    var mode = 'login';
    var gl = document.getElementById('gLogin'), gr = document.getElementById('gReg');
    var email = document.getElementById('gEmail'), pass = document.getElementById('gPass'), pass2 = document.getElementById('gPass2');
    var err = document.getElementById('gErr'), go = document.getElementById('gGo'), show = document.getElementById('gShow');
    var wrap = document.getElementById('gRegWrap');
    var rulesBox = mountRules(pass, pass.parentNode, 'gRules');
    mountForgot(go, 'gForgot');
    if (rulesBox) rulesBox.style.display = 'none';
    var gateTimer = null;
    function visible() { return g.style.display !== 'none' && getComputedStyle(g).display !== 'none'; }
    function disarm() { if (gateTimer) { clearInterval(gateTimer); gateTimer = null; } form.style.display = 'none'; }
    function tick() {
      if (!visible() || localStorage.getItem('cargo_token')) { disarm(); return; }
      form.style.display = '';
      var m = document.getElementById('gateMsg');
      if (m && m.textContent === 'Проверка доступа…') m.textContent = 'Войдите, чтобы продолжить работу на этом устройстве.';
    }
    function arm() { if (!gateTimer && visible() && !localStorage.getItem('cargo_token')) { gateTimer = setInterval(tick, 250); tick(); } }
    if (window.MutationObserver) new MutationObserver(function () { if (visible() && !localStorage.getItem('cargo_token')) arm(); else disarm(); }).observe(g, { attributes: true, attributeFilter: ['style', 'class'] });
    arm();
    function setMode(m) {
      mode = m;
      gl.classList.toggle('on', m === 'login');
      gr.classList.toggle('on', m === 'register');
      wrap.style.display = m === 'register' ? '' : 'none';
      if (rulesBox) rulesBox.style.display = m === 'register' ? 'flex' : 'none';
      go.textContent = m === 'register' ? 'Зарегистрироваться' : 'Войти';
      pass.autocomplete = m === 'register' ? 'new-password' : 'current-password';
      err.textContent = '';
    }
    gl.onclick = function () { setMode('login'); };
    gr.onclick = function () { setMode('register'); };
    show.onclick = function () { pass.type = pass.type === 'password' ? 'text' : 'password'; show.textContent = pass.type === 'password' ? 'показать' : 'скрыть'; };
    function submit() {
      err.textContent = '';
      var e = email.value.trim(), p = pass.value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { err.textContent = 'Укажите корректный email'; return; }
      if (mode === 'register' && !PASS_RE.test(p)) { err.textContent = 'Пароль: минимум 8 символов, буква и цифра'; return; }
      if (mode === 'register' && p !== pass2.value) { err.textContent = 'Пароли не совпадают'; return; }
      if (mode === 'login' && !p) { err.textContent = 'Введите пароль'; return; }
      if (!navigator.onLine) { err.textContent = 'Нет соединения'; return; }
      go.disabled = true; go.textContent = 'Проверяю…';
      var ref = localStorage.getItem('cargo_ref') || new URLSearchParams(location.search).get('ref') || '';
      fetch(API + '/auth/' + mode, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ email: e, password: p, ref: ref }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.token) {
            localStorage.setItem('cargo_token', d.token);
            localStorage.setItem('cargo_email', d.email || e);
            localStorage.setItem('cargo_login_at', String(Date.now()));
            localStorage.setItem('cargo_device', deviceName());
            storeVerified(d); anchorTrial(d.createdAt);
            if (d.mailSent === false) mtoast('Письмо подтверждения не отправлено: ' + (d.mailError || 'почта не настроена'));
            disarm(); location.reload();
          } else { err.textContent = d.error || 'Не получилось'; go.disabled = false; setMode(mode); }
        })
        .catch(function (ev) { err.textContent = 'Ошибка связи: ' + ev.message; go.disabled = false; setMode(mode); });
    }
    go.onclick = submit;
    [pass, pass2].forEach(function (inp) { inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } }); });
  }

  function indexAuth() {
    var m = document.getElementById('authM');
    if (!m) return;
    var aPass = document.getElementById('aPass'), aGo = document.getElementById('aGo');
    var rulesBox = mountRules(aPass, aPass, 'aRules');
    mountForgot(aGo, 'aForgot');
    if (rulesBox) rulesBox.style.display = 'none';
    var tabReg = document.getElementById('tabReg'), tabLogin = document.getElementById('tabLogin');
    if (tabReg) tabReg.addEventListener('click', function () { if (rulesBox) rulesBox.style.display = 'flex'; });
    if (tabLogin) tabLogin.addEventListener('click', function () { if (rulesBox) rulesBox.style.display = 'none'; });
    var params = new URLSearchParams(location.search);
    var next = params.get('next');
    var wantOpen = params.get('login') === '1' || location.hash === '#login' || params.get('from') === 'cargo';
    function open(nextUrl) {
      window.__ccNext = nextUrl || 'cargo.html';
      m.classList.add('on');
      var em = document.getElementById('aEmail'); if (em) setTimeout(function () { em.focus(); }, 60);
    }
    if (wantOpen) open(next || 'cargo.html');
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="cargo.html"], a[href="/cargo.html"], a[href="./cargo.html"]');
      if (a && !localStorage.getItem('cargo_token')) { e.preventDefault(); open('cargo.html'); }
    }, true);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#aGo');
      if (!b || !window.__ccNext) return;
      e.stopPropagation();
      var em = document.getElementById('aEmail'), pw = document.getElementById('aPass'), msg = document.getElementById('aMsg');
      var email = em.value.trim(), pass = pw.value;
      var mode = document.getElementById('tabReg').classList.contains('on') ? 'register' : 'login';
      msg.className = 'amsg';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.className = 'amsg bad'; msg.textContent = 'Укажите корректный email'; return; }
      if (mode === 'register' && !PASS_RE.test(pass)) { msg.className = 'amsg bad'; msg.textContent = 'Пароль: минимум 8 символов, буква и цифра'; return; }
      if (mode === 'login' && !pass) { msg.className = 'amsg bad'; msg.textContent = 'Введите пароль'; return; }
      if (!navigator.onLine) { msg.className = 'amsg bad'; msg.textContent = 'Нет соединения'; return; }
      b.disabled = true; msg.textContent = 'Одну секунду…';
      var ref = localStorage.getItem('cargo_ref') || params.get('ref') || '';
      fetch(API + '/auth/' + mode, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ email: email, password: pass, ref: ref }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          b.disabled = false;
          if (d.token) {
            localStorage.setItem('cargo_token', d.token);
            localStorage.setItem('cargo_email', d.email || email);
            localStorage.setItem('cargo_login_at', String(Date.now()));
            localStorage.setItem('cargo_device', deviceName());
            storeVerified(d); anchorTrial(d.createdAt);
            var to = window.__ccNext; window.__ccNext = null;
            location.replace(to);
          } else { msg.className = 'amsg bad'; msg.textContent = d.error || 'Не получилось'; }
        })
        .catch(function (ev) { b.disabled = false; msg.className = 'amsg bad'; msg.textContent = 'Ошибка связи: ' + ev.message; });
    }, true);
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!m.classList.contains('on') && !localStorage.getItem('cargo_token')) window.__ccNext = null;
      }).observe(m, { attributes: true, attributeFilter: ['class'] });
    }
  }

  var IC = {
    box: '<svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M20 12l-8 8-9-9V4h7l10 8z"/><circle cx="7.5" cy="7.5" r="1"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 12h11.2L21 8H6"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17.5" cy="19.5" r="1.5"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>'
  };
  var bar = null;
  function buildBar() {
    if (bar || !isCalc()) return;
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
    openSheet('Ещё', [
      { label: 'Аналитика', onclick: function () { CC.S.view = 'analytics'; CC.store.persist(); CC.render(); } },
      { label: 'История', onclick: function () { CC.S.view = 'history'; CC.store.persist(); CC.render(); } },
      { label: 'Избранное', onclick: function () { CC.S.view = 'fav'; CC.store.persist(); CC.render(); } },
      { label: 'Карго-компании', onclick: function () { CC.S.view = 'cargo'; CC.store.persist(); CC.render(); } },
      { label: 'Настройки', onclick: function () { CC.S.view = 'settings'; CC.store.persist(); CC.render(); } },
      { label: (document.body.classList.contains('dark') ? 'Светлая тема' : 'Тёмная тема'), onclick: function () { var b = document.getElementById('themeBtn'); if (b) b.click(); } },
      { label: 'Личный кабинет', onclick: function () { location.href = 'account.html'; } },
      { label: 'Главная', onclick: function () { location.href = 'index.html'; } }
    ]);
  }
  function updateBar() {
    if (!bar || !window.CC || !CC.S) return;
    bar.querySelectorAll('[data-mv]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mv') === CC.S.view); });
    var cb = document.getElementById('cntBoxes'), cc = document.getElementById('cntCart');
    var nb = bar.querySelector('[data-cnt="boxes"]'), nc = bar.querySelector('[data-cnt="cart"]');
    if (nb && cb) { var v = parseInt(cb.textContent, 10) || 0; nb.textContent = v; nb.style.display = v ? '' : 'none'; }
    if (nc && cc) { var w = parseInt(cc.textContent, 10) || 0; nc.textContent = w; nc.style.display = w ? '' : 'none'; }
  }
  function syncBodyClass() {
    document.body.classList.toggle('has-mbar', !!bar && (narrow() || COARSE));
  }
  window.addEventListener('resize', syncBodyClass);

  var lpTimer = null;
  document.addEventListener('touchstart', function (e) {
    var card = e.target.closest && e.target.closest('.cc-card');
    if (!card || !isCalc()) return;
    lpTimer = setTimeout(function () { buzz(12); cardActions(card); lpTimer = null; }, 450);
  }, { passive: true });
  ['touchmove', 'touchend', 'touchcancel'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }, { passive: true });
  });
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.cc-card')) e.preventDefault(); });
  function cardActions(card) {
    if (!window.CC || !CC.CT) return;
    var id = card.getAttribute('data-item');
    var it = CC.CT.getItem(id); if (!it) return;
    var rows = [];
    CC.CT.getLists().forEach(function (l) {
      if (l.id === it.list) return;
      rows.push({ label: 'Переместить в «' + l.name + '»', onclick: function () { CC.CT.moveItemToList(id, l.id); CC.render(); mtoast('Перемещено'); } });
    });
    rows.push({ label: 'Дублировать товар', onclick: function () {
      CC.CT.addItem({ name: it.name + ' (копия)', qty: it.qty, weightTotal: it.weightTotal, priceCNY: it.priceCNY, priceRUB: it.priceRUB, note: it.note, marketplaceUrl: it.marketplaceUrl, photos: (it.photos || []).slice(), tags: (it.tags || []).slice(), offers: JSON.parse(JSON.stringify(it.offers || [])), list: it.list, group: it.group });
      CC.render(); mtoast('Товар продублирован');
    } });
    rows.push({ label: 'Удалить товар', dgr: true, onclick: function () {
      var snap = JSON.parse(JSON.stringify(CC.S.cartV2.items));
      CC.CT.removeItem(id); CC.render(); mtoast('Товар удалён');
      var host = document.getElementById('toasts'); var t = host && host.lastElementChild;
      if (t) { var b = document.createElement('button'); b.textContent = 'Отменить'; b.onclick = function () { CC.S.cartV2.items = snap; CC.CT.save(); CC.render(); t.remove(); }; t.appendChild(b); }
    } });
    openSheet(it.name || 'Товар', rows);
  }

  var pull = document.createElement('div'); pull.id = 'pull';
  pull.innerHTML = '<span class="spin"></span><span id="pullTxt">Тяните вниз для обновления</span>';
  document.body.appendChild(pull);
  var py0 = null, pdy = 0, pready = false;
  document.addEventListener('touchstart', function (e) {
    if (window.scrollY > 1) return;
    if (e.target.closest && e.target.closest('input,textarea,select,.tblwrap,.cc-olist,#mbar,#msheet,.modal,#gate,#drawer,#side,.side')) return;
    py0 = e.touches[0].clientY; pdy = 0; pready = false;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (py0 === null) return;
    pdy = e.touches[0].clientY - py0;
    if (pdy > 8 && window.scrollY <= 0) {
      e.preventDefault(); pull.classList.add('on'); pready = pdy > 70;
      document.getElementById('pullTxt').textContent = pready ? 'Отпустите для обновления' : 'Тяните вниз для обновления';
    }
  }, { passive: false });
  document.addEventListener('touchend', function () {
    if (py0 === null) return;
    py0 = null; pull.classList.remove('on');
    if (pready) doRefresh();
    pready = false; pdy = 0;
  }, { passive: true });
  function doRefresh() {
    buzz(10);
    if (isCalc() && window.CC && CC.render) { CC.render(); mtoast('Обновлено'); }
    var sr = document.getElementById('subRefresh'); if (sr) sr.click();
    var dr = document.getElementById('dRefresh'); if (dr) dr.click();
    if (!isCalc() && !sr && !dr) mtoast('Обновлено');
  }

  function boot() {
    handleConfirm();
    gateAuth();
    indexAuth();
    if (isCalc()) {
      hashRoute();
      buildBar();
      syncBodyClass();
      verifyBanner();
      if (CC.render && !CC.__mobWrap) {
        CC.__mobWrap = 1;
        var orig = CC.render;
        CC.render = function () { var r = orig.apply(this, arguments); setTimeout(updateBar, 0); return r; };
      }
    } else {
      /* на кабинете и других страницах панельку калькулятора не включаем,
         чтобы не прятать их собственное меню */
      document.body.classList.remove('has-mbar');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
