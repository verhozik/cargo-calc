/* quick.js — быстрый расчёт товара.
   По умолчанию карго по весу; объём/габариты/плотность — режим с галкой.
   Компания подставляет тариф, норматив, порог, режим и минималку.
   Комиссия зеркалит коробку (база / фикс / мин). Цена — за штуку или за всё.
   На мобильных итог дублируется липкой мини-строкой. */
(function (C) {
  "use strict";
  if (!C || C.QK) return;
  var U = C.U, S = C.S, E = C.E, V = C.V, esc = U.esc, fmt = U.fmt, N = U.N;
  var KEY = 'cargo_quick_v1';

  /* стили мини-строки внедряются модулем, других файлов не трогаем */
  if (!document.getElementById('qkCss')) {
    var st = document.createElement('style'); st.id = 'qkCss';
    st.textContent =
      '.qk-mini{display:none}'
      + '@media(max-width:900px){'
      + '.qk-mini{display:flex;position:fixed;left:8px;right:8px;bottom:8px;z-index:95;gap:10px;align-items:center;'
      + 'background:var(--card);border:1px solid var(--line2);border-left:3px solid var(--green);padding:8px 10px;'
      + 'font:700 12px/1.2 inherit;box-shadow:0 6px 18px rgba(28,26,20,.25)}'
      + '.qk-mini b{font-size:14px;color:var(--green-d);font-variant-numeric:tabular-nums}'
      + '.qk-mini .m{margin-left:auto;font-variant-numeric:tabular-nums}'
      + '.qk-wrap{margin-bottom:56px}'
      + '}';
    document.head.appendChild(st);
  }

  function defaults() {
    return { name:'', price:'', priceCur:'CNY', pricePer:false, qty:1, weight:'',
      volMode:false, vol:'', l:'', w:'', h:'', mode:'sborny', norm:200, thr:100, tariffM3:'', m3Cur:'USD',
      china:'', tariff:'', tariffCur:'CNY', companyId:'', minCharge:'',
      comm:'', commBase:'goods_delivery', commFixed:'', commMin:'',
      pack:'', target:'', rate:'',
      __init:false, presets:[], variants:[] };
  }
  S.quick = Object.assign(defaults(), U.read(KEY, null) || {});
  function save() { U.write(KEY, S.quick); }

  function prefill() {
    if (S.quick.__init) return;
    var b = E.boxById(S.boxId), comp = b ? E.company(b.cargoId) : null;
    S.quick.rate = b && b.rateCNY ? b.rateCNY : (S.settings.rateCNY || '12.5');
    S.quick.comm = b && b.commission ? b.commission : (S.settings.commission || '');
    if (b) {
      S.quick.companyId = b.cargoId || '';
      S.quick.commBase = b.commBase || 'goods_delivery';
      S.quick.commFixed = b.commFixed || '';
      S.quick.commMin = b.commMin || '';
    }
    if (b && b.tariff) { S.quick.tariff = b.tariff.amount; S.quick.tariffCur = b.tariff.currency || 'CNY'; }
    if (comp) {
      S.quick.mode = comp.shipMode || 'sborny';
      S.quick.norm = comp.volNorm || 200;
      S.quick.thr = comp.densityThreshold || 100;
      S.quick.minCharge = comp.minCharge || '';
    } else if (b) S.quick.thr = b.densityThreshold || 100;
    S.quick.__init = true; save();
  }

  function calc() {
    var p = S.quick;
    var r = { cny:N(p.rate) || N(S.settings.rateCNY) || 12.5, usd:N(S.settings.rateUSD) || 90, usdt:N(S.settings.rateUSDT) || 92 };
    function cur(v, c) { v = N(v); return c === 'RUB' ? v : c === 'USD' ? v*r.usd : c === 'USDT' ? v*r.usdt : v*r.cny; }
    var q = Math.max(1, parseInt(p.qty) || 1);
    var priceTotal = p.pricePer ? N(p.price) * q : N(p.price);
    var gK = Math.round(cur(priceTotal, p.priceCur) * 100);
    var chK = Math.round(cur(p.china, 'CNY') * 100);
    var w = N(p.weight);
    var caK = 0, rawCaK = 0, basis = '', vol = 0, dens = 0, minApplied = false;

    if (!p.volMode) {
      caK = Math.round(w * cur(p.tariff, p.tariffCur) * 100);
      basis = 'по весу ' + w.toFixed(2) + ' кг';
    } else {
      vol = N(p.vol) || (N(p.l)*N(p.w)*N(p.h)) / 1e6;
      dens = vol > 0 ? w / vol : 0;
      var norm = N(p.norm) || 200, thr = N(p.thr) || 100;
      if (p.mode === 'oversize' && vol > 0 && w > 0 && dens < thr && N(p.tariffM3) > 0) {
        caK = Math.round(vol * cur(p.tariffM3, p.m3Cur) * 100);
        basis = 'по объёму ' + vol.toFixed(3) + ' м³ (плотность ' + dens.toFixed(0) + ' < порога ' + thr + ')';
      } else {
        var volW = vol * norm, charge = Math.max(w, volW);
        caK = Math.round(charge * cur(p.tariff, p.tariffCur) * 100);
        basis = (volW > w && vol > 0)
          ? 'объёмный вес ' + volW.toFixed(2) + ' кг (норматив ' + norm + ' кг/м³)'
          : 'по весу ' + w.toFixed(2) + ' кг';
      }
    }
    rawCaK = caK;
    var minK = Math.round(N(p.minCharge) * 100);
    if (minK > 0 && caK < minK) { caK = minK; minApplied = true; }

    var baseK = p.commBase === 'goods' ? gK : gK + chK + caK;
    var cmK = Math.round(baseK * (N(p.comm) / 100));
    if (N(p.commFixed) > 0) cmK += Math.round(N(p.commFixed) * 100);
    if (N(p.commMin) > 0) cmK = Math.max(cmK, Math.round(N(p.commMin) * 100));
    var exK = Math.round(N(p.pack) * 100);
    var totK = gK + chK + caK + cmK + exK;
    var per = totK / 100 / q;
    var revK = Math.round(N(p.target) * q * 100);
    var margK = revK - totK;
    return { q:q, gK:gK, gPerK:Math.round(gK/q), chK:chK, caK:caK, rawCaK:rawCaK, minK:minK, minApplied:minApplied,
      cmK:cmK, exK:exK, totK:totK, per:per, basis:basis, vol:vol, dens:dens,
      wPer:q > 0 ? w/q : 0, revK:revK, margK:margK, margPct: revK > 0 ? margK/revK*100 : 0,
      minFor: function (mp) { return per / (1 - mp/100); }, r:r };
  }

  function commLabel() {
    var p = S.quick;
    var s = 'Комиссия ' + (N(p.comm)||0) + '% · ' + (p.commBase === 'goods' ? 'товар' : 'товар+доставка');
    if (N(p.commFixed) > 0) s += ' + ' + fmt(N(p.commFixed)) + ' ₽';
    if (N(p.commMin) > 0) s += ', мин ' + fmt(N(p.commMin)) + ' ₽';
    return s;
  }

  function resultHTML(c) {
    var p = S.quick;
    var h = '<label>Себестоимость позиции</label><div class="tot">' + fmt(c.totK/100) + ' ₽</div>'
      + '<div class="srow"><span>За штуку (' + c.q + ' шт)</span><b>' + fmt(c.per) + ' ₽</b></div>'
      + '<div class="srow"><span>Товар' + (p.pricePer ? ' (за шт × ' + c.q + ')' : '') + '</span><b>' + fmt(c.gK/100) + ' ₽</b></div>'
      + '<div class="srow"><span>Доставка по Китаю</span><b>' + fmt(c.chK/100) + ' ₽</b></div>'
      + '<div class="srow"><span>Карго</span><b>' + fmt(c.caK/100) + ' ₽</b></div>'
      + '<div class="srow"><span>' + esc(commLabel()) + '</span><b>' + fmt(c.cmK/100) + ' ₽</b></div>'
      + (c.exK ? '<div class="srow"><span>Прочее</span><b>' + fmt(c.exK/100) + ' ₽</b></div>' : '')
      + '<div class="hint" style="margin:6px 0 4px">База карго: ' + esc(c.basis)
      + (p.volMode && c.vol > 0 ? ' · объём ' + c.vol.toFixed(3) + ' м³ · плотность ' + c.dens.toFixed(0) + ' кг/м³' : '') + '</div>'
      + (c.minApplied ? '<div class="hint" style="margin:0 0 4px">Тариф дал ' + fmt(c.rawCaK/100) + ' ₽, применена минималка ' + fmt(c.minK/100) + ' ₽.</div>' : '')
      + (!p.volMode && N(p.weight) <= 0 ? '<div class="note warn" style="margin:4px 0 8px">Укажите вес — без него карго не посчитается.</div>' : '')
      + (N(p.price) <= 0 ? '<div class="note warn" style="margin:4px 0 8px">Укажите цену товара.</div>' : '')
      + '<label style="margin-top:6px">Состав</label><div class="compbar" id="qkBar"></div><div class="compleg" id="qkLeg"></div>';
    if (N(p.target) > 0) {
      var ok = c.margK >= 0;
      h += '<div class="note ' + (ok ? 'ok' : 'bad') + '" style="margin-top:8px">Продажа ' + fmt(N(p.target)) + ' ₽/шт → маржа ' + fmt(c.margK/100) + ' ₽ (' + c.margPct.toFixed(1) + '%)</div>';
    }
    h += '<div class="hint">Мин. цена продажи: при марже 20% — ' + fmt(c.minFor(20)) + ' ₽, при 30% — ' + fmt(c.minFor(30)) + ' ₽, при 50% — ' + fmt(c.minFor(50)) + ' ₽ за штуку.</div>';
    h += '<div style="display:grid;gap:5px;margin-top:10px">'
      + '<button class="btn" data-qkact="variant">Зафиксировать вариант</button>'
      + '<button class="btn sec" data-qkact="tocart">В корзину</button>'
      + '<button class="btn sec" data-qkact="tobox">В открытую коробку</button>'
      + '<button class="btn sec" data-qkact="copy">Скопировать расчёт</button>'
      + '</div>';
    if (S.quick.variants.length) {
      var best = S.quick.variants.slice().sort(function (a,b) { return a.per - b.per; })[0];
      h += '<label style="margin-top:10px">Варианты</label>' + S.quick.variants.map(function (v, i) {
        return '<div class="qk-var' + (v === best ? ' best' : '') + '"><span>' + esc(v.label) + '</span><b>' + fmt(v.per) + ' ₽/шт' + (v === best ? ' ★' : ' (+' + fmt(v.per - best.per) + ')') + '</b><button class="btn sm dgr" data-qkact="delvar" data-i="' + i + '" aria-label="Удалить вариант">✕</button></div>';
      }).join('') + '<button class="btn sm sec" style="margin-top:5px" data-qkact="clearvar">Очистить варианты</button>';
    }
    return h;
  }

  function paint() {
    var c = calc();
    var res = U.$('qkRes'); if (res) res.innerHTML = resultHTML(c);
    if (V.paintComp) V.paintComp({ totals:{ goods:c.gK/100, china:c.chK/100, cargo:c.caK/100, comm:c.cmK/100, defectLoss:0 }, items:[] });
    var bar = U.$('compBar'), leg = U.$('compLeg'), qb = U.$('qkBar'), ql = U.$('qkLeg');
    if (bar && qb) { qb.innerHTML = bar.innerHTML; ql.innerHTML = leg.innerHTML; bar.innerHTML = ''; leg.innerHTML = ''; }
    var mini = U.$('qkMini');
    if (mini) mini.innerHTML = '<span>Итог <b>' + fmt(c.totK/100) + ' ₽</b></span><span>' + fmt(c.per) + ' ₽/шт</span>'
      + (N(S.quick.target) > 0 ? '<span class="m" style="color:' + (c.margK >= 0 ? 'var(--green-d)' : 'var(--clay)') + '">маржа ' + fmt(c.margK/100) + ' ₽</span>' : '');
  }

  V.goods = function () {
    prefill();
    var p = S.quick, c = calc();
    var h = '<div class="topline"><h1>Быстрый расчёт товара</h1><div class="sp"><button class="btn sec sm" data-qkact="savepreset">Сохранить пресет</button><button class="btn sec sm" data-qkact="reset">Сбросить</button></div></div>';
    if (p.presets.length) h += '<div class="qk-chips">' + p.presets.map(function (x, i) {
      return '<span class="qk-chip" data-qkact="applypreset" data-i="' + i + '">' + esc(x.name) + '<i data-qkact="delpreset" data-i="' + i + '" aria-label="Удалить пресет">✕</i></span>';
    }).join('') + '</div>';

    h += '<div class="qk-wrap"><div>';

    h += '<div class="card"><label style="margin-bottom:8px">Товар</label><div class="tfields">'
      + '<div><label for="qk-name">Название</label><input id="qk-name" data-qk="name" value="' + esc(p.name) + '" placeholder="Для корзины и коробки"></div>'
      + '<div><label for="qk-price">Цена товара</label><div class="irow"><input id="qk-price" type="number" step="0.01" data-qk="price" value="' + esc(p.price) + '"><select data-qk="priceCur" style="flex:0 0 62px"><option value="CNY"' + (p.priceCur==='CNY'?' selected':'') + '>¥</option><option value="RUB"' + (p.priceCur==='RUB'?' selected':'') + '>₽</option></select></div></div>'
      + '<div><label for="qk-qty">Количество, шт</label><input id="qk-qty" type="number" data-qk="qty" value="' + esc(p.qty) + '"></div>'
      + '<div><label for="qk-weight">Вес общий, кг</label><input id="qk-weight" type="number" step="0.01" data-qk="weight" value="' + esc(p.weight) + '"></div>'
      + '</div>'
      + '<label style="display:flex;align-items:center;gap:8px;margin:6px 0 0;font:600 12px/1.3 inherit;color:var(--label);cursor:pointer;text-transform:none;letter-spacing:0;white-space:normal">'
      + '<input type="checkbox" data-qk="pricePer" style="width:16px;height:16px;accent-color:var(--green)"' + (p.pricePer ? ' checked' : '') + '> Цена указана за штуку</label>'
      + '<div class="hint">Цена за штуку: ' + fmt(c.gPerK/100) + ' ₽ · вес на штуку: ' + c.wPer.toFixed(3) + ' кг</div>'
      + '</div>';

    h += '<div class="card">'
      + '<label style="display:flex;align-items:center;gap:8px;margin:0 0 10px;font:600 12px/1.3 inherit;color:var(--label);cursor:pointer;text-transform:none;letter-spacing:0;white-space:normal">'
      + '<input type="checkbox" data-qk="volMode" style="width:16px;height:16px;accent-color:var(--green)"' + (p.volMode ? ' checked' : '') + '> Расчёт по объёму (габариты, плотность, тариф за м³)</label>'
      + '<div class="tfields">'
      + '<div><label for="qk-company">Карго-компания</label><select id="qk-company" data-qk="companyId"><option value="">— вручную —</option>' + S.companies.map(function (x) { return '<option value="' + x.id + '"' + (String(x.id) === String(p.companyId) ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>'
      + '<div><label for="qk-china">Доставка по Китаю, ¥</label><input id="qk-china" type="number" step="0.01" data-qk="china" value="' + esc(p.china) + '"></div>'
      + '<div><label for="qk-tariff">Тариф карго</label><div class="irow"><input id="qk-tariff" type="number" step="0.01" data-qk="tariff" value="' + esc(p.tariff) + '"><select data-qk="tariffCur" style="flex:0 0 62px">' + ['CNY','USD','RUB'].map(function (x) { return '<option' + (x===p.tariffCur?' selected':'') + '>' + x + '</option>'; }).join('') + '</select></div></div>'
      + '<div><label for="qk-min">Минималка, ₽</label><input id="qk-min" type="number" step="0.01" data-qk="minCharge" value="' + esc(p.minCharge) + '"></div>'
      + '<div><label for="qk-comm">Комиссия, %</label><input id="qk-comm" type="number" step="0.1" data-qk="comm" value="' + esc(p.comm) + '"></div>'
      + '<div><label for="qk-commbase">База комиссии</label><select id="qk-commbase" data-qk="commBase"><option value="goods_delivery"' + (p.commBase==='goods_delivery'?' selected':'') + '>Товары + доставка</option><option value="goods"' + (p.commBase==='goods'?' selected':'') + '>Только товары</option></select></div>'
      + '<div><label for="qk-commfix">Комиссия фикс, ₽</label><input id="qk-commfix" type="number" step="0.01" data-qk="commFixed" value="' + esc(p.commFixed) + '"></div>'
      + '<div><label for="qk-commmin">Комиссия мин, ₽</label><input id="qk-commmin" type="number" step="0.01" data-qk="commMin" value="' + esc(p.commMin) + '"></div>'
      + '<div><label for="qk-pack">Прочее, ₽</label><input id="qk-pack" type="number" step="0.01" data-qk="pack" value="' + esc(p.pack) + '"></div>'
      + '<div><label for="qk-rate">Курс ¥</label><input id="qk-rate" type="number" step="0.01" data-qk="rate" value="' + esc(p.rate) + '"></div>'
      + '</div>';

    if (p.volMode) {
      h += '<div style="border-top:1px dashed var(--line);margin-top:10px;padding-top:10px">'
        + '<label style="margin-bottom:8px">Объём и плотность</label><div class="tfields">'
        + '<div><label for="qk-l">Длина, см</label><input id="qk-l" type="number" data-qk="l" value="' + esc(p.l) + '"></div>'
        + '<div><label for="qk-w">Ширина, см</label><input id="qk-w" type="number" data-qk="w" value="' + esc(p.w) + '"></div>'
        + '<div><label for="qk-h">Высота, см</label><input id="qk-h" type="number" data-qk="h" value="' + esc(p.h) + '"></div>'
        + '<div><label for="qk-vol">Или объём, м³</label><input id="qk-vol" type="number" step="0.001" data-qk="vol" value="' + esc(p.vol) + '"></div>'
        + '<div><label for="qk-mode">Режим карго</label><select id="qk-mode" data-qk="mode"><option value="sborny"' + (p.mode==='sborny'?' selected':'') + '>Сборный</option><option value="oversize"' + (p.mode==='oversize'?' selected':'') + '>Крупногабарит</option></select></div>'
        + '<div><label for="qk-norm">Норматив кг/м³</label><input id="qk-norm" type="number" data-qk="norm" value="' + esc(p.norm) + '"></div>'
        + '<div><label for="qk-thr">Порог плотности</label><input id="qk-thr" type="number" data-qk="thr" value="' + esc(p.thr) + '"></div>'
        + '<div><label for="qk-m3">Тариф за м³</label><div class="irow"><input id="qk-m3" type="number" step="0.01" data-qk="tariffM3" value="' + esc(p.tariffM3) + '"><select data-qk="m3Cur" style="flex:0 0 62px">' + ['USD','CNY','RUB'].map(function (x) { return '<option' + (x===p.m3Cur?' selected':'') + '>' + x + '</option>'; }).join('') + '</select></div></div>'
        + '</div><div class="hint">Сборный: расчётный вес = max(вес, объём × норматив). Крупногабарит: при плотности ниже порога доставка считается по объёму.</div></div>';
    }
    h += '</div>';

    h += '<div class="card"><label style="margin-bottom:8px">Продажа</label><div class="tfields">'
      + '<div><label for="qk-target">Цена продажи, ₽/шт</label><input id="qk-target" type="number" step="0.01" data-qk="target" value="' + esc(p.target) + '"></div>'
      + '</div></div>';

    h += '</div><aside class="qk-res"><div class="card" id="qkRes">' + resultHTML(c) + '</div></aside></div>';
    h += '<div class="qk-mini" id="qkMini"></div>';
    return h;
  };

  document.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-qk');
    if (!k) return;
    e.stopPropagation();
    S.quick[k] = t.value; save(); paint();
  }, true);
  document.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-qk');
    if (!k) return;
    e.stopPropagation();
    if (k === 'volMode') { S.quick.volMode = t.checked; save(); C.render(); return; }
    if (k === 'pricePer') { S.quick.pricePer = t.checked; save(); C.render(); return; }
    if (k === 'companyId') {
      S.quick.companyId = t.value;
      var comp = E.company(+t.value || null);
      if (comp) {
        var tf = comp.tariffs && comp.tariffs[0];
        if (tf) { S.quick.tariff = tf.amount; S.quick.tariffCur = tf.currency || 'CNY'; }
        S.quick.mode = comp.shipMode || 'sborny';
        S.quick.norm = comp.volNorm || 200;
        S.quick.thr = comp.densityThreshold || 100;
        S.quick.minCharge = comp.minCharge || '';
        C.fx.toast('Подставлено из «' + comp.name + '»');
      }
      save(); C.render(); return;
    }
    S.quick[k] = t.value; save(); paint();
  }, true);

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && S.view === 'goods') {
      e.preventDefault();
      var c = calc();
      S.quick.variants.push({ label:(S.quick.name || 'Товар') + ' · ' + c.basis, per:c.per, totK:c.totK, ts:Date.now() });
      if (S.quick.variants.length > 6) S.quick.variants.shift();
      save(); paint(); C.fx.toast('Вариант зафиксирован');
    }
  }, true);

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-qkact]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var a = b.getAttribute('data-qkact'), i = +b.getAttribute('data-i'), c = calc(), p = S.quick;
    if (a === 'variant') {
      p.variants.push({ label:(p.name || 'Товар') + ' · ' + c.basis, per:c.per, totK:c.totK, ts:Date.now() });
      if (p.variants.length > 6) p.variants.shift();
      save(); paint(); C.fx.toast('Вариант зафиксирован');
    }
    if (a === 'delvar') { p.variants.splice(i,1); save(); paint(); }
    if (a === 'clearvar') { p.variants = []; save(); paint(); }
    if (a === 'tocart') {
      E.pushItemToCart({ name:p.name || 'Товар', priceCNY:p.priceCur==='CNY' ? (p.pricePer ? N(p.price)*Math.max(1,parseInt(p.qty)||1) : p.price) : '', priceRUB:p.priceCur==='RUB' ? (p.pricePer ? N(p.price)*Math.max(1,parseInt(p.qty)||1) : p.price) : '', qty:p.qty, weightTotal:p.weight, note:'', marketplaceUrl:'' }, { chinaDelivery:p.china });
      C.store.persist(); C.fx.toast('Добавлено в корзину: ' + fmt(c.per) + ' ₽/шт');
    }
    if (a === 'tobox') {
      var box = E.boxById(S.boxId);
      if (!box || !(box.tracks||[]).length) { C.fx.toast('Откройте коробку с треком'); return; }
      box.tracks[0].items.push({ name:p.name || 'Товар', priceCNY:p.priceCur==='CNY' ? (p.pricePer ? N(p.price)*Math.max(1,parseInt(p.qty)||1) : p.price) : '', priceRUB:p.priceCur==='RUB' ? (p.pricePer ? N(p.price)*Math.max(1,parseInt(p.qty)||1) : p.price) : '', qty:p.qty, weightTotal:p.weight, customRate:'', targetPrice:p.target, note:'', marketplaceUrl:'', defect:false, photos:[] });
      C.store.persist(); C.fx.toast('Добавлено в трек ' + (box.tracks[0].trackCode || '1'));
    }
    if (a === 'copy') {
      var txt = 'Расчёт: ' + (p.name || 'товар') + '\nЦена ' + (p.price||0) + ' ' + (p.priceCur==='CNY'?'¥':'₽') + (p.pricePer?' за штуку':' за всё') + ' · ' + p.qty + ' шт · ' + (p.weight||0) + ' кг\n'
        + 'Товар ' + fmt(c.gK/100) + ' ₽\nКитай ' + fmt(c.chK/100) + ' ₽\nКарго ' + fmt(c.caK/100) + ' ₽ (' + c.basis + (c.minApplied ? ', минималка ' + fmt(c.minK/100) + ' ₽' : '') + ')\n'
        + commLabel() + ' ' + fmt(c.cmK/100) + ' ₽\nИтого ' + fmt(c.totK/100) + ' ₽ · ' + fmt(c.per) + ' ₽/шт'
        + (N(p.target) ? '\nМаржа при ' + p.target + ' ₽: ' + fmt(c.margK/100) + ' ₽ (' + c.margPct.toFixed(1) + '%)' : '');
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
      else C.fx.toast('Скопируйте вручную');
    }
    if (a === 'savepreset') {
      var nm = prompt('Название пресета', p.name || 'Пресет'); if (!nm) return;
      var cp = {}; Object.keys(p).forEach(function (k) { if (k !== 'presets' && k !== 'variants' && k !== '__init') cp[k] = p[k]; });
      p.presets.push({ name:nm, params:cp }); save(); C.render(); C.fx.toast('Пресет сохранён');
    }
    if (a === 'applypreset') {
      var pr = p.presets[i]; if (!pr) return;
      Object.keys(pr.params).forEach(function (k) { p[k] = pr.params[k]; });
      save(); C.render(); C.fx.toast('Пресет применён');
    }
    if (a === 'delpreset') { p.presets.splice(i,1); save(); C.render(); }
    if (a === 'reset') {
      var keep = { presets:p.presets, variants:p.variants, __init:true };
      S.quick = Object.assign(defaults(), keep); save(); C.render();
    }
  }, true);

  C.QK = { calc: calc, paint: paint };
  if (S.view === 'goods') C.render();
})(window.CC);
