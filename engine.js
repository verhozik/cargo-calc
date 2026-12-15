/* engine.js — модель расчёта. Данные калькулятора только читает. */
var Engine = (function () {
  "use strict";
  var num = Money.num, Kk = Money.K, F = Money.fmt;
  var EXTK = "cargo_ext_v1", DIMK = "cargo_dims_v1";

  function ext(id){ var s = load(EXTK, {}) || {}; return s[id] || {}; }
  function setExt(id, patch){ var s = load(EXTK, {}) || {}; s[id] = Object.assign({}, s[id] || {}, patch); save(EXTK, s); }
  function dims(){ var s = load(DIMK, {}) || {}; if (!s.t) s.t = {}; if (!s.b) s.b = {}; return s; }
  function trackDimsOn(bid, t){
    var s = dims(), k = bid + ":" + t.id;
    if (s.t[k] !== undefined) return !!s.t[k];
    return (num(t.length) || num(t.width) || num(t.height)) > 0;
  }
  function setTrackDims(bid, tid, on){ var s = dims(); s.t[bid + ":" + tid] = !!on; save(DIMK, s); }
  function boxDims(bid){ return dims().b[bid] || { l: "", w: "", h: "" }; }
  function setBoxDims(bid, d){ var s = dims(); s.b[bid] = d; save(DIMK, s); }

  function company(box){ return (load("cargo_companies", []) || []).find(function (c) { return c && c.id === box.cargoId; }) || null; }

  function readLive(box){
    var g = function (id){ var e = document.getElementById(id); return e ? e.value : ""; };
    var cards = Array.prototype.slice.call(document.querySelectorAll(".track-card"));
    if (!cards.length) return box;
    return Object.assign({}, box, {
      totalWeight: g("boxTotalWeight"), commission: g("boxCommission"),
      tariff: typeof getSelectedTariff === "function" ? getSelectedTariff() : box.tariff,
      rateCNY: g("boxRateCNY"), rateUSDT: g("boxRateUSDT"), rateUSD: g("boxRateUSD"),
      cargoTotal: g("boxCargoTotal"), cargoTotalCur: g("boxCargoTotalCur"),
      cargoDel: g("boxCargoDel"), cargoDelCur: g("boxCargoDelCur"),
      cargoPack: g("boxCargoPack"), cargoPackCur: g("boxCargoPackCur"),
      cargoIns: g("boxCargoIns"), cargoInsCur: g("boxCargoInsCur"),
      cargoTrans: g("boxCargoTrans"), cargoTransCur: g("boxCargoTransCur"),
      cargoOther: g("boxCargoOther"), cargoOtherCur: g("boxCargoOtherCur"),
      deliveryTK: g("boxDeliveryTK"), currencyTK: g("boxCurrencyTK"),
      deliveryExtra: g("boxDeliveryExtra"), currencyExtra: g("boxCurrencyExtra"),
      showDims: typeof boxUI !== "undefined" ? boxUI.showDims : box.showDims,
      tracks: cards.map(function (c) {
        var q = function (s){ var e = c.querySelector(s); return e ? e.value : ""; };
        return { id: c.dataset.trackId, trackCode: q(".trackCode"), weight: q(".trackWeight"),
          chinaDelivery: q(".trackChinaDelivery"), length: q(".trackLength"), width: q(".trackWidth"),
          height: q(".trackHeight"),
          items: Array.prototype.slice.call(c.querySelectorAll(".item-card")).map(collectItemData) };
      })
    });
  }

  /* Вес трека = НАИБОЛЬШЕЕ из: вес упаковки трека и сумма весов его товаров */
  function trackMetrics(b, t, r){
    var W = 0, M = 0, Nn = 0, goods = 0, pieces = 0, def = 0;
    (t.items || []).forEach(function (i){
      var q = parseInt(i.qty) || 1;
      if (i.defect){ def += q; return; }
      var w = num(i.weightTotal);
      W += w; if (w > 0) M += q; else Nn += q;
      pieces += q;
      goods += num(i.priceRUB) || num(i.priceCNY) * (num(i.customRate) || r.cny);
    });
    var pack = num(t.weight);
    var eff = Math.max(pack, W);
    var on = trackDimsOn(b.id, t);
    var vol = on ? (num(t.length) * num(t.width) * num(t.height)) / 1e6 : 0;
    return { W: W, M: M, Nn: Nn, goods: goods, pieces: pieces, def: def, pack: pack, eff: eff,
      vol: vol, on: on, dens: vol > 0 ? eff / vol : 0 };
  }

  function compute(box, live){
    var b = live ? readLive(box) : box;
    var e = ext(b.id), comp = company(b);
    var r = { cny: num(b.rateCNY), usdt: num(b.rateUSDT), usd: num(b.rateUSD) };
    var mode = (comp && comp.shipMode) || e.shipMode || "sborny";
    var norm = num(comp && comp.volNorm) || num(e.volNorm) || 200;
    var thr = num(comp && comp.densityThreshold) || num(b.densityThreshold) || 100;
    var m3amt = num(comp && comp.tariffM3) || num(b.tariffM3), m3cur = (comp && comp.tariffM3Cur) || b.tariffM3Cur || "USD";
    var minCharge = Kk(comp && comp.minCharge);
    var alloc = e.alloc || {}, commBase = e.commBase || "goods", defectMode = e.defectMode || "exclude";
    var extraCosts = e.extraCosts || [];

    var tracks = (b.tracks || []).map(function (t){
      var items = (t.items || []).map(function (i){
        var q = parseInt(i.qty) || 1, w = num(i.weightTotal);
        var priceK = Kk(num(i.priceRUB) || num(i.priceCNY) * (num(i.customRate) || r.cny));
        return { it: i, q: q, w: w, priceK: priceK, defect: !!i.defect };
      });
      var good = items.filter(function (x){ return !x.defect; });
      var m = trackMetrics(b, t, r);
      m.items = items; m.good = good; m.t = t;
      m.chinaK = Math.round(num(t.chinaDelivery) * r.cny * 100);
      return m;
    });

    var allGood = []; tracks.forEach(function (tr){ tr.good.forEach(function (x){ allGood.push(x); }); });
    var totalW = allGood.reduce(function (a, x){ return a + x.w; }, 0);
    var totalPieces = allGood.reduce(function (a, x){ return a + x.q; }, 0);
    var goodsK = allGood.reduce(function (a, x){ return a + x.priceK; }, 0);
    var defectK = tracks.reduce(function (a, tr){ return a + tr.items.filter(function (x){ return x.defect; }).reduce(function (s, x){ return s + x.priceK; }, 0); }, 0);
    var packSum = tracks.reduce(function (a, tr){ return a + tr.pack; }, 0);
    var effSum = tracks.reduce(function (a, tr){ return a + tr.eff; }, 0);
    var volSum = tracks.reduce(function (a, tr){ return a + tr.vol; }, 0);
    var bd = boxDims(b.id), boxVol = b.showDims ? (num(bd.l) * num(bd.w) * num(bd.h)) / 1e6 : 0;
    var boxEff = Math.max(num(b.totalWeight), effSum);

    var sub = { del: Money.toK(b.cargoDel, b.cargoDelCur, r), pack: Money.toK(b.cargoPack, b.cargoPackCur, r),
      ins: Money.toK(b.cargoIns, b.cargoInsCur, r), trans: Money.toK(b.cargoTrans, b.cargoTransCur, r),
      other: Money.toK(b.cargoOther, b.cargoOtherCur, r) };
    var subSum = sub.del + sub.pack + sub.ins + sub.trans + sub.other;
    var whole = Money.toK(b.cargoTotal, b.cargoTotalCur, r);
    var cargoK = Math.max(whole, subSum), prelim = false, shipInfo = null;

    if (cargoK === 0 && b.tariff && num(b.tariff.amount) > 0){
      var useVol = boxVol > 0 ? boxVol : volSum, useW = boxVol > 0 ? boxEff : effSum;
      shipInfo = Money.ship({ mode: mode, weightKg: useW, volM3: useVol, norm: norm, threshold: thr,
        perKg: num(b.tariff.amount), kgCur: b.tariff.currency, perM3: m3amt, m3cur: m3cur, tiers: b.tariff.tiers });
      cargoK = Money.toK(shipInfo.amount, shipInfo.cur, r);
      prelim = cargoK > 0;
    }
    if (minCharge > 0 && cargoK > 0 && cargoK < minCharge) cargoK = minCharge;

    var rows = [{ id: "cargo", name: "Доставка карго", k: cargoK, alloc: alloc.cargo || "weight", icon: "truck", sub: sub, prelim: prelim }];
    var tkK = Money.toK(b.deliveryTK, b.currencyTK, r); if (tkK) rows.push({ id: "tk", name: "Доставка ТК", k: tkK, alloc: alloc.tk || "weight", icon: "truck2" });
    var exK = Money.toK(b.deliveryExtra, b.currencyExtra, r); if (exK) rows.push({ id: "extra", name: "Прочее", k: exK, alloc: alloc.extra || "weight", icon: "clip" });
    extraCosts.forEach(function (c, i){ var k = Money.toK(c.amount, c.cur, r); if (k) rows.push({ id: "c" + i, name: c.name || "Расход", k: k, alloc: c.alloc || "weight", icon: "wallet", custom: i }); });
    if (defectMode === "spread" && defectK > 0) rows.push({ id: "defect", name: "Убыток по браку", k: defectK, alloc: "weight", icon: "alert" });

    var poolK = rows.reduce(function (a, x){ return a + x.k; }, 0);
    var ctx = { pieces: totalPieces, vol: volSum + boxVol };
    rows.forEach(function (row){
      var w = Money.weightsFor(row.alloc, allGood, ctx);
      row.shares = Money.allocate(row.k, w);
      row.label = Money.splitLabel(row.alloc, allGood);
    });
    var chinaShares = tracks.map(function (tr){ return Money.allocate(tr.chinaK, Money.weightsFor("weight", tr.good, { pieces: tr.pieces, vol: tr.vol })); });

    var idx = 0, totalK = 0, revenueK = 0;
    tracks.forEach(function (tr, ti){
      var ci = 0, subK = 0;
      tr.items.forEach(function (x){
        x.parts = {}; x.dK = 0;
        if (x.defect){ x.totalK = 0; x.perK = 0; x.cmK = 0; x.revK = 0; x.margK = 0; return; }
        var gi = idx++;
        rows.forEach(function (row){ var v = row.shares[gi] || 0; x.parts[row.id] = v; x.dK += v; });
        x.chinaK = chinaShares[ti][ci++] || 0;
        var deliveryK = x.dK + x.chinaK;
        x.cmK = Money.commission(commBase, x.priceK, deliveryK, num(b.commission) || num((document.getElementById("commissionRate") || {}).value), e.commFixed, e.commMin);
        x.totalK = x.priceK + deliveryK + x.cmK;
        x.perK = x.q > 0 ? Math.round(x.totalK / x.q) : 0;
        x.revK = Kk(num(x.it.targetPrice) * x.q);
        x.margK = x.revK > 0 ? x.revK - x.totalK : 0;
        subK += x.totalK; totalK += totalK * 0 + x.totalK; revenueK += x.revK;
      });
      tr.subK = subK;
      tr.rowParts = {}; rows.forEach(function (row){ tr.rowParts[row.id] = tr.good.reduce(function (a, x){ return a + (x.parts[row.id] || 0); }, 0); });
      tr.commK = tr.good.reduce(function (a, x){ return a + x.cmK; }, 0);
      tr.goodsK = tr.good.reduce(function (a, x){ return a + x.priceK; }, 0);
    });

    var problems = [];
    ["CNY", "USD", "USDT"].forEach(function (c){
      var used = [b.cargoTotalCur, b.cargoDelCur, b.cargoPackCur, b.cargoInsCur, b.cargoTransCur, b.cargoOtherCur, b.currencyTK, b.currencyExtra].indexOf(c) >= 0;
      if (used && Money.rate(c, r) <= 0) problems.push({ lvl: "bad", text: "Курс " + c + " не задан — суммы в этой валюте не учтены", field: c === "CNY" ? "boxRateCNY" : c === "USD" ? "boxRateUSD" : "boxRateUSDT" });
    });
    tracks.forEach(function (tr){
      tr.items.forEach(function (x){
        if (x.defect) return;
        if (x.w <= 0) problems.push({ lvl: "warn", text: "«" + (x.it.name || "Без названия") + "» без веса — доля считается поровну", track: tr.t.id, item: x.it.id });
        if (x.priceK <= 0) problems.push({ lvl: "warn", text: "«" + (x.it.name || "Без названия") + "» без цены", track: tr.t.id, item: x.it.id });
        if (x.q < 1) problems.push({ lvl: "bad", text: "«" + (x.it.name || "Без названия") + "»: количество меньше 1", track: tr.t.id, item: x.it.id });
      });
    });
    if (num(b.totalWeight) > 0 && num(b.totalWeight) < totalW) problems.push({ lvl: "warn", text: "Вес коробки " + num(b.totalWeight) + " кг меньше суммы весов товаров " + totalW.toFixed(2) + " кг", field: "boxTotalWeight" });
    var seen = {}; tracks.forEach(function (tr){ var c = (tr.t.trackCode || "").trim(); if (c && seen[c]) problems.push({ lvl: "warn", text: "Дубль номера трека " + c, track: tr.t.id }); if (c) seen[c] = 1; });
    if (b.tariff && cargoK === 0) problems.push({ lvl: "warn", text: "Тариф выбран, но нет ни суммы, ни веса/объёма", field: "boxCargoTotal" });

    return { b: b, r: r, comp: comp, mode: mode, norm: norm, thr: thr, shipInfo: shipInfo, prelim: prelim,
      tracks: tracks, rows: rows, poolK: poolK, goodsK: goodsK, defectK: defectK, defectMode: defectMode,
      totalK: totalK, revenueK: revenueK, marginK: revenueK - totalK, totalW: totalW, packSum: packSum,
      effSum: effSum, volSum: volSum, boxVol: boxVol, boxEff: boxEff, pieces: totalPieces, commBase: commBase,
      chinaK: tracks.reduce(function (a, t){ return a + t.chinaK; }, 0), problems: problems,
      sumCheck: tracks.reduce(function (a, t){ return a + t.subK; }, 0) === totalK };
  }

  return { compute: compute, ext: ext, setExt: setExt, dims: dims,
    trackDimsOn: trackDimsOn, setTrackDims: setTrackDims, boxDims: boxDims, setBoxDims: setBoxDims, readLive: readLive };
})();
