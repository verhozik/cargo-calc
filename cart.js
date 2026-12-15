/* cart.js — Корзина закупок: сравнение предложений по полной себестоимости, воронка, заявка выкупщику, перенос в коробку */
(function () {
  "use strict";
  var CKEY = "cargo_cart_v1", VKEY = "cargo_cart_views_v1", UKEY = "cargo_cart_ui_v1";
  var ITEMS = load(CKEY, null), VIEWS = load(VKEY, []), UI = load(UKEY, null);
  var SEL = [], DRAWER = null, DRAG = null;
  if (!Array.isArray(VIEWS)) VIEWS = [];
  if (!UI || typeof UI !== "object") UI = {};
  UI = Object.assign({ q: "", status: "all", mp: "all", tag: "all", sort: "new", cur: "RUB", metric: "landed", compact: false, savings: true, view: "", removeAfter: true, writeBox: true, budget: "", commission: "8", cargoRate: "350", cargoMin: "0" }, UI);
  if (!UI.rates) { var st0 = load("cargo_settings", {}) || {}; var rr0 = st0.rates || {}; UI.rates = { cny: rr0.cny || st0.cny || "12.5", usd: rr0.usd || st0.usd || "90", usdt: rr0.usdt || st0.usdt || "92" }; }
  if (!Array.isArray(ITEMS)) { ITEMS = seed(); }
  ITEMS.forEach(function (it) {
    if (it.priority === undefined) it.priority = 0;
    if (!it.status) it.status = "wishlist";
    if (!Array.isArray(it.photos)) it.photos = [];
    if (!Array.isArray(it.offers)) it.offers = [];
    it.offers.forEach(function (o) { if (o.days === undefined) o.days = ""; if (o.rating === undefined) o.rating = ""; if (!Array.isArray(o.history)) o.history = []; if (!o.cur) o.cur = "CNY"; });
  });
  persist();

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function uid() { return Date.now() + Math.floor(Math.random() * 1e5); }
  function rate(cur) { return cur === "CNY" ? N(UI.rates.cny) : cur === "USD" ? N(UI.rates.usd) : cur === "USDT" ? N(UI.rates.usdt) : 1; }
  function say(m, u) { if (typeof toast === "function") toast(m, u); }
  function mp(url) {
    var u = String(url || "").toLowerCase();
    if (u.includes("taobao") || u.includes("tmall") || u.includes("tb.cn")) return { k: "taobao", n: "Taobao/Tmall", l: "T", c: "#C4553B" };
    if (u.includes("1688")) return { k: "1688", n: "1688", l: "1", c: "#B9762F" };
    if (u.includes("poizon") || u.includes("dewu")) return { k: "poizon", n: "Poizon", l: "P", c: "#3E7C4F" };
    if (u.includes("pinduoduo") || u.includes("yangkeduo")) return { k: "pdd", n: "Pinduoduo", l: "P", c: "#A8503C" };
    if (u.includes("jd.com")) return { k: "jd", n: "JD", l: "J", c: "#8A3033" };
    if (u.includes("aliexpress")) return { k: "ali", n: "AliExpress", l: "A", c: "#B4503C" };
    if (u) return { k: "other", n: "Ссылка", l: "L", c: "#3C6B8A" };
    return { k: "none", n: "Без ссылки", l: "—", c: "#9C9789" };
  }
  var STAT = [["wishlist", "Хочу купить"], ["compare", "Сравниваю"], ["ready", "Готов к заказу"], ["ordered", "Заказано"], ["transit", "В пути"], ["received", "Получено"]];
  function statName(k) { var f = STAT.find(function (s) { return s[0] === k; }); return f ? f[1] : k; }
  function seed() {
    var t = Date.now();
    return [
      { id: t + 1, name: "Термос детский 500 мл", qty: 4, weight: 0.6, target: 1190, max: 110, note: "Проверить крышку на протечку", tags: "детям", status: "compare", priority: 1, created: t - 259200000, photos: [], offers: [
        { id: t + 11, url: "https://detail.tmall.com/item.htm?id=6781", seller: "Joyful Kids", price: 96, cur: "CNY", ship: 6, days: 5, rating: 5, chosen: true, history: [{ at: t - 777600000, p: 104 }, { at: t - 259200000, p: 96 }] },
        { id: t + 12, url: "https://detail.1688.com/offer/5521.html", seller: "Yiwu Factory", price: 88, cur: "CNY", ship: 9, days: 7, rating: 4, history: [{ at: t - 518400000, p: 91 }] },
        { id: t + 13, url: "https://mobile.yangkeduo.com/goods.html?goods_id=991", seller: "PDD Home", price: 82, cur: "CNY", ship: 14, days: 9, rating: 3, history: [] }] },
      { id: t + 2, name: "Кресло велюр, складное", qty: 2, weight: 31, target: 24900, max: 12000, note: "Крупногабарит — считать по объёму", tags: "мебель", status: "wishlist", priority: 0, created: t - 172800000, photos: [], offers: [
        { id: t + 21, url: "https://item.taobao.com/item.htm?id=8812", seller: "Foshan Comfort", price: 1180, cur: "CNY", ship: 60, days: 12, rating: 4, history: [{ at: t - 691200000, p: 1260 }] },
        { id: t + 22, url: "https://detail.1688.com/offer/7719.html", seller: "Anji Chairs", price: 1040, cur: "CNY", ship: 95, days: 14, rating: 4, chosen: true, history: [] }] },
      { id: t + 3, name: "Носки детские, набор 5 пар", qty: 10, weight: 0.16, target: 199, max: 70, note: "", tags: "детям", status: "ready", priority: 0, created: t - 86400000, photos: [], offers: [
        { id: t + 31, url: "https://detail.1688.com/offer/3310.html", seller: "Zhuji Socks", price: 52, cur: "CNY", ship: 3, days: 4, rating: 5, chosen: true, history: [{ at: t - 345600000, p: 58 }] },
        { id: t + 32, url: "https://mobile.yangkeduo.com/goods.html?goods_id=441", seller: "PDD Kids", price: 47, cur: "CNY", ship: 6, days: 6, rating: 3, history: [] }] },
      { id: t + 4, name: "Глазок для фотоаппарата 8 мм", qty: 2, weight: 0.2, target: 299, max: "", note: "Сравнить с Poizon", tags: "фото", status: "wishlist", priority: 0, created: t - 18000000, photos: [], offers: [
        { id: t + 41, url: "https://www.poizon.com/product/12991", seller: "Poizon Optics", price: 4.2, cur: "USD", ship: 2, days: 10, rating: 5, history: [] }] }
    ];
  }
  function persist() { save(CKEY, ITEMS); save(UKEY, UI); save(VKEY, VIEWS); }
  function snap() { var s = JSON.stringify({ b: load("cargo_boxes", []), c: ITEMS }); return function () { var d = JSON.parse(s); save("cargo_boxes", d.b); ITEMS = d.c; persist(); render(); say("Отменено"); }; }

  function calcItem(it) {
    var q = Math.max(1, parseInt(it.qty) || 1), rc = N(UI.rates.cny), w = N(it.weight) * q;
    var fee = N(UI.commission) / 100, cargoRate = N(UI.cargoRate);
    var list = (it.offers || []).map(function (o) {
      var goods = N(o.price) * rate(o.cur) * q;
      var china = N(o.ship) * rc * q;
      var cargo = w * cargoRate;
      var comm = (goods + china) * fee;
      var landed = goods + china + cargo + comm;
      var rev = N(it.target) * q;
      return { o: o, mp: mp(o.url), goods: goods, china: china, cargo: cargo, comm: comm, landed: landed, unit: landed / q, margin: rev - landed, pct: rev > 0 ? (rev - landed) / rev * 100 : 0, days: N(o.days), rating: N(o.rating) };
    }).filter(function (x) { return N(x.o.price) > 0; });
    var key = UI.metric === "unit" ? "unit" : UI.metric === "margin" ? "pct" : "landed";
    list.sort(function (a, b) { return key === "pct" ? b[key] - a[key] : a[key] - b[key]; });
    var best = list[0] || null, worst = list[list.length - 1] || null;
    var chosenId = null; (it.offers || []).forEach(function (o) { if (o.chosen) chosenId = o.id; });
    var chosen = list.find(function (x) { return x.o.id === chosenId; }) || best;
    var drop = 0;
    if (chosen && chosen.o.history && chosen.o.history.length) { var last = N(chosen.o.history[chosen.o.history.length - 1].p); if (last > 0) drop = (N(chosen.o.price) - last) / last * 100; }
    return { q: q, w: w, list: list, best: best, worst: worst, chosen: chosen, key: key,
      savings: best && worst && list.length > 1 ? Math.abs(worst.landed - best.landed) : 0,
      over: chosen && N(it.max) > 0 ? chosen.unit > N(it.max) : false, drop: drop };
  }
  function money(rub) { return UI.cur === "CNY" ? fmt(N(UI.rates.cny) ? rub / N(UI.rates.cny) : 0) + " ¥" : fmt(rub) + " ₽"; }
  function metricVal(x) { return UI.metric === "unit" ? x.unit : UI.metric === "margin" ? x.pct : x.landed; }
  function metricTxt(x) { return UI.metric === "margin" ? x.pct.toFixed(1) + " %" : money(metricVal(x)); }

  function tags() { var s = {}; ITEMS.forEach(function (i) { String(i.tags || "").split(",").forEach(function (t) { t = t.trim(); if (t) s[t] = 1; }); }); return Object.keys(s); }
  function dupUrls() { var m = {}, d = {}; ITEMS.forEach(function (i) { (i.offers || []).forEach(function (o) { var u = String(o.url || "").trim().replace(/[#?].*$/, ""); if (!u) return; if (m[u] && m[u] !== i.id) d[u] = 1; m[u] = i.id; }); }); return d; }
  function filtered() {
    var q = UI.q.toLowerCase().trim();
    var arr = ITEMS.filter(function (it) {
      if (UI.status !== "all" && it.status !== UI.status) return false;
      if (UI.tag !== "all" && String(it.tags || "").split(",").map(function (t) { return t.trim(); }).indexOf(UI.tag) < 0) return false;
      if (UI.mp !== "all") { var has = (it.offers || []).some(function (o) { return mp(o.url).k === UI.mp; }); if (UI.mp === "none" ? (it.offers || []).length > 0 : !has) return false; }
      if (!q) return true;
      var hay = (it.name || "") + " " + (it.note || "") + " " + (it.tags || "") + " " + (it.offers || []).map(function (o) { return (o.seller || "") + " " + (o.url || ""); }).join(" ");
      return hay.toLowerCase().indexOf(q) >= 0;
    });
    var s = UI.sort;
    arr.sort(function (a, b) {
      if ((b.priority || 0) !== (a.priority || 0)) return (b.priority || 0) - (a.priority || 0);
      if (s === "name") return (a.name || "").localeCompare(b.name || "", "ru");
      if (s === "cheap") { var ca = calcItem(a), cb = calcItem(b); return (ca.chosen ? ca.chosen.landed : 1e15) - (cb.chosen ? cb.chosen.landed : 1e15); }
      if (s === "margin") return calcItem(b).chosen.pct - calcItem(a).chosen.pct;
      if (s === "save") return calcItem(b).savings - calcItem(a).savings;
      if (s === "old") return a.created - b.created;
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
  + "#modeCart .ct-bar .grp input{width:68px}"
  + "#modeCart .ct-pipe{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:11px}"
  + "#modeCart .ct-pipe button{width:auto;margin:0;padding:7px 11px;font:600 11.5px/1 inherit;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);color:var(--text2);display:inline-flex;gap:6px;align-items:center;cursor:pointer}"
  + "#modeCart .ct-pipe button.on{background:var(--accent);color:#fff;border-color:var(--accent)}"
  + "#modeCart .ct-pipe b{font-variant-numeric:tabular-nums}"
  + "#modeCart .ct-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:9px;margin-bottom:11px}"
  + "#modeCart .ct-stat{background:var(--card);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:3px;padding:9px 11px}"
  + "#modeCart .ct-stat b{display:block;font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}"
  + "#modeCart .ct-stat span{font-size:10.5px;color:var(--text2)}"
  + "#modeCart .ct-stat.save{border-left-color:var(--brown)}#modeCart .ct-stat.save b{color:var(--brown)}"
  + "#modeCart .ct-stat.warn{border-left-color:var(--warn-border)}#modeCart .ct-stat.warn b{color:#8A6114}"
  + "#modeCart .ct-budget{height:6px;border-radius:3px;background:var(--item-bg);overflow:hidden;margin-top:6px}"
  + "#modeCart .ct-budget i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--brown))}"
  + "#modeCart .ct-sup{display:flex;gap:6px;overflow-x:auto;padding-bottom:5px;margin-bottom:10px;scrollbar-width:thin;scrollbar-color:var(--border) var(--item-bg)}"
  + "#modeCart .ct-sup::-webkit-scrollbar{height:7px}#modeCart .ct-sup::-webkit-scrollbar-track{background:var(--item-bg)}#modeCart .ct-sup::-webkit-scrollbar-thumb{background:var(--border);border-radius:3px}#modeCart .ct-sup::-webkit-scrollbar-thumb:hover{background:var(--accent)}"
  + "#modeCart .ct-sup button{flex:none;width:auto;margin:0;padding:6px 10px;font:600 11px/1.3 inherit;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);color:var(--text2);cursor:pointer;text-align:left}"
  + "#modeCart .ct-sup button:hover{border-color:var(--accent);color:var(--accent)}"
  + "#modeCart .ct-views,#modeCart .ct-quick,#modeCart .ct-bulk{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;align-items:center}"
  + "#modeCart .ct-quick input{margin:0;flex:1;min-width:120px;padding:8px 9px;font-size:12.5px}"
  + "#modeCart .ct-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);color:var(--text2);font:600 11.5px/1 inherit;cursor:pointer;width:auto;margin:0}"
  + "#modeCart .ct-chip.on{background:var(--accent);color:#fff;border-color:var(--accent)}"
  + "#modeCart .ct-bulk{background:var(--accent-soft);border:1px solid var(--accent);padding:8px 11px}"
  + "#modeCart .ct-bulk button{width:auto;margin:0;padding:6px 10px;font-size:11.5px}"
  + "#modeCart .ct-list{display:grid;gap:11px;grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}"
  + "#modeCart.compact .ct-list{grid-template-columns:repeat(auto-fill,minmax(268px,1fr))}"
  + "#modeCart .ct-card{background:var(--card);border:1px solid var(--border);border-left:3px solid var(--brown);border-radius:3px;padding:11px;position:relative;animation:ctIn .32s ease-out both}"
  + "@keyframes ctIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}"
  + "#modeCart .ct-card:hover{box-shadow:0 6px 18px rgba(60,55,40,.10)}"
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
  + "#modeCart .ct-badge.w{background:var(--warn-bg);color:#8A6114}"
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
    if (row) { var t = document.createElement("div"); t.className = "tab"; t.setAttribute("data-mode", "Cart"); t.innerHTML = ic("bag") + ' Корзина <span class="cnt" id="ctTabCnt">0</span>'; t.addEventListener("click", function () { switchMode("Cart"); }); row.appendChild(t); }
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
    var arr = filtered(), total = 0, save = 0, marg = 0, rev = 0, weight = 0;
    ITEMS.forEach(function (it) { var c = calcItem(it); if (c.chosen) { total += c.chosen.landed; marg += c.chosen.margin; rev += N(it.target) * c.q; weight += c.w; } save += c.savings; });
    var budget = N(UI.budget), pct = budget > 0 ? Math.min(100, total / budget * 100) : 0;
    var counts = {}; STAT.forEach(function (s) { counts[s[0]] = 0; }); ITEMS.forEach(function (i) { counts[i.status] = (counts[i.status] || 0) + 1; });
    var dups = dupUrls();
    var h = '<div class="ct-bar">'
      + '<input class="grow" id="ctQ" placeholder="Поиск: товар, заметка, продавец, ссылка…" value="' + esc(UI.q) + '">'
      + '<select id="ctMp">' + [["all", "Все площадки"], ["taobao", "Taobao/Tmall"], ["1688", "1688"], ["poizon", "Poizon"], ["pdd", "Pinduoduo"], ["jd", "JD"], ["ali", "AliExpress"], ["other", "Другие"], ["none", "Без предложений"]].map(function (o) { return '<option value="' + o[0] + '"' + (UI.mp === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + '<select id="ctTag"><option value="all">Все теги</option>' + tags().map(function (t) { return '<option' + (UI.tag === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select>"
      + '<select id="ctSort">' + [["new", "Сначала новые"], ["old", "Сначала старые"], ["cheap", "Дешевле сначала"], ["margin", "Больше маржа"], ["save", "Больше экономия"], ["name", "По названию"]].map(function (o) { return '<option value="' + o[0] + '"' + (UI.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + '<select id="ctMetric" title="По чему сравнивать предложения">' + [["landed", "Сравнивать: себестоимость"], ["unit", "Сравнивать: ₽ за штуку"], ["margin", "Сравнивать: маржа %"]].map(function (o) { return '<option value="' + o[0] + '"' + (UI.metric === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + '<span class="grp"><label>¥</label><input id="ctRc" type="number" step="0.01" value="' + esc(UI.rates.cny) + '"><label>$</label><input id="ctRu" type="number" step="0.01" value="' + esc(UI.rates.usd) + '"><label>₮</label><input id="ctRt" type="number" step="0.01" value="' + esc(UI.rates.usdt) + '"></span>'
      + '<span class="grp"><label>комиссия %</label><input id="ctFee" type="number" step="0.1" value="' + esc(UI.commission) + '"><label>карго ₽/кг</label><input id="ctCargo" type="number" step="1" value="' + esc(UI.cargoRate) + '"></span>'
      + '<select id="ctCur"><option value="RUB"' + (UI.cur === "RUB" ? " selected" : "") + ">₽</option><option value="CNY"' + (UI.cur === "CNY" ? " selected" : "") + ">¥</option></select>"
      + '<button class="ct-chip' + (UI.savings ? " on" : "") + '" data-ct="savings">' + ic("trend") + " Экономия</button>"
      + '<button class="ct-chip' + (UI.compact ? " on" : "") + '" data-ct="compact">' + ic("table") + " Компактно</button>"
      + '<button class="ct-chip" data-ct="req">' + ic("clip") + " Заявка выкупщику</button>"
      + '<button class="ct-chip" data-ct="print">' + ic("print") + " Печать</button>"
      + '<button class="ct-chip" data-ct="csv">' + ic("down") + " CSV</button>"
      + '<button class="ct-chip" data-ct="json">' + ic("save") + " Копия</button>"
      + '<button class="ct-chip" data-ct="import">' + ic("up") + " Загрузить</button>"
      + '<button class="btn-small" data-ct="add">' + ic("plus") + " Товар</button></div>";
    h += '<div class="ct-pipe">' + STAT.map(function (s) { return '<button class="' + (UI.status === s[0] ? "on" : "") + '" data-ct="pipe" data-s="' + s[0] + '">' + s[1] + " <b>" + (counts[s[0]] || 0) + "</b></button>"; }).join("") + '<button class="' + (UI.status === "all" ? "on" : "") + '" data-ct="pipe" data-s="all">Все <b>' + ITEMS.length + "</b></button></div>";
    h += '<div class="ct-stats">'
      + '<div class="ct-stat"><b>' + money(total) + "</b><span>себестоимость корзины</span>" + (budget > 0 ? '<div class="ct-budget"><i style="width:' + pct.toFixed(1) + '%"></i></div><span>бюджет ' + money(budget) + " · " + pct.toFixed(0) + "%</span>" : "") + "</div>"
      + '<div class="ct-stat save"><b>' + money(save) + "</b><span>выгода от сравнения</span></div>"
      + '<div class="ct-stat"><b>' + (rev > 0 ? (marg / rev * 100).toFixed(1) + " %" : "—") + "</b><span>маржа при планах продаж</span></div>"
      + '<div class="ct-stat"><b>' + weight.toFixed(2) + " кг</b><span>вес корзины</span></div>"
      + '<div class="ct-stat warn"><b><input id="ctBudget" type="number" step="1" value="' + esc(UI.budget) + '" placeholder="—" style="width:100%;margin:0;padding:4px 6px;font-size:15px;font-weight:800;color:#8A6114"></b><span>бюджет плана, ₽</span></div></div>';
    var sup = {};
    ITEMS.forEach(function (it) { var c = calcItem(it); if (!c.chosen) return; var k = c.chosen.o.seller || c.chosen.mp.n; sup[k] = sup[k] || { n: 0, y: 0, r: 0 }; sup[k].n++; sup[k].y += N(c.chosen.o.price) * c.q; sup[k].r += c.chosen.landed; });
    var supKeys = Object.keys(sup);
    if (supKeys.length) h += '<div class="ct-sup">' + supKeys.map(function (k) { return '<button data-ct="sup" data-s="' + esc(k) + '">' + esc(k) + "<br><span style='color:var(--text3)'>" + sup[k].n + " поз · " + fmt(sup[k].y) + " ¥ · " + money(sup[k].r) + "</span></button>"; }).join("") + "</div>";
    h += '<div class="ct-views"><span class="ct-chip" style="cursor:default">' + ic("filter") + " Виды:</span><button class='ct-chip" + (!UI.view ? " on" : "") + "' data-ct='view-all'>Все</button>"
      + VIEWS.map(function (v) { return '<button class="ct-chip' + (UI.view === v.name ? " on" : "") + '" data-ct="view" data-id="' + v.id + '">' + esc(v.name) + ' <span data-ct="view-del" data-id="' + v.id + '" style="opacity:.6">' + ic("x") + "</span></button>"; }).join("")
      + '<button class="ct-chip" data-ct="view-save">' + ic("plus") + " Сохранить вид</button>"
      + (Object.keys(dups).length ? '<button class="ct-chip" data-ct="merge" style="border-color:var(--warn-border);color:#8A6114">' + ic("alert") + " Дублей ссылок: " + Object.keys(dups).length + " — объединить</button>" : "") + "</div>";
    h += '<div class="ct-quick"><input id="ctQUrl" placeholder="Ссылка на товар (Taobao, 1688, Poizon…)"><input id="ctQName" placeholder="Название" style="max-width:190px"><input id="ctQPrice" type="number" step="0.01" placeholder="Цена ¥" style="max-width:104px"><button class="btn-small" data-ct="quick">' + ic("plus") + " Быстро добавить</button></div>";
    if (SEL.length) h += '<div class="ct-bulk"><b>Выбрано: ' + SEL.length + '</b><button data-ct="bulk-transfer">' + ic("box") + " Оформить в коробку</button><button class='btn-secondary' data-ct='bulk-status'>" + ic("flag") + " Статус</button><button class='btn-secondary' data-ct='bulk-copy'>" + ic("copy") + " Дублировать</button><button class='btn-danger' data-ct='bulk-del'>" + ic("trash") + " Удалить</button><button class='btn-secondary' data-ct='sel-none'>Снять</button></div>";
    if (!arr.length) h += '<div class="card"><div class="ct-empty">' + ic("bag").replace('class="ic"', 'class="ic big"') + "<p style='font-weight:600;color:var(--text2)'>Ничего не найдено</p><p style='font-size:12px'>Добавь товар и несколько ссылок с ценами — корзина сравнит их по полной себестоимости и перенесёт лучший вариант в коробку.</p><button data-ct='add'>" + ic("plus") + " Добавить товар</button></div></div>";
    else h += '<div class="ct-list" id="ctList">' + arr.map(function (it, i) { return card(it, i, dups); }).join("") + "</div>";
    host.innerHTML = h; tabCount(); bindBar();
  }
  function card(it, idx, dups) {
    var c = calcItem(it), sel = SEL.indexOf(it.id) >= 0;
    var maxV = 0; c.list.forEach(function (x) { maxV = Math.max(maxV, Math.abs(metricVal(x))); });
    var hasDup = (it.offers || []).some(function (o) { return dups[String(o.url || "").trim().replace(/[#?].*$/, "")]; });
    var ch = c.chosen;
    var h = '<article class="ct-card' + (sel ? " sel" : "") + (it.priority ? " pin" : "") + '" data-card="' + it.id + '" style="animation-delay:' + Math.min(idx * 35, 350) + 'ms">'
      + '<div class="ct-head"><span class="ct-grip" data-grip="' + it.id + '" title="Перетащи">' + ic("grip") + "</span>"
      + '<input type="checkbox" data-sel="' + it.id + '"' + (sel ? " checked" : "") + ' style="width:16px;height:16px;margin:2px 0 0;accent-color:var(--accent)">'
      + (it.photos && it.photos[0] ? '<img class="ct-thumb" src="' + it.photos[0] + '" alt="">' : "")
      + '<span class="ct-title" data-open="' + it.id + '">' + esc(it.name || "Без названия") + "</span>"
      + '<button class="ct-chip" data-pin="' + it.id + '" title="Закрепить сверху" style="padding:3px 6px">' + ic("star") + "</button>"
      + '<div class="dd-wrap"><button class="dot-btn" data-menu="' + it.id + '">⋮</button><div class="dropdown" id="ctm-' + it.id + '"></div></div></div>'
      + '<div class="ct-meta"><span class="ct-badge ' + (it.status === "ready" || it.status === "received" ? "g" : it.status === "ordered" || it.status === "transit" ? "b" : "n") + '">' + statName(it.status) + "</span>"
      + "<span>" + c.q + " шт · " + c.w.toFixed(2) + " кг</span>"
      + (it.tags ? '<span class="ct-badge n">' + esc(it.tags) + "</span>" : "")
      + (c.over ? '<span class="ct-badge d">' + ic("alert") + " дороже плана</span>" : "")
      + (hasDup ? '<span class="ct-badge w">' + ic("alert") + " дубль ссылки</span>" : "")
      + (c.drop < -0.5 ? '<span class="ct-badge g">' + ic("trend") + " цена ↓ " + Math.abs(c.drop).toFixed(0) + "%</span>" : c.drop > 0.5 ? '<span class="ct-badge d">цена ↑ ' + c.drop.toFixed(0) + "%</span>" : "")
      + (UI.savings && c.savings > 0 ? '<span class="ct-badge b">' + ic("coins") + " выгода " + money(c.savings) + "</span>" : "") + "</div>";
    if (ch) {
      var seg = [["goods", "var(--accent)", "Товар"], ["china", "var(--brown)", "Китай"], ["cargo", "#3C6B8A", "Карго"], ["comm", "var(--warn-border)", "Комиссия"]];
      var sum = ch.landed || 1;
      h += '<div class="ct-stack">' + seg.map(function (s) { return '<i style="width:' + (ch[s[0]] / sum * 100).toFixed(2) + "%;background:" + s[1] + '" title="' + s[2] + " " + fmt(ch[s[0]]) + ' ₽"></i>'; }).join("") + "</div>"
        + '<div class="ct-legend">' + seg.filter(function (s) { return ch[s[0]] > 0; }).map(function (s) { return "<span><i style='background:" + s[1] + "'></i>" + s[2] + " " + fmt(ch[s[0]]) + "</span>"; }).join("") + "</div>";
    }
    if (!c.list.length) h += '<div class="ct-meta" style="color:var(--text3)">Нет предложений с ценой — открой товар и добавь ссылки.</div>';
    else h += '<div class="ct-offers">' + c.list.map(function (x) {
      var isBest = c.best && x.o.id === c.best.o.id, isCh = ch && x.o.id === ch.o.id;
      var w = maxV > 0 ? Math.abs(metricVal(x)) / maxV * 100 : 0;
      return '<div class="ct-offer' + (isBest ? " best" : "") + (isCh ? " chosen" : "") + '" data-pick="' + it.id + '" data-off="' + x.o.id + '">'
        + '<span class="bar" style="width:' + w.toFixed(1) + "%;background:" + x.mp.c + '"></span>'
        + '<span class="ct-mp" style="background:' + x.mp.c + '">' + x.mp.l + "</span>"
        + '<span class="ct-on"><b>' + esc(x.o.seller || x.mp.n) + "</b><span>" + fmt(N(x.o.price)) + " " + (x.o.cur === "CNY" ? "¥" : x.o.cur === "USD" ? "$" : x.o.cur === "USDT" ? "₮" : "₽") + "/шт · дост. " + fmt(N(x.o.ship)) + " ¥" + (x.days ? " · " + x.days + " дн" : "") + (x.rating ? " · ★" + x.rating : "") + "</span></span>"
        + '<span class="ct-op">' + metricTxt(x) + (isBest ? " ★" : "") + "</span></div>";
    }).join("") + "</div>";
    h += '<div class="ct-total"><span>' + (ch ? esc(ch.o.seller || ch.mp.n) + " · " + money(ch.unit) + "/шт" : "—") + '</span><b>' + (ch ? money(ch.landed) : "—") + "</b></div>"
      + (ch && N(it.target) > 0 ? '<div class="ct-meta" style="margin-top:5px"><span class="ct-badge ' + (ch.margin >= 0 ? "g" : "d") + '">' + ic("trend") + " маржа " + money(ch.margin) + " · " + ch.pct.toFixed(1) + "%</span></div>" : "")
      + '<div class="ct-acts"><button class="btn-secondary" data-open="' + it.id + '">' + ic("pencil") + " Править</button><button class='btn-secondary' data-transfer='" + it.id + "'>" + ic("box") + " В коробку</button><button class='btn-secondary' data-next='" + it.id + "'>" + ic("cr") + " Дальше по статусу</button></div></article>";
    return h;
  }
  function bindBar() {
    var q = document.getElementById("ctQ");
    if (q) q.oninput = function () { UI.q = this.value; persist(); render(); var n = document.getElementById("ctQ"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    [["ctMp", "mp"], ["ctTag", "tag"], ["ctSort", "sort"], ["ctCur", "cur"], ["ctMetric", "metric"]].forEach(function (p) { var e = document.getElementById(p[0]); if (e) e.onchange = function () { UI[p[1]] = this.value; UI.view = ""; persist(); render(); }; });
    [["ctRc", "cny"], ["ctRu", "usd"], ["ctRt", "usdt"]].forEach(function (p) { var e = document.getElementById(p[0]); if (e) e.oninput = function () { UI.rates[p[1]] = this.value; persist(); render(); var n = document.getElementById(p[0]); if (n) n.focus(); }; });
    [["ctFee", "commission"], ["ctCargo", "cargoRate"], ["ctBudget", "budget"]].forEach(function (p) { var e = document.getElementById(p[0]); if (e) e.oninput = function () { UI[p[1]] = this.value; persist(); render(); var n = document.getElementById(p[0]); if (n) n.focus(); }; });
  }

  function openDrawer(id) {
    var it = ITEMS.find(function (x) { return x.id === id; });
    if (!it) { it = { id: uid(), name: "", qty: 1, weight: "", target: "", max: "", note: "", tags: "", status: "wishlist", priority: 0, created: Date.now(), photos: [], offers: [] }; ITEMS.unshift(it); persist(); }
    DRAWER = it.id;
    var dr = document.getElementById("ctDrawer");
    dr.innerHTML = '<div class="hd">' + ic("bag") + "<h3>" + esc(it.name || "Новый товар") + '</h3><button class="btn-secondary btn-small" data-ct="close">' + ic("x") + "</button></div>"
      + '<div class="bd"><label>Название</label><input data-f="name" value="' + esc(it.name) + '">'
      + '<div class="g2"><div><label>Количество, шт</label><input type="number" min="1" data-f="qty" value="' + esc(it.qty) + '"></div><div><label>Вес за шт, кг</label><input type="number" step="0.001" data-f="weight" value="' + esc(it.weight) + '"></div>'
      + '<div><label>Продажа за шт, ₽</label><input type="number" step="0.01" data-f="target" value="' + esc(it.target) + '"></div><div><label>План цены за шт, ₽</label><input type="number" step="0.01" data-f="max" value="' + esc(it.max) + '"></div>'
      + '<div><label>Статус</label><select data-f="status">' + STAT.map(function (s) { return '<option value="' + s[0] + '"' + (it.status === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + '</select></div><div><label>Теги через запятую</label><input data-f="tags" value="' + esc(it.tags) + '"></div></div>'
      + '<label style="margin-top:8px">Заметка</label><textarea data-f="note">' + esc(it.note) + "</textarea>"
      + '<label style="margin-top:8px">Фото</label><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">'
      + (it.photos || []).map(function (p, i) { return '<span style="position:relative;width:52px;height:52px"><img src="' + p + '" style="width:52px;height:52px;object-fit:cover;border-radius:3px;border:1px solid var(--border)"><button class="btn-danger btn-tiny" data-phdel="' + i + '" style="position:absolute;top:1px;right:1px;width:16px;height:16px;padding:0;border-radius:50%">' + ic("x") + "</button></span>"; }).join("")
      + '<button class="add-photo-btn" data-ct="photo" style="width:52px;height:52px">' + ic("cam") + "</button></div>"
      + '<div class="spread" style="margin:10px 0 6px"><label style="margin:0">' + ic("link") + ' Предложения</label><button class="btn-secondary btn-small" data-ct="off-add">' + ic("plus") + " Ссылка</button></div>"
      + '<div id="ctOffs"></div><div id="ctSum"></div>'
      + '<div class="ct-acts" style="margin-top:12px"><button data-ct="transfer-one">' + ic("box") + " В коробку</button><button class='btn-secondary' data-ct='dup'>" + ic("copy") + " Дублировать</button><button class='btn-danger' data-ct='del'>" + ic("trash") + " Удалить</button></div></div>";
    dr.classList.add("on"); document.getElementById("ctScrim").classList.add("on");
    renderOffers(); renderSum();
    dr.querySelectorAll("[data-f]").forEach(function (inp) {
      inp.oninput = inp.onchange = function () {
        var f = this.dataset.f, v = this.value;
        if (f === "qty") v = Math.max(1, parseInt(v) || 1);
        it[f] = v; persist(); render(); renderSum();
        var t = dr.querySelector(".hd h3"); if (t && f === "name") t.textContent = v || "Новый товар";
      };
    });
    dr.querySelectorAll("[data-phdel]").forEach(function (b) { b.onclick = function () { it.photos.splice(+this.dataset.phdel, 1); persist(); openDrawer(it.id); render(); }; });
  }
  function renderOffers() {
    var it = ITEMS.find(function (x) { return x.id === DRAWER; }); if (!it) return;
    var c = calcItem(it), host = document.getElementById("ctOffs"); if (!host) return;
    host.innerHTML = (it.offers || []).map(function (o) {
      var m = mp(o.url), isBest = c.best && c.best.o.id === o.id, hist = (o.history || []).slice(-10), spark = "";
      if (hist.length > 1) {
        var mn = Math.min.apply(null, hist.map(function (h) { return h.p; })), mx = Math.max.apply(null, hist.map(function (h) { return h.p; }));
        var pts = hist.map(function (h, i) { return (i / (hist.length - 1) * 100).toFixed(1) + "," + (mx === mn ? 10 : 18 - (h.p - mn) / (mx - mn) * 16).toFixed(1); }).join(" ");
        spark = '<svg viewBox="0 0 100 20" width="100%" height="22" preserveAspectRatio="none" style="display:block;margin-top:5px"><polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="1.6"/></svg>';
      }
      return '<div class="off' + (isBest ? " best" : "") + '" data-off="' + o.id + '">'
        + '<div class="row"><span class="ct-mp" style="background:' + m.c + ';width:24px;height:24px;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:800 11px/1 inherit">' + m.l + '</span><input data-of="url" value="' + esc(o.url) + '" placeholder="Ссылка" style="flex:1;min-width:140px">'
        + (o.url ? '<button class="btn-info btn-tiny" data-ofopen="' + o.id + '">' + ic("ext") + "</button>" : "") + '<button class="btn-danger btn-tiny" data-ofdel="' + o.id + '">' + ic("x") + "</button></div>"
        + '<div class="row"><input data-of="seller" value="' + esc(o.seller) + '" placeholder="Продавец" style="flex:1;min-width:120px"><input type="number" step="0.01" data-of="price" value="' + esc(o.price) + '" placeholder="Цена/шт" style="width:92px"><select data-of="cur" style="width:70px">' + ["CNY", "USD", "USDT", "RUB"].map(function (x) { return "<option" + (o.cur === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div>"
        + '<div class="row"><input type="number" step="0.01" data-of="ship" value="' + esc(o.ship) + '" placeholder="Дост. ¥/шт" style="width:100px"><input type="number" step="1" data-of="days" value="' + esc(o.days) + '" placeholder="Срок, дн" style="width:92px"><select data-of="rating" style="width:96px"><option value="">Рейтинг</option>' + [5, 4, 3, 2, 1].map(function (r) { return '<option value="' + r + '"' + (N(o.rating) === r ? " selected" : "") + ">★ " + r + "</option>"; }).join("") + "</select>"
        + '<label style="margin:0;font-size:11.5px;display:flex;gap:6px;align-items:center;cursor:pointer"><input type="radio" name="ctChosen" data-ofchoose="' + o.id + '"' + (o.chosen ? " checked" : "") + ' style="width:15px;height:15px;margin:0;accent-color:var(--accent)"> брать</label>' + (isBest ? '<span class="ct-badge g">★ лучший</span>' : "") + "</div>" + spark + "</div>";
    }).join("") || '<p class="hint">Добавь ссылку с ценой — появится сравнение.</p>';
    host.querySelectorAll("[data-of]").forEach(function (inp) {
      inp.oninput = inp.onchange = function () {
        var row = this.closest("[data-off]"), o = it.offers.find(function (x) { return String(x.id) === row.dataset.off; });
        var f = this.dataset.of, old = o[f]; o[f] = this.value;
        if (f === "price" && N(old) !== N(this.value) && N(old) > 0) o.history = (o.history || []).concat([{ at: Date.now(), p: N(old) }]).slice(-12);
        persist(); render(); renderSum();
        if (f === "url") { var chip = row.querySelector(".ct-mp"), m = mp(o.url); chip.style.background = m.c; chip.textContent = m.l; }
      };
    });
    host.querySelectorAll("[data-ofdel]").forEach(function (b) { b.onclick = function () { var id = this.dataset.ofdel; it.offers = it.offers.filter(function (x) { return String(x.id) !== id; }); persist(); renderOffers(); renderSum(); render(); }; });
    host.querySelectorAll("[data-ofopen]").forEach(function (b) { b.onclick = function () { var id = this.dataset.ofopen, o = it.offers.find(function (x) { return String(x.id) === id; }); if (o && o.url) window.open(o.url, "_blank"); }; });
    host.querySelectorAll("[data-ofchoose]").forEach(function (r) { r.onchange = function () { var id = this.dataset.ofchoose; it.offers.forEach(function (x) { x.chosen = String(x.id) === id; }); persist(); renderOffers(); renderSum(); render(); }; });
  }
  function renderSum() {
    var it = ITEMS.find(function (x) { return x.id === DRAWER; }); if (!it) return;
    var c = calcItem(it), host = document.getElementById("ctSum"); if (!host) return;
    var ch = c.chosen;
    host.innerHTML = ch ? '<div class="ct-total" style="border-top:1px dashed var(--border);padding-top:8px;margin-top:6px"><span>Себестоимость партии</span><b>' + money(ch.landed) + "</b></div>"
      + '<div class="ct-legend" style="margin-top:6px"><span>товар ' + fmt(ch.goods) + "</span><span>Китай " + fmt(ch.china) + "</span><span>карго " + fmt(ch.cargo) + "</span><span>комиссия " + fmt(ch.comm) + "</span></div>"
      + '<div class="ct-meta" style="margin-top:6px"><span class="ct-badge n">' + money(ch.unit) + " /шт</span>" + (N(it.target) > 0 ? '<span class="ct-badge ' + (ch.margin >= 0 ? "g" : "d") + '">маржа ' + money(ch.margin) + " · " + ch.pct.toFixed(1) + "%</span>" : "") + (c.savings > 0 ? '<span class="ct-badge b">выгода ' + money(c.savings) + "</span>" : "") + (c.over ? '<span class="ct-badge d">дороже плана</span>' : "") + "</div>" : "";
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
    md.innerHTML = '<div class="mb"><div class="spread" style="margin-bottom:10px"><h3 style="margin:0;color:var(--accent);display:flex;gap:8px;align-items:center">' + ic("box") + " Оформить в коробку</h3><button class='btn-secondary btn-small' data-ct='close'>" + ic("x") + "</button></div>"
      + (ok.length < list.length ? '<p class="hint" style="color:var(--danger)">Без цены будут пропущены: ' + (list.length - ok.length) + "</p>" : "")
      + '<div class="row"><label style="margin:0;min-width:78px">Коробка</label><select id="ctTBox" style="flex:1"><option value="new">＋ Новая коробка</option>' + boxes.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name || "Коробка") + "</option>"; }).join("") + "</select></div>"
      + '<div class="row" id="ctNewBoxRow"><label style="margin:0;min-width:78px">Название</label><input id="ctTName" placeholder="Заказ ' + new Date().toLocaleDateString("ru-RU") + '" style="flex:1"></div>'
      + '<div class="row"><label style="margin:0;min-width:78px">Трек</label><select id="ctTTrack" style="flex:1"><option value="new">＋ Новый трек</option></select></div>'
      + '<div class="row"><label style="margin:0;min-width:78px">Номер трека</label><input id="ctTCode" placeholder="необязательно" style="flex:1"></div>'
      + '<label style="display:flex;gap:7px;align-items:center;font-size:12.5px;margin:6px 0"><input type="checkbox" id="ctTRemove"' + (UI.removeAfter ? " checked" : "") + ' style="width:16px;height:16px;margin:0;accent-color:var(--accent)"> убрать позиции из корзины после переноса</label>'
      + '<label style="display:flex;gap:7px;align-items:center;font-size:12.5px;margin:6px 0"><input type="checkbox" id="ctTWrite"' + (UI.writeBox ? " checked" : "") + ' style="width:16px;height:16px;margin:0;accent-color:var(--accent)"> записать в коробку курсы и комиссию из корзины</label>'
      + '<div class="ct-total" style="margin:9px 0"><span>Позиций: ' + ok.length + " · вес " + kg.toFixed(2) + " кг · Китай " + fmt(ship) + ' ¥</span><b>' + money(sum) + "</b></div>"
      + '<button class="block" data-ct="transfer-do" data-ids="' + ids.join(",") + '">' + ic("check") + " Перенести в коробку</button></div>";
    md.classList.add("on"); document.getElementById("ctScrim").classList.add("on");
    var bs = document.getElementById("ctTBox");
    function sync() {
      document.getElementById("ctNewBoxRow").style.display = bs.value === "new" ? "flex" : "none";
      var box = boxes.find(function (b) { return String(b.id) === bs.value; });
      document.getElementById("ctTTrack").innerHTML = '<option value="new">＋ Новый трек</option>' + ((box && box.tracks) || []).map(function (t, i) { return '<option value="' + t.id + '">' + esc(t.trackCode || "Трек " + (i + 1)) + "</option>"; }).join("");
    }
    bs.onchange = sync; sync();
  }
  function doTransfer(ids) {
    var list = ITEMS.filter(function (i) { return ids.indexOf(i.id) >= 0 && calcItem(i).chosen; });
    if (!list.length) { say("Нет позиций с ценой"); return; }
    var undo = snap(), boxes = load("cargo_boxes", []) || [];
    var bs = document.getElementById("ctTBox"), boxId = bs.value, box;
    if (boxId === "new") {
      box = { id: uid(), name: document.getElementById("ctTName").value || "Заказ " + new Date().toLocaleDateString("ru-RU"), schema: 4, cargoId: null, cellCode: "", tariff: null, status: "paid", date: new Date().toISOString().slice(0, 10), arrival: "", rateCNY: UI.rates.cny, rateUSDT: UI.rates.usdt, rateUSD: UI.rates.usd, totalWeight: "", tracksCount: "", commission: "", densityThreshold: "", tariffM3: "", tariffM3Cur: "USD", cargoTotal: "", cargoTotalCur: "CNY", cargoDel: "", cargoDelCur: "CNY", cargoPack: "", cargoPackCur: "CNY", cargoIns: "", cargoInsCur: "CNY", cargoTrans: "", cargoTransCur: "CNY", cargoOther: "", cargoOtherCur: "CNY", deliveryTK: "", currencyTK: "RUB", deliveryExtra: "", currencyExtra: "RUB", showDims: false, showCommission: false, infoCollapsed: false, tracks: [] };
      boxes.unshift(box); boxId = box.id;
    } else box = boxes.find(function (b) { return String(b.id) === boxId; });
    if (!box) { say("Коробка не найдена"); return; }
    if (document.getElementById("ctTWrite").checked) { box.rateCNY = UI.rates.cny; box.rateUSD = UI.rates.usd; box.rateUSDT = UI.rates.usdt; if (!N(box.commission)) box.commission = UI.commission; }
    box.tracks = box.tracks || [];
    var tId = document.getElementById("ctTTrack").value, track = tId === "new" ? null : box.tracks.find(function (t) { return String(t.id) === tId; });
    if (!track) { track = { id: uid(), trackCode: document.getElementById("ctTCode").value || "", weight: "", chinaDelivery: "", length: "", width: "", height: "", items: [] }; box.tracks.push(track); }
    track.items = track.items || [];
    var shipSum = 0, wSum = 0, moved = 0;
    list.forEach(function (it) {
      var c = calcItem(it), o = c.chosen.o, q = c.q;
      var priceY = N(o.price) * rate(o.cur) / (N(UI.rates.cny) || 1), priceR = N(o.price) * rate(o.cur);
      track.items.push({ id: uid(), name: it.name || "Товар", marketplaceUrl: o.url || "", priceCNY: String(r2(priceY * q)), priceRUB: String(r2(priceR * q)), qty: String(q), weightTotal: String(r2(N(it.weight) * q)), customRate: "", targetPrice: String(it.target || ""), note: (it.note || "") + (o.seller ? (it.note ? " | " : "") + o.seller : ""), defect: false, photos: (it.photos || []).slice() });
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
    ITEMS.forEach(function (it) { var c = calcItem(it); if (!c.chosen) return; var k = c.chosen.o.seller || c.chosen.mp.n; (groups[k] = groups[k] || []).push({ it: it, c: c }); });
    var t = "ЗАЯВКА НА ВЫКУП · " + new Date().toLocaleDateString("ru-RU") + "\nКурс ¥ = " + UI.rates.cny + " ₽ · комиссия " + UI.commission + "%\n\n";
    Object.keys(groups).forEach(function (k) {
      t += "— " + k + " —\n";
      groups[k].forEach(function (g) { t += g.it.name + " ×" + g.c.q + " шт · " + fmt(N(g.c.chosen.o.price)) + " " + g.c.chosen.o.cur + "/шт · дост. по Китаю " + fmt(N(g.c.chosen.o.ship)) + " ¥/шт\n  " + (g.c.chosen.o.url || "ссылка не указана") + "\n"; });
      t += "\n";
    });
    return t;
  }
  function printReq() {
    var groups = {};
    ITEMS.forEach(function (it) { var c = calcItem(it); if (!c.chosen) return; var k = c.chosen.o.seller || c.chosen.mp.n; (groups[k] = groups[k] || []).push({ it: it, c: c }); });
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Заявка на выкуп</title><style>@page{size:A4;margin:14mm}body{font:12px/1.5 Arial}h1{font-size:17px;margin:0 0 4px}h2{font-size:13px;margin:14px 0 5px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #999;padding:5px 6px;text-align:left}td.n{text-align:right}a{color:#000;word-break:break-all}</style></head><body><h1>Заявка на выкуп</h1><div>' + new Date().toLocaleDateString("ru-RU") + " · курс ¥ " + UI.rates.cny + " ₽ · комиссия " + UI.commission + "%</div>";
    Object.keys(groups).forEach(function (k) {
      h += "<h2>" + esc(k) + "</h2><table><tr><th>Товар</th><th class=n>Кол-во</th><th class=n>Цена/шт</th><th class=n>Дост. ¥/шт</th><th>Ссылка</th></tr>";
      groups[k].forEach(function (g) { h += "<tr><td>" + esc(g.it.name) + "</td><td class=n>" + g.c.q + "</td><td class=n>" + fmt(N(g.c.chosen.o.price)) + " " + g.c.chosen.o.cur + "</td><td class=n>" + fmt(N(g.c.chosen.o.ship)) + "</td><td><a href='" + esc(g.c.chosen.o.url) + "'>" + esc(g.c.chosen.o.url) + "</a></td></tr>"; });
      h += "</table>";
    });
    h += "</body></html>";
    var w = window.open("", "_blank"); if (!w) { say("Разреши всплывающие окна"); return; }
    w.document.write(h); w.document.close(); setTimeout(function () { w.print(); }, 350);
  }
  function csv() {
    var rows = [["Товар", "Кол-во", "Вес/шт", "Статус", "Площадка", "Продавец", "Цена/шт", "Валюта", "Дост ¥/шт", "Срок дн", "Рейтинг", "Товар ₽", "Китай ₽", "Карго ₽", "Комиссия ₽", "Себестоимость ₽", "₽/шт", "Маржа ₽", "Маржа %", "Лучший", "Ссылка"]];
    ITEMS.forEach(function (it) { var c = calcItem(it); if (!c.list.length) rows.push([it.name, it.qty, it.weight, statName(it.status)]); c.list.forEach(function (x) { rows.push([it.name, c.q, it.weight, statName(it.status), x.mp.n, x.o.seller || "", x.o.price, x.o.cur, x.o.ship || 0, x.o.days || "", x.o.rating || "", r2(x.goods), r2(x.china), r2(x.cargo), r2(x.comm), r2(x.landed), r2(x.unit), r2(x.margin), x.pct.toFixed(1), c.best && x.o.id === c.best.o.id ? "да" : "", x.o.url || ""]); }); });
    dl("cart-" + new Date().toISOString().slice(0, 10) + ".csv", "\uFEFF" + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n"), "text/csv;charset=utf-8");
  }
  function dl(name, text, mime) { var b = new Blob([text], { type: mime }), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1200); say("Файл скачан: " + name); }
  function mergeDups() {
    var dups = dupUrls(); if (!Object.keys(dups).length) { say("Дублей нет"); return; }
    var undo = snap(), byUrl = {}, removed = 0;
    ITEMS.slice().forEach(function (it) {
      (it.offers || []).forEach(function (o) {
        var u = String(o.url || "").trim().replace(/[#?].*$/, ""); if (!u || !dups[u]) return;
        if (!byUrl[u]) { byUrl[u] = { it: it, o: o }; return; }
        var host = byUrl[u].it;
        if (host.id === it.id) return;
        host.offers.push(Object.assign({}, o, { id: uid(), chosen: false }));
        it.offers = it.offers.filter(function (x) { return x.id !== o.id; });
        if (!it.offers.length) { ITEMS = ITEMS.filter(function (x) { return x.id !== it.id; }); removed++; }
      });
    });
    persist(); render(); say("Дубли объединены, пустых позиций удалено: " + removed, undo);
  }
  function photoSheet() {
    var old = document.getElementById("ctSheet"); if (old) old.remove();
    var sh = document.createElement("div"); sh.id = "ctSheet";
    sh.innerHTML = '<div class="bk" data-ps="x"></div><div class="pn"><button data-ps="cam">' + ic("cam") + " Сфотографировать</button><button class='btn-secondary' data-ps='gal'>" + ic("img") + " Выбрать из галереи</button><button class='btn-secondary' data-ps='x'>Отмена</button></div>";
    document.body.appendChild(sh);
    sh.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ps]"); if (!b) return;
      var v = b.dataset.ps; sh.remove(); if (v === "x") return;
      var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
      if (v === "cam") inp.setAttribute("capture", "environment"); else inp.multiple = true;
      inp.style.cssText = "position:fixed;left:-9999px"; document.body.appendChild(inp);
      inp.onchange = function () {
        var it = ITEMS.find(function (x) { return x.id === DRAWER; }); if (!it) { inp.remove(); return; }
        var files = Array.prototype.slice.call(inp.files || []), left = files.length;
        files.forEach(function (f) { var done = function (src) { it.photos = (it.photos || []).concat([src]); if (--left === 0) { persist(); openDrawer(it.id); render(); } }; if (typeof compressImage === "function") compressImage(f, done); else { var r = new FileReader(); r.onload = function (ev) { done(ev.target.result); }; r.readAsDataURL(f); } });
        inp.remove();
      };
      inp.click();
    });
  }

  document.addEventListener("click", function (e) {
    var pick = e.target.closest("[data-pick]");
    if (pick) { var it0 = ITEMS.find(function (x) { return String(x.id) === pick.dataset.pick; }); if (it0) { it0.offers.forEach(function (o) { o.chosen = String(o.id) === pick.dataset.off; }); persist(); render(); var el = document.querySelector('[data-pick="' + it0.id + '"][data-off="' + pick.dataset.off + '"]'); if (el) el.classList.add("pulse"); say("Предложение выбрано"); } return; }
    var menu = e.target.closest("[data-menu]");
    if (menu) {
      e.stopPropagation();
      var dd = document.getElementById("ctm-" + menu.dataset.menu), was = dd.classList.contains("open");
      document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); });
      if (was) return;
      var id = menu.dataset.menu;
      dd.innerHTML = '<button class="dd-item" data-open="' + id + '">' + ic("pencil") + " Править</button><button class='dd-item' data-transfer='" + id + "'>" + ic("box") + " В коробку</button><button class='dd-item' data-next='" + id + "'>" + ic("cr") + " Следующий статус</button><button class='dd-item' data-pin='" + id + "'>" + ic("star") + " Закрепить / снять</button><button class='dd-item' data-dup='" + id + "'>" + ic("copy") + " Дублировать</button><div class='dd-sep'></div><button class='dd-item danger' data-del='" + id + "'>" + ic("trash") + " Удалить</button>";
      dd.classList.add("open"); return;
    }
    var t = e.target.closest("[data-ct],[data-open],[data-transfer],[data-next],[data-pin],[data-dup],[data-del],[data-sel],[data-grip]");
    if (!t) { document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); }); return; }
    if (t.dataset.sel !== undefined) { var sid = +t.dataset.sel; SEL = t.checked ? SEL.concat([sid]) : SEL.filter(function (x) { return x !== sid; }); render(); return; }
    if (t.dataset.open) { e.stopPropagation(); openDrawer(+t.dataset.open); return; }
    if (t.dataset.transfer) { transferModal([+t.dataset.transfer]); return; }
    if (t.dataset.pin) { var ip = ITEMS.find(function (x) { return x.id === +t.dataset.pin; }); ip.priority = ip.priority ? 0 : 1; persist(); render(); return; }
    if (t.dataset.next) { var inx = ITEMS.find(function (x) { return x.id === +t.dataset.next; }); var i = STAT.findIndex(function (s) { return s[0] === inx.status; }); inx.status = STAT[Math.min(STAT.length - 1, i + 1)][0]; persist(); render(); say("Статус: " + statName(inx.status)); return; }
    if (t.dataset.dup) { var s = ITEMS.find(function (x) { return x.id === +t.dataset.dup; }), cp = JSON.parse(JSON.stringify(s)); cp.id = uid(); cp.created = Date.now(); cp.name += " (копия)"; cp.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp); persist(); render(); say("Позиция продублирована"); return; }
    if (t.dataset.del) { if (!confirm("Удалить позицию из корзины?")) return; var u = snap(); ITEMS = ITEMS.filter(function (x) { return x.id !== +t.dataset.del; }); persist(); render(); say("Позиция удалена", u); return; }
    var a = t.dataset.ct;
    if (a === "add") openDrawer(null);
    if (a === "close") closeAll();
    if (a === "savings") { UI.savings = !UI.savings; persist(); render(); }
    if (a === "compact") { UI.compact = !UI.compact; persist(); render(); }
    if (a === "pipe") { UI.status = t.dataset.s; UI.view = ""; persist(); render(); }
    if (a === "sup") { UI.q = t.dataset.s; persist(); render(); }
    if (a === "csv") csv();
    if (a === "json") dl("cart-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ items: ITEMS, views: VIEWS, ui: UI }, null, 2), "application/json");
    if (a === "import") { var inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json"; inp.onchange = function () { var f = inp.files[0]; if (!f) return; var r = new FileReader(); r.onload = function (ev) { try { var d = JSON.parse(ev.target.result); if (!Array.isArray(d.items)) throw new Error("нет списка позиций"); var un = snap(); ITEMS = d.items; if (Array.isArray(d.views)) VIEWS = d.views; persist(); render(); say("Загружено позиций: " + ITEMS.length, un); } catch (err) { say("Ошибка файла: " + err.message); } }; r.readAsText(f); }; inp.click(); }
    if (a === "req") { var txt = reqText(); if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { say("Заявка скопирована в буфер"); }, function () { say("Буфер недоступен — используй «Печать»"); }); else say("Буфер недоступен — используй «Печать»"); }
    if (a === "print") printReq();
    if (a === "merge") mergeDups();
    if (a === "quick") {
      var url = document.getElementById("ctQUrl").value.trim(), nm = document.getElementById("ctQName").value.trim(), pr = N(document.getElementById("ctQPrice").value);
      if (!nm && !url) { say("Введи название или ссылку"); return; }
      var ni = { id: uid(), name: nm || mp(url).n + " товар", qty: 1, weight: "", target: "", max: "", note: "", tags: "", status: "wishlist", priority: 0, created: Date.now(), photos: [], offers: url || pr ? [{ id: uid(), url: url, seller: "", price: pr || "", cur: "CNY", ship: "", days: "", rating: "", chosen: true, history: [] }] : [] };
      ITEMS.unshift(ni); persist(); render(); openDrawer(ni.id); say("Позиция добавлена");
    }
    if (a === "sel-none") { SEL = []; render(); }
    if (a === "bulk-status") { var nxt = prompt("Статус для выбранных: wishlist, compare, ready, ordered, transit, received", "ready"); if (!nxt || !STAT.some(function (s) { return s[0] === nxt; })) return; ITEMS.forEach(function (i) { if (SEL.indexOf(i.id) >= 0) i.status = nxt; }); persist(); render(); say("Статус обновлён: " + SEL.length); }
    if (a === "bulk-copy") { var u2 = snap(); SEL.forEach(function (sid2) { var s2 = ITEMS.find(function (x) { return x.id === sid2; }); if (!s2) return; var c2 = JSON.parse(JSON.stringify(s2)); c2.id = uid(); c2.created = Date.now(); c2.name += " (копия)"; c2.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(c2); }); persist(); render(); say("Дублировано: " + SEL.length, u2); }
    if (a === "bulk-del") { if (!confirm("Удалить выбранные позиции: " + SEL.length + "?")) return; var n = SEL.length, u3 = snap(); ITEMS = ITEMS.filter(function (i) { return SEL.indexOf(i.id) < 0; }); SEL = []; persist(); render(); say("Удалено: " + n, u3); }
    if (a === "bulk-transfer") transferModal(SEL.slice());
    if (a === "transfer-one") transferModal([DRAWER]);
    if (a === "transfer-do") doTransfer(t.dataset.ids.split(",").map(Number));
    if (a === "off-add") { var it4 = ITEMS.find(function (x) { return x.id === DRAWER; }); it4.offers = (it4.offers || []).concat([{ id: uid(), url: "", seller: "", price: "", cur: "CNY", ship: "", days: "", rating: "", chosen: !it4.offers.length, history: [] }]); persist(); renderOffers(); renderSum(); render(); }
    if (a === "photo") photoSheet();
    if (a === "dup") { var i5 = ITEMS.find(function (x) { return x.id === DRAWER; }), cp2 = JSON.parse(JSON.stringify(i5)); cp2.id = uid(); cp2.created = Date.now(); cp2.name += " (копия)"; cp2.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp2); persist(); render(); openDrawer(cp2.id); }
    if (a === "del") { if (!confirm("Удалить позицию?")) return; var u4 = snap(); ITEMS = ITEMS.filter(function (x) { return x.id !== DRAWER; }); persist(); closeAll(); render(); say("Позиция удалена", u4); }
    if (a === "view") { var v = VIEWS.find(function (x) { return String(x.id) === t.dataset.id; }); if (v) { UI.status = v.status; UI.mp = v.mp; UI.tag = v.tag || "all"; UI.sort = v.sort; UI.q = v.q; UI.view = v.name; persist(); render(); } }
    if (a === "view-del") { e.stopPropagation(); VIEWS = VIEWS.filter(function (x) { return String(x.id) !== t.dataset.id; }); UI.view = ""; persist(); render(); }
    if (a === "view-all") { UI.status = "all"; UI.mp = "all"; UI.tag = "all"; UI.q = ""; UI.view = ""; persist(); render(); }
    if (a === "view-save") { var nm2 = prompt("Название вида:", "Мои закупки"); if (!nm2) return; VIEWS.push({ id: uid(), name: nm2, status: UI.status, mp: UI.mp, tag: UI.tag, sort: UI.sort, q: UI.q }); UI.view = nm2; persist(); render(); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  document.addEventListener("pointerdown", function (e) {
    var g = e.target.closest("[data-grip]"), ttl = e.target.closest(".ct-title");
    if (!g && !ttl) return;
    if (e.target.closest("button,input,select,textarea,a")) return;
    var cardEl = (g || ttl).closest("[data-card]"); if (!cardEl) return;
    DRAG = { el: cardEl, id: +cardEl.dataset.card };
    var gh = document.createElement("div"); gh.className = "ct-ghost";
    gh.innerHTML = ic("grip") + "<span>" + esc((ITEMS.find(function (x) { return x.id === DRAG.id; }) || {}).name || "Товар") + "</span>";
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
    var order = []; document.querySelectorAll("#ctList [data-card]").forEach(function (c) { order.push(+c.dataset.card); });
    ITEMS.sort(function (a, b) { var ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib); });
    persist(); DRAG = null; render(); say("Порядок корзины сохранён");
  });
  window.addEventListener("pointercancel", function () { if (DRAG) { DRAG.el.classList.remove("drag-slot"); if (DRAG.line) DRAG.line.remove(); if (DRAG.ghost) DRAG.ghost.remove(); DRAG = null; } });

  function boot() { mount(); tabCount(); var m = document.getElementById("modeCart"); if (m && m.classList.contains("active")) render(); }
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
