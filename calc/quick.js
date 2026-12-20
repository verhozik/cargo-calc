/* quick.js — быстрый расчёт товара (финальная сборка).
   Вес штуки с автопересчётом общего. Цена в ¥ и ₽ с автопересчётом.
   Свой курс, комиссия, объём — режимы под галками.
   Селект тарифа карго-компании. Резерв на брак в «Доставке».
   Кнопка «Применить к открытой коробке» синхронизирует параметры.
   Проверка перед копированием, проценты в вариантах,
   Ctrl+Enter как title на кнопке фиксации варианта. */
(function (C) {
  "use strict";
  if (!C || C.QK) return;
  var U = C.U, S = C.S, E = C.E, V = C.V, A = C.A, esc = U.esc, fmt = U.fmt, N = U.N;
  var KEY = 'cargo_quick_v1';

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

  function per(n) {
    n = N(n);
    return n < 10
      ? n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
      : fmt(n);
  }
  function blocked() { return S.demo || C.auth.locked(); }
  function blockTitle() { return S.demo ? 'В демо-режиме только просмотр' : 'Доступно в подписке'; }

  function defaults() {
    return { name:'', priceCNY:'', priceRUB:'', priceSrc:'CNY', pricePer:false, qty:1,
      weightPer:'', weight:'',
      volMode:false, vol:'', l:'', w:'', h:'', mode:'sborny', norm:200, thr:100, tariffM3:'', m3Cur:'USD',
      china:'', companyId:'', tariffIdx:'', tariff:'', tariffCur:'CNY', minCharge:'',
      customRate:false, rateCNY:'', rateUSD:'', rateUSDT:'',
      commMode:false, comm:'', commBase:'goods_delivery', commFixed:'', commMin:'',
      pack:'', defectPct:'', target:'',
      __init:false, presets:[], variants:[], recents:[] };
  }
  S.quick = Object.assign(defaults(), U.read(KEY, null) || {});
  if (S.quick.price !== undefined && !S.quick.priceCNY && !S.quick.priceRUB) {
    if (S.quick.priceCur === 'RUB') S.quick.priceRUB = S.quick.price; else S.quick.priceCNY = S.quick.price;
  }
  if (S.quick.commMode === undefined) S.quick.commMode = N(S.quick.comm) > 0 || N(S.quick.commFixed) > 0 || N(S.quick.commMin) > 0;
  if (S.quick.rate && !S.quick.rateCNY && !S.quick.rateUSD && !S.quick.rateUSDT) {
    S.quick.rateCNY = S.quick.rate; S.quick.customRate = true;
  }
  delete S.quick.price; delete S.quick.priceCur; delete S.quick.rate;
  if (!Array.isArray(S.quick.recents)) S.quick.recents = [];
  function save() { U.write(KEY, S.quick); }

  function rates() {
    var p = S.quick, d = S.settings;
    if (p.customRate) {
      return {
        cny: N(p.rateCNY) || N(d.rateCNY) || 12.5,
        usd: N(p.rateUSD) || N(d.rateUSD) || 90,
        usdt: N(p.rateUSDT) || N(d.rateUSDT) || 92
      };
    }
    return { cny: N(d.rateCNY) || 12.5, usd: N(d.rateUSD) || 90, usdt: N(d.rateUSDT) || 92 };
  }

  function company() { return E.company(+S.quick.companyId || null); }

  function currentTariff() {
    var c = company(); if (!c || !c.tariffs || !c.tariffs.length) return null;
    var i = +S.quick.tariffIdx;
    if (!(i >= 0 && i < c.tariffs.length)) i = 0;
    return { idx:i, t:c.tariffs[i] };
  }

  function prefill() {
    if (S.quick.__init) return;
    var b = E.boxById(S.boxId), comp = b ? E.company(b.cargoId) : null;
    S.quick.comm = b && b.commission ? b.commission : (S.settings.commission || '');
    if (b) {
      S.quick.companyId = b.cargoId || '';
      S.quick.commBase = b.commBase || 'goods_delivery';
      S.quick.commFixed = b.commFixed || '';
      S.quick.commMin = b.commMin || '';
      if (b.rateCNY || b.rateUSD || b.rateUSDT) {
        S.quick.customRate = true;
        S.quick.rateCNY = b.rateCNY || '';
        S.quick.rateUSD = b.rateUSD || '';
        S.quick.rateUSDT = b.rateUSDT || '';
      }
      if (b.tariff && comp) {
        var idx = comp.tariffs ? comp.tariffs.findIndex(function (t) { return t.name === b.tariff.name; }) : -1;
        if (idx >= 0) { S.quick.tariffIdx = String(idx); S.quick.tariff = b.tariff.amount; S.quick.tariffCur = b.tariff.currency || 'CNY'; }
      }
    }
    if (comp) {
      S.quick.mode = comp.shipMode || 'sborny';
      S.quick.norm = comp.volNorm || 200;
      S.quick.thr = comp.densityThreshold || 100;
      S.quick.minCharge = comp.minCharge || '';
    } else if (b) S.quick.thr = b.densityThreshold || 100;
    S.quick.__init = true; save();
  }

  function calc() {
    var p = S.quick, r = rates();
    function cur(v, c) { v = N(v); return c === 'RUB' ? v : c === 'USD' ? v*r.usd : c === 'USDT' ? v*r.usdt : v*r.cny; }
    var q = Math.max(1, parseInt(p.qty) || 1);
    var priceTotal = p.pricePer ? N(p.priceCNY) * q : N(p.priceCNY);
    var priceTotalRub = p.pricePer ? N(p.priceRUB) * q : N(p.priceRUB);
    var gK = p.priceSrc === 'RUB' ? Math.round(priceTotalRub * 100) : Math.round(priceTotal * r.cny * 100);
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

    var cmK = 0;
    if (p.commMode) {
      var baseK = p.commBase === 'goods' ? gK : gK + chK + caK;
      cmK = Math.round(baseK * (N(p.comm) / 100));
      if (N(p.commFixed) > 0) cmK += Math.round(N(p.commFixed) * 100);
      if (N(p.commMin) > 0) cmK = Math.max(cmK, Math.round(N(p.commMin) * 100));
    }
    var exK = Math.round(N(p.pack) * 100);
    var baseTotK = gK + chK + caK + cmK + exK;
    var resK = Math.round(baseTotK * (N(p.defectPct) / 100));
    var totK = baseTotK + resK;
    var perK = Math.round(totK / q);
    var revK = Math.round(N(p.target) * q * 100);
    var margK = revK - totK;
    return { q:q, gK:gK, gPerK:Math.round(gK/q), chK:chK, caK:caK, rawCaK:rawCaK, minK:minK, minApplied:minApplied,
      cmK:cmK, exK:exK, resK:resK, totK:totK, per:perK/100, basis:basis, vol:vol, dens:dens,
      wPer: q > 0 ? N(p.weight)/q : 0,
      revK:revK, margK:margK, margPct: revK > 0 ? margK/revK*100 : 0,
      minFor: function (mp) { return (perK/100) / (1 - mp/100); }, r:r };
  }

  function fact(c) {
    var b = E.boxById(S.boxId);
    if (!b || !S.quick.name) return null;
    var nm = String(S.quick.name).trim().toLowerCase();
    if (!nm) return null;
    var cc = E.compute(b), rec = null;
    for (var i = 0; i < cc.items.length; i++) {
      if (String(cc.items[i].it.name || '').trim().toLowerCase() === nm) { rec = cc.items[i]; break; }
    }
    if (!rec) return null;
    var diff = c.per - rec.per;
    return { box:b.name, fper:rec.per, diff:diff, pct: rec.per > 0 ? diff/rec.per*100 : 0, goodsPer: rec.goods/rec.q };
  }

  function commLabel() {
    var p = S.quick;
    var s = 'Комиссия ' + (N(p.comm)||0) + '% · ' + (p.commBase === 'goods' ? 'товар' : 'товар+доставка');
    if (N(p.commFixed) > 0) s += ' + ' + fmt(N(p.commFixed)) + ' ₽';
    if (N(p.commMin) > 0) s += ', мин ' + fmt(N(p.commMin)) + ' ₽';
    return s;
  }

  function paintBar(c) {
    var qb = U.$('qkBar'), ql = U.$('qkLeg'); if (!qb || !ql) return;
    var parts = [
      { k:'Товар', v:c.gK, col:'var(--green)' },
      { k:'Китай', v:c.chK, col:'var(--moss)' },
      { k:'Карго', v:c.caK, col:'var(--amber)' },
      { k:'Комиссия', v:c.cmK, col:'var(--steel)' }
    ];
    if (c.exK > 0) parts.push({ k:'Прочее', v:c.exK, col:'var(--teal)' });
    if (c.resK > 0) parts.push({ k:'Резерв на брак', v:c.resK, col:'var(--clay)' });
    var tot = parts.reduce(function (a, x) { return a + x.v; }, 0);
    if (tot <= 0) { qb.innerHTML = ''; ql.innerHTML = '<div class="r" style="color:var(--ink2)">Заполните цену и вес — состав появится здесь.</div>'; return; }
    qb.innerHTML = parts.filter(function (x) { return x.v > 0; }).map(function (x) {
      return '<i style="width:' + (x.v/tot*100).toFixed(2) + '%;background:' + x.col + '" title="' + x.k + ': ' + fmt(x.v/100) + ' ₽"></i>';
    }).join('');
    ql.innerHTML = parts.map(function (x) {
      return '<div class="r"><i style="background:' + x.col + '"></i><span class="k">' + x.k + '</span><span class="pct">' + Math.round(x.v/tot*100) + '%</span><b>' + fmt(x.v/100) + ' ₽</b></div>';
    }).join('');
  }

  /* проверка перед копированием/вставкой: цена и вес */
  function canUseData() {
    var p = S.quick;
    var hasPrice = N(p.priceCNY) > 0 || N(p.priceRUB) > 0;
    var hasWeight = N(p.weight) > 0 || N(p.weightPer) > 0;
    return { ok: hasPrice && hasWeight, hasPrice:hasPrice, hasWeight:hasWeight };
  }

  function tariffOpts(comp) {
    if (!comp || !comp.tariffs || !comp.tariffs.length) return '<option value="">— нет тарифов —</option>';
    return comp.tariffs.map(function (t, i) {
      return '<option value="' + i + '"' + (String(i) === String(S.quick.tariffIdx) ? ' selected' : '') + '>' + esc(t.name) + ' — ' + fmt(t.amount) + ' ' + ({CNY:'¥',RUB:'₽',USD:'$',USDT:'₮'}[t.currency]||'') + '/кг</option>';
    }).join('');
  }

  function resultHTML(c) {
    var p = S.quick, hasBox = !!E.boxById(S.boxId);
    var h = '<label>Себестоимость позиции</label><div class="tot">' + fmt(c.totK/100) + ' ₽</div>'
      + '<div class="srow"><span>За штуку (' + c.q + ' шт)</span><b>' + per(c.per) + ' ₽</b></div>'
      + '<div class="srow"><span>Товар' + (p.pricePer ? ' (за шт × ' + c.q + ')' : '') + '</span><b>' + fmt(c.gK/100) + ' ₽</b></div>'
      + '<div class="srow"><span>Доставка по Китаю</span><b>' + fmt(c.chK/100) + ' ₽</b></div>'
      + '<div class="srow"><span>Карго</span><b>' + fmt(c.caK/100) + ' ₽</b></div>'
      + (p.commMode ? '<div class="srow"><span>' + esc(commLabel()) + '</span><b>' + fmt(c.cmK/100) + ' ₽</b></div>' : '')
      + (c.exK ? '<div class="srow"><span>Прочее</span><b>' + fmt(c.exK/100) + ' ₽</b></div>' : '')
      + (c.resK ? '<div class="srow"><span>Резерв на брак ' + (N(p.defectPct)||0) + '%</span><b>' + fmt(c.resK/100) + ' ₽</b></div>' : '')
      + '<div class="hint" style="margin:6px 0 4px">База карго: ' + esc(c.basis)
      + (p.volMode && c.vol > 0 ? ' · объём ' + c.vol.toFixed(3) + ' м³ · плотность ' + c.dens.toFixed(0) + ' кг/м³' : '') + '</div>'
      + '<div class="hint" style="margin:0 0 4px">Курсы' + (p.customRate ? ' (свои)' : ' (из общих настроек)')
      + ': ¥ = ' + c.r.cny + ' ₽, $ = ' + c.r.usd + ' ₽, ₮ = ' + c.r.usdt + ' ₽</div>'
      + (c.minApplied ? '<div class="hint" style="margin:0 0 4px">Тариф дал ' + fmt(c.rawCaK/100) + ' ₽, применена минималка ' + fmt(c.minK/100) + ' ₽.</div>' : '')
      + (!p.volMode && N(p.weight) <= 0 ? '<div class="note warn" style="margin:4px 0 8px">Укажите вес — без него карго не посчитается.</div>' : '')
      + (N(p.priceCNY) <= 0 && N(p.priceRUB) <= 0 ? '<div class="note warn" style="margin:4px 0 8px">Укажите цену товара.</div>' : '')
      + '<label style="margin-top:6px">Состав</label><div class="compbar" id="qkBar"></div><div class="compleg" id="qkLeg"></div>';

    var f = fact(c);
    if (f) {
      var cls = Math.abs(f.pct) <= 2 ? 'ok' : Math.abs(f.pct) <= 10 ? 'warn' : 'bad';
      h += '<div class="note ' + cls + '" style="margin-top:8px">Факт в коробке «' + esc(f.box) + '»: ' + per(f.fper) + ' ₽/шт. Прикидка ' + per(c.per) + ' ₽/шт, расхождение ' + (f.diff >= 0 ? '+' : '') + fmt(f.diff) + ' ₽ (' + f.pct.toFixed(1) + '%).</div>'
        + '<button class="btn sm sec" style="margin-top:5px" data-qkact="usefact">Подставить цену факта</button>';
    }

    if (N(p.target) > 0) {
      var ok = c.margK >= 0;
      h += '<div class="note ' + (ok ? 'ok' : 'bad') + '" style="margin-top:8px">Продажа ' + fmt(N(p.target)) + ' ₽/шт → маржа ' + fmt(c.margK/100) + ' ₽ (' + c.margPct.toFixed(1) + '%)</div>';
    }
    h += '<div class="hint">Мин. цена продажи: при марже 20% — ' + per(c.minFor(20)) + ' ₽, при 30% — ' + per(c.minFor(30)) + ' ₽, при 50% — ' + per(c.minFor(50)) + ' ₽ за штуку.</div>';

    var dis = blocked() ? ' disabled title="' + blockTitle() + '"' : '';
    h += '<div style="display:grid;gap:5px;margin-top:10px">'
      + '<button class="btn" data-qkact="variant" title="Ctrl+Enter = зафиксировать вариант">Зафиксировать вариант</button>'
      + (hasBox ? '<button class="btn sec" data-qkact="applybox">Применить к открытой коробке</button>' : '')
      + '<button class="btn sec"' + dis + ' data-qkact="tocart">В корзину</button>'
      + '<button class="btn sec"' + dis + ' data-qkact="tobox">В коробку…</button>'
      + '<button class="btn sec"' + dis + ' data-qkact="copy">Скопировать расчёт</button>'
      + '</div>';

    if (p.variants.length) {
      var best = p.variants.slice().sort(function (a,b) { return a.per - b.per; })[0];
      h += '<label style="margin-top:10px">Варианты</label>' + p.variants.map(function (v, i) {
        var diffAbs = v.per - best.per;
        var diffPct = best.per > 0 ? diffAbs/best.per*100 : 0;
        var diffTxt = v === best ? ' ★' : ' (+' + per(diffAbs) + ', +' + diffPct.toFixed(1) + '%)';
        return '<div class="qk-var' + (v === best ? ' best' : '') + '"><span>' + esc(v.label) + '</span><b>' + per(v.per) + ' ₽/шт' + diffTxt + '</b><button class="btn sm dgr" data-qkact="delvar" data-i="' + i + '" aria-label="Удалить вариант">✕</button></div>';
      }).join('') + '<button class="btn sm sec" style="margin-top:5px" data-qkact="clearvar">Очистить варианты</button>';
    }

    if (p.recents.length) {
      h += '<label style="margin-top:10px">Последние расчёты</label>' + p.recents.map(function (x, i) {
        return '<div class="qk-var"><span>' + esc(x.name) + ' · ' + new Date(x.ts).toLocaleTimeString('ru-RU', { hour:'2-digit', minute:'2-digit' }) + '</span><b>' + per(x.per) + ' ₽/шт</b>'
          + '<span style="display:flex;gap:3px"><button class="btn sm sec" data-qkact="recent" data-i="' + i + '" aria-label="Восстановить расчёт">↺</button><button class="btn sm dgr" data-qkact="delrecent" data-i="' + i + '" aria-label="Удалить из истории">✕</button></span></div>';
      }).join('');
    }
    return h;
  }

  function pushRecent(c) {
    var p = S.quick, snap = {};
    Object.keys(p).forEach(function (k) { if (['presets','variants','recents','__init'].indexOf(k) < 0) snap[k] = p[k]; });
    var key = JSON.stringify(snap);
    p.recents = p.recents.filter(function (x) { return x.key !== key; });
    p.recents.unshift({ ts:Date.now(), key:key, name:p.name || 'Товар', per:c.per, totK:c.totK, params:snap });
    if (p.recents.length > 5) p.recents.length = 5;
    save();
  }

  function paint() {
    var c = calc();
    var res = U.$('qkRes'); if (res) res.innerHTML = resultHTML(c);
    paintBar(c);
    var mini = U.$('qkMini');
    if (mini) mini.innerHTML = '<span>Итог <b>' + fmt(c.totK/100) + ' ₽</b></span><span>' + per(c.per) + ' ₽/шт</span>'
      + (N(S.quick.target) > 0 ? '<span class="m" style="color:' + (c.margK >= 0 ? 'var(--green-d)' : 'var(--clay)') + '">маржа ' + fmt(c.margK/100) + ' ₽</span>' : '');
  }

  function trackOpts(bx) {
    var ts = (bx && bx.tracks) || [];
    return ts.map(function (t, i) { return '<option value="' + i + '">' + esc(t.trackCode || ('Трек ' + (i+1))) + '</option>'; }).join('')
      + '<option value="new">＋ Новый трек</option>';
  }
  function bindPicker() {
    var bs = U.$('qpBox'), ts = U.$('qpTrack'), go = U.$('qpGo');
    if (!bs) return;
    bs.onchange = function () {
      var bx = E.boxById(+bs.value);
      ts.innerHTML = bx ? trackOpts(bx) : '<option value="new">Первый трек</option>';
    };
    go.onclick = function () {
      var check = canUseData();
      if (!check.ok) {
        var msg = []; if (!check.hasPrice) msg.push('цену товара'); if (!check.hasWeight) msg.push('вес');
        C.fx.toast('Заполните ' + msg.join(' и ') + ' перед вставкой'); return;
      }
      var p = S.quick, c = calc();
      var target;
      if (bs.value === 'new') {
        if (C.auth.locked() && S.boxes.length >= 1) { C.fx.toast('На бесплатном тарифе доступна 1 коробка.'); return; }
        target = E.blankBox(); target.name = p.name ? 'Коробка · ' + p.name : 'Коробка из расчёта';
        S.boxes.push(target);
      } else target = E.boxById(+bs.value);
      if (!target) { C.fx.toast('Коробка не найдена'); return; }
      target.tracks = target.tracks || [];
      var t;
      if (ts.value === 'new' || !target.tracks.length) {
        t = { id:Date.now()+Math.random(), trackCode:'Новый трек', weight:'', chinaDelivery:'', length:'', width:'', height:'', items:[] };
        target.tracks.push(t);
      } else t = target.tracks[+ts.value];
      var q = Math.max(1, parseInt(p.qty) || 1);
      var totCNY = p.pricePer ? N(p.priceCNY) * q : N(p.priceCNY);
      var totRUB = p.pricePer ? N(p.priceRUB) * q : N(p.priceRUB);
      t.items.push({ name:p.name || 'Товар',
        priceCNY: totCNY ? String(Math.round(totCNY*100)/100) : '',
        priceRUB: totRUB ? String(Math.round(totRUB*100)/100) : '',
        qty:p.qty, weightTotal:p.weight, customRate:'', targetPrice:p.target, note:'', marketplaceUrl:'', defect:false, photos:[] });
      pushRecent(c); C.store.persist(); A.close();
      C.fx.toast('Вставлено в «' + target.name + '» · ' + (t.trackCode || 'новый трек'));
    };
  }
  function boxPicker() {
    A.open('Куда вставить товар',
      '<label for="qpBox">Коробка</label><select id="qpBox">'
      + S.boxes.map(function (b) { return '<option value="' + b.id + '"' + (b.id === S.boxId ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('')
      + '<option value="new">＋ Новая коробка</option></select>'
      + '<label for="qpTrack" style="margin-top:8px">Трек</label><select id="qpTrack">'
      + trackOpts(E.boxById(S.boxId) || S.boxes[0]) + '</select>'
      + '<div class="hint">Товар вставится с ценой ¥/₽, количеством, весом и ценой продажи из расчёта.</div>'
      + '<button class="btn" style="margin-top:10px;width:100%" id="qpGo">Вставить</button>');
    bindPicker();
  }

  /* «Применить к открытой коробке»: синхронизация параметров */
  function applyToBox() {
    var b = E.boxById(S.boxId); if (!b) { C.fx.toast('Откройте коробку'); return; }
    var p = S.quick;
    b.cargoId = +p.companyId || null;
    if (p.companyId) {
      var comp = company();
      var tf = currentTariff();
      if (tf) b.tariff = JSON.parse(JSON.stringify(tf.t));
      else b.tariff = null;
    } else b.tariff = null;
    if (p.customRate) {
      b.rateCNY = p.rateCNY || '';
      b.rateUSD = p.rateUSD || '';
      b.rateUSDT = p.rateUSDT || '';
    }
    if (p.commMode) {
      b.commission = p.comm || '';
      b.commBase = p.commBase || 'goods_delivery';
      b.commFixed = p.commFixed || '';
      b.commMin = p.commMin || '';
    }
    C.store.persist(); C.render();
    C.fx.toast('Параметры применены к коробке «' + b.name + '»');
  }

  /* --- автопересчёт весов --- */
  function syncWeightFromPer() {
    var p = S.quick, q = Math.max(1, parseInt(p.qty) || 1), wp = N(p.weightPer);
    p.weight = wp > 0 ? String(Math.round(wp * q * 1000) / 1000) : '';
    var el = U.$('qk-weight'); if (el) el.value = p.weight;
  }
  function syncWeightPerFromTotal() {
    var p = S.quick, q = Math.max(1, parseInt(p.qty) || 1), w = N(p.weight);
    p.weightPer = w > 0 ? String(Math.round(w / q * 1000) / 1000) : '';
    var el = U.$('qk-weightPer'); if (el) el.value = p.weightPer;
  }

  V.goods = function () {
    prefill();
    var p = S.quick, c = calc(), r = rates(), comp = company();
    var h = '<div class="topline"><h1>Быстрый расчёт товара</h1><div class="sp"><button class="btn sec sm" data-qkact="savepreset">Сохранить пресет</button><button class="btn sec sm" data-qkact="reset">Сбросить</button></div></div>';
    if (p.presets.length) h += '<div class="qk-chips">' + p.presets.map(function (x, i) {
      return '<span class="qk-chip" data-qkact="applypreset" data-i="' + i + '">' + esc(x.name) + '<i data-qkact="delpreset" data-i="' + i + '" aria-label="Удалить пресет">✕</i></span>';
    }).join('') + '</div>';

    h += '<div class="qk-wrap"><div>';

    /* --- Товар --- */
    h += '<div class="card"><label style="margin-bottom:8px">Товар</label><div class="tfields">'
      + '<div><label for="qk-name">Название</label><input id="qk-name" data-qk="name" value="' + esc(p.name) + '" placeholder="Для корзины и коробки"></div>'
      + '<div><label for="qk-qty">Количество, шт</label><input id="qk-qty" type="number" data-qk="qty" value="' + esc(p.qty) + '"></div>'
      + '<div><label for="qk-weightPer">Вес одной штуки, кг</label><input id="qk-weightPer" type="number" step="0.001" data-qk="weightPer" value="' + esc(p.weightPer) + '"></div>'
      + '<div><label for="qk-weight">Общий вес, кг</label><input id="qk-weight" type="number" step="0.001" data-qk="weight" value="' + esc(p.weight) + '"></div>'
      + '</div>'
      /* галка «цена за штуку» ПЕРЕД полями цены */
      + '<label style="display:flex;align-items:center;gap:8px;margin:10px 0 0;font:600 12px/1.3 inherit;color:var(--label);cursor:pointer;text-transform:none;letter-spacing:0;white-space:normal">'
      + '<input type="checkbox" data-qk="pricePer" style="width:16px;height:16px;accent-color:var(--green)"' + (p.pricePer ? ' checked' : '') + '> Цена указана за штуку</label>'
      + '<div class="tfields" style="margin-top:6px">'
      + '<div><label for="qk-pcny">Цена, ¥</label><input id="qk-pcny" type="number" step="0.01" data-qk="priceCNY" value="' + esc(p.priceCNY) + '"></div>'
      + '<div><label for="qk-prub">Цена, ₽</label><input id="qk-prub" type="number" step="0.01" data-qk="priceRUB" value="' + esc(p.priceRUB) + '"></div>'
      + '</div>'
      + '<div class="hint">Цена за штуку: ' + per(c.gPerK/100) + ' ₽ · вес на штуку: ' + (N(p.weightPer) || c.wPer).toFixed(3) + ' кг</div>'
      + '</div>';

    /* --- Доставка и карго (здесь же резерв на брак) --- */
    h += '<div class="card"><label style="margin-bottom:8px">Доставка и карго</label>'
      + '<div class="note info" style="margin-bottom:8px">Карго-компании могут взымать плату не только за доставку, но и за другие услуги: упаковку, страховку, таможенное оформление, хранение на складе. Полный список и тарифы уточняйте у своего карго.</div>'
      + '<div class="tfields">'
      + '<div><label for="qk-company">Карго-компания</label><select id="qk-company" data-qk="companyId"><option value="">— вручную —</option>' + S.companies.map(function (x) { return '<option value="' + x.id + '"' + (String(x.id) === String(p.companyId) ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>'
      + '<div><label for="qk-tariff">Тариф карго</label><select id="qk-tariff" data-qk="tariffIdx">' + tariffOpts(comp) + '</select></div>'
      + '<div><label for="qk-china">Доставка по Китаю, ¥</label><input id="qk-china" type="number" step="0.01" data-qk="china" value="' + esc(p.china) + '"></div>'
      + '<div><label for="qk-min">Минималка, ₽</label><input id="qk-min" type="number" step="0.01" data-qk="minCharge" value="' + esc(p.minCharge) + '"></div>'
      + '<div><label for="qk-pack">Прочее, ₽</label><input id="qk-pack" type="number" step="0.01" data-qk="pack" value="' + esc(p.pack) + '"></div>'
      + '<div><label for="qk-defect">Резерв на брак, %</label><input id="qk-defect" type="number" step="0.1" data-qk="defectPct" value="' + esc(p.defectPct) + '" placeholder="0"></div>'
      + '</div>'
      + '<div class="hint">Без своего курса используются общие настройки: ¥ = ' + r.cny + ' ₽, $ = ' + r.usd + ' ₽, ₮ = ' + r.usdt + ' ₽. Резерв на брак добавляется к себестоимости и учитывается в марже.</div>';

    /* --- Свой курс --- */
    h += '<label style="display:flex;align-items:center;gap:8px;margin:10px 0 0;font:600 12px/1.3 inherit;color:var(--label);cursor:pointer;text-transform:none;letter-spacing:0;white-space:normal">'
      + '<input type="checkbox" data-qk="customRate" style="width:16px;height:16px;accent-color:var(--green)"' + (p.customRate ? ' checked' : '') + '> Свой курс для этого расчёта</label>';
    if (p.customRate) {
      h += '<div class="tfields" style="margin-top:6px">'
        + '<div><label for="qk-rcny">Курс ¥, ₽</label><input id="qk-rcny" type="number" step="0.01" data-qk="rateCNY" value="' + esc(p.rateCNY) + '"></div>'
        + '<div><label for="qk-rusd">Курс $, ₽</label><input id="qk-rusd" type="number" step="0.01" data-qk="rateUSD" value="' + esc(p.rateUSD) + '"></div>'
        + '<div><label for="qk-rusdt">Курс ₮, ₽</label><input id="qk-rusdt" type="number" step="0.01" data-qk="rateUSDT" value="' + esc(p.rateUSDT) + '"></div>'
        + '</div>';
    }

    /* --- Комиссия --- */
    h += '<label style="display:flex;align-items:center;gap:8px;margin:10px 0 0;font:600 12px/1.3 inherit;color:var(--label);cursor:pointer;text-transform:none;letter-spacing:0;white-space:normal">'
      + '<input type="checkbox" data-qk="commMode" style="width:16px;height:16px;accent-color:var(--green)"' + (p.commMode ? ' checked' : '') + '> Учитывать комиссию</label>';
    if (p.commMode) {
      h += '<div class="tfields" style="margin-top:6px">'
        + '<div><label for="qk-comm">Комиссия, %</label><input id="qk-comm" type="number" step="0.1" data-qk="comm" value="' + esc(p.comm) + '"></div>'
        + '<div><label for="qk-commbase">База комиссии</label><select id="qk-commbase" data-qk="commBase"><option value="goods_delivery"' + (p.commBase==='goods_delivery'?' selected':'') + '>Товары + доставка</option><option value="goods"' + (p.commBase==='goods'?' selected':'') + '>Только товары</option></select></div>'
        + '<div><label for="qk-commfix">Комиссия фикс, ₽</label><input id="qk-commfix" type="number" step="0.01" data-qk="commFixed" value="' + esc(p.commFixed) + '"></div>'
        + '<div><label for="qk-commmin">Комиссия мин, ₽</label><input id="qk-commmin" type="number" step="0.01" data-qk="commMin" value="' + esc(p.commMin) + '"></div>'
        + '</div>';
    }

    /* --- Объём --- */
    h += '<label style="display:flex;align-items:center;gap:8px;margin:10px 0 0;font:600 12px/1.3 inherit;color:var(--label);cursor:pointer;text-transform:none;letter-spacing:0;white-space:normal">'
      + '<input type="checkbox" data-qk="volMode" style="width:16px;height:16px;accent-color:var(--green)"' + (p.volMode ? ' checked' : '') + '> Расчёт по объёму (габариты, плотность, тариф за м³)</label>';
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

    /* --- Продажа --- */
    h += '<div class="card"><label style="margin-bottom:8px">Продажа</label><div class="tfields">'
      + '<div><label for="qk-target">Цена продажи, ₽/шт</label><input id="qk-target" type="number" step="0.01" data-qk="target" value="' + esc(p.target) + '"></div>'
      + '</div><div class="hint">Маржа считается как разница между ценой продажи и полной себестоимостью с учётом всех слоёв, включая резерв на брак.</div></div>';

    h += '</div><aside class="qk-res"><div class="card" id="qkRes">' + resultHTML(c) + '</div></aside></div>';
    h += '<div class="qk-mini" id="qkMini"></div>';
    return h;
  };

  document.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-qk');
    if (!k) return;
    var p = S.quick;

    if (k === 'priceCNY') {
      p.priceSrc = 'CNY'; p.priceCNY = t.value;
      p.priceRUB = t.value === '' ? '' : String(Math.round(N(t.value) * rates().cny * 100) / 100);
      var ru = U.$('qk-prub'); if (ru) ru.value = p.priceRUB;
    } else if (k === 'priceRUB') {
      p.priceSrc = 'RUB'; p.priceRUB = t.value;
      p.priceCNY = t.value === '' ? '' : String(Math.round(N(t.value) / rates().cny * 100) / 100);
      var cn = U.$('qk-pcny'); if (cn) cn.value = p.priceCNY;
    } else if (k === 'rateCNY' || k === 'rateUSD' || k === 'rateUSDT') {
      p[k] = t.value;
      if (p.priceSrc === 'CNY' && p.priceCNY !== '') {
        p.priceRUB = String(Math.round(N(p.priceCNY) * rates().cny * 100) / 100);
        var ru2 = U.$('qk-prub'); if (ru2) ru2.value = p.priceRUB;
      } else if (p.priceSrc === 'RUB' && p.priceRUB !== '') {
        p.priceCNY = String(Math.round(N(p.priceRUB) / rates().cny * 100) / 100);
        var cn2 = U.$('qk-pcny'); if (cn2) cn2.value = p.priceCNY;
      }
    } else if (k === 'weightPer') {
      p.weightPer = t.value; syncWeightFromPer();
    } else if (k === 'weight') {
      p.weight = t.value; syncWeightPerFromTotal();
    } else if (k === 'qty') {
      p.qty = t.value;
      if (N(p.weightPer) > 0) syncWeightFromPer();
      else if (N(p.weight) > 0) syncWeightPerFromTotal();
    } else {
      p[k] = t.value;
    }
    save(); paint();
  }, true);

  document.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-qk');
    if (!k) return;
    if (k === 'volMode') { S.quick.volMode = t.checked; save(); C.render(); return; }
    if (k === 'pricePer') { S.quick.pricePer = t.checked; save(); C.render(); return; }
    if (k === 'commMode') { S.quick.commMode = t.checked; save(); C.render(); return; }
    if (k === 'customRate') { S.quick.customRate = t.checked; save(); C.render(); return; }
    if (k === 'companyId') {
      S.quick.companyId = t.value;
      S.quick.tariffIdx = '';
      var comp = E.company(+t.value || null);
      if (comp && comp.tariffs && comp.tariffs.length) {
        var tf = comp.tariffs[0];
        S.quick.tariffIdx = '0';
        S.quick.tariff = tf.amount; S.quick.tariffCur = tf.currency || 'CNY';
        S.quick.mode = comp.shipMode || 'sborny';
        S.quick.norm = comp.volNorm || 200;
        S.quick.thr = comp.densityThreshold || 100;
        S.quick.minCharge = comp.minCharge || '';
      }
      save(); C.render();
      if (comp) C.fx.toast('Выбрана «' + comp.name + '» — выберите тариф');
      return;
    }
    if (k === 'tariffIdx') {
      var comp2 = company();
      var i = +t.value;
      if (comp2 && comp2.tariffs && comp2.tariffs[i]) {
        var tf2 = comp2.tariffs[i];
        S.quick.tariff = tf2.amount; S.quick.tariffCur = tf2.currency || 'CNY';
      }
      save(); paint(); return;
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
    if ((a === 'tocart' || a === 'tobox' || a === 'copy') && blocked()) { C.fx.toast(blockTitle()); return; }
    if (a === 'variant') {
      p.variants.push({ label:(p.name || 'Товар') + ' · ' + c.basis, per:c.per, totK:c.totK, ts:Date.now() });
      if (p.variants.length > 6) p.variants.shift();
      pushRecent(c); save(); paint(); C.fx.toast('Вариант зафиксирован');
    }
    if (a === 'delvar') { p.variants.splice(i,1); save(); paint(); }
    if (a === 'clearvar') { p.variants = []; save(); paint(); }
    if (a === 'recent') {
      var rc = p.recents[i]; if (!rc) return;
      Object.keys(rc.params).forEach(function (k) { p[k] = rc.params[k]; });
      save(); C.render(); C.fx.toast('Расчёт восстановлен');
    }
    if (a === 'delrecent') { p.recents.splice(i,1); save(); paint(); }
    if (a === 'usefact') {
      var f = fact(c); if (!f) return;
      p.pricePer = true; p.priceSrc = 'RUB'; p.priceRUB = String(Math.round(f.goodsPer * 100) / 100);
      p.priceCNY = String(Math.round(f.goodsPer / rates().cny * 100) / 100);
      save(); C.render(); C.fx.toast('Цена факта подставлена: ' + per(f.goodsPer) + ' ₽/шт');
    }
    if (a === 'applybox') { applyToBox(); }
    if (a === 'tocart') {
      var check = canUseData();
      if (!check.ok) {
        var msg = []; if (!check.hasPrice) msg.push('цену товара'); if (!check.hasWeight) msg.push('вес');
        C.fx.toast('Заполните ' + msg.join(' и ') + ' перед добавлением в корзину'); return;
      }
      E.pushItemToCart({ name:p.name || 'Товар', priceCNY:p.priceCNY || '', priceRUB:p.priceRUB || '', qty:p.qty, weightTotal:p.weight, note:'', marketplaceUrl:'' }, { chinaDelivery:p.china });
      pushRecent(c); C.store.persist(); C.fx.toast('Добавлено в корзину: ' + per(c.per) + ' ₽/шт');
    }
    if (a === 'tobox') { boxPicker(); }
        if (a === 'copy') {
      var check2 = canUseData();
      if (!check2.ok) {
        var msg2 = []; if (!check2.hasPrice) msg2.push('цену товара'); if (!check2.hasWeight) msg2.push('вес');
        C.fx.toast('Заполните ' + msg2.join(' и ') + ' перед копированием'); return;
      }
      var f2 = fact(c);
      var txt = 'Расчёт: ' + (p.name || 'товар') + '\nЦена ' + (p.priceCNY||0) + ' ¥ = ' + (p.priceRUB||0) + ' ₽' + (p.pricePer?' за штуку':' за всё') + ' · ' + p.qty + ' шт · ' + (p.weightPer||0) + ' кг/шт · ' + (p.weight||0) + ' кг всего\n'
        + 'Товар ' + fmt(c.gK/100) + ' ₽\nКитай ' + fmt(c.chK/100) + ' ₽\nКарго ' + fmt(c.caK/100) + ' ₽ (' + c.basis + (c.minApplied ? ', минималка ' + fmt(c.minK/100) + ' ₽' : '') + ')\n'
        + (p.commMode ? commLabel() + ' ' + fmt(c.cmK/100) + ' ₽\n' : '')
        + (c.resK ? 'Резерв на брак ' + (N(p.defectPct)||0) + '% ' + fmt(c.resK/100) + ' ₽\n' : '')
        + 'Курсы' + (p.customRate ? ' (свои)' : ' (из настроек)') + ': ¥ = ' + c.r.cny + ' ₽, $ = ' + c.r.usd + ' ₽, ₮ = ' + c.r.usdt + ' ₽\n'
        + 'Итого ' + fmt(c.totK/100) + ' ₽ · ' + per(c.per) + ' ₽/шт'
        + (N(p.target) ? '\nМаржа при ' + p.target + ' ₽: ' + fmt(c.margK/100) + ' ₽ (' + c.margPct.toFixed(1) + '%)' : '')
        + (f2 ? '\nФакт в коробке «' + f2.box + '»: ' + per(f2.fper) + ' ₽/шт (' + (f2.diff >= 0 ? '+' : '') + f2.pct.toFixed(1) + '%)' : '')
        + C.brand.textFooter();
      pushRecent(c);
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
      else C.fx.toast('Скопируйте вручную');
    } {
      var check2 = canUseData();
      if (!check2.ok) {
        var msg2 = []; if (!check2.hasPrice) msg2.push('цену товара'); if (!check2.hasWeight) msg2.push('вес');
        C.fx.toast('Заполните ' + msg2.join(' и ') + ' перед копированием'); return;
      }
      var f2 = fact(c);
      var txt = 'Расчёт: ' + (p.name || 'товар') + '\nЦена ' + (p.priceCNY||0) + ' ¥ = ' + (p.priceRUB||0) + ' ₽' + (p.pricePer?' за штуку':' за всё') + ' · ' + p.qty + ' шт · ' + (p.weightPer||0) + ' кг/шт · ' + (p.weight||0) + ' кг всего\n'
        + 'Товар ' + fmt(c.gK/100) + ' ₽\nКитай ' + fmt(c.chK/100) + ' ₽\nКарго ' + fmt(c.caK/100) + ' ₽ (' + c.basis + (c.minApplied ? ', минималка ' + fmt(c.minK/100) + ' ₽' : '') + ')\n'
        + (p.commMode ? commLabel() + ' ' + fmt(c.cmK/100) + ' ₽\n' : '')
        + (c.resK ? 'Резерв на брак ' + (N(p.defectPct)||0) + '% ' + fmt(c.resK/100) + ' ₽\n' : '')
        + 'Курсы' + (p.customRate ? ' (свои)' : ' (из настроек)') + ': ¥ = ' + c.r.cny + ' ₽, $ = ' + c.r.usd + ' ₽, ₮ = ' + c.r.usdt + ' ₽\n'
        + 'Итого ' + fmt(c.totK/100) + ' ₽ · ' + per(c.per) + ' ₽/шт'
        + (N(p.target) ? '\nМаржа при ' + p.target + ' ₽: ' + fmt(c.margK/100) + ' ₽ (' + c.margPct.toFixed(1) + '%)' : '')
        + (f2 ? '\nФакт в коробке «' + f2.box + '»: ' + per(f2.fper) + ' ₽/шт (' + (f2.diff >= 0 ? '+' : '') + f2.pct.toFixed(1) + '%)' : '');
      pushRecent(c);
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
      else C.fx.toast('Скопируйте вручную');
    }
    if (a === 'savepreset') {
      var nm = prompt('Название пресета', p.name || 'Пресет'); if (!nm) return;
      var cp = {}; Object.keys(p).forEach(function (k) { if (['presets','variants','recents','__init'].indexOf(k) < 0) cp[k] = p[k]; });
      p.presets.push({ name:nm, params:cp }); save(); C.render(); C.fx.toast('Пресет сохранён');
    }
    if (a === 'applypreset') {
      var pr = p.presets[i]; if (!pr) return;
      Object.keys(pr.params).forEach(function (k) { p[k] = pr.params[k]; });
      save(); C.render(); C.fx.toast('Пресет применён');
    }
    if (a === 'delpreset') { p.presets.splice(i,1); save(); C.render(); }
    if (a === 'reset') {
      var keep = { presets:p.presets, variants:p.variants, recents:p.recents, __init:true };
      S.quick = Object.assign(defaults(), keep); save(); C.render();
    }
  }, true);

  C.QK = { calc: calc, paint: paint, fact: fact };
  if (S.view === 'goods') C.render();
})(window.CC);
