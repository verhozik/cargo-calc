/* analytics.js — кокпит калькулятора: навигация + аккаунт + статус + переключатель вида + живая аналитика. Только cargo.html */
(function () {
  "use strict";
  var PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (PAGE !== "cargo.html") return;
  if (window.__cockpit) return;
  window.__cockpit = true;

  var HUES = ["#3F6B4C", "#C08A2E", "#B4503C", "#2E5C7A", "#7C8F5A", "#7A4A6B", "#2E7C74", "#D9A93F"];
  var SEG = [["goods", "Товар", HUES[0]], ["china", "Китай", HUES[1]], ["cargo", "Карго", HUES[3]], ["comm", "Комиссия", HUES[2]]];
  var UI = { box: "all", metric: "cost", sort: "cost", cur: "RUB", compact: false };
  var lastMode = "boxes", TIP = null;

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function rate() { var r = {}; try { r = JSON.parse(localStorage.getItem("cargo_rates")) || {}; } catch (e) {} return N(r.cny) || 12.5; }
  function money(v) { return UI.cur === "CNY" ? fmt(v / rate()) + " ¥" : fmt(v) + " ₽"; }
  function boxes() { var b = []; try { b = JSON.parse(localStorage.getItem("cargo_boxes")) || []; } catch (e) {} return (Array.isArray(b) ? b : []).filter(function (x) { return x && typeof x === "object"; }); }
  function seed() {
    return [
      { id: 1, name: "Заказ №14 · книги", date: "2026-11-28", rateCNY: 12.5, commission: 8, cargoDel: 3200, cargoDelCur: "RUB", cargoPack: 400, cargoPackCur: "RUB", deliveryTK: 900, currencyTK: "RUB", tracks: [{ weight: 9.6, chinaDelivery: 60, length: 40, width: 30, height: 20, items: [{ name: "Тело человека", qty: 12, priceRUB: 1560, weightTotal: 5.2, targetPrice: 2490 }, { name: "Про слонят", qty: 8, priceRUB: 780, weightTotal: 3.1, targetPrice: 1290 }, { name: "Аэропорт", qty: 6, priceRUB: 620, weightTotal: 1.3, targetPrice: 990 }] }, { weight: 8.8, chinaDelivery: 40, items: [{ name: "Термос детский", qty: 4, priceRUB: 480, weightTotal: 2.4, targetPrice: 1190 }, { name: "Глазок", qty: 2, priceRUB: 150, weightTotal: 0.4, targetPrice: 490 }] }] },
      { id: 2, name: "Заказ №15 · мебель", date: "2026-12-05", rateCNY: 12.5, commission: 8, cargoDel: 14600, cargoDelCur: "RUB", cargoPack: 1200, cargoPackCur: "RUB", cargoIns: 600, deliveryTK: 2600, currencyTK: "RUB", tracks: [{ weight: 146, chinaDelivery: 300, length: 120, width: 90, height: 110, items: [{ name: "Кресло велюр", qty: 2, priceRUB: 26000, weightTotal: 120, targetPrice: 42900 }, { name: "Столик", qty: 1, priceRUB: 4200, weightTotal: 26, targetPrice: 7900 }] }] },
      { id: 3, name: "Заказ №16 · детское", date: "2026-12-12", rateCNY: 12.5, commission: 8, cargoDel: 2100, cargoDelCur: "RUB", cargoPack: 300, cargoPackCur: "RUB", deliveryTK: 700, currencyTK: "RUB", tracks: [{ weight: 6.2, chinaDelivery: 35, items: [{ name: "Носки набор", qty: 10, priceRUB: 520, weightTotal: 1.6, targetPrice: 990 }, { name: "Конструктор", qty: 6, priceRUB: 1450, weightTotal: 4.6, targetPrice: 2490 }] }] }
    ];
  }
  function analyze(b) {
    var rc = N(b.rateCNY) || rate(), goods = 0, china = 0, weight = 0, vol = 0, rev = 0, items = [];
    (b.tracks || []).forEach(function (t) {
      china += N(t.chinaDelivery) * rc; weight += N(t.weight);
      vol += (N(t.length) * N(t.width) * N(t.height)) / 1e6;
      (t.items || []).forEach(function (i) {
        var q = Math.max(1, parseInt(i.qty) || 1);
        var g = N(i.priceRUB) || N(i.priceCNY) * (N(i.customRate) || rc);
        goods += g; var r = N(i.targetPrice) * q; rev += r;
        items.push({ name: i.name || "Товар", qty: q, goods: g, weight: N(i.weightTotal), rev: r });
      });
    });
    function cur(v, c) { v = N(v); if (c === "CNY") return v * rc; if (c === "USD") return v * 90; if (c === "USDT") return v * 92; return v; }
    var cargo = cur(b.cargoDel, b.cargoDelCur) + cur(b.cargoPack, b.cargoPackCur) + cur(b.cargoIns, b.cargoInsCur) + cur(b.cargoTrans, b.cargoTransCur) + cur(b.cargoOther, b.cargoOtherCur) + cur(b.deliveryTK, b.currencyTK) + cur(b.deliveryExtra, b.currencyExtra);
    var comm = goods * (N(b.commission) || 8) / 100;
    var total = goods + china + cargo + comm, margin = rev - total;
    items.forEach(function (it) {
      var share = weight > 0 ? it.weight / weight : (goods > 0 ? it.goods / goods : 0);
      it.cost = it.goods + (china + cargo + comm) * share; it.margin = it.rev - it.cost;
    });
    return { id: b.id, name: b.name || "Коробка", date: b.date || "", goods: goods, china: china, cargo: cargo, comm: comm, total: total, rev: rev, margin: margin, pct: rev > 0 ? margin / rev * 100 : 0, weight: weight, vol: vol, items: items };
  }
  function data() {
    var bs = boxes(), demo = false;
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
    var R = 62, C = 2 * Math.PI * R, off = 0, out = ['<svg viewBox="0 0 200 200" class="ck-donut" id="ckDonutSvg"><circle cx="100" cy="100" r="' + R + '" fill="none" stroke="#E7E2D4" stroke-width="26"/>'];
    SEG.forEach(function (s, i) {
      var len = vals[i] / tot * C;
      out.push('<circle class="ck-seg" data-tip="' + esc(s[1] + ": " + money(vals[i]) + " (" + (vals[i] / tot * 100).toFixed(1) + "%)") + '" cx="100" cy="100" r="' + R + '" fill="none" stroke="' + s[2] + '" stroke-width="26" stroke-dasharray="' + Math.max(0, len - 1.5) + " " + (C - len + 1.5) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 100 100)"/>');
      off += len;
    });
    out.push('<text x="100" y="94" text-anchor="middle" font-size="15" font-weight="800" fill="#2F5239">' + esc(money(tot)) + '</text><text x="100" y="112" text-anchor="middle" font-size="9.5" fill="#6B675B">себестоимость</text></svg>');
    return '<div class="ck-donutwrap">' + out.join("") + '<div class="ck-legs">' + SEG.map(function (s, i) { return '<span class="ck-leg" data-tip="' + esc(s[1] + ": " + money(vals[i])) + '"><i style="background:' + s[2] + '"></i>' + s[1] + " <b>" + (vals[i] / tot * 100).toFixed(1) + "%</b></span>"; }).join("") + "</div></div>";
  }
  function bars(rows) {
    var key = UI.metric === "margin" ? "margin" : (UI.metric === "weight" ? "weight" : "total");
    var max = Math.max.apply(null, rows.map(function (r) { return Math.abs(r[key]); }).concat([1]));
    return '<div class="ck-bars">' + rows.map(function (r, i) {
      var v = r[key], col = UI.metric === "margin" ? (v >= 0 ? HUES[0] : HUES[2]) : HUES[i % HUES.length];
      var label = UI.metric === "weight" ? fmt(v) + " кг" : money(v);
      return '<div class="ck-brow" data-tip="' + esc(r.name + ": " + label) + '"><span class="ck-bname">' + esc(r.name) + '</span><span class="ck-btrack"><i style="width:' + (Math.abs(v) / max * 100).toFixed(1) + "%;background:" + col + '"></i></span><b class="ck-bval" style="color:' + col + '">' + esc(label) + "</b></div>";
    }).join("") + "</div>";
  }
  function area(rows) {
    var pts = rows.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (!pts.length) return '<p class="ck-empty">Нет данных</p>';
    var cum = 0, ser = pts.map(function (r) { cum += r.total; return { d: r.date || "—", v: cum, n: r.name }; });
    var max = Math.max.apply(null, ser.map(function (s) { return s.v; }).concat([1]));
    var W = 600, H = 160, P = 26, step = ser.length > 1 ? (W - P * 2) / (ser.length - 1) : 0;
    var co = ser.map(function (s, i) { return [P + i * step, H - P - (s.v / max) * (H - P * 2)]; });
    var line = co.map(function (c, i) { return (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); }).join("");
    var fill = line + "L" + co[co.length - 1][0].toFixed(1) + " " + (H - P) + "L" + co[0][0].toFixed(1) + " " + (H - P) + "Z";
    return '<svg viewBox="0 0 ' + W + " " + H + '" class="ck-area"><defs><linearGradient id="ckG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + HUES[0] + '" stop-opacity=".35"/><stop offset="1" stop-color="' + HUES[0] + '" stop-opacity="0"/></linearGradient></defs><path d="' + fill + '" fill="url(#ckG)"/><path d="' + line + '" fill="none" stroke="' + HUES[0] + '" stroke-width="2.5" stroke-linecap="round"/>' + co.map(function (c, i) { return '<circle class="ck-dot" data-tip="' + esc(ser[i].d + " · " + ser[i].n + ": " + money(ser[i].v)) + '" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="4" fill="' + HUES[1] + '" stroke="#fff" stroke-width="1.5"/>'; }).join("") + '<text x="' + P + '" y="' + (H - 8) + '" font-size="9" fill="#6B675B">' + esc(ser[0].d) + '</text><text x="' + (W - P) + '" y="' + (H - 8) + '" text-anchor="end" font-size="9" fill="#6B675B">' + esc(ser[ser.length - 1].d) + "</text></svg>";
  }
  function topItems(rows) {
    var all = []; rows.forEach(function (r) { r.items.forEach(function (i) { all.push(i); }); });
    all.sort(function (a, b) { return b.margin - a.margin; }); all = all.slice(0, 8);
    var max = Math.max.apply(null, all.map(function (i) { return Math.abs(i.margin); }).concat([1]));
    return '<div class="ck-bars">' + all.map(function (i, idx) {
      var col = i.margin >= 0 ? HUES[4 + idx % 4] : HUES[2];
      return '<div class="ck-brow" data-tip="' + esc(i.name + " ×" + i.qty + ": маржа " + money(i.margin)) + '"><span class="ck-bname">' + esc(i.name) + " ×" + i.qty + '</span><span class="ck-btrack"><i style="width:' + (Math.abs(i.margin) / max * 100).toFixed(1) + "%;background:" + col + '"></i></span><b class="ck-bval" style="color:' + col + '">' + esc(money(i.margin)) + "</b></div>";
    }).join("") + "</div>";
  }
  function table(rows) {
    return '<div class="ck-tablewrap"><table class="ck-table"><tr><th>Коробка</th><th>Дата</th><th>Себестоимость</th><th>Выручка</th><th>Маржа</th><th>%</th><th>Вес</th></tr>' + rows.map(function (r) { return "<tr><td>" + esc(r.name) + "</td><td>" + esc(r.date || "—") + "</td><td>" + esc(money(r.total)) + "</td><td>" + esc(money(r.rev)) + '</td><td style="color:' + (r.margin >= 0 ? HUES[0] : HUES[2]) + ';font-weight:700">' + esc(money(r.margin)) + "</td><td>" + r.pct.toFixed(1) + "%</td><td>" + fmt(r.weight) + " кг</td></tr>"; }).join("") + "</table></div>";
  }
  function status() {
    var tok = localStorage.getItem("cargo_token"), acc = localStorage.getItem("cargo_access") === "1";
    if (tok && acc) return '<span class="ck-sub ok">Подписка активна</span>';
    var s = parseInt(localStorage.getItem("cargo_demo_start"), 10);
    if (s > 0) { var d = Math.floor((Date.now() - s) / 86400000); if (d < 14) return '<span class="ck-sub trial">Trial: ' + (14 - d) + " дн.</span>"; }
    return '<span class="ck-sub free">Бесплатный тариф</span>';
  }

  var css = ""
    + ":root{--ck-h:96px}"
    + "body{padding-top:var(--ck-h)}"
    + "#trialCounterBar,#freeTierBar,#fatalBar{top:var(--ck-h)!important}"
    + "#modeCart .ct-bar{top:calc(var(--ck-h) + 8px)!important}"
    + "#ck{position:fixed;top:0;left:0;right:0;z-index:120;background:rgba(242,240,233,.95);backdrop-filter:blur(10px);border-bottom:1px solid #E0DBCC;font:13px/1.3 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#26251F;padding:8px 14px;display:flex;flex-direction:column;gap:7px}"
    + "#ck .ck-row{display:flex;gap:7px;align-items:center;flex-wrap:wrap}"
    + "#ck a,#ck button{font:600 12px inherit}"
    + "#ck .ck-nav{display:flex;gap:5px;flex-wrap:wrap}"
    + "#ck .ck-nav a{padding:7px 11px;border:1px solid #E0DBCC;border-radius:3px;background:#FBFAF6;color:#6B675B;text-decoration:none;transition:.15s}"
    + "#ck .ck-nav a:hover{color:#2F5239;border-color:#3F6B4C;background:#E4EDE5}"
    + "#ck .ck-nav a.acct{border-color:#3F6B4C;color:#2F5239;font-weight:700}"
    + "#ck .ck-right{margin-left:auto;display:flex;gap:7px;align-items:center;position:relative}"
    + "#ck .ck-chip{display:flex;gap:6px;align-items:center;padding:6px 10px;border:1px solid #E0DBCC;border-radius:3px;background:#FBFAF6;color:#2F5239;font-weight:700;cursor:pointer;max-width:200px}"
    + "#ck .ck-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#ck .ck-menu{position:absolute;top:calc(100% + 5px);right:0;min-width:180px;background:#FBFAF6;border:1px solid #E0DBCC;border-radius:4px;box-shadow:0 14px 36px rgba(38,37,31,.18);padding:5px;display:none;z-index:130}"
    + "#ck .ck-menu.on{display:block}"
    + "#ck .ck-menu a,#ck .ck-menu button{display:block;width:100%;text-align:left;padding:9px 9px;border:none;background:none;border-radius:3px;color:#26251F;cursor:pointer;text-decoration:none}"
    + "#ck .ck-menu a:hover,#ck .ck-menu button:hover{background:#E4EDE5;color:#2F5239}"
    + "#ck .ck-menu .dgr{color:#B4503C}"
    + "#ck .ck-login{padding:7px 13px;border-radius:3px;background:#3F6B4C;color:#fff;text-decoration:none;font-weight:700}"
    + "#ck .ck-sub{font:700 11px inherit;padding:5px 9px;border-radius:3px}"
    + "#ck .ck-sub.ok,#ck .ck-sub.trial{background:#E4EDE5;color:#2F5239}"
    + "#ck .ck-sub.free{background:#FFF4E5;color:#B4503C}"
    + "#ck .ck-view{display:flex;border:1.5px solid #3F6B4C;border-radius:3px;overflow:hidden}"
    + "#ck .ck-view button{padding:7px 13px;border:none;background:#FBFAF6;color:#2F5239;cursor:pointer;font-weight:700}"
    + "#ck .ck-view button.on{background:#3F6B4C;color:#fff}"
    + "#ck .ck-anctl{display:none;gap:6px;flex-wrap:wrap;align-items:center}"
    + "body.ck-an #ck .ck-anctl{display:flex}"
    + "#ck select{margin:0;padding:6px 8px;font-size:12px;border:1px solid #E0DBCC;border-radius:3px;background:#fff;width:auto}"
    + "#ck .ck-tool{padding:6px 10px;border:1px solid #E0DBCC;border-radius:3px;background:#fff;color:#6B675B;cursor:pointer;font-weight:600}"
    + "#ck .ck-tool.on{background:#3F6B4C;color:#fff;border-color:#3F6B4C}"
    + "#ck .ck-tool:hover{border-color:#C08A2E;color:#2F5239}"
    + "body.ck-an .mode,body.ck-an .tabs,body.ck-an .scroll-btns,body.ck-an .fab{display:none!important}"
    + "#ckAn{display:none;padding:6px 0 24px}"
    + "body.ck-an #ckAn{display:block}"
    + "#ckAn .ck-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:9px;margin-bottom:12px}"
    + "#ckAn .ck-kpi{background:#FBFAF6;border:1px solid #E0DBCC;border-left:3px solid var(--k,#C08A2E);border-radius:3px;padding:10px 12px}"
    + "#ckAn .ck-kpi b{display:block;font-size:18px;color:var(--k,#2F5239);font-variant-numeric:tabular-nums}"
    + "#ckAn .ck-kpi span{font-size:10.5px;color:#6B675B}"
    + "#ckAn .ck-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}"
    + "#ckAn .ck-grid.compact{grid-template-columns:1fr}"
    + "#ckAn .ck-card{background:#FBFAF6;border:1px solid #E0DBCC;border-radius:3px;padding:12px}"
    + "#ckAn .ck-card.wide{grid-column:1/-1}"
    + "#ckAn .ck-card h3{margin:0 0 10px;font-size:13px;color:#2F5239}"
    + "#ckAn .ck-donutwrap{display:flex;gap:14px;align-items:center;flex-wrap:wrap}"
    + "#ckAn .ck-donut{width:170px;height:170px;flex:none}"
    + "#ckAn .ck-seg{transition:stroke-width .15s;cursor:pointer}"
    + "#ckAn .ck-seg:hover{stroke-width:32}"
    + "#ckAn .ck-legs{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#6B675B}"
    + "#ckAn .ck-leg{display:flex;gap:7px;align-items:center;cursor:pointer}"
    + "#ckAn .ck-leg i{width:10px;height:10px;border-radius:2px}"
    + "#ckAn .ck-bars{display:flex;flex-direction:column;gap:7px;max-height:280px;overflow:auto;padding-right:4px}"
    + "#ckAn .ck-brow{display:grid;grid-template-columns:minmax(90px,150px) 1fr auto;gap:8px;align-items:center;font-size:12px;cursor:pointer}"
    + "#ckAn .ck-bname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#ckAn .ck-btrack{height:10px;background:#E7E2D4;border-radius:3px;overflow:hidden}"
    + "#ckAn .ck-btrack i{display:block;height:100%;border-radius:3px;transition:width .5s cubic-bezier(.4,0,.2,1)}"
    + "#ckAn .ck-bval{font-variant-numeric:tabular-nums;white-space:nowrap}"
    + "#ckAn .ck-area{width:100%;height:auto}"
    + "#ckAn .ck-dot{cursor:pointer}"
    + "#ckAn .ck-tablewrap{overflow:auto;max-height:320px}"
    + "#ckAn .ck-table{width:100%;border-collapse:collapse;font-size:12px}"
    + "#ckAn .ck-table th,#ckAn .ck-table td{border:1px solid #E0DBCC;padding:6px 8px;text-align:left;white-space:nowrap}"
    + "#ckAn .ck-table th{background:#E4EDE5;color:#2F5239;position:sticky;top:0}"
    + "#ckAn .ck-empty,#ckAn .ck-demo{font-size:12px;color:#9B9689}"
    + "#ckAn .ck-demo{color:#B4503C;margin-top:10px}"
    + ".ck-tip{position:fixed;z-index:400;background:#26251F;color:#F2F0E9;font:600 12px inherit;padding:7px 10px;border-radius:3px;pointer-events:none;box-shadow:0 10px 26px rgba(0,0,0,.3);max-width:280px}"
    + "#ckAn .ck-bars::-webkit-scrollbar,#ckAn .ck-tablewrap::-webkit-scrollbar{width:9px;height:9px}"
    + "#ckAn .ck-bars::-webkit-scrollbar-track,#ckAn .ck-tablewrap::-webkit-scrollbar-track{background:#E7E2D4}"
    + "#ckAn .ck-bars::-webkit-scrollbar-thumb,#ckAn .ck-tablewrap::-webkit-scrollbar-thumb{background:#3F6B4C;border-radius:5px}"
    + "#ckAn .ck-bars::-webkit-scrollbar-thumb:hover,#ckAn .ck-tablewrap::-webkit-scrollbar-thumb:hover{background:#C08A2E}"
    + "@media(max-width:860px){#ckAn .ck-grid{grid-template-columns:1fr}#ck .ck-right{margin-left:0}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var TOKEN = localStorage.getItem("cargo_token"), EMAIL = localStorage.getItem("cargo_email") || "", IS_ADMIN = !!localStorage.getItem("cargo_admin_token");
  var ck = document.createElement("div"); ck.id = "ck";
  var nav = '<a href="index.html">Главная</a><a href="index.html#price">Тарифы</a><a class="acct" href="account.html">Кабинет</a>' + (IS_ADMIN ? '<a href="admin.html">Админка</a>' : "");
  var right = TOKEN
    ? '<button class="ck-chip" id="ckChip"><span>' + esc(EMAIL || "Аккаунт") + '</span>▾</button><div class="ck-menu" id="ckMenu"><a href="account.html">Личный кабинет</a><a href="pay.html">Оформить подписку</a><button class="dgr" id="ckOut">Выйти</button></div>'
    : '<a class="ck-login" href="account.html">Войти</a>';
  ck.innerHTML = '<div class="ck-row"><div class="ck-nav">' + nav + '</div><div class="ck-right">' + right + status() + '</div></div>'
    + '<div class="ck-row"><div class="ck-view"><button id="ckVCalc" class="on">Калькулятор</button><button id="ckVAn">Аналитика</button></div>'
    + '<div class="ck-anctl"><select id="ckBox"></select><select id="ckMetric"><option value="cost">График: себестоимость</option><option value="margin">График: маржа</option><option value="weight">График: вес</option></select><select id="ckSort"><option value="cost">Сорт: дороже</option><option value="margin">Сорт: маржа</option><option value="date">Сорт: дата</option><option value="name">Сорт: имя</option></select><select id="ckCur"><option value="RUB">₽</option><option value="CNY">¥</option></select><button class="ck-tool" id="ckCompact">Компактно</button><button class="ck-tool" id="ckCsv">CSV</button><button class="ck-tool" id="ckSvg">SVG</button><button class="ck-tool" id="ckCopy">Сводка</button><button class="ck-tool" id="ckReset">Сброс</button></div></div>';
  document.body.insertBefore(ck, document.body.firstChild);

  var an = document.createElement("div"); an.id = "ckAn";
  var anchor = document.querySelector(".scroll-btns") || document.querySelector(".fab");
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(an, anchor); else document.body.appendChild(an);

  function measure() { document.documentElement.style.setProperty("--ck-h", ck.offsetHeight + "px"); }
  measure(); window.addEventListener("resize", measure);

  function setView(v) {
    document.body.classList.toggle("ck-an", v === "an");
    document.getElementById("ckVCalc").classList.toggle("on", v !== "an");
    document.getElementById("ckVAn").classList.toggle("on", v === "an");
    if (v === "an") renderAn(); else if (window.switchMode) window.switchMode(lastMode || "boxes");
    measure();
  }
  document.getElementById("ckVCalc").addEventListener("click", function () { setView("calc"); });
  document.getElementById("ckVAn").addEventListener("click", function () { setView("an"); });
  var origSwitch = window.switchMode;
  window.switchMode = function (m) { lastMode = m; if (origSwitch) origSwitch(m); };

  var chip = document.getElementById("ckChip"), menu = document.getElementById("ckMenu");
  if (chip && menu) {
    chip.addEventListener("click", function (e) { e.stopPropagation(); menu.classList.toggle("on"); });
    document.addEventListener("click", function () { menu.classList.remove("on"); });
    menu.addEventListener("click", function (e) { e.stopPropagation(); });
    document.getElementById("ckOut").addEventListener("click", function () {
      localStorage.removeItem("cargo_token"); localStorage.removeItem("cargo_email"); localStorage.removeItem("cargo_access");
      location.href = "index.html";
    });
  }

  function fillBoxSelect() {
    var bs = boxes();
    var sel = document.getElementById("ckBox");
    sel.innerHTML = (bs.length ? '<option value="all">Все коробки</option>' + bs.map(function (b) { return '<option value="' + b.id + '"' + (UI.box === String(b.id) ? " selected" : "") + ">" + esc(b.name) + "</option>"; }).join("") : '<option value="all">Демо-данные</option>');
  }
  function renderAn() {
    fillBoxSelect();
    var d = data(), rows = d.rows;
    var tot = sum(rows, "total"), rev = sum(rows, "rev"), mar = sum(rows, "margin"), wt = sum(rows, "weight");
    var pct = rev > 0 ? mar / rev * 100 : 0;
    var h = '<div class="ck-kpis">'
      + '<div class="ck-kpi"><b>' + esc(money(tot)) + "</b><span>себестоимость</span></div>"
      + '<div class="ck-kpi"><b>' + esc(money(rev)) + "</b><span>план выручки</span></div>"
      + '<div class="ck-kpi" style="--k:' + (mar >= 0 ? HUES[0] : HUES[2]) + '"><b>' + esc(money(mar)) + "</b><span>маржа</span></div>"
      + '<div class="ck-kpi"><b>' + pct.toFixed(1) + "%</b><span>рентабельность</span></div>"
      + '<div class="ck-kpi"><b>' + fmt(wt) + ' кг</b><span>вес</span></div>'
      + '<div class="ck-kpi"><b>' + rows.length + "</b><span>коробок</span></div></div>"
      + '<div class="ck-grid' + (UI.compact ? " compact" : "") + '">'
      + '<div class="ck-card"><h3>Структура себестоимости</h3>' + donut(rows) + "</div>"
      + '<div class="ck-card"><h3>По коробкам</h3>' + bars(rows) + "</div>"
      + '<div class="ck-card wide"><h3>Накопленные затраты во времени</h3>' + area(rows) + "</div>"
      + '<div class="ck-card wide"><h3>Топ товаров по марже</h3>' + topItems(rows) + "</div>"
      + '<div class="ck-card wide"><h3>Детализация</h3>' + table(rows) + "</div></div>"
      + (d.demo ? '<p class="ck-demo">Показаны демо-данные: создайте коробку — аналитика пересчитается по вашим цифрам.</p>' : "");
    an.innerHTML = h;
    an.querySelectorAll("[data-tip]").forEach(function (el) {
      el.addEventListener("mouseenter", function (e) { showTip(el.getAttribute("data-tip"), e); });
      el.addEventListener("mousemove", moveTip);
      el.addEventListener("mouseleave", hideTip);
    });
  }
  function showTip(t, e) { hideTip(); TIP = document.createElement("div"); TIP.className = "ck-tip"; TIP.textContent = t; document.body.appendChild(TIP); moveTip(e); }
  function moveTip(e) { if (TIP) { TIP.style.left = (e.clientX + 14) + "px"; TIP.style.top = (e.clientY + 14) + "px"; } }
  function hideTip() { if (TIP) { TIP.remove(); TIP = null; } }

  function on(id, ev, fn) { var e = document.getElementById(id); if (e) e.addEventListener(ev, fn); }
  on("ckBox", "change", function () { UI.box = this.value; renderAn(); });
  on("ckMetric", "change", function () { UI.metric = this.value; renderAn(); });
  on("ckSort", "change", function () { UI.sort = this.value; renderAn(); });
  on("ckCur", "change", function () { UI.cur = this.value; renderAn(); });
  on("ckCompact", "click", function () { UI.compact = !UI.compact; this.classList.toggle("on", UI.compact); renderAn(); });
  on("ckReset", "click", function () { UI = { box: "all", metric: "cost", sort: "cost", cur: "RUB", compact: false }; document.getElementById("ckMetric").value = "cost"; document.getElementById("ckSort").value = "cost"; document.getElementById("ckCur").value = "RUB"; document.getElementById("ckCompact").classList.remove("on"); renderAn(); });
  on("ckCsv", "click", function () {
    var rows = data().rows;
    var csv = "Коробка;Дата;Себестоимость;Выручка;Маржа;Маржа %;Вес кг\n" + rows.map(function (r) { return [r.name, r.date, r.total.toFixed(2), r.rev.toFixed(2), r.margin.toFixed(2), r.pct.toFixed(1), r.weight.toFixed(2)].join(";"); }).join("\n");
    dl("cargo-analytics.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
  });
  on("ckSvg", "click", function () { var s = document.getElementById("ckDonutSvg"); if (s) dl("cargo-cost-structure.svg", s.outerHTML, "image/svg+xml;charset=utf-8"); });
  on("ckCopy", "click", function () {
    var rows = data().rows;
    var t = "Аналитика Карго Калькулятор\nСебестоимость: " + money(sum(rows, "total")) + "\nПлан выручки: " + money(sum(rows, "rev")) + "\nМаржа: " + money(sum(rows, "margin")) + "\nКоробок: " + rows.length;
    if (navigator.clipboard) navigator.clipboard.writeText(t);
  });
  function dl(name, text, mime) { var b = new Blob([text], { type: mime }), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1200); }

  setInterval(function () { if (document.body.classList.contains("ck-an")) renderAn(); }, 8000);
})();
