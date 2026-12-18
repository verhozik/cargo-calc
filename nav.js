/* nav.js — без глобальной шапки: только тематические скроллбары и доводка полей на страницах */
(function () {
  "use strict";
  if (window.__cargoNav) return;
  window.__cargoNav = true;
  var PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var EMAIL = localStorage.getItem("cargo_email") || "";

  var st = document.createElement("style");
  st.textContent = ""
    + "*{scrollbar-width:thin;scrollbar-color:#3F6B4C #FBFAF6}"
    + "*::-webkit-scrollbar{width:10px;height:10px}"
    + "*::-webkit-scrollbar-track{background:#FBFAF6}"
    + "*::-webkit-scrollbar-thumb{background:#3F6B4C;border:2px solid #FBFAF6;border-radius:6px}"
    + "*::-webkit-scrollbar-thumb:hover{background:#C08A2E}"
    + ".cnv-field{margin-top:10px}"
    + ".cnv-search{margin:0 0 10px;padding:9px 11px;border:1px solid #E0DBCC;border-radius:3px;background:#fff;font:13px inherit;width:100%;box-sizing:border-box}";
  document.head.appendChild(st);

  if (PAGE === "account.html") {
    var np = document.getElementById("newPass");
    if (np && !document.getElementById("newPass2")) {
      var wrap = document.createElement("div");
      wrap.className = "cnv-field";
      wrap.innerHTML = '<label style="display:block;font-size:12px;font-weight:700;color:#6B675B;margin:0 0 4px">Повторите новый пароль</label><input type="password" id="newPass2" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #E0DBCC;border-radius:3px;font:14px inherit;background:#fff">';
      np.parentNode.insertBefore(wrap, np.nextSibling);
      var orig = window.changePass;
      window.changePass = function () {
        var a = document.getElementById("newPass").value;
        var b = document.getElementById("newPass2").value;
        var msg = document.getElementById("passMsg");
        if (a !== b) { if (msg) { msg.className = "msg no"; msg.textContent = "Пароли не совпадают — повторите ввод."; } return; }
        if (orig) orig();
      };
    }
  }
  if (PAGE === "admin.html") {
    var tbl = document.getElementById("usersTable");
    if (tbl && !document.getElementById("userSearch")) {
      var s = document.createElement("input");
      s.id = "userSearch"; s.className = "cnv-search"; s.placeholder = "Поиск по email…";
      tbl.parentNode.insertBefore(s, tbl);
      s.addEventListener("input", function () {
        var q = s.value.toLowerCase().trim();
        tbl.querySelectorAll("tr").forEach(function (tr, i) {
          if (i === 0) return;
          var txt = (tr.cells[0] ? tr.cells[0].textContent : "").toLowerCase();
          tr.style.display = (!q || txt.indexOf(q) > -1) ? "" : "none";
        });
      });
    }
  }
  if (PAGE === "pay.html") {
    var em = document.getElementById("email");
    if (em && !em.value && EMAIL) em.value = EMAIL;
  }
})();
