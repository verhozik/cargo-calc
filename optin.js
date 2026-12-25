/* optin.js — согласие на рекламную рассылку.
   Добавляет галочку во все формы регистрации (главная, калькулятор, кабинет),
   подставляет optIn в запрос регистрации и даёт переключатель в кабинете.
   Галочка по умолчанию НЕ отмечена — согласие должно быть явным. */
(function () {
  'use strict';
  var API = window.CC_API || '';
  function $(id) { return document.getElementById(id); }
  function tok() { return localStorage.getItem('cargo_token'); }

  var st = document.createElement('style');
  st.textContent = '.optin-row{display:flex;gap:9px;align-items:flex-start;margin:12px 0 0;font:12.5px/1.5 inherit;color:var(--ink2,#6B675B);cursor:pointer}'
    + '.optin-row input{width:18px;height:18px;margin:1px 0 0;flex:none;accent-color:var(--green,#3F6B4C)}'
    + '@media(pointer:coarse){.optin-row input{width:22px;height:22px}}';
  document.head.appendChild(st);

  function consent() {
    var ids = ['optIndexChk', 'optGateChk', 'optAccChk'];
    for (var i = 0; i < ids.length; i++) {
      var c = $(ids[i]);
      if (c && c.checked && c.parentNode && c.parentNode.style.display !== 'none') return true;
    }
    return false;
  }

  /* подставляем согласие в тело запроса регистрации на любой странице */
  var nf = window.fetch;
  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (url.indexOf('/auth/register') >= 0 && init && typeof init.body === 'string') {
        var b = JSON.parse(init.body);
        b.optIn = consent();
        init = Object.assign({}, init, { body: JSON.stringify(b) });
      }
    } catch (e) {}
    return nf.call(window, input, init);
  };

  function mount(beforeId, rowId, chkId, tabRegId, tabLoginId) {
    var before = $(beforeId);
    if (!before || $(rowId)) return;
    var row = document.createElement('label');
    row.className = 'optin-row'; row.id = rowId; row.style.display = 'none';
    row.innerHTML = '<input type="checkbox" id="' + chkId + '"><span>Хочу получать новости сервиса и полезные письма о закупках из Китая. Отписаться можно в один клик в кабинете или по ссылке в письме.</span>';
    before.parentNode.insertBefore(row, before);
    function upd() {
      var reg = $(tabRegId);
      row.style.display = (reg && reg.classList.contains('on')) ? 'flex' : 'none';
    }
    var tr = $(tabRegId), tl = $(tabLoginId);
    if (tr) tr.addEventListener('click', function () { setTimeout(upd, 0); });
    if (tl) tl.addEventListener('click', function () { setTimeout(upd, 0); });
    if (window.MutationObserver && tr) new MutationObserver(upd).observe(tr, { attributes: true, attributeFilter: ['class'] });
    upd();
  }

  function cabinet() {
    var sec = $('sec-security');
    if (!sec || $('optInCard') || !tok()) return false;
    var card = document.createElement('div');
    card.className = 'card'; card.id = 'optInCard';
    card.innerHTML = '<div class="ch">Рассылка новостей</div>'
      + '<label class="optin-row" style="display:flex"><input type="checkbox" id="optInSwitch"><span>Получать новости сервиса и полезные письма о закупках. Служебные письма о подписке, оплате и безопасности приходят независимо от этой настройки.</span></label>'
      + '<div class="hint" id="optInState">Загружаю настройку…</div>';
    sec.appendChild(card);
    fetch(API + '/auth/me', { headers: { 'Authorization': 'Bearer ' + tok() } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.email) {
          $('optInSwitch').checked = d.mailOptIn === true;
          $('optInState').textContent = d.mailOptIn ? 'Вы подписаны на новости.' : 'Вы не подписаны на новости.';
        } else $('optInState').textContent = 'Войдите, чтобы управлять рассылкой.';
      })
      .catch(function () { var s = $('optInState'); if (s) s.textContent = 'Не удалось загрузить настройку.'; });
    $('optInSwitch').addEventListener('change', function () {
      var v = this.checked, sw = this;
      sw.disabled = true;
      fetch(API + '/auth/optin', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Authorization': 'Bearer ' + tok() }, body: JSON.stringify({ optIn: v }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          sw.disabled = false;
          if (d && typeof d.mailOptIn === 'boolean') {
            sw.checked = d.mailOptIn;
            $('optInState').textContent = d.mailOptIn ? 'Вы подписаны на новости.' : 'Вы отписаны от новостей.';
          } else $('optInState').textContent = (d && d.error) || 'Не удалось сохранить настройку.';
        })
        .catch(function () { sw.disabled = false; $('optInState').textContent = 'Ошибка связи, попробуйте ещё раз.'; });
    });
    return true;
  }

  function boot() {
    mount('aGo', 'optIndex', 'optIndexChk', 'tabReg', 'tabLogin');
    mount('gGo', 'optGate', 'optGateChk', 'gReg', 'gLogin');
    mount('liBtn', 'optAcc', 'optAccChk', 'tabReg', 'tabLogin');
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if (cabinet() || tries > 40) clearInterval(t);
    }, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
