/* cart.js — Корзина закупок: сравнение предложений по себестоимости, перенос в коробку */
(function () {
  "use strict";
  var CKEY = "cargo_cart_v1", UKEY = "cargo_cart_ui_v1";
  var ITEMS = load(CKEY, null), UI = load(UKEY, null);
  var SEL = [], DRAWER = null, DRAG = null;
  if (!Array.isArray(ITEMS)) ITEMS = seed();
  if (!UI || typeof UI !== "object") UI = {};
  UI = Object.assign({ q: "", status: "all", mp: "all", tag: "all", sort: "new", cur: "RUB", metric: "landed", compact: false, savings: true, removeAfter: true, writeBox: true, budget: "", commission: "8", cargoRate: "350" }, UI);
  if (!UI.rates) { var s0 = load("cargo_settings", {}) || {}; var r0 = s0.rates || {}; UI.rates = { cny: r0.cny || s0.cny || "12.5", usd: r0.usd || s0.usd || "90", usdt: r0.usdt || s0.usdt || "92" }; }
  ITEMS.forEach(function (it) {
    if (it.priority === undefined) it.priority = 0;
    if (!it.status) it.status = "wishlist";
    if (!Array.isArray(it.photos)) it.photos = [];
    if (!Array.isArray(it.offers)) it.offers = [];
    it.offers.forEach(function (o) { if (o.days === undefined) o.days = ""; if (o.rating === undefined) o.rating = ""; if (!o.cur) o.cur = "CNY"; if (!Array.isArray(o.history)) o.history = []; });
  });
  save(CKEY, ITEMS);

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function uid() { return Date.now() + Math.floor(Math.random() * 1e5); }
  function rate(cur) { if (cur === "CNY") return N(UI.rates.cny); if (cur === "USD") return N(UI.rates.usd); if (cur === "USDT") return N(UI.rates.usdt); return 1; }
  function say(m, u) { if (typeof toast === "function") toast(m, u); }
  function mp(url) {
    var u = String(url || "").toLowerCase();
    if (u.indexOf("taobao") >= 0 || u.indexOf("tmall") >= 0 || u.indexOf("tb.cn") >= 0) return { n: "Taobao", l: "T", c: "#C4553B" };
    if (u.indexOf("1688") >= 0) return { n: "1688", l: "1", c: "#B9762F" };
    if (u.indexOf("poizon") >= 0 || u.indexOf("dewu") >= 0) return { n: "Poizon", l: "P", c: "#3E7C4F" };
    if (u.indexOf("pinduoduo") >= 0 || u.indexOf("yangkeduo") >= 0) return { n: "Pinduoduo", l: "P", c: "#A8503C" };
    if (u.indexOf("jd.com") >= 0) return { n: "JD", l: "J", c: "#8A3033" };
    if (u.indexOf("aliexpress") >= 0) return { n: "AliExpress", l: "A", c: "#B4503C" };
    if (u) return { n: "Ссылка", l: "L", c: "#3C6B8A" };
    return { n: "Без ссылки", l: "-", c: "#9C9789" };
  }
  var STAT = [["wishlist", "Хочу купить"], ["compare", "Сравниваю"], ["ready", "Готов к заказу"], ["ordered", "Заказано"], ["transit", "В пути"], ["received", "Получено"]];
  function statName(k) { var f = null; STAT.forEach(function (s) { if (s[0] === k) f = s[1]; }); return f || k; }
  function seed() {
    var t = Date.now();
    return [
      { id: t + 1, name: "Термос детский 500 мл", qty: 4, weight: 0.6, target: 1190, max: 110, note: "Проверить крышку", tags: "детям", status: "compare", priority: 1, created: t - 259200000, photos: [], offers: [
        { id: t + 11, url: "https://detail.tmall.com/item.htm?id=6781", seller: "Joyful Kids", price: 96, cur: "CNY", ship: 6, days: 5, rating: 5, chosen: true, history: [] },
        { id: t + 12, url: "https://detail.1688.com/offer/5521.html", seller: "Yiwu Factory", price: 88, cur: "CNY", ship: 9, days: 7, rating: 4, chosen: false, history: [] },
        { id: t + 13, url: "https://mobile.yangkeduo.com/goods.html?goods_id=991", seller: "PDD Home", price: 82, cur: "CNY", ship: 14, days: 9, rating: 3, chosen: false, history: [] }] },
      { id: t + 2, name: "Кресло велюр, складное", qty: 2, weight: 31, target: 24900, max: 12000, note: "Крупногабарит", tags: "мебель", status: "wishlist", priority: 0, created: t - 172800000, photos: [], offers: [
        { id: t + 21, url: "https://item.taobao.com/item.htm?id=8812", seller: "Foshan Comfort", price: 1180, cur: "CNY", ship: 60, days: 12, rating: 4, chosen: false, history: [] },
        { id: t + 22, url: "https://detail.1688.com/offer/7719.html", seller: "Anji Chairs", price: 1040, cur: "CNY", ship: 95, days: 14, rating: 4, chosen: true, history: [] }] },
      { id: t + 3, name: "Носки детские, набор 5 пар", qty: 10, weight: 0.16, target: 199, max: 70, note: "", tags: "детям", status: "ready", priority: 0, created: t - 86400000, photos: [], offers: [
        { id: t + 31, url: "https://detail.1688.com/offer/3310.html", seller: "Zhuji Socks", price: 52, cur: "CNY", ship: 3, days: 4, rating: 5, chosen: true, history: [] },
        { id: t + 32, url: "https://mobile.yangkeduo.com/goods.html?goods_id=441", seller: "PDD Kids", price: 47, cur: "CNY", ship: 6, days: 6, rating: 3, chosen: false, history: [] }] }
    ];
  }
  function persist() { save(CKEY, ITEMS); save(UKEY, UI); }
  function snap() { var s = JSON.stringify({ b: load("cargo_boxes", []), c: ITEMS }); return function () { var d = JSON.parse(s); save("cargo_boxes", d.b); ITEMS = d.c; persist(); render(); say("Отменено"); }; }

  function calcItem(it) {
    var q = Math.max(1, parseInt(it.qty) || 1), rc = N(UI.rates.cny), w = N(it.weight) * q;
    var fee = N(UI.commission) / 100, cargoRate = N(UI.cargoRate);
    var list = [];
    (it.offers || []).forEach(function (o) {
      if (!(N(o.price) > 0)) return;
      var goods = N(o.price) * rate(o.cur) * q;
      var china = N(o.ship) * rc * q;
      var cargo = w * cargoRate;
      var comm = (goods + china) * fee;
      var landed = goods + china + cargo + comm;
      var rev = N(it.target) * q;
      list.push({ o: o, mp: mp(o.url), goods: goods, china: china, cargo: cargo, comm: comm, landed: landed, unit: landed / q, margin: rev - landed, pct: rev > 0 ? (rev - landed) / rev * 100 : 0 });
    });
    var key = UI.metric === "unit" ? "unit" : (UI.metric === "margin" ? "pct" : "landed");
    list.sort(function (a, b) { return key === "pct" ? b[key] - a[key] : a[key] - b[key]; });
    var best = list.length ? list[0] : null;
    var worst = list.length ? list[list.length - 1] : null;
    var chosenId = null;
    (it.offers || []).forEach(function (o) { if (o.chosen) chosenId = o.id; });
    var chosen = null;
    list.forEach(function (x) { if (chosenId && x.o.id === chosenId) chosen = x; });
    if (!chosen) chosen = best;
    return { q: q, w: w, list: list, best: best, chosen: chosen, savings: (best && worst && list.length > 1) ? Math.abs(worst.landed - best.landed) : 0, over: (chosen && N(it.max) > 0) ? chosen.unit > N(it.max) : false };
  }
  function money(rub) { return UI.cur === "CNY" ? fmt(N(UI.rates.cny) ? rub / N(UI.rates.cny) : 0) + " ¥" : fmt(rub) + " ₽"; }
  function metricVal(x) { return UI.metric === "unit" ? x.unit : (UI.metric === "margin" ? x.pct : x.landed); }
  function metricTxt(x) { return UI.metric === "margin" ? x.pct.toFixed(1) + " %" : money(metricVal(x)); }
  function tagList() { var s = {}; ITEMS.forEach(function (i) { String(i.tags || "").split(",").forEach(function (t) { t = t.trim(); if (t) s[t] = 1; }); }); return Object.keys(s); }
  function filtered() {
    var q = UI.q.toLowerCase();
    q = q.replace(/^\s+|\s+$/g, "");
    var arr = ITEMS.filter(function (it) {
      if (UI.status !== "all" && it.status !== UI.status) return false;
      if (UI.tag !== "all" && String(it.tags || "").split(",").join(",").indexOf(UI.tag) < 0) return false;
      if (UI.mp !== "all") { var has = false; (it.offers || []).forEach(function (o) { if (mp(o.url).n === UI.mp) has = true; }); if (UI.mp === "none" ? (it.offers || []).length > 0 : !has) return false; }
      if (!q) return true;
      var hay = (it.name || "") + " " + (it.note || "") + " " + (it.tags || "");
      (it.offers || []).forEach(function (o) { hay += " " + (o.seller || "") + " " + (o.url || ""); });
      return hay.toLowerCase().indexOf(q) >= 0;
    });
    arr.sort(function (a, b) {
      if ((b.priority || 0) !== (a.priority || 0)) return (b.priority || 0) - (a.priority || 0);
      if (UI.sort === "name") return (a.name || "").localeCompare(b.name || "", "ru");
      if (UI.sort === "old") return a.created - b.created;
      if (UI.sort === "margin") return calcItem(b).chosen.pct - calcItem(a).chosen.pct;
      if (UI.sort === "save") return calcItem(b).savings - calcItem(a).savings;
      if (UI.sort === "cheap") { var ca = calcItem(a).chosen, cb = calcItem(b).chosen; return (ca ? ca.landed : 1e15) - (cb ? cb.landed : 1e15); }
      return b.created - a.created;
    });
    return arr;
  }

  var css = ""
    + "#modeCart .ct-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:3px;padding:9px 11px;margin-bottom:11px;position:sticky;top:8px;z-index:40;box-shadow:0 2px 12px rgba(60,55,40,.08)}"
    + "#modeCart .ct-bar input,#modeCart .ct-bar select{margin:0;padding:7px 9px;font-size:12.5px;width:auto}"
    + "#modeCart .ct-bar .grow{flex:1;min-width:150px}"
    + "#modeCart .ct-bar .grp{display:flex;gap:5px;align-items:center;padding:3px 7px;border:1px dashed var(--border);border-radius:3px}"
    + "#modeCart .ct-bar .grp label{margin:0;font-size:10px;color:var(--text3);white-space:nowrap}"
    + "#modeCart .ct-bar .grp input{width:66px}"
    + "#modeCart .ct-pipe{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:11px}"
    + "#modeCart .ct-pipe button{width:auto;margin:0;padding:7px 11px;font:600 11.5px/1 inherit;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);color:var(--text2);display:inline-flex;gap:6px;align-items:center;cursor:pointer}"
    + "#modeCart .ct-pipe button.on{background:var(--accent);color:#fff;border-color:var(--accent)}"
    + "#modeCart .ct-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;margin-bottom:11px}"
    + "#modeCart .ct-stat{background:var(--card);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:3px;padding:9px 11px}"
    + "#modeCart .ct-stat b{display:block;font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}"
    + "#modeCart .ct-stat span{font-size:10.5px;color:var(--text2)}"
    + "#modeCart .ct-stat.save{border-left-color:var(--brown)}#modeCart .ct-stat.save b{color:var(--brown)}"
    + "#modeCart .ct-stat.warn{border-left-color:var(--warn-border)}#modeCart .ct-stat.warn b{color:#8A6114}"
    + "#modeCart .ct-budget{height:6px;border-radius:3px;background:var(--item-bg);overflow:hidden;margin-top:6px}"
    + "#modeCart .ct-budget i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--brown))}"
    + "#modeCart .ct-quick,#modeCart .ct-bulk{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;align-items:center}"
    + "#modeCart .ct-quick input{margin:0;flex:1;min-width:120px;padding:8px 9px;font-size:12.5px}"
    + "#modeCart .ct-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);color:var(--text2);font:600 11.5px/1 inherit;cursor:pointer;width:auto;margin:0}"
    + "#modeCart .ct-chip.on{background:var(--accent);color:#fff;border-color:var(--accent)}"
    + "#modeCart .ct-bulk{background:var(--accent-soft);border:1px solid var(--accent);padding:8px 11px}"
    + "#modeCart .ct-bulk button{width:auto;margin:0;padding:6px 10px;font-size:11.5px}"
    + "#modeCart .ct-list{display:grid;gap:11px;grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}"
    + "#modeCart.compact .ct-list{grid-template-columns:repeat(auto-fill,minmax(268px,1fr))}"
    + "#modeCart .ct-card{background:var(--card);border:1px solid var(--border);border-left:3px solid var(--brown);border-radius:3px;padding:11px;position:relative;animation:ctIn .3s ease-out both}"
    + "@keyframes ctIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}"
    + "#modeCart .ct-card.sel{outline:2px solid var(--accent);outline-offset:1px}"
    + "#modeCart .ct-card.pin{border-left-color:var(--warn-border)}"
    + "#modeCart .ct-card.drag-slot{opacity:.35;border-style:dashed}"
    + "#modeCart .ct-head{display:flex;gap:7px;align-items:flex-start;margin-bottom:7px}"
    + "#modeCart .ct-grip{cursor:grab;touch-action:none;color:var(--text3);padding:2px 3px;flex:none}"
    + "#modeCart .ct-grip:hover{color:var(--accent)}"
    + "#modeCart .ct-title{flex:1;min-width:0;font-weight:700;font-size:14px;cursor:pointer;touch-action:none;user-select:none}"
    + "#modeCart .ct-title:hover{color:var(--accent)}"
    + "#modeCart .ct-thumb{width:40px;height:40px;border-radius:3px;object-fit:cover;border:1px solid var(--border);flex:none}"
    + "#modeCart .ct-meta{font-size:11px;color:var(--text2);display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px;align-items:center}"
    + "#modeCart .ct-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:3px;font-size:10.5px;font-weight:700}"
    + "#modeCart .ct-badge.g{background:var(--accent-soft);color:var(--accent-dark)}#modeCart .ct-badge.n{background:var(--item-bg);color:var(--text2)}"
    + "#modeCart .ct-badge.b{background:var(--brown-soft);color:var(--brown)}#modeCart .ct-badge.d{background:var(--danger-bg);color:var(--danger)}"
    + "#modeCart .ct-stack{display:flex;height:9px;border-radius:3px;overflow:hidden;margin-bottom:5px;background:var(--item-bg)}"
    + "#modeCart .ct-stack i{display:block;height:100%}"
    + "#modeCart .ct-legend{display:flex;gap:8px;flex-wrap:wrap;font-size:10px;color:var(--text3);margin-bottom:7px}"
    + "#modeCart .ct-legend span{display:inline-flex;gap:4px;align-items:center}"
    + "#modeCart .ct-legend i{width:7px;height:7px;border-radius:2px;display:block}"
    + "#modeCart .ct-offers{display:grid;gap:5px;margin-bottom:7px}"
    + "#modeCart .ct-offer{display:grid;grid-template-columns:auto 1fr auto;gap:7px;align-items:center;padding:6px 8px;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);cursor:pointer;position:relative;overflow:hidden}"
    + "#modeCart .ct-offer.best{border-color:var(--accent);background:var(--accent-soft)}"
    + "#modeCart .ct-offer.chosen{box-shadow:inset 3px 0 0 var(--accent)}"
    + "#modeCart .ct-offer .bar{position:absolute;left:0;top:0;bottom:0;opacity:.15;pointer-events:none}"
    + "#modeCart .ct-mp{width:22px;height:22px;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:800 11px/1 inherit;flex:none;position:relative}"
    + "#modeCart .ct-on{font-size:11.5px;min-width:0;position:relative}"
    + "#modeCart .ct-on b{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#modeCart .ct-on span{color:var(--text3);font-size:10.5px}"
    + "#modeCart .ct-op{font-weight:800;font-size:12.5px;white-space:nowrap;position:relative;font-variant-numeric:tabular-nums}"
    + "#modeCart .ct-total{display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-top:1px dashed var(--border);padding-top:7px;font-size:11.5px;color:var(--text2)}"
    + "#modeCart .ct-total b{font-size:16px;color:var(--accent);font-variant-numeric:tabular-nums}"
    + "#modeCart .ct-acts{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}"
    + "#modeCart .ct-acts button{width:auto;margin:0;padding:6px 9px;font-size:11.5px}"
    + "#modeCart .ct-empty{text-align:center;padding:36px 14px;color:var(--text3)}"
    + ".ct-ghost{position:fixed;z-index:300;pointer-events:none;display:flex;gap:7px;align-items:center;padding:8px 12px;border-radius:3px;background:var(--accent);color:#fff;font:700 12px/1 inherit;box-shadow:0 14px 32px rgba(20,18,12,.4);max-width:280px;white-space:nowrap;overflow:hidden}"
    + ".ct-line{height:3px;border-radius:2px;background:var(--accent);margin:2px 0;box-shadow:0 0 0 2px var(--accent-soft)}"
    + "#ctDrawer{position:fixed;top:0;right:0;bottom:0;width:min(450px,100%);background:var(--card);border-left:1px solid var(--border);z-index:210;transform:translateX(103%);transition:transform .24s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;box-shadow:-14px 0 40px rgba(20,18,12,.25)}"
    + "#ctDrawer.on{transform:none}"
    + "#ctDrawer .hd{display:flex;gap:8px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--item-bg)}"
    + "#ctDrawer .hd h3{margin:0;font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#ctDrawer .bd{padding:14px;overflow-y:auto;flex:1;scrollbar-width:thin;scrollbar-color:var(--border) var(--item-bg)}"
    + "#ctDrawer .bd::-webkit-scrollbar,#ctModal .mb::-webkit-scrollbar{width:10px}"
    + "#ctDrawer .bd::-webkit-scrollbar-track,#ctModal .mb::-webkit-scrollbar-track{background:var(--item-bg)}"
    + "#ctDrawer .bd::-webkit-scrollbar-thumb,#ctModal .mb::-webkit-scrollbar-thumb{background:var(--border);border:2px solid var(--item-bg);border-radius:3px}"
    + "#ctDrawer .bd::-webkit-scrollbar-thumb:hover,#ctModal .mb::-webkit-scrollbar-thumb:hover{background:var(--accent)}"
    + "#ctDrawer .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}"
    + "#ctDrawer .off{border:1px solid var(--border);border-radius:3px;padding:9px;margin-bottom:8px;background:var(--item-bg)}"
    + "#ctDrawer .off.best{border-color:var(--accent)}"
    + "#ctDrawer .off .row{display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap}"
    + "#ctDrawer .off input,#ctDrawer .off select{margin:0;padding:7px 8px;font-size:12.5px}"
    + "#ctScrim{position:fixed;inset:0;background:rgba(28,26,20,.55);backdrop-filter:blur(2px);z-index:205;display:none}#ctScrim.on{display:block}"
    + "#ctModal{position:fixed;inset:0;z-index:220;display:none;align-items:center;justify-content:center;padding:16px}#ctModal.on{display:flex}"
    + "#ctModal .mb{background:var(--card);border:1px solid var(--border);border-radius:3px;width:min(540px,100%);max-height:84vh;overflow:auto;padding:16px;box-shadow:0 24px 64px rgba(20,18,12,.3);scrollbar-width:thin;scrollbar-color:var(--border) var(--item-bg)}"
    + "#ctModal .row{display:flex;gap:7px;align-items:center;margin-bottom:9px;flex-wrap:wrap}#ctModal select,#ctModal input{margin:0}"
    + "#ctSheet{position:fixed;inset:0;z-index:240;display:flex;align-items:flex-end;justify-content:center}"
    + "#ctSheet .bk{position:absolute;inset:0;background:rgba(28,26,20,.5)}"
    + "#ctSheet .pn{position:relative;width:min(420px,100%);background:var(--card);border:1px solid var(--border);border-bottom:none;border-radius:3px 3px 0 0;padding:12px;display:grid;gap:8px}"
    + "#ctSheet button{width:100%;margin:0;min-height:46px}"
    + "@keyframes ctPulse{0%{box-shadow:0 0 0 0 var(--accent-soft)}70%{box-shadow:0 0 0 9px rgba(0,0,0,0)}100%{box-shadow:0 0 0 0 rgba(0,0,0,0)}}"
    + "#modeCart .ct-offer.pulse{animation:ctPulse .6s ease-out}"
    + "@media(max-width:760px){#modeCart .ct-list{grid-template-columns:1fr}#modeCart .ct-bar{position:static}#ctDrawer{width:100%}}";
  var stEl = document.createElement("style"); stEl.textContent = css; document.head.appendChild(stEl);

  function mount() {
    if (document.getElementById("modeCart")) return;
    var tabs = document.querySelectorAll(".tabs"), row = tabs[1] || tabs[0];
    if (row) {
      var t = document.createElement("div");
      t.className = "tab"; t.setAttribute("data-mode", "Cart");
      t.innerHTML = ic("bag") + ' Корзина <span class="cnt" id="ctTabCnt">0</span>';
      t.addEventListener("click", function () { switchMode("Cart"); });
      row.appendChild(t);
    }
    var m = document.createElement("div"); m.id = "modeCart"; m.className = "mode";
    var anchor = document.querySelector(".scroll-btns") || document.querySelector(".fab");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(m, anchor); else document.body.appendChild(m);
    var sc = document.createElement("div"); sc.id = "ctScrim"; sc.addEventListener("click", closeAll); document.body.appendChild(sc);
    var dr = document.createElement("aside"); dr.id = "ctDrawer"; document.body.appendChild(dr);
    var md = document.createElement("div"); md.id = "ctModal"; document.body.appendChild(md);
    var orig = window.switchMode;
    window.switchMode = function (mode) { orig(mode); if (mode === "Cart") render(); tabCount(); };
  }
  function tabCount() { var c = document.getElementById("ctTabCnt"); if (c) c.textContent = ITEMS.filter(function (i) { return i.status !== "received"; }).length; }

  function render() {
    var host = document.getElementById("modeCart"); if (!host) return;
    host.classList.toggle("compact", !!UI.compact);
    var arr = filtered(), total = 0, saveSum = 0, marg = 0, rev = 0, weight = 0;
    ITEMS.forEach(function (it) { var c = calcItem(it); if (c.chosen) { total += c.chosen.landed; marg += c.chosen.margin; rev += N(it.target) * c.q; weight += c.w; } saveSum += c.savings; });
    var budget = N(UI.budget), pct = budget > 0 ? Math.min(100, total / budget * 100) : 0;
    var counts = {}; STAT.forEach(function (s) { counts[s[0]] = 0; });
    ITEMS.forEach(function (i) { counts[i.status] = (counts[i.status] || 0) + 1; });
    var h = '<div class="ct-bar">';
    h += '<input class="grow" id="ctQ" placeholder="Поиск: товар, заметка, продавец, ссылка" value="' + esc(UI.q) + '">';
    h += '<select id="ctMp"><option value="all">Все площадки</option><option value="Taobao"' + sel(UI.mp === "Taobao") + '>Taobao</option><option value="1688"' + sel(UI.mp === "1688") + '>1688</option><option value="Poizon"' + sel(UI.mp === "Poizon") + '>Poizon</option><option value="Pinduoduo"' + sel(UI.mp === "Pinduoduo") + '>Pinduoduo</option><option value="JD"' + sel(UI.mp === "JD") + '>JD</option><option value="AliExpress"' + sel(UI.mp === "AliExpress") + '>AliExpress</option><option value="none"' + sel(UI.mp === "none") + '>Без предложений</option></select>';
    h += '<select id="ctTag"><option value="all">Все теги</option>' + tagList().map(function (t) { return '<option value="' + esc(t) + '"' + sel(UI.tag === t) + ">" + esc(t) + "</option>"; }).join("") + "</select>";
    h += '<select id="ctSort"><option value="new"' + sel(UI.sort === "new") + ">Сначала новые</option><option value='old'" + sel(UI.sort === "old") + ">Сначала старые</option><option value='cheap'" + sel(UI.sort === "cheap") + ">Дешевле сначала</option><option value='margin'" + sel(UI.sort === "margin") + ">Больше маржа</option><option value='save'" + sel(UI.sort === "save") + ">Больше экономия</option><option value='name'" + sel(UI.sort === "name") + ">По названию</option></select>";
    h += '<select id="ctMetric"><option value="landed"' + sel(UI.metric === "landed") + ">Сравнивать: себестоимость</option><option value='unit'" + sel(UI.metric === "unit") + ">Сравнивать: за штуку</option><option value='margin'" + sel(UI.metric === "margin") + ">Сравнивать: маржа %</option></select>";
    h += '<span class="grp"><label>¥</label><input id="ctRc" type="number" step="0.01" value="' + esc(UI.rates.cny) + '"><label>$</label><input id="ctRu" type="number" step="0.01" value="' + esc(UI.rates.usd) + '"><label>₮</label><input id="ctRt" type="number" step="0.01" value="' + esc(UI.rates.usdt) + '"></span>';
    h += '<span class="grp"><label>комиссия %</label><input id="ctFee" type="number" step="0.1" value="' + esc(UI.commission) + '"><label>карго ₽/кг</label><input id="ctCargo" type="number" step="1" value="' + esc(UI.cargoRate) + '"></span>';
    h += '<select id="ctCur"><option value="RUB"' + sel(UI.cur === "RUB") + ">₽</option><option value='CNY'" + sel(UI.cur === "CNY") + ">¥</option></select>";
    h += '<button class="ct-chip' + (UI.savings ? " on" : "") + '" data-ct="savings">' + ic("trend") + " Экономия</button>";
    h += '<button class="ct-chip' + (UI.compact ? " on" : "") + '" data-ct="compact">' + ic("table") + " Компактно</button>";
    h += '<button class="ct-chip" data-ct="req">' + ic("clip") + " Заявка выкупщику</button>";
    h += '<button class="btn-small" data-ct="add">' + ic("plus") + " Товар</button></div>";
    h += '<div class="ct-pipe">';
    STAT.forEach(function (s) { h += '<button class="' + (UI.status === s[0] ? "on" : "") + '" data-ct="pipe" data-s="' + s[0] + '">' + s[1] + " <b>" + (counts[s[0]] || 0) + "</b></button>"; });
    h += '<button class="' + (UI.status === "all" ? "on" : "") + '" data-ct="pipe" data-s="all">Все <b>' + ITEMS.length + "</b></button></div>";
    h += '<div class="ct-stats">';
    h += '<div class="ct-stat"><b>' + money(total) + "</b><span>себестоимость корзины</span>";
    if (budget > 0) h += '<div class="ct-budget"><i style="width:' + pct.toFixed(1) + '%"></i></div><span>бюджет ' + money(budget) + " · " + pct.toFixed(0) + "%</span>";
    h += "</div>";
    h += '<div class="ct-stat save"><b>' + money(saveSum) + "</b><span>выгода от сравнения</span></div>";
    h += '<div class="ct-stat"><b>' + (rev > 0 ? (marg / rev * 100).toFixed(1) + " %" : "—") + "</b><span>маржа при планах продаж</span></div>";
    h += '<div class="ct-stat"><b>' + weight.toFixed(2) + " кг</b><span>вес корзины</span></div>";
    h += '<div class="ct-stat warn"><b><input id="ctBudget" type="number" step="1" value="' + esc(UI.budget) + '" placeholder="—" style="width:100%;margin:0;padding:4px 6px;font-size:15px;font-weight:800;color:#8A6114"></b><span>бюджет плана, ₽</span></div></div>';
    h += '<div class="ct-quick"><input id="ctQUrl" placeholder="Ссылка на товар (Taobao, 1688, Poizon)"><input id="ctQName" placeholder="Название" style="max-width:190px"><input id="ctQPrice" type="number" step="0.01" placeholder="Цена ¥" style="max-width:104px"><button class="btn-small" data-ct="quick">' + ic("plus") + " Быстро добавить</button></div>";
    if (SEL.length) {
      h += '<div class="ct-bulk"><b>Выбрано: ' + SEL.length + "</b>";
      h += '<button data-ct="bulk-transfer">' + ic("box") + " Оформить в коробку</button>";
      h += '<button class="btn-secondary" data-ct="bulk-status">' + ic("flag") + " Статус</button>";
      h += '<button class="btn-secondary" data-ct="bulk-copy">' + ic("copy") + " Дублировать</button>";
      h += '<button class="btn-danger" data-ct="bulk-del">' + ic("trash") + " Удалить</button>";
      h += '<button class="btn-secondary" data-ct="sel-none">Снять</button></div>';
    }
    if (!arr.length) {
      h += '<div class="card"><div class="ct-empty">' + ic("bag").replace('class="ic"', 'class="ic big"') + "<p style='font-weight:600;color:var(--text2)'>Ничего не найдено</p><p style='font-size:12px'>Добавь товар и несколько ссылок с ценами — корзина сравнит их по полной себестоимости и перенесёт лучший вариант в коробку.</p><button data-ct='add'>" + ic("plus") + " Добавить товар</button></div></div>";
    } else {
      h += '<div class="ct-list" id="ctList">';
      arr.forEach(function (it, i) { h += card(it, i); });
      h += "</div>";
    }
    host.innerHTML = h;
    tabCount();
    bindBar();
  }
  function sel(on) { return on ? " selected" : ""; }
  function card(it, idx) {
    var c = calcItem(it), isSel = SEL.indexOf(it.id) >= 0, ch = c.chosen;
    var maxV = 0; c.list.forEach(function (x) { var v = Math.abs(metricVal(x)); if (v > maxV) maxV = v; });
    var h = '<article class="ct-card' + (isSel ? " sel" : "") + (it.priority ? " pin" : "") + '" data-card="' + it.id + '" style="animation-delay:' + Math.min(idx * 35, 350) + 'ms">';
    h += '<div class="ct-head"><span class="ct-grip" data-grip="' + it.id + '" title="Перетащи">' + ic("grip") + "</span>";
    h += '<input type="checkbox" data-sel="' + it.id + '"' + (isSel ? " checked" : "") + ' style="width:16px;height:16px;margin:2px 0 0;accent-color:var(--accent)">';
    if (it.photos && it.photos[0]) h += '<img class="ct-thumb" src="' + it.photos[0] + '" alt="">';
    h += '<span class="ct-title" data-open="' + it.id + '">' + esc(it.name || "Без названия") + "</span>";
    h += '<button class="ct-chip" data-pin="' + it.id + '" title="Закрепить сверху" style="padding:3px 6px">' + ic("star") + "</button>";
    h += '<div class="dd-wrap"><button class="dot-btn" data-menu="' + it.id + '">⋮</button><div class="dropdown" id="ctm-' + it.id + '"></div></div></div>';
    h += '<div class="ct-meta"><span class="ct-badge ' + (it.status === "ready" || it.status === "received" ? "g" : (it.status === "ordered" || it.status === "transit" ? "b" : "n")) + '">' + statName(it.status) + "</span>";
    h += "<span>" + c.q + " шт · " + c.w.toFixed(2) + " кг</span>";
    if (it.tags) h += '<span class="ct-badge n">' + esc(it.tags) + "</span>";
    if (c.over) h += '<span class="ct-badge d">' + ic("alert") + " дороже плана</span>";
    if (UI.savings && c.savings > 0) h += '<span class="ct-badge b">' + ic("coins") + " выгода " + money(c.savings) + "</span>";
    h += "</div>";
    if (ch) {
      var seg = [["goods", "var(--accent)", "Товар"], ["china", "var(--brown)", "Китай"], ["cargo", "#3C6B8A", "Карго"], ["comm", "var(--warn-border)", "Комиссия"]];
      var sum = ch.landed || 1;
      h += '<div class="ct-stack">';
      seg.forEach(function (s) { h += '<i style="width:' + (ch[s[0]] / sum * 100).toFixed(2) + "%;background:" + s[1] + '" title="' + s[2] + " " + fmt(ch[s[0]]) + '"></i>'; });
      h += "</div><div class='ct-legend'>";
      seg.forEach(function (s) { if (ch[s[0]] > 0) h += "<span><i style='background:" + s[1] + "'></i>" + s[2] + " " + fmt(ch[s[0]]) + "</span>"; });
      h += "</div>";
    }
    if (!c.list.length) h += '<div class="ct-meta" style="color:var(--text3)">Нет предложений с ценой — открой товар и добавь ссылки.</div>';
    else {
      h += '<div class="ct-offers">';
      c.list.forEach(function (x) {
        var isBest = c.best && x.o.id === c.best.o.id, isCh = ch && x.o.id === ch.o.id;
        var w = maxV > 0 ? Math.abs(metricVal(x)) / maxV * 100 : 0;
        h += '<div class="ct-offer' + (isBest ? " best" : "") + (isCh ? " chosen" : "") + '" data-pick="' + it.id + '" data-off="' + x.o.id + '">';
        h += '<span class="bar" style="width:' + w.toFixed(1) + "%;background:" + x.mp.c + '"></span>';
        h += '<span class="ct-mp" style="background:' + x.mp.c + '">' + x.mp.l + "</span>";
        h += '<span class="ct-on"><b>' + esc(x.o.seller || x.mp.n) + "</b><span>" + fmt(N(x.o.price)) + " " + curSym(x.o.cur) + "/шт · дост. " + fmt(N(x.o.ship)) + " ¥" + (x.o.days ? " · " + x.o.days + " дн" : "") + (x.o.rating ? " · ★" + x.o.rating : "") + "</span></span>";
        h += '<span class="ct-op">' + metricTxt(x) + (isBest ? " ★" : "") + "</span></div>";
      });
      h += "</div>";
    }
    h += '<div class="ct-total"><span>' + (ch ? esc(ch.o.seller || ch.mp.n) + " · " + money(ch.unit) + "/шт" : "—") + "</span><b>" + (ch ? money(ch.landed) : "—") + "</b></div>";
    if (ch && N(it.target) > 0) h += '<div class="ct-meta" style="margin-top:5px"><span class="ct-badge ' + (ch.margin >= 0 ? "g" : "d") + '">' + ic("trend") + " маржа " + money(ch.margin) + " · " + ch.pct.toFixed(1) + "%</span></div>";
    h += '<div class="ct-acts"><button class="btn-secondary" data-open="' + it.id + '">' + ic("pencil") + " Править</button>";
    h += '<button class="btn-secondary" data-transfer="' + it.id + '">' + ic("box") + " В коробку</button>";
    h += '<button class="btn-secondary" data-next="' + it.id + '">' + ic("cr") + " Дальше по статусу</button></div></article>";
    return h;
  }
  function curSym(c) { if (c === "CNY") return "¥"; if (c === "USD") return "$"; if (c === "USDT") return "₮"; return "₽"; }
  function bindBar() {
    var q = document.getElementById("ctQ");
    if (q) q.oninput = function () { UI.q = this.value; persist(); render(); var n = document.getElementById("ctQ"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    var pairs = [["ctMp", "mp"], ["ctTag", "tag"], ["ctSort", "sort"], ["ctCur", "cur"], ["ctMetric", "metric"]];
    pairs.forEach(function (p) { var e = document.getElementById(p[0]); if (e) e.onchange = function () { UI[p[1]] = this.value; persist(); render(); }; });
    var rates = [["ctRc", "cny"], ["ctRu", "usd"], ["ctRt", "usdt"]];
    rates.forEach(function (p) { var e = document.getElementById(p[0]); if (e) e.oninput = function () { UI.rates[p[1]] = this.value; persist(); render(); var n = document.getElementById(p[0]); if (n) n.focus(); }; });
    var nums = [["ctFee", "commission"], ["ctCargo", "cargoRate"], ["ctBudget", "budget"]];
    nums.forEach(function (p) { var e = document.getElementById(p[0]); if (e) e.oninput = function () { UI[p[1]] = this.value; persist(); render(); var n = document.getElementById(p[0]); if (n) n.focus(); }; });
  }

  function openDrawer(id) {
    var it = null; ITEMS.forEach(function (x) { if (x.id === id) it = x; });
    if (!it) { it = { id: uid(), name: "", qty: 1, weight: "", target: "", max: "", note: "", tags: "", status: "wishlist", priority: 0, created: Date.now(), photos: [], offers: [] }; ITEMS.unshift(it); persist(); }
    DRAWER = it.id;
    var dr = document.getElementById("ctDrawer");
    var h = '<div class="hd">' + ic("bag") + "<h3>" + esc(it.name || "Новый товар") + '</h3><button class="btn-secondary btn-small" data-ct="close">' + ic("x") + "</button></div>";
    h += '<div class="bd"><label>Название</label><input data-f="name" value="' + esc(it.name) + '">';
    h += '<div class="g2"><div><label>Количество, шт</label><input type="number" min="1" data-f="qty" value="' + esc(it.qty) + '"></div>';
    h += '<div><label>Вес за шт, кг</label><input type="number" step="0.001" data-f="weight" value="' + esc(it.weight) + '"></div>';
    h += '<div><label>Продажа за шт, ₽</label><input type="number" step="0.01" data-f="target" value="' + esc(it.target) + '"></div>';
    h += '<div><label>План цены за шт, ₽</label><input type="number" step="0.01" data-f="max" value="' + esc(it.max) + '"></div>';
    h += '<div><label>Статус</label><select data-f="status">';
    STAT.forEach(function (s) { h += '<option value="' + s[0] + '"' + (it.status === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; });
    h += "</select></div><div><label>Теги через запятую</label><input data-f='tags' value='" + esc(it.tags) + "'></div></div>";
    h += '<label style="margin-top:8px">Заметка</label><textarea data-f="note">' + esc(it.note) + "</textarea>";
    h += '<label style="margin-top:8px">Фото</label><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">';
    (it.photos || []).forEach(function (p, i) { h += '<span style="position:relative;width:52px;height:52px"><img src="' + p + '" style="width:52px;height:52px;object-fit:cover;border-radius:3px;border:1px solid var(--border)"><button class="btn-danger btn-tiny" data-phdel="' + i + '" style="position:absolute;top:1px;right:1px;width:16px;height:16px;padding:0;border-radius:50%">' + ic("x") + "</button></span>"; });
    h += '<button class="add-photo-btn" data-ct="photo" style="width:52px;height:52px">' + ic("cam") + "</button></div>";
    h += '<div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px"><label style="margin:0">' + ic("link") + ' Предложения</label><button class="btn-secondary btn-small" data-ct="off-add">' + ic("plus") + " Ссылка</button></div>";
    h += '<div id="ctOffs"></div><div id="ctSum"></div>';
    h += '<div class="ct-acts" style="margin-top:12px"><button data-ct="transfer-one">' + ic("box") + " В коробку</button>";
    h += '<button class="btn-secondary" data-ct="dup">' + ic("copy") + " Дублировать</button>";
    h += '<button class="btn-danger" data-ct="del">' + ic("trash") + " Удалить</button></div></div>";
    dr.innerHTML = h;
    dr.classList.add("on"); document.getElementById("ctScrim").classList.add("on");
    renderOffers(); renderSum();
    dr.querySelectorAll("[data-f]").forEach(function (inp) {
      inp.oninput = inp.onchange = function () {
        var f = this.getAttribute("data-f"), v = this.value;
        if (f === "qty") v = Math.max(1, parseInt(v) || 1);
        it[f] = v; persist(); render(); renderSum();
        var t = dr.querySelector(".hd h3"); if (t && f === "name") t.textContent = v || "Новый товар";
      };
    });
    dr.querySelectorAll("[data-phdel]").forEach(function (b) { b.onclick = function () { it.photos.splice(+this.getAttribute("data-phdel"), 1); persist(); openDrawer(it.id); render(); }; });
  }
  function renderOffers() {
    var it = null; ITEMS.forEach(function (x) { if (x.id === DRAWER) it = x; });
    if (!it) return;
    var c = calcItem(it), host = document.getElementById("ctOffs"); if (!host) return;
    var h = "";
    (it.offers || []).forEach(function (o) {
      var m = mp(o.url), isBest = c.best && c.best.o.id === o.id;
      h += '<div class="off' + (isBest ? " best" : "") + '" data-off="' + o.id + '">';
      h += '<div class="row"><span class="ct-mp" style="background:' + m.c + ';width:24px;height:24px;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:800 11px/1 inherit">' + m.l + "</span>";
      h += '<input data-of="url" value="' + esc(o.url) + '" placeholder="Ссылка" style="flex:1;min-width:140px">';
      if (o.url) h += '<button class="btn-info btn-tiny" data-ofopen="' + o.id + '">' + ic("ext") + "</button>";
      h += '<button class="btn-danger btn-tiny" data-ofdel="' + o.id + '">' + ic("x") + "</button></div>";
      h += '<div class="row"><input data-of="seller" value="' + esc(o.seller) + '" placeholder="Продавец" style="flex:1;min-width:120px">';
      h += '<input type="number" step="0.01" data-of="price" value="' + esc(o.price) + '" placeholder="Цена/шт" style="width:92px">';
      h += '<select data-of="cur" style="width:70px"><option value="CNY"' + (o.cur === "CNY" ? " selected" : "") + ">CNY</option><option value='USD'" + (o.cur === "USD" ? " selected" : "") + ">USD</option><option value='USDT'" + (o.cur === "USDT" ? " selected" : "") + ">USDT</option><option value='RUB'" + (o.cur === "RUB" ? " selected" : "") + ">RUB</option></select></div>";
      h += '<div class="row"><input type="number" step="0.01" data-of="ship" value="' + esc(o.ship) + '" placeholder="Дост. ¥/шт" style="width:100px">';
      h += '<input type="number" step="1" data-of="days" value="' + esc(o.days) + '" placeholder="Срок, дн" style="width:92px">';
      h += '<select data-of="rating" style="width:96px"><option value="">Рейтинг</option><option value="5"' + (N(o.rating) === 5 ? " selected" : "") + ">★ 5</option><option value='4'" + (N(o.rating) === 4 ? " selected" : "") + ">★ 4</option><option value='3'" + (N(o.rating) === 3 ? " selected" : "") + ">★ 3</option><option value='2'" + (N(o.rating) === 2 ? " selected" : "") + ">★ 2</option><option value='1'" + (N(o.rating) === 1 ? " selected" : "") + ">★ 1</option></select>";
      h += '<label style="margin:0;font-size:11.5px;display:flex;gap:6px;align-items:center;cursor:pointer"><input type="radio" name="ctChosen" data-ofchoose="' + o.id + '"' + (o.chosen ? " checked" : "") + ' style="width:15px;height:15px;margin:0;accent-color:var(--accent)"> брать</label>';
      if (isBest) h += '<span class="ct-badge g">★ лучший</span>';
      h += "</div></div>";
    });
    host.innerHTML = h || '<p class="hint">Добавь ссылку с ценой — появится сравнение.</p>';
    host.querySelectorAll("[data-of]").forEach(function (inp) {
      inp.oninput = inp.onchange = function () {
        var row = this.closest("[data-off]"), oid = row.getAttribute("data-off"), o = null;
        it.offers.forEach(function (x) { if (String(x.id) === oid) o = x; });
        var f = this.getAttribute("data-of"), old = o[f];
        o[f] = this.value;
        if (f === "price" && N(old) > 0 && N(old) !== N(this.value)) o.history = (o.history || []).concat([{ at: Date.now(), p: N(old) }]).slice(-12);
        persist(); render(); renderSum();
        if (f === "url") { var chip = row.querySelector(".ct-mp"), m = mp(o.url); chip.style.background = m.c; chip.textContent = m.l; }
      };
    });
    host.querySelectorAll("[data-ofdel]").forEach(function (b) { b.onclick = function () { var oid = this.getAttribute("data-ofdel"); it.offers = it.offers.filter(function (x) { return String(x.id) !== oid; }); persist(); renderOffers(); renderSum(); render(); }; });
    host.querySelectorAll("[data-ofopen]").forEach(function (b) { b.onclick = function () { var oid = this.getAttribute("data-ofopen"), o = null; it.offers.forEach(function (x) { if (String(x.id) === oid) o = x; }); if (o && o.url) window.open(o.url, "_blank"); }; });
    host.querySelectorAll("[data-ofchoose]").forEach(function (r) { r.onchange = function () { var oid = this.getAttribute("data-ofchoose"); it.offers.forEach(function (x) { x.chosen = String(x.id) === oid; }); persist(); renderOffers(); renderSum(); render(); }; });
  }
  function renderSum() {
    var it = null; ITEMS.forEach(function (x) { if (x.id === DRAWER) it = x; });
    if (!it) return;
    var c = calcItem(it), host = document.getElementById("ctSum"); if (!host) return;
    var ch = c.chosen;
    if (!ch) { host.innerHTML = ""; return; }
    var h = '<div class="ct-total" style="border-top:1px dashed var(--border);padding-top:8px;margin-top:6px"><span>Себестоимость партии</span><b>' + money(ch.landed) + "</b></div>";
    h += '<div class="ct-legend" style="margin-top:6px"><span>товар ' + fmt(ch.goods) + "</span><span>Китай " + fmt(ch.china) + "</span><span>карго " + fmt(ch.cargo) + "</span><span>комиссия " + fmt(ch.comm) + "</span></div>";
    h += '<div class="ct-meta" style="margin-top:6px"><span class="ct-badge n">' + money(ch.unit) + " /шт</span>";
    if (N(it.target) > 0) h += '<span class="ct-badge ' + (ch.margin >= 0 ? "g" : "d") + '">маржа ' + money(ch.margin) + " · " + ch.pct.toFixed(1) + "%</span>";
    if (c.savings > 0) h += '<span class="ct-badge b">выгода ' + money(c.savings) + "</span>";
    if (c.over) h += '<span class="ct-badge d">дороже плана</span>';
    h += "</div>";
    host.innerHTML = h;
  }
  function closeAll() {
    DRAWER = null;
    ["ctDrawer", "ctScrim", "ctModal"].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.remove("on"); });
    var sh = document.getElementById("ctSheet"); if (sh) sh.remove();
    document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); });
  }

  function transferModal(ids) {
    var list = ITEMS.filter(function (i) { return ids.indexOf(i.id) >= 0; });
    var ok = list.filter(function (i) { return calcItem(i).chosen; });
    var boxes = load("cargo_boxes", []) || [];
    var sum = 0, kg = 0, ship = 0;
    ok.forEach(function (i) { var c = calcItem(i); sum += c.chosen.landed; kg += c.w; ship += N(c.chosen.o.ship) * c.q; });
    var md = document.getElementById("ctModal");
    var h = '<div class="mb"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0;color:var(--accent);display:flex;gap:8px;align-items:center">' + ic("box") + " Оформить в коробку</h3><button class='btn-secondary btn-small' data-ct='close'>" + ic("x") + "</button></div>";
    if (ok.length < list.length) h += '<p class="hint" style="color:var(--danger)">Без цены будут пропущены: ' + (list.length - ok.length) + "</p>";
    h += '<div class="row"><label style="margin:0;min-width:78px">Коробка</label><select id="ctTBox" style="flex:1"><option value="new">＋ Новая коробка</option>';
    boxes.forEach(function (b) { h += '<option value="' + b.id + '">' + esc(b.name || "Коробка") + "</option>"; });
    h += "</select></div>";
    h += '<div class="row" id="ctNewBoxRow"><label style="margin:0;min-width:78px">Название</label><input id="ctTName" placeholder="Заказ ' + new Date().toLocaleDateString("ru-RU") + '" style="flex:1"></div>';
    h += '<div class="row"><label style="margin:0;min-width:78px">Трек</label><select id="ctTTrack" style="flex:1"><option value="new">＋ Новый трек</option></select></div>';
    h += '<div class="row"><label style="margin:0;min-width:78px">Номер трека</label><input id="ctTCode" placeholder="необязательно" style="flex:1"></div>';
    h += '<label style="display:flex;gap:7px;align-items:center;font-size:12.5px;margin:6px 0"><input type="checkbox" id="ctTRemove"' + (UI.removeAfter ? " checked" : "") + ' style="width:16px;height:16px;margin:0;accent-color:var(--accent)"> убрать позиции из корзины после переноса</label>';
    h += '<label style="display:flex;gap:7px;align-items:center;font-size:12.5px;margin:6px 0"><input type="checkbox" id="ctTWrite"' + (UI.writeBox ? " checked" : "") + ' style="width:16px;height:16px;margin:0;accent-color:var(--accent)"> записать в коробку курсы и комиссию из корзины</label>';
    h += '<div class="ct-total" style="margin:9px 0"><span>Позиций: ' + ok.length + " · вес " + kg.toFixed(2) + " кг · Китай " + fmt(ship) + ' ¥</span><b>' + money(sum) + "</b></div>";
    h += '<button class="block" data-ct="transfer-do" data-ids="' + ids.join(",") + '">' + ic("check") + " Перенести в коробку</button></div>";
    md.innerHTML = h;
    md.classList.add("on"); document.getElementById("ctScrim").classList.add("on");
    var bs = document.getElementById("ctTBox");
    function sync() {
      document.getElementById("ctNewBoxRow").style.display = bs.value === "new" ? "flex" : "none";
      var box = null; boxes.forEach(function (b) { if (String(b.id) === bs.value) box = b; });
      var ts = document.getElementById("ctTTrack");
      var inner = '<option value="new">＋ Новый трек</option>';
      if (box && box.tracks) box.tracks.forEach(function (t, i) { inner += '<option value="' + t.id + '">' + esc(t.trackCode || "Трек " + (i + 1)) + "</option>"; });
      ts.innerHTML = inner;
    }
    bs.onchange = sync; sync();
  }
  function doTransfer(ids) {
    var list = ITEMS.filter(function (i) { return ids.indexOf(i.id) >= 0 && calcItem(i).chosen; });
    if (!list.length) { say("Нет позиций с ценой"); return; }
    var undo = snap(), boxes = load("cargo_boxes", []) || [];
    var bs = document.getElementById("ctTBox"), boxId = bs.value, box = null;
    if (boxId === "new") {
      box = { id: uid(), name: document.getElementById("ctTName").value || ("Заказ " + new Date().toLocaleDateString("ru-RU")), schema: 4, cargoId: null, cellCode: "", tariff: null, status: "paid", date: new Date().toISOString().slice(0, 10), arrival: "", rateCNY: UI.rates.cny, rateUSDT: UI.rates.usdt, rateUSD: UI.rates.usd, totalWeight: "", tracksCount: "", commission: "", densityThreshold: "", tariffM3: "", tariffM3Cur: "USD", cargoTotal: "", cargoTotalCur: "CNY", cargoDel: "", cargoDelCur: "CNY", cargoPack: "", cargoPackCur: "CNY", cargoIns: "", cargoInsCur: "CNY", cargoTrans: "", cargoTransCur: "CNY", cargoOther: "", cargoOtherCur: "CNY", deliveryTK: "", currencyTK: "RUB", deliveryExtra: "", currencyExtra: "RUB", showDims: false, showCommission: false, infoCollapsed: false, tracks: [] };
      boxes.unshift(box); boxId = box.id;
    } else boxes.forEach(function (b) { if (String(b.id) === boxId) box = b; });
    if (!box) { say("Коробка не найдена"); return; }
    if (document.getElementById("ctTWrite").checked) { box.rateCNY = UI.rates.cny; box.rateUSD = UI.rates.usd; box.rateUSDT = UI.rates.usdt; if (!N(box.commission)) box.commission = UI.commission; }
    if (!box.tracks) box.tracks = [];
    var tId = document.getElementById("ctTTrack").value, track = null;
    if (tId !== "new") box.tracks.forEach(function (t) { if (String(t.id) === tId) track = t; });
    if (!track) { track = { id: uid(), trackCode: document.getElementById("ctTCode").value || "", weight: "", chinaDelivery: "", length: "", width: "", height: "", items: [] }; box.tracks.push(track); }
    if (!track.items) track.items = [];
    var shipSum = 0, wSum = 0, moved = 0;
    list.forEach(function (it) {
      var c = calcItem(it), o = c.chosen.o, q = c.q;
      var priceY = N(o.price) * rate(o.cur) / (N(UI.rates.cny) || 1);
      var priceR = N(o.price) * rate(o.cur);
      track.items.push({ id: uid(), name: it.name || "Товар", marketplaceUrl: o.url || "", priceCNY: String(r2(priceY * q)), priceRUB: String(r2(priceR * q)), qty: String(q), weightTotal: String(r2(N(it.weight) * q)), customRate: "", targetPrice: String(it.target || ""), note: (it.note || "") + (o.seller ? ((it.note ? " | " : "") + o.seller) : ""), defect: false, photos: (it.photos || []).slice() });
      shipSum += N(o.ship) * q; wSum += N(it.weight) * q; moved++;
      it.status = "ordered"; it.orderedAt = Date.now(); it.orderedBox = boxId;
    });
    track.chinaDelivery = String(r2(N(track.chinaDelivery) + shipSum));
    if (!N(track.weight)) track.weight = String(r2(wSum));
    save("cargo_boxes", boxes);
    UI.removeAfter = document.getElementById("ctTRemove").checked;
    UI.writeBox = document.getElementById("ctTWrite").checked;
    if (UI.removeAfter) ITEMS = ITEMS.filter(function (i) { return ids.indexOf(i.id) < 0; });
    SEL = []; persist(); closeAll(); render();
    if (typeof renderBoxesList === "function") renderBoxesList();
    if (typeof currentBoxId !== "undefined" && String(currentBoxId) === String(boxId) && typeof openBox === "function") openBox(box.id);
    say("Перенесено: " + moved + " поз · Китай +" + fmt(shipSum) + " ¥ · вес трека " + fmt(wSum) + " кг", undo);
  }

  function reqText() {
    var groups = {};
    ITEMS.forEach(function (it) { var c = calcItem(it); if (!c.chosen) return; var k = c.chosen.o.seller || c.chosen.mp.n; if (!groups[k]) groups[k] = []; groups[k].push({ it: it, c: c }); });
    var t = "ЗАЯВКА НА ВЫКУП · " + new Date().toLocaleDateString("ru-RU") + "\nКурс ¥ = " + UI.rates.cny + " ₽ · комиссия " + UI.commission + "%\n\n";
    Object.keys(groups).forEach(function (k) {
      t += "— " + k + " —\n";
      groups[k].forEach(function (g) { t += g.it.name + " ×" + g.c.q + " шт · " + fmt(N(g.c.chosen.o.price)) + " " + g.c.chosen.o.cur + "/шт · дост. " + fmt(N(g.c.chosen.o.ship)) + " ¥/шт\n  " + (g.c.chosen.o.url || "ссылка не указана") + "\n"; });
      t += "\n";
    });
    return t;
  }
  function photoSheet() {
    var old = document.getElementById("ctSheet"); if (old) old.remove();
    var sh = document.createElement("div"); sh.id = "ctSheet";
    sh.innerHTML = '<div class="bk" data-ps="x"></div><div class="pn"><button data-ps="cam">' + ic("cam") + " Сфотографировать</button><button class='btn-secondary' data-ps='gal'>" + ic("img") + " Выбрать из галереи</button><button class='btn-secondary' data-ps='x'>Отмена</button></div>";
    document.body.appendChild(sh);
    sh.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ps]"); if (!b) return;
      var v = b.getAttribute("data-ps"); sh.remove(); if (v === "x") return;
      var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
      if (v === "cam") inp.setAttribute("capture", "environment"); else inp.multiple = true;
      inp.style.cssText = "position:fixed;left:-9999px"; document.body.appendChild(inp);
      inp.onchange = function () {
        var it = null; ITEMS.forEach(function (x) { if (x.id === DRAWER) it = x; });
        if (!it) { inp.remove(); return; }
        var files = Array.prototype.slice.call(inp.files || []), left = files.length;
        files.forEach(function (f) {
          var done = function (src) { it.photos = (it.photos || []).concat([src]); left--; if (left === 0) { persist(); openDrawer(it.id); render(); } };
          if (typeof compressImage === "function") compressImage(f, done);
          else { var r = new FileReader(); r.onload = function (ev) { done(ev.target.result); }; r.readAsDataURL(f); }
        });
        inp.remove();
      };
      inp.click();
    });
  }

  document.addEventListener("click", function (e) {
    var pick = e.target.closest("[data-pick]");
    if (pick) {
      var pid = pick.getAttribute("data-pick"), oid = pick.getAttribute("data-off"), it0 = null;
      ITEMS.forEach(function (x) { if (String(x.id) === pid) it0 = x; });
      if (it0) { it0.offers.forEach(function (o) { o.chosen = String(o.id) === oid; }); persist(); render(); say("Предложение выбрано"); }
      return;
    }
    var menu = e.target.closest("[data-menu]");
    if (menu) {
      e.stopPropagation();
      var dd = document.getElementById("ctm-" + menu.getAttribute("data-menu"));
      var was = dd.classList.contains("open");
      document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); });
      if (was) return;
      var id = menu.getAttribute("data-menu");
      dd.innerHTML = '<button class="dd-item" data-open="' + id + '">' + ic("pencil") + " Править</button><button class='dd-item' data-transfer='" + id + "'>" + ic("box") + " В коробку</button><button class='dd-item' data-next='" + id + "'>" + ic("cr") + " Следующий статус</button><button class='dd-item' data-pin='" + id + "'>" + ic("star") + " Закрепить / снять</button><button class='dd-item' data-dup='" + id + "'>" + ic("copy") + " Дублировать</button><div class='dd-sep'></div><button class='dd-item danger' data-del='" + id + "'>" + ic("trash") + " Удалить</button>";
      dd.classList.add("open");
      return;
    }
    var t = e.target.closest("[data-ct],[data-open],[data-transfer],[data-next],[data-pin],[data-dup],[data-del],[data-sel],[data-grip]");
    if (!t) { document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); }); return; }
    if (t.getAttribute("data-sel") !== null && t.getAttribute("data-sel") !== undefined) {
      var sid = +t.getAttribute("data-sel");
      if (t.checked) SEL.push(sid); else SEL = SEL.filter(function (x) { return x !== sid; });
      render(); return;
    }
    var open = t.getAttribute("data-open"); if (open) { e.stopPropagation(); openDrawer(+open); return; }
    var tr = t.getAttribute("data-transfer"); if (tr) { transferModal([+tr]); return; }
    var pin = t.getAttribute("data-pin"); if (pin) { var ip = null; ITEMS.forEach(function (x) { if (x.id === +pin) ip = x; }); ip.priority = ip.priority ? 0 : 1; persist(); render(); return; }
    var nx = t.getAttribute("data-next"); if (nx) { var inx = null; ITEMS.forEach(function (x) { if (x.id === +nx) inx = x; }); var idx = -1; STAT.forEach(function (s, i) { if (s[0] === inx.status) idx = i; }); inx.status = STAT[Math.min(STAT.length - 1, idx + 1)][0]; persist(); render(); say("Статус: " + statName(inx.status)); return; }
    var dp = t.getAttribute("data-dup"); if (dp) { var s2 = null; ITEMS.forEach(function (x) { if (x.id === +dp) s2 = x; }); var cp = JSON.parse(JSON.stringify(s2)); cp.id = uid(); cp.created = Date.now(); cp.name += " (копия)"; cp.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp); persist(); render(); say("Позиция продублирована"); return; }
    var dl2 = t.getAttribute("data-del"); if (dl2) { if (!confirm("Удалить позицию из корзины?")) return; var u = snap(); ITEMS = ITEMS.filter(function (x) { return x.id !== +dl2; }); persist(); render(); say("Позиция удалена", u); return; }
    var a = t.getAttribute("data-ct");
    if (a === "add") openDrawer(null);
    if (a === "close") closeAll();
    if (a === "savings") { UI.savings = !UI.savings; persist(); render(); }
    if (a === "compact") { UI.compact = !UI.compact; persist(); render(); }
    if (a === "pipe") { UI.status = t.getAttribute("data-s"); persist(); render(); }
    if (a === "req") { var txt = reqText(); if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { say("Заявка скопирована в буфер"); }, function () { say("Буфер недоступен"); }); else say("Буфер недоступен"); }
    if (a === "quick") {
      var url = document.getElementById("ctQUrl").value.replace(/^\s+|\s+$/g, "");
      var nm = document.getElementById("ctQName").value.replace(/^\s+|\s+$/g, "");
      var pr = N(document.getElementById("ctQPrice").value);
      if (!nm && !url) { say("Введи название или ссылку"); return; }
      var ni = { id: uid(), name: nm || (mp(url).n + " товар"), qty: 1, weight: "", target: "", max: "", note: "", tags: "", status: "wishlist", priority: 0, created: Date.now(), photos: [], offers: (url || pr) ? [{ id: uid(), url: url, seller: "", price: pr || "", cur: "CNY", ship: "", days: "", rating: "", chosen: true, history: [] }] : [] };
      ITEMS.unshift(ni); persist(); render(); openDrawer(ni.id); say("Позиция добавлена");
    }
    if (a === "sel-none") { SEL = []; render(); }
    if (a === "bulk-status") { var nxt = prompt("Статус: wishlist, compare, ready, ordered, transit, received", "ready"); if (!nxt) return; var valid = false; STAT.forEach(function (s) { if (s[0] === nxt) valid = true; }); if (!valid) { say("Неизвестный статус"); return; } ITEMS.forEach(function (i) { if (SEL.indexOf(i.id) >= 0) i.status = nxt; }); persist(); render(); say("Статус обновлён"); }
    if (a === "bulk-copy") { var u2 = snap(); SEL.forEach(function (sid2) { var s3 = null; ITEMS.forEach(function (x) { if (x.id === sid2) s3 = x; }); if (!s3) return; var c2 = JSON.parse(JSON.stringify(s3)); c2.id = uid(); c2.created = Date.now(); c2.name += " (копия)"; c2.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(c2); }); persist(); render(); say("Дублировано: " + SEL.length, u2); }
    if (a === "bulk-del") { if (!confirm("Удалить выбранные позиции: " + SEL.length + "?")) return; var n = SEL.length, u3 = snap(); ITEMS = ITEMS.filter(function (i) { return SEL.indexOf(i.id) < 0; }); SEL = []; persist(); render(); say("Удалено: " + n, u3); }
    if (a === "bulk-transfer") transferModal(SEL.slice());
    if (a === "transfer-one") transferModal([DRAWER]);
    if (a === "transfer-do") doTransfer(t.getAttribute("data-ids").split(",").map(Number));
    if (a === "off-add") { var it4 = null; ITEMS.forEach(function (x) { if (x.id === DRAWER) it4 = x; }); it4.offers = (it4.offers || []).concat([{ id: uid(), url: "", seller: "", price: "", cur: "CNY", ship: "", days: "", rating: "", chosen: !it4.offers.length, history: [] }]); persist(); renderOffers(); renderSum(); render(); }
    if (a === "photo") photoSheet();
    if (a === "dup") { var i5 = null; ITEMS.forEach(function (x) { if (x.id === DRAWER) i5 = x; }); var cp2 = JSON.parse(JSON.stringify(i5)); cp2.id = uid(); cp2.created = Date.now(); cp2.name += " (копия)"; cp2.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp2); persist(); render(); openDrawer(cp2.id); }
    if (a === "del") { if (!confirm("Удалить позицию?")) return; var u4 = snap(); ITEMS = ITEMS.filter(function (x) { return x.id !== DRAWER; }); persist(); closeAll(); render(); say("Позиция удалена", u4); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  document.addEventListener("pointerdown", function (e) {
    var g = e.target.closest("[data-grip]"), ttl = e.target.closest(".ct-title");
    if (!g && !ttl) return;
    if (e.target.closest("button,input,select,textarea,a")) return;
    var cardEl = (g || ttl).closest("[data-card]"); if (!cardEl) return;
    DRAG = { el: cardEl, id: +cardEl.getAttribute("data-card") };
    var gh = document.createElement("div"); gh.className = "ct-ghost";
    var nm = ""; ITEMS.forEach(function (x) { if (x.id === DRAG.id) nm = x.name || "Товар"; });
    gh.innerHTML = ic("grip") + "<span>" + esc(nm) + "</span>";
    document.body.appendChild(gh); DRAG.ghost = gh;
    DRAG.line = document.createElement("div"); DRAG.line.className = "ct-line";
    cardEl.classList.add("drag-slot"); moveGhost(e);
  });
  function moveGhost(e) { if (DRAG && DRAG.ghost) { DRAG.ghost.style.left = (e.clientX - 24) + "px"; DRAG.ghost.style.top = (e.clientY - 24) + "px"; } }
  window.addEventListener("pointermove", function (e) {
    if (!DRAG) return; moveGhost(e);
    var under = document.elementFromPoint(e.clientX, e.clientY);
    var over = under && under.closest ? under.closest("[data-card]") : null;
    if (over === DRAG.el) over = null;
    var list = document.getElementById("ctList");
    if (over) { var r = over.getBoundingClientRect(); over.parentElement.insertBefore(DRAG.line, e.clientY < r.top + r.height / 2 ? over : over.nextSibling); }
    else if (list && !list.contains(DRAG.line)) list.appendChild(DRAG.line);
  });
  window.addEventListener("pointerup", function () {
    if (!DRAG) return;
    DRAG.el.classList.remove("drag-slot");
    if (DRAG.line && DRAG.line.parentNode) DRAG.line.parentNode.insertBefore(DRAG.el, DRAG.line);
    if (DRAG.line) DRAG.line.remove();
    if (DRAG.ghost) DRAG.ghost.remove();
    var order = []; document.querySelectorAll("#ctList [data-card]").forEach(function (c) { order.push(+c.getAttribute("data-card")); });
    ITEMS.sort(function (a, b) { var ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib); });
    persist(); DRAG = null; render(); say("Порядок корзины сохранён");
  });
  window.addEventListener("pointercancel", function () { if (DRAG) { DRAG.el.classList.remove("drag-slot"); if (DRAG.line) DRAG.line.remove(); if (DRAG.ghost) DRAG.ghost.remove(); DRAG = null; } });

  function boot() { mount(); tabCount(); var m = document.getElementById("modeCart"); if (m && m.classList.contains("active")) render(); }
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
