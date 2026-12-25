/* analytics.js — аналитика закупок: KPI, графики, what-if, представления, bulk, drawer, undo, экспорт.
   Работает в двух режимах: вкладка калькулятора (window.CC) и отдельная страница (#anRoot).
   Математика — через calc/engine.js; внутренняя формула только если движок недоступен. */
(function () {
  'use strict';
  if (window.__cargoAnalytics2) return;
  window.__cargoAnalytics2 = true;

  var PALS = {
    mix: ['#3F6B4C', '#C08A2E', '#3E6B8A', '#2E7C6F', '#7A4A6B', '#B4503C', '#6B8F3E', '#A6467A'],
    forest: ['#3F6B4C', '#6B8F3E', '#2E7C6F', '#2F5239', '#8FA98F', '#C08A2E', '#3E6B8A', '#7A4A6B'],
    amber: ['#C08A2E', '#D9A93F', '#A9762F', '#8A6114', '#6B8F3E', '#3F6B4C', '#B4503C', '#3E6B8A'],
    steel: ['#3E6B8A', '#2E5C7A', '#2E7C6F', '#7A4A6B', '#3F6B4C', '#C08A2E', '#A6467A', '#6B8F3E']
  };
  var DEF = { period: 'all', cargo: 'all', q: '', group: 'box', metric: 'landed', kind: 'bar', top: 8, pal: 'mix', cur: 'RUB', def: false, ovCommOn: false, ovComm: 8, ovCargoOn: false, ovCargo: 350, ovCnyOn: false, ovCny: 12.5 };
  var S = Object.assign({}, DEF, read('cargo_an_state', {}));
  var DEMO = false, SEED = null, SORT = { k: 'landed', dir: -1 }, ROWS = [], BOXES = [], DEFECT = 0, SEL = {}, HOTS = [], CUR = -1;
  var EXCL = read('cargo_an_excl', []), VIEWS = read('cargo_an_views', []);
  var root = null, mode = 'page', drawing = false;

  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function read(k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fmt0(n) { return Math.round(N(n)).toLocaleString('ru-RU'); }
  function effCny() { return S.ovCnyOn ? S.ovCny : 12.5; }
  function money(v) { return S.cur === 'CNY' ? fmt(v / effCny()) + ' ¥' : fmt(v) + ' ₽'; }
  function pal() { return PALS[S.pal] || PALS.mix; }
  function metricVal(o) { return o[S.metric] || 0; }
  function metricLabel(v) { return S.metric === 'w' ? fmt(v) + ' кг' : money(v); }
  function cssVar(n, f) { var v = getComputedStyle(document.body).getPropertyValue(n); return (v || '').trim() || f; }
  function mp(url) {
    var u = String(url || '').toLowerCase();
    if (u.indexOf('taobao') >= 0 || u.indexOf('tmall') >= 0) return 'Taobao';
    if (u.indexOf('1688') >= 0) return '1688';
    if (u.indexOf('poizon') >= 0 || u.indexOf('dewu') >= 0) return 'Poizon';
    if (u.indexOf('pinduoduo') >= 0 || u.indexOf('yangkeduo') >= 0) return 'Pinduoduo';
    if (u.indexOf('jd.com') >= 0) return 'JD';
    if (u.indexOf('aliexpress') >= 0) return 'AliExpress';
    return u ? 'Ссылка' : 'Без ссылки';
  }
  function cargoName(id) {
    var c = read('cargo_companies', []).find(function (x) { return x && x.id === id; });
    return c ? c.name : (DEMO ? (id === 1 ? 'Union cargo' : 'Прямой контейнер') : 'Без карго');
  }
  function boxesSrc() { var b = DEMO ? (SEED || seed(false)) : read('cargo_boxes', []); return Array.isArray(b) ? b : []; }

  function seed(rand) {
    var names = ['Термос детский', 'Кресло велюр', 'Носки набор', 'Плед велюр', 'Глазок', 'Столик складной', 'Лампа LED', 'Органайзер', 'Чехол авто', 'Коврик детский'];
    var t = Date.now(), out = [];
    for (var b = 0; b < 3; b++) {
      var tracks = [];
      for (var tr = 0; tr < 2; tr++) {
        var items = [];
        for (var i = 0; i < 3; i++) {
          var k = (b * 3 + tr + i) % 10;
          var nm = names[rand ? Math.floor(Math.random() * names.length) : k];
          var qty = rand ? 2 + Math.floor(Math.random() * 10) : [12, 8, 6, 4, 2, 10][(b + tr + i) % 6];
          var price = rand ? 30 + Math.floor(Math.random() * 1100) : [96, 52, 40, 88, 30, 47, 120, 380, 1040, 60][k];
          items.push({ name: nm, qty: String(qty), weightTotal: String((0.2 + ((b + tr + i) % 9) * 0.7).toFixed(1)), priceCNY: String(price), targetPrice: String(Math.round(price * 12.5 * 2.2)), defect: (b === 2 && tr === 1 && i === 2), marketplaceUrl: ['https://detail.1688.com/offer/1.html', 'https://item.taobao.com/item.htm?id=2', 'https://mobile.yangkeduo.com/goods.html?goods_id=3'][(b + tr + i) % 3] });
        }
        tracks.push({ id: b * 10 + tr, trackCode: 'TR-' + (b + 1) + (tr + 1), chinaDelivery: String(60 + b * 90), weight: String(8 + b * 40), items: items });
      }
      out.push({ id: b + 1, name: 'Заказ №' + (14 + b) + ' · ' + ['книги', 'мебель', 'текстиль'][b], cargoId: (b % 2) + 1, status: ['transit', 'warehouse', 'paid'][b], date: new Date(t - (20 - b * 9) * 864e5).toISOString().slice(0, 10), rateCNY: '12.5', commission: '8', cargoTotal: String(2600 + b * 3600), cargoTotalCur: 'CNY', tracks: tracks });
    }
    return out;
  }

  /* ---------- расчёт: движок калькулятора + what-if поверх ---------- */
  function computeBox(b) {
    var src = b;
    if (S.ovCommOn || S.ovCargoOn || S.ovCnyOn) {
      src = JSON.parse(JSON.stringify(b));
      if (S.ovCommOn) src.commission = String(S.ovComm);
      if (S.ovCnyOn) src.rateCNY = String(S.ovCny);
      if (S.ovCargoOn) {
        var w = 0;
        (src.tracks || []).forEach(function (t) { (t.items || []).forEach(function (i) { if (!i.defect) w += N(i.weightTotal); }); });
        src.cargoTotal = String(w * S.ovCargo); src.cargoTotalCur = 'RUB';
        src.cargoDel = ''; src.cargoPack = ''; src.cargoIns = ''; src.cargoTrans = ''; src.cargoOther = '';
      }
    }
    if (window.CC && CC.E && CC.E.compute) { try { return CC.E.compute(src); } catch (e) {} }
    return fallback(src);
  }
  function fallback(b) {
    var cny = N(b.rateCNY) || 12.5, comm = N(b.commission) / 100;
    var china = 0, goods = 0, wsum = 0, qsum = 0, list = [];
    (b.tracks || []).forEach(function (t, ti) {
      china += N(t.chinaDelivery) * cny;
      (t.items || []).forEach(function (i, ii) {
        if (i.defect) return;
        var q = Math.max(1, parseInt(i.qty) || 1), g = N(i.priceRUB) || N(i.priceCNY) * (N(i.customRate) || cny), w = N(i.weightTotal);
        goods += g; wsum += w; qsum += q;
        list.push({ it: i, t: t, ti: ti, ii: ii, q: q, w: w, goods: g });
      });
    });
    var cargo = N(b.cargoTotal) * (b.cargoTotalCur === 'RUB' ? 1 : cny);
    var base = wsum > 0 ? wsum : qsum, items = [], tot = 0;
    list.forEach(function (x) {
      var share = base > 0 ? (wsum > 0 ? x.w / base : x.q / base) : 1 / list.length;
      var ch = china * share, cg = cargo * share, cm = goods * comm * share;
      var total = x.goods + ch + cg + cm;
      tot += total;
      items.push({ it: x.it, t: x.t, q: x.q, w: x.w, goods: x.goods, china: ch, cargo: cg, comm: cm, total: total, per: total / x.q, margin: N(x.it.targetPrice) * x.q - total });
    });
    return { items: items, totals: { goods: goods, china: china, cargo: cargo, comm: goods * comm, total: tot, defectLoss: 0, weight: wsum, qty: qsum } };
  }

  function build() {
    var cutoff = S.period === 'all' ? 0 : Date.now() - Number(S.period) * 864e5;
    ROWS = []; BOXES = []; DEFECT = 0;
    boxesSrc().forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      if (cutoff && new Date(b.date || 0).getTime() < cutoff) return;
      if (S.cargo !== 'all' && String(b.cargoId) !== S.cargo) return;
      var c = computeBox(b);
      if (!c || !c.items || !c.items.length) return;
      DEFECT += N(c.totals && c.totals.defectLoss);
      var bl = 0, bm = 0, bw = 0, bq = 0, cnt = 0;
      c.items.forEach(function (x) {
        var it = x.it || {}, t = x.t || {};
        var key = b.id + ':' + (t.id != null ? t.id : x.ti) + ':' + (x.ii != null ? x.ii : cnt);
        cnt++;
        var row = {
          key: key, box: b.name, boxId: b.id, cargo: cargoName(b.cargoId), track: t.trackCode || '',
          name: it.name || 'Товар', qty: N(x.q), w: N(x.w), goods: N(x.goods), china: N(x.china), cargo: N(x.cargo), comm: N(x.comm),
          landed: N(x.total), unit: N(x.per), margin: N(x.margin), target: N(it.targetPrice) * N(x.q),
          url: it.marketplaceUrl || '', date: b.date, mp: mp(it.marketplaceUrl), defect: !!it.defect, planned: N(it.targetPrice) > 0
        };
        if (row.defect && !S.def) return;
        if (S.q && (row.name + ' ' + row.track + ' ' + row.box).toLowerCase().indexOf(S.q) < 0) return;
        if (EXCL.indexOf(row.key) >= 0) return;
        ROWS.push(row);
        bl += row.landed; bw += row.w; bq += row.qty;
        if (row.planned) bm += row.margin;
      });
      if (cnt) BOXES.push({ name: b.name, cargo: cargoName(b.cargoId), date: b.date, landed: bl, margin: bm, items: cnt, weight: bw, qty: bq });
    });
  }

  /* ---------- стили ---------- */
  var css = ''
    + '.an{--a-card:var(--card,#fff);--a-surface:var(--surface,#FBFAF6);--a-sunk:var(--sunk,#F6F4EC);--a-ink:var(--ink,#26251F);--a-ink2:var(--ink2,#6B675B);--a-ink3:var(--ink3,#9B9689);--a-line:var(--line,#E0DBCC);--a-line2:var(--line2,#CFC8B4);--a-green:var(--green,#3F6B4C);--a-green-d:var(--green-d,#2F5239);--a-green-s:var(--green-s,#E4EDE5);--a-amber:var(--amber,#C08A2E);--a-amber-s:var(--amber-s,#F7EEDC);--a-clay:var(--clay,#B4503C);--a-steel:var(--steel,#3E6B8A);--a-steel-s:var(--steel-s,#E3EBF1);color:var(--a-ink)}'
    + '.an .an-shell{display:grid;grid-template-columns:280px minmax(0,1fr);gap:14px;align-items:start}'
    + '.an .an-ctl{position:sticky;top:70px;max-height:calc(100vh - 96px);overflow:auto;background:var(--a-card);border:1px solid var(--a-line);border-left:3px solid var(--a-green);border-radius:3px;padding:14px;scrollbar-width:thin;scrollbar-color:var(--a-green) var(--a-surface)}'
    + '.an .an-ctl::-webkit-scrollbar,.an .an-tblwrap::-webkit-scrollbar{width:9px;height:9px}'
    + '.an .an-ctl::-webkit-scrollbar-track,.an .an-tblwrap::-webkit-scrollbar-track{background:var(--a-surface)}'
    + '.an .an-ctl::-webkit-scrollbar-thumb,.an .an-tblwrap::-webkit-scrollbar-thumb{background:var(--a-green);border:2px solid var(--a-surface);border-radius:6px}'
    + '.an .an-ctl::-webkit-scrollbar-thumb:hover,.an .an-tblwrap::-webkit-scrollbar-thumb:hover{background:var(--a-amber)}'
    + '.an .an-h{font:700 12px inherit;color:var(--a-green-d);margin:14px 0 8px;padding-top:10px;border-top:1px dashed var(--a-line)}'
    + '.an .an-h:first-child{margin-top:0;padding-top:0;border:none}'
    + '.an label.an-cl{display:block;font:600 11px inherit;color:var(--a-ink2);margin:8px 0 4px}'
    + '.an select,.an input[type=search]{width:100%;padding:8px 9px;border:1px solid var(--a-line);border-radius:3px;background:var(--a-surface);font:13px inherit;color:var(--a-ink)}'
    + '.an select:focus,.an input:focus{outline:2px solid var(--a-amber);outline-offset:1px}'
    + '.an .an-step{display:flex;align-items:center;gap:6px}'
    + '.an .an-step button{width:32px;height:32px;border:1px solid var(--a-line);border-radius:3px;background:var(--a-surface);font:700 15px inherit;color:var(--a-green-d);cursor:pointer}'
    + '.an .an-step button:hover{border-color:var(--a-green);background:var(--a-green-s)}'
    + '.an .an-step b{flex:1;text-align:center;font:700 14px inherit;color:var(--a-green-d)}'
    + '.an input[type=range]{width:100%;height:22px;-webkit-appearance:none;appearance:none;background:none;margin:2px 0;cursor:pointer}'
    + '.an input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:3px;background:linear-gradient(90deg,var(--a-green),#6B8F3E,var(--a-amber))}'
    + '.an input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:17px;height:17px;margin-top:-6px;border-radius:50%;background:var(--a-surface);border:2.5px solid var(--a-green);box-shadow:0 1px 5px rgba(38,37,31,.35)}'
    + '.an input[type=range]::-moz-range-track{height:5px;border-radius:3px;background:linear-gradient(90deg,var(--a-green),#6B8F3E,var(--a-amber))}'
    + '.an input[type=range]::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:var(--a-surface);border:2.5px solid var(--a-green)}'
    + '.an .an-rv{display:flex;justify-content:space-between;font:600 11px inherit;color:var(--a-ink2)}'
    + '.an .an-rv b{color:var(--a-green-d)}'
    + '.an .an-tg{display:flex;align-items:center;justify-content:space-between;gap:8px;font:600 12px inherit;color:var(--a-ink2);padding:7px 0;border-top:1px solid var(--a-surface)}'
    + '.an .an-sw{position:relative;width:38px;height:20px;flex:none}'
    + '.an .an-sw input{opacity:0;width:0;height:0;position:absolute}'
    + '.an .an-sl{position:absolute;inset:0;background:var(--a-line2);border-radius:20px;cursor:pointer;transition:.2s}'
    + '.an .an-sl:before{content:"";position:absolute;width:14px;height:14px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}'
    + '.an .an-sw input:checked+.an-sl{background:var(--a-green)}'
    + '.an .an-sw input:checked+.an-sl:before{transform:translateX(18px)}'
    + '.an .an-btn{background:var(--a-green);color:#fff;border:none;padding:9px 12px;border-radius:3px;font:700 12.5px inherit;cursor:pointer;width:100%;margin-top:6px}'
    + 'body.dark .an .an-btn{color:#14180F}'
    + '.an .an-btn:hover{filter:brightness(1.08)}'
    + '.an .an-btn.sec{background:var(--a-card);color:var(--a-green-d);border:1.5px solid var(--a-green)}'
    + '.an .an-btn.amb{background:linear-gradient(150deg,var(--a-amber),#D9A93F);color:#241C08}'
    + '.an .an-btn.dgr{background:var(--a-clay);color:#fff}'
    + '.an .an-btnrow{display:grid;grid-template-columns:1fr 1fr;gap:6px}'
    + '.an .an-badge{display:none;margin-top:8px;padding:6px 8px;border-radius:3px;background:var(--a-amber-s);border:1px solid var(--a-amber);color:var(--a-amber);font:700 11px inherit}'
    + '.an .an-badge.on{display:block}'
    + '.an .an-views{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px}'
    + '.an .an-vchip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--a-line);border-radius:3px;background:var(--a-card);font:600 12px inherit;color:var(--a-green-d);cursor:grab}'
    + '.an .an-vchip.on{background:var(--a-green);color:#fff;border-color:var(--a-green)}'
    + '.an .an-vchip button{border:none;background:none;color:inherit;cursor:pointer;font:700 12px inherit;padding:0 2px}'
    + '.an .an-vchip.drag{opacity:.4}'
    + '.an .an-demo{background:var(--a-amber-s);border:1px solid var(--a-amber);border-radius:3px;padding:10px 13px;margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--a-ink2)}'
    + '.an .an-demo .an-btn{width:auto;margin:0}'
    + '.an .an-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:10px;margin-bottom:14px}'
    + '.an .an-kpi{background:var(--a-card);border:1px solid var(--a-line);border-top:3px solid var(--a-green);border-radius:3px;padding:11px 13px;animation:anRise .45s ease-out both}'
    + '.an .an-kpi:nth-child(2){border-top-color:var(--a-amber)}.an .an-kpi:nth-child(3){border-top-color:var(--a-steel)}.an .an-kpi:nth-child(4){border-top-color:#2E7C6F}.an .an-kpi:nth-child(5){border-top-color:#7A4A6B}.an .an-kpi:nth-child(6){border-top-color:var(--a-clay)}.an .an-kpi:nth-child(7){border-top-color:#6B8F3E}'
    + '.an .an-kpi b{display:block;font-size:19px;color:var(--a-green-d);font-variant-numeric:tabular-nums;letter-spacing:-.4px}'
    + '.an .an-kpi span{font-size:11px;color:var(--a-ink2)}'
    + '@keyframes anRise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'
    + '.an .an-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}'
    + '.an .an-panel{background:var(--a-card);border:1px solid var(--a-line);border-radius:3px;padding:13px;animation:anRise .45s ease-out both}'
    + '.an .an-panel h3{margin:0 0 9px;font-size:13px;color:var(--a-green-d);display:flex;justify-content:space-between;align-items:center;gap:8px}'
    + '.an .an-panel h3 button{border:none;background:none;color:var(--a-steel);font:700 11px inherit;cursor:pointer}'
    + '.an .an-panel canvas{width:100%;height:210px;display:block;touch-action:manipulation}'
    + '.an .an-panel.wide{grid-column:1/-1}'
    + '.an .an-legend{display:flex;gap:9px;flex-wrap:wrap;font-size:11px;color:var(--a-ink2);margin-top:7px}'
    + '.an .an-legend i{width:9px;height:9px;border-radius:2px;display:inline-block;margin-right:4px}'
    + '.an .an-bulk{display:none;gap:8px;align-items:center;flex-wrap:wrap;background:var(--a-steel-s);border:1px solid var(--a-steel);border-radius:3px;padding:8px 11px;margin-bottom:10px}'
    + '.an .an-bulk.on{display:flex}'
    + '.an .an-bulk b{color:var(--a-steel);font-size:13px}'
    + '.an .an-bulk .an-btn{width:auto;margin:0;padding:7px 11px}'
    + '.an table{width:100%;border-collapse:collapse;font-size:12.5px}'
    + '.an th,.an td{border-bottom:1px solid var(--a-line);padding:7px 8px;text-align:left;white-space:nowrap}'
    + '.an th{cursor:pointer;color:var(--a-green-d);font-size:11px;user-select:none;background:var(--a-sunk);position:sticky;top:0;z-index:1}'
    + '.an th:hover{color:var(--a-amber)}'
    + '.an td.num,.an th.num{text-align:right;font-variant-numeric:tabular-nums}'
    + '.an tbody tr{cursor:pointer}'
    + '.an tbody tr:hover td{background:var(--a-green-s)}'
    + '.an .an-tblwrap{overflow:auto;max-height:430px;border:1px solid var(--a-line);border-radius:3px;scrollbar-width:thin;scrollbar-color:var(--a-green) var(--a-surface)}'
    + '.an .an-hint{font:11px/1.4 inherit;color:var(--a-ink3);margin-top:6px}'
    + '#anTip{position:fixed;z-index:900;pointer-events:none;background:var(--ink,#26251F);color:var(--bg,#F2F0E9);font:600 12px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;padding:6px 9px;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.3);display:none;max-width:250px}'
    + '#anScrim{position:fixed;inset:0;background:rgba(38,37,31,.5);z-index:520;display:none}'
    + '#anScrim.on{display:block}'
    + '#anDrawer{position:fixed;top:0;right:0;bottom:0;width:min(420px,100%);background:var(--card,#fff);border-left:1px solid var(--line2,#CFC8B4);z-index:530;transform:translateX(103%);transition:transform .25s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;box-shadow:-16px 0 44px rgba(38,37,31,.25)}'
    + '#anDrawer.on{transform:none}'
    + '#anDrawer .hd{display:flex;gap:8px;align-items:center;padding:13px 15px;border-bottom:1px solid var(--line,#E0DBCC);background:var(--surface,#FBFAF6)}'
    + '#anDrawer .hd h3{margin:0;font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--green-d,#2F5239)}'
    + '#anDrawer .bd{padding:15px;overflow:auto;flex:1}'
    + '#anDrawer .drow{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:6px 0;border-bottom:1px dashed var(--line,#E0DBCC)}'
    + '#anDrawer .drow b{font-variant-numeric:tabular-nums;color:var(--green-d,#2F5239);text-align:right}'
    + '#anDrawer .dbar{height:10px;border-radius:3px;overflow:hidden;display:flex;margin:10px 0;background:var(--sunk,#F6F4EC)}'
    + '#anDrawer .dbar i{display:block;height:100%}'
    + '#anDrawer .an-btn{background:var(--green,#3F6B4C);color:#fff;border:none;padding:9px 12px;border-radius:3px;font:700 12.5px inherit;cursor:pointer;width:100%;margin-top:6px}'
    + '#anDrawer .an-btn.sec{background:var(--card,#fff);color:var(--green-d,#2F5239);border:1.5px solid var(--green,#3F6B4C)}'
    + '#anDrawer .an-btn.dgr{background:var(--clay,#B4503C);color:#fff}'
    + '#anToasts{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:600;display:flex;flex-direction:column;gap:8px;align-items:center}'
    + '#anToasts .toast{display:flex;gap:10px;align-items:center;background:var(--ink,#26251F);color:var(--bg,#F2F0E9);font:600 13px inherit;padding:10px 14px;border-radius:3px;border-left:3px solid var(--amber,#C08A2E);box-shadow:0 14px 36px rgba(0,0,0,.3)}'
    + '#anToasts .toast button{border:1px solid currentColor;background:none;color:inherit;font:700 12px inherit;padding:5px 10px;border-radius:3px;cursor:pointer}'
    + '@media(max-width:960px){.an .an-shell{grid-template-columns:1fr}.an .an-ctl{position:static;max-height:none}.an .an-grid{grid-template-columns:1fr}}'
    + '@media(pointer:coarse){.an .an-btn{min-height:40px}.an select,.an input[type=search]{min-height:40px}.an .an-step button{width:38px;height:38px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function shell() {
    return ''
      + '<div class="an-views" id="anViews"></div>'
      + '<div class="an-demo" id="anDemo" style="display:none">Показаны демонстрационные данные — они не сохраняются. <button class="an-btn sec" data-an="real">Вернуть мои данные</button></div>'
      + '<div class="an-shell"><aside class="an-ctl">'
      + '<div class="an-h">Фильтры</div>'
      + '<label class="an-cl">Период</label><select id="anPeriod"><option value="all">Всё время</option><option value="30">30 дней</option><option value="90">90 дней</option><option value="365">Год</option></select>'
      + '<label class="an-cl">Карго</label><select id="anCargo"><option value="all">Все карго</option></select>'
      + '<label class="an-cl">Поиск</label><input type="search" id="anQ" placeholder="товар, трек, коробка">'
      + '<div class="an-tg"><span>Включая брак</span><label class="an-sw"><input type="checkbox" id="anDef"><span class="an-sl"></span></label></div>'
      + '<div class="an-h">Графики</div>'
      + '<label class="an-cl">Группировка</label><select id="anGroup"><option value="box">По коробкам</option><option value="cargo">По карго</option><option value="month">По месяцам</option><option value="mp">По площадкам</option></select>'
      + '<label class="an-cl">Метрика</label><select id="anMetric"><option value="landed">Себестоимость</option><option value="goods">Товары</option><option value="cargo">Карго</option><option value="margin">Маржа</option><option value="w">Вес</option></select>'
      + '<label class="an-cl">Вид графика групп</label><select id="anKind"><option value="bar">Столбцы</option><option value="line">Линия</option></select>'
      + '<label class="an-cl">Топ товаров</label><div class="an-step"><button data-an="topM">−</button><b id="anTopV">8</b><button data-an="topP">+</button></div>'
      + '<label class="an-cl">Палитра</label><select id="anPal"><option value="mix">Смешанная</option><option value="forest">Лесная</option><option value="amber">Янтарная</option><option value="steel">Стальная</option></select>'
      + '<label class="an-cl">Валюта</label><select id="anCur"><option value="RUB">₽ рубли</option><option value="CNY">¥ юани</option></select>'
      + '<div class="an-tg"><span>Тёмная тема</span><label class="an-sw"><input type="checkbox" id="anTheme"><span class="an-sl"></span></label></div>'
      + '<div class="an-h">What-if моделирование</div>'
      + '<div class="an-tg"><span>Своя комиссия %</span><label class="an-sw"><input type="checkbox" id="anOvCommOn"><span class="an-sl"></span></label></div>'
      + '<div class="an-rv"><span>Комиссия</span><b id="anOvCommV">8%</b></div><input type="range" id="anOvComm" min="0" max="25" step="0.5">'
      + '<div class="an-tg"><span>Своя ставка карго ₽/кг</span><label class="an-sw"><input type="checkbox" id="anOvCargoOn"><span class="an-sl"></span></label></div>'
      + '<div class="an-rv"><span>Ставка</span><b id="anOvCargoV">350 ₽/кг</b></div><input type="range" id="anOvCargo" min="0" max="1000" step="10">'
      + '<div class="an-tg"><span>Свой курс ¥</span><label class="an-sw"><input type="checkbox" id="anOvCnyOn"><span class="an-sl"></span></label></div>'
      + '<div class="an-rv"><span>Курс</span><b id="anOvCnyV">12.5</b></div><input type="range" id="anOvCny" min="8" max="20" step="0.1">'
      + '<div class="an-badge" id="anBadge">What-if активен: цифры пересчитаны по вашим параметрам</div>'
      + '<div class="an-h">Действия</div>'
      + '<div class="an-btnrow"><button class="an-btn sec" data-an="reset">Сброс</button><button class="an-btn amb" data-an="rand">Рандом демо</button></div>'
      + '<button class="an-btn sec" data-an="demo">Демо-данные</button>'
      + '<button class="an-btn sec" data-an="saveView">Сохранить представление</button>'
      + '<button class="an-btn" data-an="csvItems">Excel: товары</button>'
      + '<button class="an-btn" data-an="csvSum">Excel: коробки</button>'
      + '<button class="an-btn sec" data-an="png">PNG: структура</button>'
      + '<div class="an-hint">Расчёт тем же движком, что и калькулятор. Подсказки на графике — по наведению или нажатию.</div>'
      + '</aside><div class="an-main">'
      + '<div class="an-kpis" id="anKpis"></div>'
      + '<div class="an-bulk" id="anBulk"><b id="anBulkN"></b><button class="an-btn dgr" data-an="bulkExcl">Исключить выбранные</button><button class="an-btn sec" data-an="bulkBack">Вернуть в анализ</button><button class="an-btn sec" data-an="bulkNone">Снять выделение</button></div>'
      + '<div class="an-grid">'
      + '<div class="an-panel"><h3>Структура себестоимости <button data-an="png">png</button></h3><canvas id="anDonut"></canvas><div class="an-legend" id="anLeg"></div></div>'
      + '<div class="an-panel"><h3 id="anHGroup">Расходы по коробкам</h3><canvas id="anGroupC"></canvas></div>'
      + '<div class="an-panel"><h3>Динамика по месяцам</h3><canvas id="anMonth"></canvas></div>'
      + '<div class="an-panel"><h3 id="anHTop">Топ товаров</h3><canvas id="anTop"></canvas></div>'
      + '<div class="an-panel wide"><h3>Сравнение карго-компаний</h3><div class="an-tblwrap"><table id="anTCargo"></table></div></div>'
      + '<div class="an-panel wide"><h3>Товары <span style="font:600 11px inherit;color:var(--a-ink3)">клик — детали · чекбокс — массовые действия</span></h3><div class="an-tblwrap"><table id="anTItems"></table></div></div>'
      + '</div></div></div>';
  }

  function mount(container) {
    root = document.createElement('div');
    root.className = 'an';
    root.innerHTML = shell();
    container.innerHTML = '';
    container.appendChild(root);
    if (!document.getElementById('anScrim')) {
      var sc = document.createElement('div'); sc.id = 'anScrim'; sc.addEventListener('click', closeDrawer); document.body.appendChild(sc);
      var dr = document.createElement('aside'); dr.id = 'anDrawer';
      dr.innerHTML = '<div class="hd"><h3 id="anDTitle"></h3><button class="an-btn sec" style="width:auto;margin:0;padding:6px 10px" data-an="dClose">Закрыть</button></div><div class="bd" id="anDBody"></div>';
      document.body.appendChild(dr);
      var tp = document.createElement('div'); tp.id = 'anTip'; document.body.appendChild(tp);
      var ts = document.createElement('div'); ts.id = 'anToasts'; document.body.appendChild(ts);
      bindGlobal();
    }
    bindRoot();
    fillCargo();
    syncCtl();
  }

  function ctx(id) {
    var c = document.getElementById(id); if (!c) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return null;
    c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr);
    var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    return { g: g, w: w, h: h, c: c };
  }
  function hot(c, x, y, w, h, label) { HOTS.push({ c: c, x: x, y: y, w: w, h: h, label: label }); }
  function noData(o) { o.g.fillStyle = cssVar('--ink3', '#9B9689'); o.g.font = '13px sans-serif'; o.g.textAlign = 'center'; o.g.fillText('Нет данных', o.w / 2, o.h / 2); }

  function donut() {
    var o = ctx('anDonut'); if (!o) return; var g = o.g;
    HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    var s = { goods: 0, china: 0, cargo: 0, comm: 0 };
    ROWS.forEach(function (r) { s.goods += r.goods; s.china += r.china; s.cargo += r.cargo; s.comm += r.comm; });
    s.defect = DEFECT;
    var total = s.goods + s.china + s.cargo + s.comm + s.defect;
    var keys = [['goods', 'Товар', pal()[0]], ['china', 'Китай', pal()[1]], ['cargo', 'Карго', pal()[2]], ['comm', 'Комиссия', pal()[4]], ['defect', 'Брак', pal()[5]]];
    var cx = o.w / 2, cy = o.h / 2, R = Math.min(o.w, o.h) / 2 - 8, r0 = R * 0.62, a = -Math.PI / 2;
    if (total <= 0) { noData(o); document.getElementById('anLeg').innerHTML = ''; return; }
    keys.forEach(function (k) {
      var v = s[k[0]]; if (v <= 0) return;
      var a2 = a + (v / total) * Math.PI * 2;
      g.beginPath(); g.arc(cx, cy, R, a, a2); g.arc(cx, cy, r0, a2, a, true); g.closePath(); g.fillStyle = k[2]; g.fill();
      hot(o.c, cx - R, cy - R, 2 * R, 2 * R, k[1] + ': ' + money(v) + ' (' + Math.round(v / total * 100) + '%)');
      a = a2;
    });
    g.fillStyle = cssVar('--green-d', '#2F5239'); g.font = '700 15px sans-serif'; g.textAlign = 'center'; g.fillText(money(total), cx, cy);
    g.fillStyle = cssVar('--ink2', '#6B675B'); g.font = '11px sans-serif'; g.fillText('себестоимость', cx, cy + 15);
    document.getElementById('anLeg').innerHTML = keys.filter(function (k) { return s[k[0]] > 0; }).map(function (k) { return '<span><i style="background:' + k[2] + '"></i>' + k[1] + '</span>'; }).join('');
  }
  function groupData() {
    var m = {};
    ROWS.forEach(function (r) {
      var k = S.group === 'box' ? r.box : S.group === 'cargo' ? r.cargo : S.group === 'month' ? (r.date || '').slice(0, 7) || '—' : r.mp;
      m[k] = (m[k] || 0) + metricVal(r);
    });
    var keys = S.group === 'month' ? Object.keys(m).sort() : Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
    return { keys: keys, vals: keys.map(function (k) { return m[k]; }) };
  }
  function groupChart() {
    var d = groupData();
    document.getElementById('anHGroup').textContent = ({ box: 'Расходы по коробкам', cargo: 'Расходы по карго', month: 'Расходы по месяцам', mp: 'Расходы по площадкам' })[S.group];
    var o = ctx('anGroupC'); if (!o) return; var g = o.g;
    HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    if (!d.keys.length) { noData(o); return; }
    var vals = d.vals, max = Math.max.apply(null, vals.map(Math.abs)) || 1;
    var ink2 = cssVar('--ink2', '#6B675B');
    if (S.kind === 'line') {
      var pad = 34, step = d.keys.length > 1 ? (o.w - pad * 2) / (d.keys.length - 1) : 0;
      g.beginPath();
      d.keys.forEach(function (k, i) { var x = pad + i * step, y = o.h - 30 - (Math.abs(vals[i]) / max) * (o.h - 60); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokeStyle = pal()[0]; g.lineWidth = 2.5; g.stroke();
      g.lineTo(pad + (d.keys.length - 1) * step, o.h - 30); g.lineTo(pad, o.h - 30); g.closePath();
      var gr = g.createLinearGradient(0, 0, 0, o.h); gr.addColorStop(0, pal()[0] + '44'); gr.addColorStop(1, pal()[0] + '05'); g.fillStyle = gr; g.fill();
      d.keys.forEach(function (k, i) {
        var x = pad + i * step, y = o.h - 30 - (Math.abs(vals[i]) / max) * (o.h - 60);
        g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = pal()[1]; g.fill();
        g.fillStyle = ink2; g.font = '10px sans-serif'; g.textAlign = 'center';
        g.fillText(k.length > 8 ? k.slice(0, 7) + '…' : k, x, o.h - 14);
        hot(o.c, x - 10, y - 10, 20, 20, k + ': ' + metricLabel(vals[i]));
      });
    } else {
      var pad2 = 26, bw = (o.w - pad2 * 2) / d.keys.length;
      d.keys.forEach(function (k, i) {
        var v = vals[i], h = (Math.abs(v) / max) * (o.h - 52), x = pad2 + i * bw + bw * 0.14, y = o.h - 30 - h, w = bw * 0.72;
        var col = v < 0 ? cssVar('--clay', '#B4503C') : pal()[i % pal().length];
        var gr2 = g.createLinearGradient(0, y, 0, o.h - 30); gr2.addColorStop(0, col); gr2.addColorStop(1, col + '55');
        g.fillStyle = gr2; g.fillRect(x, y, w, h);
        g.fillStyle = ink2; g.font = '10px sans-serif'; g.textAlign = 'center';
        g.fillText(k.length > 10 ? k.slice(0, 9) + '…' : k, x + w / 2, o.h - 16);
        g.fillText(fmt0(v), x + w / 2, y - 4);
        hot(o.c, x, y, w, Math.max(h, 6), k + ': ' + metricLabel(v));
      });
    }
  }
  function monthLine() {
    var o = ctx('anMonth'); if (!o) return; var g = o.g;
    HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    var m = {}; ROWS.forEach(function (r) { var k = (r.date || '').slice(0, 7) || '—'; m[k] = (m[k] || 0) + r.landed; });
    var keys = Object.keys(m).sort();
    if (!keys.length) { noData(o); return; }
    var vals = keys.map(function (k) { return m[k]; }), max = Math.max.apply(null, vals) || 1;
    var pad = 34, step = keys.length > 1 ? (o.w - pad * 2) / (keys.length - 1) : 0;
    g.strokeStyle = cssVar('--line', '#E0DBCC'); g.beginPath(); g.moveTo(pad, o.h - 30); g.lineTo(o.w - pad, o.h - 30); g.stroke();
    g.beginPath();
    keys.forEach(function (k, i) { var x = pad + i * step, y = o.h - 30 - (vals[i] / max) * (o.h - 60); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.strokeStyle = pal()[2]; g.lineWidth = 2.5; g.stroke();
    g.lineTo(pad + (keys.length - 1) * step, o.h - 30); g.lineTo(pad, o.h - 30); g.closePath();
    var gr = g.createLinearGradient(0, 0, 0, o.h); gr.addColorStop(0, pal()[2] + '44'); gr.addColorStop(1, pal()[2] + '05'); g.fillStyle = gr; g.fill();
    keys.forEach(function (k, i) {
      var x = pad + i * step, y = o.h - 30 - (vals[i] / max) * (o.h - 60);
      g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = pal()[1]; g.fill();
      g.fillStyle = cssVar('--ink2', '#6B675B'); g.font = '10px sans-serif'; g.textAlign = 'center'; g.fillText(k, x, o.h - 14);
      hot(o.c, x - 10, y - 10, 20, 20, k + ': ' + money(vals[i]));
    });
  }
  function topChart() {
    var o = ctx('anTop'); if (!o) return; var g = o.g;
    HOTS = HOTS.filter(function (h) { return h.c !== o.c; });
    var top = ROWS.slice().sort(function (a, b) { return metricVal(b) - metricVal(a); }).slice(0, S.top);
    document.getElementById('anHTop').textContent = 'Топ товаров · ' + S.top;
    if (!top.length) { noData(o); return; }
    var max = Math.max.apply(null, top.map(function (r) { return Math.abs(metricVal(r)); })) || 1, rh = (o.h - 10) / top.length;
    top.forEach(function (r, i) {
      var v = metricVal(r), w = (Math.abs(v) / max) * (o.w - 150), y = i * rh + 4, x = 140, h = rh - 8;
      g.fillStyle = v < 0 ? cssVar('--clay', '#B4503C') : pal()[i % pal().length];
      g.fillRect(x, y, Math.max(w, 2), h);
      g.fillStyle = cssVar('--ink', '#26251F'); g.font = '11px sans-serif'; g.textAlign = 'right';
      g.fillText(r.name.length > 18 ? r.name.slice(0, 17) + '…' : r.name, x - 8, y + h / 2 + 4);
      g.fillStyle = cssVar('--ink2', '#6B675B'); g.textAlign = 'left';
      g.fillText(metricLabel(v), x + Math.max(w, 2) + 6, y + h / 2 + 4);
      hot(o.c, x, y, Math.max(w, 6), h, r.name + ' (' + r.box + '): ' + metricLabel(v));
    });
  }

  function tables() {
    var by = {};
    ROWS.forEach(function (r) { var c = by[r.cargo] || (by[r.cargo] = { l: 0, w: 0, q: 0, m: 0 }); c.l += r.landed; c.w += r.w; c.q += r.qty; if (r.planned) c.m += r.margin; });
    var ck = Object.keys(by).sort(function (a, b) { return by[b].l - by[a].l; });
    document.getElementById('anTCargo').innerHTML = '<tr><th>Карго</th><th class="num">Расходы</th><th class="num">Вес кг</th><th class="num">Товаров</th><th class="num">₽/кг</th><th class="num">Маржа</th></tr>'
      + (ck.map(function (k) { var c = by[k]; return '<tr><td>' + esc(k) + '</td><td class="num">' + money(c.l) + '</td><td class="num">' + fmt(c.w) + '</td><td class="num">' + c.q + '</td><td class="num">' + fmt(c.w ? c.l / c.w : 0) + '</td><td class="num">' + money(c.m) + '</td></tr>'; }).join('') || '<tr><td colspan="6">Нет данных</td></tr>');
    var rows = ROWS.slice().sort(function (a, b) { var k = SORT.k, av = a[k], bv = b[k]; if (typeof av === 'string') return av.localeCompare(bv, 'ru') * SORT.dir; return (av - bv) * SORT.dir; });
    var cols = [['box', 'Коробка'], ['track', 'Трек'], ['name', 'Товар'], ['qty', 'Кол-во', 1], ['w', 'Вес кг', 1], ['goods', 'Товар', 1], ['china', 'Китай', 1], ['cargo', 'Карго', 1], ['comm', 'Комиссия', 1], ['landed', 'Себестоимость', 1], ['unit', '/шт', 1], ['margin', 'Маржа', 1]];
    document.getElementById('anTItems').innerHTML = '<tr><th></th>' + cols.map(function (c) { return '<th data-k="' + c[0] + '" class="' + (c[2] ? 'num' : '') + '">' + c[1] + (SORT.k === c[0] ? (SORT.dir < 0 ? ' ↓' : ' ↑') : '') + '</th>'; }).join('') + '</tr>'
      + (rows.map(function (r) {
        return '<tr data-key="' + esc(r.key) + '"><td><input type="checkbox" data-sel="' + esc(r.key) + '"' + (SEL[r.key] ? ' checked' : '') + ' style="width:16px;height:16px;accent-color:var(--a-green)"></td>'
          + cols.map(function (c) { var v = r[c[0]]; return '<td class="' + (c[2] ? 'num' : '') + '">' + (c[2] ? (c[0] === 'qty' ? v : c[0] === 'w' ? fmt(v) : money(v)) : esc(v)) + '</td>'; }).join('') + '</tr>';
      }).join('') || '<tr><td colspan="13">Нет данных</td></tr>');
    bulk();
  }
  function bulk() {
    var n = Object.keys(SEL).length;
    document.getElementById('anBulk').classList.toggle('on', n > 0);
    document.getElementById('anBulkN').textContent = 'Выбрано: ' + n;
  }
  function kpis() {
    var land = 0, w = 0, q = 0, margin = 0, planned = 0;
    ROWS.forEach(function (r) { land += r.landed; w += r.w; q += r.qty; if (r.planned) { margin += r.margin; planned++; } });
    var cards = [[money(land), 'Расходы всего'], [fmt(w) + ' кг', 'Общий вес'], [q + ' шт', 'Товаров'], [BOXES.length, 'Коробок'], [money(q ? land / q : 0), 'Себестоимость / шт'], [planned ? money(margin) : '—', 'Маржа при планах']];
    if (DEFECT > 0) cards.push([money(DEFECT), 'Убыток по браку']);
    document.getElementById('anKpis').innerHTML = cards.map(function (c, i) { return '<div class="an-kpi" style="animation-delay:' + (i * 45) + 'ms"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('');
  }
  function renderViews() {
    var host = document.getElementById('anViews');
    host.innerHTML = VIEWS.map(function (v, i) { return '<span class="an-vchip' + (i === CUR ? ' on' : '') + '" draggable="true" data-v="' + i + '"><span data-apply="' + i + '">' + esc(v.name) + '</span><button data-del="' + i + '" title="Удалить">✕</button></span>'; }).join('')
      || '<span style="font:600 12px inherit;color:var(--a-ink3)">Сохранённых представлений нет — настройте фильтры и нажмите «Сохранить представление».</span>';
    var dragI = null;
    host.querySelectorAll('.an-vchip').forEach(function (ch) {
      ch.addEventListener('dragstart', function () { dragI = +ch.getAttribute('data-v'); ch.classList.add('drag'); });
      ch.addEventListener('dragend', function () { ch.classList.remove('drag'); });
      ch.addEventListener('dragover', function (e) { e.preventDefault(); });
      ch.addEventListener('drop', function (e) {
        e.preventDefault();
        var to = +ch.getAttribute('data-v');
        if (dragI === null || dragI === to) return;
        var m = VIEWS.splice(dragI, 1)[0]; VIEWS.splice(to, 0, m); write('cargo_an_views', VIEWS); renderViews();
      });
    });
  }
  function syncCtl() {
    var g = function (id) { return document.getElementById(id); };
    if (!g('anPeriod')) return;
    g('anPeriod').value = S.period; g('anCargo').value = S.cargo; g('anQ').value = S.q;
    g('anGroup').value = S.group; g('anMetric').value = S.metric; g('anKind').value = S.kind;
    g('anTopV').textContent = S.top; g('anPal').value = S.pal; g('anCur').value = S.cur; g('anDef').checked = S.def;
    g('anTheme').checked = document.body.classList.contains('dark');
    g('anOvCommOn').checked = S.ovCommOn; g('anOvComm').value = S.ovComm; g('anOvCommV').textContent = S.ovComm + '%';
    g('anOvCargoOn').checked = S.ovCargoOn; g('anOvCargo').value = S.ovCargo; g('anOvCargoV').textContent = S.ovCargo + ' ₽/кг';
    g('anOvCnyOn').checked = S.ovCnyOn; g('anOvCny').value = S.ovCny; g('anOvCnyV').textContent = S.ovCny;
    g('anBadge').classList.toggle('on', S.ovCommOn || S.ovCargoOn || S.ovCnyOn);
    g('anDemo').style.display = DEMO ? 'flex' : 'none';
    write('cargo_an_state', S);
  }
  function fillCargo() {
    var sel = document.getElementById('anCargo'); if (!sel) return;
    var names = {};
    boxesSrc().forEach(function (b) { if (b) names[cargoName(b.cargoId)] = b.cargoId; });
    sel.innerHTML = '<option value="all">Все карго</option>' + Object.keys(names).map(function (n) { return '<option value="' + names[n] + '">' + esc(n) + '</option>'; }).join('');
    sel.value = S.cargo;
    if (sel.value !== S.cargo) { S.cargo = 'all'; sel.value = 'all'; }
  }
  function draw() {
    if (!root || drawing) return;
    drawing = true;
    build(); kpis(); donut(); groupChart(); monthLine(); topChart(); tables(); renderViews(); syncCtl();
    drawing = false;
  }

  function toast(msg, undo) {
    var host = document.getElementById('anToasts'); if (!host) return;
    var t = document.createElement('div'); t.className = 'toast'; t.innerHTML = '<span>' + esc(msg) + '</span>';
    if (undo) { var b = document.createElement('button'); b.textContent = 'Отменить'; b.onclick = function () { undo(); t.remove(); }; t.appendChild(b); }
    host.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 6500);
  }
  function csv(name, head, rows) {
    var s = '\uFEFF' + head.join(';') + '\n' + rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n');
    var b = new Blob([s], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function openDrawer(it) {
    document.getElementById('anDTitle').textContent = it.name;
    var tot = it.landed || 1;
    var seg = [['Товар', it.goods, pal()[0]], ['Китай', it.china, pal()[1]], ['Карго', it.cargo, pal()[2]], ['Комиссия', it.comm, pal()[4]]];
    var h = '<div class="dbar">' + seg.map(function (s) { return '<i style="width:' + (s[1] / tot * 100).toFixed(1) + '%;background:' + s[2] + '"></i>'; }).join('') + '</div>';
    h += '<div class="drow"><span>Коробка</span><b>' + esc(it.box) + '</b></div><div class="drow"><span>Трек</span><b>' + esc(it.track || '—') + '</b></div><div class="drow"><span>Карго</span><b>' + esc(it.cargo) + '</b></div><div class="drow"><span>Площадка</span><b>' + esc(it.mp) + '</b></div><div class="drow"><span>Количество</span><b>' + it.qty + ' шт</b></div><div class="drow"><span>Вес</span><b>' + fmt(it.w) + ' кг</b></div>';
    seg.forEach(function (s) { h += '<div class="drow"><span>' + s[0] + '</span><b>' + money(s[1]) + '</b></div>'; });
    h += '<div class="drow"><span>Себестоимость партии</span><b>' + money(it.landed) + '</b></div><div class="drow"><span>Себестоимость / шт</span><b>' + money(it.unit) + '</b></div><div class="drow"><span>План продаж</span><b>' + (it.planned ? money(it.target) : '—') + '</b></div><div class="drow"><span>Маржа</span><b style="color:' + (it.margin >= 0 ? 'var(--green-d,#2F5239)' : 'var(--clay,#B4503C)') + '">' + (it.planned ? money(it.margin) : '—') + '</b></div>';
    if (it.defect) h += '<div class="drow"><span>Статус</span><b style="color:var(--clay,#B4503C)">брак</b></div>';
    h += '<button class="an-btn" data-an="dOpen">Открыть калькулятор</button>';
    if (it.url) h += '<button class="an-btn sec" data-an="dUrl">Открыть площадку</button>';
    h += '<button class="an-btn sec" data-an="dCsv">CSV этой позиции</button>';
    h += '<button class="an-btn ' + (EXCL.indexOf(it.key) >= 0 ? 'sec' : 'dgr') + '" data-an="dExcl">' + (EXCL.indexOf(it.key) >= 0 ? 'Вернуть в анализ' : 'Исключить из анализа') + '</button>';
    document.getElementById('anDBody').innerHTML = h;
    document.getElementById('anDBody').setAttribute('data-key', it.key);
    document.getElementById('anDrawer').classList.add('on');
    document.getElementById('anScrim').classList.add('on');
  }
  function closeDrawer() {
    var d = document.getElementById('anDrawer'); if (d) d.classList.remove('on');
    var s = document.getElementById('anScrim'); if (s) s.classList.remove('on');
  }
  function currentDrawerItem() {
    var k = document.getElementById('anDBody').getAttribute('data-key');
    return ROWS.find(function (r) { return r.key === k; });
  }

  function act(a, el) {
    if (a === 'topM') { S.top = Math.max(3, S.top - 1); draw(); return; }
    if (a === 'topP') { S.top = Math.min(12, S.top + 1); draw(); return; }
    if (a === 'reset') { var old = JSON.parse(JSON.stringify(S)); S = Object.assign({}, DEF); CUR = -1; fillCargo(); draw(); toast('Параметры сброшены', function () { S = old; fillCargo(); draw(); }); return; }
    if (a === 'rand') { DEMO = true; SEED = seed(true); fillCargo(); draw(); toast('Демо-набор перегенерирован'); return; }
    if (a === 'demo') { DEMO = true; SEED = null; fillCargo(); draw(); return; }
    if (a === 'real') { DEMO = false; SEED = null; fillCargo(); draw(); return; }
    if (a === 'saveView') {
      var name = prompt('Название представления', 'Моё представление'); if (!name) return;
      VIEWS.push({ name: name, state: JSON.parse(JSON.stringify(S)) }); write('cargo_an_views', VIEWS); CUR = VIEWS.length - 1; renderViews(); toast('Представление сохранено'); return;
    }
    if (a === 'csvItems') {
      csv('cargo-items.csv', ['Коробка', 'Трек', 'Товар', 'Кол-во', 'Вес кг', 'Товар', 'Китай', 'Карго', 'Комиссия', 'Себестоимость', '/шт', 'Маржа', 'Брак', 'Ссылка'],
        ROWS.map(function (r) { return [r.box, r.track, r.name, r.qty, fmt(r.w), fmt(r.goods), fmt(r.china), fmt(r.cargo), fmt(r.comm), fmt(r.landed), fmt(r.unit), r.planned ? fmt(r.margin) : '', r.defect ? 'да' : '', r.url]; }));
      toast('CSV товаров выгружен'); return;
    }
    if (a === 'csvSum') {
      csv('cargo-boxes.csv', ['Коробка', 'Карго', 'Дата', 'Товаров', 'Вес кг', 'Себестоимость', 'Маржа'],
        BOXES.map(function (b) { return [b.name, b.cargo, b.date, b.items, fmt(b.weight), fmt(b.landed), fmt(b.margin)]; }));
      toast('CSV коробок выгружен'); return;
    }
    if (a === 'png') { var c = document.getElementById('anDonut'); var link = document.createElement('a'); link.href = c.toDataURL('image/png'); link.download = 'cargo-structure.png'; link.click(); toast('PNG структуры сохранён'); return; }
    if (a === 'bulkExcl') {
      var keys = Object.keys(SEL);
      keys.forEach(function (k) { if (EXCL.indexOf(k) < 0) EXCL.push(k); });
      write('cargo_an_excl', EXCL); SEL = {}; draw();
      toast('Исключено позиций: ' + keys.length, function () { EXCL = EXCL.filter(function (k) { return keys.indexOf(k) < 0; }); write('cargo_an_excl', EXCL); draw(); });
      return;
    }
    if (a === 'bulkBack') {
      var keys2 = Object.keys(SEL);
      EXCL = EXCL.filter(function (k) { return keys2.indexOf(k) < 0; });
      write('cargo_an_excl', EXCL); SEL = {}; draw(); toast('Возвращено в анализ: ' + keys2.length); return;
    }
    if (a === 'bulkNone') { SEL = {}; tables(); return; }
    if (a === 'dClose') { closeDrawer(); return; }
    if (a === 'dOpen') { closeDrawer(); if (window.CC && CC.S) { CC.S.view = 'boxes'; CC.store.persist(); CC.render(); } else location.href = 'cargo.html'; return; }
    if (a === 'dUrl') { var it = currentDrawerItem(); if (it && it.url) window.open(it.url, '_blank', 'noopener'); return; }
    if (a === 'dCsv') {
      var it2 = currentDrawerItem(); if (!it2) return;
      csv('item.csv', ['Коробка', 'Трек', 'Товар', 'Кол-во', 'Вес', 'Товар', 'Китай', 'Карго', 'Комиссия', 'Себестоимость', '/шт', 'Маржа'],
        [[it2.box, it2.track, it2.name, it2.qty, fmt(it2.w), fmt(it2.goods), fmt(it2.china), fmt(it2.cargo), fmt(it2.comm), fmt(it2.landed), fmt(it2.unit), it2.planned ? fmt(it2.margin) : '']]);
      return;
    }
    if (a === 'dExcl') {
      var it3 = currentDrawerItem(); if (!it3) return;
      var was = EXCL.indexOf(it3.key) >= 0;
      if (was) EXCL = EXCL.filter(function (k) { return k !== it3.key; }); else EXCL.push(it3.key);
      write('cargo_an_excl', EXCL); closeDrawer(); draw();
      toast(was ? 'Позиция возвращена в анализ' : 'Позиция исключена из анализа', function () {
        if (was) EXCL.push(it3.key); else EXCL = EXCL.filter(function (k) { return k !== it3.key; });
        write('cargo_an_excl', EXCL); draw();
      });
      return;
    }
  }

  function bindRoot() {
    root.addEventListener('click', function (e) {
      var a = e.target.closest('[data-an]');
      if (a) { act(a.getAttribute('data-an'), a); return; }
      var ap = e.target.closest('[data-apply]');
      if (ap) { var i = +ap.getAttribute('data-apply'); S = Object.assign({}, DEF, VIEWS[i].state); CUR = i; fillCargo(); draw(); return; }
      var dl = e.target.closest('[data-del]');
      if (dl) {
        e.stopPropagation();
        var j = +dl.getAttribute('data-del'), rem = VIEWS.splice(j, 1)[0];
        write('cargo_an_views', VIEWS); CUR = -1; renderViews();
        toast('Представление «' + rem.name + '» удалено', function () { VIEWS.splice(j, 0, rem); write('cargo_an_views', VIEWS); renderViews(); });
        return;
      }
      var th = e.target.closest('#anTItems th[data-k]');
      if (th) { var k = th.getAttribute('data-k'); if (SORT.k === k) SORT.dir *= -1; else { SORT.k = k; SORT.dir = -1; } tables(); return; }
      var tr = e.target.closest('#anTItems tr[data-key]');
      if (tr) {
        if (e.target.type === 'checkbox') {
          var key = e.target.getAttribute('data-sel');
          if (e.target.checked) SEL[key] = true; else delete SEL[key];
          bulk(); return;
        }
        var it = ROWS.find(function (r) { return r.key === tr.getAttribute('data-key'); });
        if (it) openDrawer(it);
      }
    });
    root.addEventListener('change', function (e) {
      var id = e.target.id;
      if (id === 'anPeriod') { S.period = e.target.value; CUR = -1; draw(); }
      else if (id === 'anCargo') { S.cargo = e.target.value; CUR = -1; draw(); }
      else if (id === 'anGroup') { S.group = e.target.value; draw(); }
      else if (id === 'anMetric') { S.metric = e.target.value; draw(); }
      else if (id === 'anKind') { S.kind = e.target.value; draw(); }
      else if (id === 'anPal') { S.pal = e.target.value; draw(); }
      else if (id === 'anCur') { S.cur = e.target.value; draw(); }
      else if (id === 'anDef') { S.def = e.target.checked; draw(); }
      else if (id === 'anOvCommOn') { S.ovCommOn = e.target.checked; draw(); }
      else if (id === 'anOvCargoOn') { S.ovCargoOn = e.target.checked; draw(); }
      else if (id === 'anOvCnyOn') { S.ovCnyOn = e.target.checked; draw(); }
      else if (id === 'anTheme') {
        var on = e.target.checked;
        document.body.classList.toggle('dark', on);
        var s = read('cargo_settings', {}) || {}; s.dark = on; write('cargo_settings', s);
        localStorage.setItem('cargo_acc_theme', on ? 'dark' : 'light');
        draw();
      }
    });
    root.addEventListener('input', function (e) {
      var id = e.target.id;
      if (id === 'anQ') { S.q = e.target.value.toLowerCase().trim(); CUR = -1; draw(); }
      else if (id === 'anOvComm') { S.ovComm = +e.target.value; S.ovCommOn = true; draw(); }
      else if (id === 'anOvCargo') { S.ovCargo = +e.target.value; S.ovCargoOn = true; draw(); }
      else if (id === 'anOvCny') { S.ovCny = +e.target.value; S.ovCnyOn = true; draw(); }
    });
  }

  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('#anDrawer [data-an]');
      if (a) act(a.getAttribute('data-an'), a);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    function tipAt(e, sticky) {
      var tip = document.getElementById('anTip'); if (!tip || !root) return;
      var hit = null;
      for (var i = HOTS.length - 1; i >= 0; i--) {
        var h = HOTS[i], r = h.c.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { hit = h; break; }
      }
      if (hit) {
        tip.style.display = 'block'; tip.textContent = hit.label;
        tip.style.left = Math.min(window.innerWidth - 260, e.clientX + 14) + 'px';
        tip.style.top = (e.clientY + 14) + 'px';
        if (sticky) setTimeout(function () { tip.style.display = 'none'; }, 2600);
      } else tip.style.display = 'none';
    }
    document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') tipAt(e, false); });
    document.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') tipAt(e, true); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 150); });
  }

  function boot() {
    var page = document.getElementById('anRoot');
    if (page) {
      mode = 'page';
      if (!read('cargo_boxes', []).length) DEMO = true;
      mount(page); draw();
      return;
    }
    if (window.CC && CC.S && CC.render) {
      mode = 'cc';
      var orig = CC.render;
      CC.render = function () {
        var r = orig.apply(this, arguments);
        try {
          if (CC.S.view === 'analytics') {
            var main = document.getElementById('main');
            if (main) { if (!read('cargo_boxes', []).length && !DEMO) DEMO = true; mount(main); draw(); }
          }
        } catch (e) {}
        return r;
      };
      if (CC.S.view === 'analytics') CC.render();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
