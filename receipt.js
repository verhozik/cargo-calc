/* receipt.js — приёмка коробки: сверка мест, статусы треков и товаров, акт. Данные меняет только по кнопке. */
(function () {
  "use strict";
  var RKEY = "cargo_receipt_v1";
  var OPEN = false, BOX = null;
  var st = document.createElement("style");
  st.textContent = ""
    + "#rc-launch{position:fixed;left:12px;bottom:112px;z-index:97;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:3px;border:1px solid rgba(0,0,0,.2);background:linear-gradient(150deg,#3F6B4C,#5C8F6A);color:#fff;font:700 12px/1 -apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;box-shadow:0 5px 16px rgba(20,18,12,.3)}"
    + "#rc-root{position:fixed;inset:0;z-index:210;display:none;flex-direction:column;background:#F3F1EA;color:#26251F;font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif}"
    + "#rc-root.on{display:flex}"
    + "#rc-root *{box-sizing:border-box}"
    + ".rc-i{width:1.05em;height:1.05em;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.18em;flex:none}"
    + ".rc-hd{display:flex;align-items:center;gap:10px;padding:11px 14px;background:#FBFAF6;border-bottom:1px solid #E2DDCF;flex-wrap:wrap}"
    + ".rc-hd h2{margin:0;font-size:16px;color:#3F6B4C;display:flex;align-items:center;gap:8px;flex:1;min-width:0}"
    + ".rc-hd select{width:auto;max-width:260px;padding:7px 26px 7px 9px;font-size:13px;margin:0;border:1px solid #E2DDCF;border-radius:3px;background:#fff}"
    + ".rc-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid transparent;border-radius:3px;font:600 12.5px/1 inherit;cursor:pointer;background:#EDEAE0;color:#3A382F}"
    + ".rc-btn.go{background:linear-gradient(150deg,#3F6B4C,#5C8F6A);color:#fff}"
    + ".rc-btn.warn{background:linear-gradient(150deg,#C08A2E,#D9A93F);color:#241C08}"
    + ".rc-btn.dgr{background:#B4503C;color:#fff}"
    + ".rc-bd{flex:1;overflow:auto;padding:14px;max-width:1000px;margin:0 auto;width:100%}"
    + ".rc-sum{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}"
    + ".rc-stat{flex:1;min-width:120px;background:#FBFAF6;border:1px solid #E2DDCF;border-left:3px solid #3F6B4C;border-radius:3px;padding:9px 11px}"
    + ".rc-stat b{display:block;font-size:20px;color:#3F6B4C;font-variant-numeric:tabular-nums}"
    + ".rc-stat.warn{border-left-color:#C08A2E}.rc-stat.warn b{color:#8A6114}"
    + ".rc-stat.bad{border-left-color:#B4503C}.rc-stat.bad b{color:#B4503C}"
    + ".rc-stat span{font-size:11px;color:#6B675B}"
    + ".rc-tr{background:#FBFAF6;border:1px solid #E2DDCF;border-radius:3px;margin-bottom:10px;overflow:hidden}"
    + ".rc-tr.bad{border-left:3px solid #B4503C}.rc-tr.warn{border-left:3px solid #C08A2E}.rc-tr.ok{border-left:3px solid #3F6B4C}"
    + ".rc-th{display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer;flex-wrap:wrap}"
    + ".rc-th .code{font-weight:700;font-size:14px;flex:1;min-width:120px}"
    + ".rc-th .exp{font-size:11.5px;color:#6B675B}"
    + ".rc-seg{display:flex;gap:4px;flex-wrap:wrap}"
    + ".rc-seg button{padding:6px 10px;font:600 11.5px/1 inherit;border:1px solid #E2DDCF;border-radius:3px;background:#F6F4EC;color:#6B675B;cursor:pointer}"
    + ".rc-seg button.on{color:#fff;border-color:transparent}"
    + ".rc-seg button[data-s=ok].on{background:#3F6B4C}.rc-seg button[data-s=under].on{background:#C08A2E;color:#241C08}"
    + ".rc-seg button[data-s=dam].on{background:#B4503C}.rc-seg button[data-s=no].on{background:#5A564C}"
    + ".rc-items{border-top:1px dashed #E2DDCF;padding:10px 12px;display:grid;gap:6px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}"
    + ".rc-it{display:flex;align-items:center;gap:8px;background:#F6F4EC;border:1px solid #E2DDCF;border-radius:3px;padding:7px 9px}"
    + ".rc-it .nm{flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + ".rc-it .q{font-size:11px;color:#6B675B;white-space:nowrap}"
    + ".rc-it button{width:26px;height:24px;padding:0;border:1px solid #E2DDCF;border-radius:3px;background:#fff;cursor:pointer;font-size:12px}"
    + ".rc-it button.on{color:#fff;border-color:transparent}"
    + ".rc-it button[data-v=ok].on{background:#3F6B4C}.rc-it button[data-v=defect].on{background:#C08A2E;color:#241C08}.rc-it button[data-v=missing].on{background:#B4503C}"
    + ".rc-note{margin-top:8px}"
    + ".rc-note textarea{width:100%;min-height:44px;padding:7px 9px;font:12.5px inherit;border:1px solid #E2DDCF;border-radius:3px;background:#fff}"
    + ".rc-empty{text-align:center;color:#9C9789;padding:40px 12px}"
    + "@media(max-width:620px){.rc-hd select{max-width:100%}.rc-items{grid-template-columns:1fr}#rc-launch{left:8px;bottom:112px}}";
  document.head.appendChild(st);

  var launch = document.createElement("button");
  launch.id = "rc-launch";
  launch.innerHTML = svg("check") + " Приёмка";
  document.body.appendChild(launch);
  var root = document.createElement("div"); root.id = "rc-root"; document.body.appendChild(root);
  function svg(n){ return '<svg class="rc-i"><use href="#i-' + n + '"/></svg>'; }
  function N(v){ var x = parseFloat(v); return isFinite(x) ? x : 0; }
  function store(){ return load(RKEY, {}) || {}; }
  function saveStore(s){ save(RKEY, s); }
  function rec(boxId){ var s = store(); if (!s[boxId]) s[boxId] = { tracks: {}, items: {} }; return s[boxId]; }

  function boxes(){ var b = load("cargo_boxes", []); return Array.isArray(b) ? b : []; }
  function openUI(){
    OPEN = true;
    if (!BOX || !boxes().find(function (x) { return x.id === BOX; })) BOX = (boxes()[0] || {}).id || null;
    render();
    root.classList.add("on");
    document.body.style.overflow = "hidden";
  }
  function closeUI(){ OPEN = false; root.classList.remove("on"); document.body.style.overflow = ""; }

  function metrics(box){
    var exp = 0, got = 0, bad = 0, no = 0;
    var r = rec(box.id);
    (box.tracks || []).forEach(function (t){
      (t.items || []).forEach(function (i){
        var q = parseInt(i.qty) || 1;
        exp += q;
        var s = (r.items || {})[i.id] || "ok";
        if (s === "ok") got += q; else if (s === "defect") bad += q; else no += q;
      });
    });
    return { exp: exp, got: got, bad: bad, no: no };
  }

  function render(){
    var list = boxes();
    var box = list.find(function (x) { return x.id === BOX; });
    var h = '<div class="rc-hd">' + svg("check") + '<h2>Приёмка</h2>'
      + '<select id="rc-box">' + list.map(function (b){ return '<option value="' + b.id + '"' + (b.id === BOX ? " selected" : "") + '>' + (b.name || "Коробка") + '</option>'; }).join("") + '</select>'
      + '<span style="flex:1"></span>'
      + '<button class="rc-btn warn" id="rc-apply">' + svg("refresh") + ' Применить брак в расчёт</button>'
      + '<button class="rc-btn" id="rc-print">' + svg("print") + ' Акт</button>'
      + '<button class="rc-btn dgr" id="rc-close">' + svg("x") + '</button></div>';
    if (!box){ root.innerHTML = h + '<div class="rc-bd"><div class="rc-empty">Нет коробок для приёмки.</div></div>'; bind(); return; }
    var m = metrics(box), r = rec(box.id);
    var tracksOk = 0, tracksBad = 0;
    (box.tracks || []).forEach(function (t){ var s = (r.tracks || {})[t.id]; var stt = s ? s.status : "ok"; if (stt === "ok") tracksOk++; else tracksBad++; });
    h += '<div class="rc-bd"><div class="rc-sum">'
      + '<div class="rc-stat"><b>' + m.got + ' / ' + m.exp + '</b><span>штук принято / ожидалось</span></div>'
      + '<div class="rc-stat' + (m.bad ? ' warn' : '') + '"><b>' + m.bad + '</b><span>штук с браком</span></div>'
      + '<div class="rc-stat' + (m.no ? ' bad' : '') + '"><b>' + m.no + '</b><span>штук не пришло</span></div>'
      + '<div class="rc-stat"><b>' + tracksOk + ' / ' + ((box.tracks || []).length) + '</b><span>треков без замечаний</span></div>'
      + '</div>';
    (box.tracks || []).forEach(function (t, ti){
      var tr = (r.tracks || {})[t.id] || { status: "ok", note: "" };
      var expP = (t.items || []).reduce(function (a, i){ return a + (parseInt(i.qty) || 1); }, 0);
      var expW = (t.items || []).reduce(function (a, i){ return a + N(i.weightTotal); }, 0);
      h += '<div class="rc-tr ' + (tr.status === "ok" ? "ok" : tr.status === "under" ? "warn" : "bad") + '">'
        + '<div class="rc-th" data-toggle="' + t.id + '"><span class="code">' + svg("box") + ' ' + (t.trackCode || "Трек " + (ti + 1)) + '</span>'
        + '<span class="exp">ожидалось: ' + expP + ' шт · ' + expW.toFixed(2) + ' кг · ' + (t.items || []).length + ' поз.</span>'
        + '<span class="rc-seg">'
        + [["ok", "Принято"], ["under", "Недокомплект"], ["dam", "Повреждено"], ["no", "Не пришло"]].map(function (o){
            return '<button data-s="' + o[0] + '" data-track="' + t.id + '"' + (tr.status === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join("")
        + '</span></div>'
        + '<div class="rc-items" id="rc-items-' + t.id + '" style="display:none">'
        + (t.items || []).map(function (i){
            var s = (r.items || {})[i.id] || "ok";
            return '<div class="rc-it"><span class="nm">' + (i.name || "Без названия") + '</span><span class="q">' + (parseInt(i.qty) || 1) + ' шт</span>'
              + [["ok", "✓"], ["defect", "!"], ["missing", "✕"]].map(function (o){
                  return '<button data-v="' + o[0] + '" data-item="' + i.id + '" title="' + (o[0] === "ok" ? "Принято" : o[0] === "defect" ? "Брак" : "Не пришло") + '"' + (s === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join("")
              + '</div>'; }).join("")
        + '<div class="rc-note" style="grid-column:1/-1"><textarea data-note="' + t.id + '" placeholder="Заметка по треку: состояние упаковки, расхождения…">' + (tr.note || "") + '</textarea></div>'
        + '</div></div>';
    });
    h += '</div>';
    root.innerHTML = h;
    bind();
  }

  function bind(){
    var sel = document.getElementById("rc-box");
    if (sel) sel.onchange = function(){ BOX = N(this.value) || this.value; render(); };
    var cl = document.getElementById("rc-close"); if (cl) cl.onclick = closeUI;
    var ap = document.getElementById("rc-apply"); if (ap) ap.onclick = applyDefects;
    var pr = document.getElementById("rc-print"); if (pr) pr.onclick = printAct;
    root.querySelectorAll("[data-toggle]").forEach(function (el){
      el.onclick = function (e){
        if (e.target.closest("button")) return;
        var items = document.getElementById("rc-items-" + el.dataset.toggle);
        if (items) items.style.display = items.style.display === "none" ? "grid" : "none";
      };
    });
    root.querySelectorAll(".rc-seg button").forEach(function (b){
      b.onclick = function(){
        var s = store(); var r = rec(BOX); if (!r.tracks) r.tracks = {};
        r.tracks[b.dataset.track] = Object.assign({}, r.tracks[b.dataset.track], { status: b.dataset.s });
        s[BOX] = r; saveStore(s); render();
      };
    });
    root.querySelectorAll(".rc-it button").forEach(function (b){
      b.onclick = function(){
        var s = store(); var r = rec(BOX); if (!r.items) r.items = {};
        r.items[b.dataset.item] = b.dataset.v;
        s[BOX] = r; saveStore(s); render();
        var items = b.closest(".rc-items"); if (items) items.style.display = "grid";
      };
    });
    root.querySelectorAll("[data-note]").forEach(function (t){
      t.oninput = function(){
        var s = store(); var r = rec(BOX); if (!r.tracks) r.tracks = {};
        r.tracks[t.dataset.note] = Object.assign({}, r.tracks[t.dataset.note], { note: t.value });
        s[BOX] = r; saveStore(s);
      };
    });
  }

  function applyDefects(){
    var box = boxes().find(function (x) { return x.id === BOX; }); if (!box) return;
    var r = rec(box.id), changed = 0;
    var snap = JSON.stringify(load("cargo_boxes", []));
    (box.tracks || []).forEach(function (t){
      (t.items || []).forEach(function (i){
        var s = (r.items || {})[i.id] || "ok";
        var want = s !== "ok";
        if (!!i.defect !== want){ i.defect = want; changed++; }
      });
    });
    if (!changed){ toastR("Расхождений нет — менять нечего"); return; }
    save("cargo_boxes", box ? load("cargo_boxes", []) : []);
    var all = load("cargo_boxes", []); save("cargo_boxes", all);
    toastR("Применено изменений: " + changed, function(){ save("cargo_boxes", JSON.parse(snap)); if (typeof render === "function") render(); render(); });
    if (typeof scheduleRecalc === "function") scheduleRecalc();
    if (typeof renderBoxesList === "function") renderBoxesList();
  }

  function printAct(){
    var box = boxes().find(function (x) { return x.id === BOX; }); if (!box) return;
    var r = rec(box.id), m = metrics(box);
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Акт приёмки</title><style>@page{size:A4;margin:14mm}body{font:12px/1.5 Arial}h1{font-size:17px;margin:0 0 4px}table{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}th,td{border:1px solid #999;padding:5px 6px;text-align:left}td.n{text-align:right}.s{font-weight:bold}</style></head><body>'
      + '<h1>Акт приёмки: ' + (box.name || "") + '</h1><div>Ячейка ' + (box.cellCode || "—") + ' · дата ' + new Date().toLocaleDateString("ru-RU") + '</div>'
      + '<div class="s">Принято ' + m.got + ' из ' + m.exp + ' шт · брак ' + m.bad + ' · не пришло ' + m.no + '</div>'
      + '<table><tr><th>Трек</th><th>Статус</th><th class="n">Позиций</th><th class="n">Штук</th><th>Заметка</th></tr>';
    (box.tracks || []).forEach(function (t){
      var tr = (r.tracks || {})[t.id] || { status: "ok", note: "" };
      var names = { ok: "Принято", under: "Недокомплект", dam: "Повреждено", no: "Не пришло" };
      var p = (t.items || []).reduce(function (a, i){ return a + (parseInt(i.qty) || 1); }, 0);
      h += '<tr><td>' + (t.trackCode || "—") + '</td><td>' + (names[tr.status] || "Принято") + '</td><td class="n">' + (t.items || []).length + '</td><td class="n">' + p + '</td><td>' + (tr.note || "") + '</td></tr>';
      (t.items || []).forEach(function (i){
        var s = (r.items || {})[i.id] || "ok";
        if (s === "ok") return;
        h += '<tr><td colspan="2" style="padding-left:20px">— ' + (i.name || "Без названия") + '</td><td></td><td class="n">' + (parseInt(i.qty) || 1) + '</td><td>' + (s === "defect" ? "брак" : "не пришло") + '</td></tr>';
      });
    });
    h += '</table></body></html>';
    var w = window.open("", "_blank"); if (!w){ toastR("Разреши всплывающие окна"); return; }
    w.document.write(h); w.document.close(); setTimeout(function(){ w.print(); }, 350);
  }

  function toastR(msg, undo){
    var o = document.getElementById("rc-toast"); if (o) o.remove();
    var d = document.createElement("div"); d.id = "rc-toast";
    d.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:240;display:flex;align-items:center;gap:10px;background:#FBFAF6;border:1px solid #CFC8B4;border-left:3px solid #3F6B4C;border-radius:3px;padding:10px 13px;font-size:13px;box-shadow:0 12px 32px rgba(20,18,12,.22)";
    d.innerHTML = svg("check") + "<span>" + msg + "</span>";
    if (undo){ var b = document.createElement("button"); b.className = "rc-btn"; b.textContent = "Отменить"; b.onclick = function(){ undo(); d.remove(); }; d.appendChild(b); }
    document.body.appendChild(d); setTimeout(function(){ if (d.parentNode) d.remove(); }, undo ? 8000 : 2600);
  }

  launch.onclick = function (e){ e.stopPropagation(); openUI(); };
  document.addEventListener("keydown", function (e){ if (e.key === "Escape" && OPEN) closeUI(); });
})();
