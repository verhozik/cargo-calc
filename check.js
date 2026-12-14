/* check.js — диагностика сборки. Подключается последней строкой. Расчёты не трогает. */
(function () {
  "use strict";
  var NEED = {
    "icons.js": ["ic"],
    "app.js": ["save", "load", "formatNum", "initApp", "renderBoxesList", "switchMode", "globalSearch", "importFromText", "exportAllData", "migrateBox"],
    "box.js": ["createNewBox", "openBox", "saveCurrentBox", "addTrack", "addItem", "boxMenu", "trackMenu", "itemMenu", "renderCargoList", "showCargoForm", "toggleDims", "toggleCargoSub", "autoFillCargoDelivery"],
    "calc.js": ["recalc", "scheduleRecalc", "calcBoxTotal", "renderSummaryHTML", "calcA"],
    "modal.js": ["openPhotoFromThumb", "pvStep", "closePhotoModal"],
    "export.js": ["exportExcel", "exportPDF", "copyResults"]
  };
  var NODES = ["boxesList", "tracksList", "results", "nav", "q", "boxName", "boxCargoTotal", "cargoSubWrap", "favList", "cargoList", "historyList"];
  var SPRITES = ["i-box", "i-truck", "i-star", "i-coins", "i-shield", "i-scale"];
  var bad = [];

  Object.keys(NEED).forEach(function (file) {
    NEED[file].forEach(function (fn) {
      if (typeof window[fn] !== "function") bad.push(file + " → нет функции " + fn);
    });
  });
  NODES.forEach(function (id) {
    if (!document.getElementById(id)) bad.push("cargo.html → нет блока #" + id);
  });
  SPRITES.forEach(function (s) {
    if (!document.getElementById(s)) bad.push("cargo.html → нет иконки #" + s);
  });
  try {
    var raw = localStorage.getItem("cargo_boxes");
    if (raw !== null) { var p = JSON.parse(raw); if (!Array.isArray(p)) bad.push("данные: cargo_boxes не массив"); }
  } catch (e) { bad.push("данные: cargo_boxes повреждён (" + e.message + ")"); }

  var badge = document.createElement("button");
  badge.title = "Диагностика сборки";
  badge.style.cssText = "position:fixed;left:12px;bottom:16px;z-index:97;width:40px;height:40px;border-radius:50%;border:1px solid rgba(0,0,0,.15);" +
    "display:grid;place-items:center;cursor:pointer;font:700 16px/1 sans-serif;box-shadow:0 4px 14px rgba(20,18,12,.25);" +
    (bad.length ? "background:#B4503C;color:#fff" : "background:#3F6B4C;color:#fff");
  badge.textContent = bad.length ? "!" : "✓";
  document.body.appendChild(badge);

  var panel = document.createElement("div");
  panel.style.cssText = "position:fixed;left:12px;bottom:64px;z-index:98;width:min(360px,calc(100vw - 24px));max-height:60vh;overflow:auto;" +
    "background:#FBFAF6;color:#26251F;border:1px solid #CFC8B4;border-radius:3px;box-shadow:0 16px 44px rgba(20,18,12,.3);padding:14px;" +
    "font:13px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;display:none";
  document.body.appendChild(panel);

  function report() {
    var html = "<b style='color:" + (bad.length ? "#B4503C" : "#3F6B4C") + "'>" +
      (bad.length ? "Найдено проблем: " + bad.length : "Сборка в порядке") + "</b>";
    html += "<div style='color:#6B675B;font-size:11.5px;margin:4px 0 10px'>Файлов проверено: " + Object.keys(NEED).length +
      " · блоков: " + NODES.length + " · иконок: " + SPRITES.length + "</div>";
    if (bad.length) {
      html += "<ul style='margin:0 0 10px;padding-left:18px;color:#B4503C'>" + bad.map(function (b) { return "<li>" + b + "</li>"; }).join("") + "</ul>";
      html += "<div style='font-size:11.5px;color:#6B675B;margin-bottom:10px'>Чаще всего это кэш браузера или файл, который не доехал до GitHub. Кнопка ниже откроет сайт заново в обход кэша.</div>";
      html += "<button id='ck-fix' style='width:100%;padding:9px;border:none;border-radius:3px;background:#C08A2E;color:#2A2110;font:600 12.5px inherit;cursor:pointer'>Открыть без кэша</button> ";
      html += "<button id='ck-rec' style='width:100%;margin-top:6px;padding:9px;border:1px solid #CFC8B4;border-radius:3px;background:#F6F4EC;color:#26251F;font:600 12.5px inherit;cursor:pointer'>Данные: восстановление</button>";
    } else {
      html += "<div style='font-size:12px;color:#6B675B'>Все модули, блоки и иконки на месте, данные читаются. Если кнопка всё равно не реагирует — напиши, что показывает эта плашка.</div>";
    }
    panel.innerHTML = html;
    var f = document.getElementById("ck-fix");
    if (f) f.onclick = function () { location.href = location.pathname + "?cb=" + Date.now(); };
    var r = document.getElementById("ck-rec");
    if (r) r.onclick = function () { location.href = "recovery.html"; };
  }

  badge.onclick = function (e) {
    e.stopPropagation();
    if (panel.style.display === "block") { panel.style.display = "none"; return; }
    report(); panel.style.display = "block";
  };
  document.addEventListener("click", function (e) {
    if (!panel.contains(e.target) && e.target !== badge) panel.style.display = "none";
  });
  window.addEventListener("error", function (e) {
    if (e && e.message && bad.indexOf("ошибка выполнения: " + e.message) === -1) {
      bad.push("ошибка выполнения: " + e.message);
      badge.style.background = "#B4503C"; badge.textContent = "!";
    }
  });
  if (bad.length) {
    var bar = document.createElement("div");
    bar.style.cssText = "position:sticky;top:0;z-index:99;background:#F8E6E1;color:#B4503C;border-bottom:1px solid #B4503C;padding:8px 14px;font:600 12.5px/1.4 -apple-system,Segoe UI,Roboto,sans-serif";
    bar.innerHTML = "Сборка неполная (" + bad.length + "). Нажми на красный значок «!» слева внизу — там список и кнопки лечения.";
    document.body.insertBefore(bar, document.body.firstChild);
  }
})();
