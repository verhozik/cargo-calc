/* analytics.js — вкладка «Аналитика»: структура себестоимости, маржа, динамика, топ товаров, KPI, экспорт */
(function () {
  "use strict";
  var HUES = ["#3F6B4C", "#C08A2E", "#B4503C", "#2E5C7A", "#7C8F5A", "#7A4A6B", "#2E7C74", "#D9A93F"];
  var SEG = [["goods", "Товар", HUES[0]], ["china", "Китай", HUES[1]], ["cargo", "Карго", HUES[3]], ["comm", "Комиссия", HUES[2]]];
  var UI = { box: "all", metric: "cost", sort: "cost", cur: "RUB", compact: false };
  var TIP = null;

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function rate() { var s = {}; try { s = JSON.parse(localStorage.getItem("cargo_settings")) || {}; } catch (e) {} var r = {}; try { r = JSON.parse(localStorage.getItem("cargo_rates")) || {}; } catch (e) {} return N(r.cny) || N(s.cny) || 12.5; }
  function money(rub) { return UI.cur === "CNY" ? fmt(rub / rate()) + " ¥" : fmt(rub) + " ₽"; }
  function boxes() { var b = []; try { b = JSON.parse(localStorage.getItem("cargo_boxes")) || []; } catch (e) {} return (Array.isArray(b) ? b : []).filter(function (x) { return x && typeof x === "object"; }); }

  function seed() {
    var t = Date.now();
    return [
      { id: 1, name: "Заказ №14 · книги", date: "2026-11-28", rateCNY: 12.5, commission: 8, cargoDel: 3200, cargoDelCur: "RUB", cargoPack: 400, cargoPackCur: "RUB", cargoIns: 0, cargoTrans: 0, cargoOther: 0, deliveryTK: 900, currencyTK: "RUB", deliveryExtra: 0, tracks: [ { weight: 9.6, chinaDelivery: 60, length: 40, width: 30, height: 20, items: [ { name: "Тело человека", qty: 12, priceRUB: 1560, weightTotal: 5.2, targetPrice: 2490 }, { name: "Про слонят", qty: 8, priceRUB: 780, weightTotal: 3.1, targetPrice: 1290 }, { name: "Аэропорт", qty: 6, priceRUB: 620, weightTotal: 1.3, targetPrice: 990 } ] }, { weight: 8.8, chinaDelivery: 40, items: [ { name: "Термос детский", qty: 4, priceRUB: 480, weightTotal: 2.4, targetPrice: 1190 }, { name: "Глазок", qty: 2, priceRUB: 150, weightTotal: 0.4, targetPrice: 490 } ] } ] },
      { id: 2, name: "Заказ №15 · мебель", date: "2026-12-05", rateCNY: 12.5, commission: 8, cargoDel: 14600, cargoDelCur: "RUB", cargoPack: 1200, cargoPackCur: "RUB", cargoIns: 600, cargoTrans: 0, cargoOther: 0, deliveryTK: 2600, currencyTK: "RUB", deliveryExtra: 0, tracks: [ { weight: 146, chinaDelivery: 300, length: 120, width: 90, height: 110, items: [ { name: "Кресло велюр", qty: 2, priceRUB: 26000, weightTotal: 120, targetPrice: 42900 }, { name: "Столик", qty: 1, priceRUB: 4200, weightTotal: 26, targetPrice: 7900 } ] } ] },
      { id: 3, name: "Заказ №16 · детское", date: "2026-12-12", rateCNY: 12.5, commission: 8, cargoDel: 2100, cargoDelCur: "RUB", cargoPack: 300, cargoPackCur: "RUB", cargoIns: 0, cargoTrans: 0, cargoOther: 0, deliveryTK: 700, currencyTK: "RUB", deliveryExtra: 0, tracks: [ { weight: 6.2, chinaDelivery: 35, items: [ { name: "Носки набор", qty: 10, priceRUB: 520, weightTotal: 1.6, targetPrice: 990 }, { name: "Конструктор", qty: 6, priceRUB: 1450, weightTotal: 4.6, targetPrice: 2490 } ] } ] }
    ];
  }

  function analyze(b) {
    var rc = N(b.rateCNY) || rate();
    var goods = 0, china = 0, weight = 0, vol = 0, rev = 0, items = [];
    (b.tracks || []).forEach(function (t) {
      china += N(t.chinaDelivery) * rc;
      weight += N(t.weight);
      vol += (N(t.length) * N(t.width) * N(t.height)) / 1e6;
      (t.items || []).forEach(function (i) {
        var q = Math.max(1, parseInt(i.qty) || 1);
        var g = N(i.priceRUB) || N(i.priceCNY) * (N(i.customRate) || rc);
        goods += g;
        var w = N(i.weightTotal);
        var r = N(i.targetPrice) * q;
        rev += r;
        items.push({ name: i.name || "Товар", qty: q, goods: g, weight: w, rev: r });
      });
    });
    function cur(v, c) { v = N(v); if (c === "CNY") return v * rc; if (c === "USD") return v * 90; if (c === "USDT") return v * 92; return v; }
    var cargo = cur(b.cargoDel, b.cargoDelCur) + cur(b.cargoPack, b.cargoPackCur) + cur(b.cargoIns, b.cargoInsCur) + cur(b.cargoTrans, b.cargoTransCur) + cur(b.cargoOther, b.cargoOtherCur) + cur(b.deliveryTK, b.currencyTK) + cur(b.deliveryExtra, b.currencyExtra);
    var comm = goods * (N(b.commission) || 8) / 100;
    var total = goods + china + cargo + comm;
    var margin = rev - total;
    items.forEach(function (it) {
      var share = weight > 0 ? it.weight / weight : (goods > 0 ? it.goods / goods : 0);
      it.cost = it.goods + (china + cargo + comm) * share;
      it.margin = it.rev - it.cost;
    });
    return { id: b.id, name: b.name || "Коробка", date: b.date || "", goods: goods, china: china, cargo: cargo, comm: comm, total: total, rev: rev, margin: margin, pct: rev > 0 ? margin / rev * 100 : 0, weight: weight, vol: vol, items: items };
  }

  function data() {
    var bs = boxes();
    var demo = false;
    if (!bs.length) { bs = seed(); demo = true; }
    var rows = bs.map(analyze);
    if (UI.box !== "all") rows = rows.filter(function (r) { return String(r.id) === UI.box; });
    rows.sort(function (a, b) {
      if (UI.sort === "margin") return b.margin - a.margin;
      if (UI.sort === "name") return a.name.localeCompare(b.name, "ru");
      if (UI.sort === "date") return String(a.date).localeCompare(String(b.date));
      return b.total - a.total;
    });
    return { rows: rows, demo: demo };
  }

  function sum(rows, k) { return rows.reduce(function (s, r) { return s + r[k]; }, 0); }

  function donut(rows) {
    var vals = SEG.map(function (s) { return sum(rows, s[0]); });
    var tot = vals.reduce(function (a, b) { return a + b; }, 0) || 1;
    var R = 62, C = 2 * Math.PI * R, off = 0, out = [];
    out.push('<svg viewBox="0 0 200 200" class="an-donut" id="anDonutSvg">');
    out.push('<circle cx="100" cy="100" r="' + R + '" fill="none" stroke="#E7E2D4" stroke-width="26"/>');
    SEG.forEach(function (s, i) {
      var frac = vals[i] / tot;
      var len = frac * C;
      out.push('<circle class="an-seg" data-tip="' + esc(s[1]) + ": " + esc(money(vals[i])) + ' (' + (frac * 100).toFixed(1) + '%)" cx="100" cy="100" r="' + R + '" fill="none" stroke="' + s[2] + '" stroke-width="26" stroke-dasharray="' + Math.max(0, len - 1.5) + ' ' + (C - len + 1.5) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 100 100)"><title>' + esc(s[1]) + "</title></circle>");
      off += len;
    });
    out.push('<text x="100" y="94" text-anchor="middle" font-size="15" font-weight="800" fill="#2F5239">' + esc(money(tot)) + '</text>');
    out.push('<text x="100" y="112" text-anchor="middle" font-size="9.5" fill="#6B675B">себестоимость</text>');
    out.push('</svg>');
    var leg = SEG.map(function (s, i) {
      return '<span class="an-leg" data-tip="' + esc(s[1]) + ": " + esc(money(vals[i])) + '"><i style="background:' + s[2] + '"></i>' + s[1] + ' <b>' + (vals[i] / tot * 100).toFixed(1) + '%</b></span>';
    }).join("");
    return '<div class="an-donutwrap">' + out.join("") + '<div class="an-legs">' + leg + '</div></div>';
  }

  function bars(rows) {
    var key = UI.metric === "margin" ? "margin" : (UI.metric === "weight" ? "weight" : "total");
    var max = Math.max.apply(null, rows.map(function (r) { return Math.abs(r[key]); }).concat([1]));
    var h = rows.map(function (r, i) {
      var v = r[key];
      var w = Math.abs(v) / max * 100;
      var col = UI.metric === "margin" ? (v >= 0 ? HUES[0] : HUES[2]) : HUES[i % HUES.length];
      var label = UI.metric === "weight" ? fmt(v) + " кг" : money(v);
      return '<div class="an-brow" data-tip="' + esc(r.name) + ": " + esc(label) + '"><span class="an-bname">' + esc(r.name) + '</span><span class="an-btrack"><i style="width:' + w.toFixed(1) + '%;background:' + col + '"></i></span><b class="an-bval" style="color:' + col + '">' + esc(label) + '</b></div>';
    }).join("");
    return '<div class="an-bars">' + (h || '<p class="an-empty">Нет данных</p>') + '</div>';
  }

  function area(rows) {
    var pts = rows.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (!pts.length) return '<p class="an-empty">Нет данных</p>';
    var cum = 0, series = pts.map(function (r) { cum += r.total; return { d: r.date || "—", v: cum, n: r.name }; });
    var max = Math.max.apply(null, series.map(function (s) { return s.v; }).concat([1]));
    var W = 600, H = 160, P = 26;
    var step = series.length > 1 ? (W - P * 2) / (series.length - 1) : 0;
    var coords = series.map(function (s, i) { return [P + i * step, H - P - (s.v / max) * (H - P * 2)]; });
    var line = coords.map(function (c, i) { return (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); }).join("");
    var fill = line + "L" + coords[coords.length - 1][0].toFixed(1) + " " + (H - P) + "L" + coords[0][0].toFixed(1) + " " + (H - P) + "Z";
    var dots = coords.map(function (c, i) { return '<circle class="an-dot" data-tip="' + esc(series[i].d + " · " + series[i].n) + ": " + esc(money(series[i].v)) + '" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="4" fill="' + HUES[1] + '" stroke="#fff" stroke-width="1.5"/>'; }).join("");
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="an-area"><defs><linearGradient id="anG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + HUES[0] + '" stop-opacity=".35"/><stop offset="1" stop-color="' + HUES[0] + '" stop-opacity="0"/></linearGradient></defs>'
      + '<path d="' + fill + '" fill="url(#anG)"/><path d="' + line + '" fill="none" stroke="' + HUES[0] + '" stroke-width="2.5" stroke-linecap="round"/>' + dots
      + '<text x="' + P + '" y="' + (H - 8) + '" font-size="9" fill="#6B675B">' + esc(series[0].d) + '</text><text x="' + (W - P) + '" y="' + (H - 8) + '" text-anchor="end" font-size="9" fill="#6B675B">' + esc(series[series.length - 1].d) + '</text></svg>';
  }

  function topItems(rows) {
    var all = [];
    rows.forEach(function (r) { r.items.forEach(function (i) { all.push(i); }); });
    all.sort(function (a, b) { return b.margin - a.margin; });
    all = all.slice(0, 8);
    var max = Math.max.apply(null, all.map(function (i) { return Math.abs(i.margin); }).concat([1]));
    return '<div class="an-bars">' + all.map(function (i, idx) {
      var col = i.margin >= 0 ? HUES[4 + idx % 4] : HUES[2];
      return '<div class="an-brow" data-tip="' + esc(i.name) + " ×" + i.qty + ": маржа " + esc(money(i.margin)) + '"><span class="an-bname">' + esc(i.name) + ' ×' + i.qty + '</span><span class="an-btrack"><i style="width:' + (Math.abs(i.margin) / max * 100).toFixed(1) + '%;background:' + col + '"></i></span><b class="an-bval" style="color:' + col + '">' + esc(money(i.margin)) + '</b></div>';
    }).join("") + '</div>';
  }

  function table(rows) {
    return '<div class="an-tablewrap"><table class="an-table"><tr><th>Коробка</th><th>Дата</th><th>Себестоимость</th><th>План выручки</th><th>Маржа</th><th>Маржа %</th><th>Вес</th></tr>'
      + rows.map(function (r) {
        return '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.date || "—") + '</td><td>' + esc(money(r.total)) + '</td><td>' + esc(money(r.rev)) + '</td><td style="color:' + (r.margin >= 0 ? HUES[0] : HUES[2]) + ';font-weight:700">' + esc(money(r.margin)) + '</td><td>' + r.pct.toFixed(1) + '%</td><td>' + fmt(r.weight) + ' кг</td></tr>';
      }).join("") + '</table></div>';
  }

  function subStatus() {
    var tok = localStorage.getItem("cargo_token");
    var acc = localStorage.getItem("cargo_access") === "1";
    if (tok && acc) return '<span class="an-sub ok">Подписка активна</span>';
    var start = parseInt(localStorage.getItem("cargo_demo_start"), 10);
    if (start > 0) {
      var days = Math.floor((Date.now() - start) / 86400000);
      if (days < 14) return '<span class="an-sub trial">Trial: ' + (14 - days) + ' дн.</span>';
    }
    return '<span class="an-sub free">Бесплатный тариф</span>';
  }

  function render() {
    var host = document.getElementById("modeAnalytics"); if (!host) return;
    var d = data(), rows = d.rows;
    var tot = sum(rows, "total"), rev = sum(rows, "rev"), mar = sum(rows, "margin"), wt = sum(rows, "weight");
    var pct = rev > 0 ? mar / rev * 100 : 0;
    var opts = '<option value="all">Все коробки</option>' + boxes().map(function (b) { return '<option value="' + b.id + '"' + (UI.box === String(b.id) ? " selected" : "") + '>' + esc(b.name) + '</option>'; }).join("");
    if (d.demo) opts = '<option value="all">Демо-данные</option>';
    var h = '<div class="an-bar">'
      + '<select id="anBox">' + opts + '</select>'
      + '<select id="anMetric"><option value="cost"' + (UI.metric === "cost" ? " selected" : "") + '>График: себестоимость</option><option value="margin"' + (UI.metric === "margin" ? " selected" : "") + '>График: маржа</option><option value="weight"' + (UI.metric === "weight" ? " selected" : "") + '>График: вес</option></select>'
      + '<select id="anSort"><option value="cost"' + (UI.sort === "cost" ? " selected" : "") + '>Сорт: дороже</option><option value="margin"' + (UI.sort === "margin" ? " selected" : "") + '>Сорт: маржа</option><option value="date"' + (UI.sort === "date" ? " selected" : "") + '>Сорт: дата</option><option value="name"' + (UI.sort === "name" ? " selected" : "") + '>Сорт: имя</option></select>'
      + '<select id="anCur"><option value="RUB"' + (UI.cur === "RUB" ? " selected" : "") + '>₽</option><option value="CNY"' + (UI.cur === "CNY" ? " selected" : "") + '>¥</option></select>'
      + '<button class="an-chip' + (UI.compact ? " on" : "") + '" id="anCompact">Компактно</button>'
      + '<button class="an-chip" id="anCsv">CSV</button>'
      + '<button class="an-chip" id="anSvg">SVG</button>'
      + '<button class="an-chip" id="anCopy">Копировать сводку</button>'
      + '<button class="an-chip" id="anReset">Сброс</button>'
      + subStatus()
      + '</div>';
    h += '<div class="an-kpis">'
      + '<div class="an-kpi"><b>' + esc(money(tot)) + '</b><span>себестоимость</span></div>'
      + '<div class="an-kpi"><b>' + esc(money(rev)) + '</b><span>план выручки</span></div>'
      + '<div class="an-kpi" style="--k:' + (mar >= 0 ? HUES[0] : HUES[2]) + '"><b>' + esc(money(mar)) + '</b><span>маржа</span></div>'
      + '<div class="an-kpi"><b>' + pct.toFixed(1) + '%</b><span>рентабельность</span></div>'
      + '<div class="an-kpi"><b>' + fmt(wt) + ' кг</b><span>вес</span></div>'
      + '<div class="an-kpi"><b>' + rows.length + '</b><span>коробок</span></div>'
      + '</div>';
    h += '<div class="an-grid' + (UI.compact ? " compact" : "") + '">'
      + '<div class="an-card"><h3>Структура себестоимости</h3>' + donut(rows) + '</div>'
      + '<div class="an-card"><h3>По коробкам</h3>' + bars(rows) + '</div>'
      + '<div class="an-card wide"><h3>Накопленные затраты во времени</h3>' + area(rows) + '</div>'
      + '<div class="an-card wide"><h3>Топ товаров по марже</h3>' + topItems(rows) + '</div>'
      + '<div class="an-card wide"><h3>Детализация</h3>' + table(rows) + '</div>'
      + '</div>';
    if (d.demo) h += '<p class="an-demo">Показаны демо-данные: создайте коробку в калькуляторе — аналитика пересчитается по вашим цифрам.</p>';
    host.innerHTML = h;
    bind();
  }

  function bind() {
    function on(id, ev, fn) { var e = document.getElementById(id); if (e) e.addEventListener(ev, fn); }
    on("anBox", "change", function () { UI.box = this.value; render(); });
    on("anMetric", "change", function () { UI.metric = this.value; render(); });
    on("anSort", "change", function () { UI.sort = this.value; render(); });
    on("anCur", "change", function () { UI.cur = this.value; render(); });
    on("anCompact", "click", function () { UI.compact = !UI.compact; render(); });
    on("anReset", "click", function () { UI = { box: "all", metric: "cost", sort: "cost", cur: "RUB", compact: false }; render(); });
    on("anCsv", "click", exportCsv);
    on("anSvg", "click", exportSvg);
    on("anCopy", "click", copySummary);
    var host = document.getElementById("modeAnalytics");
    host.querySelectorAll("[data-tip]").forEach(function (el) {
      el.addEventListener("mouseenter", function (e) { showTip(el.getAttribute("data-tip"), e); });
      el.addEventListener("mousemove", function (e) { moveTip(e); });
      el.addEventListener("mouseleave", hideTip);
    });
  }

  function showTip(txt, e) {
    hideTip();
    TIP = document.createElement("div");
    TIP.className = "an-tip";
    TIP.textContent = txt;
    document.body.appendChild(TIP);
    moveTip(e);
  }
  function moveTip(e) { if (TIP) { TIP.style.left = (e.clientX + 14) + "px"; TIP.style.top = (e.clientY + 14) + "px"; } }
  function hideTip() { if (TIP) { TIP.remove(); TIP = null; } }

  function exportCsv() {
    var rows = data().rows;
    var csv = "Коробка;Дата;Себестоимость;Выручка;Маржа;Маржа %;Вес кг\n" + rows.map(function (r) {
      return [r.name, r.date, r.total.toFixed(2), r.rev.toFixed(2), r.margin.toFixed(2), r.pct.toFixed(1), r.weight.toFixed(2)].join(";");
    }).join("\n");
    dl("cargo-analytics.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
  }
  function exportSvg() {
    var svg = document.getElementById("anDonutSvg");
    if (!svg) return;
    dl("cargo-cost-structure.svg", svg.outerHTML, "image/svg+xml;charset=utf-8");
  }
  function copySummary() {
    var rows = data().rows;
    var t = "Аналитика Карго Калькулятор\nСебестоимость: " + money(sum(rows, "total")) + "\nПлан выручки: " + money(sum(rows, "rev")) + "\nМаржа: " + money(sum(rows, "margin")) + "\nКоробок: " + rows.length;
    if (navigator.clipboard) navigator.clipboard.writeText(t);
  }
  function dl(name, text, mime) {
    var b = new Blob([text], { type: mime }), u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 1200);
  }

  var css = ""
    + "#modeAnalytics{padding:4px 0 20px}"
    + "#modeAnalytics .an-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--card,#FBFAF6);border:1px solid var(--border,#E0DBCC);border-left:3px solid #3F6B4C;border-radius:3px;padding:9px 11px;margin-bottom:12px;position:sticky;top:64px;z-index:40}"
    + "#modeAnalytics select{margin:0;padding:7px 9px;font-size:12.5px;width:auto;border:1px solid #E0DBCC;border-radius:3px;background:#fff}"
    + "#modeAnalytics .an-chip{padding:7px 11px;border:1px solid #E0DBCC;border-radius:3px;background:#fff;font:600 11.5px inherit;cursor:pointer;color:#6B675B}"
    + "#modeAnalytics .an-chip.on{background:#3F6B4C;color:#fff;border-color:#3F6B4C}"
    + "#modeAnalytics .an-sub{margin-left:auto;font:700 11px inherit;padding:5px 9px;border-radius:3px}"
    + "#modeAnalytics .an-sub.ok{background:#E4EDE5;color:#2F5239}"
    + "#modeAnalytics .an-sub.trial{background:#E4EDE5;color:#2F5239}"
    + "#modeAnalytics .an-sub.free{background:#FFF4E5;color:#B4503C}"
    + "#modeAnalytics .an-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:9px;margin-bottom:12px}"
    + "#modeAnalytics .an-kpi{background:var(--card,#FBFAF6);border:1px solid var(--border,#E0DBCC);border-left:3px solid var(--k,#C08A2E);border-radius:3px;padding:10px 12px}"
    + "#modeAnalytics .an-kpi b{display:block;font-size:18px;color:var(--k,#2F5239);font-variant-numeric:tabular-nums}"
    + "#modeAnalytics .an-kpi span{font-size:10.5px;color:#6B675B}"
    + "#modeAnalytics .an-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}"
    + "#modeAnalytics .an-grid.compact{grid-template-columns:1fr}"
    + "#modeAnalytics .an-card{background:var(--card,#FBFAF6);border:1px solid var(--border,#E0DBCC);border-radius:3px;padding:12px}"
    + "#modeAnalytics .an-card.wide{grid-column:1/-1}"
    + "#modeAnalytics .an-card h3{margin:0 0 10px;font-size:13px;color:#2F5239}"
    + "#modeAnalytics .an-donutwrap{display:flex;gap:14px;align-items:center;flex-wrap:wrap}"
    + "#modeAnalytics .an-donut{width:170px;height:170px;flex:none}"
    + "#modeAnalytics .an-seg{transition:stroke-width .15s;cursor:pointer}"
    + "#modeAnalytics .an-seg:hover{stroke-width:32}"
    + "#modeAnalytics .an-legs{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#6B675B}"
    + "#modeAnalytics .an-leg{display:flex;gap:7px;align-items:center;cursor:pointer}"
    + "#modeAnalytics .an-leg i{width:10px;height:10px;border-radius:2px;display:block}"
    + "#modeAnalytics .an-bars{display:flex;flex-direction:column;gap:7px;max-height:280px;overflow:auto;padding-right:4px}"
    + "#modeAnalytics .an-brow{display:grid;grid-template-columns:minmax(90px,150px) 1fr auto;gap:8px;align-items:center;font-size:12px;cursor:pointer}"
    + "#modeAnalytics .an-bname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#26251F}"
    + "#modeAnalytics .an-btrack{height:10px;background:#E7E2D4;border-radius:3px;overflow:hidden}"
    + "#modeAnalytics .an-btrack i{display:block;height:100%;border-radius:3px;transition:width .5s cubic-bezier(.4,0,.2,1)}"
    + "#modeAnalytics .an-bval{font-variant-numeric:tabular-nums;white-space:nowrap}"
    + "#modeAnalytics .an-area{width:100%;height:auto}"
    + "#modeAnalytics .an-dot{cursor:pointer}"
    + "#modeAnalytics .an-dot:hover{r:6}"
    + "#modeAnalytics .an-tablewrap{overflow:auto;max-height:320px}"
    + "#modeAnalytics .an-table{width:100%;border-collapse:collapse;font-size:12px}"
    + "#modeAnalytics .an-table th,#modeAnalytics .an-table td{border:1px solid #E0DBCC;padding:6px 8px;text-align:left;white-space:nowrap}"
    + "#modeAnalytics .an-table th{background:#E4EDE5;color:#2F5239;position:sticky;top:0}"
    + "#modeAnalytics .an-empty{color:#9B9689;font-size:12px}"
    + "#modeAnalytics .an-demo{font-size:12px;color:#B4503C;margin-top:10px}"
    + ".an-tip{position:fixed;z-index:400;background:#26251F;color:#F2F0E9;font:600 12px inherit;padding:7px 10px;border-radius:3px;pointer-events:none;box-shadow:0 10px 26px rgba(0,0,0,.3);max-width:280px}"
    + "#modeAnalytics .an-bars::-webkit-scrollbar,#modeAnalytics .an-tablewrap::-webkit-scrollbar{width:9px;height:9px}"
    + "#modeAnalytics .an-bars::-webkit-scrollbar-track,#modeAnalytics .an-tablewrap::-webkit-scrollbar-track{background:#E7E2D4}"
    + "#modeAnalytics .an-bars::-webkit-scrollbar-thumb,#modeAnalytics .an-tablewrap::-webkit-scrollbar-thumb{background:#3F6B4C;border-radius:5px}"
    + "#modeAnalytics .an-bars::-webkit-scrollbar-thumb:hover,#modeAnalytics .an-tablewrap::-webkit-scrollbar-thumb:hover{background:#C08A2E}"
    + "@media(max-width:860px){#modeAnalytics .an-grid{grid-template-columns:1fr}#modeAnalytics .an-bar{position:static}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function mount() {
    if (document.getElementById("modeAnalytics")) return;
    var tabs = document.querySelectorAll(".tabs"), row = tabs[1] || tabs[0];
    if (row) {
      var t = document.createElement("div");
      t.className = "tab"; t.setAttribute("data-mode", "Analytics");
      t.innerHTML = "📊 Аналитика";
      t.addEventListener("click", function () { switchMode("Analytics"); });
      row.appendChild(t);
    }
    var m = document.createElement("div"); m.id = "modeAnalytics"; m.className = "mode";
    var anchor = document.querySelector(".scroll-btns") || document.querySelector(".fab");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(m, anchor); else document.body.appendChild(m);
    var orig = window.switchMode;
    window.switchMode = function (mode) { orig(mode); if (mode === "Analytics") render(); };
  }

  function boot() { mount(); var m = document.getElementById("modeAnalytics"); if (m && m.classList.contains("active")) render(); }
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
  setInterval(function () { var m = document.getElementById("modeAnalytics"); if (m && m.classList.contains("active")) render(); }, 8000);
})();
