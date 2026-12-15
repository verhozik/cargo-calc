/* sync.js — вход и синхронизация через Firebase.
   Пока CONFIG пустой — файл ничего не делает, калькулятор работает как раньше, оффлайн. */
(function () {
  "use strict";
  var CONFIG = {
    apiKey: "",            // ← вставь сюда значения из шага 4 инструкции
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  };
  if (!CONFIG.apiKey || !CONFIG.projectId) return;   // синхронизация выключена

  var KEYS = ["cargo_boxes", "cargo_companies", "cargo_favorites", "cargo_history", "cargo_views", "cargo_settings", "cargo_ext_v1", "cargo_dims_v1"];
  var db = null, auth = null, applyingRemote = false, pushTimer = null, lastRemote = 0;

  function loadScript(src){ return new Promise(function (res, rej){ var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  var V = "10.12.0", B = "https://www.gstatic.com/firebasejs/" + V + "/";

  function chip(text, kind){
    var c = document.getElementById("sync-chip");
    if (!c){ c = document.createElement("div"); c.id = "sync-chip";
      c.style.cssText = "position:fixed;right:12px;bottom:64px;z-index:96;padding:6px 10px;border-radius:3px;font:600 11px/1 -apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 4px 12px rgba(20,18,12,.25);cursor:default";
      document.body.appendChild(c); }
    c.textContent = text;
    c.style.background = kind === "ok" ? "#3F6B4C" : kind === "wait" ? "#C08A2E" : kind === "off" ? "#5A564C" : "#B4503C";
    c.style.color = "#fff";
  }

  function readAll(){ var o = {}; KEYS.forEach(function (k){ var v = localStorage.getItem(k); if (v !== null) o[k] = v; }); return o; }
  function writeAll(o){
    applyingRemote = true;
    KEYS.forEach(function (k){ if (o[k] !== undefined) localStorage.setItem(k, o[k]); });
    applyingRemote = false;
  }
  function schedulePush(){
    if (applyingRemote || !db || !auth.currentUser) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, 1200);
  }
  function push(){
    if (!db || !auth.currentUser) return;
    chip("Сохраняю в облако…", "wait");
    db.collection("users").doc(auth.currentUser.uid).collection("calc").doc("state").set({
      data: readAll(), updatedAt: firebase.firestore.FieldValue.serverTimestamp(), clientAt: Date.now()
    }, { merge: true }).then(function(){ chip("Облако: синхронизировано", "ok"); })
      .catch(function(){ chip("Облако: оффлайн, сохраню позже", "off"); });
  }
  /* перехватываем любые записи калькулятора в localStorage */
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v){
    origSet.call(this, k, v);
    if (KEYS.indexOf(k) >= 0) schedulePush();
  };

  function loginUI(){
    var d = document.createElement("div"); d.id = "sync-login";
    d.style.cssText = "position:fixed;inset:0;z-index:250;background:rgba(28,26,20,.6);display:flex;align-items:center;justify-content:center;padding:16px";
    d.innerHTML = '<div style="background:#FBFAF6;border:1px solid #CFC8B4;border-radius:3px;max-width:380px;width:100%;padding:20px;font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#26251F">'
      + '<h3 style="margin:0 0 4px;color:#3F6B4C">Вход в Карго Калькулятор</h3>'
      + '<p style="margin:0 0 14px;font-size:12px;color:#6B675B">Данные синхронизируются между устройствами. Без входа всё работает локально.</p>'
      + '<label style="font-size:11px;color:#6B675B">Email</label><input id="sy-email" type="email" style="width:100%;padding:9px;margin:0 0 8px;border:1px solid #E2DDCF;border-radius:3px">'
      + '<label style="font-size:11px;color:#6B675B">Пароль</label><input id="sy-pass" type="password" style="width:100%;padding:9px;margin:0 0 12px;border:1px solid #E2DDCF;border-radius:3px">'
      + '<button id="sy-in" style="width:100%;padding:10px;border:none;border-radius:3px;background:#3F6B4C;color:#fff;font:600 13px inherit;cursor:pointer;margin-bottom:6px">Войти</button>'
      + '<button id="sy-reg" style="width:100%;padding:10px;border:1px solid #E2DDCF;border-radius:3px;background:#F6F4EC;color:#3A382F;font:600 13px inherit;cursor:pointer;margin-bottom:6px">Создать аккаунт</button>'
      + '<button id="sy-g" style="width:100%;padding:10px;border:1px solid #E2DDCF;border-radius:3px;background:#fff;color:#3A382F;font:600 13px inherit;cursor:pointer;margin-bottom:10px">Войти через Google</button>'
      + '<button id="sy-skip" style="width:100%;padding:8px;border:none;background:none;color:#9C9789;font:600 12px inherit;cursor:pointer">Работать без синхронизации</button>'
      + '<div id="sy-err" style="margin-top:8px;font-size:12px;color:#B4503C"></div></div>';
    document.body.appendChild(d);
    function err(m){ document.getElementById("sy-err").textContent = m; }
    document.getElementById("sy-in").onclick = function(){
      auth.signInWithEmailAndPassword(document.getElementById("sy-email").value, document.getElementById("sy-pass").value).catch(function (e){ err(ru(e.code)); });
    };
    document.getElementById("sy-reg").onclick = function(){
      auth.createUserWithEmailAndPassword(document.getElementById("sy-email").value, document.getElementById("sy-pass").value).catch(function (e){ err(ru(e.code)); });
    };
    document.getElementById("sy-g").onclick = function(){
      auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function (e){ err(ru(e.code)); });
    };
    document.getElementById("sy-skip").onclick = function(){ d.remove(); chip("Синхронизация выключена", "off"); };
  }
  function ru(code){
    var m = { "auth/invalid-email": "Некорректный email", "auth/user-not-found": "Нет такого пользователя",
      "auth/wrong-password": "Неверный пароль", "auth/email-already-in-use": "Email уже занят",
      "auth/weak-password": "Пароль слишком простой (мин. 6 символов)", "auth/too-many-requests": "Слишком много попыток, подожди",
      "auth/popup-blocked": "Браузер заблокировал окно — разреши всплывающие окна" };
    return m[code] || ("Ошибка входа: " + code);
  }

  function start(){
    firebase.initializeApp(CONFIG);
    auth = firebase.auth();
    db = firebase.firestore();
    db.enablePersistence({ synchronizeTabs: true }).catch(function(){});
    auth.onAuthStateChanged(function (user){
      var old = document.getElementById("sync-login"); if (old) old.remove();
      if (!user){ loginUI(); chip("Нет входа", "off"); return; }
      chip("Загружаю из облака…", "wait");
      db.collection("users").doc(user.uid).collection("calc").doc("state").onSnapshot(function (snap){
        if (!snap.exists){ push(); chip("Облако: создано", "ok"); return; }
        var remote = snap.data() || {};
        var rAt = remote.clientAt || 0;
        if (rAt > lastRemote){
          lastRemote = rAt;
          var localPushed = parseInt(localStorage.getItem("cargo_sync_pushed") || "0", 10);
          if (rAt > localPushed && remote.data){ writeAll(remote.data); location.reload(); return; }
        }
        chip("Облако: синхронизировано", "ok");
      }, function(){ chip("Облако: нет связи", "off"); });
      var origPush = push;
      push = function(){ localStorage.setItem("cargo_sync_pushed", String(Date.now())); origPush(); };
    });
  }

  loadScript(B + "firebase-app-compat.js")
    .then(function(){ return loadScript(B + "firebase-auth-compat.js"); })
    .then(function(){ return loadScript(B + "firebase-firestore-compat.js"); })
    .then(start)
    .catch(function(){ chip("Облако: скрипты не загрузились", "bad"); });
})();
