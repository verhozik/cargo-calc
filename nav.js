/* nav.js — фиксированная шапка: навигация + кабинет + доводка полей */
/* nav.js — фиксированная шапка: выход из любого тупика + явный вход в личный кабинет */
(function () {
"use strict";
if (window.__cargoNav) return;
@@ -8,71 +8,86 @@
var IS_ADMIN = !!localStorage.getItem("cargo_admin_token");
var TOKEN = localStorage.getItem("cargo_token");
var EMAIL = localStorage.getItem("cargo_email") || "";
  var st = document.createElement("style");
  st.textContent = ""
    + ":root{--nav-h:56px}"
  var css = ""
    + ":root{--nav-h:56px;--nv-bg:#F2F0E9;--nv-surface:#FBFAF6;--nv-ink:#26251F;--nv-ink2:#6B675B;--nv-green:#3F6B4C;--nv-green-d:#2F5239;--nv-amber:#C08A2E;--nv-clay:#B4503C;--nv-line:#E0DBCC}"
+ "html{scroll-behavior:smooth}"
+ "body{padding-top:var(--nav-h)}"
+ "[id]{scroll-margin-top:calc(var(--nav-h) + 14px)}"
+ "#trialCounterBar,#freeTierBar,#fatalBar{top:var(--nav-h)!important}"
+ "#modeCart .ct-bar{top:calc(var(--nav-h) + 8px)!important}"
    + "*{scrollbar-width:thin;scrollbar-color:#3F6B4C #FBFAF6}"
    + "*{scrollbar-width:thin;scrollbar-color:var(--nv-green) var(--nv-surface)}"
+ "*::-webkit-scrollbar{width:10px;height:10px}"
    + "*::-webkit-scrollbar-track{background:#FBFAF6}"
    + "*::-webkit-scrollbar-thumb{background:#3F6B4C;border:2px solid #FBFAF6;border-radius:6px}"
    + "*::-webkit-scrollbar-thumb:hover{background:#C08A2E}"
    + "#cnv{position:fixed;top:0;left:0;right:0;height:var(--nav-h);z-index:150;display:flex;align-items:center;gap:12px;padding:0 16px;background:rgba(242,240,233,.94);backdrop-filter:blur(10px);border-bottom:1px solid #E0DBCC;font:14px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#26251F;transition:box-shadow .2s}"
    + "*::-webkit-scrollbar-track{background:var(--nv-surface)}"
    + "*::-webkit-scrollbar-thumb{background:var(--nv-green);border:2px solid var(--nv-surface);border-radius:6px}"
    + "*::-webkit-scrollbar-thumb:hover{background:var(--nv-amber)}"
    + "#cnv{position:fixed;top:0;left:0;right:0;height:var(--nav-h);z-index:150;display:flex;align-items:center;gap:12px;padding:0 16px;background:rgba(242,240,233,.94);backdrop-filter:blur(10px);border-bottom:1px solid var(--nv-line);font:14px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:var(--nv-ink);transition:box-shadow .2s}"
+ "#cnv.scrolled{box-shadow:0 6px 24px rgba(38,37,31,.12)}"
    + "#cnv a{color:#6B675B;text-decoration:none;font-weight:600}"
    + "#cnv .cnv-brand{display:flex;align-items:center;gap:8px;color:#2F5239;font-weight:800;font-size:15px;white-space:nowrap}"
    + "#cnv .cnv-brand svg{width:20px;height:20px;stroke:#3F6B4C;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}"
    + "#cnv a{color:var(--nv-ink2);text-decoration:none;font-weight:600}"
    + "#cnv .cnv-brand{display:flex;align-items:center;gap:8px;color:var(--nv-green-d);font-weight:800;font-size:15px;white-space:nowrap}"
    + "#cnv .cnv-brand svg{width:20px;height:20px;stroke:var(--nv-green);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}"
+ "#cnv .cnv-links{display:flex;align-items:center;gap:4px;margin-left:6px}"
+ "#cnv .cnv-links a{padding:8px 11px;border-radius:3px;position:relative;transition:color .15s,background .15s}"
    + "#cnv .cnv-links a:hover{color:#2F5239;background:rgba(63,107,76,.08)}"
    + "#cnv .cnv-links a.on{color:#2F5239}"
    + "#cnv .cnv-links a.on:after{content:'';position:absolute;left:11px;right:11px;bottom:2px;height:2px;border-radius:2px;background:linear-gradient(90deg,#3F6B4C,#C08A2E)}"
    + "#cnv .cnv-links a.cnv-acct{display:flex;align-items:center;gap:6px;border:1.5px solid #3F6B4C;color:#2F5239;border-radius:3px;margin-left:4px}"
    + "#cnv .cnv-links a:hover{color:var(--nv-green-d);background:rgba(63,107,76,.08)}"
    + "#cnv .cnv-links a.on{color:var(--nv-green-d)}"
    + "#cnv .cnv-links a.on:after{content:'';position:absolute;left:11px;right:11px;bottom:2px;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--nv-green),var(--nv-amber))}"
    + "#cnv .cnv-links a.cnv-acct{display:flex;align-items:center;gap:6px;border:1.5px solid var(--nv-green);color:var(--nv-green-d);border-radius:3px;margin-left:4px}"
+ "#cnv .cnv-links a.cnv-acct svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}"
    + "#cnv .cnv-links a.cnv-acct.on{background:#3F6B4C;color:#fff}"
    + "#cnv .cnv-links a.cnv-acct.on{background:var(--nv-green);color:#fff}"
+ "#cnv .cnv-links a.cnv-acct.on:after{display:none}"
+ "#cnv .cnv-right{margin-left:auto;display:flex;align-items:center;gap:8px;position:relative}"
    + "#cnv .cnv-chip{display:flex;align-items:center;gap:7px;padding:7px 11px;border:1px solid #E0DBCC;border-radius:3px;background:#FBFAF6;cursor:pointer;font-weight:700;color:#2F5239;max-width:230px}"
    + "#cnv .cnv-chip{display:flex;align-items:center;gap:7px;padding:7px 11px;border:1px solid var(--nv-line);border-radius:3px;background:var(--nv-surface);cursor:pointer;font-weight:700;color:var(--nv-green-d);max-width:230px}"
+ "#cnv .cnv-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
+ "#cnv .cnv-chip svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2;flex:none}"
    + "#cnv .cnv-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:190px;background:#FBFAF6;border:1px solid #E0DBCC;border-radius:4px;box-shadow:0 16px 40px rgba(38,37,31,.18);padding:6px;display:none;z-index:160}"
    + "#cnv .cnv-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:190px;background:var(--nv-surface);border:1px solid var(--nv-line);border-radius:4px;box-shadow:0 16px 40px rgba(38,37,31,.18);padding:6px;display:none;z-index:160}"
+ "#cnv .cnv-menu.on{display:block}"
    + "#cnv .cnv-menu a,#cnv .cnv-menu button{display:flex;width:100%;align-items:center;gap:8px;padding:10px;border:none;background:none;border-radius:3px;font:600 13px inherit;color:#26251F;cursor:pointer;text-align:left}"
    + "#cnv .cnv-menu a:hover,#cnv .cnv-menu button:hover{background:rgba(63,107,76,.08);color:#2F5239}"
    + "#cnv .cnv-menu button.dgr{color:#B4503C}"
    + "#cnv .cnv-login{padding:8px 14px;border-radius:3px;background:#3F6B4C;color:#fff!important;font-weight:700}"
    + "#cnv .cnv-login:hover{background:#2F5239}"
    + "#cnv .cnv-burger{display:none;margin-left:auto;width:38px;height:38px;border:1px solid #E0DBCC;border-radius:3px;background:#FBFAF6;cursor:pointer;align-items:center;justify-content:center;flex-direction:column;gap:4px}"
    + "#cnv .cnv-burger i{display:block;width:16px;height:2px;background:#2F5239;border-radius:2px;transition:transform .2s,opacity .2s}"
    + "#cnv .cnv-menu a,#cnv .cnv-menu button{display:flex;width:100%;align-items:center;gap:8px;padding:10px 10px;border:none;background:none;border-radius:3px;font:600 13px inherit;color:var(--nv-ink);cursor:pointer;text-align:left}"
    + "#cnv .cnv-menu a:hover,#cnv .cnv-menu button:hover{background:rgba(63,107,76,.08);color:var(--nv-green-d)}"
    + "#cnv .cnv-menu button.dgr{color:var(--nv-clay)}"
    + "#cnv .cnv-login{padding:8px 14px;border-radius:3px;background:var(--nv-green);color:#fff!important;font-weight:700}"
    + "#cnv .cnv-login:hover{background:var(--nv-green-d)}"
    + "#cnv .cnv-burger{display:none;margin-left:auto;width:38px;height:38px;border:1px solid var(--nv-line);border-radius:3px;background:var(--nv-surface);cursor:pointer;align-items:center;justify-content:center;flex-direction:column;gap:4px}"
    + "#cnv .cnv-burger i{display:block;width:16px;height:2px;background:var(--nv-green-d);border-radius:2px;transition:transform .2s,opacity .2s}"
+ "#cnv.open .cnv-burger i:nth-child(1){transform:translateY(6px) rotate(45deg)}"
+ "#cnv.open .cnv-burger i:nth-child(2){opacity:0}"
+ "#cnv.open .cnv-burger i:nth-child(3){transform:translateY(-6px) rotate(-45deg)}"
    + "@media(max-width:860px){#cnv .cnv-burger{display:flex}#cnv .cnv-links{position:fixed;top:var(--nav-h);left:0;right:0;flex-direction:column;align-items:stretch;gap:2px;margin:0;padding:10px 14px 14px;background:#FBFAF6;border-bottom:1px solid #E0DBCC;box-shadow:0 18px 40px rgba(38,37,31,.14);max-height:calc(100vh - var(--nav-h));overflow:auto;display:none}#cnv.open .cnv-links{display:flex}#cnv .cnv-links a{padding:12px 10px;font-size:15px}#cnv .cnv-links a.on:after{left:10px;right:auto;width:26px;bottom:6px}#cnv .cnv-links a.cnv-acct{margin-left:0;justify-content:center}#cnv .cnv-chip{max-width:140px}}"
    + "@media(max-width:860px){"
    + "#cnv .cnv-burger{display:flex}"
    + "#cnv .cnv-links{position:fixed;top:var(--nav-h);left:0;right:0;flex-direction:column;align-items:stretch;gap:2px;margin:0;padding:10px 14px 14px;background:var(--nv-surface);border-bottom:1px solid var(--nv-line);box-shadow:0 18px 40px rgba(38,37,31,.14);max-height:calc(100vh - var(--nav-h));overflow:auto;display:none}"
    + "#cnv.open .cnv-links{display:flex}"
    + "#cnv .cnv-links a{padding:12px 10px;font-size:15px}"
    + "#cnv .cnv-links a.on:after{left:10px;right:auto;width:26px;bottom:6px}"
    + "#cnv .cnv-links a.cnv-acct{margin-left:0;justify-content:center}"
    + "#cnv .cnv-chip{max-width:140px}"
    + "}"
+ ".cnv-field{margin-top:10px}"
    + ".cnv-search{margin:0 0 10px;padding:9px 11px;border:1px solid #E0DBCC;border-radius:3px;background:#fff;font:13px inherit;width:100%;box-sizing:border-box}";
  document.head.appendChild(st);
  var links = [["index.html", "Главная", "index.html", false], ["cargo.html", "Калькулятор", "cargo.html", false], ["index.html#price", "Тарифы", "pay.html", false], ["account.html", "Кабинет", "account.html", true]];
    + ".cnv-search{margin:0 0 10px;padding:9px 11px;border:1px solid var(--nv-line);border-radius:3px;background:#fff;font:13px inherit;width:100%;box-sizing:border-box}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var links = [
    ["index.html", "Главная", "index.html", false],
    ["cargo.html", "Калькулятор", "cargo.html", false],
    ["index.html#price", "Тарифы", "pay.html", false],
    ["account.html", "Кабинет", "account.html", true]
  ];
if (IS_ADMIN) links.push(["admin.html", "Админка", "admin.html", false]);
  var bar = document.createElement("header");
  bar.id = "cnv";
  var html = '<a class="cnv-brand" href="index.html"><svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>Карго Калькулятор</a><nav class="cnv-links">';
  var bar = document.createElement("header"); bar.id = "cnv";
  var html = '<a class="cnv-brand" href="index.html"><svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>Карго Калькулятор</a>';
  html += '<nav class="cnv-links">';
links.forEach(function (l) {
var on = (PAGE === l[2]) || (PAGE === "pay.html" && l[0] === "index.html#price");
var cls = (on ? "on" : "") + (l[3] ? " cnv-acct" : "");
var icon = l[3] ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>' : "";
html += '<a href="' + l[0] + '"' + (cls ? ' class="' + cls.trim() + '"' : "") + ">" + icon + l[1] + "</a>";
});
  html += '</nav><div class="cnv-right">';
  html += "</nav>";
  html += '<div class="cnv-right">';
if (TOKEN) {
    html += '<button class="cnv-chip" id="cnvChip"><span>' + (EMAIL || "Аккаунт") + '</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div class="cnv-menu" id="cnvMenu"><a href="account.html">Личный кабинет</a><a href="pay.html">Оформить подписку</a><button class="dgr" id="cnvOut">Выйти</button></div>';
    html += '<button class="cnv-chip" id="cnvChip"><span>' + (EMAIL || "Аккаунт") + '</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>';
    html += '<div class="cnv-menu" id="cnvMenu"><a href="account.html">Личный кабинет</a><a href="pay.html">Оформить подписку</a><button class="dgr" id="cnvOut">Выйти</button></div>';
} else {
html += '<a class="cnv-login" href="account.html">Войти</a>';
}
  html += '</div><button class="cnv-burger" id="cnvBurger" aria-label="Меню"><i></i><i></i><i></i></button>';
  html += "</div>";
  html += '<button class="cnv-burger" id="cnvBurger" aria-label="Меню"><i></i><i></i><i></i></button>';
bar.innerHTML = html;
document.body.insertBefore(bar, document.body.firstChild);
document.getElementById("cnvBurger").addEventListener("click", function () { bar.classList.toggle("open"); });
@@ -92,25 +107,25 @@
if (PAGE === "account.html") {
var np = document.getElementById("newPass");
if (np && !document.getElementById("newPass2")) {
      var w = document.createElement("div"); w.className = "cnv-field";
      w.innerHTML = '<label style="display:block;font-size:12px;font-weight:700;color:#6B675B;margin:0 0 4px">Повторите новый пароль</label><input type="password" id="newPass2" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #E0DBCC;border-radius:3px;font:14px inherit;background:#fff">';
      np.parentNode.insertBefore(w, np.nextSibling);
      var wrap = document.createElement("div"); wrap.className = "cnv-field";
      wrap.innerHTML = '<label style="display:block;font-size:12px;font-weight:700;color:#6B675B;margin:0 0 4px">Повторите новый пароль</label><input type="password" id="newPass2" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #E0DBCC;border-radius:3px;font:14px inherit;background:#fff">';
      np.parentNode.insertBefore(wrap, np.nextSibling);
var orig = window.changePass;
window.changePass = function () {
        var a = document.getElementById("newPass").value, b = document.getElementById("newPass2").value, m = document.getElementById("passMsg");
        if (a !== b) { if (m) { m.className = "msg no"; m.textContent = "Пароли не совпадают — повторите ввод."; } return; }
        var a = document.getElementById("newPass").value, b = document.getElementById("newPass2").value, msg = document.getElementById("passMsg");
        if (a !== b) { if (msg) { msg.className = "msg no"; msg.textContent = "Пароли не совпадают — повторите ввод."; } return; }
if (orig) orig();
};
}
}
if (PAGE === "admin.html") {
    var t = document.getElementById("usersTable");
    if (t && !document.getElementById("userSearch")) {
    var tbl = document.getElementById("usersTable");
    if (tbl && !document.getElementById("userSearch")) {
var s = document.createElement("input"); s.id = "userSearch"; s.className = "cnv-search"; s.placeholder = "Поиск по email…";
      t.parentNode.insertBefore(s, t);
      tbl.parentNode.insertBefore(s, tbl);
s.addEventListener("input", function () {
var q = s.value.toLowerCase().trim();
        t.querySelectorAll("tr").forEach(function (tr, i) { if (i === 0) return; var x = (tr.cells[0] ? tr.cells[0].textContent : "").toLowerCase(); tr.style.display = (!q || x.indexOf(q) > -1) ? "" : "none"; });
        tbl.querySelectorAll("tr").forEach(function (tr, i) { if (i === 0) return; var txt = (tr.cells[0] ? tr.cells[0].textContent : "").toLowerCase(); tr.style.display = (!q || txt.indexOf(q) > -1) ? "" : "none"; });
});
}
}
