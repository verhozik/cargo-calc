/* check.js — диагностика сборки и самопроверка расчётов. Ничего не меняет в данных. */
(function () {
  "use strict";
  var CRIT = [], WARN = [], INFO = [], MATH = [];

  function fnOK(n) {
    if (typeof window[n] === "function") return true;
    try { return new Function("return typeof " + n + ' === "function"')(); } catch (e) { return false; }
  }
  function valOK(n) {
    if (n in window) return true;
    try { return new Function("return typeof " + n + ' !== "undefined"')(); } catch (e) { return false; }
  }
  function callGlobal(n, arg) { return new Function("a", "return " + n + "(a)")(arg); }
  var has = function (id) { return !!document.getElementById(id); };

  /* ---- тип сборки ---- */
  var MONO = has("nav") && has("q") && has("app");
  var MODULAR = !MONO && has("globalSearchInput") && !!document.querySelector(".tabs");
  var BUILD = MONO ? "монолит (один cargo.html)" : MODULAR ? "модульная (cargo.html + js-файлы)" : "не определена";

  var CONTRACT = MODULAR ? {
    files: {
      "icons.js": ["ic"],
      "app.js": ["save", "load", "formatNum", "initApp", "renderBoxesList", "switchMode", "migrateBox", "getBoxRates", "toRubWithRates", "distMode", "shareFor"],
      "box.js": ["createNewBox", "openBox", "saveCurrentBox", "addTrack", "addItem", "collectItemData", "renderCargoList", "itemMenu", "trackMenu", "onQtyChange"],
      "calc.js": ["recalc", "scheduleRecalc", "calcBoxTotal", "renderSummaryHTML"],
      "modal.js": ["openPhotoFromThumb", "pvStep", "closePhotoModal"],
      "export.js": ["exportExcel", "exportPDF", "copyResults"]
    },
    optional: {
      "app.js": ["globalSearch", "importFromText", "exportAllData", "renderFavoritesList", "toggleCompact"],
      "box.js": ["boxMenu", "toggleDims", "toggleCommissionCard", "toggleCargoSub", "autoFillCargoDelivery", "copyCurrentBox", "showCargoForm", "applyMassRate"],
      "calc.js": ["calcA", "saveToHistory", "renderHistory"]
    },
    nodes: ["boxesList", "tracksList", "results", "modeboxes", "modeBoxEdit", "globalSearchInput", "searchBox",
      "boxName", "boxCargo", "boxCellCode", "boxTariff", "boxStatus", "boxDate",
      "boxRateCNY", "boxRateUSDT", "boxRateUSD", "boxTotalWeight", "boxTracksCount",
      "boxCargoTotal", "boxCargoTotalCur", "cargoSubWrap", "boxCargoDel", "boxCargoPack", "boxCargoIns", "boxCargoTrans", "boxCargoOther",
      "boxDeliveryTK", "boxCurrencyTK", "boxDeliveryExtra", "boxCurrencyExtra",
      "cargoList", "cargoFormContainer", "historyList", "favList", "photoModal", "modalPhoto", "pdfLoader", "pdfRenderArea"],
    optNodes: ["boxArrival", "boxInfoWrap", "boxCommissionCard", "boxCommission", "boxDensityThreshold", "boxTariffM3", "boxTariffM3Cur",
      "importText", "applyTextBtn", "compactToggle", "modeF", "pvCounter"],
    totalFn: "calcBoxTotal"
  } : MONO ? {
    files: { "cargo.html (встроенный скрипт)": ["newBox", "addTrack", "addItem", "calc", "render", "renderNav", "persist", "loadAll", "boxTotal", "cargoCosts"] },
    optional: { "cargo.html (встроенный скрипт)": ["openDrawer", "reportHTML", "csvRows", "applyImport", "snapshot"] },
    nodes: ["nav", "q", "app", "toasts", "drawer", "modal", "pv", "scrim", "cells"],
    optNodes: ["qclear", "dhd", "dbd", "mhd", "mbd", "pvimg", "pvct"],
    totalFn: null
  } : { files: {}, optional: {}, nodes: [], optNodes: [], totalFn: null };

  Object.keys(CONTRACT.files).forEach(function (f) {
    CONTRACT.files[f].forEach(function (n) { if (!fnOK(n)) CRIT.push(f + " → нет функции " + n); });
  });
  Object.keys(CONTRACT.optional).forEach(function (f) {
    CONTRACT.optional[f].forEach(function (n) { if (!fnOK(n)) WARN.push(f + " → нет функции " + n + " (часть возможностей выключена)"); });
  });
  CONTRACT.nodes.forEach(function (id) { if (!has(id)) CRIT.push("cargo.html → нет блока #" + id); });
  CONTRACT.optNodes.forEach(function (id) { if (!has(id)) WARN.push("cargo.html → нет блока #" + id); });
  ["i-box", "i-truck", "i-coins", "i-scale", "i-star"].forEach(function (s) {
    if (!document.getElementById(s)) CRIT.push("cargo.html → нет иконки #" + s + " (спрайт не вставлен)");
  });
  if (!valOK("K")) CRIT.push("app.js → нет объекта ключей K");

  /* ---- данные ---- */
  var boxCount = 0, itemCount = 0, trackCount = 0;
  try {
    var raw = localStorage.getItem("cargo_boxes");
    if (raw === null) INFO.push("Коробок в памяти этого браузера пока нет.");
    else {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) CRIT.push("данные: cargo_boxes не массив");
      else {
        boxCount = arr.length;
        arr.forEach(function (b) {
          if (!b || typeof b !== "object") { CRIT.push("данные: пустая запись коробки"); return; }
          var ts = Array.isArray(b.tracks) ? b.tracks : [];
          trackCount += ts.length;
          ts.forEach(function (t) { itemCount += Array.isArray(t.items) ? t.items.length : 0; });
        });
        INFO.push("Коробок: " + boxCount + " · треков: " + trackCount + " · товаров: " + itemCount);
      }
    }
  } catch (e) { CRIT.push("данные: cargo_boxes повреждён — " + e.message); }

  /* ---- контрольный расчёт ---- */
  var FIX = {
    id: 1, name: "__test", schema: 4, cargoId: null, cell: "", tariff: null, status: "paid",
    date: "2026-01-01", arrival: "", rateCNY: "10", rateUSDT: "90", rateUSD: "90",
    totalWeight: "", tracksCount: "", commission: "10", threshold: "", densityThreshold: "",
    tariffM3: "", tariffM3Cur: "USD",
    cargoTotal: "100", cargoTotalCur: "USD",
    cargoDel: "50", cargoDelCur: "USD", cargoPack: "10", cargoPackCur: "USD",
    cargoIns: "", cargoInsCur: "USD", cargoTrans: "", cargoTransCur: "USD", cargoOther: "", cargoOtherCur: "USD",
    tk: "1000", tkCur: "RUB", extra: "500", extraCur: "RUB",
    deliveryTK: "1000", currencyTK: "RUB", deliveryExtra: "500", currencyExtra: "RUB",
    showDims: false, showCommission: true, infoCollapsed: false,
    tracks: [{ id: 1, code: "T1", weight: "10", china: "", chinaDelivery: "", l: "", w: "", h: "", items: [
      { id: 1, name: "A", qty: "2", priceRUB: "1000", priceCNY: "", weightTotal: "4", customRate: "", target: "", note: "", defect: false, photos: [] },
      { id: 2, name: "B", qty: "1", priceRUB: "500", priceCNY: "", weightTotal: "", customRate: "", target: "", note: "", defect: false, photos: [] },
      { id: 3, name: "C", qty: "1", priceRUB: "9999", priceCNY: "", weightTotal: "50", customRate: "", target: "", note: "", defect: true, photos: [] }
    ] }]
  };
  var EXPECT = 12150;
  try {
    var got = null;
    if (MODULAR && fnOK("calcBoxTotal")) got = callGlobal("calcBoxTotal", FIX);
    else if (MONO && fnOK("calc")) { var c = callGlobal("calc", FIX); got = c && c.total; }
    if (got === null || typeof got !== "number" || !isFinite(got)) MATH.push("Расчёт не вернул число — проверь calc.js");
    else if (Math.abs(got - EXPECT) > 0.05) MATH.push("Итог контрольного примера " + got.toFixed(2) + " ₽, ожидалось " + EXPECT.toFixed(2) + " ₽");
    else INFO.push("Контрольный пример сошёлся: " + EXPECT.toFixed(2) + " ₽ (карго по большему, вес по большему, брак исключён, комиссия 10%).");
  } catch (e) { MATH.push("Расчёт упал: " + e.message); }

  if (BUILD === "не определена") CRIT.push("cargo.html не распознан: нет ни #nav/#q, ни строки поиска с вкладками");

  /* ---- интерфейс отчёта ---- */
  var bad = CRIT.length + MATH.length;
  var st = document.createElement("style");
  st.textContent = "#ckp::-webkit-scrollbar{width:9px}#ckp::-webkit-scrollbar-track{background:#F6F4EC}" +
    "#ckp::-webkit-scrollbar-thumb{background:#8A6A45;border:2px solid #F6F4EC;border-radius:3px}" +
    "#ckp::-webkit-scrollbar-thumb:hover{background:#3F6B4C}#ckp{scrollbar-width:thin;scrollbar-color:#8A6A45 #F6F4EC}" +
    "#ckb:hover{transform:scale(1.07)}";
  document.head.appendChild(st);

  var badge = document.createElement("button");
  badge.id = "ckb"; badge.title = "Диагностика сборки и расчётов";
  badge.style.cssText = "position:fixed;left:12px;bottom:16px;z-index:97;width:40px;height:40px;border-radius:50%;border:1px solid rgba(0,0,0,.18);" +
    "display:grid;place-items:center;cursor:pointer;font:700 16px/1 sans-serif;box-shadow:0 4px 14px rgba(20,18,12,.25);transition:.18s;" +
    (bad ? "background:#B4503C;color:#fff" : WARN.length ? "background:#C08A2E;color:#2A2110" : "background:#3F6B4C;color:#fff");
  badge.textContent = bad ? "!" : WARN.length ? "~" : "✓";
  document.body.appendChild(badge);

  var panel = document.createElement("div");
  panel.id = "ckp";
  panel.style.cssText = "position:fixed;left:12px;bottom:64px;z-index:98;width:min(380px,calc(100vw - 24px));max-height:64vh;overflow:auto;" +
    "background:#FBFAF6;color:#26251F;border:1px solid #CFC8B4;border-radius:3px;box-shadow:0 16px 44px rgba(20,18,12,.3);padding:14px;" +
    "font:13px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;display:none";
  document.body.appendChild(panel);

  function sect(title, color, items) {
    if (!items.length) return "";
    return "<div style='margin-top:10px'><b style='color:" + color + ";font-size:12px'>" + title + " (" + items.length + ")</b>" +
      "<ul style='margin:5px 0 0;padding-left:17px;color:" + color + ";font-size:12px'>" +
      items.map(function (x) { return "<li style='margin-bottom:3px'>" + x + "</li>"; }).join("") + "</ul></div>";
  }
  function report() {
    var head = bad ? "Требует починки: " + bad : WARN.length ? "Работает, но не всё на месте" : "Сборка и расчёты в порядке";
    var color = bad ? "#B4503C" : WARN.length ? "#8A6114" : "#3F6B4C";
    var h = "<b style='color:" + color + ";font-size:14px'>" + head + "</b>" +
      "<div style='color:#6B675B;font-size:11.5px;margin:4px 0 0'>Сборка: " + BUILD + "</div>";
    h += sect("Критично", "#B4503C", CRIT);
    h += sect("Расчёты", "#B4503C", MATH);
    h += sect("Необязательное", "#8A6114", WARN);
    h += "<div style='margin-top:10px;font-size:11.5px;color:#6B675B'>" + INFO.join("<br>") + "</div>";
    h += "<div style='display:flex;gap:6px;margin-top:12px;flex-wrap:wrap'>" +
      "<button id='ck-copy' style='flex:1;min-width:110px;padding:9px;border:none;border-radius:3px;background:#3F6B4C;color:#fff;font:600 12px inherit;cursor:pointer'>Скопировать отчёт</button>" +
      "<button id='ck-fix' style='flex:1;min-width:110px;padding:9px;border:none;border-radius:3px;background:#C08A2E;color:#2A2110;font:600 12px inherit;cursor:pointer'>Открыть без кэша</button>" +
      "<button id='ck-rec' style='flex:1;min-width:110px;padding:9px;border:1px solid #CFC8B4;border-radius:3px;background:#F6F4EC;color:#26251F;font:600 12px inherit;cursor:pointer'>Восстановление</button></div>";
    panel.innerHTML = h;
    document.getElementById("ck-copy").onclick = function () {
      var txt = "Сборка: " + BUILD + "\nКритично:\n" + (CRIT.join("\n") || "—") +
        "\nРасчёты:\n" + (MATH.join("\n") || "—") + "\nНеобязательное:\n" + (WARN.join("\n") || "—") +
        "\n" + INFO.join("\n");
      navigator.clipboard.writeText(txt).then(function () {
        var b = document.getElementById("ck-copy"); b.textContent = "Скопировано ✓";
        setTimeout(function () { b.textContent = "Скопировать отчёт"; }, 1800);
      });
    };
    document.getElementById("ck-fix").onclick = function () { location.href = location.pathname + "?cb=" + Date.now(); };
    document.getElementById("ck-rec").onclick = function () { location.href = "recovery.html"; };
  }
  badge.onclick = function (e) {
    e.stopPropagation();
    if (panel.style.display === "block") { panel.style.display = "none"; return; }
    report(); panel.style.display = "block";
  };
  document.addEventListener("click", function (e) {
    if (panel.style.display === "block" && !panel.contains(e.target) && e.target !== badge) panel.style.display = "none";
  });
  window.addEventListener("error", function (e) {
    if (!e || !e.message) return;
    var m = "ошибка выполнения: " + e.message;
    if (CRIT.indexOf(m) < 0) { CRIT.push(m); badge.style.background = "#B4503C"; badge.style.color = "#fff"; badge.textContent = "!"; }
  });
  if (bad) {
    var bar = document.createElement("div");
    bar.style.cssText = "position:sticky;top:0;z-index:99;background:#F8E6E1;color:#B4503C;border-bottom:1px solid #B4503C;padding:8px 14px;font:600 12.5px/1.4 -apple-system,Segoe UI,Roboto,sans-serif";
    bar.textContent = "Проверка нашла проблем: " + bad + ". Нажми красный «!» слева внизу — там список, кнопка обхода кэша и копирование отчёта.";
    document.body.insertBefore(bar, document.body.firstChild);
  }
})();
