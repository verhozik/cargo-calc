/* cart-extra.js — CSV, печать заявки, объединение дублей ссылок */
(function () {
  "use strict";
  if (!window.CartAPI) return;
  var A = window.CartAPI;
  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function ensure() {
    var bar = document.querySelector("#modeCart .ct-bar");
    if (!bar || bar.querySelector("[data-cx]")) return;
    var add = bar.querySelector("[data-ct='add']");
    var html = "<button class='ct-chip' data-cx='csv'>" + ic("down") + " CSV</button>"
      + "<button class='ct-chip' data-cx='print'>" + ic("print") + " Печать заявки</button>"
      + "<button class='ct-chip' data-cx='merge'>" + ic("copy") + " Объединить дубли</button>";
    var tmp = document.createElement("span"); tmp.innerHTML = html;
    while (tmp.firstChild) bar.insertBefore(tmp.firstChild, add);
  }
  new MutationObserver(ensure).observe(document.getElementById("modeCart") || document.body, { childList: true, subtree: true });
  setTimeout(ensure, 300);

  function csv() {
    var rows = [["Товар", "Кол-во", "Вес/шт", "Статус", "Площадка", "Продавец", "Цена/шт", "Валюта", "Дост ¥/шт", "Срок дн", "Рейтинг", "Товар ₽", "Китай ₽", "Карго ₽", "Комиссия ₽", "Себестоимость ₽", "₽/шт", "Маржа ₽", "Маржа %", "Лучший", "Ссылка"]];
    A.get().forEach(function (it) {
      var c = A.calc(it);
      if (!c.list.length) { rows.push([it.name, it.qty, it.weight, A.statName(it.status)]); return; }
      c.list.forEach(function (x) {
        rows.push([it.name, c.q, it.weight, A.statName(it.status), x.mp.n, x.o.seller || "", x.o.price, x.o.cur, x.o.ship || 0, x.o.days || "", x.o.rating || "", Math.round(x.goods * 100) / 100, Math.round(x.china * 100) / 100, Math.round(x.cargo * 100) / 100, Math.round(x.comm * 100) / 100, Math.round(x.landed * 100) / 100, Math.round(x.unit * 100) / 100, Math.round(x.margin * 100) / 100, x.pct.toFixed(1), c.best && x.o.id === c.best.o.id ? "да" : "", x.o.url || ""]);
      });
    });
    var text = "\uFEFF" + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
    dl("cart-" + new Date().toISOString().slice(0, 10) + ".csv", text, "text/csv;charset=utf-8");
  }
  function printReq() {
    var groups = {};
    A.get().forEach(function (it) { var c = A.calc(it); if (!c.chosen) return; var k = c.chosen.o.seller || c.chosen.mp.n; if (!groups[k]) groups[k] = []; groups[k].push({ it: it, c: c }); });
    var h = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>Заявка на выкуп</title><style>@page{size:A4;margin:14mm}body{font:12px/1.5 Arial}h1{font-size:17px;margin:0 0 4px}h2{font-size:13px;margin:14px 0 5px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #999;padding:5px 6px;text-align:left}td.n{text-align:right}a{color:#000;word-break:break-all}</style></head><body><h1>Заявка на выкуп</h1><div>" + new Date().toLocaleDateString("ru-RU") + " · курс ¥ " + A.ui.rates.cny + " ₽ · комиссия " + A.ui.commission + "%</div>";
    Object.keys(groups).forEach(function (k) {
      h += "<h2>" + A.esc(k) + "</h2><table><tr><th>Товар</th><th class='n'>Кол-во</th><th class='n'>Цена/шт</th><th class='n'>Дост. ¥/шт</th><th>Ссылка</th></tr>";
      groups[k].forEach(function (g) { h += "<tr><td>" + A.esc(g.it.name) + "</td><td class='n'>" + g.c.q + "</td><td class='n'>" + A.fmt(N(g.c.chosen.o.price)) + " " + g.c.chosen.o.cur + "</td><td class='n'>" + A.fmt(N(g.c.chosen.o.ship)) + "</td><td><a href='" + A.esc(g.c.chosen.o.url) + "'>" + A.esc(g.c.chosen.o.url) + "</a></td></tr>"; });
      h += "</table>";
    });
    h += "</body></html>";
    var w = window.open("", "_blank"); if (!w) { toast("Разреши всплывающие окна"); return; }
    w.document.write(h); w.document.close(); setTimeout(function () { w.print(); }, 350);
  }
  function merge() {
    var byUrl = {}, moved = 0, removed = 0, items = A.get().slice();
    items.forEach(function (it) {
      (it.offers || []).forEach(function (o) {
        var u = String(o.url || "").trim().replace(/[#?].*$/, ""); if (!u) return;
        if (!byUrl[u]) { byUrl[u] = it; return; }
        var host = byUrl[u]; if (host.id === it.id) return;
        o.id = Date.now() + Math.floor(Math.random() * 1e5); o.chosen = false;
        host.offers.push(o); moved++;
      });
    });
    items = items.filter(function (it) { if ((it.offers || []).length) return true; removed++; return false; });
    A.set(items);
    toast("Объединено предложений: " + moved + ", пустых позиций удалено: " + removed);
  }
  function dl(name, text, mime) { var b = new Blob([text], { type: mime }), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1200); toast("Файл скачан: " + name); }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-cx]"); if (!t) return;
    var a = t.getAttribute("data-cx");
    if (a === "csv") csv();
    if (a === "print") printReq();
    if (a === "merge") merge();
  });
})();
