/* analytics.js — Аналитика закупок внутри калькулятора: KPI, графики, what-if, представления, bulk, drawer, undo, экспорт */
(function () {
  "use strict";
  if (window.__cargoAnalytics) return;
  window.__cargoAnalytics = true;

  var PALS = {
    mix: ['#3F6B4C', '#C08A2E', '#3E6B8A', '#2E7C6F', '#7A4A6B', '#B4503C', '#6B8F3E', '#A6467A'],
    forest: ['#3F6B4C', '#6B8F3E', '#2E7C6F', '#2F5239', '#8FA98F', '#C08A2E', '#3E6B8A', '#7A4A6B'],
    amber: ['#C08A2E', '#D9A93F', '#A9762F', '#8A6114', '#6B8F3E', '#3F6B4C', '#B4503C', '#3E6B8A'],
    steel: ['#3E6B8A', '#2E5C7A', '#2E7C6F', '#7A4A6B', '#3F6B4C', '#C08A2E', '#A6467A', '#6B8F3E']
  };
  var S = { period: 'all', cargo: 'all', q: '', group: 'box', metric: 'landed', kind: 'bar', top: 8, pal: 'mix', cur: 'RUB', def: false, ovCommOn: false, ovComm: 8, ovCargoOn: false, ovCargo: 350, ovCnyOn: false, ovCny: 12.5 };
  var DEMO = false, DEMOSEED = null, SORT = { k: 'landed', dir: -1 }, ROWS = [], BOXES = [], SEL = {}, HOTS = [], CURVIEW = -1;
  var EXCL = read('cargo_an_excl', []), VIEWS = read('cargo_an_views', []);
  var root = null, active = false;

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function read(k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function effCny() { return S.ovCnyOn ? S.ovCny : 12.5; }
  function money(v) { return S.cur === 'CNY' ? fmt(v / effCny()) + ' ¥' : fmt(v) + ' ₽'; }
  function mp(url) { var u = String(url || '').toLowerCase(); if (u.indexOf('taobao') >= 0 || u.indexOf('tmall') >= 0) return 'Taobao'; if (u.indexOf('1688') >= 0) return '1688'; if (u.indexOf('poizon') >= 0 || u.indexOf('dewu') >= 0) return 'Poizon'; if (u.indexOf('pinduoduo') >= 0 || u.indexOf('yangkeduo') >= 0) return 'Pinduoduo'; if (u.indexOf('jd.com') >= 0) return 'JD'; if (u.indexOf('aliexpress') >= 0) return 'AliExpress'; return u ? 'Ссылка' : 'Без ссылки'; }
  function pal() { return PALS[S.pal] || PALS.mix; }
  function metricVal(o) { return o[S.metric] || 0; }
  function metricLabel(v) { return S.metric === 'w' ? fmt(v) + ' кг' : money(v); }

  function seed(rand) {
    var names = ['Термос детский', 'Кресло велюр', 'Носки набор', 'Плед велюр', 'Глазок', 'Столик складной', 'Лампа LED', 'Органайзер', 'Чехол авто', 'Коврик детский'];
    var t = Date.now(), out = [];
    for (var b = 0; b < 3; b++) {
      var tracks = [];
      for (var tr = 0; tr < 2; tr++) {
        var items = [];
        for (var i = 0; i < 3; i++) {
          var nm = names[Math.floor((rand ? Math.random() : ((b * 7 + tr * 3 + i) % 10)) * 1) % names.length];
          var qty = rand ? 2 + Math.floor(Math.random() * 10) : [12, 8, 6, 4, 2, 10][(b + tr + i) % 6];
          var price = rand ? 30 + Math.floor(Math.random() * 1100) : [96, 52, 40, 88, 30, 47, 120, 380, 1040, 60][(b * 3 + tr + i) % 10];
          items.push({ name: nm, qty: String(qty), weightTotal: String((0.2 + ((b + tr + i) % 9) * 0.7).toFixed(1)), priceCNY: String(price), targetPrice: String(Math.round(price * 12.5 * 2.2)), marketplaceUrl: ['https://detail.1688.com/offer/1.html', 'https://item.taobao.com/item.htm?id=2', 'https://mobile.yangkeduo.com/goods.html?goods_id=3'][(b + tr + i) % 3] });
        }
        tracks.push({ id: b * 10 + tr, trackCode: 'TR-' + (b + 1) + (tr + 1), chinaDelivery: String(60 + b * 90), weight: String(8 + b * 40), items: items });
      }
      out.push({ id: b + 1, name: 'Заказ №' + (14 + b) + ' · ' + ['книги', 'мебель', 'текстиль'][b], cargoId: (b % 2) + 1, status: ['transit', 'warehouse', 'paid'][b], date: new Date(t - (20 - b * 9) * 864e5).toISOString().slice(0, 10), rateCNY: '12.5', commission: '8', cargoTotal: String(2600 + b * 3600), cargoTotalCur: 'CNY', tracks: tracks });
    }
    return out;
  }
  function rates(b) { var c = S.ovCnyOn ? S.ovCny : (N(b.rateCNY) || 12.5); return { cny: c, usd: N(b.rateUSD) || 90, usdt: N(b.rateUSDT) || 92 }; }
  function rub(a, c, r) { if (c === 'RUB') return N(a); if (c === 'CNY') return N(a) * r.cny; if (c === 'USD') return N(a) * r.usd; if (c === 'USDT') return N(a) * r.usdt; return 0; }
  function cargoRub(b, r, wsum) { if (S.ovCargoOn) return wsum * S.ovCargo; var t = N(b.cargoTotal) ? rub(b.cargoTotal, b.cargoTotalCur || 'CNY', r) : (rub(b.cargoDel, b.cargoDelCur, r) + rub(b.cargoPack, b.cargoPackCur, r) + rub(b.cargoIns, b.cargoInsCur, r) + rub(b.cargoTrans, b.cargoTransCur, r) + rub(b.cargoOther, b.cargoOtherCur, r)); return t + rub(b.deliveryTK, b.currencyTK, r) + rub(b.deliveryExtra, b.currencyExtra, r); }
  function cargoName(id) { var c = read('cargo_companies', []).find(function (x) { return x && x.id === id; }); return c ? c.name : (DEMO ? (id === 1 ? 'Union cargo' : 'Прямой контейнер') : 'Без карго'); }

  function build() {
    var boxes = DEMO ? (DEMOSEED || seed(false)) : read('cargo_boxes', []);
    if (!Array.isArray(boxes)) boxes = [];
    var cutoff = S.period === 'all' ? 0 : Date.now() - Number(S.period) * 864e5;
    ROWS = []; BOXES = [];
    boxes.forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      if (cutoff && new Date(b.date || 0).getTime() < cutoff) return;
      if (S.cargo !== 'all' && String(b.cargoId) !== S.cargo) return;
      var r = rates(b), comm = (S.ovCommOn ? S.ovComm : N(b.commission)) / 100;
      var items = [], china = 0, goods = 0, wsum = 0, qsum = 0;
      (b.tracks || []).forEach(function (t, ti) {
        china += rub(t.chinaDelivery, 'CNY', r);
        (t.items || []).forEach(function (i, ii) {
          if (i.defect && !S.def) return;
          var qty = Math.max(1, parseInt(i.qty) || 1), g = N(i.priceRUB) || N(i.priceCNY) * (N(i.customRate) || r.cny), w = N(i.weightTotal);
          goods += g; wsum += w; qsum += qty;
          items.push({ key: b.id + ':' + (t.id != null ? t.id : ti) + ':' + ii, box: b.name, boxId: b.id, cargo: cargoName(b.cargoId), track: t.trackCode || '', name: i.name || 'Товар', qty: qty, w: w, goods: g, target: N(i.targetPrice) * qty, url: i.marketplaceUrl || '', date: b.date, mp: mp(i.marketplaceUrl), defect: !!i.defect });
        });
      });
      if (!items.length) return;
      var cargo = cargoRub(b, r, wsum), base = wsum > 0 ? wsum : qsum, bl = 0, bm = 0;
      items.forEach(function (it) {
        var share = base > 0 ? (wsum > 0 ? it.w / base : it.qty / base) : 1 / items.length;
        it.china = china * share; it.cargo = cargo * share; it.comm = (goods * comm) * share;
        it.landed = it.goods + it.china + it.cargo + it.comm; it.unit = it.landed / it.qty; it.margin = it.target - it.landed;
        it.excl = EXCL.indexOf(it.key) >= 0;
        if (S.q && ((it.name + ' ' + it.track + ' ' + it.box).toLowerCase().indexOf(S.q) < 0)) return;
        if (it.excl) return;
        ROWS.push(it); bl += it.landed; bm += it.margin;
      });
      BOXES.push({ name: b.name, cargo: cargoName(b.cargoId), date: b.date, landed: bl, margin: bm, items: items.length, weight: wsum });
    });
  }

  /* ---------- стили ---------- */
  var css = ""
    + "#modeAnalytics{--a-bg:#F2F0E9;--a-surface:#FBFAF6;--a-card:#fff;--a-ink:#26251F;--a-ink2:#6B675B;--a-ink3:#9B9689;--a-green:#3F6B4C;--a-green-d:#2F5239;--a-green-s:#E4EDE5;--a-amber:#C08A2E;--a-amber-s:#F7EEDC;--a-clay:#B4503C;--a-steel:#3E6B8A;--a-steel-s:#E3EBF1;--a-teal:#2E7C6F;--a-plum:#7A4A6B;--a-line:#E0DBCC}"
    + "#modeAnalytics .an-shell{display:grid;grid-template-columns:288px 1fr;gap:14px;align-items:start}"
    + "#modeAnalytics .an-ctl{position:sticky;top:70px;max-height:calc(100vh - 96px);overflow:auto;background:var(--a-card);border:1px solid var(--a-line);border-left:3px solid var(--a-green);border-radius:4px;padding:14px;scrollbar-width:thin;scrollbar-color:var(--a-green) var(--a-surface)}"
    + "#modeAnalytics .an-ctl::-webkit-scrollbar{width:9px}"
    + "#modeAnalytics .an-ctl::-webkit-scrollbar-track{background:var(--a-surface)}"
    + "#modeAnalytics .an-ctl::-webkit-scrollbar-thumb{background:var(--a-green);border:2px solid var(--a-surface);border-radius:6px}"
    + "#modeAnalytics .an-ctl::-webkit-scrollbar-thumb:hover{background:var(--a-amber)}"
    + "#modeAnalytics .an-h{font:700 11px inherit;letter-spacing:.7px;text-transform:uppercase;color:var(--a-green-d);margin:14px 0 8px;padding-top:10px;border-top:1px dashed var(--a-line)}"
    + "#modeAnalytics .an-h:first-child{margin-top:0;padding-top:0;border:none}"
    + "#modeAnalytics label.an-cl{display:block;font:600 11px inherit;color:var(--a-ink2);margin:8px 0 4px}"
    + "#modeAnalytics select,#modeAnalytics input[type=search]{width:100%;padding:8px 9px;border:1px solid var(--a-line);border-radius:3px;background:var(--a-surface);font:13px inherit;color:var(--a-ink)}"
    + "#modeAnalytics select:focus,#modeAnalytics input:focus{outline:2px solid var(--a-amber);outline-offset:1px}"
    + "#modeAnalytics .an-step{display:flex;align-items:center;gap:6px}"
    + "#modeAnalytics .an-step button{width:30px;height:30px;border:1px solid var(--a-line);border-radius:3px;background:var(--a-surface);font:700 15px inherit;color:var(--a-green-d);cursor:pointer}"
    + "#modeAnalytics .an-step button:hover{border-color:var(--a-green);background:var(--a-green-s)}"
    + "#modeAnalytics .an-step b{flex:1;text-align:center;font:700 14px inherit;color:var(--a-green-d)}"
    + "#modeAnalytics input[type=range]{width:100%;height:20px;-webkit-appearance:none;appearance:none;background:none;margin:2px 0;cursor:pointer}"
    + "#modeAnalytics input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:3px;background:linear-gradient(90deg,var(--a-green),#6B8F3E,var(--a-amber))}"
    + "#modeAnalytics input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-5.5px;border-radius:50%;background:var(--a-surface);border:2.5px solid var(--a-green);box-shadow:0 1px 5px rgba(38,37,31,.35)}"
    + "#modeAnalytics input[type=range]::-moz-range-track{height:5px;border-radius:3px;background:linear-gradient(90deg,var(--a-green),#6B8F3E,var(--a-amber))}"
    + "#modeAnalytics input[type=range]::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:var(--a-surface);border:2.5px solid var(--a-green)}"
    + "#modeAnalytics .an-rv{display:flex;justify-content:space-between;font:600 11px inherit;color:var(--a-ink2)}"
    + "#modeAnalytics .an-rv b{color:var(--a-green-d)}"
    + "#modeAnalytics .an-tg{display:flex;align-items:center;justify-content:space-between;gap:8px;font:600 12px inherit;color:var(--a-ink2);padding:6px 0;border-top:1px solid var(--a-surface)}"
    + "#modeAnalytics .an-sw{position:relative;width:36px;height:19px;flex:none}"
    + "#modeAnalytics .an-sw input{opacity:0;width:0;height:0;position:absolute}"
    + "#modeAnalytics .an-sl{position:absolute;inset:0;background:#D8D2C2;border-radius:19px;cursor:pointer;transition:.2s}"
    + "#modeAnalytics .an-sl:before{content:'';position:absolute;width:13px;height:13px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}"
    + "#modeAnalytics .an-sw input:checked+.an-sl{background:var(--a-green)}"
    + "#modeAnalytics .an-sw input:checked+.an-sl:before{transform:translateX(17px)}"
    + "#modeAnalytics .an-btn{background:var(--a-green);color:#fff;border:none;padding:9px 12px;border-radius:3px;font:700 12.5px inherit;cursor:pointer;width:100%;margin-top:6px;transition:filter .15s,transform .1s}"
    + "#modeAnalytics .an-btn:hover{filter:brightness(1.1)} #modeAnalytics .an-btn:active{transform:translateY(1px)}"
    + "#modeAnalytics .an-btn.sec{background:var(--a-card);color:var(--a-green-d);border:1.5px solid var(--a-green)}"
    + "#modeAnalytics .an-btn.amb{background:linear-gradient(150deg,var(--a-amber),#D9A93F);color:#241C08}"
    + "#modeAnalytics .an-btn.dgr{background:var(--a-clay)}"
    + "#modeAnalytics .an-btnrow{display:grid;grid-template-columns:1fr 1fr;gap:6px}"
    + "#modeAnalytics .an-badge{display:none;margin-top:8px;padding:6px 8px;border-radius:3px;background:var(--a-amber-s);border:1px solid var(--a-amber);color:#8A6114;font:700 11px inherit}"
    + "#modeAnalytics .an-badge.on{display:block}"
    + "#modeAnalytics .an-views{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px}"
    + "#modeAnalytics .an-vchip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--a-line);border-radius:3px;background:var(--a-card);font:600 12px inherit;color:var(--a-green-d);cursor:grab}"
    + "#modeAnalytics .an-vchip.on{background:var(--a-green);color:#fff;border-color:var(--a-green)}"
    + "#modeAnalytics .an-vchip button{border:none;background:none;color:inherit;cursor:pointer;font:700 12px inherit;padding:0 2px}"
    + "#modeAnalytics .an-vchip.drag{opacity:.4}"
    + "#modeAnalytics .an-demo{background:var(--a-amber-s);border:1px solid var(--a-amber);border-radius:4px;padding:10px 13px;margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px}"
    + "#modeAnalytics .an-demo .an-btn{width:auto;margin:0}"
    + "#modeAnalytics .an-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}"
    + "#modeAnalytics .an-kpi{background:var(--a-card);border:1px solid var(--a-line);border-top:3px solid var(--a-green);border-radius:4px;padding:11px 13px;animation:anRise .5s ease-out both}"
    + "#modeAnalytics .an-kpi:nth-child(2){border-top-color:var(--a-amber)} #modeAnalytics .an-kpi:nth-child(3){border-top-color:var(--a-steel)} #modeAnalytics .an-kpi:nth-child(4){border-top-color:var(--a-teal)} #modeAnalytics .an-kpi:nth-child(5){border-top-color:var(--a-plum)} #modeAnalytics .an-kpi:nth-child(6){border-top-color:var(--a-clay)}"
    + "#modeAnalytics .an-kpi b{display:block;font-size:20px;color:var(--a-green-d);font-variant-numeric:tabular-nums;letter-spacing:-.4px}"
    + "#modeAnalytics .an-kpi span{font-size:11px;color:var(--a-ink2)}"
    + "@keyframes anRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}"
    + "#modeAnalytics .an-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}"
    + "#modeAnalytics .an-panel{background:var(--a-card);border:1px solid var(--a-line);border-radius:4px;padding:13px;animation:anRise .5s ease-out both}"
    + "#modeAnalytics .an-panel h3{margin:0 0 9px;font-size:12px;color:var(--a-green-d);text-transform:uppercase;letter-spacing:.6px;display:flex;justify-content:space-between;align-items:center}"
    + "#modeAnalytics .an-panel h3 button{border:none;background:none;color:var(--a-steel);font:700 11px inherit;cursor:pointer}"
    + "#modeAnalytics .an-panel canvas{width:100%;height:210px;display:block}"
    + "#modeAnalytics .an-panel.wide{grid-column:1/-1}"
    + "#modeAnalytics .an-legend{display:flex;gap:9px;flex-wrap:wrap;font-size:11px;color:var(--a-ink2);margin-top:7px}"
    + "#modeAnalytics .an-legend i{width:9px;height:9px;border-radius:2px;display:inline-block;margin-right:4px}"
    + "#modeAnalytics .an-bulk{display:none;gap:8px;align-items:center;flex-wrap:wrap;background:var(--a-steel-s);border:1px solid var(--a-steel);border-radius:4px;padding:8px 11px;margin-bottom:10px}"
    + "#modeAnalytics .an-bulk.on{display:flex}"
    + "#modeAnalytics .an-bulk b{color:var(--a-steel);font-size:13px}"
    + "#modeAnalytics .an-bulk .an-btn{width:auto;margin:0;padding:7px 11px}"
    + "#modeAnalytics table{width:100%;border-collapse:collapse;font-size:12.5px}"
    + "#modeAnalytics th,#modeAnalytics td{border-bottom:1px solid var(--a-line);padding:7px 8px;text-align:left;white-space:nowrap}"
    + "#modeAnalytics th{cursor:pointer;color:var(--a-green-d);font-size:11px;text-transform:uppercase;letter-spacing:.4px;user-select:none}"
    + "#modeAnalytics th:hover{color:var(--a-amber)}"
    + "#modeAnalytics td.num,#modeAnalytics th.num{text-align:right;font-variant-numeric:tabular-nums}"
    + "#modeAnalytics tbody tr{cursor:pointer}"
    + "#modeAnalytics tbody tr:hover td{background:var(--a-green-s)}"
    + "#modeAnalytics .an-tblwrap{overflow:auto;max-height:430px;border:1px solid var(--a-line);border-radius:4px;scrollbar-width:thin;scrollbar-color:var(--a-green) var(--a-surface)}"
    + "#modeAnalytics .an-tblwrap::-webkit-scrollbar{width:10px;height:10px}"
    + "#modeAnalytics .an-tblwrap::-webkit-scrollbar-track{background:var(--a-surface)}"
    + "#modeAnalytics .an-tblwrap::-webkit-scrollbar-thumb{background:var(--a-green);border:2px solid var(--a-surface);border-radius:6px}"
    + "#modeAnalytics .an-tblwrap::-webkit-scrollbar-thumb:hover{background:var(--a-amber)}"
    + "#anTip{position:fixed;z-index:90;pointer-events:none;background:#26251F;color:#fff;font:12px inherit;padding:6px 9px;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.3);display:none;max-width:250px}"
    + "#anScrim{position:fixed;inset:0;background:rgba(38,37,31,.45);backdrop-filter:blur(2px);z-index:200;display:none}"
    + "#anScrim.on{display:block}"
    + "#anDrawer{position:fixed;top:0;right:0;bottom:0;width:min(400px,100%);background:#fff;border-left:1px solid #E0DBCC;z-index:210;transform:translateX(103%);transition:transform .25s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;box-shadow:-16px 0 44px rgba(38,37,31,.25)}"
    + "#anDrawer.on{transform:none}"
    + "#anDrawer .hd{display:flex;gap:8px;align-items:center;padding:13px 15px;border-bottom:1px solid #E0DBCC;background:#FBFAF6}"
    + "#anDrawer .hd h3{margin:0;font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#2F5239}"
    + "#anDrawer .bd{padding:15px;overflow:auto;flex:1;scrollbar-width:thin;scrollbar-color:#3F6B4C #FBFAF6}"
    + "#anDrawer .bd::-webkit-scrollbar{width:9px}"
    + "#anDrawer .bd::-webkit-scrollbar-thumb{background:#3F6B4C;border:2px solid #FBFAF6;border-radius:6px}"
    + "#anDrawer .drow{display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px dashed #E0DBCC}"
    + "#anDrawer .drow b{font-variant-numeric:tabular-nums;color:#2F5239}"
    + "#anDrawer .dbar{height:9px;border-radius:3px;overflow:hidden;display:flex;margin:10px 0;background:#FBFAF6}"
    + "#anDrawer .dbar i{display:block;height:100%}"
    + "#anDrawer .an-btn{background:#3F6B4C;color:#fff;border:none;padding:9px 12px;border-radius:3px;font:700 12.5px inherit;cursor:pointer;width:100%;margin-top:6px}"
    + "#anDrawer .an-btn.sec{background:#fff;color:#2F5239;border:1.5px solid #3F6B4C}"
    + "#anDrawer .an-btn.dgr{background:#B4503C}"
    + "#anToasts{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:300;display:flex;flex-direction:column;gap:8px;align-items:center}"
    + "#anToasts .toast{display:flex;gap:10px;align-items:center;background:#26251F;color:#fff;font:13px inherit;padding:10px 14px;border-radius:4px;border-left:3px solid #C08A2E;box-shadow:0 14px 36px rgba(0,0,0,.35);animation:anRise .3s ease-out}"
    + "#anToasts .toast button{border:1px solid rgba(255,255,255,.4);background:none;color:#fff;font:700 12px inherit;padding:5px 10px;border-radius:3px;cursor:pointer}"
    + "@media(max-width:960px){#modeAnalytics .an-shell{grid-template-columns:1fr}#modeAnalytics .an-ctl{position:static;max-height:none}#modeAnalytics .an-grid{grid-template-columns:1fr}}";
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- монтаж вкладки и режима ---------- */
  function mount() {
    if (document.getElementById('modeAnalytics')) { root = document.getElementById('modeAnalytics'); return; }
    var tabs = document.querySelectorAll('.tabs'), row = tabs[1] || tabs[0];
    if (row) {
      var t = document.createElement('div');
      t.className = 'tab'; t.setAttribute('data-mode', 'Analytics');
      t.innerHTML = (typeof ic === 'function' ? ic('trend') : '') + ' Аналитика';
      t.addEventListener('click', function () { switchMode('Analytics'); });
      row.appendChild(t);
    }
    root = document.createElement('div');
    root.id = 'modeAnalytics'; root.className = 'mode';
    root.innerHTML = ""
      + '<div class="an-views" id="anViews"></div>'
      + '<div class="an-demo" id="anDemo" style="display:none">Показаны демонстрационные данные. Реальные коробки появятся автоматически после создания в калькуляторе. <button class="an-btn sec" id="anReal">Вернуть мои данные</button></div>'
      + '<div class="an-shell">'
      + '<aside class="an-ctl">'
      + '<div class="an-h">Фильтры</div>'
      + '<label class="an-cl">Период</label><select id="anPeriod"><option value="all">Всё время</option><option value="30">30 дней</option><option value="90">90 дней</option><option value="365">Год</option></select>'
      + '<label class="an-cl">Карго</label><select id="anCargo"><option value="all">Все карго</option></select>'
      + '<label class="an-cl">Поиск</label><input type="search" id="anQ" placeholder="товар, трек, коробка">'
      + '<div class="an-tg"><span>Включая брак</span><label class="an-sw"><input type="checkbox" id="anDef"><span class="an-sl"></span></label></div>'
      + '<div class="an-h">Графики</div>'
      + '<label class="an-cl">Группировка</label><select id="anGroup"><option value="box">По коробкам</option><option value="cargo">По карго</option><option value="month">По месяцам</option><option value="mp">По площадкам</option></select>'
      + '<label class="an-cl">Метрика</label><select id="anMetric"><option value="landed">Себестоимость</option><option value="goods">Товары</option><option value="cargo">Карго</option><option value="margin">Маржа</option><option value="w">Вес</option></select>'
      + '<label class="an-cl">Вид графика групп</label><select id="anKind"><option value="bar">Столбцы</option><option value="line">Линия</option></select>'
      + '<label class="an-cl">Топ товаров</label><div class="an-step"><button id="anTopM">−</button><b id="anTopV">8</b><button id="anTopP">＋</button></div>'
      + '<label class="an-cl">Палитра графиков</label><select id="anPal"><option value="mix">Смешанная (8 цветов)</option><option value="forest">Лесная</option><option value="amber">Янтарная</option><option value="steel">Стальная</option></select>'
      + '<label class="an-cl">Валюта</label><select id="anCur"><option value="RUB">₽ рубли</option><option value="CNY">¥ юани</option></select>'
      + '<div class="an-h">What-if моделирование</div>'
      + '<div class="an-tg"><span>Своя комиссия %</span><label class="an-sw"><input type="checkbox" id="anOvCommOn"><span class="an-sl"></span></label></div>'
      + '<div class="an-rv"><span>Комиссия</span><b id="anOvCommV">8%</b></div><input type="range" id="anOvComm" min="0" max="25" step="0.5" value="8">'
      + '<div class="an-tg"><span>Своя ставка карго ₽/кг</span><label class="an-sw"><input type="checkbox" id="anOvCargoOn"><span class="an-sl"></span></label></div>'
      + '<div class="an-rv"><span>Ставка</span><b id="anOvCargoV">350 ₽/кг</b></div><input type="range" id="anOvCargo" min="0" max="1000" step="10" value="350">'
      + '<div class="an-tg"><span>Свой курс ¥</span><label class="an-sw"><input type="checkbox" id="anOvCnyOn"><span class="an-sl"></span></label></div>'
      + '<div class="an-rv"><span>Курс</span><b id="anOvCnyV">12.5</b></div><input type="range" id="anOvCny" min="8" max="20" step="0.1" value="12.5">'
      + '<div class="an-badge" id="anBadge">What-if активен: цифры пересчитаны по вашим параметрам</div>'
      + '<div class="an-h">Действия</div>'
      + '<div class="an-btnrow"><button class="an-btn sec" id="anReset">Сброс</button><button class="an-btn amb" id="anRand">Рандом демо</button></div>'
      + '<button class="an-btn sec" id="anDemoBtn">Демо-данные</button>'
      + '<button class="an-btn sec" id="anSaveView">💾 Сохранить представление</button>'
      + '<button class="an-btn" id="anCsvItems">⬇ Excel: товары</button>'
      + '<button class="an-btn" id="anCsvSum">⬇ Excel: коробки</button>'
      + '<button class="an-btn sec" id="anPng">🖼 PNG: структура</button>'
      + '</aside>'
      + '<div class="an-main">'
      + '<div class="an-kpis" id="anKpis"></div>'
      + '<div class="an-bulk" id="anBulk"><b id="anBulkN"></b><button class="an-btn dgr" id="anBulkExcl">Исключить выбранные</button><button class="an-btn sec" id="anBulkBack">Вернуть в анализ</button><button class="an-btn sec" id="anBulkNone">Снять выделение</button></div>'
      + '<div class="an-grid">'
      + '<div class="an-panel"><h3>Структура себестоимости <button id="anPngHint">png ↓</button></h3><canvas id="anDonut"></canvas><div class="an-legend" id="anLeg"></div></div>'
      + '<div class="an-panel"><h3 id="anHGroup">Расходы по коробкам</h3><canvas id="anGroupC"></canvas></div>'
      + '<div class="an-panel"><h3>Динамика по месяцам</h3><canvas id="anMonth"></canvas></div>'
      + '<div class="an-panel"><h3 id="anHTop">Топ товаров</h3><canvas id="anTop"></canvas></div>'
      + '<div class="an-panel wide"><h3>Сравнение карго-компаний</h3><div class="an-tblwrap"><table id="anTCargo"></table></div></div>'
      + '<div class="an-panel wide"><h3>Товары <span style="font:600 11px inherit;color:var(--a-ink3)">клик — детали · чекбокс — массовые действия</span></h3><div class="an-tblwrap"><table id="anTItems"></table></div></div>'
      + '</div></div></div>';
    var anchor = document.querySelector('.scroll-btns') || document.querySelector('.fab');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(root, anchor); else document.body.appendChild(root);
    var sc = document.createElement('div'); sc.id = 'anScrim'; sc.addEventListener('click', closeDrawer); document.body.appendChild(sc);
    var dr = document.createElement('aside'); dr.id = 'anDrawer'; dr.innerHTML = '<div class="hd"><h3 id="anDTitle"></h3><button class="an-btn sec" style="width:auto;margin:0;padding:6px 10px" id="anDClose">✕</button></div><div class="bd" id="anDBody"></div>'; document.body.appendChild(dr);
    var tp = document.createElement('div'); tp.id = 'anTip'; document.body.appendChild(tp);
    var ts = document.createElement('div'); ts.id = 'anToasts'; document.body.appendChild(ts);
    var orig = window.switchMode;
    window.switchMode = function (m) { orig(m); active = (m === 'Analytics'); if (active) render(); };
    bind();
  }

  /* ---------- графики ---------- */
  function ctx(id) { var c = document.getElementById(id); if (!c) return null; var dpr = Math.min(2, window.devicePixelRatio || 1); var w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null; c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr); var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); return { g: g, w: w, h: h, c: c }; }
  function hot(c, x, y, w, h, label) { HOTS.push({ c: c, x: x, y: y, w: w, h: h, label: label }); }
  function donut() {
    var o = ctx('anDonut'); if (!o) return; var g = o.g; HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    var s = { goods: 0, china: 0, cargo: 0, comm: 0 }; ROWS.forEach(function (r) { s.goods += r.goods; s.china += r.china; s.cargo += r.cargo; s.comm += r.comm; });
    var total = s.goods + s.china + s.cargo + s.comm;
    var keys = [['goods', 'Товар', pal()[0]], ['china', 'Китай', pal()[1]], ['cargo', 'Карго', pal()[2]], ['comm', 'Комиссия', pal()[4]]];
    var cx = o.w / 2, cy = o.h / 2, R = Math.min(o.w, o.h) / 2 - 8, r0 = R * 0.62, a = -Math.PI / 2;
    if (total <= 0) { g.fillStyle = '#9B9689'; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('Нет данных', cx, cy); return; }
    keys.forEach(function (k) { var v = s[k[0]]; if (v <= 0) return; var a2 = a + (v / total) * Math.PI * 2; g.beginPath(); g.arc(cx, cy, R, a, a2); g.arc(cx, cy, r0, a2, a, true); g.closePath(); g.fillStyle = k[2]; g.fill(); hot(o.c, cx - R, cy - R, 2 * R, 2 * R, k[1] + ': ' + money(v) + ' (' + Math.round(v / total * 100) + '%)'); a = a2; });
    g.fillStyle = '#2F5239'; g.font = '700 15px sans-serif'; g.textAlign = 'center'; g.fillText(money(total), cx, cy);
    g.fillStyle = '#6B675B'; g.font = '11px sans-serif'; g.fillText('себестоимость', cx, cy + 15);
    document.getElementById('anLeg').innerHTML = keys.map(function (k) { return '<span><i style="background:' + k[2] + '"></i>' + k[1] + '</span>'; }).join('');
  }
  function groupData() {
    var m = {};
    ROWS.forEach(function (r) { var k = S.group === 'box' ? r.box : S.group === 'cargo' ? r.cargo : S.group === 'month' ? (r.date || '').slice(0, 7) || '—' : r.mp; m[k] = (m[k] || 0) + metricVal(r); });
    var keys = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
    if (S.group === 'month') keys = Object.keys(m).sort();
    return { keys: keys, vals: keys.map(function (k) { return m[k]; }) };
  }
  function groupChart() {
    var d = groupData();
    document.getElementById('anHGroup').textContent = ({ box: 'Расходы по коробкам', cargo: 'Расходы по карго', month: 'Расходы по месяцам', mp: 'Расходы по площадкам' })[S.group];
    var o = ctx('anGroupC'); if (!o) return; var g = o.g; HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    if (!d.keys.length) { g.fillStyle = '#9B9689'; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('Нет данных', o.w / 2, o.h / 2); return; }
    var vals = d.vals, max = Math.max.apply(null, vals.map(Math.abs)) || 1;
    if (S.kind === 'line') {
      var pad = 34, step = d.keys.length > 1 ? (o.w - pad * 2) / (d.keys.length - 1) : 0;
      g.beginPath(); d.keys.forEach(function (k, i) { var x = pad + i * step, y = o.h - 30 - (Math.abs(vals[i]) / max) * (o.h - 60); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokeStyle = pal()[0]; g.lineWidth = 2.5; g.stroke();
      g.lineTo(pad + (d.keys.length - 1) * step, o.h - 30); g.lineTo(pad, o.h - 30); g.closePath();
      var gr = g.createLinearGradient(0, 0, 0, o.h); gr.addColorStop(0, pal()[0] + '44'); gr.addColorStop(1, pal()[0] + '05'); g.fillStyle = gr; g.fill();
      d.keys.forEach(function (k, i) { var x = pad + i * step, y = o.h - 30 - (Math.abs(vals[i]) / max) * (o.h - 60); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = pal()[1]; g.fill(); g.fillStyle = '#6B675B'; g.font = '10px sans-serif'; g.textAlign = 'center'; g.fillText(k.length > 8 ? k.slice(0, 7) + '…' : k, x, o.h - 14); hot(o.c, x - 9, y - 9, 18, 18, k + ': ' + metricLabel(vals[i])); });
    } else {
      var pad2 = 26, bw = (o.w - pad2 * 2) / d.keys.length;
      d.keys.forEach(function (k, i) {
        var v = vals[i], h = (Math.abs(v) / max) * (o.h - 52), x = pad2 + i * bw + bw * 0.14, y = o.h - 30 - h, w = bw * 0.72;
        var col = v < 0 ? '#B4503C' : pal()[i % pal().length];
        var gr2 = g.createLinearGradient(0, y, 0, o.h - 30); gr2.addColorStop(0, col); gr2.addColorStop(1, col + '55'); g.fillStyle = gr2; g.fillRect(x, y, w, h);
        g.fillStyle = '#6B675B'; g.font = '10px sans-serif'; g.textAlign = 'center';
        g.fillText(k.length > 10 ? k.slice(0, 9) + '…' : k, x + w / 2, o.h - 16);
        g.fillText(Math.round(v).toLocaleString('ru-RU'), x + w / 2, y - 4);
        hot(o.c, x, y, w, h, k + ': ' + metricLabel(v));
      });
    }
  }
  function monthLine() {
    var o = ctx('anMonth'); if (!o) return; var g = o.g; HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    var m = {}; ROWS.forEach(function (r) { var k = (r.date || '').slice(0, 7) || '—'; m[k] = (m[k] || 0) + r.landed; });
    var keys = Object.keys(m).sort(); if (!keys.length) { g.fillStyle = '#9B9689'; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('Нет данных', o.w / 2, o.h / 2); return; }
    var vals = keys.map(function (k) { return m[k]; }), max = Math.max.apply(null, vals) || 1, pad = 34, step = keys.length > 1 ? (o.w - pad * 2) / (keys.length - 1) : 0;
    g.strokeStyle = '#E0DBCC'; g.beginPath(); g.moveTo(pad, o.h - 30); g.lineTo(o.w - pad, o.h - 30); g.stroke();
    g.beginPath(); keys.forEach(function (k, i) { var x = pad + i * step, y = o.h - 30 - (vals[i] / max) * (o.h - 60); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.strokeStyle = pal()[2]; g.lineWidth = 2.5; g.stroke();
    g.lineTo(pad + (keys.length - 1) * step, o.h - 30); g.lineTo(pad, o.h - 30); g.closePath();
    var gr = g.createLinearGradient(0, 0, 0, o.h); gr.addColorStop(0, pal()[2] + '44'); gr.addColorStop(1, pal()[2] + '05'); g.fillStyle = gr; g.fill();
    keys.forEach(function (k, i) { var x = pad + i * step, y = o.h - 30 - (vals[i] / max) * (o.h - 60); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = pal()[1]; g.fill(); g.fillStyle = '#6B675B'; g.font = '10px sans-serif'; g.textAlign = 'center'; g.fillText(k, x, o.h - 14); hot(o.c, x - 9, y - 9, 18, 18, k + ': ' + money(vals[i])); });
  }
  function topChart() {
    var o = ctx('anTop'); if (!o) return; var g = o.g; HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    var top = ROWS.slice().sort(function (a, b) { return metricVal(b) - metricVal(a); }).slice(0, S.top);
    document.getElementById('anHTop').textContent = 'Топ товаров · ' + S.top;
    if (!top.length) { g.fillStyle = '#9B9689'; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('Нет данных', o.w / 2, o.h / 2); return; }
    var max = Math.max.apply(null, top.map(function (r) { return Math.abs(metricVal(r)); })) || 1, rh = (o.h - 10) / top.length;
    top.forEach(function (r, i) {
      var v = metricVal(r), w = (Math.abs(v) / max) * (o.w - 150), y = i * rh + 4, x = 140, h = rh - 8;
      var col = v < 0 ? '#B4503C' : pal()[i % pal().length];
      g.fillStyle = col; g.fillRect(x, y, w, h);
      g.fillStyle = '#26251F'; g.font = '11px sans-serif'; g.textAlign = 'right'; g.fillText(r.name.length > 18 ? r.name.slice(0, 17) + '…' : r.name, x - 8, y + h / 2 + 4);
      g.fillStyle = '#6B675B'; g.textAlign = 'left'; g.fillText(metricLabel(v), x + w + 6, y + h / 2 + 4);
      hot(o.c, x, y, w, h, r.name + ' (' + r.box + '): ' + metricLabel(v));
    });
  }

  /* ---------- таблицы, bulk, drawer ---------- */
  function tables() {
    var by = {}; ROWS.forEach(function (r) { var c = by[r.cargo] || (by[r.cargo] = { l: 0, w: 0, q: 0, m: 0 }); c.l += r.landed; c.w += r.w; c.q += r.qty; c.m += r.margin; });
    var ck = Object.keys(by).sort(function (a, b) { return by[b].l - by[a].l; });
    document.getElementById('anTCargo').innerHTML = '<tr><th>Карго</th><th class="num">Расходы</th><th class="num">Вес кг</th><th class="num">Товаров</th><th class="num">₽/кг</th><th class="num">Маржа</th></tr>' + ck.map(function (k) { var c = by[k]; return '<tr><td>' + k + '</td><td class="num">' + money(c.l) + '</td><td class="num">' + fmt(c.w) + '</td><td class="num">' + c.q + '</td><td class="num">' + fmt(c.w ? c.l / c.w : 0) + '</td><td class="num">' + money(c.m) + '</td></tr>'; }).join('') || '<tr><td colspan="6">Нет данных</td></tr>';
    var rows = ROWS.slice().sort(function (a, b) { var k = SORT.k, av = a[k], bv = b[k]; if (typeof av === 'string') return av.localeCompare(bv, 'ru') * SORT.dir; return (av - bv) * SORT.dir; });
    var cols = [['box', 'Коробка'], ['track', 'Трек'], ['name', 'Товар'], ['qty', 'Кол-во', 1], ['w', 'Вес кг', 1], ['goods', 'Товар', 1], ['china', 'Китай', 1], ['cargo', 'Карго', 1], ['comm', 'Комиссия', 1], ['landed', 'Себестоимость', 1], ['unit', '/шт', 1], ['margin', 'Маржа', 1]];
    document.getElementById('anTItems').innerHTML = '<tr><th></th>' + cols.map(function (c) { return '<th data-k="' + c[0] + '" class="' + (c[2] ? 'num' : '') + '">' + c[1] + (SORT.k === c[0] ? (SORT.dir < 0 ? ' ↓' : ' ↑') : '') + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr data-key="' + r.key + '"><td><input type="checkbox" data-sel="' + r.key + '"' + (SEL[r.key] ? ' checked' : '') + ' style="width:15px;height:15px;accent-color:#3F6B4C"></td>' + cols.map(function (c) { var v = r[c[0]]; return '<td class="' + (c[2] ? 'num' : '') + '">' + (c[2] ? money(v) : v) + '</td>'; }).join('') + '</tr>'; }).join('') || '<tr><td colspan="13">Нет данных</td></tr>';
    document.querySelectorAll('#anTItems th[data-k]').forEach(function (th) { th.onclick = function () { var k = th.getAttribute('data-k'); if (SORT.k === k) SORT.dir *= -1; else { SORT.k = k; SORT.dir = -1; } tables(); }; });
    document.querySelectorAll('#anTItems tr[data-key]').forEach(function (tr) {
      tr.onclick = function (e) {
        if (e.target.type === 'checkbox') { var k = e.target.getAttribute('data-sel'); if (e.target.checked) SEL[k] = true; else delete SEL[k]; bulk(); return; }
        var it = ROWS.find(function (r) { return r.key === tr.getAttribute('data-key'); }); if (it) openDrawer(it);
      };
    });
    bulk();
  }
  function bulk() { var n = Object.keys(SEL).length; document.getElementById('anBulk').classList.toggle('on', n > 0); document.getElementById('anBulkN').textContent = 'Выбрано: ' + n; }
  function toast(msg, undo) {
    var t = document.createElement('div'); t.className = 'toast'; t.innerHTML = '<span>' + msg + '</span>';
    if (undo) { var b = document.createElement('button'); b.textContent = 'Отменить'; b.onclick = function () { undo(); t.remove(); }; t.appendChild(b); }
    document.getElementById('anToasts').appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 6000);
  }
  function openDrawer(it) {
    document.getElementById('anDTitle').textContent = it.name;
    var tot = it.landed || 1;
    var seg = [['Товар', it.goods, pal()[0]], ['Китай', it.china, pal()[1]], ['Карго', it.cargo, pal()[2]], ['Комиссия', it.comm, pal()[4]]];
    var h = '<div class="dbar">' + seg.map(function (s) { return '<i style="width:' + (s[1] / tot * 100).toFixed(1) + '%;background:' + s[2] + '" title="' + s[0] + '"></i>'; }).join('') + '</div>';
    h += '<div class="drow"><span>Коробка</span><b>' + it.box + '</b></div><div class="drow"><span>Трек</span><b>' + it.track + '</b></div><div class="drow"><span>Карго</span><b>' + it.cargo + '</b></div><div class="drow"><span>Площадка</span><b>' + it.mp + '</b></div><div class="drow"><span>Количество</span><b>' + it.qty + ' шт</b></div><div class="drow"><span>Вес</span><b>' + fmt(it.w) + ' кг</b></div>';
    seg.forEach(function (s) { h += '<div class="drow"><span>' + s[0] + '</span><b>' + money(s[1]) + '</b></div>'; });
    h += '<div class="drow"><span>Себестоимость партии</span><b>' + money(it.landed) + '</b></div><div class="drow"><span>Себестоимость / шт</span><b>' + money(it.unit) + '</b></div><div class="drow"><span>План продаж</span><b>' + money(it.target) + '</b></div><div class="drow"><span>Маржа</span><b style="color:' + (it.margin >= 0 ? '#3F6B4C' : '#B4503C') + '">' + money(it.margin) + '</b></div>';
    h += '<button class="an-btn" id="anDOpen">Открыть калькулятор</button>';
    if (it.url) h += '<button class="an-btn sec" id="anDUrl">Открыть площадку</button>';
    h += '<button class="an-btn sec" id="anDCsv">⬇ CSV этой позиции</button>';
    h += '<button class="an-btn ' + (it.excl ? 'sec' : 'dgr') + '" id="anDExcl">' + (it.excl ? 'Вернуть в анализ' : 'Исключить из анализа') + '</button>';
    document.getElementById('anDBody').innerHTML = h;
    document.getElementById('anDOpen').onclick = function () { closeDrawer(); switchMode('boxes'); };
    if (it.url) document.getElementById('anDUrl').onclick = function () { window.open(it.url, '_blank'); };
    document.getElementById('anDCsv').onclick = function () { csv('item.csv', ['Коробка', 'Трек', 'Товар', 'Кол-во', 'Вес', 'Товар', 'Китай', 'Карго', 'Комиссия', 'Себестоимость', '/шт', 'Маржа'], [[it.box, it.track, it.name, it.qty, fmt(it.w), fmt(it.goods), fmt(it.china), fmt(it.cargo), fmt(it.comm), fmt(it.landed), fmt(it.unit), fmt(it.margin)]]); };
    document.getElementById('anDExcl').onclick = function () {
      var was = it.excl;
      if (was) EXCL = EXCL.filter(function (k) { return k !== it.key; }); else EXCL.push(it.key);
      write('cargo_an_excl', EXCL); closeDrawer(); render();
      toast(was ? 'Позиция возвращена в анализ' : 'Позиция исключена из анализа', function () { if (was) EXCL.push(it.key); else EXCL = EXCL.filter(function (k) { return k !== it.key; }); write('cargo_an_excl', EXCL); render(); });
    };
    document.getElementById('anDrawer').classList.add('on'); document.getElementById('anScrim').classList.add('on');
  }
  function closeDrawer() { document.getElementById('anDrawer').classList.remove('on'); document.getElementById('anScrim').classList.remove('on'); }
  function csv(name, head, rows) {
    var s = '\uFEFF' + head.join(';') + '\n' + rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n');
    var b = new Blob([s], { type: 'text/csv;charset=utf-8' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- представления ---------- */
  function renderViews() {
    var host = document.getElementById('anViews');
    host.innerHTML = VIEWS.map(function (v, i) { return '<span class="an-vchip' + (i === CURVIEW ? ' on' : '') + '" draggable="true" data-v="' + i + '"><span data-apply="' + i + '">' + v.name + '</span><button data-del="' + i + '" title="Удалить">✕</button></span>'; }).join('') || '<span style="font:600 12px inherit;color:var(--a-ink3)">Сохранённых представлений нет — настройте фильтры и нажмите «Сохранить представление».</span>';
    host.querySelectorAll('[data-apply]').forEach(function (el) { el.onclick = function () { var i = +el.getAttribute('data-apply'); Object.assign(S, VIEWS[i].state); CURVIEW = i; syncCtl(); render(); }; });
    host.querySelectorAll('[data-del]').forEach(function (el) { el.onclick = function (e) { e.stopPropagation(); var i = +el.getAttribute('data-del'); var rem = VIEWS.splice(i, 1)[0]; write('cargo_an_views', VIEWS); CURVIEW = -1; renderViews(); toast('Представление «' + rem.name + '» удалено', function () { VIEWS.splice(i, 0, rem); write('cargo_an_views', VIEWS); renderViews(); }); }; });
    var dragI = null;
    host.querySelectorAll('.an-vchip').forEach(function (ch) {
      ch.addEventListener('dragstart', function () { dragI = +ch.getAttribute('data-v'); ch.classList.add('drag'); });
      ch.addEventListener('dragend', function () { ch.classList.remove('drag'); });
      ch.addEventListener('dragover', function (e) { e.preventDefault(); });
      ch.addEventListener('drop', function (e) { e.preventDefault(); var to = +ch.getAttribute('data-v'); if (dragI === null || dragI === to) return; var m = VIEWS.splice(dragI, 1)[0]; VIEWS.splice(to, 0, m); write('cargo_an_views', VIEWS); renderViews(); });
    });
  }
  function syncCtl() {
    var g = function (id) { return document.getElementById(id); };
    g('anPeriod').value = S.period; g('anCargo').value = S.cargo; g('anQ').value = S.q;
    g('anGroup').value = S.group; g('anMetric').value = S.metric; g('anKind').value = S.kind;
    g('anTopV').textContent = S.top; g('anPal').value = S.pal; g('anCur').value = S.cur; g('anDef').checked = S.def;
    g('anOvCommOn').checked = S.ovCommOn; g('anOvComm').value = S.ovComm; g('anOvCommV').textContent = S.ovComm + '%';
    g('anOvCargoOn').checked = S.ovCargoOn; g('anOvCargo').value = S.ovCargo; g('anOvCargoV').textContent = S.ovCargo + ' ₽/кг';
    g('anOvCnyOn').checked = S.ovCnyOn; g('anOvCny').value = S.ovCny; g('anOvCnyV').textContent = S.ovCny;
    g('anBadge').classList.toggle('on', S.ovCommOn || S.ovCargoOn || S.ovCnyOn);
  }
  function fillCargo() {
    var sel = document.getElementById('anCargo'); var names = {};
    (DEMO ? (DEMOSEED || seed(false)) : read('cargo_boxes', [])).forEach(function (b) { if (b) names[cargoName(b.cargoId)] = b.cargoId; });
    var cur = S.cargo; sel.innerHTML = '<option value="all">Все карго</option>' + Object.keys(names).map(function (n) { return '<option value="' + names[n] + '">' + n + '</option>'; }).join('');
    sel.value = cur; if (sel.value !== cur) { S.cargo = 'all'; sel.value = 'all'; }
  }
  function kpis() {
    var land = 0, w = 0, q = 0, margin = 0; ROWS.forEach(function (r) { land += r.landed; w += r.w; q += r.qty; margin += r.margin; });
    var cards = [[money(land), 'Расходы всего'], [fmt(w) + ' кг', 'Общий вес'], [q + ' шт', 'Товаров'], [BOXES.length, 'Коробок'], [money(q ? land / q : 0), 'Себестоимость / шт'], [money(margin), 'Маржа при планах']];
    document.getElementById('anKpis').innerHTML = cards.map(function (c, i) { return '<div class="an-kpi" style="animation-delay:' + (i * 50) + 'ms"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('');
  }
  function render() { if (!root || !active) return; build(); kpis(); donut(); groupChart(); monthLine(); topChart(); tables(); renderViews(); syncCtl(); }

  function bind() {
    var on = function (id, ev, fn) { document.getElementById(id).addEventListener(ev, fn); };
    on('anPeriod', 'change', function () { S.period = this.value; CURVIEW = -1; render(); });
    on('anCargo', 'change', function () { S.cargo = this.value; CURVIEW = -1; render(); });
    on('anQ', 'input', function () { S.q = this.value.toLowerCase().trim(); CURVIEW = -1; render(); });
    on('anGroup', 'change', function () { S.group = this.value; render(); });
    on('anMetric', 'change', function () { S.metric = this.value; render(); });
    on('anKind', 'change', function () { S.kind = this.value; render(); });
    on('anPal', 'change', function () { S.pal = this.value; render(); });
    on('anCur', 'change', function () { S.cur = this.value; render(); });
    on('anDef', 'change', function () { S.def = this.checked; render(); });
    on('anTopM', 'click', function () { S.top = Math.max(3, S.top - 1); render(); });
    on('anTopP', 'click', function () { S.top = Math.min(12, S.top + 1); render(); });
    on('anOvCommOn', 'change', function () { S.ovCommOn = this.checked; render(); });
    on('anOvComm', 'input', function () { S.ovComm = +this.value; S.ovCommOn = true; render(); });
    on('anOvCargoOn', 'change', function () { S.ovCargoOn = this.checked; render(); });
    on('anOvCargo', 'input', function () { S.ovCargo = +this.value; S.ovCargoOn = true; render(); });
    on('anOvCnyOn', 'change', function () { S.ovCnyOn = this.checked; render(); });
    on('anOvCny', 'input', function () { S.ovCny = +this.value; S.ovCnyOn = true; render(); });
    on('anReset', 'click', function () { var old = JSON.parse(JSON.stringify(S)); S = { period: 'all', cargo: 'all', q: '', group: 'box', metric: 'landed', kind: 'bar', top: 8, pal: 'mix', cur: 'RUB', def: false, ovCommOn: false, ovComm: 8, ovCargoOn: false, ovCargo: 350, ovCnyOn: false, ovCny: 12.5 }; CURVIEW = -1; fillCargo(); render(); toast('Параметры сброшены', function () { Object.assign(S, old); fillCargo(); render(); }); });
    on('anRand', 'click', function () { DEMO = true; DEMOSEED = seed(true); document.getElementById('anDemo').style.display = 'flex'; fillCargo(); render(); toast('Демо-набор перегенерирован'); });
    on('anDemoBtn', 'click', function () { DEMO = true; DEMOSEED = null; document.getElementById('anDemo').style.display = 'flex'; fillCargo(); render(); });
    on('anReal', 'click', function () { DEMO = false; DEMOSEED = null; document.getElementById('anDemo').style.display = 'none'; fillCargo(); render(); });
    on('anSaveView', 'click', function () { var name = prompt('Название представления', 'Моё представление'); if (!name) return; VIEWS.push({ name: name, state: JSON.parse(JSON.stringify(S)) }); write('cargo_an_views', VIEWS); CURVIEW = VIEWS.length - 1; renderViews(); toast('Представление сохранено'); });
    on('anCsvItems', 'click', function () { csv('cargo-items.csv', ['Коробка', 'Трек', 'Товар', 'Кол-во', 'Вес кг', 'Товар ₽', 'Китай ₽', 'Карго ₽', 'Комиссия ₽', 'Себестоимость ₽', '₽/шт', 'Маржа ₽', 'Ссылка'], ROWS.map(function (r) { return [r.box, r.track, r.name, r.qty, fmt(r.w), fmt(r.goods), fmt(r.china), fmt(r.cargo), fmt(r.comm), fmt(r.landed), fmt(r.unit), fmt(r.margin), r.url]; })); toast('CSV товаров выгружен'); });
    on('anCsvSum', 'click', function () { csv('cargo-boxes.csv', ['Коробка', 'Карго', 'Дата', 'Товаров', 'Вес кг', 'Себестоимость ₽', 'Маржа ₽'], BOXES.map(function (b) { return [b.name, b.cargo, b.date, b.items, fmt(b.weight), fmt(b.landed), fmt(b.margin)]; })); toast('CSV коробок выгружен'); });
    on('anPng', 'click', function () { var c = document.getElementById('anDonut'); var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'cargo-structure.png'; a.click(); toast('PNG структуры сохранён'); });
    on('anPngHint', 'click', function () { document.getElementById('anPng').click(); });
    on('anBulkExcl', 'click', function () { var keys = Object.keys(SEL); keys.forEach(function (k) { if (EXCL.indexOf(k) < 0) EXCL.push(k); }); write('cargo_an_excl', EXCL); SEL = {}; render(); toast('Исключено позиций: ' + keys.length, function () { EXCL = EXCL.filter(function (k) { return keys.indexOf(k) < 0; }); write('cargo_an_excl', EXCL); render(); }); });
    on('anBulkBack', 'click', function () { var keys = Object.keys(SEL); EXCL = EXCL.filter(function (k) { return keys.indexOf(k) < 0; }); write('cargo_an_excl', EXCL); SEL = {}; render(); toast('Возвращено в анализ: ' + keys.length); });
    on('anBulkNone', 'click', function () { SEL = {}; tables(); });
    on('anDClose', 'click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    var tip = document.getElementById('anTip');
    document.addEventListener('mousemove', function (e) {
      if (!active) { tip.style.display = 'none'; return; }
      var hit = null; for (var i = HOTS.length - 1; i >= 0; i--) { var h = HOTS[i]; var r = h.c.getBoundingClientRect(); var x = e.clientX - r.left, y = e.clientY - r.top; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { hit = h; break; } }
      if (hit) { tip.style.display = 'block'; tip.textContent = hit.label; tip.style.left = Math.min(window.innerWidth - 260, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; } else tip.style.display = 'none';
    });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(render, 150); });
  }

  function boot() {
    mount();
    if (!read('cargo_boxes', []).length) { DEMO = true; document.getElementById('anDemo').style.display = 'flex'; }
    fillCargo();
    if (location.hash === '#analytics') { active = true; switchMode('Analytics'); }
  }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
