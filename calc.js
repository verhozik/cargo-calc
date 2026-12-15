/* ===== calc.js: расчёт, сводка, командная панель, проблемы, undo, печать, тесты ===== */
let recalcTimer = null;
function scheduleRecalc(){ clearTimeout(recalcTimer); recalcTimer = setTimeout(recalc, 60); }
function getCurrentBox(){ return load(K.boxes, []).find(b => b.id === currentBoxId); }

var UI = { filter: "all", problemsOpen: false };
var UNDO = [];
var LAST = null;
var LEG = { "Стоимость товаров": "var(--c-goods)", "Доставка карго": "var(--c-cargo)", "Доставка ТК": "var(--c-tk)",
  "Прочее": "var(--c-extra)", "Доставка по Китаю": "var(--c-china)", "Убыток по браку": "var(--c-defect)" };
var F = Money.fmt, NN = Money.num;

function toast(msg, undo){
  var o = document.getElementById("upToast"); if (o) o.remove();
  var d = document.createElement("div"); d.id = "upToast";
  d.innerHTML = ic(undo ? "refresh" : "check") + "<span>" + msg + "</span>";
  if (undo){ var b = document.createElement("button"); b.className = "btn-secondary btn-small"; b.textContent = "Отменить";
    b.onclick = function(){ undo(); d.remove(); }; d.appendChild(b); }
  document.body.appendChild(d);
  setTimeout(function(){ if (d.parentNode) d.remove(); }, undo ? 8000 : 2600);
}
function preSnap(){
  var d = {}; ["cargo_boxes","cargo_companies","cargo_favorites","cargo_history","cargo_ext_v1","cargo_dims_v1"].forEach(function(k){
    var v = localStorage.getItem(k); if (v !== null) d[k] = v; });
  UNDO.push(d); if (UNDO.length > 20) UNDO.shift();
}
function doUndo(){
  var d = UNDO.pop(); if (!d){ toast("Отменять нечего"); return; }
  Object.keys(d).forEach(function(k){ localStorage.setItem(k, d[k]); });
  location.reload();
}

/* ---------- служебные правки разметки ---------- */
function scrollBtns(){
  if (document.querySelector(".scroll-btns")) return;
  var d = document.createElement("div"); d.className = "scroll-btns";
  d.innerHTML = "<button title='Наверх'>" + ic("chev-u") + "</button><button title='Вниз'>" + ic("chev-d") + "</button>";
  d.children[0].onclick = function(){ window.scrollTo({ top: 0, behavior: "smooth" }); };
  d.children[1].onclick = function(){ window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); };
  document.body.appendChild(d);
}
function homeTitle(){
  var h = document.querySelector("h1"); if (!h || h.dataset.home) return;
  h.dataset.home = "1"; h.style.cursor = "pointer"; h.title = "На главную";
  h.onclick = function(){ if (currentBoxId) backToBoxes(); else switchMode("boxes"); window.scrollTo({ top: 0, behavior: "smooth" }); };
}
function boxHeader(){
  var edit = document.getElementById("modeBoxEdit"); if (!edit) return;
  var back = Array.prototype.find.call(edit.querySelectorAll("button"), function(b){ return (b.getAttribute("onclick") || "").indexOf("backToBoxes") >= 0; });
  if (back){ var head = back.parentElement; back.remove(); head.style.justifyContent = "flex-end";
    var dd = head.querySelector(".dropdown"); if (dd) dd.classList.remove("left"); }
}
function nameRow(){
  var wrap = document.getElementById("boxInfoWrap"), nameEl = document.getElementById("boxName");
  if (!wrap || !nameEl || document.getElementById("upNameRow")) return;
  var row = document.createElement("div"); row.id = "upNameRow"; row.className = "upname"; row.innerHTML = ic("box");
  var lbl = nameEl.previousElementSibling;
  wrap.parentNode.insertBefore(row, wrap); row.appendChild(nameEl);
  if (lbl && lbl.tagName === "LABEL") lbl.remove();
}
function boxDimsRow(){
  var w = document.getElementById("boxTotalWeight"); if (!w) return;
  if (!document.getElementById("boxDimsRow")){
    var host = w.closest(".two-col") || w.parentElement;
    var row = document.createElement("div"); row.id = "boxDimsRow";
    row.innerHTML = "<label style='margin-bottom:6px'>" + ic("box") + " Габариты коробки · расчёт по плотности</label>"
      + "<div class='g3'><div><label>Длина, см</label><input type='number' step='0.1' id='boxL'></div>"
      + "<div><label>Ширина, см</label><input type='number' step='0.1' id='boxW'></div>"
      + "<div><label>Высота, см</label><input type='number' step='0.1' id='boxH'></div></div>"
      + "<div style='margin-top:8px'><label>Объём коробки</label><input id='boxDimsVol' readonly value='—'></div>"
      + "<p class='hint'>Плотность = вес коробки ÷ объём. Ниже порога и при тарифе за м³ доставка считается по объёму.</p>";
    host.parentNode.insertBefore(row, host.nextSibling);
    ["boxL","boxW","boxH"].forEach(function(id){
      document.getElementById(id).addEventListener("input", function(){
        if (!currentBoxId) return;
        Engine.setBoxDims(currentBoxId, { l: g("boxL"), w: g("boxW"), h: g("boxH") });
        scheduleRecalc();
      });
    });
  }
  var d = Engine.boxDims(currentBoxId);
  g_set("boxL", d.l); g_set("boxW", d.w); g_set("boxH", d.h);
  var on = (typeof boxUI !== "undefined") ? boxUI.showDims : !!(getCurrentBox() || {}).showDims;
  document.getElementById("boxDimsRow").classList.toggle("opt-hidden", !on);
}
function g(id){ var e = document.getElementById(id); return e ? e.value : ""; }
function g_set(id, v){ var e = document.getElementById(id); if (e) e.value = v || ""; }
function trackDimsState(card){
  return { id: card.dataset.trackId, length: (card.querySelector(".trackLength") || {}).value,
    width: (card.querySelector(".trackWidth") || {}).value, height: (card.querySelector(".trackHeight") || {}).value };
}
function fixTracks(){
  document.querySelectorAll(".track-card").forEach(function(card){
    var acts = card.querySelector(".track-head-actions"), arrow = card.querySelector(".track-toggle");
    if (acts && arrow && !acts.contains(arrow)) acts.insertBefore(arrow, acts.firstChild);
    var head = card.querySelector(".track-toggle-head"); if (head) head.remove();
    if (arrow){ arrow.title = "Свернуть/развернуть информацию о треке";
      arrow.innerHTML = ic(card.classList.contains("collapsed") ? "chev-r" : "chev-d"); }
    var dims = card.querySelector(".track-dims");
    if (dims) dims.classList.toggle("opt-hidden", !Engine.trackDimsOn(currentBoxId, trackDimsState(card)));
  });
}
window.toggleTrack = function(btn){
  var card = btn.closest(".track-card"); if (!card) return;
  card.classList.toggle("collapsed");
  var a = card.querySelector(".track-head-actions .track-toggle");
  if (a) a.innerHTML = ic(card.classList.contains("collapsed") ? "chev-r" : "chev-d");
};
window.toggleDims = function(on){
  if (typeof boxUI !== "undefined") boxUI.showDims = !!on;
  var row = document.getElementById("boxDimsRow"); if (row) row.classList.toggle("opt-hidden", !on);
  document.querySelectorAll(".track-card").forEach(function(card){
    var d = card.querySelector(".track-dims");
    if (d) d.classList.toggle("opt-hidden", !Engine.trackDimsOn(currentBoxId, trackDimsState(card)));
  });
  saveCurrentBox(); scheduleRecalc();
};

/* ---------- пересчёт при смене валюты и курса ---------- */
var PAIR = { boxCargoTotalCur:"boxCargoTotal", boxCargoDelCur:"boxCargoDel", boxCargoPackCur:"boxCargoPack",
  boxCargoInsCur:"boxCargoIns", boxCargoTransCur:"boxCargoTrans", boxCargoOtherCur:"boxCargoOther",
  boxCurrencyTK:"boxDeliveryTK", boxCurrencyExtra:"boxDeliveryExtra" };
