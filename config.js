/* config.js v2 — единая точка адреса API и публичного конфига.
   Подключается ПЕРВЫМ (после sale-config.js) на всех страницах с запросами.
   Источник истины по тарифам/контактам — сервер /public/config;
   localStorage — только офлайн-кэш. Контролирует паритет контактов/реквизитов
   между сервером и sale-config.js и предупреждает в админке при расхождении. */
(function () {
  "use strict";
  /* eslint-disable-next-line no-restricted-syntax */
  var FALLBACK = 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
  var API = (window.SALE && window.SALE.api) || FALLBACK;
  window.CC_API = API;
  var KEY = 'cargo_public_config';
  function cached() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  window.CCFG = cached() || {};
  window.CCFG_MISMATCH = false;
  function parity(cfg) {
    var S = window.SALE || {};
    var sc = S.contacts || {}, cc = (cfg && cfg.contacts) || {};
    var sr = S.requisites || {}, cr = (cfg && cfg.requisites) || {};
    var diffs = [];
    if (sc.mail && cc.mail && sc.mail !== cc.mail) diffs.push('contacts.mail');
    if (sr.inn && cr.inn && sr.inn !== cr.inn) diffs.push('requisites.inn');
    if (sr.ogrnip && cr.ogrnip && sr.ogrnip !== cr.ogrnip) diffs.push('requisites.ogrnip');
    if (sr.name && cr.name && sr.name !== cr.name) diffs.push('requisites.name');
    return diffs;
  }
  function warnAdmin(diffs) {
    if (!/admin\.html$/.test(location.pathname)) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:950;max-width:340px;background:#F7EEDC;border:1px solid #C08A2E;border-left:3px solid #C08A2E;color:#8A6A1E;padding:10px 12px;border-radius:3px;font:600 12px/1.45 -apple-system,Segoe UI,Roboto,sans-serif';
    d.textContent = 'Серверный /public/config расходится с sale-config.js: ' + diffs.join(', ') + '. Приведите оба источника к одним значениям.';
    document.body.appendChild(d);
  }
  window.CCFG_READY = fetch(API + '/public/config')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) {
      if (cfg && typeof cfg === 'object') {
        window.CCFG = cfg;
        try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
        var diffs = parity(cfg);
        if (diffs.length) { window.CCFG_MISMATCH = true; console.warn('config parity mismatch:', diffs); warnAdmin(diffs); }
      }
      return window.CCFG;
    })
    .catch(function () { return window.CCFG; });
})();
