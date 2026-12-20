/* views.js — разметка экранов.
   Редактор коробки: четыре сворачиваемые группы + полоса состава себестоимости.
   Поля связаны с подписями через for/id (aria). */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, esc = U.esc, fmt = U.fmt, N = U.N;
  var V = C.V = {};

  V.f = function (label, inner, id) {
    var wrap = '<div>';
    if (id) wrap += '<label for="' + id + '">' + label + '</label>';
    else wrap += '<label>' + label + '</label>';
    return wrap + inner + '</div>';
  };
  function injectId(inner, id) {
    return inner.replace(/<(input|select|textarea)(\s|>)/i, '<$1 id="' + id + '"$2');
  }
  V.fid = function (label, id, inner) { return V.f(label, injectId(inner, id), id); };

  V.srow = function (l, id, v) { return '<div class="srow"><span>' + l + '</span><b id="' + id + '">' + fmt(v) + ' ₽</b></div>'; };
  V.cur = function (b, field, curField, label) {
    return '<div><label for="f-' + field + '">' + label + '</label><div class="irow">'
      + '<input type="number" step="0.01" id="f-' + field + '" data-b="' + field + '" value="' + esc(b[field]) + '">'
      + '<select id="f-' + curField + '" data-b="' + curField + '" style="flex:0 0 62px">'
      + ['CNY','RUB','USD','USDT'].map(function (c) { return '<option' + (c === (b[curField]||'CNY') ? ' selected' : '') + '>' + c + '</option>'; }).join('')
      + '</select></div></div>';
  };
  V.statusBadge = function (s) {
    var m = { paid:['info','Оплачен'], warehouse:['warn','Склад'], transit:['warn','В пути'], received:['ok','Получен'], problem:['bad','Проблема'] };
    var x = m[s] || m.paid; return '<span class="badge ' + x[0] + '">' + x[1] + '</span>';
  };
  V.tariffOpts = function (b) {
    var comp = E.company(b.cargoId); if (!comp || !comp.tariffs) return '';
    return comp.tariffs.map(function (t, i) {
      return '<option value="' + i + '"' + (b.tariff && b.tariff.name === t.name ? ' selected' : '') + '>' + esc(t.name) + ' — ' + fmt(t.amount) + ' ' + ({CNY:'¥',RUB:'₽',USD:'$',USDT:'₮'}[t.currency]||'') + '/кг</option>';
    }).join('');
  };

  /* ---------- полоса состава себестоимости ---------- */
  V.paintComp = function (c) {
    var bar = U.$('compBar'), leg = U.$('compLeg');
    if (!bar || !leg) return;
    var t = c.totals;
    var parts = [
      { k:'Товары', v:t.goods, col:'var(--green)' },
      { k:'Доставка по Китаю', v:t.china, col:'var(--moss)' },
      { k:'Карго + ТК + прочее', v:t.cargo, col:'var(--amber)' },
      { k:'Комиссия', v:t.comm, col:'var(--steel)' }
    ];
    if (t.defectLoss > 0) parts.push({ k:'Потери по браку', v:t.defectLoss, col:'var(--clay)' });
    var total = parts.reduce(function (a, x) { return a + x.v; }, 0);
    if (total <= 0) {
      bar.innerHTML = '';
      leg.innerHTML = '<div class="r" style="color:var(--ink2)">Заполните цены и расходы — состав появится здесь.</div>';
      return;
    }
    bar.innerHTML = parts.filter(function (x) { return x.v > 0; }).map(function (x) {
      return '<i style="width:' + (x.v / total * 100).toFixed(2) + '%;background:' + x.col + '" title="' + x.k + ': ' + fmt(x.v) + ' ₽"></i>';
    }).join('');
    leg.innerHTML = parts.map(function (x) {
      return '<div class="r"><i style="background:' + x.col + '"></i><span class="k">' + x.k + '</span><span class="pct">' + Math.round(x.v / total * 100) + '%</span><b>' + fmt(x.v) + ' ₽</b></div>';
    }).join('');
  };

  /* ================= экраны ================= */
  V.boxes = function () {
    var list = S.boxes.filter(function (b) {
      if (S.status !== 'all' && (b.status||'paid') !== S.status) return false;
      if (S.q) { var hay = (b.name||'') + ' ' + (b.cellCode||'');
        (b.tracks||[]).forEach(function (t) { hay += ' ' + (t.trackCode||''); (t.items||[]).forEach(function (i) { hay += ' ' + (i.name||''); }); });
        if (hay.toLowerCase().indexOf(S.q) < 0) return false; }
      return true;
    });
    list.sort(function (a, b) {
      if (S.sort === 'name') return String(a.name).localeCompare(String(b.name), 'ru');
      if (S.sort === 'sum') return E.compute(b).totals.total - E.compute(a).totals.total;
      return N(b.id) - N(a.id);
    });
    var h = '<div class="topline"><h1>Коробки</h1><div class="sp"><button class="btn" data-act="newbox">＋ Новая коробка</button><button class="btn sec" data-act="searchall">Поиск по товарам</button><button class="btn sec" data-act="check">Проверка</button><button class="btn sec" data-act="export">Экспорт</button><button class="btn sec" data-act="import">Импорт</button></div></div>';
    h += '<div class="toolbar"><input type="search" id="q" placeholder="Поиск по коробкам, трекам, товарам…" value="' + esc(S.q) + '"><select id="fStatus"><option value="all">Все статусы</option><option value="paid">Оплачен</option><option value="warehouse">Склад</option><option value="transit">В пути</option><option value="received">Получен</option><option value="problem">Проблема</option></select><select id="fSort"><option value="new">Сначала новые</option><option value="name">По названию</option><option value="sum">По сумме</option></select><button class="btn sec sm" data-act="saveview">Сохранить вид</button></div>';
    if (S.views.length) h += '<div class="toolbar" style="position:static">' + S.views.map(function (v, i) { return '<button class="btn sec sm" data-act="loadview" data-i="' + i + '">' + esc(v.name) + '</button><button class="btn dgr sm" data-act="delview" data-i="' + i + '">✕</button>'; }).join('') + '</div>';
    if (C.auth.locked()) h += '<div class="note warn">Бесплатный тариф: 1 коробка, без экспорта. <a href="index.html#price">Подписка →</a></div>';
    else if (!C.auth.access()) h += '<div class="note ok">Trial: осталось ' + C.auth.trial().left + ' дн. полного доступа. <a href="index.html#price">Оформить подписку →</a></div>';
    h += '<div class="grid">' + (list.map(function (b) {
      var c = E.compute(b), comp = E.company(b.cargoId);
      var col = { paid:'var(--steel)', warehouse:'var(--amber)', transit:'var(--moss)', received:'var(--green)', problem:'var(--clay)' }[b.status||'paid'];
      return '<div class="card boxcard" data-act="open" data-id="' + b.id + '"><h3><span class="dot" style="background:' + col + '"></span>' + esc(b.name) + '</h3><div class="meta">' + esc(comp ? comp.name : 'Карго не выбрано') + (b.cellCode ? ' · ' + esc(b.cellCode) : '') + ' · ' + (b.tracks||[]).length + ' трек(ов)</div><div class="sum">' + fmt(c.totals.total) + ' ₽</div><div class="meta">' + V.statusBadge(b.status) + ' ' + c.totals.qty + ' шт · ' + fmt(c.totals.weight) + ' кг</div></div>';
    }).join('') || '<div class="empty">Коробок нет — создайте первую.</div>') + '</div>';
    return h;
  };

  V.editor = function () {
    var b = E.boxById(S.boxId); if (!b) { S.view = 'boxes'; return V.boxes(); }
    var c = E.compute(b);
    var h = '<div class="topline"><button class="btn sec sm" data-act="back">← Коробки</button><h1 style="flex:1;min-width:160px"><input id="boxName" aria-label="Название коробки" value="' + esc(b.name) + '" style="font-size:18px;font-weight:800;border:none;background:transparent;padding:2px 4px"></h1><div class="sp">' + V.statusBadge(b.status) + '<button class="btn sec sm" data-act="all2cart">В корзину</button><button class="btn sec sm" data-act="massrate">Курсы</button><button class="btn sec sm" data-act="copybox">Копия</button><button class="btn dgr sm" data-act="delbox">Удалить</button></div></div>';

    h += '<div class="editor"><div>';

    h += '<details class="group" open><summary>Основное</summary><div class="bd"><div class="tfields">'
      + V.fid('Карго-компания', 'f-boxCargo',
          '<select data-b="cargoId"><option value="">— не выбрано —</option>' + S.companies.map(function (x) { return '<option value="' + x.id + '"' + (x.id === b.cargoId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>')
      + V.fid('Ячейка склада', 'f-boxCell',
          '<input data-b="cellCode" value="' + esc(b.cellCode) + '" placeholder="A-123">')
      + V.fid('Тариф карго', 'f-boxTariff',
          '<select data-b="tariffIdx"><option value="">— не выбран —</option>' + V.tariffOpts(b) + '</select>')
      + V.fid('Статус', 'f-boxStatus',
          '<select data-b="status">' + ['paid','warehouse','transit','received','problem'].map(function (s) { return '<option value="' + s + '"' + (s === (b.status||'paid') ? ' selected' : '') + '>' + ({paid:'Оплачен',warehouse:'Склад',transit:'В пути',received:'Получен',problem:'Проблема'})[s] + '</option>'; }).join('') + '</select>')
      + V.fid('Дата заказа', 'f-boxDate',
          '<input type="date" data-b="date" value="' + esc(b.date) + '">')
      + V.fid('Дата прибытия', 'f-boxArrival',
          '<input type="date" data-b="arrival" value="' + esc(b.arrival) + '">')
      + V.fid('Треков ожидаем', 'f-boxTracksCount',
          '<input type="number" data-b="tracksCount" value="' + esc(b.tracksCount) + '">')
      + '</div></div></details>';

    h += '<details class="group"><summary>Деньги</summary><div class="bd"><div class="tfields">'
      + V.fid('Курс ¥ → ₽', 'f-boxRateCNY',
          '<input type="number" step="0.01" data-b="rateCNY" value="' + esc(b.rateCNY) + '">')
      + V.fid('Курс ₮ → ₽', 'f-boxRateUSDT',
          '<input type="number" step="0.01" data-b="rateUSDT" value="' + esc(b.rateUSDT) + '">')
      + V.fid('Курс $ → ₽', 'f-boxRateUSD',
          '<input type="number" step="0.01" data-b="rateUSD" value="' + esc(b.rateUSD) + '">')
      + V.fid('Комиссия, %', 'f-boxCommission',
          '<input type="number" step="0.1" data-b="commission" value="' + esc(b.commission) + '" placeholder="из настроек">')
      + V.fid('База комиссии', 'f-boxCommBase',
          '<select data-b="commBase"><option value="goods_delivery"' + ((b.commBase||'goods_delivery') === 'goods_delivery' ? ' selected' : '') + '>Товары + доставка</option><option value="goods"' + (b.commBase === 'goods' ? ' selected' : '') + '>Только товары</option></select>')
      + V.fid('Комиссия фикс, ₽', 'f-boxCommFixed',
          '<input type="number" step="0.01" data-b="commFixed" value="' + esc(b.commFixed) + '">')
      + V.fid('Комиссия мин, ₽', 'f-boxCommMin',
          '<input type="number" step="0.01" data-b="commMin" value="' + esc(b.commMin) + '">')
      + V.fid('Учёт брака', 'f-boxDefectMode',
          '<select data-b="defectMode"><option value="separate"' + ((b.defectMode||'separate') === 'separate' ? ' selected' : '') + '>Отдельно (убыток)</option><option value="spread"' + (b.defectMode === 'spread' ? ' selected' : '') + '>Распределить</option></select>')
      + '</div></div></details>';

    h += '<details class="group"><summary>Карго и расходы</summary><div class="bd"><div class="tfields">'
      + V.cur(b,'cargoTotal','cargoTotalCur','Карго, всего')
      + V.cur(b,'cargoDel','cargoDelCur','Доставка')
      + V.cur(b,'cargoPack','cargoPackCur','Упаковка')
      + V.cur(b,'cargoIns','cargoInsCur','Страховка')
      + V.cur(b,'cargoTrans','cargoTransCur','Перевалка')
      + V.cur(b,'cargoOther','cargoOtherCur','Другое')
      + V.cur(b,'deliveryTK','currencyTK','Доставка ТК')
      + V.cur(b,'deliveryExtra','currencyExtra','Прочее')
      + '</div><div class="hint">В расчёт берётся большее: строка «Карго» или сумма подпунктов. ТК и прочее учитываются всегда.</div>'
      + '<label style="margin-top:10px">Свои строки расходов</label>'
      + (b.extraCosts||[]).map(function (x, i) {
          return '<div class="exrow">'
            + '<input data-ex="name" data-i="' + i + '" value="' + esc(x.name) + '" placeholder="Название" aria-label="Название расхода ' + (i+1) + '">'
            + '<input type="number" step="0.01" data-ex="amount" data-i="' + i + '" value="' + esc(x.amount) + '" aria-label="Сумма">'
            + '<select data-ex="cur" data-i="' + i + '" aria-label="Валюта">' + ['CNY','RUB','USD','USDT'].map(function (cc) { return '<option' + (cc === (x.cur||'CNY') ? ' selected' : '') + '>' + cc + '</option>'; }).join('') + '</select>'
            + '<select data-ex="alloc" data-i="' + i + '" aria-label="Распределение">' + [['weight','по весу'],['qty','по кол-ву'],['value','по стоимости'],['equal','поровну']].map(function (o) { return '<option value="' + o[0] + '"' + ((x.alloc||'weight') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
            + '<button class="btn dgr sm" data-act="exdel" data-i="' + i + '" aria-label="Удалить расход">✕</button>'
            + '</div>';
        }).join('')
      + '<button class="btn sec sm" data-act="exadd">＋ Строка расхода</button>'
      + '</div></details>';

    h += '<details class="group"><summary>Габариты</summary><div class="bd"><div class="tfields">'
      + V.fid('Длина коробки, см', 'f-boxL',
          '<input type="number" data-b="boxL" value="' + esc(b.boxL) + '">')
      + V.fid('Ширина коробки, см', 'f-boxW',
          '<input type="number" data-b="boxW" value="' + esc(b.boxW) + '">')
      + V.fid('Высота коробки, см', 'f-boxH',
          '<input type="number" data-b="boxH" value="' + esc(b.boxH) + '">')
      + V.fid('Вес коробки, кг', 'f-boxTotalWeight',
          '<input type="number" step="0.01" data-b="totalWeight" value="' + esc(b.totalWeight) + '">')
      + V.fid('Порог плотности, кг/м³', 'f-boxDensity',
          '<input type="number" data-b="densityThreshold" value="' + esc(b.densityThreshold) + '">')
      + V.fid('Тариф за м³', 'f-boxTariffM3',
          '<input type="number" step="0.01" data-b="tariffM3" value="' + esc(b.tariffM3) + '">')
      + V.fid('Валюта тарифа м³', 'f-boxTariffM3Cur',
          '<select data-b="tariffM3Cur">' + ['USD','CNY','RUB','USDT'].map(function (x) { return '<option' + (x === (b.tariffM3Cur||'USD') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>')
      + '</div><div class="hint">Объём коробки: ' + fmt((N(b.boxL)*N(b.boxW)*N(b.boxH))/1e6) + ' м³ · плотность ' + fmt(E.volDensity(b)) + ' кг/м³</div></div></details>';

    var selN = Object.keys(S.sel).length;
    h += '<div class="bulkbar' + (selN ? ' on' : '') + '"><b>Выбрано: ' + selN + '</b>'
      + '<button class="btn sm dgr" data-act="bulkgdel">Удалить</button>'
      + '<button class="btn sm" data-act="bulkdefect">Брак / не пришло</button>'
      + '<button class="btn sm" data-act="bulkcart">В корзину</button>'
      + '<button class="btn sm" data-act="bulkclear">Снять</button></div>';

    (b.tracks||[]).forEach(function (t, ti) {
      var tr = c.tracks[ti] || { total:0, eff:0 }, open = S.open[t.id] !== false;
      h += '<div class="track" draggable="true" data-track="' + t.id + '"><div class="thead" data-act="toggle" data-id="' + t.id + '"><span style="cursor:grab;color:var(--ink3)">⠿</span><span class="code">' + esc(t.trackCode || 'Трек ' + (ti+1)) + '</span><span style="font-size:11px;color:var(--ink2)">' + (t.items||[]).length + ' поз · ' + fmt(tr.eff) + ' кг</span><span class="sub">' + fmt(tr.total) + ' ₽</span><button class="btn sec sm" data-act="trackup" data-id="' + t.id + '">↑</button><button class="btn sec sm" data-act="trackdn" data-id="' + t.id + '">↓</button><button class="btn sec sm" data-act="trackmenu" data-id="' + t.id + '">⋮</button></div>';
      if (open) {
        h += '<div class="tbody"><div class="tfields">'
          + V.fid('Номер трека', 'f-tc-' + t.id, '<input data-t="' + t.id + '" data-tf="trackCode" value="' + esc(t.trackCode) + '">')
          + V.fid('Вес упаковки, кг', 'f-tw-' + t.id, '<input type="number" step="0.01" data-t="' + t.id + '" data-tf="weight" value="' + esc(t.weight) + '">')
          + V.fid('Доставка по Китаю, ¥', 'f-tcd-' + t.id, '<input type="number" step="0.01" data-t="' + t.id + '" data-tf="chinaDelivery" value="' + esc(t.chinaDelivery) + '">')
          + V.fid('Длина, см', 'f-tl-' + t.id, '<input type="number" data-t="' + t.id + '" data-tf="length" value="' + esc(t.length) + '">')
          + V.fid('Ширина, см', 'f-twi-' + t.id, '<input type="number" data-t="' + t.id + '" data-tf="width" value="' + esc(t.width) + '">')
          + V.fid('Высота, см', 'f-th-' + t.id, '<input type="number" data-t="' + t.id + '" data-tf="height" value="' + esc(t.height) + '">')
          + '</div><div class="items">' + (t.items||[]).map(function (it, ii) { return V.itemCard(t, it, ii, c); }).join('') + '</div>'
          + '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn sec sm" data-act="additem" data-id="' + t.id + '">＋ Товар</button><button class="btn sec sm" data-act="favpick" data-id="' + t.id + '">Из избранного</button><button class="btn dgr sm" data-act="deltrack" data-id="' + t.id + '">Удалить трек</button></div></div>';
      }
      h += '</div>';
    });
    h += '<button class="btn" data-act="addtrack">＋ Добавить трек</button></div>';

    h += '<aside class="summary"><div class="card"><label>Итог по коробке</label><div class="tot" id="sumTotal">' + fmt(c.totals.total) + ' ₽</div>'
      + V.srow('Товары','sumGoods',c.totals.goods)
      + V.srow('Доставка по Китаю','sumChina',c.totals.china)
      + V.srow('Карго + ТК + прочее','sumCargo',c.totals.cargo)
      + V.srow('Комиссия','sumComm',c.totals.comm)
      + '<div class="srow"><span>Вес / штук / объём</span><b id="sumWQ">' + fmt(c.totals.weight) + ' кг · ' + c.totals.qty + ' · ' + fmt(c.totals.vol) + ' м³</b></div>'
      + '<label style="margin-top:10px">Состав себестоимости</label>'
      + '<div class="compbar" id="compBar"></div><div class="compleg" id="compLeg"></div>'
      + (c.totals.defectLoss > 0 ? '<div class="srow" style="margin-top:6px"><span style="color:var(--clay)">Потери по браку</span><b style="color:var(--clay)">' + fmt(c.totals.defectLoss) + ' ₽</b></div>' : '')
      + (c.prelim ? '<div class="note warn" style="margin:8px 0 0">Предварительно по тарифу</div>' : '')
      + (c.problems.length ? '<button class="btn dgr sm" style="width:100%;margin-top:8px" data-act="problems">Проблемы: ' + c.problems.length + '</button>' : '')
      + '<div style="display:grid;gap:6px;margin-top:12px"><button class="btn" data-act="savehist">В историю</button><button class="btn sec" data-act="csv">CSV</button><button class="btn sec" data-act="excel">Excel</button><button class="btn sec" data-act="labels">Этикетки</button><button class="btn sec" data-act="print">Печать / PDF</button></div></div></aside></div>';
    return h;
  };

  V.itemCard = function (t, it, ii, c) {
    var rec = c.items.find(function (x) { return x.it === it; }) || { total:0, per:0, margin:0 };
    var key = t.id + ':' + ii;
    var idName = 'f-in-' + t.id + '-' + ii;
    var idCny = 'f-ic-' + t.id + '-' + ii;
    var idRub = 'f-ir-' + t.id + '-' + ii;
    var idQty = 'f-iq-' + t.id + '-' + ii;
    var idW = 'f-iw-' + t.id + '-' + ii;
    var idTarget = 'f-it-' + t.id + '-' + ii;
    return '<div class="item' + (it.defect ? ' defect' : '') + '"><input type="checkbox" class="check" data-sel="' + key + '"' + (S.sel[key] ? ' checked' : '') + ' aria-label="Выбрать">'
      + (it.photos && it.photos.length ? '<div class="thumbs">' + it.photos.map(function (p, pi) { return '<img src="' + p + '" data-act="photo" data-t="' + t.id + '" data-i="' + ii + '" data-pi="' + pi + '" alt="Фото ' + (pi+1) + '">'; }).join('') + '</div>' : '')
      + '<label for="' + idName + '" class="sr-only">Название товара</label><input class="nm" id="' + idName + '" data-i="' + ii + '" data-t="' + t.id + '" data-if="name" value="' + esc(it.name) + '" placeholder="Название товара">'
      + '<div class="irow"><label for="' + idCny + '" class="sr-only">Цена ¥</label><input type="number" step="0.01" id="' + idCny + '" data-t="' + t.id + '" data-i="' + ii + '" data-if="priceCNY" value="' + esc(it.priceCNY) + '" placeholder="0"><span class="cur">¥</span><label for="' + idRub + '" class="sr-only">Цена ₽</label><input type="number" step="0.01" id="' + idRub + '" data-t="' + t.id + '" data-i="' + ii + '" data-if="priceRUB" value="' + esc(it.priceRUB) + '" placeholder="0"><span class="cur">₽</span></div>'
      + '<div class="irow"><label for="' + idQty + '" class="sr-only">Количество</label><input type="number" id="' + idQty + '" data-t="' + t.id + '" data-i="' + ii + '" data-if="qty" value="' + esc(it.qty||1) + '" placeholder="шт"><span class="cur">шт</span><label for="' + idW + '" class="sr-only">Вес</label><input type="number" step="0.001" id="' + idW + '" data-t="' + t.id + '" data-i="' + ii + '" data-if="weightTotal" value="' + esc(it.weightTotal) + '" placeholder="вес"><span class="cur">кг</span></div>'
      + '<div class="irow"><label for="' + idTarget + '" class="sr-only">Цена продажи за штуку</label><input type="number" step="0.01" id="' + idTarget + '" data-t="' + t.id + '" data-i="' + ii + '" data-if="targetPrice" value="' + esc(it.targetPrice) + '" placeholder="продажа/шт"><span class="cur">₽</span><button class="btn sec sm" data-act="itemmenu" data-t="' + t.id + '" data-i="' + ii + '" aria-label="Меню товара">⋮</button></div>'
      + '<div class="live"><b data-live="total">' + fmt(rec.total) + ' ₽</b><span data-live="per">' + fmt(rec.per) + ' ₽/шт</span><span class="marg" data-live="margin" style="color:' + (rec.margin >= 0 ? 'var(--green-d)' : 'var(--clay)') + '">' + (N(it.targetPrice) ? fmt(rec.margin) + ' ₽ маржа' : '') + '</span></div></div>';
  };

  V.goods = function () {
    return '<div class="topline"><h1>Быстрый расчёт товара</h1></div><div class="card" style="max-width:520px"><div class="tfields">'
      + V.fid('Цена товара, ¥', 'gPrice', '<input type="number" step="0.01" id="gPrice">')
      + V.fid('Вес, кг', 'gWeight', '<input type="number" step="0.01" id="gWeight">')
      + V.fid('Тариф доставки, ¥/кг', 'gTariff', '<input type="number" step="0.01" id="gTariff">')
      + V.fid('Курс ¥', 'gRate', '<input type="number" step="0.01" id="gRate" value="' + esc(S.settings.rateCNY||'12.5') + '">')
      + '</div><button class="btn" data-act="gcalc">Рассчитать</button><div id="gResult" style="margin-top:12px"></div></div>';
  };

  V.cart = function () {
    var p = E.cp(), t = E.cartTotals(), list = E.cartList();
    document.body.classList.toggle('ct-compact', p.compact);
    var h = '<div class="topline"><h1>Корзина</h1><div class="sp"><button class="btn" data-act="ctAdd">＋ Позиция</button><button class="btn sec" data-act="ctBuyer">Заявка выкупщику</button><button class="btn amb" data-act="ct2box">В коробку</button><button class="btn dgr" data-act="ctClear">Очистить</button></div></div>';
    h += '<div class="toolbar"><input type="search" id="cq" placeholder="Поиск по товару, поставщику, ссылке…" value="' + esc(S.cartQ) + '"><select id="cFilter"><option value="all">Все позиции</option><option value="multi">Есть сравнение</option><option value="noprice">Без цены</option><option value="issue">Проблемы приёмки</option></select><select id="cSort"><option value="name">По названию</option><option value="total">По сумме</option><option value="save">По экономии</option><option value="qty">По количеству</option></select>'
      + '<span class="tg">Курс ¥<input class="mini" type="number" step="0.01" id="cpRate" value="' + p.rate + '" aria-label="Курс юаня"></span>'
      + '<span class="tg">Карго ¥/кг<input class="mini" type="number" step="0.01" id="cpTariff" value="' + (p.tariff || '') + '" aria-label="Тариф карго"></span>'
      + '<span class="tg">Комиссия %<input class="mini" type="number" step="0.1" id="cpComm" value="' + (p.comm || '') + '" aria-label="Комиссия"></span>'
      + '<label class="tg"><input type="checkbox" id="cpSave"' + (p.savings ? ' checked' : '') + '> Экономия</label>'
      + '<label class="tg"><input type="checkbox" id="cpCompact"' + (p.compact ? ' checked' : '') + '> Компактно</label>'
      + '<button class="btn sec sm" data-act="ctCsv">CSV</button><button class="btn sec sm" data-act="ctSaveView">Сохранить вид</button></div>';
    if (S.cartViews.length) h += '<div class="toolbar" style="position:static">' + S.cartViews.map(function (v, i) { return '<button class="btn sec sm" data-act="ctLoadView" data-i="' + i + '">' + esc(v.name) + '</button><button class="btn dgr sm" data-act="ctDelView" data-i="' + i + '">✕</button>'; }).join('') + '</div>';
    h += '<div class="kpis"><div class="kpi"><b>' + t.items + '</b><span>Позиций</span></div><div class="kpi"><b>' + t.offers + '</b><span>Предложений</span></div><div class="kpi"><b>' + t.qty + '</b><span>Штук</span></div><div class="kpi"><b>' + fmt(t.sum) + ' ₽</b><span>По лучшим</span></div><div class="kpi"><b>' + fmt(t.save) + ' ₽</b><span>Экономия</span></div></div>';
    if (C.auth.locked()) h += '<div class="note warn">Бесплатный тариф: 1 позиция в корзине. <a href="index.html#price">Подписка →</a></div>';
    var selN = Object.keys(S.cartSel).length;
    h += '<div class="bulkbar' + (selN ? ' on' : '') + '"><b>Выбрано: ' + selN + '</b><button class="btn sm dgr" data-act="ctBulkDel">Удалить</button><button class="btn sm" data-act="ctBulkBox">В коробку</button><button class="btn sm" data-act="ctBulkClear">Снять</button></div>';
    if (!t.items) h += '<div class="empty">Корзина пуста. Добавьте позицию вручную, из меню товара «⋮ → В корзину» или кнопкой «В корзину» в коробке.</div>';
    list.forEach(function (x) {
      var it = x.it, e = x.e;
      h += '<div class="ct-item" draggable="true" data-cartitem="' + it.id + '"><div class="ct-head"><span class="grip" aria-hidden="true">⠿</span><input type="checkbox" data-ctsel="' + it.id + '"' + (S.cartSel[it.id] ? ' checked' : '') + ' aria-label="Выбрать"><input class="nm" data-ci="name" data-id="' + it.id + '" value="' + esc(it.name) + '" aria-label="Название"><span class="ct-meta">шт<input type="number" data-ci="qty" data-id="' + it.id + '" value="' + esc(it.qty||1) + '" aria-label="Количество">кг<input type="number" step="0.001" data-ci="weightTotal" data-id="' + it.id + '" value="' + esc(it.weightTotal) + '" aria-label="Вес"></span>'
        + (e.best ? '<span class="badge best" data-bestbadge="' + it.id + '">' + fmt(e.total) + ' ₽</span>' : '<span class="badge bad" data-bestbadge="' + it.id + '">нет цены</span>')
        + (p.savings && e.save > 0 ? '<span class="badge ok" data-savebadge="' + it.id + '">экономия ' + fmt(e.save) + ' ₽</span>' : '<span class="badge ok" data-savebadge="' + it.id + '" style="display:none"></span>')
        + recvBadge(it)
        + '<button class="btn sm" data-act="ctEdit" data-id="' + it.id + '">Править</button><button class="btn sm" data-act="ctRecv" data-id="' + it.id + '">Приёмка</button><button class="btn sm dgr" data-act="ctDel" data-id="' + it.id + '">✕</button></div>';
      h += '<div class="ct-head-row"><span></span><span>Поставщик</span><span>Цена ¥</span><span>Цена ₽</span><span>Дост. Китаю ¥</span><span style="text-align:right">Себестоимость</span><span></span></div>';
      (it.offers || []).forEach(function (o) {
        var cc = E.offerCalc(it, o, p), isBest = e.best && e.best.o === o;
        h += '<div class="ct-op' + (isBest ? ' best' : '') + '" data-op="' + o.id + '"><span class="star">' + (isBest ? '★' : '') + '</span>'
          + '<input data-co="supplier" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.supplier||'') + '" placeholder="Поставщик" aria-label="Поставщик">'
          + '<input type="number" step="0.01" data-co="priceCNY" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.priceCNY) + '" placeholder="0" aria-label="Цена в юанях">'
          + '<input type="number" step="0.01" data-co="priceRUB" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.priceRUB) + '" placeholder="0" aria-label="Цена в рублях">'
          + '<input type="number" step="0.01" data-co="chinaDelivery" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.chinaDelivery) + '" placeholder="0" aria-label="Доставка по Китаю">'
          + '<span class="land">' + fmt(cc.total) + ' ₽<small>' + fmt(cc.per) + ' ₽/шт</small></span><span class="acts"><button class="btn sm" data-act="ctOpEdit" data-id="' + it.id + '" data-oid="' + o.id + '" aria-label="Редактировать">⋮</button><button class="btn sm dgr" data-act="ctOpDel" data-id="' + it.id + '" data-oid="' + o.id + '" aria-label="Удалить">✕</button></span></div>';
        if (o.url) h += '<div class="ct-url"><a href="' + esc(o.url) + '" target="_blank" rel="noopener">' + esc(o.url) + '</a></div>';
      });
      h += '<button class="btn sm" data-act="ctOpAdd" data-id="' + it.id + '">＋ Предложение</button></div>';
    });
    return h;
  };
  function recvBadge(it) {
    if (!it.received) return '';
    var m = { ok:['ok','Принято'], short:['warn','Недокомплект'], defect:['bad','Брак'], missing:['bad','Не пришло'] }[it.received];
    if (!m) return '';
    return '<span class="badge ' + m[0] + '">' + m[1] + (it.receivedQty ? ' ' + esc(it.receivedQty) + ' шт' : '') + '</span>';
  }

  V.cargo = function () {
    var h = '<div class="topline"><h1>Карго-компании</h1><div class="sp"><button class="btn" data-act="newcargo">＋ Компания</button></div></div><div class="grid">';
    h += S.companies.map(function (c) {
      return '<div class="card"><h3 style="margin:0 0 6px;color:var(--green-d)">' + esc(c.name) + '</h3><div class="meta" style="font-size:12px;color:var(--ink2)">' + esc(c.contacts||'') + ' · режим ' + esc(c.shipMode||'sborny') + '</div>'
        + (c.tariffs||[]).map(function (t) { return '<div class="srow"><span>' + esc(t.name) + '</span><b>' + fmt(t.amount) + ' ' + ({CNY:'¥',RUB:'₽',USD:'$',USDT:'₮'}[t.currency]||'') + '/кг</b></div>'; }).join('')
        + '<div style="display:flex;gap:6px;margin-top:10px"><button class="btn sec sm" data-act="editcargo" data-id="' + c.id + '">Править</button><button class="btn dgr sm" data-act="delcargo" data-id="' + c.id + '">Удалить</button></div></div>';
    }).join('') || '<div class="empty">Компаний нет.</div>';
    return h + '</div>';
  };

  V.analytics = function () {
    var rows = [];
    S.boxes.forEach(function (b) { E.compute(b).items.forEach(function (x) { if (!x.defect) rows.push({ box:b.name, name:x.it.name||'Товар', total:x.total, q:x.q, w:x.w, margin:x.margin }); }); });
    var tot = rows.reduce(function (a,x) { return a+x.total; }, 0), w = rows.reduce(function (a,x) { return a+x.w; }, 0),
        q = rows.reduce(function (a,x) { return a+x.q; }, 0), m = rows.reduce(function (a,x) { return a+x.margin; }, 0);
    var h = '<div class="topline"><h1>Аналитика</h1></div><div class="kpis"><div class="kpi"><b>' + fmt(tot) + ' ₽</b><span>Себестоимость</span></div><div class="kpi"><b>' + fmt(w) + ' кг</b><span>Вес</span></div><div class="kpi"><b>' + q + '</b><span>Штук</span></div><div class="kpi"><b>' + S.boxes.length + '</b><span>Коробок</span></div><div class="kpi"><b>' + fmt(q?tot/q:0) + ' ₽</b><span>Средняя / шт</span></div><div class="kpi"><b>' + fmt(m) + ' ₽</b><span>Маржа</span></div></div>';
    h += '<div class="card" style="margin-bottom:12px"><label>Расходы по коробкам</label><canvas class="chart" id="chart"></canvas></div>';
    var top = rows.slice().sort(function (a,b) { return b.total-a.total; }).slice(0,12);
    h += '<div class="card"><label>Топ товаров</label><div class="tblwrap"><table><tr><th>Товар</th><th>Коробка</th><th class="num">Кол-во</th><th class="num">Себестоимость</th><th class="num">Маржа</th></tr>'
      + top.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.box) + '</td><td class="num">' + x.q + '</td><td class="num">' + fmt(x.total) + '</td><td class="num">' + fmt(x.margin) + '</td></tr>'; }).join('') + '</table></div></div>';
    return h;
  };

  V.history = function () {
    var h = '<div class="topline"><h1>История расчётов</h1></div><div class="grid">';
    h += S.history.map(function (x) {
      return '<div class="card"><h3 style="margin:0 0 4px;color:var(--green-d)">' + esc(x.name) + '</h3><div class="meta" style="font-size:11px;color:var(--ink2)">' + new Date(x.date).toLocaleString('ru-RU') + '</div><div style="font-size:16px;font-weight:800;color:var(--green-d);margin-top:6px">' + fmt(x.total) + ' ₽</div><div style="display:flex;gap:6px;margin-top:8px"><button class="btn sec sm" data-act="histview" data-id="' + x.id + '">Сводка</button><button class="btn sec sm" data-act="histopen" data-id="' + x.id + '">Открыть копию</button><button class="btn dgr sm" data-act="histdel" data-id="' + x.id + '">Удалить</button></div></div>';
    }).join('') || '<div class="empty">История пуста.</div>';
    return h + '</div>';
  };
  V.fav = function () {
    var h = '<div class="topline"><h1>Избранное</h1></div><div class="grid">';
    h += S.favorites.map(function (x) {
      return '<div class="card"><h3 style="margin:0 0 4px;color:var(--green-d)">' + esc(x.name) + '</h3><div class="meta" style="font-size:12px;color:var(--ink2)">' + (x.priceCNY ? x.priceCNY + ' ¥ · ' : '') + (x.qty||1) + ' шт · ' + (x.weightTotal||0) + ' кг</div><div style="display:flex;gap:6px;margin-top:8px"><button class="btn sec sm" data-act="favadd" data-id="' + x.id + '">В открытый трек</button><button class="btn sec sm" data-act="fav2cart" data-id="' + x.id + '">В корзину</button><button class="btn dgr sm" data-act="favdel" data-id="' + x.id + '">Удалить</button></div></div>';
    }).join('') || '<div class="empty">Избранное пусто — добавляйте через меню товара.</div>';
    return h + '</div>';
  };
  V.settings = function () {
    var d = S.settings;
    return '<div class="topline"><h1>Настройки</h1></div><div class="card" style="max-width:560px"><div class="tfields">'
      + V.fid('Курс ¥ по умолчанию', 's-rateCNY', '<input type="number" step="0.01" data-s="rateCNY" value="' + esc(d.rateCNY||'12.5') + '">')
      + V.fid('Курс ₮ по умолчанию', 's-rateUSDT', '<input type="number" step="0.01" data-s="rateUSDT" value="' + esc(d.rateUSDT||'92') + '">')
      + V.fid('Курс $ по умолчанию', 's-rateUSD', '<input type="number" step="0.01" data-s="rateUSD" value="' + esc(d.rateUSD||'90') + '">')
      + V.fid('Комиссия по умолчанию, %', 's-commission', '<input type="number" step="0.1" data-s="commission" value="' + esc(d.commission||'') + '">')
      + '</div><div class="irow" style="margin-top:10px"><label style="margin:0;display:flex;align-items:center;gap:8px"><input type="checkbox" id="compactTgl" style="width:auto"' + (d.compact ? ' checked' : '') + '> Компактный режим</label></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sec" data-act="check">Проверка и тесты</button><button class="btn sec" data-act="export">Экспорт данных</button><button class="btn sec" data-act="import">Импорт данных</button><button class="btn dgr" data-act="clear">Удалить всё</button></div><div class="hint">Данные хранятся в браузере и синхронизируются с сервером при активной подписке.</div></div>';
  };

  /* ================= живое обновление ================= */
  V.updateLive = function () {
    var b = E.boxById(S.boxId); if (!b) return;
    var c = E.compute(b), set = function (id, v) { var e = U.$(id); if (e) e.textContent = v; };
    set('sumTotal', fmt(c.totals.total) + ' ₽'); set('sumGoods', fmt(c.totals.goods) + ' ₽');
    set('sumChina', fmt(c.totals.china) + ' ₽'); set('sumCargo', fmt(c.totals.cargo) + ' ₽'); set('sumComm', fmt(c.totals.comm) + ' ₽');
    set('sumWQ', fmt(c.totals.weight) + ' кг · ' + c.totals.qty + ' · ' + fmt(c.totals.vol) + ' м³');
    V.paintComp(c);
    document.querySelectorAll('.item').forEach(function (card) {
      var t = card.querySelector('[data-t]'); if (!t) return;
      var tid = t.getAttribute('data-t'), ii = +t.getAttribute('data-i');
      var tr = (b.tracks||[]).find(function (x) { return String(x.id) === String(tid); }); if (!tr) return;
      var it = tr.items[ii]; if (!it) return;
      var rec = c.items.find(function (x) { return x.it === it; }); if (!rec) return;
      var lt = card.querySelector('[data-live="total"]'), lp = card.querySelector('[data-live="per"]'), lm = card.querySelector('[data-live="margin"]');
      if (lt) lt.textContent = fmt(rec.total) + ' ₽';
      if (lp) lp.textContent = fmt(rec.per) + ' ₽/шт';
      if (lm) { lm.textContent = N(it.targetPrice) ? fmt(rec.margin) + ' ₽ маржа' : ''; lm.style.color = rec.margin >= 0 ? 'var(--green-d)' : 'var(--clay)'; }
    });
    document.querySelectorAll('.track').forEach(function (el) {
      var tid = el.getAttribute('data-track'), tr = c.tracks.find(function (x) { return String(x.t.id) === String(tid); });
      var sub = el.querySelector('.sub'); if (sub && tr) sub.textContent = fmt(tr.total) + ' ₽';
    });
    document.querySelectorAll('.field-error').forEach(function (el) { el.classList.remove('field-error'); });
    c.problems.forEach(function (p) {
      var sel = p.tid
        ? '[data-t="' + p.tid + '"][data-i="' + p.ii + '"][data-if="' + p.field + '"]'
        : '[data-b="' + p.field + '"]';
      var el = document.querySelector(sel);
      if (el) el.classList.add('field-error');
    });
  };

  V.refreshCartCard = function (id) {
    var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) return;
    var p = E.cp(), e = E.cartEval(it, p);
    var card = document.querySelector('.ct-item[data-cartitem="' + id + '"]'); if (!card) return;
    card.querySelectorAll('.ct-op').forEach(function (row) {
      var o = (it.offers||[]).find(function (y) { return String(y.id) === String(row.getAttribute('data-op')); }); if (!o) return;
      var cc = E.offerCalc(it, o, p), isBest = e.best && e.best.o === o;
      row.classList.toggle('best', isBest);
      var s = row.querySelector('.star'); if (s) s.textContent = isBest ? '★' : '';
      var l = row.querySelector('.land'); if (l) l.innerHTML = fmt(cc.total) + ' ₽<small>' + fmt(cc.per) + ' ₽/шт</small>';
    });
    var bb = card.querySelector('[data-bestbadge]');
    if (bb) { bb.className = 'badge ' + (e.best ? 'best' : 'bad'); bb.textContent = e.best ? fmt(e.total) + ' ₽' : 'нет цены'; }
    var sb = card.querySelector('[data-savebadge]');
    if (sb) { if (p.savings && e.save > 0) { sb.style.display = ''; sb.textContent = 'экономия ' + fmt(e.save) + ' ₽'; } else sb.style.display = 'none'; }
    V.refreshCartKpis();
  };
  V.refreshCartKpis = function () {
    var t = E.cartTotals(), k = document.querySelectorAll('.kpis .kpi b');
    if (k.length >= 5) { k[0].textContent = t.items; k[1].textContent = t.offers; k[2].textContent = t.qty; k[3].textContent = fmt(t.sum) + ' ₽'; k[4].textContent = fmt(t.save) + ' ₽'; }
    U.$('cntCart').textContent = S.cart.length;
  };
  V.drawChart = function () {
    var c = U.$('chart'); if (!c) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    c.width = w * dpr; c.height = h * dpr;
    var g = c.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,w,h);
    var data = S.boxes.map(function (b) { return { name:b.name, v:E.compute(b).totals.total }; }).filter(function (x) { return x.v > 0; }).sort(function (a,b) { return b.v-a.v; }).slice(0,10);
    var pal = ['#3F6B4C','#C08A2E','#3E6B8A','#2E7C6F','#7A4A6B','#B4503C','#6B8F3E','#A6467A'];
    var ink2 = getComputedStyle(document.body).getPropertyValue('--ink2'), ink3 = getComputedStyle(document.body).getPropertyValue('--ink3');
    if (!data.length) { g.fillStyle = ink3; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('Нет данных', w/2, h/2); return; }
    var max = Math.max.apply(null, data.map(function (x) { return x.v; })) || 1, pad = 26, bw = (w - pad*2) / data.length;
    data.forEach(function (x, i) {
      var bh = (x.v/max)*(h-46), bx = pad + i*bw + bw*.14, by = h - 26 - bh;
      g.fillStyle = pal[i % pal.length]; g.fillRect(bx, by, bw*.72, bh);
      g.fillStyle = ink2; g.font = '10px sans-serif'; g.textAlign = 'center';
      g.fillText(x.name.length > 10 ? x.name.slice(0,9) + '…' : x.name, bx + bw*.36, h - 12);
      g.fillText(Math.round(x.v).toLocaleString('ru-RU'), bx + bw*.36, by - 4);
    });
  };
})(window.CC);
