/* upgrade.js — интерфейс: липкая панель, проблемы, фильтры, отмена, автосохранение, формулы, печать, тесты */
(function () {
  "use strict";
  var F = Money.fmt, n = Money.num;
  var VIEW = { filter: "all", problemsOpen: false };
  var UNDO = [];
  var LAST = null;

  var css = ""
  + ":root{--c-goods:#3F6B4C;--c-cargo:#7C8F5A;--c-china:#8A6A45;--c-tk:#C08A2E;--c-extra:#3C6B8A;--c-defect:#B4503C}"
  + "*{font-variant-numeric:tabular-nums}"
  + "#upBar{position:sticky;top:0;z-index:55;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:color-mix(in srgb,var(--card) 94%,transparent);backdrop-filter:blur(10px);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:3px;padding:9px 11px;margin-bottom:12px;box-shadow:0 2px 10px rgba(60,55,40,.08)}"
  + "#upBar .tot{font-size:19px;font-weight:800;color:var(--accent);white-space:nowrap}"
  + "#upBar .m{font-size:11px;color:var(--text2)}"
  + "#upBar select{width:auto;min-width:130px;padding:6px 26px 6px 8px;font-size:12px;margin:0}"
  + "#upBar .sp{margin-left:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap}"
  + ".upchip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border:1px solid var(--line);border-radius:3px;background:var(--item-bg);color:var(--text2);font:600 11.5px/1 inherit;cursor:pointer}"
  + ".upchip.on{background:var(--accent);color:#fff;border-color:var(--accent)}"
  + ".upchip.bad{background:var(--danger-bg);color:var(--danger);border-color:var(--danger)}"
  + "#upSave{font-size:11px;color:var(--accent);opacity:0;transition:.3s}#upSave.on{opacity:1}"
  + "#upProblems{border:1px solid var(--danger);border-left-width:3px;border-radius:3px;background:var(--danger-bg);padding:10px;margin-bottom:12px}"
  + "#upProblems .p{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:var(--danger);padding:5px 0;border-bottom:1px dashed rgba(180,80,60,.25);cursor:pointer}"
  + "#upProblems .p:last-child{border:none}"
  + "#upProblems .p.warn{color:#8A6114}"
  + ".upname{display:flex;align-items:center;gap:8px;margin-bottom:10px}"
  + ".upname input{font-size:16px;font-weight:700;margin:0}"
  + ".tl-break{display:flex;justify-content:space-between;gap:8px;font-size:11.5px;margin:2px 0;align-items:baseline}"
  + ".tl-break span{color:var(--text2);display:flex;align-items:center;gap:5px}"
  + ".tl-break b{white-space:nowrap}"
  + ".tl-break.sub2{padding-left:14px;font-size:11px}.tl-break.sub2 span{color:var(--text3)}"
  + ".upformula{font:11px/1.5 ui-monospace,Menlo,monospace;color:var(--text2);background:var(--item-bg);border:1px dashed var(--line);border-radius:3px;padding:6px;margin-top:5px;word-break:break-word}"
  + ".upalloc{display:flex;align-items:center;gap:6px;margin:2px 0 8px 6px;font-size:11px;color:var(--text3)}"
  + ".upalloc select{width:auto;padding:3px 22px 3px 6px;font-size:11px;margin:0}"
  + ".upship{border:1px solid var(--accent);border-left-width:3px;border-radius:3px;background:var(--accent-soft);padding:9px;margin-top:9px;font-size:11.5px;color:var(--accent-dark)}"
  + ".scroll-btns{position:fixed;right:12px;bottom:16px;display:flex;flex-direction:column;gap:8px;z-index:92}"
  + ".scroll-btns button{width:42px;height:42px;border-radius:50%;padding:0;margin:0;display:flex;align-items:center;justify-content:center;background:var(--accent);color:#fff;border:none;box-shadow:0 4px 14px rgba(30,28,20,.28);cursor:pointer}"
  + "#upToast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:150;display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line-2);border-left:3px solid var(--accent);border-radius:3px;padding:10px 13px;font-size:13px;box-shadow:0 12px 32px rgba(20,18,12,.22)}"
  + "#upTests{position:fixed;inset:0;z-index:160;background:rgba(28,26,20,.6);display:flex;align-items:center;justify-content:center;padding:16px}"
  + "#upTests .box{background:var(--card);border:1px solid var(--line-2);border-radius:3px;max-width:620px;width:100%;max-height:82vh;overflow:auto;padding:16px}"
  + "#upTests .t{display:flex;gap:8px;font-size:12.5px;padding:5px 0;border-bottom:1px solid var(--line)}"
  + "#upTests .ok{color:var(--accent)}#upTests .no{color:var(--danger);font-weight:700}"
  + "*::-webkit-scrollbar{width:11px;height:11px}*::-webkit-scrollbar-track{background:var(--item-bg)}"
  + "*::-webkit-scrollbar-thumb{background:var(--line-2);border:2px solid var(--item-bg);border-radius:3px}"
  + "*::-webkit-scrollbar-thumb:hover{background:var(--accent)}*{scrollbar-width:thin;scrollbar-color:var(--line-2) var(--item-bg)}"
  + "@media(max-width:620px){#upBar{position:fixed;left:8px;right:8px;bottom:8px;top:auto;margin:0;z-index:93}body{padding-bottom:120px}.scroll-btns{bottom:120px}}"
  + "@media print{#upBar,.scroll-btns,.tabs,.searchbar,#upProblems,header{display:none!important}}"
  + ".track-hide{display:none!important}";
  var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);

  function el(id) { return document.getElementById(id); }
  function toast(msg, undo) {
    var o = el("upToast"); if (o) o.remove();
    var d = document.createElement("div"); d.id = "upToast";
    d.innerHTML = ic(undo ? "refresh" : "check") + "<span>" + msg + "</span>";
    if (undo) { var b = document.createElement("button"); b.className = "btn-secondary btn-small"; b.textContent = "Отменить"; b.onclick = function () { undo(); d.remove(); }; d.appendChild(b); }
    document.body.appendChild(d); setTimeout(function () { if (d.parentNode) d.remove(); }, undo ? 8000 : 2600);
  }
  function snap(label) {
    var data = {};["cargo_boxes", "cargo_companies", "cargo_favorites", "cargo_history", "cargo_ext_v1", "cargo_dims_v1"].forEach(function (k) { var v = localStorage.getItem(k); if (v !== null) data[k] = v; });
    return function () { Object.keys(data).forEach(function (k) { localStorage.setItem(k, data[k]); }); location.reload(); };
  }
  function guard(name) {
    var o = window[name]; if (typeof o !== "function") return;
    window[name] = function () { var u = snap(name); var r = o.apply(this, arguments); toast("Действие выполнено", u); return r; };
  }

  function bar() {
    var edit = el("modeBoxEdit"); if (!edit) return;
    var b = el("upBar");
    if (!b) { b = document.createElement("div"); b.id = "upBar"; edit.insertBefore(b, edit.firstChild); }
    var c = LAST; if (!c) return;
    var bad = c.problems.filter(function (p) { return p.lvl === "bad"; }).length;
    var opts = c.tracks.map(function (t, i) { return '<option value="' + t.t.id + '">' + (i + 1) + ". " + (t.t.trackCode || "трек") + " — " + F(t.subK) + " ₽</option>"; }).join("");
    b.innerHTML = '<span class="tot">' + F(c.totalK) + ' ₽</span>'
      + '<span class="m">' + F(Math.round(c.effSum * 100)) + ' кг · ' + c.pieces + ' шт' + (c.volSum + c.boxVol > 0 ? " · " + (c.volSum + c.boxVol).toFixed(3) + " м³" : "") + '</span>'
      + '<span class="sp">'
      + '<button class="upchip' + (bad ? " bad" : "") + '" data-up="problems">' + ic("alert") + " Проблемы " + c.problems.length + '</button>'
      + '<select data-up="jump"><option value="">Перейти к треку…</option>' + opts + '</select>'
      + ['all:Все', 'noweight:Без веса', 'noprice:Без цены', 'defect:Брак', 'loss:Маржа < 0'].map(function (x) { var p = x.split(":"); return '<button class="upchip' + (VIEW.filter === p[0] ? " on" : "") + '" data-up="filter" data-f="' + p[0] + '">' + p[1] + '</button>'; }).join("")
      + '<button class="upchip" data-up="tests">' + ic("check") + " Тесты</button>"
      + '<button class="upchip" data-up="print">' + ic("print") + " Печать</button>"
      + '<span id="upSave">Сохранено ✓</span></span>';
  }

  function problems() {
    var old = el("upProblems"); if (old) old.remove();
    if (!VIEW.problemsOpen || !LAST || !LAST.problems.length) return;
    var d = document.createElement("div"); d.id = "upProblems";
    d.innerHTML = LAST.problems.map(function (p, i) { return '<div class="p ' + (p.lvl === "warn" ? "warn" : "") + '" data-up="fix" data-i="' + i + '">' + ic(p.lvl === "bad" ? "alert" : "info") + "<span>" + p.text + "</span></div>"; }).join("");
    var bar = el("upBar"); bar.parentNode.insertBefore(d, bar.nextSibling);
  }

  function nameRow() {
    var wrap = el("boxInfoWrap"), nameEl = el("boxName"); if (!wrap || !nameEl) return;
    if (el("upNameRow")) return;
    var row = document.createElement("div"); row.id = "upNameRow"; row.className = "upname";
    row.innerHTML = ic("box");
    var lbl = nameEl.previousElementSibling;
    wrap.parentNode.insertBefore(row, wrap);
    row.appendChild(nameEl);
    if (lbl && lbl.tagName === "LABEL") lbl.remove();
  }

  function allocRows() {
    if (!LAST) return;
    var map = { boxCargoTotal: "cargo", boxDeliveryTK: "tk", boxDeliveryExtra: "extra" };
    Object.keys(map).forEach(function (id) {
      var inp = el(id); if (!inp) return;
      var row = inp.closest(".box-delivery-row"); if (!row || row.dataset.alloc) return;
      row.dataset.alloc = "1";
      var d = document.createElement("div"); d.className = "upalloc";
      d.innerHTML = "Делить: " + sel(map[id], Engine.ext(currentBoxId).alloc);
      row.parentNode.insertBefore(d, row.nextSibling);
    });
    var cc = el("boxCommissionCard");
    if (cc && !cc.dataset.ext) {
      cc.dataset.ext = "1";
      var e = Engine.ext(currentBoxId);
      var d = document.createElement("div"); d.style.marginTop = "9px";
      d.innerHTML = '<div class="two-col"><div><label>База комиссии</label>'
        + '<select data-up="commBase"><option value="goods"' + (e.commBase === "goods" || !e.commBase ? " selected" : "") + '>Только товары</option><option value="goods_delivery"' + (e.commBase === "goods_delivery" ? " selected" : "") + '>Товары + доставка</option><option value="all"' + (e.commBase === "all" ? " selected" : "") + '>Всё</option></select></div>'
        + '<div><label>Брак</label><select data-up="defectMode"><option value="exclude"' + ((e.defectMode || "exclude") === "exclude" ? " selected" : "") + '>Исключить</option><option value="spread"' + (e.defectMode === "spread" ? " selected" : "") + '>Убыток на годные</option><option value="separate"' + (e.defectMode === "separate" ? " selected" : "") + '>Показать отдельно</option></select></div></div>'
        + '<div class="two-col" style="margin-top:8px"><div><label>Комиссия фикс., ₽</label><input type="number" step="0.01" data-up="commFixed" value="' + (e.commFixed || "") + '"></div><div><label>Минимум, ₽</label><input type="number" step="0.01" data-up="commMin" value="' + (e.commMin || "") + '"></div></div>';
      cc.appendChild(d);
    }
  }
  function sel(id, alloc) {
    alloc = alloc || {};
    return '<select data-up="alloc" data-id="' + id + '">' + [["weight", "по весу"], ["volume", "по объёму"], ["qty", "по количеству"], ["value", "по стоимости"], ["equal", "поровну"]].map(function (o) { return '<option value="' + o[0] + '"' + ((alloc[id] || "weight") === o[0] ? " selected" : "") + '>' + o[1] + "</option>"; }).join("") + "</select>";
  }

  function shipNote() {
    document.querySelectorAll(".upship").forEach(function (x) { x.remove(); });
    if (!LAST || !LAST.shipInfo) return;
    var card = el("boxCargoTotal"); if (!card) return;
    var host = card.closest(".card"); if (!host) return;
    var d = document.createElement("div"); d.className = "upship";
    d.innerHTML = ic("truck") + " <b>" + (LAST.mode === "oversize" ? "Крупногабарит" : "Сборный груз") + "</b> · " + LAST.shipInfo.note
      + " = <b>" + F(Money.toK(LAST.shipInfo.amount, LAST.shipInfo.cur, LAST.r)) + " ₽</b>";
    host.appendChild(d);
  }

  function renderLives() {
    if (!LAST) return;
    var cards = document.querySelectorAll(".track-card");
    LAST.tracks.forEach(function (tr, ti) {
      var card = cards[ti]; if (!card) return;
      var items = card.querySelectorAll(".item-card");
      tr.items.forEach(function (x, ii) {
        var node = items[ii]; if (!node) return;
        var live = node.querySelector(".item-live");
        if (!live) { live = document.createElement("div"); live.className = "item-live"; node.appendChild(live); }
        var per = node.querySelector(".itemCostPer"); if (per) per.value = x.perK ? (x.perK / 100).toFixed(2) : "";
        node.style.display = matchFilter(x) ? "" : "none";
        if (x.defect) { live.innerHTML = '<div class="live-main"><span style="color:var(--danger);font-weight:600">' + ic("alert") + " Брак — " + (LAST.defectMode === "spread" ? "убыток распределён" : "исключён") + "</span></div>"; return; }
        var parts = LAST.rows.filter(function (r) { return x.parts[r.id] > 0; }).map(function (r) { return "<p>· " + r.name + ": " + F(x.parts[r.id]) + " ₽</p>"; }).join("");
        var formula = (x.priceK / 100).toFixed(2) + " товар + " + ((x.dK + x.chinaK) / 100).toFixed(2) + " доставка + " + (x.cmK / 100).toFixed(2) + " комиссия = " + (x.totalK / 100).toFixed(2) + " ₽" + (x.q > 1 ? " ÷ " + x.q + " = " + (x.perK / 100).toFixed(2) + " ₽/шт" : "");
        live.innerHTML = '<div class="live-main" onclick="this.nextElementSibling.classList.toggle(\'show\')">'
          + '<span class="live-total">' + ic("coins") + " " + F(x.totalK) + ' ₽</span>'
          + '<span class="live-del">' + (x.q > 1 ? (x.perK / 100).toFixed(2) + " ₽/шт " : "") + (x.dK + x.chinaK > 0 ? "· доставка " + F(x.dK + x.chinaK) + " ₽" : "") + '</span>'
          + '<span class="live-arrow" style="color:var(--text3)">' + ic("chev-d") + '</span></div>'
          + '<div class="live-bd"><p>· ' + (x.w > 0 ? x.w + " кг — доля по весу" : "без веса — доля поровну") + '</p><p>· Товар: ' + F(x.priceK) + ' ₽</p>'
          + (x.chinaK > 0 ? "<p>· Доставка по Китаю: " + F(x.chinaK) + " ₽</p>" : "") + parts
          + (x.cmK > 0 ? "<p>· Комиссия: " + F(x.cmK) + " ₽</p>" : "")
          + '<div class="upformula">' + formula + "</div></div>"
          + (n(x.it.targetPrice) > 0 ? '<div class="live-margin" style="color:' + (x.margK >= 0 ? "var(--accent)" : "var(--danger)") + '">' + ic("trend") + " Маржа " + F(x.margK) + " ₽ · выручка " + F(x.revK) + " ₽</div>" : "");
      });
      var tl = card.querySelector(".track-live");
      if (!tl) { tl = document.createElement("div"); tl.className = "track-live"; card.insertBefore(tl, card.querySelector(".track-minimize")); }
      var lines = ['<div class="tl-break"><span>' + ic("bag") + ' Товары трека</span><b>' + F(tr.goodsK) + " ₽</b></div>"];
      if (tr.chinaK) lines.push('<div class="tl-break"><span>' + ic("truck2") + " Доставка по Китаю</span><b>" + F(tr.chinaK) + " ₽</b></div>");
      var shared = LAST.rows.filter(function (r) { return tr.rowParts[r.id] > 0; });
      if (shared.length) {
        lines.push('<div class="tl-break" style="border-top:1px dashed var(--border);padding-top:4px;margin-top:4px"><span>' + ic("wallet") + " Общие расходы — доля трека</span><b>" + F(shared.reduce(function (a, r) { return a + tr.rowParts[r.id]; }, 0)) + " ₽</b></div>");
        shared.forEach(function (r) { lines.push('<div class="tl-break sub2"><span>· ' + r.name + " (" + r.label + ")</span><b>" + F(tr.rowParts[r.id]) + " ₽</b></div>"); });
      }
      if (tr.commK) lines.push('<div class="tl-break"><span>' + ic("percent") + " Комиссия</span><b>" + F(tr.commK) + " ₽</b></div>");
      var note = "Вес трека " + tr.eff.toFixed(2) + " кг (упаковка " + tr.pack.toFixed(2) + " / товары " + tr.W.toFixed(2) + ")";
      if (tr.on && tr.vol > 0) note += "<br>Объём " + tr.vol.toFixed(3) + " м³ · плотность " + tr.dens.toFixed(1) + " кг/м³ · порог " + LAST.thr + (LAST.mode === "oversize" ? (tr.dens < LAST.thr ? " → по объёму" : " → по весу") : " · норматив " + LAST.norm + " кг/м³");
      tl.innerHTML = '<div class="tl-lines">' + lines.join("") + '<p class="hint" style="margin-top:6px">' + note + '</p></div><div class="tl-subtotal"><span>Подитог по треку</span><span>' + F(tr.subK) + " ₽</span></div>";
      card.classList.toggle("track-hide", VIEW.filter !== "all" && !tr.items.some(matchFilter));
    });
    var res = el("results");
    if (res) res.innerHTML = summary();
  }
  function matchFilter(x) {
    if (VIEW.filter === "all") return true;
    if (VIEW.filter === "noweight") return !x.defect && x.w <= 0;
    if (VIEW.filter === "noprice") return !x.defect && x.priceK <= 0;
    if (VIEW.filter === "defect") return x.defect;
    if (VIEW.filter === "loss") return !x.defect && x.revK > 0 && x.margK < 0;
    return true;
  }
  function summary() {
    var c = LAST;
    var rows = ['<div class="sum-row"><span class="sum-label">' + ic("bag") + ' Стоимость товаров</span><b class="sum-val">' + F(c.goodsK) + " ₽</b></div>"];
    c.rows.forEach(function (r) { rows.push('<div class="sum-row"><span class="sum-label">' + ic(r.icon) + " " + r.name + (r.prelim ? " (по тарифу)" : "") + '</span><b class="sum-val">' + F(r.k) + " ₽</b></div>"); });
    if (c.chinaK) rows.push('<div class="sum-row"><span class="sum-label">' + ic("truck2") + ' Доставка по Китаю</span><b class="sum-val">' + F(c.chinaK) + " ₽</b></div>");
    rows.push('<div class="sum-row"><span class="sum-label">' + ic("wallet") + ' Общая сумма затрат</span><b class="sum-val">' + F(c.totalK) + " ₽</b></div>");
    return '<div class="result-box" style="margin-top:12px"><div class="result-item total-box"><div class="result-info">'
      + "<h3>" + ic("coins") + " Общая стоимость</h3><p class=\"result-total\" style=\"font-size:22px\">" + F(c.totalK) + " ₽</p>"
      + rows.join("")
      + '<div class="summary-row"><div class="summary-block ok"><div class="num">' + c.effSum.toFixed(2) + ' кг</div><div class="lbl">' + ic("scale") + ' Вес</div></div>'
      + (c.volSum + c.boxVol > 0 ? '<div class="summary-block ok"><div class="num">' + (c.volSum + c.boxVol).toFixed(3) + ' м³</div><div class="lbl">' + ic("box") + ' Объём</div></div>' : "")
      + '<div class="summary-block ok"><div class="num">' + c.pieces + '</div><div class="lbl">' + ic("bag") + ' Штук</div></div>'
      + (c.revenueK > 0 ? '<div class="summary-block ' + (c.marginK >= 0 ? "ok" : "warn") + '"><div class="num">' + F(c.marginK) + ' ₽</div><div class="lbl">' + ic("trend") + ' Маржа</div></div>' : "")
      + "</div><p class=\"summary-hint\">Сумма товаров сходится с итогом до копейки: " + (c.sumCheck ? "да ✓" : "нет ✗") + ". Режим: " + (c.mode === "oversize" ? "крупногабарит" : "сборный") + ", норматив " + c.norm + " кг/м³, порог " + c.thr + " кг/м³.</p>"
      + "</div></div></div>";
  }

  function printDoc() {
    var c = LAST, b = c.b;
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + (b.name || "") + '</title><style>@page{size:A4;margin:14mm}body{font:12px/1.5 Arial;color:#000}h1{font-size:18px;margin:0 0 4px}h2{font-size:13px;margin:14px 0 4px;page-break-after:avoid}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border-bottom:1px solid #ccc;padding:4px 6px;text-align:left}td.n,th.n{text-align:right}.tr{page-break-inside:avoid}.tot{font-size:20px;font-weight:bold;margin:8px 0}</style></head><body>'
      + "<h1>" + (b.name || "Коробка") + "</h1><div>Ячейка " + (b.cellCode || "—") + " · " + (b.date || "") + (b.arrival ? " → " + b.arrival : "") + " · режим " + (c.mode === "oversize" ? "крупногабарит" : "сборный") + "</div>"
      + '<div class="tot">' + F(c.totalK) + " ₽</div><div>Товары " + F(c.goodsK) + " ₽ · вес " + c.effSum.toFixed(2) + " кг · " + c.pieces + " шт</div>";
    c.tracks.forEach(function (tr) {
      h += '<div class="tr"><h2>Трек ' + (tr.t.trackCode || "без номера") + " — " + F(tr.subK) + " ₽</h2><table><tr><th>Товар</th><th class=n>Кол-во</th><th class=n>Товар ₽</th><th class=n>Доставка ₽</th><th class=n>Себест. ₽</th><th class=n>₽/шт</th></tr>";
      tr.items.forEach(function (x) { h += "<tr" + (x.defect ? ' style="opacity:.5"' : "") + "><td>" + (x.it.name || "Без названия") + (x.defect ? " · брак" : "") + "</td><td class=n>" + x.q + "</td><td class=n>" + F(x.priceK) + "</td><td class=n>" + F(x.dK + x.chinaK) + "</td><td class=n><b>" + F(x.totalK) + "</b></td><td class=n>" + (x.perK ? (x.perK / 100).toFixed(2) : "—") + "</td></tr>"; });
      h += "</table></div>";
    });
    h += "<h2>Итого</h2><table>";
    c.rows.forEach(function (r) { h += "<tr><td>" + r.name + "</td><td class=n>" + F(r.k) + " ₽</td></tr>"; });
    if (c.chinaK) h += "<tr><td>Доставка по Китаю</td><td class=n>" + F(c.chinaK) + " ₽</td></tr>";
    h += "<tr><td><b>ВСЕГО</b></td><td class=n><b>" + F(c.totalK) + " ₽</b></td></tr></table></body></html>";
    var w = window.open("", "_blank"); if (!w) { toast("Разреши всплывающие окна"); return; }
    w.document.write(h); w.document.close(); setTimeout(function () { w.print(); }, 350);
  }

  function tests() {
    var T = [], ok = function (name, cond) { T.push([name, !!cond]); };
    ok("Копейки: 0.1+0.2 === 0.30", Money.K(0.1) + Money.K(0.2) === 30);
    ok("Распределение сохраняет сумму", Money.allocate(1000, [1, 2, 3]).reduce(function (a, b) { return a + b; }, 0) === 1000);
    ok("Остаток отдан корректно", Money.allocate(10, [1, 1, 1]).join() === "4,3,3");
    var list = [{ w: 4, q: 2, priceK: 100000 }, { w: 0, q: 1, priceK: 50000 }];
    var sh = Money.allocate(1050000, Money.weightsFor("weight", list, {}));
    ok("Гибрид: вес + поровну", sh[0] === 700000 && sh[1] === 350000);
    ok("Все без веса — поровну", Money.allocate(900, Money.weightsFor("weight", [{ w: 0, q: 1 }, { w: 0, q: 2 }], {})).join() === "300,600");
    ok("По количеству", Money.allocate(1000, Money.weightsFor("qty", list, {})).join() === "667,333");
    ok("По стоимости", Money.allocate(300, Money.weightsFor("value", list, {})).join() === "200,100");
    ok("Поровну между позициями", Money.allocate(1000, Money.weightsFor("equal", list, {})).join() === "500,500");
    var sb = Money.ship({ mode: "sborny", weightKg: 10, volM3: .1, norm: 200, perKg: 3 });
    ok("Сборный: объёмный вес 20 кг", sb.chargeable === 20 && sb.amount === 60);
    var sb2 = Money.ship({ mode: "sborny", weightKg: 50, volM3: .1, norm: 200, perKg: 3 });
    ok("Сборный: берём больший вес", sb2.chargeable === 50 && sb2.amount === 150);
    var ov = Money.ship({ mode: "oversize", weightKg: 42, volM3: .5, threshold: 100, perKg: 3, perM3: 260 });
    ok("Крупногабарит: плотность 84 < 100 → объём", ov.method === "объём" && ov.amount === 130);
    var ov2 = Money.ship({ mode: "oversize", weightKg: 120, volM3: .5, threshold: 100, perKg: 3, perM3: 260 });
    ok("Крупногабарит: плотность 240 ≥ 100 → вес", ov2.method === "вес" && ov2.amount === 360);
    ok("Ступенчатый тариф", Money.tierPrice([{ upTo: 10, price: 5 }, { upTo: 30, price: 4 }, { upTo: 0, price: 3 }], 25) === 4);
    ok("Комиссия на товары+доставку", Money.commission("goods_delivery", 100000, 50000, 10, 0, 0) === 15000);
    ok("Минимальная комиссия", Money.commission("goods", 1000, 0, 1, 0, 50) === 5000);
    ok("Курс ноль не создаёт денег", Money.toK(100, "USD", { usd: 0 }) === 0);
    if (LAST) ok("Сумма треков === итог коробки", LAST.sumCheck);
    var pass = T.filter(function (t) { return t[1]; }).length;
    var d = document.createElement("div"); d.id = "upTests";
    d.innerHTML = '<div class="box"><h3 style="margin:0 0 10px;color:var(--accent)">' + ic("check") + " Тесты: " + pass + " / " + T.length + '</h3>'
      + T.map(function (t) { return '<div class="t ' + (t[1] ? "ok" : "no") + '">' + ic(t[1] ? "check" : "alert") + "<span>" + t[0] + "</span></div>"; }).join("")
      + '<button class="btn-secondary block" style="margin-top:12px" onclick="this.closest(\'#upTests\').remove()">Закрыть</button></div>';
    d.onclick = function (e) { if (e.target === d) d.remove(); };
    document.body.appendChild(d);
  }

  function refresh() {
    if (typeof currentBoxId === "undefined" || !currentBoxId) { LAST = null; return; }
    var box = getCurrentBox(); if (!box) return;
    try { LAST = Engine.compute(box, true); } catch (e) { return; }
    bar(); problems(); nameRow(); allocRows(); shipNote(); renderLives();
    window._lastCalcData = { totals: { rub: LAST.totalK / 100 }, boxName: box.name, goodsRub: LAST.goodsK / 100, cargoLine: (LAST.rows[0] || {}).k / 100 || 0,
      chinaRub: LAST.chinaK / 100, boxDelivery: { tk: 0, extra: 0 }, commissionEff: n(box.commission), boxWeight: LAST.effSum, boxVolume: LAST.volSum + LAST.boxVol,
      tracks: LAST.tracks.map(function (t) { return { trackCode: t.t.trackCode, totalRub: t.subK / 100, items: t.items.map(function (x) { return { name: x.it.name, qty: x.q, priceRub: x.priceK / 100, priceCNY: x.it.priceCNY, weight: x.w, costPer: x.perK / 100, totalRub: x.totalK / 100, defect: x.defect, deliveryShareTrack: x.chinaK / 100, deliveryShareBox: x.dK / 100, commissionRub: x.cmK / 100, targetPrice: x.it.targetPrice }; }) }; }),
      cellCode: box.cellCode, tariff: box.tariff, cnyRate: LAST.r.cny, tracksActual: LAST.tracks.length, missingWeight: [] };
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-up]"); if (!t) return;
    var a = t.dataset.up;
    if (a === "problems") { VIEW.problemsOpen = !VIEW.problemsOpen; problems(); }
    if (a === "filter") { VIEW.filter = t.dataset.f; bar(); renderLives(); }
    if (a === "tests") tests();
    if (a === "print") printDoc();
    if (a === "fix") {
      var p = LAST.problems[+t.dataset.i]; if (!p) return;
      if (p.field) { var f = el(p.field); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.focus(); } }
      else if (p.item) { var node = document.querySelector('.item-card .itemCustomRate') && Array.prototype.find.call(document.querySelectorAll(".item-card"), function (x) { return x.querySelector(".itemName") && x.querySelector(".itemName").value === (p.text.match(/«(.+?)»/) || [])[1]; }); if (node) { node.scrollIntoView({ behavior: "smooth", block: "center" }); node.style.outline = "2px solid var(--accent)"; setTimeout(function () { node.style.outline = ""; }, 2200); } }
    }
  });
  document.addEventListener("change", function (e) {
    var t = e.target, a = t.dataset.up;
    if (a === "jump" && t.value) { var c = document.querySelector('.track-card[data-track-id="' + t.value + '"]'); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (a === "alloc") { var al = Engine.ext(currentBoxId).alloc || {}; al[t.dataset.id] = t.value; Engine.setExt(currentBoxId, { alloc: al }); refresh(); }
    if (a === "commBase" || a === "defectMode") { var o = {}; o[a] = t.value; Engine.setExt(currentBoxId, o); refresh(); }
  });
  document.addEventListener("input", function (e) {
    var a = e.target.dataset.up;
    if (a === "commFixed" || a === "commMin") { var o = {}; o[a] = e.target.value; Engine.setExt(currentBoxId, o); refresh(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") document.querySelectorAll(".dropdown.open").forEach(function (d) { d.classList.remove("open"); });
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && UNDO.length) { e.preventDefault(); UNDO.pop()(); }
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("itemTargetPrice")) {
      var card = e.target.closest(".track-card"); if (card) { e.preventDefault(); addItem(card); }
    }
  });

  function wrap(name, after) { var o = window[name]; if (typeof o !== "function") return; window[name] = function () { var r = o.apply(this, arguments); try { after(); } catch (e) {} return r; }; }
  function boot() {
    if (!document.querySelector(".scroll-btns")) {
      var d = document.createElement("div"); d.className = "scroll-btns";
      d.innerHTML = "<button>" + ic("chev-u") + "</button><button>" + ic("chev-d") + "</button>";
      d.children[0].onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };
      d.children[1].onclick = function () { window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); };
      document.body.appendChild(d);
    }
    window.recalc = refresh;
    window.calcBoxTotal = function (b) { try { return Engine.compute(b, false).totalK / 100; } catch (e) { return 0; } };
    wrap("saveCurrentBox", function () { var s = el("upSave"); if (s) { s.classList.add("on"); setTimeout(function () { s.classList.remove("on"); }, 1400); } });
    wrap("openBox", function () { setTimeout(refresh, 30); });
    wrap("addTrack", function () { setTimeout(refresh, 20); });
    wrap("addItem", function () { setTimeout(refresh, 20); });
    ["deleteCurrentBox", "deleteTrack", "clearAllData"].forEach(guard);
    var h = document.querySelector("h1");
    if (h && !h.dataset.home) { h.dataset.home = "1"; h.style.cursor = "pointer"; h.onclick = function () { if (currentBoxId) backToBoxes(); else switchMode("boxes"); }; }
    if (currentBoxId) refresh();
  }
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
