/* nav.js — фиксированная шапка: выход из любого тупика + явный вход в личный кабинет */
/* nav.js — фиксированная шапка; кабинет и email объединены в один контрол справа сверху */
(function () {
"use strict";
if (window.__cargoNav) return;
@@ -8,6 +8,8 @@
var IS_ADMIN = !!localStorage.getItem("cargo_admin_token");
var TOKEN = localStorage.getItem("cargo_token");
var EMAIL = localStorage.getItem("cargo_email") || "";
  var PERSON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  var CARET = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
var css = ""
+ ":root{--nav-h:56px;--nv-bg:#F2F0E9;--nv-surface:#FBFAF6;--nv-ink:#26251F;--nv-ink2:#6B675B;--nv-green:#3F6B4C;--nv-green-d:#2F5239;--nv-amber:#C08A2E;--nv-clay:#B4503C;--nv-line:#E0DBCC}"
+ "html{scroll-behavior:smooth}"
@@ -30,22 +32,25 @@
+ "#cnv .cnv-links a:hover{color:var(--nv-green-d);background:rgba(63,107,76,.08)}"
+ "#cnv .cnv-links a.on{color:var(--nv-green-d)}"
+ "#cnv .cnv-links a.on:after{content:'';position:absolute;left:11px;right:11px;bottom:2px;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--nv-green),var(--nv-amber))}"
    + "#cnv .cnv-links a.cnv-acct{display:flex;align-items:center;gap:6px;border:1.5px solid var(--nv-green);color:var(--nv-green-d);border-radius:3px;margin-left:4px}"
    + "#cnv .cnv-links a.cnv-acct svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}"
    + "#cnv .cnv-links a.cnv-acct.on{background:var(--nv-green);color:#fff}"
    + "#cnv .cnv-links a.cnv-acct.on:after{display:none}"
    + "#cnv .cnv-right{margin-left:auto;display:flex;align-items:center;gap:8px;position:relative}"
    + "#cnv .cnv-chip{display:flex;align-items:center;gap:7px;padding:7px 11px;border:1px solid var(--nv-line);border-radius:3px;background:var(--nv-surface);cursor:pointer;font-weight:700;color:var(--nv-green-d);max-width:230px}"
    + "#cnv .cnv-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#cnv .cnv-chip svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2;flex:none}"
    + "#cnv .cnv-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:190px;background:var(--nv-surface);border:1px solid var(--nv-line);border-radius:4px;box-shadow:0 16px 40px rgba(38,37,31,.18);padding:6px;display:none;z-index:160}"
    + "#cnv .cnv-right{margin-left:auto;display:flex;align-items:center;gap:8px}"
    + "#cnv .cnv-acctwrap{position:relative;display:flex;align-items:stretch;border:1.5px solid var(--nv-green);border-radius:3px;background:var(--nv-surface);overflow:visible}"
    + "#cnv .cnv-acctpill{display:flex;align-items:center;gap:7px;padding:7px 10px;color:var(--nv-green-d);font-weight:700;max-width:250px}"
    + "#cnv .cnv-acctpill svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}"
    + "#cnv .cnv-acctlabel{font-size:12px;letter-spacing:.3px;text-transform:uppercase;white-space:nowrap}"
    + "#cnv .cnv-acctmail{font-size:12.5px;font-weight:600;color:var(--nv-ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#cnv .cnv-acctpill:hover{background:rgba(63,107,76,.08)}"
    + "#cnv .cnv-acctwrap.on .cnv-acctpill{background:var(--nv-green);color:#fff}"
    + "#cnv .cnv-acctwrap.on .cnv-acctmail{color:#E4EDE5}"
    + "#cnv .cnv-caret{display:flex;align-items:center;justify-content:center;width:30px;border:none;border-left:1px solid var(--nv-line);background:none;color:var(--nv-green-d);cursor:pointer}"
    + "#cnv .cnv-caret svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2}"
    + "#cnv .cnv-caret:hover{background:rgba(63,107,76,.08)}"
    + "#cnv .cnv-acctwrap.on .cnv-caret{border-left-color:rgba(255,255,255,.35);color:#fff}"
    + "#cnv .cnv-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:200px;background:var(--nv-surface);border:1px solid var(--nv-line);border-radius:4px;box-shadow:0 16px 40px rgba(38,37,31,.18);padding:6px;display:none;z-index:160}"
+ "#cnv .cnv-menu.on{display:block}"
+ "#cnv .cnv-menu a,#cnv .cnv-menu button{display:flex;width:100%;align-items:center;gap:8px;padding:10px 10px;border:none;background:none;border-radius:3px;font:600 13px inherit;color:var(--nv-ink);cursor:pointer;text-align:left}"
+ "#cnv .cnv-menu a:hover,#cnv .cnv-menu button:hover{background:rgba(63,107,76,.08);color:var(--nv-green-d)}"
+ "#cnv .cnv-menu button.dgr{color:var(--nv-clay)}"
    + "#cnv .cnv-login{padding:8px 14px;border-radius:3px;background:var(--nv-green);color:#fff!important;font-weight:700}"
    + "#cnv .cnv-login:hover{background:var(--nv-green-d)}"
    + "#cnv .cnv-burger{display:none;margin-left:auto;width:38px;height:38px;border:1px solid var(--nv-line);border-radius:3px;background:var(--nv-surface);cursor:pointer;align-items:center;justify-content:center;flex-direction:column;gap:4px}"
    + "#cnv .cnv-burger{display:none;width:38px;height:38px;border:1px solid var(--nv-line);border-radius:3px;background:var(--nv-surface);cursor:pointer;align-items:center;justify-content:center;flex-direction:column;gap:4px}"
+ "#cnv .cnv-burger i{display:block;width:16px;height:2px;background:var(--nv-green-d);border-radius:2px;transition:transform .2s,opacity .2s}"
+ "#cnv.open .cnv-burger i:nth-child(1){transform:translateY(6px) rotate(45deg)}"
+ "#cnv.open .cnv-burger i:nth-child(2){opacity:0}"
@@ -56,45 +61,48 @@
+ "#cnv.open .cnv-links{display:flex}"
+ "#cnv .cnv-links a{padding:12px 10px;font-size:15px}"
+ "#cnv .cnv-links a.on:after{left:10px;right:auto;width:26px;bottom:6px}"
    + "#cnv .cnv-links a.cnv-acct{margin-left:0;justify-content:center}"
    + "#cnv .cnv-chip{max-width:140px}"
    + "#cnv .cnv-acctpill{max-width:150px}"
    + "#cnv .cnv-acctlabel{display:none}"
+ "}"
+ ".cnv-field{margin-top:10px}"
+ ".cnv-search{margin:0 0 10px;padding:9px 11px;border:1px solid var(--nv-line);border-radius:3px;background:#fff;font:13px inherit;width:100%;box-sizing:border-box}";
var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

var links = [
    ["index.html", "Главная", "index.html", false],
    ["cargo.html", "Калькулятор", "cargo.html", false],
    ["index.html#price", "Тарифы", "pay.html", false],
    ["account.html", "Кабинет", "account.html", true]
    ["index.html", "Главная", "index.html"],
    ["cargo.html", "Калькулятор", "cargo.html"],
    ["index.html#price", "Тарифы", "pay.html"]
];
  if (IS_ADMIN) links.push(["admin.html", "Админка", "admin.html", false]);
  if (IS_ADMIN) links.push(["admin.html", "Админка", "admin.html"]);

var bar = document.createElement("header"); bar.id = "cnv";
var html = '<a class="cnv-brand" href="index.html"><svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>Карго Калькулятор</a>';
html += '<nav class="cnv-links">';
links.forEach(function (l) {
var on = (PAGE === l[2]) || (PAGE === "pay.html" && l[0] === "index.html#price");
    var cls = (on ? "on" : "") + (l[3] ? " cnv-acct" : "");
    var icon = l[3] ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>' : "";
    html += '<a href="' + l[0] + '"' + (cls ? ' class="' + cls.trim() + '"' : "") + ">" + icon + l[1] + "</a>";
    html += '<a href="' + l[0] + '"' + (on ? ' class="on"' : "") + ">" + l[1] + "</a>";
});
html += "</nav>";
html += '<div class="cnv-right">';
if (TOKEN) {
    html += '<button class="cnv-chip" id="cnvChip"><span>' + (EMAIL || "Аккаунт") + '</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>';
    html += '<div class="cnv-acctwrap' + (PAGE === "account.html" ? " on" : "") + '">';
    html += '<a class="cnv-acctpill" href="account.html" title="Личный кабинет">' + PERSON + '<span class="cnv-acctlabel">Кабинет</span><span class="cnv-acctmail">' + (EMAIL || "Аккаунт") + '</span></a>';
    html += '<button class="cnv-caret" id="cnvCaret" aria-label="Меню аккаунта">' + CARET + '</button>';
html += '<div class="cnv-menu" id="cnvMenu"><a href="account.html">Личный кабинет</a><a href="pay.html">Оформить подписку</a><button class="dgr" id="cnvOut">Выйти</button></div>';
    html += '</div>';
} else {
    html += '<a class="cnv-login" href="account.html">Войти</a>';
    html += '<div class="cnv-acctwrap' + (PAGE === "account.html" ? " on" : "") + '"><a class="cnv-acctpill" href="account.html" title="Войти в кабинет">' + PERSON + '<span class="cnv-acctlabel">Кабинет</span><span class="cnv-acctmail">Войти</span></a></div>';
}
html += "</div>";
html += '<button class="cnv-burger" id="cnvBurger" aria-label="Меню"><i></i><i></i><i></i></button>';
bar.innerHTML = html;
document.body.insertBefore(bar, document.body.firstChild);

document.getElementById("cnvBurger").addEventListener("click", function () { bar.classList.toggle("open"); });
bar.querySelectorAll(".cnv-links a").forEach(function (a) { a.addEventListener("click", function () { bar.classList.remove("open"); }); });
  var chip = document.getElementById("cnvChip"), menu = document.getElementById("cnvMenu");
  if (chip && menu) {
    chip.addEventListener("click", function (e) { e.stopPropagation(); menu.classList.toggle("on"); });
  var caret = document.getElementById("cnvCaret"), menu = document.getElementById("cnvMenu");
  if (caret && menu) {
    caret.addEventListener("click", function (e) { e.stopPropagation(); menu.classList.toggle("on"); });
document.addEventListener("click", function () { menu.classList.remove("on"); });
menu.addEventListener("click", function (e) { e.stopPropagation(); });
document.getElementById("cnvOut").addEventListener("click", function () {
@@ -104,6 +112,7 @@
}
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { bar.classList.remove("open"); if (menu) menu.classList.remove("on"); } });
window.addEventListener("scroll", function () { bar.classList.toggle("scrolled", window.scrollY > 8); }, { passive: true });

if (PAGE === "account.html") {
var np = document.getElementById("newPass");
if (np && !document.getElementById("newPass2")) {
