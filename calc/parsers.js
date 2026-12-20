/* parsers.js — парсеры российских и китайских маркетплейсов.
   Работает через прокси Yandex Cloud Function (из-за CORS).
   Поддерживает: Ozon, Wildberries, Яндекс.Маркет, МегаМаркет, Taobao, 1688, Pinduoduo. */
(function (C) {
  "use strict";
  var U = C.U, CT = C.CT;
  var P = C.P = {};

  // URL вашего прокси в Yandex Cloud (поменяйте на свой)
  P.PROXY_URL = https://functions.yandexcloud.net/d4e5qp20ir3kmcbc71gd;

  // Определение маркетплейса по ссылке
  P.detectMarketplace = function (url) {
    if (!url) return null;
    url = url.toLowerCase();
    if (url.indexOf('ozon.ru') >= 0 || url.indexOf('ozon.com') >= 0) return 'ozon';
    if (url.indexOf('wildberries.ru') >= 0) return 'wildberries';
    if (url.indexOf('market.yandex') >= 0) return 'yandex';
    if (url.indexOf('megamarket.ru') >= 0 || url.indexOf('sbermegamarket') >= 0) return 'megamarket';
    if (url.indexOf('taobao.com') >= 0) return 'taobao';
    if (url.indexOf('1688.com') >= 0) return '1688';
    if (url.indexOf('pinduoduo.com') >= 0 || url.indexOf('pdd.com') >= 0) return 'pdd';
    return null;
  };

  // Основная функция парсинга
  P.parseUrl = function (url) {
    return new Promise(function (resolve, reject) {
      var mp = P.detectMarketplace(url);
      if (!mp) {
        reject('Неизвестный маркетплейс. Поддерживаются: Ozon, WB, YM, МегаМаркет, Taobao, 1688, PDD');
        return;
      }

      U.$('parserStatus') && (U.$('parserStatus').textContent = 'Запрашиваем данные у ' + mp + '...');

      fetch(P.PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url, marketplace: mp })
      })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) {
          reject(data.error);
        } else {
          resolve({ marketplace: mp, data: data });
        }
      })
      .catch(function (e) {
        reject('Ошибка сети: ' + e.message);
      });
    });
  };

  // UI: модалка с вставкой ссылки
  P.openUrlParser = function (itemId) {
    var item = itemId ? CT.getItem(itemId) : null;

    C.A.open('🤖 Парсер маркетплейсов',
      '<div class="modal-form">'
      + '<p><small>Вставьте ссылку на товар — система автоматически определит маркетплейс и подтянет название, цену, фото.</small></p>'
      + '<label>Ссылка на товар'
      + '<input id="parseUrl" type="url" placeholder="https://ozon.ru/product/..." style="width:100%" autofocus>'
      + '</label>'
      + '<div id="parserStatus" style="font-size:12px;color:#7f8c8d;margin:8px 0"></div>'
      + '<div id="parserResult"></div>'
      + '<div style="display:flex;gap:8px;margin-top:12px">'
      + '<button class="btn" id="parseCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="parseGo">Получить данные</button>'
      + (item ? '<button class="btn" id="parseAdd" style="display:none">Добавить как предложение</button>' : '')
      + '</div>'
      + '</div>');

    U.$('parseCancel').onclick = C.A.close;

    var parsedData = null;

    U.$('parseGo').onclick = function () {
      var url = U.$('parseUrl').value.trim();
      if (!url) {
        C.fx.toast('Вставьте ссылку');
        return;
      }

      U.$('parseGo').disabled = true;
      U.$('parseGo').textContent = '⏳ Загружаю...';

      P.parseUrl(url).then(function (result) {
        parsedData = { url: url, marketplace: result.marketplace, data: result.data };
        showParsedData(result.data, result.marketplace);
        U.$('parseGo').disabled = false;
        U.$('parseGo').textContent = 'Обновить';
        if (item) U.$('parseAdd').style.display = '';
      }).catch(function (err) {
        U.$('parserStatus').innerHTML = '<span style="color:#c62828">✕ ' + C.U.esc(err) + '</span>';
        U.$('parseGo').disabled = false;
        U.$('parseGo').textContent = 'Повторить';
      });
    };

    if (item) {
      U.$('parseAdd').onclick = function () {
        if (!parsedData) return;
        var d = parsedData.data;
        var mp = CT.MARKETPLACES.china[parsedData.marketplace] || CT.MARKETPLACES.russia[parsedData.marketplace];

        CT.addOffer(item.id, {
          marketplace: parsedData.marketplace,
          supplier: mp ? mp.name : parsedData.marketplace,
          url: parsedData.url,
          price: d.price || 0,
          currency: mp ? mp.currency : 'RUB',
          chinaDelivery: 0,
          note: 'Автоматически из парсера'
        });

        // Обновляем название если пустое
        if (!item.name || item.name === 'Товар') {
          CT.updateItem(item.id, {
            name: d.title || 'Товар',
            marketplaceUrl: parsedData.url
          });
        }

        C.A.close();
        C.render();
        C.fx.toast('Данные из ' + (mp ? mp.name : parsedData.marketplace) + ' добавлены');
      };
    }

    function showParsedData(d, mpName) {
      var mp = CT.MARKETPLACES.china[mpName] || CT.MARKETPLACES.russia[mpName];
      var html = '<div style="background:#f8f9ff;padding:12px;border-radius:8px;margin-top:12px">'
        + '<div style="font-size:11px;color:#7f8c8d;margin-bottom:6px">'
        + (mp ? mp.icon + ' ' + mp.name : mpName) + '</div>';

      if (d.image) {
        html += '<img src="' + C.U.esc(d.image) + '" style="max-width:100px;max-height:100px;border-radius:6px;float:left;margin-right:12px">';
      }

      html += '<div style="font-weight:600;margin-bottom:4px">' + C.U.esc(d.title || 'Без названия') + '</div>';

      if (d.price) {
        var cur = mp ? mp.currency : 'RUB';
        var symbol = cur === 'CNY' ? '¥' : cur === 'USD' ? '$' : '₽';
        html += '<div style="font-size:18px;color:var(--accent,#1a73e8);font-weight:700">'
          + C.U.fmt(d.price) + ' ' + symbol + '</div>';
      }

      if (d.oldPrice && d.oldPrice > d.price) {
        html += '<div style="text-decoration:line-through;color:#999;font-size:12px">'
          + C.U.fmt(d.oldPrice) + ' (было)</div>';
      }

      if (d.rating) {
        html += '<div style="font-size:12px;color:#7f8c8d;margin-top:4px">⭐ ' + d.rating + ' · ' + (d.reviews || 0) + ' отзывов</div>';
      }

      if (d.weight) {
        html += '<div style="font-size:12px;color:#7f8c8d">⚖️ ' + d.weight + '</div>';
      }

      html += '<div style="clear:both"></div></div>';
      U.$('parserResult').innerHTML = html;
      U.$('parserStatus').innerHTML = '<span style="color:#43a047">✓ Данные получены</span>';
    }
  };

  // Кнопка в интерфейсе корзины
  P.addToCart = function (data, url, marketplace) {
    var mp = CT.MARKETPLACES.china[marketplace] || CT.MARKETPLACES.russia[marketplace];
    var item = CT.addItem({
      name: data.title || 'Товар',
      qty: 1,
      weightTotal: '',
      priceCNY: mp && mp.currency === 'CNY' ? String(data.price) : '',
      priceRUB: mp && mp.currency === 'RUB' ? String(data.price) : '',
      marketplaceUrl: url,
      list: 'want',
      group: 'other',
      photos: data.image ? [data.image] : []
    });

    CT.addOffer(item.id, {
      marketplace: marketplace,
      supplier: mp ? mp.name : marketplace,
      url: url,
      price: data.price || 0,
      currency: mp ? mp.currency : 'RUB',
      chinaDelivery: 0
    });

    C.fx.toast('Товар добавлен в «Хочу»');
    C.render();
  };

})(window.CC);
