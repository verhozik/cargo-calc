/* buyer.js — умная заявка выкупщику с экспортом в PDF, шаблонами и историей.
   PDF генерируется на клиенте через jsPDF (без сервера).
   Шаблоны сохраняются в localStorage.
   История заявок — последние 50. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, CT = C.CT;
  var B = C.B = {};

  B.STORAGE_KEY = 'cargo_buyer_history';
  B.TEMPLATES_KEY = 'cargo_buyer_templates';
  B.MAX_HISTORY = 50;

  // ---------- ШАБЛОНЫ ----------
  B.getTemplates = function () {
    return U.read(B.TEMPLATES_KEY, [
      {
        id: 'default',
        name: 'Стандартный',
        header: 'Заявка на выкуп товаров',
        footer: 'Пожалуйста, подтвердите получение и сроки доставки.'
      }
    ]);
  };

  B.saveTemplate = function (tmpl) {
    var tpls = B.getTemplates();
    var i = tpls.findIndex(function (t) { return t.id === tmpl.id; });
    if (i >= 0) tpls[i] = tmpl;
    else tpls.push(Object.assign({ id: 'tpl_' + Date.now() }, tmpl));
    U.write(B.TEMPLATES_KEY, tpls);
  };

  B.deleteTemplate = function (id) {
    var tpls = B.getTemplates().filter(function (t) { return t.id !== id; });
    U.write(B.TEMPLATES_KEY, tpls);
  };

  // ---------- ИСТОРИЯ ----------
  B.getHistory = function () {
    return U.read(B.STORAGE_KEY, []);
  };

  B.addToHistory = function (req) {
    var h = B.getHistory();
    h.unshift({
      id: Date.now(),
      date: new Date().toISOString(),
      text: req.text,
      items: req.itemsCount,
      total: req.total,
      template: req.templateName
    });
    if (h.length > B.MAX_HISTORY) h = h.slice(0, B.MAX_HISTORY);
    U.write(B.STORAGE_KEY, h);
  };

  // ---------- ФОРМИРОВАНИЕ ТЕКСТА ----------
  B.buildText = function (listId, options) {
    var items = listId ? CT.getItemsInList(listId) : CT.getFilteredItems();
    if (!items.length) return null;

    options = options || {};
    var tpls = B.getTemplates();
    var tmpl = tpls.find(function (t) { return t.id === (options.template || 'default'); }) || tpls[0];

    // Группируем по поставщикам
    var bySup = {};
    items.forEach(function (item) {
      var best = CT.getBestOffer(item.id);
      if (!best) return;
      var sup = best.offer.supplier || 'Поставщик';
      if (!bySup[sup]) bySup[sup] = [];
      bySup[sup].push({
        name: item.name,
        qty: parseInt(item.qty) || 1,
        price: best.offer.price,
        cur: best.offer.currency,
        url: best.offer.url,
        china: best.offer.chinaDelivery,
        weight: item.weightTotal,
        note: item.note
      });
    });

    var text = '';
    if (tmpl.header) text += tmpl.header + '\n\n';

    // Контактная информация (если есть)
    if (options.contact) {
      text += 'Контакт: ' + options.contact + '\n';
    }
    if (options.address) {
      text += 'Адрес доставки: ' + options.address + '\n';
    }
    if (options.contact || options.address) text += '\n';

    // Поставщики
    Object.keys(bySup).forEach(function (s, idx) {
      text += '━━━ Поставщик: ' + s + ' ━━━\n';
      bySup[s].forEach(function (x, i) {
        text += (i + 1) + '. ' + x.name + '\n';
        text += '   · ' + x.qty + ' шт × ' + x.price + ' ' + x.cur;
        if (x.china) text += ' · доставка ' + x.china + ' ¥';
        text += '\n';
        if (x.weight) text += '   · вес: ' + x.weight + ' кг\n';
        if (x.note) text += '   · ' + x.note + '\n';
        if (x.url) text += '   · ' + x.url + '\n';
      });
      text += '\n';
    });

    // Итоги
    var stats = CT.getStats(listId);
    text += '━━━━━━━━━━━━━━━━━━━━━━\n';
    text += 'Итого: ' + U.fmt(stats.totalPrice) + ' ₽\n';
    text += 'Количество позиций: ' + stats.items + '\n';
    text += 'Штук всего: ' + stats.totalQty + '\n';
    if (stats.totalWeight) text += 'Общий вес: ' + U.fmt(stats.totalWeight) + ' кг\n';
    if (stats.totalSavings > 0) {
      text += 'Экономия на сравнении: ' + U.fmt(stats.totalSavings) + ' ₽\n';
    }

    if (tmpl.footer) text += '\n' + tmpl.footer;
    text += C.brand.textFooter();

    return {
      text: text,
      bySup: bySup,
      stats: stats,
      templateName: tmpl.name
    };
  };

  // ---------- ОСНОВНОЕ ОКНО ----------
  B.openDialog = function (listId) {
    var result = B.buildText(listId);
    if (!result) {
      C.fx.toast('Нет товаров для заявки');
      return;
    }

    var tpls = B.getTemplates();
    var tplOpts = tpls.map(function (t) {
      return '<option value="' + t.id + '">' + C.U.esc(t.name) + '</option>';
    }).join('');

    C.A.open('📋 Заявка выкупщику',
      '<div class="modal-form">'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
      + '<label>Шаблон<select id="bTpl" style="width:100%">' + tplOpts + '</select></label>'
      + '<label>Контакт<input id="bContact" type="text" placeholder="Телефон/Telegram" style="width:100%"></label>'
      + '</div>'
      + '<label>Адрес доставки (опционально)<input id="bAddr" type="text" style="width:100%"></label>'
      + '<textarea id="bText" rows="14" style="width:100%;font-family:monospace;font-size:12px;padding:8px;border:1px solid #e0e0e0;border-radius:6px">' + C.U.esc(result.text) + '</textarea>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'
      + '<button class="btn" id="bCopy">📋 Копировать</button>'
      + '<button class="btn" id="bTxt">💾 .txt</button>'
      + '<button class="btn btn-primary" id="bPdf">📄 PDF</button>'
      + '<button class="btn" id="bHistory">📚 История</button>'
      + '<button class="btn" id="bTplEdit">⚙️ Шаблоны</button>'
      + '</div>'
      + '</div>');

    var currentResult = result;

    U.$('bTpl').onchange = function () {
      currentResult = B.buildText(listId, {
        template: this.value,
        contact: U.$('bContact').value,
        address: U.$('bAddr').value
      });
      U.$('bText').value = currentResult.text;
    };

    U.$('bContact').oninput = U.$('bAddr').oninput = function () {
      currentResult = B.buildText(listId, {
        template: U.$('bTpl').value,
        contact: U.$('bContact').value,
        address: U.$('bAddr').value
      });
      U.$('bText').value = currentResult.text;
    };

    U.$('bCopy').onclick = function () {
      U.$('bText').select();
      if (navigator.clipboard) {
        navigator.clipboard.writeText(U.$('bText').value).then(function () {
          C.fx.toast('Скопировано в буфер');
        });
      } else {
        document.execCommand('copy');
        C.fx.toast('Скопировано');
      }
    };

    U.$('bTxt').onclick = function () {
      U.download('zayavka-' + new Date().toISOString().slice(0, 10) + '.txt', U.$('bText').value, 'text/plain;charset=utf-8');
      B.addToHistory({
        text: currentResult.text,
        itemsCount: currentResult.stats.items,
        total: currentResult.stats.totalPrice,
        templateName: currentResult.templateName
      });
      C.fx.toast('TXT скачан');
    };

    U.$('bPdf').onclick = function () {
      B.generatePdf(currentResult);
      B.addToHistory({
        text: currentResult.text,
        itemsCount: currentResult.stats.items,
        total: currentResult.stats.totalPrice,
        templateName: currentResult.templateName
      });
    };

    U.$('bHistory').onclick = B.showHistory;
    U.$('bTplEdit').onclick = B.showTemplates;
  };

  // ---------- ГЕНЕРАЦИЯ PDF ----------
  B.generatePdf = function (result) {
    // Проверяем наличие jsPDF
    if (typeof window.jspdf === 'undefined') {
      // Загружаем jsPDF динамически
      var script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
      script.onload = function () { B.generatePdf(result); };
      script.onerror = function () { C.fx.toast('Не удалось загрузить PDF-генератор'); };
      document.head.appendChild(script);
      return;
    }

    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    var margin = 15;
    var y = margin;
    var pageWidth = 210;
    var contentWidth = pageWidth - 2 * margin;

    // Шрифт, поддерживающий кириллицу (встроенный)
    doc.setFont('helvetica');

    // Заголовок
    doc.setFontSize(16);
    doc.setTextColor(26, 115, 232);
    doc.text('Заявка на выкуп товаров', margin, y);
    y += 8;

    // Дата
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text('Дата: ' + new Date().toLocaleDateString('ru-RU'), margin, y);
    doc.text('Время: ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }), pageWidth - margin, y, { align: 'right' });
    y += 10;

    // Разделитель
    doc.setDrawColor(26, 115, 232);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    // Поставщики
    doc.setFontSize(11);
    doc.setTextColor(0);
    var suppliers = Object.keys(result.bySup);
    suppliers.forEach(function (sup) {
      if (y > 270) { doc.addPage(); y = margin; }
      doc.setFont('helvetica', 'bold');
      doc.text('Поставщик: ' + sup, margin, y);
      y += 5;
      doc.setFont('helvetica', 'normal');

      result.bySup[sup].forEach(function (x, i) {
        if (y > 275) { doc.addPage(); y = margin; }
        var line = (i + 1) + '. ' + x.name + ' - ' + x.qty + ' шт x ' + x.price + ' ' + x.cur;
        var lines = doc.splitTextToSize(line, contentWidth);
        doc.text(lines, margin + 2, y);
        y += lines.length * 4.5;
        if (x.url) {
          var urlLines = doc.splitTextToSize('   ' + x.url, contentWidth - 4);
          doc.setTextColor(100);
          doc.text(urlLines, margin + 2, y);
          y += urlLines.length * 4;
          doc.setTextColor(0);
        }
        y += 1;
      });
      y += 3;
    });

    // Итоги
    if (y > 250) { doc.addPage(); y = margin; }
    doc.setDrawColor(200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Итого: ' + U.fmt(result.stats.totalPrice) + ' RUB', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Позиций: ' + result.stats.items + ' | Штук: ' + result.stats.totalQty, margin, y);
    y += 4;
    if (result.stats.totalWeight) {
      doc.text('Общий вес: ' + U.fmt(result.stats.totalWeight) + ' kg', margin, y);
      y += 4;
    }
    if (result.stats.totalSavings > 0) {
      doc.setTextColor(67, 160, 71);
      doc.text('Экономия: ' + U.fmt(result.stats.totalSavings) + ' RUB', margin, y);
      doc.setTextColor(0);
      y += 4;
    }

    // Футер
    y += 5;
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text('Создано в Карго Калькулятор · ' + C.site, pageWidth / 2, 285, { align: 'center' });

    // Скачиваем
    doc.save('zayavka-' + new Date().toISOString().slice(0, 10) + '.pdf');
    C.fx.toast('PDF скачан');
  };

  // ---------- ИСТОРИЯ ----------
  B.showHistory = function () {
    var h = B.getHistory();
    if (!h.length) {
      C.fx.toast('История пуста');
      return;
    }

    var html = '<div style="max-height:400px;overflow-y:auto">';
    h.forEach(function (item) {
      var d = new Date(item.date);
      html += '<div style="padding:10px;border-bottom:1px solid #eee">'
        + '<div style="display:flex;justify-content:space-between;align-items:center">'
        + '<b>' + d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + '</b>'
        + '<small style="color:#999">' + C.U.esc(item.template) + '</small>'
        + '</div>'
        + '<div style="font-size:13px;color:#555">' + item.items + ' позиций · ' + U.fmt(item.total) + ' ₽</div>'
        + '<button class="btn btn-small" data-hist="' + item.id + '" style="margin-top:6px">Открыть</button>'
        + '</div>';
    });
    html += '</div>';

    C.A.open('📚 История заявок (' + h.length + ')', html);

    C.U.$('dBody').querySelectorAll('[data-hist]').forEach(function (btn) {
      btn.onclick = function () {
        var id = +btn.getAttribute('data-hist');
        var item = h.find(function (x) { return x.id === id; });
        if (!item) return;
        C.A.close();
        setTimeout(function () {
          C.A.open('Заявка от ' + new Date(item.date).toLocaleString('ru-RU'),
            '<textarea rows="20" style="width:100%;font-family:monospace;font-size:12px">' + C.U.esc(item.text) + '</textarea>'
            + '<button class="btn" id="histCopy" style="margin-top:8px">Копировать</button>');
          C.U.$('histCopy').onclick = function () {
            navigator.clipboard && navigator.clipboard.writeText(item.text);
            C.fx.toast('Скопировано');
          };
        }, 200);
      };
    });
  };

  // ---------- ШАБЛОНЫ ----------
  B.showTemplates = function () {
    var tpls = B.getTemplates();
    var html = '<button class="btn" id="addTpl" style="margin-bottom:12px">＋ Новый шаблон</button>';
    tpls.forEach(function (t) {
      html += '<div style="padding:10px;border:1px solid #eee;border-radius:6px;margin-bottom:8px">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">'
        + '<b>' + C.U.esc(t.name) + '</b>'
        + '<div style="display:flex;gap:4px">'
        + '<button class="btn btn-small" data-tpl-edit="' + t.id + '">✏️</button>'
        + (t.id !== 'default' ? '<button class="btn btn-small" data-tpl-del="' + t.id + '">🗑️</button>' : '')
        + '</div></div>'
        + '<div style="font-size:12px;color:#777">Заголовок: ' + C.U.esc(t.header || '(нет)') + '</div>'
        + '<div style="font-size:12px;color:#777">Футер: ' + C.U.esc(t.footer || '(нет)') + '</div>'
        + '</div>';
    });

    C.A.open('⚙️ Шаблоны заявок', html);

    C.U.$('addTpl').onclick = function () { B.editTemplate(null); };
    C.U.$('dBody').querySelectorAll('[data-tpl-edit]').forEach(function (btn) {
      btn.onclick = function () { B.editTemplate(btn.getAttribute('data-tpl-edit')); };
    });
    C.U.$('dBody').querySelectorAll('[data-tpl-del]').forEach(function (btn) {
      btn.onclick = function () {
        if (confirm('Удалить шаблон?')) {
          B.deleteTemplate(btn.getAttribute('data-tpl-del'));
          C.A.close();
          setTimeout(B.showTemplates, 100);
        }
      };
    });
  };

  B.editTemplate = function (id) {
    var tpls = B.getTemplates();
    var t = id ? tpls.find(function (x) { return x.id === id; }) : { name: '', header: '', footer: '' };
    if (!t) return;

    C.A.open(id ? 'Редактировать шаблон' : 'Новый шаблон',
      '<label>Название<input id="tName" type="text" value="' + C.U.esc(t.name) + '" style="width:100%"></label>'
      + '<label style="margin-top:8px;display:block">Заголовок (шапка)<textarea id="tHeader" rows="2" style="width:100%">' + C.U.esc(t.header || '') + '</textarea></label>'
      + '<label style="margin-top:8px;display:block">Футер (подвал)<textarea id="tFooter" rows="2" style="width:100%">' + C.U.esc(t.footer || '') + '</textarea></label>'
      + '<div style="display:flex;gap:8px;margin-top:12px">'
      + '<button class="btn" id="tCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="tSave">Сохранить</button>'
      + '</div>');

    C.U.$('tCancel').onclick = function () { C.A.close(); setTimeout(B.showTemplates, 100); };
    C.U.$('tSave').onclick = function () {
      if (!C.U.$('tName').value.trim()) { C.fx.toast('Введите название'); return; }
      B.saveTemplate({
        id: t.id,
        name: C.U.$('tName').value,
        header: C.U.$('tHeader').value,
        footer: C.U.$('tFooter').value
      });
      C.A.close();
      C.fx.toast('Шаблон сохранён');
      setTimeout(B.showTemplates, 100);
    };
  };

})(window.CC);
