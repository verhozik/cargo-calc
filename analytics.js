<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://mc.yandex.ru; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://storage.yandexcloud.net https://*.storage.yandexcloud.net https://mc.yandex.ru; connect-src 'self' https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net https://mc.yandex.ru wss://mc.yandex.ru https://storage.yandexcloud.net https://*.storage.yandexcloud.net; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src https://mc.yandex.ru">
<title>Аналитика закупок — Карго Калькулятор</title>
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<meta name="theme-color" content="#3F6B4C">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="stylesheet" href="styles.css?v=3">
<script src="sale-config.js"></script>
<script src="config.js?v=1"></script>
<style>
body{padding-top:var(--nav-h)}
.an-wrap{max-width:1320px;margin:0 auto;padding:20px 18px 80px}
.an-head{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:16px}
.an-head h1{margin:0;font-size:23px;color:var(--green-d);letter-spacing:-.3px}
.an-head p{margin:4px 0 0;color:var(--ink2);font-size:13px;max-width:640px}
.an-head .sp{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
</style>
</head>
<body>
<div class="an-wrap">
  <div class="an-head">
    <div>
      <h1>Аналитика закупок</h1>
      <p>Себестоимость, маржа, структура расходов и сравнение карго. Расчёт тем же движком, что и калькулятор; what-if показывает, как изменятся цифры при других ставках.</p>
    </div>
    <div class="sp">
      <a class="btn sec sm" href="cargo.html">Калькулятор</a>
      <a class="btn sec sm" href="account.html">Кабинет</a>
    </div>
  </div>
  <div id="anRoot"></div>
</div>
<script src="nav.js?v=10"></script>
<script src="metrika.js"></script>
<script src="calc/core.js?v=16"></script>
<script src="calc/engine.js?v=13"></script>
<script src="guard.js?v=3"></script>
<script src="calc/analytics.js?v=1"></script>
<script src="mailto-fix.js"></script>
<script src="mobile.js?v=7"></script>
<script>
(function(){
  try{
    var s=JSON.parse(localStorage.getItem('cargo_settings')||'{}');
    if(s.dark)document.body.classList.add('dark');
    if(window.CC&&CC.store)CC.store.load();
  }catch(e){}
})();
</script>
</body>
</html>
