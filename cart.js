/* cart.js — Корзина желаний: список покупок, сравнение предложений маркетплейсов, перенос в коробку */
(function () {
  "use strict";
  var CKEY = "cargo_cart_v1", VKEY = "cargo_cart_views_v1", UKEY = "cargo_cart_ui_v1";
  var ITEMS = load(CKEY, null), VIEWS = load(VKEY, []), UI = load(UKEY, null);
  var SEL = [], DRAWER = null, UNDO = [], DRAG = null;
  if (!Array.isArray(VIEWS)) VIEWS = [];
  if (!UI || typeof UI !== "object") UI = {};
  UI = Object.assign({ q: "", status: "all", mp: "all", sort: "new", cur: "RUB", compact: false, savings: true, view: "", removeAfter: true, budget: "" }, UI);
  if (!UI.rates) { var st = load("cargo_settings", {}) || {}; var rr = st.rates || {}; UI.rates = { cny: rr.cny || st.cny || "12.5", usd: rr.usd || st.usd || "90", usdt: rr.usdt || st.usdt || "92" }; }
  if (!Array.isArray(ITEMS)) { ITEMS = seed(); save(CKEY, ITEMS); }

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function uid() { return Date.now() + Math.floor(Math.random() * 1e5); }
  function rate(cur) { return cur === "CNY" ? N(UI.rates.cny) : cur === "USD" ? N(UI.rates.usd) : cur === "USDT" ? N(UI.rates.usdt) : 1; }
  function say(m, u) { if (typeof toast === "function") toast(m, u); }
  function mp(url) {
    var u = String(url || "").toLowerCase();
    if (u.includes("taobao") || u.includes("tmall") || u.includes("tb.cn")) return { k: "taobao", n: "Taobao", l: "T", c: "#C4553B" };
    if (u.includes("1688")) return { k: "1688", n: "1688", l: "1", c: "#B9762F" };
    if (u.includes("poizon") || u.includes("dewu")) return { k: "poizon", n: "Poizon", l: "P", c: "#3E7C4F" };
    if (u.includes("pinduoduo") || u.includes("yangkeduo")) return { k: "pdd", n: "Pinduoduo", l: "P", c: "#A8503C" };
    if (u.includes("jd.com")) return { k: "jd", n: "JD", l: "J", c: "#8A3033" };
    if (u.includes("aliexpress")) return { k: "ali", n: "AliExpress", l: "A", c: "#B4503C" };
    if (u) return { k: "other", n: "Ссылка", l: "L", c: "#3C6B8A" };
    return { k: "none", n: "Без ссылки", l: "—", c: "#9C9789" };
  }
  function seed() {
    var t = Date.now();
    return [
      { id: t + 1, name: "Термос детский 500 мл", qty: 4, weight: 0.6, target: 1190, max: 110, note: "Проверить крышку на протечку", status: "ready", tags: "детям", created: t - 86400000 * 3, photos: [], offers: [
        { id: t + 11, url: "https://detail.tmall.com/item.htm?id=6781", seller: "Joyful Kids", price: 96, cur: "CNY", ship: 6, chosen: true, history: [{ at: t - 86400000 * 9, p: 104 }, { at: t - 86400000 * 3, p: 96 }] },
        { id: t + 12, url: "https://detail.1688.com/offer/5521.html", seller: "Yiwu Factory", price: 88, cur: "CNY", ship: 9, history: [{ at: t - 86400000 * 6, p: 91 }] },
        { id: t + 13, url: "https://mobile.yangkeduo.com/goods.html?goods_id=991", seller: "PDD Home", price: 82, cur: "CNY", ship: 14, history: [] } ] },
      { id: t + 2, name: "Кресло велюр, складное", qty: 2, weight: 31, target: 24900, max: 12000, note: "Крупногабарит — считать по объёму", status: "wishlist", tags: "мебель", created: t - 86400000 * 2, photos: [], offers: [
        { id: t + 21, url: "https://item.taobao.com/item.htm?id=8812", seller: "Foshan Comfort", price: 1180, cur: "CNY", ship: 60, history: [{ at: t - 86400000 * 8, p: 1260 }] },
        { id: t + 22, url: "https://detail.1688.com/offer/7719.html", seller: "Anji Chairs", price: 1040, cur: "CNY", ship: 95, chosen: true, history: [] } ] },
      { id: t + 3, name: "Носки детские, набор 5 пар", qty: 10, weight: 0.16, target: 199, max: 70, note: "", status: "ready", tags: "детям", created: t - 86400000, photos: [], offers: [
        { id: t + 31, url: "https://detail.1688.com/offer/3310.html", seller: "Zhuji Socks", price: 52, cur: "CNY", ship: 3, chosen: true, history: [{ at: t - 86400000 * 4, p: 58 }] },
        { id: t + 32, url: "https://mobile.yangkeduo.com/goods.html?goods_id=441", seller: "PDD Kids", price: 47, cur: "CNY", ship: 6, history: [] } ] },
      { id: t + 4, name: "Глазок для фотоаппарата 8 мм", qty: 2, weight: 0.2, target: 299, max: "", note: "Сравнить с Poizon", status: "wishlist", tags: "фото", created: t - 3600000 * 5, photos: [], offers: [
        { id: t + 41, url: "https://www.poizon.com/product/12991", seller: "Poizon Optics", price: 4.2, cur: "USD", ship: 2, history: [] } ] }
    ];
  }
  function persist() { save(CKEY, ITEMS); save(UKEY, UI); save(VKEY, VIEWS); }
  function snap() { var s = JSON.stringify({ b: load("cargo_boxes", []), c: ITEMS }); return function () { var d = JSON.parse(s); save("cargo_boxes", d.b); ITEMS = d.c; persist(); render(); say("Отменено"); }; }

  function calcItem(it) {
    var q = parseInt(it.qty) || 1, rc = N(UI.rates.cny);
    var list = (it.offers || []).map(function (o) {
      var unitRub = N(o.price) * rate(o.cur);
      var shipRub = N(o.ship) * rc;
      return { o: o, unitRub: unitRub, shipRub: shipRub, total: (unitRub + shipRub) * q, goods: unitRub * q, mp: mp(o.url) };
    }).filter(function (x) { return N(x.o.price) > 0; });
    list.sort(function (a, b) { return a.total - b.total; });
    var best = list[0] || null, worst = list[list.length - 1] || null;
    var chosen = null;
    (it.offers || []).forEach(function (o) { if (o.chosen) chosen = o; });
    var ch = list.find(function (x) { return chosen && x.o.id === chosen.id; }) || best;
    return { q: q, list: list, best: best, worst: worst, chosen: ch, savings: best && worst && list.length > 1 ? worst.total - best.total : 0, over: best && N(it.max) > 0 ? best.total / q > N(it.max) : false };
  }
  function money(rub) { return UI.cur === "CNY" ? fmt(N(UI.rates.cny) ? rub / N(UI.rates.cny) : 0) + " ¥" : fmt(rub) + " ₽"; }

  function filtered() {
    var q = UI.q.toLowerCase().trim();
    var arr = ITEMS.filter(function (it) {
      if (UI.status !== "all" && it.status !== UI.status) return false;
      if (UI.mp !== "all") {
        var has = (it.offers || []).some(function (o) { return mp(o.url).k === UI.mp; });
        if (UI.mp === "none" ? (it.offers || []).length > 0 : !has) return false;
      }
      if (!q) return true;
      var hay = (it.name || "") + " " + (it.note || "") + " " + (it.tags || "") + " " + (it.offers || []).map(function (o) { return (o.seller || "") + " " + (o.url || ""); }).join(" ");
      return hay.toLowerCase().indexOf(q) >= 0;
    });
    var s = UI.sort;
    arr.sort(function (a, b) {
      if (s === "name") return (a.name || "").localeCompare(b.name || "", "ru");
      if (s === "cheap") return (calcItem(a).best ? calcItem(a).best.total : 1e15) - (calcItem(b).best ? calcItem(b).best.total : 1e15);
      if (s === "save") return calcItem(b).savings - calcItem(a).savings;
      if (s === "old") return a.created - b.created;
      return b.created - a.created;
    });
    return arr;
  }

  /* ---------- стили ---------- */
  var css = ""
  + "#modeCart .ct-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:3px;padding:9px 11px;margin-bottom:12px;position:sticky;top:8px;z-index:40;box-shadow:0 2px 12px rgba(60,55,40,.08)}"
  + "#modeCart .ct-bar input,#modeCart .ct-bar select{margin:0;padding:7px 9px;font-size:12.5px;width:auto}"
  + "#modeCart .ct-bar .grow{flex:1;min-width:150px}"
  + "#modeCart .ct-bar .rates{display:flex;gap:5px;align-items:center}"
  + "#modeCart .ct-bar .rates input{width:74px}"
  + "#modeCart .ct-bar .rates label{margin:0;font-size:10.5px;color:var(--text3)}"
  + "#modeCart .ct-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:9px;margin-bottom:12px}"
  + "#modeCart .ct-stat{background:var(--card);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:3px;padding:9px 11px}"
  + "#modeCart .ct-stat b{display:block;font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}"
  + "#modeCart .ct-stat span{font-size:10.5px;color:var(--text2)}"
  + "#modeCart .ct-stat.warn{border-left-color:var(--warn-border)}#modeCart .ct-stat.warn b{color:#8A6114}"
  + "#modeCart .ct-stat.save{border-left-color:var(--brown)}#modeCart .ct-stat.save b{color:var(--brown)}"
  + "#modeCart .ct-budget{height:6px;border-radius:3px;background:var(--item-bg);overflow:hidden;margin-top:6px}"
  + "#modeCart .ct-budget i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--brown))}"
  + "#modeCart .ct-views{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}"
  + "#modeCart .ct-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);color:var(--text2);font:600 11.5px/1 inherit;cursor:pointer}"
  + "#modeCart .ct-chip.on{background:var(--accent);color:#fff;border-color:var(--accent)}"
  + "#modeCart .ct-bulk{display:flex;gap:7px;align-items:center;flex-wrap:wrap;background:var(--accent-soft);border:1px solid var(--accent);border-radius:3px;padding:8px 11px;margin-bottom:11px}"
  + "#modeCart .ct-list{display:grid;gap:11px;grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}"
  + "#modeCart.compact .ct-list{grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}"
  + "#modeCart .ct-card{background:var(--card);border:1px solid var(--border);border-left:3px solid var(--brown);border-radius:3px;padding:11px;position:relative;transition:.15s}"
  + "#modeCart .ct-card:hover{border-color:var(--line-2,#CFC8B4);box-shadow:0 6px 18px rgba(60,55,40,.10)}"
  + "#modeCart .ct-card.sel{outline:2px solid var(--accent);outline-offset:1px}"
  + "#modeCart .ct-card.drag-slot{opacity:.35;border-style:dashed}"
  + "#modeCart .ct-head{display:flex;gap:8px;align-items:flex-start;margin-bottom:8px}"
  + "#modeCart .ct-grip{cursor:grab;touch-action:none;color:var(--text3);padding:2px 3px;border-radius:3px;flex:none}"
  + "#modeCart .ct-grip:hover{color:var(--accent);background:var(--item-bg)}"
  + "#modeCart .ct-title{flex:1;min-width:0;font-weight:700;font-size:14px;cursor:pointer;touch-action:none;user-select:none}"
  + "#modeCart .ct-title:hover{color:var(--accent)}"
  + "#modeCart .ct-thumb{width:42px;height:42px;border-radius:3px;object-fit:cover;border:1px solid var(--border);flex:none}"
  + "#modeCart .ct-meta{font-size:11px;color:var(--text2);display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}"
  + "#modeCart .ct-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:3px;font-size:10.5px;font-weight:700}"
  + "#modeCart .ct-badge.ready{background:var(--accent-soft);color:var(--accent-dark)}"
  + "#modeCart .ct-badge.wishlist{background:var(--item-bg);color:var(--text2)}"
  + "#modeCart .ct-badge.ordered{background:var(--brown-soft);color:var(--brown)}"
  + "#modeCart .ct-badge.over{background:var(--danger-bg);color:var(--danger)}"
  + "#modeCart .ct-badge.save{background:var(--brown-soft);color:var(--brown)}"
  + "#modeCart .ct-offers{display:grid;gap:5px;margin-bottom:8px}"
  + "#modeCart .ct-offer{display:grid;grid-template-columns:auto 1fr auto;gap:7px;align-items:center;padding:6px 8px;border:1px solid var(--border);border-radius:3px;background:var(--item-bg);cursor:pointer;position:relative;overflow:hidden}"
  + "#modeCart .ct-offer.best{border-color:var(--accent);background:var(--accent-soft)}"
  + "#modeCart .ct-offer.chosen{box-shadow:inset 3px 0 0 var(--accent)}"
  + "#modeCart .ct-offer .bar{position:absolute;left:0;top:0;bottom:0;opacity:.14;pointer-events:none}"
  + "#modeCart .ct-mp{width:22px;height:22px;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:800 11px/1 inherit;flex:none;position:relative}"
  + "#modeCart .ct-on{font-size:11.5px;min-width:0;position:relative}"
  + "#modeCart .ct-on b{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
  + "#modeCart .ct-on span{color:var(--text3);font-size:10.5px}"
  + "#modeCart .ct-op{font-weight:800;font-size:12.5px;white-space:nowrap;position:relative;font-variant-numeric:tabular-nums}"
  + "#modeCart .ct-total{display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-top:1px dashed var(--border);padding-top:7px;font-size:12px;color:var(--text2)}"
  + "#modeCart .ct-total b{font-size:16px;color:var(--accent);font-variant-numeric:tabular-nums}"
  + "#modeCart .ct-acts{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}"
  + "#modeCart .ct-acts button{width:auto;margin:0;padding:6px 9px;font-size:11.5px}"
  + "#modeCart .ct-empty{text-align:center;padding:38px 14px;color:var(--text3)}"
  + "#modeCart .ct-quick{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}"
  + "#modeCart .ct-quick input{margin:0;flex:1;min-width:120px;padding:8px 9px;font-size:12.5px}"
  + ".ct-ghost{position:fixed;z-index:300;pointer-events:none;display:flex;gap:7px;align-items:center;padding:8px 12px;border-radius:3px;background:var(--accent);color:#fff;font:700 12px/1 inherit;box-shadow:0 14px 32px rgba(20,18,12,.4);max-width:280px;white-space:nowrap;overflow:hidden}"
  + ".ct-line{height:3px;border-radius:2px;background:var(--accent);margin:2px 0;box-shadow:0 0 0 2px var(--accent-soft)}"
  + "#ctDrawer{position:fixed;top:0;right:0;bottom:0;width:min(440px,100%);background:var(--card);border-left:1px solid var(--border);z-index:210;transform:translateX(103%);transition:transform .24s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;box-shadow:-14px 0 40px rgba(20,18,12,.25)}"
  + "#ctDrawer.on{transform:none}"
  + "#ctDrawer .hd{display:flex;gap:8px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--item-bg)}"
  + "#ctDrawer .hd h3{margin:0;font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
  + "#ctDrawer .bd{padding:14px;overflow-y:auto;flex:1}"
  + "#ctDrawer .bd::-webkit-scrollbar,#ctModal .mb::-webkit-scrollbar{width:10px}"
  + "#ctDrawer .bd::-webkit-scrollbar-track,#ctModal .mb::-webkit-scrollbar-track{background:var(--item-bg)}"
  + "#ctDrawer .bd::-webkit-scrollbar-thumb,#ctModal .mb::-webkit-scrollbar-thumb{background:var(--border);border:2px solid var(--item-bg);border-radius:3px}"
  + "#ctDrawer .bd::-webkit-scrollbar-thumb:hover,#ctModal .mb::-webkit-scrollbar-thumb:hover{background:var(--accent)}"
  + "#ctDrawer .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}"
  + "#ctDrawer .off{border:1px solid var(--border);border-radius:3px;padding:9px;margin-bottom:8px;background:var(--item-bg)}"
  + "#ctDrawer .off.best{border-color:var(--accent)}"
  + "#ctDrawer .off .row{display:flex;gap:6px;align-items:center;margin-bottom:6px}"
  + "#ctDrawer .off input,#ctDrawer .off select{margin:0;padding:7px 8px;font-size:12.5px}"
  + "#ctDrawer .spark{display:block;margin-top:5px}"
  + "#ctScrim{position:fixed;inset:0;background:rgba(28,26,20,.55);backdrop-filter:blur(2px);z-index:205;display:none}"
  + "#ctScrim.on{display:block}"
  + "#ctModal{position:fixed;inset:0;z-index:220;display:none;align-items:center;justify-content:center;padding:16px}"
  + "#ctModal.on{display:flex}"
  + "#ctModal .mb{background:var(--card);border:1px solid var(--border);border-radius:3px;width:min(520px,100%);max-height:84vh;overflow:auto;padding:16px;box-shadow:0 24px 64px rgba(20,18,12,.3)}"
  + "#ctModal .row{display:flex;gap:7px;align-items:center;margin-bottom:9px;flex-wrap:wrap}"
  + "#ctModal select,#ctModal input{margin:0}"
  + "#ctSheet{position:fixed;inset:0;z-index:240;display:flex;align-items:flex-end;justify-content:center}"
  + "#ctSheet .bk{position:absolute;inset:0;background:rgba(28,26,20,.5)}"
  + "#ctSheet .pn{position:relative;width:min(420px,100%);background:var(--card);border:1px solid var(--border);border-bottom:none;border-radius:3px 3px 0 0;padding:12px;display:grid;gap:8px}"
  + "#ctSheet button{width:100%;margin:0;min-height:46px}"
  + "@media(max-width:760px){#modeCart .ct-list{grid-template-columns:1fr}#modeCart .ct-bar{position:static}#ctDrawer{width:100%}}"
  + "@keyframes ctPulse{0%{box-shadow:0 0 0 0 var(--accent-soft)}70%{box-shadow:0 0 0 8px rgba(0,0,0,0)}100%{box-shadow:0 0 0 0 rgba(0,0,0,0)}}"
  + "#modeCart .ct-offer.pulse{animation:ctPulse .6s ease-out}";
  var stEl = document.createElement("style"); stEl.textContent = css; document.head.appendChild(stEl);

  /* ---------- вкладка и контейнер ---------- */
  function mount() {
    if (document.getElementById("modeCart")) return;
    var tabs = document.querySelectorAll(".tabs");
    var row = tabs[1] || tabs[0];
    if (row) {
      var t = document.createElement("div");
      t.className = "tab"; t.setAttribute("data-mode", "Cart"); t.id = "ctTab";
      t.innerHTML = ic("bag") + ' Корзина <span class="cnt" id="ctTabCnt">0</span>';
      t.addEventListener("click", function () { switchMode("Cart"); });
      row.appendChild(t);
    }
    var m = document.createElement("div");
    m.id = "modeCart"; m.className = "mode";
    var anchor = document.querySelector(".scroll-btns") || document.querySelector(".fab");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(m, anchor); else document.body.appendChild(m);
    var sc = document.createElement("div"); sc.id = "ctScrim"; sc.addEventListener("click", closeAll); document.body.appendChild(sc);
    var dr = document.createElement("aside"); dr.id = "ctDrawer"; document.body.appendChild(dr);
    var md = document.createElement("div"); md.id = "ctModal"; document.body.appendChild(md);
    var orig = window.switchMode;
    window.switchMode = function (mode) { orig(mode); if (mode === "Cart") render(); tabCount(); };
  }
  function tabCount() { var c = document.getElementById("ctTabCnt"); if (c) c.textContent = ITEMS.filter(function (i) { return i.status !== "ordered"; }).length; }

  /* ---------- отрисовка списка ---------- */
  function render() {
    var host = document.getElementById("modeCart"); if (!host) return;
    host.classList.toggle("compact", !!UI.compact);
    var arr = filtered();
    var totalBest = 0, totalSave = 0, ready = 0;
    ITEMS.forEach(function (it) { var c = calcItem(it); if (c.best) totalBest += c.best.total; totalSave += c.savings; if (it.status === "ready") ready++; });
    var budget = N(UI.budget), pct = budget > 0 ? Math.min(100, totalBest / budget * 100) : 0;
    var h = '<div class="ct-bar">'
      + '<input class="grow" id="ctQ" placeholder="Поиск: товар, заметка, продавец, ссылка…" value="' + esc(UI.q) + '">'
      + '<select id="ctStatus">' + [["all", "Все статусы"], ["wishlist", "Хочу купить"], ["ready", "Готов к заказу"], ["ordered", "Заказано"]].map(function (o) { return '<option value="' + o[0] + '"' + (UI.status === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + '<select id="ctMp">' + [["all", "Все площадки"], ["taobao", "Taobao/Tmall"], ["1688", "1688"], ["poizon", "Poizon"], ["pdd", "Pinduoduo"], ["jd", "JD"], ["ali", "AliExpress"], ["other", "Другие ссылки"], ["none", "Без предложений"]].map(function (o) { return '<option value="' + o[0] + '"' + (UI.mp === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + '<select id="ctSort">' + [["new", "Сначала новые"], ["old", "Сначала старые"], ["cheap", "Дешевле сначала"], ["save", "Больше экономия"], ["name", "По названию"]].map(function (o) { return '<option value="' + o[0] + '"' + (UI.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + '<span class="rates"><label>¥</label><input id="ctRc" type="number" step="0.01" value="' + esc(UI.rates.cny) + '"><label>$</label><input id="ctRu" type="number" step="0.01" value="' + esc(UI.rates.usd) + '"><label>₮</label><input id="ctRt" type="number" step="0.01" value="' + esc(UI.rates.usdt) + '"></span>'
      + '<select id="ctCur"><option value="RUB"' + (UI.cur === "RUB" ? " selected" : "") + ">₽</option><option value="CNY"' + (UI.cur === "CNY" ? " selected" : "") + ">¥</option></select>"
      + '<button class="ct-chip' + (UI.savings ? " on" : "") + '" data-ct="savings">' + ic("trend") + " Экономия</button>"
      + '<button class="ct-chip' + (UI.compact ? " on" : "") + '" data-ct="compact">' + ic("table") + " Компактно</button>"
      + '<button class="ct-chip" data-ct="csv">' + ic("down") + " CSV</button>"
      + '<button class="btn-small" data-ct="add">' + ic("plus") + " Товар</button>"
      + "</div>";
    h += '<div class="ct-stats">'
      + '<div class="ct-stat"><b>' + ITEMS.length + "</b><span>позиций в корзине</span></div>"
      + '<div class="ct-stat"><b>' + ready + "</b><span>готово к заказу</span></div>"
      + '<div class="ct-stat"><b>' + money(totalBest) + "</b><span>лучшие варианты, итого</span>"
      + (budget > 0 ? '<div class="ct-budget"><i style="width:' + pct.toFixed(1) + '%"></i></div><span>бюджет ' + money(budget) + " · " + pct.toFixed(0) + "%</span>" : "") + "</div>"
      + '<div class="ct-stat save"><b>' + money(totalSave) + "</b><span>экономия на сравнении</span></div>"
      + '<div class="ct-stat warn"><b><input id="ctBudget" type="number" step="1" value="' + esc(UI.budget) + '" placeholder="—" style="width:100%;margin:0;padding:4px 6px;font-size:15px;font-weight:800;color:#8A6114"></b><span>бюджет плана, ₽</span></div>'
      + "</div>";
    h += '<div class="ct-views"><span class="ct-chip" style="cursor:default">' + ic("filter") + " Виды:</span>"
      + '<button class="ct-chip' + (!UI.view ? " on" : "") + '" data-ct="view-all">Все</button>'
      + VIEWS.map(function (v) { return '<button class="ct-chip' + (UI.view === v.name ? " on" : "") + '" data-ct="view" data-id="' + v.id + '">' + esc(v.name) + ' <span data-ct="view-del" data-id="' + v.id + '" style="opacity:.6">' + ic("x") + "</span></button>"; }).join("")
      + '<button class="ct-chip" data-ct="view-save">' + ic("plus") + " Сохранить вид</button></div>";
    h += '<div class="ct-quick"><input id="ctQUrl" placeholder="Ссылка на товар (Taobao, 1688, Poizon…)"><input id="ctQName" placeholder="Название" style="max-width:200px"><input id="ctQPrice" type="number" step="0.01" placeholder="Цена ¥" style="max-width:110px"><button class="btn-small" data-ct="quick">' + ic("plus") + " Быстро добавить</button></div>";
    if (SEL.length) {
      h += '<div class="ct-bulk"><b>Выбрано: ' + SEL.length + '</b><button class="btn-small" data-ct="bulk-transfer">' + ic("box") + " Оформить в коробку</button>"
        + '<button class="btn-small btn-secondary" data-ct="bulk-ready">' + ic("check") + " Готов к заказу</button>"
        + '<button class="btn-small btn-secondary" data-ct="bulk-copy">' + ic("copy") + " Дублировать</button>"
        + '<button class="btn-small btn-danger" data-ct="bulk-del">' + ic("trash") + " Удалить</button>"
        + '<button class="btn-small btn-secondary" data-ct="sel-none">Снять</button></div>';
    }
    if (!arr.length) {
      h += '<div class="card"><div class="ct-empty">' + ic("bag").replace('class="ic"', 'class="ic big"') + "<p style='font-weight:600;color:var(--text2)'>Корзина пуста</p><p style='font-size:12px'>Добавь товар, собери несколько ссылок с ценами — калькулятор сам выберет лучший вариант и перенесёт его в коробку.</p><button data-ct='add'>" + ic("plus") + " Добавить товар</button></div></div>";
    } else {
      h += '<div class="ct-list" id="ctList">' + arr.map(card).join("") + "</div>";
    }
    host.innerHTML = h;
    tabCount();
    bindBar();
  }
  function card(it) {
    var c = calcItem(it), sel = SEL.indexOf(it.id) >= 0;
    var max = c.list.length ? c.list[c.list.length - 1].total : 1;
    var st = { wishlist: ["wishlist", "Хочу купить"], ready: ["ready", "Готов к заказу"], ordered: ["ordered", "Заказано"] }[it.status] || ["wishlist", "Хочу купить"];
    var h = '<article class="ct-card' + (sel ? " sel" : "") + '" data-card="' + it.id + '">'
      + '<div class="ct-head"><span class="ct-grip" data-grip="' + it.id + '" title="Перетащи">' + ic("grip") + "</span>"
      + '<input type="checkbox" data-sel="' + it.id + '"' + (sel ? " checked" : "") + ' style="width:16px;height:16px;margin:2px 0 0;accent-color:var(--accent)">'
      + (it.photos && it.photos[0] ? '<img class="ct-thumb" src="' + it.photos[0] + '" alt="">' : "")
      + '<span class="ct-title" data-open="' + it.id + '">' + esc(it.name || "Без названия") + "</span>"
      + '<div class="dd-wrap"><button class="dot-btn" data-menu="' + it.id + '">⋮</button><div class="dropdown" id="ctm-' + it.id + '"></div></div></div>'
      + '<div class="ct-meta"><span class="ct-badge ' + st[0] + '">' + st[1] + "</span>"
      + "<span>" + c.q + " шт</span><span>" + (N(it.weight) * c.q).toFixed(2) + " кг</span>"
      + (it.tags ? '<span class="ct-badge wishlist">' + esc(it.tags) + "</span>" : "")
      + (c.over ? '<span class="ct-badge over">' + ic("alert") + " дороже плана</span>" : "")
      + (UI.savings && c.savings > 0 ? '<span class="ct-badge save">' + ic("trend") + " выгода " + money(c.savings) + "</span>" : "")
      + "</div>";
    if (!c.list.length) {
      h += '<div class="ct-meta" style="color:var(--text3)">Нет предложений с ценой — открой товар и добавь ссылки.</div>';
    } else {
      h += '<div class="ct-offers">' + c.list.map(function (x) {
        var isBest = c.best && x.o.id === c.best.o.id, isCh = c.chosen && x.o.id === c.chosen.o.id;
        var w = max > 0 ? (x.total / max * 100) : 0;
        return '<div class="ct-offer' + (isBest ? " best" : "") + (isCh ? " chosen" : "") + '" data-pick="' + it.id + '" data-off="' + x.o.id + '" title="Выбрать это предложение">'
          + '<span class="bar" style="width:' + w.toFixed(1) + "%;background:" + x.mp.c + '"></span>'
          + '<span class="ct-mp" style="background:' + x.mp.c + '">' + x.mp.l + "</span>"
          + '<span class="ct-on"><b>' + esc(x.o.seller || x.mp.n) + "</b><span>" + fmt(N(x.o.price)) + " " + (x.o.cur === "CNY" ? "¥" : x.o.cur === "USD" ? "$" : x.o.cur === "USDT" ? "₮" : "₽") + " /шт · дост. " + fmt(N(x.o.ship)) + " ¥</span></span>"
          + '<span class="ct-op">' + money(x.total) + (isBest ? " ★" : "") + "</span></div>";
      }).join("") + "</div>";
    }
    h += '<div class="ct-total"><span>' + (c.chosen ? "Выбрано: " + esc(c.chosen.o.seller || c.chosen.mp.n) : "Лучший вариант") + '</span><b>' + (c.chosen ? money(c.chosen.total) : "—") + "</b></div>"
      + '<div class="ct-acts"><button class="btn-secondary" data-open="' + it.id + '">' + ic("pencil") + " Править</button>"
      + '<button class="btn-secondary" data-transfer="' + it.id + '">' + ic("box") + " В коробку</button>"
      + '<button class="btn-secondary" data-ready="' + it.id + '">' + ic("check") + (it.status === "ready" ? " Снять готовность" : " Готов") + "</button></div>"
      + "</article>";
    return h;
  }
  function bindBar() {
    var q = document.getElementById("ctQ");
    if (q) q.oninput = function () { UI.q = this.value; persist(); render(); var n = document.getElementById("ctQ"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    [["ctStatus", "status"], ["ctMp", "mp"], ["ctSort", "sort"], ["ctCur", "cur"]].forEach(function (p) {
      var e = document.getElementById(p[0]); if (e) e.onchange = function () { UI[p[1]] = this.value; UI.view = ""; persist(); render(); };
    });
    [["ctRc", "cny"], ["ctRu", "usd"], ["ctRt", "usdt"]].forEach(function (p) {
      var e = document.getElementById(p[0]); if (e) e.oninput = function () { UI.rates[p[1]] = this.value; persist(); render(); var n = document.getElementById(p[0]); if (n) n.focus(); };
    });
    var b = document.getElementById("ctBudget"); if (b) b.oninput = function () { UI.budget = this.value; persist(); render(); var n = document.getElementById("ctBudget"); if (n) n.focus(); };
  }

  /* ---------- шторка товара ---------- */
  function openDrawer(id) {
    var it = ITEMS.find(function (x) { return x.id === id; });
    if (!it) { it = { id: uid(), name: "", qty: 1, weight: "", target: "", max: "", note: "", tags: "", status: "wishlist", created: Date.now(), photos: [], offers: [] }; ITEMS.unshift(it); persist(); }
    DRAWER = it.id;
    var dr = document.getElementById("ctDrawer");
    dr.innerHTML = '<div class="hd">' + ic("bag") + "<h3>" + esc(it.name || "Новый товар") + '</h3><button class="btn-secondary btn-small" data-ct="close">' + ic("x") + "</button></div>"
      + '<div class="bd"><label>Название</label><input data-f="name" value="' + esc(it.name) + '" placeholder="Например: термос детский">'
      + '<div class="g2"><div><label>Количество, шт</label><input type="number" min="1" data-f="qty" value="' + esc(it.qty) + '"></div>'
      + '<div><label>Вес за шт, кг</label><input type="number" step="0.001" data-f="weight" value="' + esc(it.weight) + '"></div>'
      + '<div><label>Продажа за шт, ₽</label><input type="number" step="0.01" data-f="target" value="' + esc(it.target) + '"></div>'
      + '<div><label>План цены за шт, ₽</label><input type="number" step="0.01" data-f="max" value="' + esc(it.max) + '" placeholder="не дороже"></div>'
      + '<div><label>Статус</label><select data-f="status">' + [["wishlist", "Хочу купить"], ["ready", "Готов к заказу"], ["ordered", "Заказано"]].map(function (o) { return '<option value="' + o[0] + '"' + (it.status === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></div>"
      + '<div><label>Теги</label><input data-f="tags" value="' + esc(it.tags) + '" placeholder="детям, мебель…"></div></div>'
      + '<label style="margin-top:8px">Заметка</label><textarea data-f="note" placeholder="Что проверить, размеры, цвет…">' + esc(it.note) + "</textarea>"
      + '<label style="margin-top:8px">Фото</label><div class="ct-photos" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">'
      + (it.photos || []).map(function (p, i) { return '<span style="position:relative;width:52px;height:52px"><img src="' + p + '" style="width:52px;height:52px;object-fit:cover;border-radius:3px;border:1px solid var(--border)"><button class="btn-danger btn-tiny" data-phdel="' + i + '" style="position:absolute;top:1px;right:1px;width:16px;height:16px;padding:0;border-radius:50%">' + ic("x") + "</button></span>"; }).join("")
      + '<button class="add-photo-btn" data-ct="photo" style="width:52px;height:52px">' + ic("cam") + "</button></div>"
      + '<div class="spread" style="margin:10px 0 6px"><label style="margin:0">' + ic("link") + ' Предложения и цены</label><button class="btn-secondary btn-small" data-ct="off-add">' + ic("plus") + " Ссылка</button></div>"
      + '<div id="ctOffs"></div><div id="ctSum"></div>'
      + '<div class="ct-acts" style="margin-top:12px"><button data-ct="transfer-one">' + ic("box") + " В коробку</button>"
      + '<button class="btn-secondary" data-ct="dup">' + ic("copy") + " Дублировать</button>"
      + '<button class="btn-danger" data-ct="del">' + ic("trash") + " Удалить</button></div></div>';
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
      var m = mp(o.url), isBest = c.best && c.best.o.id === o.id;
      var hist = (o.history || []).slice(-10);
      var spark = "";
      if (hist.length > 1) {
        var mn = Math.min.apply(null, hist.map(function (h) { return h.p; })), mx = Math.max.apply(null, hist.map(function (h) { return h.p; }));
        var pts = hist.map(function (h, i) { return (i / (hist.length - 1) * 100).toFixed(1) + "," + (mx === mn ? 10 : 18 - (h.p - mn) / (mx - mn) * 16).toFixed(1); }).join(" ");
        spark = '<svg class="spark" viewBox="0 0 100 20" width="100%" height="22" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="1.6"/></svg>';
      }
      return '<div class="off' + (isBest ? " best" : "") + '" data-off="' + o.id + '">'
        + '<div class="row"><span class="ct-mp" style="background:' + m.c + ';width:24px;height:24px;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:800 11px/1 inherit">' + m.l + "</span>"
        + '<input data-of="url" value="' + esc(o.url) + '" placeholder="Ссылка на товар" style="flex:1">'
        + (o.url ? '<button class="btn-info btn-tiny" data-ofopen="' + o.id + '" title="Открыть">' + ic("ext") + "</button>" : "")
        + '<button class="btn-danger btn-tiny" data-ofdel="' + o.id + '">' + ic("x") + "</button></div>"
        + '<div class="row"><input data-of="seller" value="' + esc(o.seller) + '" placeholder="Продавец" style="flex:1">'
        + '<input type="number" step="0.01" data-of="price" value="' + esc(o.price) + '" placeholder="Цена/шт" style="width:96px">'
        + '<select data-of="cur" style="width:70px">' + ["CNY", "USD", "USDT", "RUB"].map(function (x) { return '<option' + (o.cur === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select>"
        + '<input type="number" step="0.01" data-of="ship" value="' + esc(o.ship) + '" placeholder="Дост. ¥/шт" style="width:92px"></div>'
        + '<div class="row"><label style="margin:0;font-size:11.5px;display:flex;gap:6px;align-items:center;cursor:pointer"><input type="radio" name="ctChosen" data-ofchoose="' + o.id + '"' + (o.chosen ? " checked" : "") + ' style="width:15px;height:15px;margin:0;accent-color:var(--accent)"> брать это</label>'
        + (isBest ? '<span class="ct-badge ready">★ лучший</span>' : "") + "</div>" + spark + "</div>";
    }).join("") || '<p class="hint">Добавь хотя бы одну ссылку с ценой — появится сравнение.</p>';
    host.querySelectorAll("[data-of]").forEach(function (inp) {
      inp.oninput = inp.onchange = function () {
        var row = this.closest("[data-off]"), o = it.offers.find(function (x) { return String(x.id) === row.dataset.off; });
        var f = this.dataset.of, old = o[f];
        o[f] = this.value;
        if (f === "price" && N(old) !== N(this.value)) { o.history = (o.history || []).concat([{ at: Date.now(), p: N(old) }]).slice(-12); }
        persist(); render(); renderSum();
        if (f === "url") { var chip = row.querySelector(".ct-mp"); var m = mp(o.url); chip.style.background = m.c; chip.textContent = m.l; }
      };
    });
    host.querySelectorAll("[data-ofdel]").forEach(function (b) { b.onclick = function () { it.offers = it.offers.filter(function (x) { return String(x.id) !== this.dataset.ofdel; }.bind(this)); persist(); renderOffers(); renderSum(); render(); }; });
    host.querySelectorAll("[data-ofopen]").forEach(function (b) { b.onclick = function () { var o = it.offers.find(function (x) { return String(x.id) === this.dataset.ofopen; }.bind(this)); if (o && o.url) window.open(o.url, "_blank"); }; });
    host.querySelectorAll("[data-ofchoose]").forEach(function (r) { r.onchange = function () { it.offers.forEach(function (x) { x.chosen = String(x.id) === this.dataset.ofchoose; }.bind(this)); persist(); renderOffers(); renderSum(); render(); }; });
  }
  function renderSum() {
    var it = ITEMS.find(function (x) { return x.id === DRAWER; }); if (!it) return;
    var c = calcItem(it), host = document.getElementById("ctSum"); if (!host) return;
    var marg = c.chosen && N(it.target) > 0 ? (N(it.target) * c.q - c.chosen.goods) : 0;
    host.innerHTML = '<div class="ct-total" style="border-top:1px dashed var(--border);padding-top:8px;margin-top:6px"><span>Лучший вариант, всего</span><b>' + (c.best ? money(c.best.total) : "—") + "</b></div>"
      + (c.savings > 0 ? '<div class="ct-meta" style="margin-top:6px"><span class="ct-badge save">' + ic("trend") + " выгода против дорогого: " + money(c.savings) + "</span></div>" : "")
      + (c.over ? '<div class="ct-meta"><span class="ct-badge over">' + ic("alert") + " дороже плана " + fmt(N(it.max)) + " ₽/шт</span></div>" : "")
      + (marg ? '<div class="ct-meta"><span class="ct-badge ready">' + ic("coins") + " валовая маржа без доставки: " + money(marg) + "</span></div>" : "");
  }
  function closeAll() {
    DRAWER = null;
    var dr = document.getElementById("ctDrawer"); if (dr) dr.classList.remove("on");
    var sc = document.getElementById("ctScrim"); if (sc) sc.classList.remove("on");
    var md = document.getElementById("ctModal"); if (md) md.classList.remove("on");
    var sh = document.getElementById("ctSheet"); if (sh) sh.remove();
    document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); });
  }

  /* ---------- перенос в коробку ---------- */
  function transferModal(ids) {
    var list = ITEMS.filter(function (i) { return ids.indexOf(i.id) >= 0; });
    var ok = list.filter(function (i) { return calcItem(i).chosen; });
    var boxes = load("cargo_boxes", []) || [];
    var md = document.getElementById("ctModal");
    md.innerHTML = '<div class="mb"><div class="spread" style="margin-bottom:10px"><h3 style="margin:0;color:var(--accent);display:flex;gap:8px;align-items:center">' + ic("box") + " Оформить в коробку</h3>"
      + '<button class="btn-secondary btn-small" data-ct="close">' + ic("x") + "</button></div>"
      + (ok.length < list.length ? '<p class="hint" style="color:var(--danger)">Без цены будут пропущены: ' + (list.length - ok.length) + " поз.</p>" : "")
      + '<div class="row"><label style="margin:0;min-width:80px">Коробка</label><select id="ctTBox" style="flex:1"><option value="new">＋ Новая коробка</option>' + boxes.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name || "Коробка") + "</option>"; }).join("") + "</select></div>"
      + '<div class="row" id="ctNewBoxRow"><label style="margin:0;min-width:80px">Название</label><input id="ctTName" placeholder="Заказ ' + new Date().toLocaleDateString("ru-RU") + '" style="flex:1"></div>'
      + '<div class="row"><label style="margin:0;min-width:80px">Трек</label><select id="ctTTrack" style="flex:1"><option value="new">＋ Новый трек</option></select></div>'
      + '<div class="row" id="ctNewTrackRow"><label style="margin:0;min-width:80px">Номер трека</label><input id="ctTCode" placeholder="необязательно" style="flex:1"></div>'
      + '<label style="display:flex;gap:7px;align-items:center;font-size:12.5px;margin:8px 0"><input type="checkbox" id="ctTRemove"' + (UI.removeAfter ? " checked" : "") + ' style="width:16px;height:16px;margin:0;accent-color:var(--accent)"> убрать позиции из корзины после переноса</label>'
      + '<div class="ct-total" style="margin:8px 0"><span>Позиций к переносу</span><b>' + ok.length + "</b></div>"
      + '<button class="block" data-ct="transfer-do" data-ids="' + ids.join(",") + '">' + ic("check") + " Перенести в коробку</button></div>";
    md.classList.add("on"); document.getElementById("ctScrim").classList.add("on");
    var bs = document.getElementById("ctTBox");
    function syncRows() {
      document.getElementById("ctNewBoxRow").style.display = bs.value === "new" ? "flex" : "none";
      var ts = document.getElementById("ctTTrack");
      var box = boxes.find(function (b) { return String(b.id) === bs.value; });
      ts.innerHTML = '<option value="new">＋ Новый трек</option>' + ((box && box.tracks) || []).map(function (t, i) { return '<option value="' + t.id + '">' + esc(t.trackCode || "Трек " + (i + 1)) + "</option>"; }).join("");
      document.getElementById("ctNewTrackRow").style.display = "flex";
    }
    bs.onchange = syncRows; syncRows();
  }
  function doTransfer(ids) {
    var list = ITEMS.filter(function (i) { return ids.indexOf(i.id) >= 0 && calcItem(i).chosen; });
    if (!list.length) { say("Нет позиций с ценой"); return; }
    var undo = snap();
    var boxes = load("cargo_boxes", []) || [];
    var bs = document.getElementById("ctTBox"), boxId = bs.value, box;
    if (boxId === "new") {
      var st = load("cargo_settings", {}) || {}, rr = st.rates || {};
      box = { id: uid(), name: (document.getElementById("ctTName").value || "Заказ " + new Date().toLocaleDateString("ru-RU")), schema: 4, cargoId: null, cellCode: "", tariff: null, status: "paid", date: new Date().toISOString().slice(0, 10), arrival: "", rateCNY: UI.rates.cny, rateUSDT: UI.rates.usdt, rateUSD: UI.rates.usd, totalWeight: "", tracksCount: "", commission: "", densityThreshold: "", tariffM3: "", tariffM3Cur: "USD", cargoTotal: "", cargoTotalCur: "CNY", cargoDel: "", cargoDelCur: "CNY", cargoPack: "", cargoPackCur: "CNY", cargoIns: "", cargoInsCur: "CNY", cargoTrans: "", cargoTransCur: "CNY", cargoOther: "", cargoOtherCur: "CNY", deliveryTK: "", currencyTK: "RUB", deliveryExtra: "", currencyExtra: "RUB", showDims: false, showCommission: false, infoCollapsed: false, tracks: [] };
      boxes.unshift(box); boxId = box.id;
    } else box = boxes.find(function (b) { return String(b.id) === boxId; });
    if (!box) { say("Коробка не найдена"); return; }
    box.tracks = box.tracks || [];
    var tId = document.getElementById("ctTTrack").value, track;
    if (tId === "new") { track = { id: uid(), trackCode: document.getElementById("ctTCode").value || "", weight: "", chinaDelivery: "", length: "", width: "", height: "", items: [] }; box.tracks.push(track); }
    else track = box.tracks.find(function (t) { return String(t.id) === tId; });
    if (!track) { track = { id: uid(), trackCode: "", weight: "", chinaDelivery: "", length: "", width: "", height: "", items: [] }; box.tracks.push(track); }
    track.items = track.items || [];
    var shipSum = 0, moved = 0;
    list.forEach(function (it) {
      var c = calcItem(it), o = c.chosen.o, q = c.q;
      var priceY = N(o.price) * rate(o.cur) / (N(UI.rates.cny) || 1);
      var priceR = N(o.price) * rate(o.cur);
      track.items.push({ id: uid(), name: it.name || "Товар", marketplaceUrl: o.url || "", priceCNY: String(r2(priceY * q)), priceRUB: String(r2(priceR * q)), qty: String(q), weightTotal: String(r2(N(it.weight) * q)), customRate: "", targetPrice: String(it.target || ""), note: (it.note || "") + (o.seller ? (it.note ? " | " : "") + o.seller : ""), defect: false, photos: (it.photos || []).slice() });
      shipSum += N(o.ship) * q; moved++;
      it.status = "ordered"; it.orderedAt = Date.now(); it.orderedBox = boxId;
    });
    track.chinaDelivery = String(r2(N(track.chinaDelivery) + shipSum));
    save("cargo_boxes", boxes);
    var remove = document.getElementById("ctTRemove").checked;
    UI.removeAfter = remove;
    if (remove) ITEMS = ITEMS.filter(function (i) { return ids.indexOf(i.id) < 0; });
    SEL = [];
    persist(); closeAll(); render();
    if (typeof renderBoxesList === "function") renderBoxesList();
    if (typeof currentBoxId !== "undefined" && String(currentBoxId) === String(boxId) && typeof openBox === "function") openBox(box.id);
    say("Перенесено позиций: " + moved + " · доставка по Китаю +" + fmt(shipSum) + " ¥", undo);
  }

  /* ---------- фото ---------- */
  function photoSheet() {
    var old = document.getElementById("ctSheet"); if (old) old.remove();
    var sh = document.createElement("div"); sh.id = "ctSheet";
    sh.innerHTML = '<div class="bk" data-ps="x"></div><div class="pn"><button data-ps="cam">' + ic("cam") + " Сфотографировать</button><button class='btn-secondary' data-ps='gal'>" + ic("img") + " Выбрать из галереи</button><button class='btn-secondary' data-ps='x'>Отмена</button></div>";
    document.body.appendChild(sh);
    sh.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ps]"); if (!b) return;
      var v = b.dataset.ps; sh.remove();
      if (v === "x") return;
      var inp = document.createElement("input");
      inp.type = "file"; inp.accept = "image/*";
      if (v === "cam") inp.setAttribute("capture", "environment"); else inp.multiple = true;
      inp.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(inp);
      inp.onchange = function () {
        var it = ITEMS.find(function (x) { return x.id === DRAWER; }); if (!it) return;
        var files = Array.prototype.slice.call(inp.files || []), left = files.length;
        files.forEach(function (f) {
          var done = function (src) { it.photos = (it.photos || []).concat([src]); if (--left === 0) { persist(); openDrawer(it.id); render(); } };
          if (typeof compressImage === "function") compressImage(f, done);
          else { var r = new FileReader(); r.onload = function (ev) { done(ev.target.result); }; r.readAsDataURL(f); }
        });
        inp.remove();
      };
      inp.click();
    });
  }

  /* ---------- CSV ---------- */
  function csv() {
    var rows = [["Товар", "Кол-во", "Вес/шт кг", "Статус", "Площадка", "Продавец", "Цена/шт", "Валюта", "Дост ¥/шт", "Итого ₽", "Лучший", "Ссылка"]];
    ITEMS.forEach(function (it) {
      var c = calcItem(it);
      if (!c.list.length) rows.push([it.name, it.qty, it.weight, it.status, "", "", "", "", "", "", "", ""]);
      c.list.forEach(function (x) { rows.push([it.name, c.q, it.weight, it.status, x.mp.n, x.o.seller || "", x.o.price, x.o.cur, x.o.ship || 0, r2(x.total), c.best && x.o.id === c.best.o.id ? "да" : "", x.o.url || ""]); });
    });
    var text = "\uFEFF" + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
    var b = new Blob([text], { type: "text/csv;charset=utf-8" }), u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u; a.download = "cart-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1200);
    say("CSV корзины скачан");
  }

  /* ---------- события ---------- */
  document.addEventListener("click", function (e) {
    var pick = e.target.closest("[data-pick]");
    if (pick) {
      var it = ITEMS.find(function (x) { return String(x.id) === pick.dataset.pick; });
      if (it) { it.offers.forEach(function (o) { o.chosen = String(o.id) === pick.dataset.off; }); persist(); render(); var el = document.querySelector('[data-pick="' + it.id + '"][data-off="' + pick.dataset.off + '"]'); if (el) el.classList.add("pulse"); say("Предложение выбрано"); }
      return;
    }
    var menu = e.target.closest("[data-menu]");
    if (menu) {
      e.stopPropagation();
      var dd = document.getElementById("ctm-" + menu.dataset.menu);
      var was = dd.classList.contains("open");
      document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); });
      if (was) return;
      var id = menu.dataset.menu;
      dd.innerHTML = '<button class="dd-item" data-open="' + id + '">' + ic("pencil") + " Править</button>"
        + '<button class="dd-item" data-transfer="' + id + '">' + ic("box") + " В коробку</button>"
        + '<button class="dd-item" data-ready="' + id + '">' + ic("check") + " Готов / снять</button>"
        + '<button class="dd-item" data-dup="' + id + '">' + ic("copy") + " Дублировать</button>"
        + '<div class="dd-sep"></div><button class="dd-item danger" data-del="' + id + '">' + ic("trash") + " Удалить</button>";
      dd.classList.add("open");
      return;
    }
    var t = e.target.closest("[data-ct],[data-open],[data-transfer],[data-ready],[data-dup],[data-del],[data-sel],[data-grip]");
    if (!t) { document.querySelectorAll("#modeCart .dropdown.open").forEach(function (d) { d.classList.remove("open"); }); return; }
    if (t.dataset.sel !== undefined) {
      var sid = +t.dataset.sel;
      if (t.checked) SEL = SEL.concat([sid]); else SEL = SEL.filter(function (x) { return x !== sid; });
      render(); return;
    }
    if (t.dataset.open) { e.stopPropagation(); openDrawer(+t.dataset.open); return; }
    if (t.dataset.transfer) { transferModal([+t.dataset.transfer]); return; }
    if (t.dataset.ready) { var i2 = ITEMS.find(function (x) { return x.id === +t.dataset.ready; }); i2.status = i2.status === "ready" ? "wishlist" : "ready"; persist(); render(); return; }
    if (t.dataset.dup) { var i3 = ITEMS.find(function (x) { return x.id === +t.dataset.dup; }); var cp = JSON.parse(JSON.stringify(i3)); cp.id = uid(); cp.created = Date.now(); cp.name += " (копия)"; cp.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp); persist(); render(); say("Позиция продублирована"); return; }
    if (t.dataset.del) { if (!confirm("Удалить позицию из корзины?")) return; var u = snap(); ITEMS = ITEMS.filter(function (x) { return x.id !== +t.dataset.del; }); persist(); render(); say("Позиция удалена", u); return; }
    var a = t.dataset.ct;
    if (a === "add") openDrawer(null);
    if (a === "close") closeAll();
    if (a === "savings") { UI.savings = !UI.savings; persist(); render(); }
    if (a === "compact") { UI.compact = !UI.compact; persist(); render(); }
    if (a === "csv") csv();
    if (a === "quick") {
      var url = document.getElementById("ctQUrl").value.trim(), nm = document.getElementById("ctQName").value.trim(), pr = N(document.getElementById("ctQPrice").value);
      if (!nm && !url) { say("Введи название или ссылку"); return; }
      var it = { id: uid(), name: nm || mp(url).n + " товар", qty: 1, weight: "", target: "", max: "", note: "", tags: "", status: "wishlist", created: Date.now(), photos: [], offers: url || pr ? [{ id: uid(), url: url, seller: "", price: pr || "", cur: "CNY", ship: "", chosen: true, history: [] }] : [] };
      ITEMS.unshift(it); persist(); render(); openDrawer(it.id); say("Позиция добавлена");
    }
    if (a === "sel-none") { SEL = []; render(); }
    if (a === "bulk-ready") { ITEMS.forEach(function (i) { if (SEL.indexOf(i.id) >= 0) i.status = "ready"; }); persist(); render(); say("Отмечено готовыми: " + SEL.length); }
    if (a === "bulk-copy") { var u2 = snap(); SEL.forEach(function (sid) { var s = ITEMS.find(function (x) { return x.id === sid; }); if (!s) return; var cp = JSON.parse(JSON.stringify(s)); cp.id = uid(); cp.created = Date.now(); cp.name += " (копия)"; cp.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp); }); persist(); render(); say("Дублировано: " + SEL.length, u2); }
    if (a === "bulk-del") { if (!confirm("Удалить выбранные позиции: " + SEL.length + "?")) return; var u3 = snap(); ITEMS = ITEMS.filter(function (i) { return SEL.indexOf(i.id) < 0; }); SEL = []; persist(); render(); say("Удалено: " + u3 ? SEL.length : 0, u3); }
    if (a === "bulk-transfer") transferModal(SEL.slice());
    if (a === "transfer-one") transferModal([DRAWER]);
    if (a === "transfer-do") doTransfer(t.dataset.ids.split(",").map(Number));
    if (a === "off-add") { var it4 = ITEMS.find(function (x) { return x.id === DRAWER; }); it4.offers = (it4.offers || []).concat([{ id: uid(), url: "", seller: "", price: "", cur: "CNY", ship: "", chosen: !it4.offers.length, history: [] }]); persist(); renderOffers(); renderSum(); render(); }
    if (a === "photo") photoSheet();
    if (a === "dup") { var i5 = ITEMS.find(function (x) { return x.id === DRAWER; }); var cp2 = JSON.parse(JSON.stringify(i5)); cp2.id = uid(); cp2.created = Date.now(); cp2.name += " (копия)"; cp2.offers.forEach(function (o) { o.id = uid(); }); ITEMS.unshift(cp2); persist(); render(); openDrawer(cp2.id); }
    if (a === "del") { if (!confirm("Удалить позицию?")) return; var u4 = snap(); ITEMS = ITEMS.filter(function (x) { return x.id !== DRAWER; }); persist(); closeAll(); render(); say("Позиция удалена", u4); }
    if (a === "view") { var v = VIEWS.find(function (x) { return String(x.id) === t.dataset.id; }); if (v) { UI.status = v.status; UI.mp = v.mp; UI.sort = v.sort; UI.q = v.q; UI.view = v.name; persist(); render(); } }
    if (a === "view-del") { e.stopPropagation(); VIEWS = VIEWS.filter(function (x) { return String(x.id) !== t.dataset.id; }); UI.view = ""; persist(); render(); }
    if (a === "view-all") { UI.status = "all"; UI.mp = "all"; UI.q = ""; UI.view = ""; persist(); render(); }
    if (a === "view-save") { var nm2 = prompt("Название вида:", "Мои закупки"); if (!nm2) return; VIEWS.push({ id: uid(), name: nm2, status: UI.status, mp: UI.mp, sort: UI.sort, q: UI.q }); UI.view = nm2; persist(); render(); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  /* ---------- перетаскивание позиций ---------- */
  document.addEventListener("pointerdown", function (e) {
    var g = e.target.closest("[data-grip]");
    var ttl = e.target.closest(".ct-title");
    if (!g && !ttl) return;
    if (e.target.closest("button,input,select,textarea,a")) return;
    var cardEl = (g || ttl).closest("[data-card]"); if (!cardEl) return;
    DRAG = { el: cardEl, id: +cardEl.dataset.card };
    var ghost = document.createElement("div"); ghost.className = "ct-ghost";
    ghost.innerHTML = ic("grip") + "<span>" + esc((ITEMS.find(function (x) { return x.id === DRAG.id; }) || {}).name || "Товар") + "</span>";
    document.body.appendChild(ghost); DRAG.ghost = ghost;
    DRAG.line = document.createElement("div"); DRAG.line.className = "ct-line";
    cardEl.classList.add("drag-slot");
    moveGhost(e);
  });
  function moveGhost(e) { if (DRAG && DRAG.ghost) { DRAG.ghost.style.left = (e.clientX - 24) + "px"; DRAG.ghost.style.top = (e.clientY - 24) + "px"; } }
  window.addEventListener("pointermove", function (e) {
    if (!DRAG) return;
    moveGhost(e);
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
    UI.sort = "new"; persist(); DRAG = null; render(); say("Порядок корзины сохранён");
  });
  window.addEventListener("pointercancel", function () { if (DRAG) { DRAG.el.classList.remove("drag-slot"); if (DRAG.line) DRAG.line.remove(); if (DRAG.ghost) DRAG.ghost.remove(); DRAG = null; } });

  function boot() { mount(); tabCount(); if (document.getElementById("modeCart") && document.getElementById("modeCart").classList.contains("active")) render(); }
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
