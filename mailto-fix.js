/* mailto-fix.js — заменяет mailto-ссылки на форму обращения через сервер.
   Не зависит от почтовой программы на компьютере пользователя.
   Показывает точную причину, если письмо не ушло. */
(function () {
  "use strict";
  var API = 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
  var SUPPORT = '';

  fetch(API + '/public/config')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) { if (cfg && cfg.contacts && cfg.contacts.mail) SUPPORT = cfg.contacts.mail; })
    .catch(function () {});

  var css = document.createElement('style');
  css.textContent =
    '.mf-back{position:fixed;inset:0;background:rgba(38,37,31,.5);z-index:900;display:none;align-items:center;justify-content:center;padding:16px}' +
    '.mf-back.on{display:flex}' +
    '.mf-win{background:#fff;border-radius:10px;max-width:440px;width:100%;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.25);font:14px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#26251F;max-height:92vh;overflow:auto}' +
    '.mf-win h3{margin:0 0 4px;font-size:17px;color:#2F5239}' +
    '.mf-to{font-size:12.5px;color:#6B675B;margin-bottom:12px}' +
    '.mf-to b{color:#3E6B8A}' +
    '.mf-win label{display:block;font-size:11px;font-weight:700;color:#6B675B;margin:8px 0 3px;text-transform:uppercase;letter-spacing:.3px}' +
    '.mf-win input,.mf-win textarea{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #E0DBCC;border-radius:6px;font:14px/1.4 inherit;color:#26251F;background:#FBFAF6}' +
    '.mf-win input:focus,.mf-win textarea:focus{outline:none;border-color:#3F6B4C;box-shadow:inset 0 0 0 1px #3F6B4C}' +
    '.mf-win textarea{min-height:90px;resize:vertical}' +
    '.mf-row{display:flex;gap:8px;margin-top:14px}' +
    '.mf-send{flex:1;border:none;background:#3F6B4C;color:#fff;padding:11px;border-radius:6px;font-weight:700;cursor:pointer}' +
    '.mf-send:hover{filter:brightness(1.07)}' +
    '.mf-send:disabled{opacity:.5;cursor:not-allowed}' +
    '.mf-copy{border:1px solid #3F6B4C;background:#fff;color:#2F5239;padding:11px 12px;border-radius:6px;font-weight:700;cursor:pointer}' +
    '.mf-copy:hover{background:#E4EDE5}' +
    '.mf-x{border:none;background:none;color:#9B9689;font-size:20px;cursor:pointer;padding:4px 8px}' +
    '.mf-x:hover{color:#B4503C}' +
    '.mf-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}' +
    '.mf-msg{font-size:12.5px;margin-top:10px;min-height:16px;font-weight:600}' +
    '.mf-msg.ok{color:#2F5239}.mf-msg.bad{color:#B4503C}';
  document.head.appendChild(css);

  var back = document.createElement('div');
  back.className = 'mf-back';
  back.innerHTML =
    '<div class="mf-win">' +
    '<div class="mf-head"><h3>Написать в поддержку</h3><button type="button" class="mf-x" data-mf="close">✕</button></div>' +
    '<div class="mf-to">Письмо уйдёт на <b data-mf="to">адрес поддержки</b> прямо с сайта — почтовая программа не нужна.</div>' +
    '<label>Ваш email (для ответа)</label><input type="email" data-mf="email" placeholder="you@mail.ru">' +
    '<label>Ваше имя</label><input type="text" data-mf="name" placeholder="Как к вам обращаться">' +
    '<label>Тема</label><input type="text" data-mf="subject" placeholder="Коротко о вопросе">' +
    '<label>Сообщение</label><textarea data-mf="message" placeholder="Опишите вопрос или проблему"></textarea>' +
    '<div class="mf-row"><button type="button" class="mf-send" data-mf="send">Отправить</button><button type="button" class="mf-copy" data-mf="copy">Скопировать адрес</button></div>' +
    '<div class="mf-msg" data-mf="msg"></div>' +
    '</div>';
  document.body.appendChild(back);

  function field(n) { return back.querySelector('[data-mf="' + n + '"]'); }
  function msg(text, kind) { var m = field('msg'); m.textContent = text; m.className = 'mf-msg ' + (kind || ''); }

  function openBox(addr, subject) {
    field('to').textContent = addr || SUPPORT || 'адрес поддержки';
    field('subject').value = subject || '';
    field('message').value = '';
    msg('', '');
    back.classList.add('on');
    setTimeout(function () { field('email').focus(); }, 60);
  }
  function closeBox() { back.classList.remove('on'); }

  back.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mf]');
    if (!b) { if (e.target === back) closeBox(); return; }
    var a = b.getAttribute('data-mf');
    if (a === 'close') closeBox();
    if (a === 'copy') {
      var addr = field('to').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(addr).then(function () { msg('Адрес скопирован: ' + addr, 'ok'); });
      else msg('Скопируйте адрес вручную: ' + addr, 'ok');
    }
    if (a === 'send') {
      var email = field('email').value.trim();
      var message = field('message').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg('Укажите корректный email для ответа', 'bad'); return; }
      if (message.length < 10) { msg('Опишите вопрос подробнее (минимум 10 символов)', 'bad'); return; }
      b.disabled = true; msg('Отправляю…', '');
      fetch(API + '/support/send', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          email: email,
          name: field('name').value.trim(),
          subject: field('subject').value.trim() || 'Обращение из личного кабинета',
          message: message
        })
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          b.disabled = false;
          if (d.sent && d.mailed) { msg('Отправлено. Ответим на ' + email, 'ok'); setTimeout(closeBox, 1800); }
          else if (d.sent) { msg('Обращение сохранено, но письмо не ушло: ' + (d.mailError || 'почта не настроена на сервере'), 'bad'); }
          else msg(d.error || 'Не удалось отправить', 'bad');
        })
        .catch(function () { b.disabled = false; msg('Ошибка связи. Попробуйте ещё раз', 'bad'); });
    }
  });

  /* Перехватываем mailto раньше, чем браузер откроет почтовую программу */
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href^="mailto:"]');
    var btn = e.target.closest && e.target.closest('button[onclick*="mailto"], [data-mailto]');
    if (!link && !btn) return;
    e.preventDefault();
    e.stopPropagation();
    var href = link ? link.getAttribute('href') : (btn.getAttribute('data-mailto') || '');
    var addr = '';
    var subject = '';
    var raw = String(href).replace(/^mailto:/i, '');
    var parts = raw.split('?');
    if (parts[0] && parts[0].indexOf('@') > 0) addr = parts[0];
    if (parts[1]) {
      var m = parts[1].match(/subject=([^&]*)/i);
      if (m) { try { subject = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (err2) { subject = m[1]; } }
    }
    openBox(addr, subject);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeBox();
  });
})();
