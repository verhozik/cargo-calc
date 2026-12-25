'use strict';
var SITES = /1688\.com|taobao\.com|tmall\.com|dewu\.com|poizon\.com|yangkeduo\.com|pinduoduo\.com|jd\.com|aliexpress\.com|ozon\.ru|wildberries\.ru|market\.yandex\.ru|megamarket\.ru/i;

function $(id) { return document.getElementById(id); }
function msg(t, cls) { var m = $('msg'); m.textContent = t || ''; m.className = 'msg' + (cls ? ' ' + cls : ''); }

function scrape() {
  var q = function (s) { return document.querySelector(s); };
  var txt = function (e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  var meta = function (n) { var m = q('meta[property="' + n + '"],meta[name="' + n + '"],meta[itemprop="' + n + '"]'); return m ? (m.content || '') : ''; };
  var host = location.hostname.replace(/^www\./, '');
  var cn = /1688|taobao|tmall|dewu|poizon|yangkeduo|pinduoduo|jd|aliexpress/.test(host);
  var title = meta('og:title') || txt(q('h1')) || txt(q('.sku-name')) || txt(q('[class*="title" i]')) || document.title;
  var priceEl = q('[itemprop="price"], [data-widget="webPrice"] span, [data-test="total-price"], .p-price .price, [class*="price" i] b, [class*="price" i]');
  var price = meta('og:price:amount') || meta('product:price:amount') || txt(priceEl);
  if (!price) { var m2 = document.body.innerText.match(/([0-9][0-9\s.,]{0,12})\s*(¥|₽|руб\.?)/i); if (m2) price = m2[1]; }
  price = String(price || '').replace(/[^\d.,]/g, '').replace(/\s/g, '').replace(',', '.');
  var img = meta('og:image') || (q('img[src*="cbu01"], img[src*="alicdn"], img[src*="ozonstatic"], img[src*="wildberries"], img[src*="avatars.mds"], main img, #pic img, .main-img img') || {}).src || (q('img') || {}).src || '';
  return { title: String(title).slice(0, 200), price: price, cur: cn ? 'CNY' : 'RUB', img: img, url: location.href, marketplace: host };
}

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

async function firstPhoto(url) {
  if (!url) return '';
  try {
    var r = await fetch(url, { mode: 'cors' });
    if (!r.ok) return '';
    var b = await r.blob();
    var bmp = await createImageBitmap(b);
    var max = 420, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    var w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.6);
  } catch (e) { return ''; }
}

var DATA = null;

chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
  var tab = tabs && tabs[0];
  if (!tab || !SITES.test(tab.url || '')) { msg('Откройте карточку товара на 1688, Taobao, Ozon, Wildberries или другой поддерживаемой площадке.'); return; }
  chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scrape }, function (res) {
    if (chrome.runtime.lastError || !res || !res[0]) { msg('Не удалось прочитать страницу: ' + (chrome.runtime.lastError ? chrome.runtime.lastError.message : 'пусто'), 'bad'); return; }
    DATA = res[0].result;
    if (!DATA.title && !DATA.price) { msg('На странице не найдены название и цена. Убедитесь, что открыта карточка товара.', 'bad'); return; }
    $('card').style.display = 'flex';
    $('name').textContent = DATA.title || 'Без названия';
    $('price').textContent = DATA.price ? (Number(DATA.price).toLocaleString('ru-RU') + (DATA.cur === 'CNY' ? ' ¥' : ' ₽')) : 'цена не найдена';
    $('mp').textContent = mpName(DATA.marketplace);
    if (DATA.img) $('thumb').src = DATA.img; else $('thumb').style.display = 'none';
    $('go').disabled = false;
    msg('');
  });
});

$('open').onclick = function () { chrome.tabs.create({ url: 'https://cargo-calc.ru/cargo.html' }); };

$('go').onclick = async function () {
  if (!DATA) return;
  $('go').disabled = true;
  msg('Копирую первое фото…');
  DATA.photo = await firstPhoto(DATA.img);
  msg(DATA.photo ? 'Фото скопировано, отправляю в калькулятор…' : 'Фото не скопировалось, отправляю без него…');
  chrome.tabs.query({ url: 'https://cargo-calc.ru/*' }, function (tabs) {
    if (tabs && tabs.length) {
      chrome.tabs.update(tabs[0].id, { active: true });
      chrome.tabs.sendMessage(tabs[0].id, { type: 'CC_EXT_IMPORT', item: DATA }, function () {
        if (chrome.runtime.lastError) { fallback(); return; }
        msg('Готово: товар добавлен в корзину калькулятора.', 'ok');
        window.close();
      });
    } else fallback();
  });
  function fallback() {
    chrome.storage.local.set({ pendingImport: DATA }, function () {
      chrome.tabs.create({ url: 'https://cargo-calc.ru/cargo.html' });
      msg('Калькулятор не был открыт: открою его и добавлю товар автоматически.', 'ok');
      window.close();
    });
  }
};
