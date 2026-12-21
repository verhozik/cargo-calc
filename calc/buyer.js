/* buyer.js — заявка выкупщику: текст, печать в PDF без внешних библиотек, шаблоны, история.
   Версия 2: PDF формируется локальным окном печати браузера, никаких CDN и jsPDF. */
(function (C) {
  "use strict";
  var U = C.U, CT = C.CT, esc = U.esc, fmt = U.fmt, N = U.N;
  var B = C.B = {};
  B.TPL_KEY = 'cargo_buyer_templates';
  B.HIS_KEY = 'cargo_buyer_history';
  B.MAX_HIS = 50;

  function templates() {
    var t = U.read(B.TPL_KEY, null);
    if (!Array.isArray(t) || !t.length) t = [{ id: 'default', name: 'Стандартный', header: 'Заявка на выкуп товаров', footer: 'Подтвердите получение заявки и сроки доставки.' }];
    return t;
  }
  function saveTemplates(t) { U.write(B.TPL_KEY, t); }
  function history() { var h = U.read(B.HIS_KEY, []); return Array.isArray(h) ? h : []; }
  function pushHistory(rec) { var h = history(); h.unshift(rec); if (h.length > B.MAX_HIS) h.length = B.MAX_HIS; U.write(B.HIS_KEY, h); }
  function curSym(c) { return c === 'CNY' ? '¥' : c === 'USD' ? '$' : c === 'USDT' ? '₮' : '₽'; }
  function stamp() { return new Date().toISOString().slice(0, 10); }

  /* ---------- сборка текста заявки ---------- */
  B.build = function (listId, opts) {
    opts = opts || {};
    var items = listId ? CT.getItemsInList(listId) : CT.getFilteredItems();
    if (!items.length) return null;
    var tpls = templates();
    var tpl = tpls.find(function (t) { return t.id === (opts.template || 'default'); }) || tpls[0];
    var bySup = {};
    items.forEach(function (it) {
      var b = CT.getBestOffer(it.id); if (!b) return;
      var o = b.offer, c = b.calc;
      var sup = o.supplier || 'Поставщик';
      (bySup[sup] = bySup[sup] || []).push({
        name: it.name, qty: parseInt(it.qty) || 1, price: o.price, cur: o.currency, url: o.url,
        china: o.chinaDelivery, rf: o.rfDelivery, days: c.days, origin: c.origin, note: it.note
      });
    });
    var text = '';
    if (tpl.header) text += tpl.header + '\n\n';
    if (opts.contact) text += 'Контакт: ' + opts.contact + '\n';
    if (opts.address) text += 'Адрес доставки: ' + opts.address + '\n';
    if (opts.contact || opts.address) text += '\n';
    Object.keys(bySup).forEach(function (s) {
      text += 'Поставщик: ' + s + '\n';
      bySup[s].forEach(function (x, i) {
        text += (i + 1) + '. ' + x.name + ' — ' + x.qty + ' шт';
        if (x.price) text += ' × ' + fmt(x.price) + ' ' + curSym(x.cur);
        if (x.origin === 'cn' && N(x.china) > 0) text += ' · доставка по Китаю ' + fmt(x.china) + ' ¥';
        if (x.origin === 'ru' && N(x.rf) > 0) text += ' · доставка по РФ ' + fmt(x.rf) + ' ₽';
        if (x.days) text += ' · срок ' + x.days + ' дн';
        text += '\n';
        if (x.note) text += '   примечание: ' + x.note + '\n';
        if (x.url) text += '   ' + x.url + '\n';
      });
      text += '\n';
    });
    var st = CT.getStats(listId);
    text += 'Итого: ' + fmt(st.totalPrice) + ' ₽\nПозиций: ' + st.items + ' · штук: ' + st.totalQty;
    if (st.totalWeight) text += ' · вес: ' + fmt(st.totalWeight) + ' кг';
    text += '\n';
    if (st.totalSavings > 0) text += 'Экономия на сравнении: ' + fmt(st.totalSavings) + ' ₽\n';
    if (tpl.footer) text += '\n' + tpl.footer;
    text += C.brand.textFooter();
    return { text: text, bySup: bySup, stats: st, template: tpl };
  };

  /* ---------- основное окно ---------- */
  B.openDialog = function (listId) {
    var res = B.build(listId);
    if (!res) { C.fx.toast('Нет товаров для заявки'); return; }
    var tpls = templates();
    var opts = tpls.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; }).join('');
    C.A.open('Заявка выкупщику',
      '<div class="cc-form">'
      + '<div class="r2"><div><label>Шаблон</label><select id="bTpl">' + opts + '</select></div>'
      + '<div><label>Контакт</label><input id="bContact" type="text" placeholder="Телефон или ник"></div></div>'
      + '<div><label>Адрес доставки (необязательно)</label><input id="bAddr" type="text"></div>'
      + '<textarea id="bText" rows="14" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px">' + esc(res.text) + '</textarea>'
      + '<div class="btnrow">'
      + '<button class="btn" id="bCopy">Копировать</button>'
      + '<button class="btn" id="bTxt">Скачать txt</button>'
      + '<button class="btn btn-primary" id="bPrint">Печать и PDF</button>'
      + '<button class="btn" id="bHis">История</button>'
      + '<button class="btn" id="bTplEdit">Шаблоны</button>'
      + '</div></div>');
    var cur = res;
    function rebuild() {
      cur = B.build(listId, { template: U.$('bTpl').value, contact: U.$('bContact').value.trim(), address: U.$('bAddr').value.trim() }) || cur;
      U.$('bText').value = cur.text;
    }
    U.$('bTpl').onchange = rebuild;
    U.$('bContact').oninput = rebuild;
    U.$('bAddr').oninput = rebuild;
    function remember() {
      pushHistory({ id: Date.now(), date: new Date().toISOString(), text: cur.text, items: cur.stats.items, total: cur.stats.totalPrice, template: cur.template.name });
    }
    U.$('bCopy').onclick = function () {
      var ta = U.$('bText'); ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
      else C.fx.toast('Скопируйте вручную');
      remember();
    };
    U.$('bTxt').onclick = function () { U.download('zayavka-' + stamp() + '.txt', U.$('bText').value, 'text/plain;charset=utf-8'); remember(); };
    U.$('bPrint').onclick = function () { B.print(res2html(cur)); remember(); };
    U.$('bHis').onclick = B.showHistory;
    U.$('bTplEdit').onclick = B.showTemplates;
  };

  /* ---------- печатная форма (PDF через браузер) ---------- */
  function res2html(res) {
    var h = '<h1>' + esc((res.template && res.template.header) || 'Заявка на выкуп товаров') + '</h1>'
      + '<p class="meta">Дата: ' + new Date().toLocaleDateString('ru-RU') + ' · Карго Калькулятор · ' + esc(C.site) + '</p>';
    Object.keys(res.bySup).forEach(function (s) {
      h += '<h2>Поставщик: ' + esc(s) + '</h2><table><tr><th>Товар</th><th>Кол-во</th><th>Цена</th><th>Доставка</th><th>Срок</th><th>Ссылка</th></tr>';
      res.bySup[s].forEach(function (x) {
        h += '<tr><td>' + esc(x.name) + '</td><td>' + x.qty + ' шт</td><td>' + (x.price ? fmt(x.price) + ' ' + curSym(x.cur) : '—') + '</td><td>'
          + (x.origin === 'ru' ? (N(x.rf) > 0 ? fmt(x.rf) + ' ₽ по РФ' : 'включена') : (N(x.china) > 0 ? fmt(x.china) + ' ¥ по Китаю' : '—')) + '</td><td>'
          + (x.days ? x.days + ' дн' : '—') + '</td><td>' + (x.url ? '<span style="word-break:break-all">' + esc(x.url) + '</span>' : '—') + '</td></tr>';
      });
      h += '</table>';
    });
    h += '<p class="total">Итого: ' + fmt(res.stats.totalPrice) + ' ₽ · позиций ' + res.stats.items + ' · штук ' + res.stats.totalQty
      + (res.stats.totalWeight ? ' · вес ' + fmt(res.stats.totalWeight) + ' кг' : '') + '</p>';
    if (res.stats.totalSavings > 0) h += '<p class="save">Экономия на сравнении: ' + fmt(res.stats.totalSavings) + ' ₽</p>';
    if (res.template && res.template.footer) h += '<p class="foot">' + esc(res.template.footer) + '</p>';
    return h;
  }

  B.print = function (bodyHtml) {
    var w = window.open('', '_blank');
    if (!w) { C.fx.toast('Разрешите всплывающие окна для печати'); return; }
    var html = '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>Заявка выкупщику</title><style>'
      + 'body{font:13px/1.5 Arial,Helvetica,sans-serif;color:#1c1c1c;margin:0;padding:14mm}'
      + 'h1{font-size:18px;margin:0 0 4mm}h2{font-size:14px;margin:6mm 0 2mm}'
      + '.meta{color:#666;font-size:11px;margin:0 0 6mm}'
      + 'table{width:100%;border-collapse:collapse;font-size:12px}'
      + 'th,td{border:1px solid #bbb;padding:2mm 2.5mm;text-align:left;vertical-align:top}'
      + 'th{background:#f2f2f2;font-size:10.5px;text-transform:uppercase;letter-spacing:.03em}'
      + '.total{font-size:14px;font-weight:700;margin:6mm 0 0}.save{color:#1d6b3c;margin:2mm 0 0}'
      + '.foot{color:#555;margin:6mm 0 0;white-space:pre-line}'
      + '@media print{body{padding:8mm}}'
      + '</style></head><body>' + bodyHtml
      + '<scr' + 'ipt>window.onload=function(){setTimeout(function(){window.print();},250);};</scr' + 'ipt>'
      + '</body></html>';
    w.document.write(html); w.document.close();
    C.fx.toast('Откроется окно печати: выберите «Сохранить как PDF»');
  };

  /* ---------- история ---------- */
  B.showHistory = function () {
    var h = history();
    if (!h.length) { C.fx.toast('История пуста'); return; }
    var html = '<div class="cc-form"><div class="cc-mgr">';
    h.forEach(function (x) {
      var d = new Date(x.date);
      html += '<div class="mrow"><span class="nm">' + d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + ' · ' + x.items + ' поз · ' + fmt(x.total) + ' ₽</span>'
        + '<button class="btn" data-hopen="' + x.id + '">Открыть</button>'
        + '<button class="btn" data-hdel="' + x.id + '">Удалить</button></div>';
    });
    html += '</div></div>';
    C.A.open('История заявок', html);
    U.$('dBody').querySelectorAll('[data-hopen]').forEach(function (b) {
      b.onclick = function () {
        var x = h.find(function (y) { return String(y.id) === b.getAttribute('data-hopen'); });
        if (!x) return;
        C.A.open('Заявка от ' + new Date(x.date).toLocaleString('ru-RU'),
          '<div class="cc-form"><textarea rows="18" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px" id="hText">' + esc(x.text) + '</textarea>'
          + '<div class="btnrow"><button class="btn" id="hCopy">Копировать</button><button class="btn" id="hClose">Закрыть</button></div></div>');
        U.$('hCopy').onclick = function () {
          var ta = U.$('hText'); ta.select();
          if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
          else C.fx.toast('Скопируйте вручную');
        };
        U.$('hClose').onclick = C.A.close;
      };
    });
    U.$('dBody').querySelectorAll('[data-hdel]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-hdel');
        U.write(B.HIS_KEY, history().filter(function (y) { return String(y.id) !== id; }));
        B.showHistory();
      };
    });
  };

  /* ---------- шаблоны ---------- */
  B.showTemplates = function () {
    var tpls = templates();
    var html = '<div class="cc-form"><div class="cc-mgr">';
    tpls.forEach(function (t) {
      html += '<div class="mrow"><span class="nm">' + esc(t.name) + '</span>'
        + '<button class="btn" data-tedit="' + t.id + '">Изменить</button>'
        + (t.id !== 'default' ? '<button class="btn" data-tdel="' + t.id + '">Удалить</button>' : '')
        + '</div>';
    });
    html += '</div><div class="btnrow"><button class="btn btn-primary" id="tNew">Новый шаблон</button></div></div>';
    C.A.open('Шаблоны заявок', html);
    U.$('tNew').onclick = function () { B.editTemplate(null); };
    U.$('dBody').querySelectorAll('[data-tedit]').forEach(function (b) { b.onclick = function () { B.editTemplate(b.getAttribute('data-tedit')); }; });
    U.$('dBody').querySelectorAll('[data-tdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Удалить шаблон?')) return;
        saveTemplates(templates().filter(function (t) { return t.id !== b.getAttribute('data-tdel'); }));
        B.showTemplates();
      };
    });
  };

  B.editTemplate = function (id) {
    var tpls = templates();
    var t = id ? tpls.find(function (x) { return x.id === id; }) : { name: '', header: '', footer: '' };
    if (!t) return;
    C.A.open(id ? 'Шаблон' : 'Новый шаблон',
      '<div class="cc-form"><div><label>Название</label><input id="tName" type="text" value="' + esc(t.name) + '"></div>'
      + '<div><label>Шапка</label><textarea id="tHeader" rows="2">' + esc(t.header || '') + '</textarea></div>'
      + '<div><label>Подвал</label><textarea id="tFooter" rows="2">' + esc(t.footer || '') + '</textarea></div>'
      + '<div class="btnrow"><button class="btn" id="tCancel">Отмена</button><button class="btn btn-primary" id="tSave">Сохранить</button></div></div>');
    U.$('tCancel').onclick = function () { B.showTemplates(); };
    U.$('tSave').onclick = function () {
      var name = U.$('tName').value.trim();
      if (!name) { C.fx.toast('Введите название'); return; }
      var data = { id: t.id || ('tpl_' + Date.now()), name: name, header: U.$('tHeader').value, footer: U.$('tFooter').value };
      var arr = templates();
      var i = arr.findIndex(function (x) { return x.id === data.id; });
      if (i >= 0) arr[i] = data; else arr.push(data);
      saveTemplates(arr);
      B.showTemplates();
      C.fx.toast('Шаблон сохранён');
    };
  };
})(window.CC);
