/* labels.js — печать этикеток треков: выбор, раскладка, штрих-код Code128, печать/SVG/PNG. Данные калькулятора только читает. */
(function () {
  "use strict";
  var KEY = "cargo_labels_v1";
  var C128 = "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
  var DEF = { w: 62, h: 42, cols: 3, rows: 6, gap: 3, pad: 3.4, font: 100, border: .35, bar: 62, copies: 1, items: 2, zoom: 78, mono: false, guides: true, accent: "forest", theme: "graphite", fBox: true, fCell: true, fWeight: true, fPieces: true, fVolume: true, fCost: false, fDates: true, fCompany: false, fItems: true, fIndex: true };
  var ACC = { forest: "#2F5239", amber: "#A9761C", clay: "#A6462F", steel: "#2E5C7A", ink: "#111111" };
  var L = Object.assign({}, DEF, read());
  var SEL = [], ORDER = [], Q = "", BF = "all", SORT = "code", PAGE = 0, TAB = "sheet", UNDO = [];
  var TR = [], DEMO = false;

  /* ---- проверка демо-лимитов для печати/экспорта ---- */
  function checkLabelsDemoLimit(action) {
    if (typeof isPaidUser === 'function' && isPaidUser()) return true;
    if (typeof isFreeTierLocked !== 'function' || !isFreeTierLocked()) return true;
    var msgs = {
      print: 'Печать этикеток недоступна на бесплатном тарифе. Оформите подписку (299₽/мес).',
      svg: 'Скачивание SVG недоступно на бесплатном тарифе. Оформите подписку (299₽/мес).',
      png: 'Скачивание PNG недоступно на бесплатном тарифе. Оформите подписку (299₽/мес).',
      json: 'Экспорт раскладки недоступен на бесплатном тарифе. Оформите подписку (299₽/мес).'
    };
    alert(msgs[action] || 'Эта функция доступна в подписке (299₽/мес).');
    return false;
  }

  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) {} }
  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function fmt(n) { return (Math.round(N(n) * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function svgi(n) { return '<svg class="lb-i"><use href="#i-' + n + '"/></svg>'; }

  function collect() {
    var boxes = [], cargo = [];
    try { boxes = JSON.parse(localStorage.getItem("cargo_boxes")) || []; } catch (e) {}
    try { cargo = JSON.parse(localStorage.getItem("cargo_companies")) || []; } catch (e) {}
    var out = [];
    (Array.isArray(boxes) ? boxes : []).forEach(function (b) {
      if (!b || typeof b !== "object") return;
      var comp = cargo.find(function (c) { return c && c.id === b.cargoId; });
      var rates = { cny: N(b.rateCNY) || 12.5, usd: N(b.rateUSD) || 90, usdt: N(b.rateUSDT) || 92 };
      (Array.isArray(b.tracks) ? b.tracks : []).forEach(function (t, ti) {
        var its = Array.isArray(t.items) ? t.items : [];
        var pieces = 0, iw = 0, goods = 0, names = [], defects = 0;
        its.forEach(function (i) {
          var q = parseInt(i.qty) || 1;
          if (i.defect) { defects += q; return; }
          pieces += q; iw += N(i.weightTotal);
          goods += N(i.priceRUB) || N(i.priceCNY) * (N(i.customRate) || rates.cny);
          if (i.name) names.push(i.name + (q > 1 ? " ×" + q : ""));
        });
        var pack = N(t.weight), l = N(t.l !== undefined ? t.l : t.length), w = N(t.w !== undefined ? t.w : t.width), hh = N(t.h !== undefined ? t.h : t.height);
        out.push({
          key: String(b.id) + ":" + String(t.id != null ? t.id : ti),
          code: (t.code || t.trackCode || "").trim(),
          box: b.name || "Коробка", boxId: b.id, cell: b.cell || b.cellCode || "",
          company: comp ? comp.name : "", status: b.status || "paid",
          date: b.date || "", arrival: b.arrival || "",
          weight: Math.max(pack, iw), pack: pack, vol: (l * w * hh) / 1e6,
          pieces: pieces, count: its.length, defects: defects, goods: goods, names: names,
          idx: ti + 1, total: (b.tracks || []).length
        });
      });
    });
    if (!out.length) {
      DEMO = true;
      out = [
        { key: "d1", code: "79159163020314", box: "Заказ №14 · книги", boxId: 1, cell: "A-123", company: "Сборный лес", status: "transit", date: "2026-11-28", arrival: "2026-12-19", weight: 9.6, pack: 9.6, vol: .0768, pieces: 26, count: 3, defects: 0, goods: 2340, names: ["Тело человека ×12", "Про слонят ×8", "Аэропорт ×6"], idx: 1, total: 2 },
        { key: "d2", code: "79158827091527", box: "Заказ №14 · книги", boxId: 1, cell: "A-123", company: "Сборный лес", status: "transit", date: "2026-11-28", arrival: "2026-12-19", weight: 8.8, pack: 8.8, vol: .057, pieces: 6, count: 2, defects: 0, goods: 429.14, names: ["Термос детский ×4", "Глазок ×2"], idx: 2, total: 2 },
        { key: "d3", code: "MB-2201", box: "Заказ №15 · мебель", boxId: 2, cell: "M-01", company: "Прямой контейнер", status: "warehouse", date: "2026-12-05", arrival: "", weight: 146, pack: 146, vol: 1.215, pieces: 3, count: 2, defects: 0, goods: 36200, names: ["Кресло велюр ×2", "Столик ×1"], idx: 1, total: 1 }
      ];
    }
    return out;
  }

  function bars(text) {
    var vals = [], s = String(text || "—").slice(0, 28);
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); vals.push(c >= 32 && c <= 126 ? c - 32 : 0); }
    var sum = 104; for (var j = 0; j < vals.length; j++) sum += vals[j] * (j + 1);
    var seq = [104].concat(vals, [sum % 103, 106]), x = 0, out = [];
    seq.forEach(function (code) {
      var p = C128[code] || C128[0];
      for (var k = 0; k < p.length; k++) { var w = +p[k]; if (k % 2 === 0) out.push([x, w]); x += w; }
    });
    return { bars: out, modules: x };
  }

  function labels() {
    var map = {}; TR.forEach(function (t) { map[t.key] = t; });
    var out = [];
    ORDER.forEach(function (k) {
      var t = map[k]; if (!t) return;
      var c = (SEL.find(function (s) { return s.key === k; }) || {}).copies || L.copies;
      for (var i = 0; i < c; i++) out.push({ t: t, n: i + 1, of: c });
    });
    return out;
  }
  function perPage() { return Math.max(1, L.cols) * Math.max(1, L.rows); }
  function pages() { return Math.max(1, Math.ceil(labels().length / perPage())); }

  function clip(s, maxChars) { s = String(s || ""); return s.length > maxChars ? s.slice(0, Math.max(1, maxChars - 1)) + "…" : s; }

  function pageSVG(pi) {
    var all = labels(), pp = perPage(), slice = all.slice(pi * pp, pi * pp + pp);
    var MW = 210, MH = 297;
    var gridW = L.cols * L.w + (L.cols - 1) * L.gap, gridH = L.rows * L.h + (L.rows - 1) * L.gap;
    var ox = Math.max(4, (MW - gridW) / 2), oy = Math.max(4, (MH - gridH) / 2);
    var ink = L.mono ? "#000000" : "#141414", acc = L.mono ? "#000000" : ACC[L.accent];
    var fs = L.font / 100, s = [];
    s.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + MW + 'mm" height="' + MH + 'mm" viewBox="0 0 ' + MW + ' ' + MH + '">');
    s.push('<rect width="' + MW + '" height="' + MH + '" fill="#ffffff"/>');
    if (L.guides) {
      s.push('<g stroke="' + (L.mono ? "#999" : "#c9c2b0") + '" stroke-width="0.15" fill="none">');
      [[ox - 2, oy - 2, 1, 0], [ox - 2, oy - 2, 0, 1], [ox + gridW + 2, oy - 2, -1, 0], [ox + gridW + 2, oy - 2, 0, 1],
       [ox - 2, oy + gridH + 2, 1, 0], [ox - 2, oy + gridH + 2, 0, -1], [ox + gridW + 2, oy + gridH + 2, -1, 0], [ox + gridW + 2, oy + gridH + 2, 0, -1]]
        .forEach(function (m) { s.push('<path d="M' + m[0] + ' ' + m[1] + 'h' + (m[2] * 3) + 'M' + m[0] + ' ' + m[1] + 'v' + (m[3] * 3) + '"/>'); });
      s.push('</g>');
    }
    slice.forEach(function (item, i) {
      var t = item.t, cx = ox + (i % L.cols) * (L.w + L.gap), cy = oy + Math.floor(i / L.cols) * (L.h + L.gap);
      var x = cx + L.pad, y = cy + L.pad, iw = L.w - L.pad * 2, ih = L.h - L.pad * 2;
      s.push('<g>');
      if (L.border > 0) s.push('<rect x="' + cx + '" y="' + cy + '" width="' + L.w + '" height="' + L.h + '" fill="none" stroke="' + (L.mono ? "#000" : acc) + '" stroke-width="' + L.border + '"' + (L.guides ? ' stroke-dasharray="1.2 0.8"' : '') + '/>');
      if (!L.mono) s.push('<rect x="' + cx + '" y="' + cy + '" width="' + L.w + '" height="' + (1.5 * fs) + '" fill="' + acc + '"/>');
      var cur = y + (L.mono ? 0 : 1.9 * fs), ch = Math.max(6, Math.floor(iw / (1.62 * fs)));
      function line(txt, size, weight, color, dy) {
        cur += dy || 0;
        s.push('<text x="' + x + '" y="' + (cur + size) + '" font-family="-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-size="' + size + '" font-weight="' + weight + '" fill="' + color + '">' + esc(clip(txt, Math.floor(iw / (size * .53)))) + '</text>');
        cur += size * 1.24;
      }
      if (L.fBox) line(t.box, 3.05 * fs, 700, ink);
      var meta = [];
      if (L.fCell && t.cell) meta.push("ЯЧЕЙКА " + t.cell);
      if (L.fIndex) meta.push((pi * pp + i + 1) + "/" + all.length + (item.of > 1 ? " · копия " + item.n + "/" + item.of : ""));
      if (meta.length) line(meta.join("  ·  "), 2.5 * fs, 600, L.mono ? "#000" : acc);
      if (L.fCompany && t.company) line(t.company, 2.4 * fs, 500, "#4a4a4a");
      var stats = [];
      if (L.fWeight) stats.push(fmt(t.weight) + " кг");
      if (L.fPieces) stats.push(t.pieces + " шт");
      if (L.fVolume && t.vol > 0) stats.push(fmt(t.vol) + " м³");
      if (stats.length) line(stats.join("   "), 3.5 * fs, 800, ink, .5 * fs);
      if (L.fCost && t.goods > 0) line("Товары: " + fmt(t.goods) + " ₽", 2.5 * fs, 600, "#333");
      if (L.fDates && (t.date || t.arrival)) line(t.date + (t.arrival ? " → " + t.arrival : ""), 2.3 * fs, 500, "#5a5a5a");
      if (L.fItems && L.items > 0 && t.names.length) {
        t.names.slice(0, L.items).forEach(function (n) { if (cur + 2.4 * fs < cy + ih - (L.bar > 0 ? 6 : 0)) line("· " + n, 2.3 * fs, 400, "#3a3a3a"); });
        if (t.names.length > L.items && cur + 2.2 * fs < cy + ih - (L.bar > 0 ? 6 : 0)) line("· ещё " + (t.names.length - L.items) + " поз.", 2.2 * fs, 400, "#777");
      }
      if (L.bar > 0) {
        var bh = Math.max(3, (ih * L.bar) / 100 * .42), by = cy + L.h - L.pad - bh - 3.1 * fs;
        if (by > cur) {
          var b = bars(t.code || t.box), sc = iw / b.modules;
          s.push('<g fill="#000">');
          b.bars.forEach(function (r) { s.push('<rect x="' + (x + r[0] * sc).toFixed(3) + '" y="' + by.toFixed(2) + '" width="' + (r[1] * sc).toFixed(3) + '" height="' + bh.toFixed(2) + '"/>'); });
          s.push('</g>');
          s.push('<text x="' + (x + iw / 2) + '" y="' + (by + bh + 2.6 * fs) + '" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="' + (2.7 * fs) + '" font-weight="700" fill="#000">' + esc(clip(t.code || "без номера", ch)) + '</text>');
        }
      }
      s.push('</g>');
    });
    if (!slice.length) s.push('<text x="105" y="148" text-anchor="middle" font-family="Arial" font-size="6" fill="#9a9a9a">Выбери треки слева — этикетки появятся здесь</text>');
    s.push('<text x="' + ox + '" y="' + (MH - 3) + '" font-family="Arial" font-size="2.4" fill="#9a9a9a">Карго Калькулятор · лист ' + (pi + 1) + '/' + pages() + ' · ' + L.w + '×' + L.h + ' мм · ' + L.cols + '×' + L.rows + '</text>');
    s.push('</svg>');
    return s.join("");
  }

  /* ---------- chrome ---------- */
  var st = document.createElement("style");
  st.textContent = ""
    + "#lb-root{position:fixed;inset:0;z-index:200;display:none;flex-direction:column;background:#161A15;color:#E8E5D9;font:14px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}"
    + "#lb-root.on{display:flex}"
    + "#lb-root::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.5;background:radial-gradient(700px 340px at 8% -6%,rgba(92,143,106,.22),transparent 60%),radial-gradient(620px 320px at 96% 2%,rgba(192,138,46,.18),transparent 62%),radial-gradient(560px 420px at 50% 106%,rgba(138,106,69,.16),transparent 60%)}"
    + "#lb-root *{box-sizing:border-box}"
    + ".lb-i{width:1.05em;height:1.05em;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.18em;flex:none}"
    + ".lb-hd{position:relative;display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid #333A2F;background:rgba(33,37,30,.86);backdrop-filter:blur(10px);flex-wrap:wrap}"
    + ".lb-hd h2{margin:0;font-size:15.5px;display:flex;align-items:center;gap:8px;color:#9CC7A6}"
    + ".lb-hd .sp{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}"
    + ".lb-b{position:relative;flex:1;display:grid;grid-template-columns:296px 1fr 282px;min-height:0}"
    + ".lb-p{min-height:0;display:flex;flex-direction:column;background:rgba(33,37,30,.72);border-right:1px solid #333A2F}"
    + ".lb-p.right{border-right:none;border-left:1px solid #333A2F}"
    + ".lb-ph{padding:10px 12px;border-bottom:1px solid #333A2F;font:700 11px/1 inherit;letter-spacing:.6px;text-transform:uppercase;color:#8FA98F;display:flex;align-items:center;gap:7px}"
    + ".lb-ph b{margin-left:auto;color:#C08A2E;font-variant-numeric:tabular-nums}"
    + ".lb-sc{overflow:auto;padding:10px 12px;flex:1;min-height:0}"
    + ".lb-sc::-webkit-scrollbar,#lb-sheet::-webkit-scrollbar{width:11px;height:11px}"
    + ".lb-sc::-webkit-scrollbar-track,#lb-sheet::-webkit-scrollbar-track{background:#1C211B}"
    + ".lb-sc::-webkit-scrollbar-thumb,#lb-sheet::-webkit-scrollbar-thumb{background:#5C7A5C;border:2px solid #1C211B;border-radius:3px}"
    + ".lb-sc::-webkit-scrollbar-thumb:hover,#lb-sheet::-webkit-scrollbar-thumb:hover{background:#C08A2E}"
    + ".lb-sc,#lb-sheet{scrollbar-width:thin;scrollbar-color:#5C7A5C #1C211B}"
    + "#lb-sheet{overflow:auto;padding:18px;display:flex;flex-direction:column;align-items:center;gap:16px;background:repeating-linear-gradient(45deg,#12160F,#12160F 12px,#141810 12px,#141810 24px)}"
    + ".lb-page{background:#fff;box-shadow:0 18px 50px rgba(0,0,0,.5);flex:none;position:relative}"
    + ".lb-page svg{display:block}"
    + ".lb-row{display:flex;align-items:center;gap:8px;padding:7px 8px;border:1px solid #333A2F;border-radius:3px;margin-bottom:6px;background:#1E231C;cursor:pointer;transition:.14s}"
    + ".lb-row:hover{border-color:#5C7A5C;background:#232922}"
    + ".lb-row.on{border-color:#7FB08A;background:#222C24}"
    + ".lb-row.drag{opacity:.4}.lb-row.over{border-color:#C08A2E;box-shadow:0 0 0 2px rgba(192,138,46,.3)}"
    + ".lb-row .g{flex:1;min-width:0}"
    + ".lb-row .t{font:700 12px/1.3 inherit;color:#E8E5D9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + ".lb-row .m{font-size:10.5px;color:#9BA99B;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + ".lb-row .h{cursor:grab;color:#6E7A6E;padding:0 2px}"
    + ".lb-row input[type=checkbox]{width:15px;height:15px;accent-color:#7FB08A;margin:0;flex:none}"
    + ".lb-n{font:700 10px/1 inherit;color:#C08A2E;background:#2E2A1D;border-radius:3px;padding:3px 5px;flex:none}"
    + ".lb-f{display:flex;gap:6px;margin-bottom:8px}"
    + ".lb-f input,.lb-f select{flex:1;min-width:0;padding:7px 8px;font:12px inherit;color:#E8E5D9;background:#1A1F19;border:1px solid #333A2F;border-radius:3px}"
    + ".lb-f input:focus,.lb-f select:focus{outline:none;border-color:#7FB08A}"
    + ".lb-ctl{margin-bottom:10px}"
    + ".lb-cl{display:flex;justify-content:space-between;font:600 10.5px/1 inherit;color:#9BA99B;margin-bottom:4px}"
    + ".lb-cl b{color:#9CC7A6;font-variant-numeric:tabular-nums}"
    + ".lb-ctl input[type=range]{width:100%;height:18px;-webkit-appearance:none;appearance:none;background:none;margin:0;cursor:pointer}"
    + ".lb-ctl input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:3px;background:linear-gradient(90deg,#3F6B4C,#7C8F5A,#C08A2E)}"
    + ".lb-ctl input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;margin-top:-5px;border-radius:50%;background:#F6F4EC;border:2px solid #3F6B4C;box-shadow:0 1px 4px rgba(0,0,0,.5)}"
    + ".lb-ctl input[type=range]::-moz-range-track{height:5px;border-radius:3px;background:linear-gradient(90deg,#3F6B4C,#7C8F5A,#C08A2E)}"
    + ".lb-ctl input[type=range]::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:#F6F4EC;border:2px solid #3F6B4C}"
    + ".lb-step{display:flex;align-items:center;gap:5px}"
    + ".lb-step button{width:26px;height:24px;padding:0;border:1px solid #333A2F;background:#1E231C;color:#E8E5D9;border-radius:3px;cursor:pointer;font:700 13px/1 inherit}"
    + ".lb-step button:hover{border-color:#7FB08A;color:#9CC7A6}"
    + ".lb-step span{flex:1;text-align:center;font:700 12px/1 inherit;color:#9CC7A6;font-variant-numeric:tabular-nums}"
    + ".lb-tg{display:flex;align-items:center;justify-content:space-between;gap:8px;font:600 11px/1.2 inherit;color:#9BA99B;padding:5px 0;border-top:1px solid #2A312A}"
    + ".lb-sw{position:relative;width:36px;height:19px;flex:none}.lb-sw input{opacity:0;width:0;height:0;position:absolute}"
    + ".lb-sl{position:absolute;inset:0;background:#3A423A;border-radius:19px;cursor:pointer;transition:.2s}"
    + ".lb-sl:before{content:'';position:absolute;width:13px;height:13px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}"
    + ".lb-sw input:checked+.lb-sl{background:#5C8F6A}.lb-sw input:checked+.lb-sl:before{transform:translateX(17px)}"
    + ".lb-sw2{display:flex;gap:5px;margin:6px 0 10px}"
    + ".lb-sw2 button{flex:1;height:24px;border-radius:3px;border:2px solid transparent;cursor:pointer;padding:0}"
    + ".lb-sw2 button.on{border-color:#F6F4EC;box-shadow:0 0 0 2px rgba(246,244,236,.25)}"
    + ".lb-sec{font:700 10px/1 inherit;letter-spacing:.7px;text-transform:uppercase;color:#6E8A6E;margin:12px 0 7px;padding-top:9px;border-top:1px solid #2A312A}"
    + ".lb-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 12px;border:1px solid transparent;border-radius:3px;font:600 12.5px/1 inherit;cursor:pointer;background:#2A312A;color:#E8E5D9;transition:.14s}"
    + ".lb-btn:hover{filter:brightness(1.15)}.lb-btn:active{transform:translateY(1px)}"
    + ".lb-btn.pri{background:linear-gradient(150deg,#C08A2E,#D9A93F);color:#241C08}"
    + ".lb-btn.go{background:linear-gradient(150deg,#3F6B4C,#5C8F6A);color:#fff}"
    + ".lb-btn.dgr{background:#A6462F;color:#fff}.lb-btn.sm{padding:5px 8px;font-size:11px}"
    + ".lb-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}"
    + ".lb-tabs{display:none;gap:6px;padding:8px 12px;border-bottom:1px solid #333A2F;background:#1A1F19}"
    + ".lb-tabs button{flex:1}"
    + ".lb-toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:230;display:flex;align-items:center;gap:10px;background:#222C24;border:1px solid #5C8F6A;border-left:3px solid #7FB08A;border-radius:3px;padding:10px 13px;font:13px inherit;color:#E8E5D9;box-shadow:0 14px 36px rgba(0,0,0,.5)}"
    + ".lb-empty{text-align:center;color:#7E8A7E;padding:22px 10px;font-size:12px}"
    + "#lb-launch{position:fixed;left:12px;bottom:64px;z-index:97;display:inline-flex;align-items:center;gap:7px;padding:9px 12px;border-radius:3px;border:1px solid rgba(0,0,0,.2);background:linear-gradient(150deg,#C08A2E,#D9A93F);color:#241C08;font:700 12px/1 -apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;box-shadow:0 5px 16px rgba(20,18,12,.3)}"
    + "#lb-launch:hover{filter:brightness(1.08)}"
    + "@media(max-width:1080px){.lb-b{grid-template-columns:250px 1fr 250px}}"
    + "@media(max-width:860px){.lb-b{grid-template-columns:1fr;grid-template-rows:1fr auto}.lb-p.left{display:none}.lb-p.left.show{display:flex;position:absolute;inset:0 0 auto;height:100%;z-index:5;border-right:none}"
    + ".lb-p.right{max-height:44vh;border-left:none;border-top:1px solid #333A2F}.lb-tabs{display:flex}#lb-sheet{padding:12px}}";
  document.head.appendChild(st);

  var launch = document.createElement("button");
  launch.id = "lb-launch"; launch.innerHTML = svgi("tag") + " Этикетки"; launch.title = "Печать этикеток на треки";
  document.body.appendChild(launch);

  var root = document.createElement("div");
  root.id = "lb-root";
  root.innerHTML = ""
    + '<div class="lb-hd">' + svgi("tag") + '<h2>Студия этикеток</h2>'
    + '<span id="lb-count" style="font-size:11.5px;color:#9BA99B"></span>'
    + '<span class="sp">'
    + '<button class="lb-btn sm" data-lb="svg-copy">' + svgi("clip") + ' Копировать SVG</button>'
    + '<button class="lb-btn sm" data-lb="svg-dl">' + svgi("down") + ' SVG</button>'
    + '<button class="lb-btn sm" data-lb="png">' + svgi("img") + ' PNG</button>'
    + '<button class="lb-btn sm" data-lb="json">' + svgi("save") + ' Раскладка</button>'
    + '<button class="lb-btn pri" data-lb="print">' + svgi("print") + ' Печать</button>'
    + '<button class="lb-btn" data-lb="close">' + svgi("x") + '</button>'
    + '</span></div>'
    + '<div class="lb-tabs"><button class="lb-btn sm" data-lb="tab" data-t="sheet">' + svgi("table") + ' Лист</button>'
    + '<button class="lb-btn sm" data-lb="tab" data-t="pick">' + svgi("box") + ' Треки</button></div>'
    + '<div class="lb-b">'
    + '<div class="lb-p left" id="lb-left"><div class="lb-ph">' + svgi("box") + ' Треки <b id="lb-selc">0</b></div>'
    + '<div class="lb-sc"><div class="lb-f"><input id="lb-q" placeholder="Поиск: трек, товар, коробка"></div>'
    + '<div class="lb-f"><select id="lb-bf"></select><select id="lb-sort">'
    + '<option value="code">По номеру</option><option value="weight">Тяжёлые сначала</option><option value="pieces">Больше штук</option><option value="box">По коробке</option></select></div>'
    + '<div class="lb-f"><button class="lb-btn sm go" data-lb="all" style="flex:1">' + svgi("check") + ' Все</button>'
    + '<button class="lb-btn sm" data-lb="none" style="flex:1">Снять</button>'
    + '<button class="lb-btn sm dgr" data-lb="clear">' + svgi("trash") + '</button></div>'
    + '<div id="lb-list"></div></div></div>'
    + '<div id="lb-sheet"></div>'
    + '<div class="lb-p right"><div class="lb-ph">' + svgi("sliders") + ' Раскладка <b id="lb-cap"></b></div>'
    + '<div class="lb-sc" id="lb-dock"></div></div>'
    + '</div>';
  document.body.appendChild(root);

  var SL = [["w", "Ширина этикетки", 30, 105, 1, " мм"], ["h", "Высота", 20, 95, 1, " мм"], ["gap", "Зазор", 0, 12, .5, " мм"],
    ["pad", "Отступ внутри", 1, 9, .2, " мм"], ["font", "Размер текста", 70, 150, 1, " %"], ["border", "Рамка", 0, 1.6, .05, " мм"],
    ["bar", "Штрих-код", 0, 100, 1, " %"], ["zoom", "Масштаб просмотра", 40, 160, 2, " %"]];
  var STP = [["cols", "Колонок", 1, 6], ["rows", "Рядов", 1, 12], ["copies", "Копий на трек", 1, 6], ["items", "Строк товаров", 0, 6]];
  var TG = [["mono", "Экономия чернил (ч/б)"], ["guides", "Направляющие реза"], ["fBox", "Название коробки"], ["fCell", "Ячейка"],
    ["fIndex", "Нумерация листов"], ["fCompany", "Карго-компания"], ["fWeight", "Вес"], ["fPieces", "Штуки"], ["fVolume", "Объём"],
    ["fCost", "Стоимость товаров"], ["fDates", "Даты"], ["fItems", "Список товаров"]];

  function dock() {
    var h = '<div class="lb-sec" style="margin-top:0;border:none;padding:0">Формат и сетка</div>';
    STP.forEach(function (s) {
      h += '<div class="lb-ctl"><div class="lb-cl"><span>' + s[1] + '</span></div><div class="lb-step">'
        + '<button data-lb="step" data-k="' + s[0] + '" data-d="-1">−</button><span>' + L[s[0]] + '</span>'
        + '<button data-lb="step" data-k="' + s[0] + '" data-d="1">+</button></div></div>';
    });
    SL.forEach(function (s) {
      h += '<div class="lb-ctl"><div class="lb-cl"><span>' + s[1] + '</span><b>' + L[s[0]] + s[5] + '</b></div>'
        + '<input type="range" data-lb="r" data-k="' + s[0] + '" min="' + s[2] + '" max="' + s[3] + '" step="' + s[4] + '" value="' + L[s[0]] + '"></div>';
    });
    h += '<div class="lb-sec">Акцент этикетки</div><div class="lb-sw2">'
      + Object.keys(ACC).map(function (k) { return '<button data-lb="acc" data-k="' + k + '" class="' + (L.accent === k ? "on" : "") + '" style="background:' + ACC[k] + '" title="' + k + '"></button>'; }).join("") + '</div>';
    h += '<div class="lb-sec">Поля и вид</div>';
    TG.forEach(function (t) {
      h += '<div class="lb-tg"><span>' + t[1] + '</span><label class="lb-sw"><input type="checkbox" data-lb="tg" data-k="' + t[0] + '"' + (L[t[0]] ? " checked" : "") + '><span class="lb-sl"></span></label></div>';
    });
    h += '<div class="lb-acts"><button class="lb-btn" data-lb="reset">' + svgi("refresh") + ' Сброс</button>'
      + '<button class="lb-btn" data-lb="rand">' + svgi("refresh") + ' Случайно</button>'
      + '<button class="lb-btn go" data-lb="fit" style="grid-column:1/-1">' + svgi("table") + ' Подобрать под A4</button></div>';
    document.getElementById("lb-dock").innerHTML = h;
    document.getElementById("lb-cap").textContent = perPage() + " на лист";
  }

  function list() {
    var q = Q.toLowerCase().trim();
    var arr = TR.filter(function (t) {
      if (BF !== "all" && String(t.boxId) !== BF) return false;
      if (!q) return true;
      return (t.code + " " + t.box + " " + t.cell + " " + t.names.join(" ")).toLowerCase().indexOf(q) >= 0;
    });
    arr.sort(function (a, b) {
      if (SORT === "weight") return b.weight - a.weight;
      if (SORT === "pieces") return b.pieces - a.pieces;
      if (SORT === "box") return a.box.localeCompare(b.box, "ru") || a.idx - b.idx;
      return String(a.code).localeCompare(String(b.code));
    });
    var el = document.getElementById("lb-list");
    el.innerHTML = arr.length ? arr.map(function (t) {
      var s = SEL.find(function (x) { return x.key === t.key; }), oi = ORDER.indexOf(t.key);
      return '<div class="lb-row' + (s ? " on" : "") + '" data-lb="pick" data-k="' + t.key + '"' + (s ? ' draggable="true" data-drag="' + t.key + '"' : "") + '>'
        + (s ? '<span class="h" title="Перетащи, чтобы изменить порядок">' + svgi("grip") + '</span>' : "")
        + '<input type="checkbox"' + (s ? " checked" : "") + ' data-lb="pick" data-k="' + t.key + '">'
        + '<div class="g"><div class="t">' + esc(t.code || "без номера") + '</div>'
        + '<div class="m">' + esc(t.box) + (t.cell ? " · " + esc(t.cell) : "") + ' · ' + fmt(t.weight) + ' кг · ' + t.pieces + ' шт</div></div>'
        + (s ? '<span class="lb-n">' + (oi + 1) + '</span><button class="lb-btn sm" data-lb="cop" data-k="' + t.key + '" title="Копий">' + s.copies + '×</button>' : "")
        + '</div>';
    }).join("") : '<div class="lb-empty">Ничего не найдено.<br>Измени поиск или фильтр.</div>';
    document.getElementById("lb-selc").textContent = SEL.length + " / " + TR.length;
  }

  function sheet() {
    var host = document.getElementById("lb-sheet"), n = pages(), px = 3.7795 * (L.zoom / 100);
    if (PAGE >= n) PAGE = n - 1;
    var h = "";
    for (var i = 0; i < n; i++) {
      h += '<div class="lb-page" style="width:' + (210 * px).toFixed(1) + 'px;height:' + (297 * px).toFixed(1) + 'px">'
        + pageSVG(i).replace('<svg ', '<svg style="width:' + (210 * px).toFixed(1) + 'px;height:' + (297 * px).toFixed(1) + 'px" ') + '</div>';
    }
    host.innerHTML = h;
    var tot = labels().length;
    document.getElementById("lb-count").textContent = TR.length + " треков · выбрано " + SEL.length + " · этикеток " + tot + " · листов " + n + (DEMO ? " · демо-данные" : "");
  }
  function paint() { dock(); list(); sheet(); save(); }

  function toast(msg, undo) {
    var old = document.querySelector(".lb-toast"); if (old) old.remove();
    var d = document.createElement("div"); d.className = "lb-toast";
    d.innerHTML = svgi(undo ? "refresh" : "check") + "<span>" + esc(msg) + "</span>";
    if (undo) { var b = document.createElement("button"); b.className = "lb-btn sm"; b.textContent = "Отменить"; b.onclick = function () { undo(); d.remove(); }; d.appendChild(b); }
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, undo ? 7000 : 2600);
  }
  function snap() { var s = JSON.stringify({ SEL: SEL, ORDER: ORDER }); return function () { var d = JSON.parse(s); SEL = d.SEL; ORDER = d.ORDER; paint(); toast("Отменено"); }; }
  function toggle(k) {
    var i = SEL.findIndex(function (x) { return x.key === k; });
    if (i >= 0) { SEL.splice(i, 1); ORDER = ORDER.filter(function (x) { return x !== k; }); }
    else { SEL.push({ key: k, copies: L.copies }); ORDER.push(k); }
    paint();
  }

  function printSheet() {
    if (!checkLabelsDemoLimit('print')) return;
    var n = pages(), body = "";
    for (var i = 0; i < n; i++) body += '<div class="p">' + pageSVG(i) + "</div>";
    var doc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Этикетки</title><style>'
      + '@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}'
      + '.p{width:210mm;height:297mm;page-break-after:always;break-after:page;overflow:hidden}'
      + '.p:last-child{page-break-after:auto;break-after:auto}svg{display:block;width:210mm;height:297mm}'
      + '</style></head><body>' + body + '</body></html>';
    var f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0";
    document.body.appendChild(f);
    var d = f.contentWindow.document; d.open(); d.write(doc); d.close();
    setTimeout(function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); }
      catch (e) { var w = window.open("", "_blank"); if (w) { w.document.write(doc); w.document.close(); setTimeout(function () { w.print(); }, 400); } else toast("Разреши всплывающие окна для печати"); }
      setTimeout(function () { if (f.parentNode) f.remove(); }, 4000);
    }, 260);
    toast("Отправлено на печать: " + n + " лист(ов)");
  }
  function dl(name, text, mime) {
    var b = new Blob([text], { type: mime || "image/svg+xml;charset=utf-8" }), u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1500);
  }
  function png() {
    var s = pageSVG(PAGE), u = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s), img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas"), k = 3;
      c.width = 210 * 3.7795 * k; c.height = 297 * 3.7795 * k;
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      var a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "labels-page-" + (PAGE + 1) + ".png"; a.click();
      toast("PNG сохранён (лист " + (PAGE + 1) + ")");
    };
    img.onerror = function () { toast("Не удалось собрать PNG — скачай SVG"); };
    img.src = u;
  }

  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "lb-q") { Q = t.value; list(); return; }
    if (t.dataset.lb === "r") { L[t.dataset.k] = parseFloat(t.value); dock(); sheet(); save(); }
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "lb-bf") { BF = t.value; list(); }
    if (t.id === "lb-sort") { SORT = t.value; list(); }
    if (t.dataset.lb === "tg") { L[t.dataset.k] = t.checked; dock(); sheet(); save(); }
    if (t.dataset.lb === "pick" && t.type === "checkbox") { e.stopPropagation(); toggle(t.dataset.k); }
  });
  root.addEventListener("click", function (e) {
    var el = e.target.closest("[data-lb]"); if (!el) return;
    var a = el.dataset.lb, k = el.dataset.k;
    if (a !== "pick") e.stopPropagation();
    if (a === "close") { root.classList.remove("on"); document.body.style.overflow = ""; }
    if (a === "tab") { TAB = el.dataset.t; document.getElementById("lb-left").classList.toggle("show", TAB === "pick"); }
    if (a === "pick") { if (e.target.type !== "checkbox") { e.preventDefault(); toggle(k); } }
    if (a === "cop") { e.preventDefault(); e.stopPropagation(); var s = SEL.find(function (x) { return x.key === k; }); if (s) { s.copies = s.copies % 6 + 1; paint(); } }
    if (a === "all") { var u = snap(); TR.forEach(function (t) { if (!SEL.find(function (x) { return x.key === t.key; })) { SEL.push({ key: t.key, copies: L.copies }); ORDER.push(t.key); } }); paint(); toast("Выбраны все треки", u); }
    if (a === "none" || a === "clear") { var u2 = snap(); SEL = []; ORDER = []; paint(); toast("Выбор снят", u2); }
    if (a === "step") { var s2 = STP.find(function (x) { return x[0] === k; }); L[k] = Math.min(s2[3], Math.max(s2[2], L[k] + (+el.dataset.d))); if (k === "copies") SEL.forEach(function (x) { x.copies = L.copies; }); paint(); }
    if (a === "acc") { L.accent = k; paint(); }
    if (a === "reset") { L = Object.assign({}, DEF); paint(); toast("Раскладка сброшена"); }
    if (a === "rand") {
      L.w = 40 + Math.round(Math.random() * 55); L.h = 26 + Math.round(Math.random() * 45);
      L.cols = 1 + Math.round(Math.random() * 3); L.rows = 3 + Math.round(Math.random() * 7);
      L.gap = Math.round(Math.random() * 8) / 2; L.font = 80 + Math.round(Math.random() * 55);
      L.border = Math.round(Math.random() * 24) / 20; L.bar = 30 + Math.round(Math.random() * 65);
      L.accent = Object.keys(ACC)[Math.floor(Math.random() * 5)]; L.items = Math.round(Math.random() * 4);
      paint(); toast("Случайная раскладка");
    }
    if (a === "fit") {
      L.cols = Math.max(1, Math.floor((202 + L.gap) / (L.w + L.gap)));
      L.rows = Math.max(1, Math.floor((289 + L.gap) / (L.h + L.gap)));
      paint(); toast("Подобрано: " + L.cols + "×" + L.rows + " = " + perPage() + " на лист");
    }
    if (a === "print") printSheet();
    if (a === "svg-dl") { if (!checkLabelsDemoLimit('svg')) return; dl("labels-page-" + (PAGE + 1) + ".svg", pageSVG(PAGE)); toast("SVG сохранён"); }
    if (a === "svg-copy") {
      if (!checkLabelsDemoLimit('svg')) return;
      var s3 = pageSVG(PAGE);
      navigator.clipboard.writeText(s3).then(function () { toast("SVG листа в буфере"); }, function () { toast("Буфер недоступен — скачай SVG"); });
    }
    if (a === "png") { if (!checkLabelsDemoLimit('png')) return; png(); }
    if (a === "json") { if (!checkLabelsDemoLimit('json')) return; dl("labels-layout.json", JSON.stringify({ settings: L, selection: SEL, order: ORDER }, null, 2), "application/json"); toast("Раскладка сохранена"); }
  });
  var DR = null;
  root.addEventListener("dragstart", function (e) { var r = e.target.closest("[data-drag]"); if (!r) return; DR = r.dataset.drag; r.classList.add("drag"); try { e.dataTransfer.setData("text/plain", DR); } catch (x) {} });
  root.addEventListener("dragend", function () { root.querySelectorAll(".drag,.over").forEach(function (x) { x.classList.remove("drag", "over"); }); DR = null; });
  root.addEventListener("dragover", function (e) { if (!DR) return; var r = e.target.closest("[data-drag]"); if (r) { e.preventDefault(); root.querySelectorAll(".over").forEach(function (x) { x.classList.remove("over"); }); r.classList.add("over"); } });
  root.addEventListener("drop", function (e) {
    if (!DR) return; e.preventDefault();
    var r = e.target.closest("[data-drag]"); if (!r || r.dataset.drag === DR) { DR = null; return; }
    var from = ORDER.indexOf(DR), to = ORDER.indexOf(r.dataset.drag);
    if (from >= 0 && to >= 0) { ORDER.splice(from, 1); ORDER.splice(to, 0, DR); paint(); toast("Порядок этикеток изменён"); }
    DR = null;
  });
  document.addEventListener("keydown", function (e) {
    if (!root.classList.contains("on")) return;
    if (e.key === "Escape") { root.classList.remove("on"); document.body.style.overflow = ""; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") { e.preventDefault(); printSheet(); }
  });
  document.getElementById("lb-sheet").addEventListener("scroll", function () {
    var h = this, ph = 297 * 3.7795 * (L.zoom / 100) + 16;
    PAGE = Math.max(0, Math.min(pages() - 1, Math.round(h.scrollTop / ph)));
  });

  launch.onclick = function (e) {
    e.stopPropagation();
    TR = collect();
    if (!SEL.length) { SEL = TR.map(function (t) { return { key: t.key, copies: L.copies }; }); ORDER = TR.map(function (t) { return t.key; }); }
    var boxes = []; TR.forEach(function (t) { if (!boxes.find(function (b) { return b.id === t.boxId; })) boxes.push({ id: t.boxId, name: t.box }); });
    document.getElementById("lb-bf").innerHTML = '<option value="all">Все коробки</option>' + boxes.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join("");
    document.getElementById("lb-bf").value = BF; document.getElementById("lb-sort").value = SORT; document.getElementById("lb-q").value = Q;
    root.classList.add("on"); document.body.style.overflow = "hidden"; PAGE = 0; paint();
  };
})();
