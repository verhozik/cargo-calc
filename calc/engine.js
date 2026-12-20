/* engine.js — вся математика: коробка, распределение, корзина. Без DOM.
   Все суммы считаются и суммируются в целых копейках: разбивка итога
   всегда сходится с суммой позиций. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S;
  var E = C.E = {};

  E.rates = function (b) { var d = S.settings; return {
    cny: U.N(b && b.rateCNY) || U.N(d.rateCNY) || 12.5,
    usdt: U.N(b && b.rateUSDT) || U.N(d.rateUSDT) || 92,
    usd: U.N(b && b.rateUSD) || U.N(d.rateUSD) || 90 }; };
  E.rub = function (a, c, r) { a = U.N(a);
    if (c === 'RUB') return a; if (c === 'CNY') return a * r.cny;
    if (c === 'USDT') return a * r.usdt; if (c === 'USD') return a * r.usd; return 0; };
  E.company = function (id) { return S.companies.find(function (c) { return c && c.id === id; }) || null; };
  E.boxById = function (id) { return S.boxes.find(function (b) { return b && b.id === id; }) || null; };
  E.blankBox = function () { var d = S.settings; return {
    id: Date.now(), name:'Коробка ' + new Date().toLocaleDateString('ru-RU'), status:'paid',
    date:new Date().toISOString().slice(0,10), arrival:'', cargoId:null, cellCode:'', tariff:null,
    rateCNY:d.rateCNY||'12.5', rateUSDT:d.rateUSDT||'92', rateUSD:d.rateUSD||'90',
    totalWeight:'', tracksCount:'', commission:'', densityThreshold:'', tariffM3:'', tariffM3Cur:'USD',
    cargoTotal:'', cargoTotalCur:'CNY', cargoDel:'', cargoDelCur:'CNY', cargoPack:'', cargoPackCur:'CNY',
    cargoIns:'', cargoInsCur:'CNY', cargoTrans:'', cargoTransCur:'CNY', cargoOther:'', cargoOtherCur:'CNY',
    deliveryTK:'', currencyTK:'CNY', deliveryExtra:'', currencyExtra:'CNY',
    boxL:'', boxW:'', boxH:'', commBase:'goods_delivery', commFixed:'', commMin:'', defectMode:'separate',
    extraCosts:[], tracks:[] }; };

  E.allocK = function (totalK, weights) {
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    if (sum <= 0 || totalK <= 0) return weights.map(function () { return 0; });
    var raw = weights.map(function (w) { return totalK * w / sum; });
    var base = raw.map(Math.floor);
    var rem = totalK - base.reduce(function (a, b) { return a + b; }, 0);
    var order = raw.map(function (v, i) { return [i, v - base[i]]; }).sort(function (a, b) { return b[1] - a[1]; });
    for (var i = 0; i < rem; i++) base[order[i % order.length][0]]++;
    return base;
  };
  E.weightBasis = function (list, totalW, noQ, base) {
    if (totalW <= 0) return list.map(function (x) { return x.q; });
    return list.map(function (x) { return x.w > 0 ? x.w : (noQ > 0 ? (x.q / noQ) * Math.max(0, base - totalW) : 0); });
  };
  E.volDensity = function (b) {
    var v = (U.N(b.boxL) * U.N(b.boxW) * U.N(b.boxH)) / 1e6;
    var w = Math.max(U.N(b.totalWeight), (b.tracks || []).reduce(function (a, t) {
      return a + Math.max(U.N(t.weight), (t.items || []).reduce(function (x, i) { return x + U.N(i.weightTotal); }, 0)); }, 0));
    return v > 0 ? w / v : 0;
  };

  E.compute = function (b) {
    var r = E.rates(b), tracks = [], problems = [];
    var totalW = 0, totalQ = 0, volSum = 0, weightedQty = 0, noQ = 0;
    (b.tracks || []).forEach(function (t) {
      var tw = U.N(t.weight), china = E.rub(t.chinaDelivery, 'CNY', r);
      var vol = (U.N(t.length) * U.N(t.width) * U.N(t.height)) / 1e6;
      var iw = 0, iq = 0, iwq = 0, inq = 0, list = [];
      (t.items || []).forEach(function (it) {
        var q = Math.max(1, parseInt(it.qty) || 1), w = U.N(it.weightTotal);
        var g = U.N(it.priceRUB) || U.N(it.priceCNY) * (U.N(it.customRate) || r.cny);
        iw += w; iq += q; if (w > 0) iwq += q; else inq += q;
        list.push({ it: it, t: t, q: q, w: w, g: g });
      });
      var eff = Math.max(tw, iw);
      tracks.push({ t:t, china:china, vol:vol, eff:eff, iw:iw, iq:iq, iwq:iwq, inq:inq, list:list });
      totalW += eff; totalQ += iq; volSum += vol; weightedQty += iwq; noQ += inq;
    });
    var boxVol = (U.N(b.boxL) * U.N(b.boxW) * U.N(b.boxH)) / 1e6, volAll = volSum + boxVol;
    var boxW = Math.max(U.N(b.totalWeight), totalW);
    var line = E.rub(b.cargoTotal, b.cargoTotalCur || 'CNY', r);
    var sub = E.rub(b.cargoDel, b.cargoDelCur, r) + E.rub(b.cargoPack, b.cargoPackCur, r) + E.rub(b.cargoIns, b.cargoInsCur, r) + E.rub(b.cargoTrans, b.cargoTransCur, r) + E.rub(b.cargoOther, b.cargoOtherCur, r);
    var cargo = Math.max(line, sub), prelim = false, mode = 'sborny', comp = E.company(b.cargoId);
    if (!cargo && b.tariff && U.N(b.tariff.amount) > 0) {
      prelim = true; mode = (comp && comp.shipMode) || 'sborny';
      var norm = U.N(comp && comp.volNorm) || 200, thr = U.N(b.densityThreshold) || U.N(comp && comp.densityThreshold) || 100;
      if (mode === 'oversize' && volAll > 0 && (boxW / volAll) < thr && U.N(b.tariffM3) > 0) cargo = volAll * E.rub(b.tariffM3, b.tariffM3Cur || 'USD', r);
      else { var charge = mode === 'oversize' ? boxW : Math.max(boxW, volAll * norm); cargo = charge * E.rub(b.tariff.amount, b.tariff.currency || 'CNY', r); }
      if (comp && U.N(comp.minCharge) > 0) cargo = Math.max(cargo, U.N(comp.minCharge));
    }
    var poolBase = cargo + E.rub(b.deliveryTK, b.currencyTK, r) + E.rub(b.deliveryExtra, b.currencyExtra, r);
    var pct = (U.N(b.commission) || U.N(S.settings.commission) || 0) / 100;
    var commBase = b.commBase || 'goods_delivery';
    var avgW = weightedQty > 0 ? totalW / weightedQty : 0;
    var base = Math.max(boxW, totalW + noQ * avgW);
    var flat = []; tracks.forEach(function (tr) { tr.list.forEach(function (x) { flat.push(x); }); });
    var poolShares = E.allocK(Math.round(poolBase * 100), E.weightBasis(flat, totalW, noQ, base));
    var extraShares = flat.map(function () { return 0; });
    (b.extraCosts || []).forEach(function (x) {
      var amt = Math.round(E.rub(x.amount, x.cur, r) * 100); if (amt <= 0) return;
      var w = flat.map(function (f) {
        if (x.alloc === 'qty') return f.q;
        if (x.alloc === 'value') return f.g;
        if (x.alloc === 'equal') return 1;
        return f.w > 0 ? f.w : f.q;
      });
      E.allocK(amt, w).forEach(function (v, i) { extraShares[i] += v; });
    });

    var out = [], tOut = [], idx = 0;
    var sG = 0, sCh = 0, sCa = 0, sCm = 0, sTo = 0, defK = 0, qty = 0;
    var defectMode = b.defectMode || 'separate';
    tracks.forEach(function (tr) {
      var cw = E.weightBasis(tr.list, tr.iw, tr.inq, Math.max(tr.eff, tr.iw + tr.inq * (tr.iwq > 0 ? tr.iw / tr.iwq : 0)));
      var chinaShares = E.allocK(Math.round(tr.china * 100), cw);
      var tG = 0, tCh = 0, tCa = 0, tCm = 0, tTo = 0;
      tr.list.forEach(function (x, ii) {
        var dK = poolShares[idx] + extraShares[idx]; idx++;
        var cK = chinaShares[ii];
        var gK = Math.round(x.g * 100);
        var baseK = commBase === 'goods' ? gK : gK + cK + dK;
        var cmK = Math.round(baseK * pct);
        if (U.N(b.commFixed) > 0) cmK += Math.round(U.N(b.commFixed) * 100);
        if (U.N(b.commMin) > 0) cmK = Math.max(cmK, Math.round(U.N(b.commMin) * 100));
        var totK = gK + cK + dK + cmK;
        var rec = { it:x.it, t:tr.t, q:x.q, w:x.w, goods:gK/100, china:cK/100, cargo:dK/100, comm:cmK/100,
                    total:totK/100, per:(totK/100)/x.q, margin:U.N(x.it.targetPrice)*x.q - totK/100, defect:!!x.it.defect,
                    missW: (!x.it.defect && x.w <= 0), missP: (!x.it.defect && gK <= 0) };
        out.push(rec);
        if (rec.defect) defK += totK;
        else { sG+=gK; sCh+=cK; sCa+=dK; sCm+=cmK; sTo+=totK; qty+=x.q;
               tG+=gK; tCh+=cK; tCa+=dK; tCm+=cmK; tTo+=totK; }
        if (rec.missW) problems.push({ text:'Без веса: ' + (x.it.name||'товар'), tid:tr.t.id, ii:ii, field:'weightTotal' });
        if (rec.missP) problems.push({ text:'Без цены: ' + (x.it.name||'товар'), tid:tr.t.id, ii:ii, field:'priceCNY' });
      });
      tOut.push({ t:tr.t, goods:tG/100, china:tCh/100, cargo:tCa/100, comm:tCm/100, total:tTo/100, eff:tr.eff, vol:tr.vol });
    });
    if (defectMode === 'spread' && defK > 0 && sTo > 0) {
      var live = out.filter(function (x) { return !x.defect; });
      var sh = E.allocK(defK, live.map(function (x) { return Math.round(x.total * 100); }));
      live.forEach(function (x, i) {
        x.total += sh[i]/100; x.per = x.total/x.q; x.margin = U.N(x.it.targetPrice)*x.q - x.total; sTo += sh[i];
      });
    }
    if (!r.cny) problems.push({ text:'Не задан курс ¥', field:'rateCNY' });
    if (U.N(b.tracksCount) > (b.tracks||[]).length) problems.push({ text:'Не хватает треков: ' + (U.N(b.tracksCount) - (b.tracks||[]).length) });
    return { items:out, tracks:tOut, problems:problems, prelim:prelim, mode:mode, pool:poolBase, rates:r,
      totals:{ goods:sG/100, china:sCh/100, cargo:sCa/100, comm:sCm/100, total:sTo/100, weight:boxW, qty:qty, vol:volAll,
               defectLoss: defectMode === 'separate' ? defK/100 : 0 } };
  };

  /* ---- корзина ---- */
  E.cp = function () { var c = S.settings.cart || {}; return {
    rate: U.N(c.rate) || U.N(S.settings.rateCNY) || 12.5, tariff: U.N(c.tariff),
    comm: U.N(c.comm) || U.N(S.settings.commission) || 0, savings: c.savings !== false, compact: !!c.compact }; };
  E.setCp = function (k, v) { S.settings.cart = S.settings.cart || {}; S.settings.cart[k] = v; C.store.persist(); };
  E.offerCalc = function (it, o, p) {
    var q = Math.max(1, parseInt(it.qty) || 1), w = U.N(it.weightTotal);
    var gK = Math.round((U.N(o.priceRUB) || U.N(o.priceCNY) * p.rate) * 100);
    var chK = Math.round(U.N(o.chinaDelivery) * p.rate * 100);
    var caK = Math.round(w * p.tariff * p.rate * 100);
    var cmK = Math.round((gK + chK + caK) * (p.comm / 100));
    var totK = gK + chK + caK + cmK;
    return { goods:gK/100, china:chK/100, cargo:caK/100, comm:cmK/100, total:totK/100, per:(totK/100)/q, q:q };
  };
  E.cartEval = function (it, p) {
    var offers = (it.offers || []).map(function (o) { return { o:o, c:E.offerCalc(it, o, p) }; });
    var priced = offers.filter(function (x) { return x.c.total > 0; });
    var sorted = (priced.length ? priced : offers).slice().sort(function (a, b) { return a.c.per - b.c.per; });
    var best = sorted[0] || null, worst = sorted[sorted.length - 1] || null;
    var save = (best && worst && offers.length > 1) ? (worst.c.per - best.c.per) * best.c.q : 0;
    return { offers:offers, best:best, worst:worst, save:save, total:best ? best.c.total : 0, qty:Math.max(1, parseInt(it.qty) || 1) };
  };
  E.cartList = function () {
    var p = E.cp(), list = S.cart.map(function (it) { return { it:it, e:E.cartEval(it, p) }; });
    if (S.cartFilter === 'multi') list = list.filter(function (x) { return (x.it.offers||[]).length > 1; });
    if (S.cartFilter === 'noprice') list = list.filter(function (x) { return !x.e.total; });
    if (S.cartFilter === 'issue') list = list.filter(function (x) { return x.it.received && x.it.received !== 'ok'; });
    if (S.cartQ) { var q = S.cartQ; list = list.filter(function (x) {
      var hay = x.it.name + ' ' + (x.it.note||'');
      (x.it.offers||[]).forEach(function (o) { hay += ' ' + (o.supplier||'') + ' ' + (o.url||''); });
      return hay.toLowerCase().indexOf(q) >= 0; }); }
    list.sort(function (a, b) {
      if (S.cartSort === 'total') return b.e.total - a.e.total;
      if (S.cartSort === 'save') return b.e.save - a.e.save;
      if (S.cartSort === 'qty') return b.e.qty - a.e.qty;
      return String(a.it.name).localeCompare(String(b.it.name), 'ru');
    });
    return list;
  };
  E.cartTotals = function () { var l = E.cartList(); return {
    items:S.cart.length, offers:S.cart.reduce(function (a,x) { return a + (x.offers||[]).length; }, 0),
    sum:l.reduce(function (a,x) { return a + x.e.total; }, 0), save:l.reduce(function (a,x) { return a + x.e.save; }, 0),
    qty:l.reduce(function (a,x) { return a + x.e.qty; }, 0), shown:l.length }; };
  E.migrateCart = function () {
    var cur = U.read(C.K.cart, null);
    if (Array.isArray(cur) && cur.length && cur[0] && Array.isArray(cur[0].offers)) return cur;
    var flat = null;
    if (Array.isArray(cur) && cur.length) flat = cur;
    else for (var i = 0; i < C.LEGACY_CART.length; i++) { var v = U.read(C.LEGACY_CART[i], null); if (Array.isArray(v) && v.length) { flat = v; break; } }
    if (!flat) return [];
    var map = {};
    flat.forEach(function (x) {
      var name = x.name || x.title || x.product || 'Товар', key = String(name).trim().toLowerCase();
      if (!map[key]) map[key] = { id:Date.now()+Math.random(), name:name, qty:x.qty||x.count||1,
        weightTotal: x.weightTotal != null ? x.weightTotal : (x.weight||''), note:x.note||'', received:'', receivedQty:'', receiveNote:'', offers:[] };
      map[key].offers.push({ id:Date.now()+Math.random(),
        supplier: x.supplier || x.shop || U.hostOf(x.url || x.marketplaceUrl || x.link || ''),
        url: x.url || x.marketplaceUrl || x.link || '',
        priceCNY: x.priceCNY != null ? x.priceCNY : (x.price != null ? x.price : ''),
        priceRUB: x.priceRUB != null ? x.priceRUB : (x.priceRub || ''),
        chinaDelivery: x.chinaDelivery != null ? x.chinaDelivery : (x.delivery || ''), note:x.note||'' });
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  };
  E.pushItemToCart = function (it, track) {
    var key = String(it.name || 'Товар').trim().toLowerCase();
    var target = S.cart.find(function (x) { return String(x.name).trim().toLowerCase() === key; });
    if (!target) { target = { id:Date.now()+Math.random(), name:it.name||'Товар', qty:it.qty||1,
      weightTotal:it.weightTotal||'', note:it.note||'', received:'', receivedQty:'', receiveNote:'', offers:[] }; S.cart.push(target); }
    var o = { id:Date.now()+Math.random(), supplier:U.hostOf(it.marketplaceUrl||'')||'Поставщик',
      url:it.marketplaceUrl||'', priceCNY:it.priceCNY||'', priceRUB:it.priceRUB||'', chinaDelivery:'', note:it.note||'' };
    if (track) o.chinaDelivery = track.chinaDelivery || '';
    target.offers.push(o);
  };
  E.boxToCart = function (b, replace) {
    var rows = []; (b.tracks||[]).forEach(function (t) { (t.items||[]).forEach(function (it) { rows.push({ t:t, it:it }); }); });
    if (!rows.length) { C.fx.toast('В коробке нет товаров'); return; }
    if (replace) { C.fx.cartSnap(); S.cart = []; }
    rows.forEach(function (r) { E.pushItemToCart(r.it, r.t); });
    C.store.persist(); C.render();
    C.fx.toast(replace ? 'Корзина перезагружена из коробки' : 'Добавлено в корзину', replace ? C.fx.cartUndo : null);
  };
})(window.CC);