function initCurrency(){
  Object.keys(PAIR).forEach(function(id){
    var s = document.getElementById(id); if (!s) return;
    if (!s.dataset.prev) s.dataset.prev = s.value;
    s.addEventListener("pointerdown", function(){ s.dataset.prev = s.value; });
    s.addEventListener("focus", function(){ s.dataset.prev = s.value; });
  });
}
document.addEventListener("change", function(e){
  var s = e.target;
  if (s.id && PAIR[s.id]){
    var inp = document.getElementById(PAIR[s.id]); if (!inp) return;
    var r = getBoxRates(), oR = Money.rate(s.dataset.prev || s.value, r), nR = Money.rate(s.value, r), v = parseFloat(inp.value) || 0;
    if (v && oR > 0 && nR > 0 && s.dataset.prev !== s.value){
      inp.value = money2(v * oR / nR);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    s.dataset.prev = s.value; saveCurrentBox(); scheduleRecalc();
  }
  if (["boxRateCNY","boxRateUSDT","boxRateUSD"].indexOf(s.id) >= 0){
    setTimeout(function(){ autoFillCargoDelivery(); repriceItems(); saveCurrentBox(); scheduleRecalc(); initCurrency(); }, 0);
  }
  if (s.dataset && s.dataset.pdims !== undefined){
    Engine.setTrackDims(currentBoxId, s.dataset.pdims, s.checked);
    var card = document.querySelector('.track-card[data-track-id="' + s.dataset.pdims + '"]');
    if (card){ var d = card.querySelector(".track-dims"); if (d) d.classList.toggle("opt-hidden", !s.checked); }
    scheduleRecalc();
  }
  if (s.dataset && s.dataset.up === "alloc"){ var al = Engine.ext(currentBoxId).alloc || {}; al[s.dataset.id] = s.value; Engine.setExt(currentBoxId, { alloc: al }); scheduleRecalc(); }
  if (s.dataset && s.dataset.up === "commBase"){ Engine.setExt(currentBoxId, { commBase: s.value }); scheduleRecalc(); }
  if (s.dataset && s.dataset.up === "defectMode"){ Engine.setExt(currentBoxId, { defectMode: s.value }); scheduleRecalc(); }
});
document.addEventListener("input", function(e){
  var t = e.target;
  if (["boxRateCNY","boxRateUSDT","boxRateUSD"].indexOf(t.id) >= 0) repriceItems();
  if (t.dataset && t.dataset.up === "commFixed") Engine.setExt(currentBoxId, { commFixed: t.value });
  if (t.dataset && t.dataset.up === "commMin") Engine.setExt(currentBoxId, { commMin: t.value });
  if (t.dataset && t.dataset.ex){
    var i = +t.dataset.i, ext = Engine.ext(currentBoxId), list = ext.extraCosts || []; if (!list[i]) return;
    if (t.dataset.ex === "cname") list[i].name = t.value;
    if (t.dataset.ex === "camt") list[i].amount = t.value;
    if (t.dataset.ex === "ccur") list[i].cur = t.value;
    if (t.dataset.ex === "calloc") list[i].alloc = t.value;
    Engine.setExt(currentBoxId, { extraCosts: list }); scheduleRecalc();
  }
});
function repriceItems(){
  var rate = NN(document.getElementById("boxRateCNY") ? document.getElementById("boxRateCNY").value : 0);
  var locked = Engine.ext(currentBoxId).locked || {};
  document.querySelectorAll(".item-card").forEach(function(card){
    var nameEl = card.querySelector(".itemName"), key = nameEl ? nameEl.value : "";
    if (locked[key]) return;
    var cny = card.querySelector(".itemPriceCNY"), rub = card.querySelector(".itemPriceRUB"), cr = card.querySelector(".itemCustomRate");
    if (!cny || !rub || !NN(cny.value)) return;
    rub.value = (NN(cny.value) * (NN(cr && cr.value) || rate)).toFixed(2);
  });
  scheduleRecalc();
}

/* ---------- настройки компании и свои строки расходов ---------- */
function parseTiers(s){ return String(s || "").split(";").map(function(p){ var a = p.split(":"); return { upTo: NN(a[0]), price: NN(a[1]) }; }).filter(function(t){ return t.price > 0; }); }
function tiersText(t){ return (t.tiers || []).map(function(x){ return x.upTo + ":" + x.price; }).join(";"); }
function wrap(name, after, before){
  var o = window[name]; if (typeof o !== "function") return;
  window[name] = function(){ if (before) before.apply(this, arguments); var r = o.apply(this, arguments); try { after && after.apply(this, arguments); } catch(e){} return r; };
}
wrap("showCargoForm", function(id){
  var c = id ? (load(K.cargo, []) || []).find(function(x){ return x.id === id; }) : null;
  var form = document.getElementById("cargoFormContainer"); if (!form || !form.firstElementChild) return;
  var box = document.createElement("div"); box.className = "xship";
  box.innerHTML = "<label style='margin-bottom:6px'>" + ic("truck") + " Режим и объёмные тарифы компании</label>"
    + "<div class='g2'><div><label>Режим доставки</label><select id='xShip'><option value='sborny'" + ((c && c.shipMode) !== "oversize" ? " selected" : "") + ">Сборный (объёмный вес)</option><option value='oversize'" + ((c && c.shipMode) === "oversize" ? " selected" : "") + ">Крупногабарит (по объёму)</option></select></div>"
    + "<div><label>Норматив, кг/м³</label><input type='number' step='1' id='xNorm' value='" + ((c && c.volNorm) || 200) + "'></div>"
    + "<div><label>Порог плотности, кг/м³</label><input type='number' step='1' id='xThr' value='" + ((c && c.densityThreshold) || 100) + "'></div>"
    + "<div><label>Минималка, ₽</label><input type='number' step='0.01' id='xMin' value='" + ((c && c.minCharge) || "") + "'></div>"
    + "<div><label>Тариф за 1 м³</label><input type='number' step='0.01' id='xM3' value='" + ((c && c.tariffM3) || "") + "'></div>"
    + "<div><label>Валюта м³</label><select id='xM3Cur'>" + ["USD","CNY","RUB","USDT"].map(function(x){ return "<option" + ((c && c.tariffM3Cur) === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div></div>"
    + "<p class='hint'>Сборный: расчётный вес = max(вес, объём × норматив), дальше × тариф за кг. Крупногабарит: плотность ниже порога → объём × тариф за м³, иначе вес × тариф за кг.</p>";
  form.firstElementChild.appendChild(box);
  document.querySelectorAll("#tariffsList .tariff-form-row").forEach(function(row, i){
    var t = c && c.tariffs && c.tariffs[i];
    var d = document.createElement("div"); d.style.marginTop = "5px";
    d.innerHTML = "<label>Ступени веса (до кг:цена, через ;)</label><input class='xTiers' value='" + (t ? tiersText(t) : "") + "' placeholder='10:5;30:4;0:3'>";
    row.appendChild(d);
  });
});
wrap("saveCargo", function(){
  var name = document.getElementById("cargoName").value.trim();
  var c = (load(K.cargo, []) || []).find(function(x){ return x.name === name; }); if (!c) return;
  c.shipMode = document.getElementById("xShip").value; c.volNorm = document.getElementById("xNorm").value;
  c.densityThreshold = document.getElementById("xThr").value; c.minCharge = document.getElementById("xMin").value;
  c.tariffM3 = document.getElementById("xM3").value; c.tariffM3Cur = document.getElementById("xM3Cur").value;
  document.querySelectorAll("#tariffsList .tariff-form-row").forEach(function(row, i){
    var inp = row.querySelector(".xTiers"); if (inp && c.tariffs && c.tariffs[i]) c.tariffs[i].tiers = parseTiers(inp.value);
  });
  save(K.cargo, load(K.cargo, [])); scheduleRecalc();
});
function costsUI(){
  if (!currentBoxId) return;
  var host = document.getElementById("boxDeliveryExtra"); if (!host) return;
  var card = host.closest(".card"), wrapEl = document.getElementById("exCosts");
  if (!wrapEl){ wrapEl = document.createElement("div"); wrapEl.id = "exCosts"; wrapEl.style.marginTop = "8px"; card.appendChild(wrapEl); }
  var list = Engine.ext(currentBoxId).extraCosts || [];
  wrapEl.innerHTML = "<label style='margin-top:4px'>" + ic("wallet") + " Свои строки расходов</label>"
    + list.map(function(c, i){ return "<div class='excost'><input data-ex='cname' data-i='" + i + "' value='" + (c.name || "") + "' placeholder='Название, напр. Погрузка'>"
      + "<input type='number' step='0.01' data-ex='camt' data-i='" + i + "' value='" + (c.amount || "") + "' placeholder='0'>"
      + "<select data-ex='ccur' data-i='" + i + "'>" + ["CNY","RUB","USD","USDT"].map(function(x){ return "<option" + ((c.cur || "CNY") === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select>"
      + "<select data-ex='calloc' data-i='" + i + "'>" + [["weight","по весу"],["volume","по объёму"],["qty","по количеству"],["value","по стоимости"],["equal","поровну"]].map(function(o){ return "<option value='" + o[0] + "'" + ((c.alloc || "weight") === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"
      + "<button class='btn-danger btn-tiny del' data-ex='cdel' data-i='" + i + "'>" + ic("x") + "</button></div>"; }).join("")
    + "<button class='btn-secondary btn-small' data-ex='cadd'>" + ic("plus") + " Строка расхода</button>";
}
document.addEventListener("click", function(e){
  var t = e.target.closest("[data-ex]"); if (!t) return;
  var a = t.dataset.ex, i = +t.dataset.i;
  var ext = Engine.ext(currentBoxId), list = ext.extraCosts || [];
  if (a === "cadd"){ list.push({ name: "", amount: "", cur: "CNY", alloc: "weight" }); Engine.setExt(currentBoxId, { extraCosts: list }); costsUI(); scheduleRecalc(); }
  if (a === "cdel"){ list.splice(i, 1); Engine.setExt(currentBoxId, { extraCosts: list }); costsUI(); scheduleRecalc(); }
  if (a === "lock"){ var L = ext.locked || {}; L[t.dataset.id] = !L[t.dataset.id]; Engine.setExt(currentBoxId, { locked: L });
    toast(L[t.dataset.id] ? "Курс товара зафиксирован" : "Фиксация снята"); }
});
wrap("itemMenu", function(btn){
  var dd = btn.parentElement.querySelector(".dropdown"); if (!dd) return;
  var key = btn.closest(".item-card").querySelector(".itemName").value;
  var locked = (Engine.ext(currentBoxId).locked || {})[key];
  var b = document.createElement("button"); b.className = "ddi"; b.dataset.ex = "lock"; b.dataset.id = key;
  b.innerHTML = ic("key") + (locked ? " Снять фиксацию курса" : " Зафиксировать курс");
  dd.appendChild(b);
});
wrap("trackMenu", function(btn){
  var card = btn.closest(".track-card"), dd = btn.parentElement.querySelector(".dropdown"); if (!card || !dd) return;
  var t = trackDimsState(card);
  var sep = document.createElement("div"); sep.className = "dd-sep";
  var lab = document.createElement("label"); lab.className = "ddi"; lab.style.cursor = "pointer";
  lab.innerHTML = "<input type='checkbox' data-pdims='" + t.id + "'" + (Engine.trackDimsOn(currentBoxId, t) ? " checked" : "") + "> " + ic("box") + " Габариты трека";
  dd.appendChild(sep); dd.appendChild(lab);
});
wrap("boxMenu", function(btn){
  var dd = btn.parentElement.querySelector(".dropdown"); if (!dd) return;
  dd.classList.remove("left");
  var lab = Array.prototype.find.call(dd.querySelectorAll(".ddi"), function(x){ return /Габариты/.test(x.textContent); });
  if (lab) lab.innerHTML = lab.innerHTML.replace(/Габариты[^<]*/, "Габариты коробки + плотность");
});
["deleteCurrentBox","deleteTrack","clearAllData"].forEach(function(nm){ wrap(nm, null, preSnap); });
wrap("itemAct", null, function(a){ if (a === "del") preSnap(); });
wrap("trackAct", null, function(a){ if (a === "del") preSnap(); });
wrap("saveCurrentBox", function(){ var s = document.getElementById("upSave"); if (s){ s.classList.add("on"); setTimeout(function(){ s.classList.remove("on"); }, 1400); } });
wrap("openBox", function(){
  setTimeout(function(){
    boxHeader(); boxDimsRow(); fixTracks(); initCurrency(); costsUI();
    var cards = document.querySelectorAll(".track-card");
    if (cards.length > 8) cards.forEach(function(c){ if (!c.classList.contains("minimized")){ c.classList.add("minimized");
      var b = c.querySelector(".track-minimize"); if (b) b.innerHTML = ic("chev-d") + " Развернуть трек полностью"; } });
    scheduleRecalc();
  }, 30);
});
wrap("addTrack", function(){ setTimeout(function(){ fixTracks(); scheduleRecalc(); }, 20); });
wrap("addItem", function(){ setTimeout(scheduleRecalc, 20); });
document.addEventListener("keydown", function(e){
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); doUndo(); }
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("itemTargetPrice")){
    var card = e.target.closest(".track-card"); if (card){ e.preventDefault(); addItem(card); }
  }
});

/* ---------- расчёт и отрисовка ---------- */
function calcBoxTotal(b){ try { return Engine.compute(b, false).totalK / 100; } catch(e){ return 0; } }
function calcA(){
  var rate = NN(g("rateA_cny")), price = NN(g("priceA")), weight = NN(g("weightA")), dr = NN(g("rateA"));
  if (!rate || !price || !weight || !dr){ alert("Заполни все поля!"); return; }
  document.getElementById("resultsA").innerHTML = "<div class='result-box'><div class='result-item' style='display:block'><h3>Себестоимость</h3><p>Цена: " + formatNum(price) + " ¥ · Доставка: " + formatNum(weight * dr) + " ¥</p><p class='result-total'>" + formatNum((price + weight * dr) * rate) + " ₽</p></div></div>";
}
function recalc(){
  if (!currentBoxId){ return; }
  var box = getCurrentBox(); if (!box) return;
  if (!document.querySelectorAll(".track-card").length){ var rr = document.getElementById("results"); if (rr) rr.innerHTML = ""; LAST = null; return; }
  try { LAST = Engine.compute(box, true); } catch(e){ return; }
  var c = LAST;
  bar(); problemsPanel(); nameRow(); boxDimsRow(); costsUI(); shipNote(); renderLives(); renderSummary();
  var vol = document.getElementById("boxDimsVol");
  if (vol) vol.value = box.showDims ? (c.boxVol).toFixed(3) + " м³" : "габариты выключены";
  window._lastCalcData = exportData(c, box);
}
function exportData(c, box){
  var tracks = [];
  c.tracks.forEach(function(t){
    var items = [];
    t.items.forEach(function(x){
      items.push({ name: x.it.name, qty: x.q, priceCNY: x.it.priceCNY, priceRub: x.priceK / 100,
        weight: x.w, volume: 0, totalRub: x.totalK / 100, costPer: x.perK / 100,
        marketplaceUrl: x.it.marketplaceUrl, note: x.it.note, rate: NN(x.it.customRate),
        defect: x.defect, targetPrice: x.it.targetPrice, trackCode: t.t.trackCode,
        deliveryShareTrack: x.chinaK / 100, deliveryShareBox: x.dK / 100, commissionRub: x.cmK / 100,
        subtotalRub: x.priceK / 100, revenue: x.revK / 100 });
    });
    tracks.push({ trackCode: t.t.trackCode, totalRub: t.subK / 100, deliveryRub: t.chinaK / 100,
      deliveryCNY: NN(t.t.chinaDelivery), prelim: 0, prelimBy: "", weight: t.pack, volume: t.vol, items: items });
  });
  var defects = 0;
  c.tracks.forEach(function(t){ t.items.forEach(function(x){ if (x.defect) defects += x.q; }); });
  var cargoK = c.rows.length ? c.rows[0].k : 0;
  return {
    totals: { rub: c.totalK / 100, cny: c.r.cny ? c.totalK / 100 / c.r.cny : 0,
      usd: c.r.usd ? c.totalK / 100 / c.r.usd : 0, usdt: c.r.usdt ? c.totalK / 100 / c.r.usdt : 0 },
    boxName: box.name, boxDate: box.date, boxArrival: box.arrival, cellCode: box.cellCode, tariff: box.tariff,
    cnyRate: c.r.cny, commissionEff: NN(box.commission), goodsRub: c.goodsK / 100, chinaRub: c.chinaK / 100,
    cargoLine: cargoK / 100, cargoSub: { del: 0, pack: 0, ins: 0, frame: 0, extra: 0 },
    boxDelivery: { tk: 0, extra: 0, pack: 0, frame: 0, ins: 0, total: c.poolK / 100 },
    boxWeight: c.effSum, boxVolume: c.volSum + c.boxVol, prelimTotal: c.prelim ? cargoK / 100 : 0,
    isPreliminary: c.prelim, tariffNoWeight: !!box.tariff && cargoK === 0,
    tracksActual: c.tracks.length, tracksExpected: NN(box.tracksCount),
    missingTracks: NN(box.tracksCount) > c.tracks.length ? NN(box.tracksCount) - c.tracks.length : 0,
    countedItems: c.pieces, uncounedItems: defects,
    missingWeight: c.problems.filter(function(p){ return /без веса/i.test(p.text); })
      .map(function(p){ return { name: p.text, trackCode: "" }; }),
    tracks: tracks
  };
}
function bar(){
  var edit = document.getElementById("modeBoxEdit"); if (!edit || !LAST) return;
  var b = document.getElementById("upBar");
  if (!b){ b = document.createElement("div"); b.id = "upBar"; edit.insertBefore(b, edit.firstChild); }
  var c = LAST, bad = c.problems.filter(function(p){ return p.lvl === "bad"; }).length;
  var cnt = { all: 0, noweight: 0, noprice: 0, defect: 0, loss: 0 };
  c.tracks.forEach(function(t){ t.items.forEach(function(x){ cnt.all++; if (x.defect){ cnt.defect++; return; } if (x.w <= 0) cnt.noweight++; if (x.priceK <= 0) cnt.noprice++; if (x.revK > 0 && x.margK < 0) cnt.loss++; }); });
  var opts = c.tracks.map(function(t, i){ return "<option value='" + t.t.id + "'>" + (i + 1) + ". " + (t.t.trackCode || "трек") + " — " + F(t.subK) + " ₽</option>"; }).join("");
  b.innerHTML = "<span class='tot'>" + F(c.totalK) + " ₽</span>"
    + "<span class='m'>" + c.effSum.toFixed(2) + " кг · " + c.pieces + " шт" + (c.volSum + c.boxVol > 0 ? " · " + (c.volSum + c.boxVol).toFixed(3) + " м³" : "") + "</span>"
    + "<span class='sp'>"
    + "<button class='upchip" + (bad ? " bad" : "") + "' data-up='problems'>" + ic("alert") + " Проблемы " + c.problems.length + "</button>"
    + "<select data-up='jump' title='Перейти к треку'><option value=''>Перейти к треку…</option>" + opts + "</select>"
    + [["all","Все"],["noweight","Без веса"],["noprice","Без цены"],["defect","Брак"],["loss","Маржа < 0"]].map(function(x){
        return "<button class='upchip" + (UI.filter === x[0] ? " on" : "") + (cnt[x[0]] === 0 && x[0] !== "all" ? " zero" : "") + "' data-up='filter' data-f='" + x[0] + "'>" + x[1] + "<span class='cnt'>" + cnt[x[0]] + "</span></button>"; }).join("")
    + "<button class='upchip' data-up='tests'>" + ic("check") + " Тесты</button>"
    + "<button class='upchip' data-up='print'>" + ic("print") + " Печать</button>"
    + "<span id='upSave'>Сохранено ✓</span></span>";
  measureBar();
}
function measureBar(){
  var b = document.getElementById("upBar"); if (!b) return;
  document.documentElement.style.setProperty("--up-offset", ((b.offsetHeight || 44) + 20) + "px");
}
function problemsPanel(){
  var old = document.getElementById("upProblems"); if (old) old.remove();
  if (!UI.problemsOpen || !LAST || !LAST.problems.length) return;
  var d = document.createElement("div"); d.id = "upProblems";
  d.innerHTML = LAST.problems.map(function(p, i){ return "<div class='p " + (p.lvl === "warn" ? "warn" : "") + "' data-up='fix' data-i='" + i + "'>" + ic(p.lvl === "bad" ? "alert" : "info") + "<span>" + p.text + "</span></div>"; }).join("");
  var b = document.getElementById("upBar"); b.parentNode.insertBefore(d, b.nextSibling);
}
function shipNote(){
  document.querySelectorAll(".upship").forEach(function(x){ x.remove(); });
  if (!LAST || !LAST.shipInfo) return;
  var inp = document.getElementById("boxCargoTotal"); if (!inp) return;
  var host = inp.closest(".card"); if (!host) return;
  var d = document.createElement("div"); d.className = "upship";
  d.innerHTML = ic("truck") + " <b>" + (LAST.mode === "oversize" ? "Крупногабарит" : "Сборный груз") + "</b> · " + LAST.shipInfo.note
    + " = <b>" + F(Money.toK(LAST.shipInfo.amount, LAST.shipInfo.cur, LAST.r)) + " ₽</b>";
  host.appendChild(d);
}
function matchFilter(x){
  if (UI.filter === "all") return true;
  if (UI.filter === "noweight") return !x.defect && x.w <= 0;
  if (UI.filter === "noprice") return !x.defect && x.priceK <= 0;
  if (UI.filter === "defect") return x.defect;
  if (UI.filter === "loss") return !x.defect && x.revK > 0 && x.margK < 0;
  return true;
}
function renderLives(){
  if (!LAST) return;
  var cards = document.querySelectorAll(".track-card");
  LAST.tracks.forEach(function(tr, ti){
    var card = cards[ti]; if (!card) return;
    var nodes = card.querySelectorAll(".item-card");
    tr.items.forEach(function(x, ii){
      var node = nodes[ii]; if (!node) return;
      var live = node.querySelector(".item-live");
      if (!live){ live = document.createElement("div"); live.className = "item-live"; node.appendChild(live); }
      var per = node.querySelector(".itemCostPer"); if (per) per.value = x.perK ? (x.perK / 100).toFixed(2) : "";
      node.style.display = matchFilter(x) ? "" : "none";
      if (x.defect){ live.innerHTML = "<div class='live-main'><span style='color:var(--danger);font-weight:600'>" + ic("alert") + " Брак — " + (LAST.defectMode === "spread" ? "убыток распределён" : "исключён") + "</span></div>"; return; }
      var parts = LAST.rows.filter(function(r){ return x.parts[r.id] > 0; }).map(function(r){ return "<p>· " + r.name + ": " + F(x.parts[r.id]) + " ₽</p>"; }).join("");
      var formula = (x.priceK / 100).toFixed(2) + " товар + " + ((x.dK + x.chinaK) / 100).toFixed(2) + " доставка + " + (x.cmK / 100).toFixed(2) + " комиссия = " + (x.totalK / 100).toFixed(2) + " ₽" + (x.q > 1 ? " ÷ " + x.q + " = " + (x.perK / 100).toFixed(2) + " ₽/шт" : "");
      live.innerHTML = "<div class='live-main' onclick=\"this.nextElementSibling.classList.toggle('show')\">"
        + "<span class='live-total'>" + ic("coins") + " " + F(x.totalK) + " ₽</span>"
        + "<span class='live-del'>" + (x.q > 1 ? (x.perK / 100).toFixed(2) + " ₽/шт " : "") + (x.dK + x.chinaK > 0 ? "· доставка " + F(x.dK + x.chinaK) + " ₽" : "") + "</span>"
        + "<span class='live-arrow' style='color:var(--text3)'>" + ic("chev-d") + "</span></div>"
        + "<div class='live-bd'><p>· " + (x.w > 0 ? x.w + " кг — доля по весу" : "без веса — доля поровну") + "</p><p>· Товар: " + F(x.priceK) + " ₽</p>"
        + (x.chinaK > 0 ? "<p>· Доставка по Китаю: " + F(x.chinaK) + " ₽</p>" : "") + parts
        + (x.cmK > 0 ? "<p>· Комиссия: " + F(x.cmK) + " ₽</p>" : "")
        + "<div class='upformula'>" + formula + "</div></div>"
        + (NN(x.it.targetPrice) > 0 ? "<div class='live-margin' style='color:" + (x.margK >= 0 ? "var(--accent)" : "var(--danger)") + "'>" + ic("trend") + " Маржа " + F(x.margK) + " ₽ · выручка " + F(x.revK) + " ₽</div>" : "");
    });
    var tl = card.querySelector(".track-live");
    if (!tl){ tl = document.createElement("div"); tl.className = "track-live"; card.insertBefore(tl, card.querySelector(".track-minimize")); }
    var lines = ["<div class='tl-break'><span>" + ic("bag") + " Товары трека</span><b>" + F(tr.goodsK) + " ₽</b></div>"];
    if (tr.chinaK) lines.push("<div class='tl-break'><span>" + ic("truck2") + " Доставка по Китаю</span><b>" + F(tr.chinaK) + " ₽</b></div>");
    var shared = LAST.rows.filter(function(r){ return tr.rowParts[r.id] > 0; });
    if (shared.length){
      lines.push("<div class='tl-break' style='border-top:1px dashed var(--border);padding-top:4px;margin-top:4px'><span>" + ic("wallet") + " Общие расходы — доля трека</span><b>" + F(shared.reduce(function(a, r){ return a + tr.rowParts[r.id]; }, 0)) + " ₽</b></div>");
      shared.forEach(function(r){ lines.push("<div class='tl-break sub2'><span>· " + r.name + " (" + r.label + ")</span><b>" + F(tr.rowParts[r.id]) + " ₽</b></div>"); });
    }
    if (tr.commK) lines.push("<div class='tl-break'><span>" + ic("percent") + " Комиссия</span><b>" + F(tr.commK) + " ₽</b></div>");
    var note = "Вес трека " + tr.eff.toFixed(2) + " кг (упаковка " + tr.pack.toFixed(2) + " / товары " + tr.W.toFixed(2) + ")";
    if (tr.on && tr.vol > 0) note += "<br>Объём " + tr.vol.toFixed(3) + " м³ · плотность " + tr.dens.toFixed(1) + " кг/м³ · порог " + LAST.thr + (LAST.mode === "oversize" ? (tr.dens < LAST.thr ? " → по объёму" : " → по весу") : " · норматив " + LAST.norm + " кг/м³");
    tl.innerHTML = "<div class='tl-lines'>" + lines.join("") + "<p class='hint' style='margin-top:6px'>" + note + "</p></div><div class='tl-subtotal'><span>Подитог по треку</span><span>" + F(tr.subK) + " ₽</span></div>";
    card.classList.toggle("track-hide", UI.filter !== "all" && !tr.items.some(matchFilter));
  });
}
function sumRow(label, k){ return "<div class='sum-row'><span class='sum-label'>" + label + "</span><b class='sum-val' data-rub='" + (k / 100) + "'>" + F(k) + " ₽</b>" + curSel() + "</div>"; }
var curSel = function(){ return "<select onchange='switchSumCur(this)'><option value='RUB'>₽</option><option value='CNY'>¥</option><option value='USD'>$</option><option value='USDT'>₮</option></select>"; };
function switchSumCur(sel){
  var val = sel.parentElement.querySelector(".sum-val"), rub = NN(val.dataset.rub), cur = sel.value, r = getBoxRates();
  var out = rub, sym = "₽";
  if (cur === "CNY"){ out = r.cny ? rub / r.cny : 0; sym = "¥"; }
  if (cur === "USD"){ out = r.usd ? rub / r.usd : 0; sym = "$"; }
  if (cur === "USDT"){ out = r.usdt ? rub / r.usdt : 0; sym = "₮"; }
  val.textContent = formatNum(out) + " " + sym;
}
function toggleCargoSummary(){ var e = document.getElementById("cargoSummarySub"); if (e) e.classList.toggle("opt-hidden"); }
function renderSummary(){
  var c = LAST, res = document.getElementById("results"); if (!res) return;
  var rows = [];
  if (c.goodsK > 0) rows.push(sumRow(ic("bag") + " Стоимость товаров", c.goodsK));
  var subRows = [];
  if (c.rows[0] && c.rows[0].sub){ var s = c.rows[0].sub;
    if (s.del > 0) subRows.push(sumRow("Доставка", s.del));
    if (s.pack > 0) subRows.push(sumRow("Упаковка (мешок, уголки, коробка, обрешётка)", s.pack));
    if (s.ins > 0) subRows.push(sumRow("Страховка", s.ins));
    if (s.trans > 0) subRows.push(sumRow("Перевалка", s.trans));
    if (s.other > 0) subRows.push(sumRow("Другое", s.other)); }
  var canOpen = subRows.length > 0;
  if (c.cargoLineK === undefined) c.cargoLineK = (c.rows[0] || {}).k || 0;
  if (c.cargoLineK > 0 || canOpen){
    rows.push("<div class='sum-row'><span class='sum-label'" + (canOpen ? " style='cursor:pointer' onclick='toggleCargoSummary()'" : "") + ">" + ic("truck") + " Доставка карго" + (canOpen ? " " + ic("chev-d") : "") + (c.prelim ? " <span style='font-size:10px;color:var(--text3)'>(по тарифу)</span>" : "") + "</span><b class='sum-val' data-rub='" + (c.cargoLineK / 100) + "'>" + F(c.cargoLineK) + " ₽</b>" + curSel() + "</div>");
    if (canOpen) rows.push("<div id='cargoSummarySub' class='opt-hidden' style='padding-left:14px;border-left:2px solid var(--border);margin:4px 0 4px 6px'>" + subRows.join("") + "</div>");
  }
  if (c.chinaK > 0) rows.push(sumRow(ic("truck2") + " Доставка по Китаю", c.chinaK));
  c.rows.slice(1).forEach(function(r){ rows.push(sumRow(ic(r.icon) + " " + r.name, r.k)); });
  rows.push(sumRow(ic("wallet") + " Общая сумма затрат", c.totalK));
  var html = "<div class='result-box' style='margin-top:12px'>";
  var bad = c.problems.filter(function(p){ return p.lvl === "bad"; });
  if (bad.length) html += "<div id='exZero' class='prelim-notice danger'>" + ic("alert") + "<div><b>Расчёт неполный.</b> " + bad.map(function(p){ return p.text; }).join("; ") + ". Итог занижен, пока не исправишь.</div></div>";
  if (c.prelim && c.shipInfo) html += "<div class='prelim-notice'>" + ic("info") + "<div><b>Предварительно по тарифу:</b> " + c.shipInfo.note + " = " + F(c.cargoLineK) + " ₽.</div></div>";
  if (c.defectMode === "separate" && c.defectK > 0) html += "<div id='exLoss' class='prelim-notice danger'>" + ic("alert") + "<div>Потери по браку: <b>" + F(c.defectK) + " ₽</b> — оплачены, но в итог не входят.</div></div>";
  html += "<div class='result-item total-box'><div class='result-info'><h3>" + ic("coins") + " Общая стоимость</h3>"
    + "<p class='result-total' style='font-size:22px'>" + F(c.totalK) + " ₽</p>" + rows.join("")
    + "<div class='summary-row'><div class='summary-block ok'><div class='num'>" + c.effSum.toFixed(2) + " кг</div><div class='lbl'>" + ic("scale") + " Вес</div></div>"
    + (c.volSum + c.boxVol > 0 ? "<div class='summary-block ok'><div class='num'>" + (c.volSum + c.boxVol).toFixed(3) + " м³</div><div class='lbl'>" + ic("box") + " Объём</div></div>" : "")
    + "<div class='summary-block ok'><div class='num'>" + c.pieces + "</div><div class='lbl'>" + ic("bag") + " Штук</div></div>"
    + (c.revenueK > 0 ? "<div class='summary-block " + (c.marginK >= 0 ? "ok" : "warn") + "'><div class='num'>" + F(c.marginK) + " ₽</div><div class='lbl'>" + ic("trend") + " Маржа</div></div>" : "")
    + "</div><p class='summary-hint'>Сумма треков сходится с итогом до копейки: " + (c.sumCheck ? "да ✓" : "нет ✗") + ". Режим: " + (c.mode === "oversize" ? "крупногабарит" : "сборный") + ", норматив " + c.norm + " кг/м³, порог " + c.thr + " кг/м³.</p>"
    + "<div style='display:flex;gap:5px;margin-top:10px;flex-wrap:wrap'>"
    + "<button class='btn-secondary btn-small' onclick='copyResults()'>" + ic("clip") + " Текст</button>"
    + "<button class='btn-info btn-small' onclick='exportPDF()'>" + ic("file") + " PDF</button>"
    + "<button class='btn-secondary btn-small' onclick='exportExcel()'>" + ic("table") + " Excel</button>"
    + "<button class='btn-secondary btn-small' onclick='saveToHistory()'>" + ic("save") + " В историю</button>"
    + "</div></div></div></div></div>";
  res.innerHTML = html;
  res.querySelectorAll(".sum-row").forEach(function(row){
    var lb = row.querySelector(".sum-label"); if (!lb) return;
    Object.keys(LEG).forEach(function(name){ if (lb.textContent.indexOf(name) >= 0){ var v = row.querySelector(".sum-val"); if (v) v.style.color = LEG[name]; } });
  });
}
document.addEventListener("click", function(e){
  var t = e.target.closest("[data-up]"); if (!t) return;
  var a = t.dataset.up;
  if (a === "problems"){ UI.problemsOpen = !UI.problemsOpen; problemsPanel(); measureBar(); }
  if (a === "filter"){ UI.filter = t.dataset.f; bar(); renderLives(); }
  if (a === "tests") tests();
  if (a === "print") printDoc();
  if (a === "fix"){
    var p = LAST.problems[+t.dataset.i]; if (!p) return;
    if (p.field){ var f = document.getElementById(p.field); if (f){ f.scrollIntoView({ behavior: "smooth", block: "center" }); f.focus(); } }
  }
  if (a === "jump") return;
});
document.addEventListener("change", function(e){
  if (e.target.dataset && e.target.dataset.up === "jump" && e.target.value){
    var c = document.querySelector('.track-card[data-track-id="' + e.target.value + '"]');
    if (c) c.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

/* ---------- печать A4 ---------- */
function printDoc(){
  var c = LAST, b = c.b;
  var h = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>" + (b.name || "") + "</title><style>@page{size:A4;margin:14mm}body{font:12px/1.5 Arial;color:#000}h1{font-size:18px;margin:0 0 4px}h2{font-size:13px;margin:14px 0 4px;page-break-after:avoid}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border-bottom:1px solid #ccc;padding:4px 6px;text-align:left}td.n,th.n{text-align:right}.tr{page-break-inside:avoid}.tot{font-size:20px;font-weight:bold;margin:8px 0}</style></head><body>"
    + "<h1>" + (b.name || "Коробка") + "</h1><div>Ячейка " + (b.cellCode || "—") + " · " + (b.date || "") + (b.arrival ? " → " + b.arrival : "") + " · режим " + (c.mode === "oversize" ? "крупногабарит" : "сборный") + "</div>"
    + "<div class='tot'>" + F(c.totalK) + " ₽</div><div>Товары " + F(c.goodsK) + " ₽ · вес " + c.effSum.toFixed(2) + " кг · " + c.pieces + " шт</div>";
  c.tracks.forEach(function(tr){
    h += "<div class='tr'><h2>Трек " + (tr.t.trackCode || "без номера") + " — " + F(tr.subK) + " ₽</h2><table><tr><th>Товар</th><th class=n>Кол-во</th><th class=n>Товар ₽</th><th class=n>Доставка ₽</th><th class=n>Себест. ₽</th><th class=n>₽/шт</th></tr>";
    tr.items.forEach(function(x){ h += "<tr" + (x.defect ? " style='opacity:.5'" : "") + "><td>" + (x.it.name || "Без названия") + (x.defect ? " · брак" : "") + "</td><td class=n>" + x.q + "</td><td class=n>" + F(x.priceK) + "</td><td class=n>" + F(x.dK + x.chinaK) + "</td><td class=n><b>" + F(x.totalK) + "</b></td><td class=n>" + (x.perK ? (x.perK / 100).toFixed(2) : "—") + "</td></tr>"; });
    h += "</table></div>";
  });
  h += "<h2>Итого</h2><table>";
  c.rows.forEach(function(r){ h += "<tr><td>" + r.name + "</td><td class=n>" + F(r.k) + " ₽</td></tr>"; });
  if (c.chinaK) h += "<tr><td>Доставка по Китаю</td><td class=n>" + F(c.chinaK) + " ₽</td></tr>";
  h += "<tr><td><b>ВСЕГО</b></td><td class=n><b>" + F(c.totalK) + " ₽</b></td></tr></table></body></html>";
  var w = window.open("", "_blank"); if (!w){ toast("Разреши всплывающие окна"); return; }
  w.document.write(h); w.document.close(); setTimeout(function(){ w.print(); }, 350);
}

/* ---------- тесты ---------- */
function tests(){
  var T = [], ok = function(name, cond){ T.push([name, !!cond]); };
  ok("Копейки: 0.1+0.2 === 0.30", Money.K(0.1) + Money.K(0.2) === 30);
  ok("Распределение сохраняет сумму", Money.allocate(1000, [1,2,3]).reduce(function(a,b){return a+b;},0) === 1000);
  ok("Остаток отдан корректно", Money.allocate(10, [1,1,1]).join() === "4,3,3");
  var list = [{ w: 4, q: 2, priceK: 100000 }, { w: 0, q: 1, priceK: 50000 }];
  var sh = Money.allocate(1050000, Money.weightsFor("weight", list, {}));
  ok("Гибрид: вес + поровну", sh[0] === 700000 && sh[1] === 350000);
  ok("Все без веса — поровну", Money.allocate(900, Money.weightsFor("weight", [{w:0,q:1},{w:0,q:2}], {})).join() === "300,600");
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
  ok("Ступенчатый тариф", Money.tierPrice([{upTo:10,price:5},{upTo:30,price:4},{upTo:0,price:3}], 25) === 4);
  ok("Комиссия на товары+доставку", Money.commission("goods_delivery", 100000, 50000, 10, 0, 0) === 15000);
  ok("Минимальная комиссия", Money.commission("goods", 1000, 0, 1, 0, 50) === 5000);
  ok("Курс ноль не создаёт денег", Money.toK(100, "USD", { usd: 0 }) === 0);
  if (LAST) ok("Сумма треков === итог коробки", LAST.sumCheck);
  var pass = T.filter(function(t){ return t[1]; }).length;
  var d = document.createElement("div"); d.id = "upTests";
  d.innerHTML = "<div class='box'><h3 style='margin:0 0 10px;color:var(--accent)'>" + ic("check") + " Тесты: " + pass + " / " + T.length + "</h3>"
    + T.map(function(t){ return "<div class='t " + (t[1] ? "ok" : "no") + "'>" + ic(t[1] ? "check" : "alert") + "<span>" + t[0] + "</span></div>"; }).join("")
    + "<button class='btn-secondary block' style='margin-top:12px' onclick=\"this.closest('#upTests').remove()\">Закрыть</button></div>";
  d.onclick = function(e){ if (e.target === d) d.remove(); };
  document.body.appendChild(d);
}

/* ---------- история ---------- */
function saveToHistory(){
  var d = window._lastCalcData; if (!d) return;
  var name = prompt("Название:", d.boxName); if (!name) return;
  var h = load(K.history, []); h.unshift({ id: Date.now(), name: name, date: new Date().toISOString(), data: d });
  save(K.history, h); toast("Сохранено в историю");
}
function renderHistory(){
  var h = load(K.history, []), list = document.getElementById("historyList"); if (!list) return;
  if (!h.length){ list.innerHTML = "<div class='empty-state'>" + ic("clock").replace('class="ic"', 'class="ic big"') + "<p>История пуста</p></div>"; return; }
  list.innerHTML = h.map(function(x){ return "<div class='card' style='cursor:pointer' onclick='viewHistory(" + x.id + ")'><div style='display:flex;justify-content:space-between'><div><div style='font-weight:600'>" + x.name + "</div><div style='font-size:11px;color:var(--text3)'>" + new Date(x.date).toLocaleDateString("ru-RU") + "</div></div><div style='font-size:14px;font-weight:700;color:var(--accent)'>" + formatNum(x.data.totals.rub) + " ₽</div></div><button class='btn-tiny btn-danger' onclick='event.stopPropagation();deleteHistory(" + x.id + ")' style='margin-top:5px'>" + ic("trash") + "</button></div>"; }).join("");
}
function viewHistory(id){
  var x = load(K.history, []).find(function(y){ return y.id === id; }); if (!x) return;
  window._lastCalcData = x.data;
  document.getElementById("historyViewContent").innerHTML = "<div class='modal-head'><h2>" + ic("clock") + " " + x.name + "</h2><button class='modal-close' onclick='closeHistoryView()'>" + ic("x") + "</button></div><div class='result-box'>" + sumRow(ic("wallet") + " Общая сумма затрат", Math.round(x.data.totals.rub * 100)) + "</div>";
  document.getElementById("historyViewModal").classList.add("active");
}
function closeHistoryView(){ document.getElementById("historyViewModal").classList.remove("active"); }
function deleteHistory(id){ if (!confirm("Удалить запись?")) return; preSnap(); save(K.history, load(K.history, []).filter(function(x){ return x.id !== id; })); renderHistory(); }

/* ---------- старт ---------- */
(function boot(){
  function go(){ scrollBtns(); homeTitle(); initCurrency(); if (currentBoxId) setTimeout(recalc, 40); }
  if (document.readyState !== "loading") go(); else document.addEventListener("DOMContentLoaded", go);
  window.addEventListener("resize", measureBar);
})();
/* ===== универсальный рендер записи (история и совместимость проверок) ===== */
function renderSummaryHTML(d, isHistory){
  if (!d || !d.totals) return "";
  var rub = Math.round((d.totals.rub || 0) * 100);
  var bd = d.boxDelivery || {};
  var rows = [];
  if ((d.goodsRub || 0) > 0) rows.push(sumRow(ic("bag") + " Стоимость товаров", Math.round(d.goodsRub * 100)));
  if ((d.cargoLine || 0) > 0) rows.push(sumRow(ic("truck") + " Доставка карго", Math.round(d.cargoLine * 100)));
  if ((d.chinaRub || 0) > 0) rows.push(sumRow(ic("truck2") + " Доставка по Китаю", Math.round(d.chinaRub * 100)));
  if ((bd.tk || 0) > 0) rows.push(sumRow(ic("truck2") + " Доставка ТК", Math.round(bd.tk * 100)));
  if ((bd.extra || 0) > 0) rows.push(sumRow(ic("clip") + " Прочее", Math.round(bd.extra * 100)));
  rows.push(sumRow(ic("wallet") + " Общая сумма затрат", rub));
  return "<div class='result-box'><div class='result-item total-box'><div class='result-info'>"
    + "<h3>" + ic("coins") + " " + (isHistory ? "Запись истории" : "Общая стоимость") + (d.boxName ? ": " + d.boxName : "") + "</h3>"
    + "<p class='result-total' style='font-size:22px'>" + F(rub) + " ₽</p>" + rows.join("")
    + "<div class='summary-row'><div class='summary-block ok'><div class='num'>" + Number(d.boxWeight || 0).toFixed(2) + " кг</div><div class='lbl'>" + ic("scale") + " Вес</div></div>"
    + ((d.boxVolume || 0) > 0 ? "<div class='summary-block ok'><div class='num'>" + Number(d.boxVolume).toFixed(3) + " м³</div><div class='lbl'>" + ic("box") + " Объём</div></div>" : "")
    + "<div class='summary-block ok'><div class='num'>" + (d.countedItems || 0) + "</div><div class='lbl'>" + ic("bag") + " Штук</div></div></div>"
    + "<p class='summary-hint'>Дата: " + (d.boxDate || "—") + " · ячейка " + (d.cellCode || "—") + " · комиссия " + (d.commissionEff || 0) + "%.</p>"
    + "</div></div></div>";
}
function viewHistory(id){
  var x = load(K.history, []).find(function(y){ return y.id === id; }); if (!x) return;
  window._lastCalcData = x.data;
  document.getElementById("historyViewContent").innerHTML =
    "<div class='modal-head'><h2>" + ic("clock") + " " + x.name + "</h2><button class='modal-close' onclick='closeHistoryView()'>" + ic("x") + "</button></div>"
    + renderSummaryHTML(x.data, true);
  document.getElementById("historyViewModal").classList.add("active");
}
/* одна кнопка фото: на телефоне открывает выбор «камера или галерея» */
function fixPhotos(){
  document.querySelectorAll(".photos-gallery").forEach(function(g){
    var cam = g.querySelector(".add-camera-btn"), camIn = g.querySelector(".cam-input");
    if (cam) cam.remove();
    if (camIn) camIn.remove();
    var gal = g.querySelector(".add-photo-btn"), galIn = g.querySelector(".photo-input");
    if (gal && !gal.dataset.fixed){
      gal.dataset.fixed = "1";
      gal.title = "Фото: камера или галерея";
      gal.innerHTML = ic("camera");
    }
    if (galIn){ galIn.removeAttribute("capture"); galIn.setAttribute("accept", "image/*"); }
  });
}
wrap("addItem", function(){ setTimeout(fixPhotos, 10); });
wrap("addTrack", function(){ setTimeout(fixPhotos, 10); });
wrap("openBox", function(){ setTimeout(fixPhotos, 30); });

/* ===== история: защита от битого формата ===== */
function histArr(){
  var h = load(K.history, null);
  if (Array.isArray(h)) return h;
  if (h && typeof h === "object") save("cargo_history_broken", h);
  save(K.history, []);
  return [];
}
function saveToHistory(){
  var d = window._lastCalcData; if (!d) return;
  var name = prompt("Название:", d.boxName); if (!name) return;
  var h = histArr();
  h.unshift({ id: Date.now(), name: name, date: new Date().toISOString(), data: d });
  save(K.history, h);
  toast("Сохранено в историю");
}
function renderHistory(){
  var h = histArr(), list = document.getElementById("historyList"); if (!list) return;
  if (!h.length){ list.innerHTML = "<div class='empty-state'>" + ic("clock").replace('class="ic"', 'class="ic big"') + "<p>История пуста</p></div>"; return; }
  list.innerHTML = h.map(function (x){ return "<div class='card' style='cursor:pointer' onclick='viewHistory(" + x.id + ")'><div style='display:flex;justify-content:space-between'><div><div style='font-weight:600'>" + x.name + "</div><div style='font-size:11px;color:var(--text3)'>" + new Date(x.date).toLocaleDateString("ru-RU") + "</div></div><div style='font-size:14px;font-weight:700;color:var(--accent)'>" + formatNum(x.data.totals.rub) + " ₽</div></div><button class='btn-tiny btn-danger' onclick='event.stopPropagation();deleteHistory(" + x.id + ")' style='margin-top:5px'>" + ic("trash") + "</button></div>"; }).join("");
}
function viewHistory(id){
  var x = histArr().find(function (y){ return y.id === id; }); if (!x) return;
  window._lastCalcData = x.data;
  document.getElementById("historyViewContent").innerHTML =
    "<div class='modal-head'><h2>" + ic("clock") + " " + x.name + "</h2><button class='modal-close' onclick='closeHistoryView()'>" + ic("x") + "</button></div>"
    + renderSummaryHTML(x.data, true);
  document.getElementById("historyViewModal").classList.add("active");
}
function deleteHistory(id){
  if (!confirm("Удалить запись?")) return;
  preSnap();
  save(K.history, histArr().filter(function (x){ return x.id !== id; }));
  renderHistory();
}

/* ===== перетаскивание треков: плашка в руке + линия-индикатор ===== */
function moveTrackCard(card, dir){
  var list = card.parentElement;
  var sib = dir < 0 ? card.previousElementSibling : card.nextElementSibling;
  if (!sib || !sib.classList.contains("track-card")) return;
  if (dir < 0) list.insertBefore(card, sib); else list.insertBefore(sib, card);
  syncTrackOrder();
}
function syncTrackOrder(){
  var box = getCurrentBox(); if (!box) return;
  var order = [];
  document.querySelectorAll("#tracksList .track-card").forEach(function (c){ order.push(String(c.dataset.trackId)); });
  box.tracks.sort(function (a, b){ return order.indexOf(String(a.id)) - order.indexOf(String(b.id)); });
  saveCurrentBox(); scheduleRecalc();
  toast("Порядок треков сохранён");
}
(function () {
  var dragEl = null, ghost = null, line = null, offX = 24, offY = 24;
  function place(e){ if (!ghost) return; ghost.style.left = (e.clientX - offX) + "px"; ghost.style.top = (e.clientY - offY) + "px"; }
  function start(e, card){
    dragEl = card;
    var codeEl = card.querySelector(".trackCode");
    var code = codeEl && codeEl.value ? codeEl.value : (card.querySelector(".track-title-text") || {}).textContent || "Трек";
    ghost = document.createElement("div");
    ghost.className = "drag-ghost";
    ghost.innerHTML = ic("grip") + "<span>" + String(code).trim() + "</span>";
    document.body.appendChild(ghost);
    place(e);
    line = document.createElement("div"); line.className = "drop-line";
    card.classList.add("drag-slot");
  }
  function end(){
    if (!dragEl) return;
    dragEl.classList.remove("drag-slot");
    if (line && line.parentNode) line.parentNode.insertBefore(dragEl, line);
    if (line){ line.remove(); line = null; }
    if (ghost){ ghost.remove(); ghost = null; }
    var el = dragEl; dragEl = null;
    syncTrackOrder();
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  document.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    var zone = e.target.closest(".drag-handle, .track-title");
    if (!zone) return;
    if (e.target.closest("button, input, select, textarea, a, .dd-wrap")) return;
    var card = zone.closest(".track-card"); if (!card) return;
    start(e, card);
  });
  window.addEventListener("pointermove", function (e) {
    if (!dragEl) return;
    place(e);
    var under = document.elementFromPoint(e.clientX, e.clientY);
    var over = under && under.closest ? under.closest(".track-card") : null;
    if (over === dragEl) over = null;
    var listEl = document.getElementById("tracksList");
    if (over) {
      var r = over.getBoundingClientRect();
      var before = e.clientY < r.top + r.height / 2;
      over.parentElement.insertBefore(line, before ? over : over.nextSibling);
    } else if (listEl && line && !listEl.contains(line)) {
      listEl.appendChild(line);
    }
  });
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
})();
function decorateTracks(){
  document.querySelectorAll(".track-card").forEach(function (card) {
    var hd = card.querySelector(".track-head");
    if (hd && !hd.querySelector(".drag-handle")) {
      var h = document.createElement("span");
      h.className = "drag-handle"; h.title = "Зажми и перетащи";
      h.innerHTML = ic("grip");
      hd.insertBefore(h, hd.firstChild);
    }
    var acts = card.querySelector(".track-head-actions");
    if (acts && !acts.querySelector(".mv-pair")) {
      var pair = document.createElement("span");
      pair.className = "mv-pair";
      pair.innerHTML = '<button class="mv-up" title="Выше">' + ic("cu") + '</button><button class="mv-dn" title="Ниже">' + ic("cd") + '</button>';
      pair.querySelector(".mv-up").onclick = function () { moveTrackCard(card, -1); };
      pair.querySelector(".mv-dn").onclick = function () { moveTrackCard(card, 1); };
      acts.insertBefore(pair, acts.firstChild);
    }
  });
}
wrap("addTrack", function () { setTimeout(decorateTracks, 20); });
wrap("openBox", function () { setTimeout(decorateTracks, 40); });

/* ===== индикатор «Сохранено ✓» всегда вверху справа ===== */
function flashSaved(){
  var c = document.getElementById("saveChip");
  if (!c) {
    c = document.createElement("div"); c.id = "saveChip";
    c.innerHTML = ic("check") + "<span>Сохранено</span>";
    document.body.appendChild(c);
  }
  c.classList.add("on");
  clearTimeout(c._t);
  c._t = setTimeout(function () { c.classList.remove("on"); }, 1500);
}
wrap("saveCurrentBox", function () { flashSaved(); });

/* ===== фото: одна кнопка + шторка «камера / галерея», одинаково на всех устройствах ===== */
function closePhotoSheet(){ var s = document.getElementById("photoSheet"); if (s) s.remove(); }
function photoInput(capture, multiple){
  var i = document.createElement("input");
  i.type = "file"; i.accept = "image/*";
  if (capture) i.setAttribute("capture", "environment");
  if (multiple) i.multiple = true;
  i.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
  document.body.appendChild(i);
  return i;
}
function addPhotosToGallery(g, files){
  var list = Array.prototype.slice.call(files || []);
  if (!list.length) return;
  var anchor = g.querySelector("[data-photo-add]");
  var left = list.length;
  list.forEach(function (f) {
    var done = function (src) {
      var holder = document.createElement("div");
      holder.innerHTML = (typeof photoThumbHTML === "function")
        ? photoThumbHTML(src)
        : '<div class="photo-thumb"><img src="' + src + '"><div class="del-photo" onclick="removePhoto(this)">' + ic("x") + '</div></div>';
      var th = holder.firstElementChild;
      if (anchor) g.insertBefore(th, anchor); else g.appendChild(th);
      if (--left === 0) {
        if (typeof saveCurrentBox === "function") saveCurrentBox();
        if (typeof scheduleRecalc === "function") scheduleRecalc();
        toast("Фото добавлено: " + list.length);
      }
    };
    if (typeof compressImage === "function") compressImage(f, done);
    else { var r = new FileReader(); r.onload = function (e) { done(e.target.result); }; r.readAsDataURL(f); }
  });
}
function openPhotoSheet(g){
  closePhotoSheet();
  var sh = document.createElement("div"); sh.id = "photoSheet";
  sh.innerHTML = '<div class="ps-back" data-ps="cancel"></div>'
    + '<div class="ps-panel" role="dialog" aria-label="Источник фото">'
    + '<div class="ps-title">' + ic("cam") + ' Добавить фото товара</div>'
    + '<button type="button" class="ps-btn ps-cam" data-ps="cam">' + ic("cam") + '<span>Сфотографировать</span></button>'
    + '<button type="button" class="ps-btn" data-ps="gal">' + ic("img") + '<span>Выбрать из галереи</span></button>'
    + '<button type="button" class="ps-btn ps-cancel" data-ps="cancel">Отмена</button></div>';
  document.body.appendChild(sh);
  requestAnimationFrame(function () { sh.classList.add("on"); });
  sh.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ps]"); if (!b) return;
    var v = b.dataset.ps;
    closePhotoSheet();
    if (v === "cancel") return;
    var inp = photoInput(v === "cam", v === "gal");
    inp.addEventListener("change", function () {
      addPhotosToGallery(g, inp.files);
      setTimeout(function () { inp.remove(); }, 0);
    });
    inp.click();
  });
}
function ensurePhotoBtn(g){
  var cam = g.querySelector(".add-camera-btn"); if (cam) cam.remove();
  var camIn = g.querySelector(".cam-input"); if (camIn) camIn.remove();
  var galIn = g.querySelector(".photo-input"); if (galIn) galIn.remove();
  var btn = g.querySelector("[data-photo-add]") || g.querySelector(".add-photo-btn");
  if (!btn) { btn = document.createElement("div"); g.appendChild(btn); }
  btn.className = "add-photo-btn";
  btn.setAttribute("data-photo-add", "1");
  btn.setAttribute("role", "button");
  btn.setAttribute("tabindex", "0");
  btn.removeAttribute("onclick");
  btn.onclick = null;
  btn.title = "Добавить фото: камера или галерея";
  btn.innerHTML = ic("cam");
}
function fixPhotos(){ document.querySelectorAll(".photos-gallery").forEach(ensurePhotoBtn); }
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-photo-add]");
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  var g = b.closest(".photos-gallery"); if (g) openPhotoSheet(g);
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") { closePhotoSheet(); return; }
  if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("[data-photo-add]")) {
    e.preventDefault();
    var g = e.target.closest(".photos-gallery"); if (g) openPhotoSheet(g);
  }
});
wrap("addItem", function () { setTimeout(fixPhotos, 0); });
wrap("addTrack", function () { setTimeout(fixPhotos, 0); });
wrap("openBox", function () { setTimeout(fixPhotos, 0); });
setTimeout(fixPhotos, 60);
/* ===== фиксация курса убрана: её роль выполняет «Свой курс ¥» ===== */
(function () {
  function migrateLocks() {
    var boxes = load(K.boxes, []);
    if (!Array.isArray(boxes)) return;
    var extStore = load("cargo_ext_v1", {}) || {};
    var changed = false;
    boxes.forEach(function (b) {
      var e = extStore[b.id] || {};
      var locked = e.locked || {};
      if (!Object.keys(locked).length) return;
      (b.tracks || []).forEach(function (t) {
        (t.items || []).forEach(function (it) {
          if (!locked[it.name] && !locked[it.id]) return;
          var cny = parseFloat(it.priceCNY) || 0;
          var rub = parseFloat(it.priceRUB) || 0;
          if (!it.customRate && cny > 0 && rub > 0) {
            it.customRate = String(Math.round(rub / cny * 10000) / 10000);
            changed = true;
          }
        });
      });
      delete e.locked;
      extStore[b.id] = e;
    });
    save("cargo_ext_v1", extStore);
    if (changed) save(K.boxes, boxes);
  }
  if (!localStorage.getItem("cargo_lock_migrated")) {
    migrateLocks();
    localStorage.setItem("cargo_lock_migrated", "1");
    if (typeof currentBoxId !== "undefined" && currentBoxId && typeof scheduleRecalc === "function") scheduleRecalc();
  }
  wrap("itemMenu", function (btn) {
    var dd = btn.parentElement.querySelector(".dropdown");
    if (!dd) return;
    var b = dd.querySelector('[data-ex="lock"]');
    if (b) b.remove();
  });
})();
