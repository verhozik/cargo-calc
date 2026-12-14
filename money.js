/* money.js — арифметика в копейках, тарифы, объёмные режимы, распределение */
var Money = (function () {
  "use strict";
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };
  var K = function (rub) { return Math.round(num(rub) * 100); };
  var fmt = function (k) { var n = (k || 0) / 100; return (Math.abs(n) < 0.005 ? 0 : n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };
  var rate = function (cur, r) { return cur === "RUB" ? 1 : cur === "CNY" ? num(r.cny) : cur === "USD" ? num(r.usd) : cur === "USDT" ? num(r.usdt) : 0; };
  var toK = function (amount, cur, r) { return Math.round(num(amount) * rate(cur, r) * 100); };
  var fromK = function (k, cur, r) { var x = rate(cur, r); return x > 0 ? k / 100 / x : 0; };

  /* распределение целых копеек методом наибольшего остатка: сумма долей === пул */
  function allocate(pool, weights) {
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    if (pool <= 0 || total <= 0) return weights.map(function () { return 0; });
    var raw = weights.map(function (w) { return pool * w / total; });
    var base = raw.map(Math.floor);
    var rest = pool - base.reduce(function (a, b) { return a + b; }, 0);
    var order = raw.map(function (v, i) { return { i: i, f: v - Math.floor(v) }; }).sort(function (a, b) { return b.f - a.f || a.i - b.i; });
    for (var j = 0; j < rest; j++) base[order[j % order.length].i]++;
    return base;
  }

  /* веса для распределения: с весом — по весу, без веса — поровну между собой */
  function weightsFor(method, list, ctx) {
    if (method === "qty") return list.map(function (x) { return x.q; });
    if (method === "equal") return list.map(function () { return 1; });
    if (method === "value") return list.map(function (x) { return Math.max(0, x.priceK); });
    if (method === "volume") {
      var per = ctx.pieces > 0 ? (ctx.vol || 0) / ctx.pieces : 0;
      if (per > 0) return list.map(function (x) { return x.q * per; });
      return list.map(function (x) { return x.q; });
    }
    var W = 0, M = 0, N = 0;
    list.forEach(function (x) { W += x.w; if (x.w > 0) M += x.q; else N += x.q; });
    if (M === 0) return list.map(function (x) { return x.q; });
    var avg = W / M;
    return list.map(function (x) { return x.w > 0 ? x.w : avg * x.q; });
  }
  function splitLabel(method, list) {
    if (method === "qty") return "по количеству штук";
    if (method === "equal") return "поровну между позициями";
    if (method === "value") return "пропорционально стоимости";
    if (method === "volume") return "пропорционально объёму";
    var M = 0, N = 0;
    list.forEach(function (x) { if (x.w > 0) M += x.q; else N += x.q; });
    if (M === 0) return "поровну (вес не указан ни у кого)";
    if (N === 0) return "пропорционально весу";
    return "с весом — по весу, без веса (" + N + " шт) — поровну между собой";
  }

  function tierPrice(tiers, kg) {
    if (!tiers || !tiers.length) return null;
    for (var i = 0; i < tiers.length; i++) {
      var up = num(tiers[i].upTo);
      if (up > 0 && kg <= up) return num(tiers[i].price);
    }
    return num(tiers[tiers.length - 1].price);
  }

  /* ДВА РЕАЛЬНЫХ РЕЖИМА ДОСТАВКИ */
  function ship(o) {
    var w = num(o.weightKg), v = num(o.volM3), norm = num(o.norm) || 200, thr = num(o.threshold) || 100;
    var perKg = num(o.perKg), perM3 = num(o.perM3);
    var dens = v > 0 ? w / v : 0;
    var tp = tierPrice(o.tiers, w);
    var pk = tp !== null ? tp : perKg;
    if (o.mode === "oversize") {
      if (v > 0 && dens > 0 && dens < thr && perM3 > 0) {
        return { amount: v * perM3, cur: o.m3cur || "USD", method: "объём", chargeable: v,
          note: "плотность " + fmt(Math.round(dens * 100)) + " кг/м³ < " + thr + " → крупногабарит: " + v.toFixed(3) + " м³ × " + perM3 + " " + (o.m3cur || "USD") };
      }
      return { amount: w * pk, cur: o.kgCur || "USD", method: "вес", chargeable: w,
        note: v > 0 ? "плотность " + fmt(Math.round(dens * 100)) + " кг/м³ ≥ " + thr + " → по весу " + w.toFixed(2) + " кг × " + pk : "объём не задан → по весу " + w.toFixed(2) + " кг × " + pk };
    }
    var volW = v * norm, ch = Math.max(w, volW);
    var tp2 = tierPrice(o.tiers, ch);
    var pk2 = tp2 !== null ? tp2 : perKg;
    return { amount: ch * pk2, cur: o.kgCur || "USD", method: volW > w ? "объёмный вес" : "вес", chargeable: ch,
      note: v > 0 ? "объёмный вес " + v.toFixed(3) + " м³ × " + norm + " = " + volW.toFixed(2) + " кг; берём большее " + ch.toFixed(2) + " кг × " + pk2 : "объём не задан → вес " + ch.toFixed(2) + " кг × " + pk2 };
  }

  function commission(baseK, goodsK, deliveryK, pct, fixedK, minK) {
    var base = baseK === "all" ? goodsK + deliveryK : baseK === "goods_delivery" ? goodsK + deliveryK : goodsK;
    var c = Math.round(base * num(pct) / 100) + K(fixedK);
    if (num(minK) > 0 && c < K(minK) && base > 0) c = K(minK);
    return c;
  }

  return { num: num, K: K, fmt: fmt, rate: rate, toK: toK, fromK: fromK, allocate: allocate,
    weightsFor: weightsFor, splitLabel: splitLabel, ship: ship, tierPrice: tierPrice, commission: commission };
})();
