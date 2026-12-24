/* config.js — единая точка адреса API и публичного конфига.
   Подключается ПЕРВЫМ (после sale-config.js) на всех страницах с запросами.
   Источник истины по тарифам/контактам — сервер /public/config;
   localStorage — только офлайн-кэш, не источник истины. */
(function () {
  "use strict";
  /* eslint-disable-next-line no-restricted-syntax */
  var FALLBACK = 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
  var API = (window.SALE && window.SALE.api) || FALLBACK;
  window.CC_API = API;
  var KEY = 'cargo_public_config';
  function cached() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  window.CCFG = cached() || {};
  window.CCFG_READY = fetch(API + '/public/config')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) {
      if (cfg && typeof cfg === 'object') {
        window.CCFG = cfg;
        try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
      }
      return window.CCFG;
    })
    .catch(function () { return window.CCFG; });
})();
