/* extra.js — добивает список правок: настройки компании, доп. расходы, курсы, брак, легенда, undo */
(function () {
  "use strict";
  var n = Money.num, F = Money.fmt;
  var st = document.createElement("style");
  st.textContent = ""
    + ".prelim-notice{color:#8A6114}body.dark .prelim-notice{color:var(--amber)}"
    + ".chip.a{color:#8A6114}body.dark .chip.a{color:var(--amber)}"
    + "#exZero{border:1px solid var(--danger);border-left-width:3px;border-radius:3px;background:var(--danger-bg);color:var(--danger);padding:9px 11px;font-size:12.5px;margin-bottom:10px;display:flex;gap:8px;align-items:flex-start}"
    + "#exLoss{border:1px dashed var(--danger);border-radius:3px;background:var(--danger-bg);color:var(--danger);padding:8px 10px;font-size:12px;margin-top:8px}"
    + ".excost{display:grid;grid-template-columns:1fr 90px 70px 110px 30px;gap:6px;align-items:center;margin-bottom:6px}"
    + ".excost input,.excost select{margin:0;padding:7px 8px;font-size:12.5px}"
    + ".excost .sum-val{color:var(--c-extra)}"
    + "@media(max-width:620px){.excost{grid-template-columns:1fr 1fr;}.excost .del{grid-column:2}}"
    + ".xship{border:1px solid var(--accent);border-left-width:3px;border-radius:3px;background:var(--accent-soft);padding:10px;margin-top:10px}"
    + ".xship .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}"
    + ".xship label{font-size:11px}";
  document.head.appendChild(st);

  var LEG = { "Доставка карго": "var(--c-cargo)", "Доставка ТК": "var(--c-tk)", "Прочее": "var(--c-extra)",
    "Доставка по Китаю": "var(--c-china)", "Стоимость товаров": "var(--c-goods)", "Убыток по браку": "var(--c-defect)" };
  function legend() {
    document.querySelectorAll("#results .sum-row").forEach(function (row) {
      var lb = row.querySelector(".sum-label"); if (!lb) return;
      Object.keys(LEG).forEach(function (name) { if (lb.textContent.indexOf(name) >= 0) { var v = row.querySelector(".sum-val"); if (v) v.style.color = LEG[name]; } });
    });
  }
  function zeroBanner(c) {
    var old = document.getElementById("exZero"); if (old) old.remove();
    var bad = c.problems.filter(function (p) { return p.lvl === "bad"; });
    if (!bad.length) return;
    var d = document.createElement("div"); d.id = "exZero";
    d.innerHTML = ic("alert") + "<div><b>Расчёт неполный.</b> " + bad.map(function (p) { return p.text; }).join("; ") + ". Итог ниже занижен, пока курс не задан.</div>";
    var res = document.getElementById("results"); if (res && res.parentNode) res.parentNode.insertBefore(d, res);
  }
  function lossRow(c) {
    var old = document.getElementById("exLoss"); if (old) old.remove();
    if (c.defectMode !== "separate" || c.defectK <= 0) return;
    var box = document.querySelector("#results .result-box"); if (!box) return;
    var d = document.createElement("div"); d.id = "exLoss";
    d.innerHTML = ic("alert") + " Потери по браку: <b>" + F(c.defectK) + " ₽</b> — оплачены, но в итог не входят (режим «показать отдельно»).";
    box.appendChild(d);
  }

  function wrap(name, after, before) {
    var o = window[name]; if (typeof o !== "function") return;
    window[name] = function () { if (before) before.apply(this, arguments); var r = o.apply(this, arguments); try { after && after.apply(this, arguments); } catch (e) {} return r; };
  }

  /* ---- настройки компании: режим, норматив, порог, м3, минималка, ступени ---- */
  function parseTiers(s) {
    return String(s || "").split(";").map(function (p) { var a = p.split(":"); return { upTo: n(a[0]), price: n(a[1]) }; })
      .filter(function (t) { return t.price > 0; });
  }
  function tiersText(t) { return (t.tiers || []).map(function (x) { return x.upTo + ":" + x.price; }).join(";"); }
  wrap("showCargoForm", function (id) {
    var c = id ? (load("cargo_companies", []) || []).find(function (x) { return x.id === id; }) : null;
    var form = document.getElementById("cargoFormContainer"); if (!form || !form.firstElementChild) return;
    var box = document.createElement("div"); box.className = "xship";
    box.innerHTML = '<label style="margin-bottom:6px">' + ic("truck") + ' Режим и объёмные тарифы компании</label>'
      + '<div class="g2"><div><label>Режим доставки</label><select id="xShip"><option value="sborny"' + ((c && c.shipMode) !== "oversize" ? " selected" : "") + '>Сборный (объёмный вес)</option><option value="oversize"' + ((c && c.shipMode) === "oversize" ? " selected" : "") + '>Крупногабарит (по объёму)</option></select></div>'
      + '<div><label>Норматив, кг/м³</label><input type="number" step="1" id="xNorm" value="' + ((c && c.volNorm) || 200) + '"></div>'
      + '<div><label>Порог плотности, кг/м³</label><input type="number" step="1" id="xThr" value="' + ((c && c.densityThreshold) || 100) + '"></div>'
      + '<div><label>Минималка, ₽</label><input type="number" step="0.01" id="xMin" value="' + ((c && c.minCharge) || "") + '"></div>'
      + '<div><label>Тариф за 1 м³</label><input type="number" step="0.01" id="xM3" value="' + ((c && c.tariffM3) || "") + '"></div>'
      + '<div><label>Валюта м³</label><select id="xM3Cur">' + ["USD", "CNY", "RUB", "USDT"].map(function (x) { return '<option' + ((c && c.tariffM3Cur) === x ? " selected" : "") + '>' + x + '</option>'; }).join("") + '</select></div></div>'
      + '<p class="hint">Сборный: расчётный вес = max(вес, объём × норматив), дальше × тариф за кг. Крупногабарит: если плотность ниже порога — объём × тариф за м³, иначе вес × тариф за кг.</p>';
    form.firstElementChild.appendChild(box);
    document.querySelectorAll("#tariffsList .tariff-form-row").forEach(function (row, i) {
      var t = c && c.tariffs && c.tariffs[i];
      var d = document.createElement("div"); d.style.marginTop = "5px";
      d.innerHTML = '<label>Ступени веса (до кг:цена, через ;)</label><input class="xTiers" value="' + (t ? tiersText(t) : "") + '" placeholder="10:5;30:4;0:3">';
      row.appendChild(d);
    });
  });
  wrap("saveCargo", function () {
    var name = document.getElementById("cargoName").value.trim();
    var c = (load("cargo_companies", []) || []).find(function (x) { return x.name === name; }); if (!c) return;
    c.shipMode = document.getElementById("xShip").value;
    c.volNorm = document.getElementById("xNorm").value;
    c.densityThreshold = document.getElementById("xThr").value;
    c.minCharge = document.getElementById("xMin").value;
    c.tariffM3 = document.getElementById("xM3").value;
    c.tariffM3Cur = document.getElementById("xM3Cur").value;
    document.querySelectorAll("#tariffsList .tariff-form-row").forEach(function (row, i) {
      var inp = row.querySelector(".xTiers"); if (inp && c.tariffs && c.tariffs[i]) c.tariffs[i].tiers = parseTiers(inp.value);
    });
    save("cargo_companies", load("cargo_companies", []));
    scheduleRecalc();
  });

  /* ---- произвольные строки расходов ---- */
  function costsUI() {
    if (!currentBoxId) return;
    var host = document.getElementById("boxDeliveryExtra"); if (!host) return;
    var card = host.closest(".card"); var wrapEl = document.getElementById("exCosts");
    if (!wrapEl) {
      wrapEl = document.createElement("div"); wrapEl.id = "exCosts"; wrapEl.style.marginTop = "8px";
      card.appendChild(wrapEl);
    }
    var ext = Engine.ext(currentBoxId), list = ext.extraCosts || [];
    wrapEl.innerHTML = '<label style="margin-top:4px">' + ic("wallet") + ' Свои строки расходов</label>'
      + list.map(function (c, i) { return '<div class="excost"><input data-ex="cname" data-i="' + i + '" value="' + (c.name || "") + '" placeholder="Название, напр. Погрузка">'
        + '<input type="number" step="0.01" data-ex="camt" data-i="' + i + '" value="' + (c.amount || "") + '" placeholder="0">'
        + '<select data-ex="ccur" data-i="' + i + '">' + ["CNY", "RUB", "USD", "USDT"].map(function (x) { return '<option' + ((c.cur || "CNY") === x ? " selected" : "") + '>' + x + '</option>'; }).join("") + '</select>'
        + '<select data-ex="calloc" data-i="' + i + '">' + [["weight", "по весу"], ["volume", "по объёму"], ["qty", "по количеству"], ["value", "по стоимости"], ["equal", "поровну"]].map(function (o) { return '<option value="' + o[0] + '"' + ((c.alloc || "weight") === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select>'
        + '<button class="btn-danger btn-tiny del" data-ex="cdel" data-i="' + i + '">' + ic("x") + '</button></div>'; }).join("")
      + '<button class="btn-secondary btn-small" data-ex="cadd">' + ic("plus") + ' Строка расхода</button>';
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-ex]"); if (!t) return;
    var a = t.dataset.ex, i = +t.dataset.i;
    var ext = Engine.ext(currentBoxId), list = ext.extraCosts || [];
    if (a === "cadd") { list.push({ name: "", amount: "", cur: "CNY", alloc: "weight" }); Engine.setExt(currentBoxId, { extraCosts: list }); costsUI(); scheduleRecalc(); }
    if (a === "cdel") { list.splice(i, 1); Engine.setExt(currentBoxId, { extraCosts: list }); costsUI(); scheduleRecalc(); }
    if (a === "lock") { var L = ext.locked || {}; L[t.dataset.id] = !L[t.id ? t.id : t.dataset.id]; Engine.setExt(currentBoxId, { locked: L }); toastMsg(L[t.dataset.id] ? "Курс товара зафиксирован" : "Фиксация снята"); }
  });
  document.addEventListener("input", function (e) {
    var t = e.target.closest("[data-ex]"); if (!t) return;
    var a = t.dataset.ex, i = +t.dataset.i;
    var ext = Engine.ext(currentBoxId), list = ext.extraCosts || []; if (!list[i]) return;
    if (a === "cname") list[i].name = t.value;
    if (a === "camt") list[i].amount = t.value;
    if (a === "ccur") list[i].cur = t.value;
    if (a === "calloc") list[i].alloc = t.value;
    Engine.setExt(currentBoxId, { extraCosts: list }); scheduleRecalc();
  });
  function toastMsg(m) { var o = document.getElementById("upToast"); if (o) o.remove(); var d = document.createElement("div"); d.id = "upToast"; d.innerHTML = ic("check") + "<span>" + m + "</span>"; document.body.appendChild(d); setTimeout(function () { if (d.parentNode) d.remove(); }, 2400); }

  /* ---- пересчёт рублей при смене курса + фиксация ---- */
  document.addEventListener("input", function (e) {
    if (["boxRateCNY", "boxRateUSDT", "boxRateUSD"].indexOf(e.target.id) < 0) return;
    var rate = n(document.getElementById("boxRateCNY").value);
    var locked = (Engine.ext(currentBoxId).locked) || {};
    document.querySelectorAll(".item-card").forEach(function (card) {
      var idEl = card.querySelector(".itemCustomRate");
      var id = card.dataset ? card.dataset.itemId : null;
      var nameEl = card.querySelector(".itemName");
      var key = nameEl ? nameEl.value : "";
      if (locked[key]) return;
      var cny = card.querySelector(".itemPriceCNY"), rub = card.querySelector(".itemPriceRUB");
      if (!cny || !rub || !n(cny.value)) return;
      var r2 = n(idEl && idEl.value) || rate;
      rub.value = (n(cny.value) * r2).toFixed(2);
    });
    saveCurrentBox(); scheduleRecalc();
  });
  wrap("itemMenu", function (btn) {
    var dd = btn.parentElement.querySelector(".dropdown"); if (!dd) return;
    var card = btn.closest(".item-card"); var key = card.querySelector(".itemName").value;
    var locked = (Engine.ext(currentBoxId).locked || {})[key];
    var b = document.createElement("button"); b.className = "ddi"; b.dataset.ex = "lock"; b.dataset.id = key;
    b.innerHTML = ic("key") + (locked ? " Снять фиксацию курса" : " Зафиксировать курс");
    dd.appendChild(b);
  });

  /* ---- undo стек + Ctrl+Z ---- */
  var UN = [];
  function preSnap() {
    var d = {}; ["cargo_boxes", "cargo_companies", "cargo_favorites", "cargo_history", "cargo_ext_v1", "cargo_dims_v1"].forEach(function (k) { var v = localStorage.getItem(k); if (v !== null) d[k] = v; });
    UN.push(d); if (UN.length > 20) UN.shift();
  }
  function undo() {
    var d = UN.pop(); if (!d) { toastMsg("Отменять нечего"); return; }
    Object.keys(d).forEach(function (k) { localStorage.setItem(k, d[k]); });
    location.reload();
  }
  ["deleteCurrentBox", "deleteTrack", "clearAllData"].forEach(function (nm) { wrap(nm, null, preSnap); });
  wrap("itemAct", null, function (a) { if (a === "del") preSnap(); });
  wrap("trackAct", null, function (a) { if (a === "del") preSnap(); });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); undo(); }
  });

  /* ---- автосворачивание треков при >8 ---- */
  wrap("openBox", function () {
    var cards = document.querySelectorAll(".track-card");
    if (cards.length > 8) {
      cards.forEach(function (c) {
        if (!c.classList.contains("minimized")) {
          c.classList.add("minimized");
          var b = c.querySelector(".track-minimize"); if (b) b.innerHTML = ic("chev-d") + " Развернуть трек полностью";
        }
      });
      toastMsg("Треков " + cards.length + " — свёрнуты для скорости. Разверни нужные.");
    }
    setTimeout(costsUI, 40);
  });
  wrap("recalc", function () {
    try {
      var c = Engine.compute(getCurrentBox(), true);
      zeroBanner(c); lossRow(c); legend();
    } catch (e) {}
  });
  if (typeof currentBoxId !== "undefined" && currentBoxId) setTimeout(costsUI, 60);
})();
