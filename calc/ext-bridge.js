/* ext-bridge.js — приём товаров из браузерного расширения.
   Слушает postMessage от cargo-bridge.js и кладёт товар в корзину предложений. */
(function () {
  'use strict';
  function N(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function mpName(h) {
    h = String(h || '');
    if (h.indexOf('1688') >= 0) return '1688';
    if (h.indexOf('tmall') >= 0) return 'Tmall';
    if (h.indexOf('taobao') >= 0) return 'Taobao';
    if (h.indexOf('dewu') >= 0 || h.indexOf('poizon') >= 0) return 'Poizon';
    if (h.indexOf('yangkeduo') >= 0 || h.indexOf('pinduoduo') >= 0) return 'Pinduoduo';
    if (h.indexOf('jd.') >= 0) return 'JD';
    if (h.indexOf('aliexpress') >= 0) return 'AliExpress';
    if (h.indexOf('ozon') >= 0) return 'Ozon';
    if (h.indexOf('wildberries') >= 0) return 'Wildberries';
    if (h.indexOf('yandex') >= 0) return 'Яндекс Маркет';
    if (h.indexOf('megamarket') >= 0) return 'МегаМаркет';
    return h || 'Маркетплейс';
  }
  function ready(cb) {
    if (window.CC && CC.CT && CC.render) return cb();
    var t = 0;
    var iv = setInterval(function () {
      t++;
      if (window.CC && CC.CT && CC.render) { clearInterval(iv); cb(); }
      else if (t > 80) clearInterval(iv);
    }, 250);
  }
  function importItem(it) {
    try {
      var price = N(it.price);
      var lists = CC.CT.getLists();
      var listId = lists && lists.length ? lists[0].id : 'main';
      CC.CT.addItem({
        name: it.title || 'Товар с ' + mpName(it.marketplace),
        qty: 1,
        weightTotal: '',
        priceCNY: it.cur === 'CNY' ? price : 0,
        priceRUB: it.cur === 'RUB' ? price : 0,
        note: 'Импортировано расширением',
        marketplaceUrl: it.url || '',
        photos: it.photo ? [it.photo] : [],
        tags: [mpName(it.marketplace)],
        offers: [{ supplier: mpName(it.marketplace), url: it.url || '', priceCNY: it.cur === 'CNY' ? price : 0, priceRUB: it.cur === 'RUB' ? price : 0, chinaDelivery: 0 }],
        list: listId,
        group: ''
      });
      CC.S.view = 'cart';
      CC.store.persist();
      CC.render();
      if (CC.fx && CC.fx.toast) CC.fx.toast('Товар добавлен из ' + mpName(it.marketplace));
    } catch (e) { console.warn('ext-bridge: импорт не удался', e); }
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window) return;
    var d = e.data;
    if (!d || d.source !== 'cargo-ext' || !d.item) return;
    ready(function () { importItem(d.item); });
  });
})();
