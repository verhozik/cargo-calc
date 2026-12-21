/* cart-v2.js — логика корзины. Версия 3.
   Без парсера: ссылки и цены вводятся вручную.
   Происхождение предложения (Китай/Россия): для РФ карго и комиссия не начисляются,
   добавляется доставка по РФ; для Китая сохраняется полная цепочка.
   Хэштеги вместо групп, история цен, фильтр «подешевело», параметры расчёта корзины. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, N = U.N;
  var CT = C.CT = {};
  var KEY = 'cargo_cart_v2';

  CT.MODES = {
    shopping: { name: 'Закупки', desc: 'Покупки для себя и через посредников' },
    pro: { name: 'Профи', desc: 'Для логистов и выкупщиков' }
  };
  CT.DEFAULT_LISTS = [
    { id: 'want', name: 'Хочу', order: 1 },
    { id: 'compare', name: 'Сравниваю', order: 2 },
    { id: 'ship', name: 'В посылку', order: 3 },
    { id: 'done', name: 'Куплено', order: 4 }
  ];
  CT.DEFAULT_GROUPS = [
    { id: 'electronics', name: 'Электроника' },
    { id: 'clothing', name: 'Одежда' },
    { id: 'home', name: 'Для дома' },
    { id: 'gifts', name: 'Подарки' },
    { id: 'other', name: 'Разное' }
  ];
  CT.MARKETPLACES = {
    china: {
      taobao: { name: 'Taobao', currency: 'CNY', origin: 'cn', days: 35 },
      pdd: { name: 'Pinduoduo', currency: 'CNY', origin: 'cn', days: 35 },
      '1688': { name: '1688', currency: 'CNY', origin: 'cn', days: 30 }
    },
    russia: {
      ozon: { name: 'Ozon', currency: 'RUB', origin: 'ru', days: 5 },
      wildberries: { name: 'Wildberries', currency: 'RUB', origin: 'ru', days: 4 },
      yandex: { name: 'Яндекс.Маркет', currency: 'RUB', origin: 'ru', days: 6 },
      megamarket: { name: 'МегаМаркет', currency: 'RUB', origin: 'ru', days: 6 }
    }
  };
  CT.mpInfo = function (key) {
    return CT.MARKETPLACES.china[key] || CT.MARKETPLACES.russia[key] || null;
  };
  CT.mpName = function (key) {
    var m = CT.mpInfo(key);
    return m ? m.name : (key === 'manual' ? 'Вручную' : (key || 'Вручную'));
  };

  /* ---------- нормализация предложения ---------- */
  function normOffer(o) {
    if (!o) return false;
    var changed = false;
    var hasC = o.priceCNY != null && o.priceCNY !== '';
    var hasR = o.priceRUB != null && o.priceRUB !== '';
    if (!hasC && !hasR && N(o.price) > 0) {
      var r = E.rates(null);
      if (o.currency === 'RUB') o.priceRUB = String(o.price);
      else if (o.currency === 'USD') o.priceRUB = String(Math.round(N(o.price) * r.usd * 100) / 100);
      else if (o.currency === 'USDT') o.priceRUB = String(Math.round(N(o.price) * r.usdt * 100) / 100);
      else o.priceCNY = String(o.price);
      changed = true;
    }
    if (o.price == null || o.price === '') {
      if (N(o.priceCNY) > 0) { o.price = N(o.priceCNY); o.currency = 'CNY'; changed = true; }
      else if (N(o.priceRUB) > 0) { o.price = N(o.priceRUB); o.currency = 'RUB'; changed = true; }
    }
    if (!o.currency) { o.currency = N(o.priceRUB) > 0 ? 'RUB' : 'CNY'; changed = true; }
    if (!o.origin) {
      var m = CT.mpInfo(o.marketplace);
      o.origin = m ? m.origin : (o.currency === 'RUB' ? 'ru' : 'cn');
      changed = true;
    }
    if (o.days == null || o.days === '') {
      var m2 = CT.mpInfo(o.marketplace);
      o.days = m2 ? m2.days : (o.origin === 'ru' ? 5 : 30);
      changed = true;
    }
    return changed;
  }
  CT.normOffer = normOffer;

  /* ---------- параметры расчёта корзины ---------- */
  var baseCp = E.cp;
  E.cp = function () {
    var p = baseCp();
    p.commBase = (S.settings.cart && S.settings.cart.commBase) || 'goods_delivery';
    return p;
  };

  /* ---------- честный расчёт предложения с учётом происхождения ---------- */
  E.offerCalc = function (it, o, p) {
    var q = Math.max(1, parseInt(it.qty) || 1), w = N(it.weightTotal);
    var gK = Math.round((N(o.priceRUB) || N(o.priceCNY) * p.rate) * 100);
    var origin = o.origin || (CT.mpInfo(o.marketplace) || {}).origin || 'cn';
    var chK = 0, caK = 0, cmK = 0, rfK = 0;
    if (origin === 'ru') {
      rfK = Math.round(N(o.rfDelivery) * 100);
    } else {
      chK = Math.round(N(o.chinaDelivery) * p.rate * 100);
      caK = Math.round(w * p.tariff * p.rate * 100);
      var baseK = p.commBase === 'goods' ? gK : gK + chK + caK;
      cmK = Math.round(baseK * (p.comm / 100));
    }
    var totK = gK + chK + caK + cmK + rfK;
    return {
      goods: gK / 100, china: chK / 100, cargo: caK / 100, comm: cmK / 100, rf: rfK / 100,
      total: totK / 100, per: (totK / 100) / q, q: q,
      origin: origin, days: N(o.days) || 0, rating: N(o.rating) || 0
    };
  };

  /* ---------- состояние ---------- */
  CT.init = function () {
    var saved = U.read(KEY, null);
    if (saved && Array.isArray(saved.items)) S.cartV2 = saved;
    else if (!S.cartV2) {
      S.cartV2 = { mode: 'shopping', items: [], customLists: [], customGroups: [],
        currentList: 'want', currentTag: null, filter: 'all', history: [], openOffers: {},
        cols: 'auto', migrated: false, savedAt: 0 };
      if (S.cart && S.cart.length) { CT.migrateFromLegacy(); S.cartV2.migrated = true; }
    }
    var d = S.cartV2;
    d.customLists = d.customLists || []; d.customGroups = d.customGroups || [];
    d.history = d.history || []; d.openOffers = d.openOffers || {};
    d.cols = d.cols || 'auto'; d.currentList = d.currentList || 'want';
    d.mode = d.mode || 'shopping'; d.filter = d.filter || 'all';
    if (d.currentGroup && !d.currentTag) { d.currentTag = null; }
    var dirty = false;
    d.items.forEach(function (it) {
      it.offers = it.offers || [];
      it.offers.forEach(function (o) { if (normOffer(o)) dirty = true; });
      if (!Array.isArray(it.tags)) {
        var g = CT.getGroup(it.group);
        it.tags = (g && it.group !== 'other') ? [g.name] : [];
        dirty = true;
      }
      it.priceHistory = it.priceHistory || [];
    });
    if (dirty) CT.save();
  };

  CT.save = function () {
    var d = S.cartV2;
    d.items.forEach(function (it) {
      var b = CT.getBestOffer(it.id);
      var per = b ? Math.round(b.calc.per * 100) / 100 : 0;
      var h = it.priceHistory || (it.priceHistory = []);
      var last = h.length ? h[h.length - 1].per : null;
      if (per > 0 && (last === null || Math.abs(last - per) > 0.005)) {
        h.push({ t: Date.now(), per: per });
        if (h.length > 60) h.splice(0, h.length - 60);
      }
    });
    d.savedAt = Date.now();
    U.write(KEY, d);
    C.store.persist();
  };
  CT.load = function () { var s = U.read(KEY, null); if (s && Array.isArray(s.items)) S.cartV2 = s; };

  CT.migrateFromLegacy = function () {
    S.cart.forEach(function (item) {
      var offers = (item.offers || []).map(function (o) { var c = Object.assign({}, o); normOffer(c); return c; });
      CT.addItem({ name: item.name, qty: item.qty || 1, weightTotal: item.weightTotal, note: item.note,
        priceCNY: '', priceRUB: '', marketplaceUrl: '', photos: [], defect: false,
        offers: offers, list: 'want', group: 'other' });
    });
    C.fx.toast('Корзина обновлена до новой версии');
  };

  /* ---------- режимы ---------- */
  CT.getMode = function () { return S.cartV2.mode || 'shopping'; };
  CT.setMode = function (m) { if (!CT.MODES[m]) return; S.cartV2.mode = m; CT.save(); C.render(); C.fx.toast('Режим: ' + CT.MODES[m].name); };
  CT.isPro = function () { return CT.getMode() === 'pro'; };
  CT.isShopping = function () { return CT.getMode() === 'shopping'; };

  /* ---------- списки ---------- */
  CT.getLists = function () {
    return CT.DEFAULT_LISTS.concat(S.cartV2.customLists || []).sort(function (a, b) { return (a.order || 999) - (b.order || 999); });
  };
  CT.getList = function (id) { return CT.getLists().find(function (l) { return l.id === id; }) || null; };
  CT.addList = function (name) {
    if (!name) { name = prompt('Название списка', 'Мой список'); if (!name) return null; }
    var l = { id: 'custom_' + Date.now(), name: name.trim(), order: 10 + (S.cartV2.customLists || []).length };
    S.cartV2.customLists.push(l); CT.save(); C.render(); return l;
  };
  CT.renameList = function (id) {
    var l = CT.getList(id); if (!l) return;
    var n = prompt('Новое название', l.name); if (!n || !n.trim()) return;
    l.name = n.trim(); CT.save(); C.render();
  };
  CT.removeList = function (id) {
    if (CT.DEFAULT_LISTS.find(function (l) { return l.id === id; })) { C.fx.toast('Нельзя удалить базовый список'); return false; }
    if (!confirm('Удалить список? Товары переместятся в «Хочу»')) return false;
    CT.getItemsInList(id).forEach(function (it) { CT.moveItemToList(it.id, 'want'); });
    S.cartV2.customLists = S.cartV2.customLists.filter(function (l) { return l.id !== id; });
    if (S.cartV2.currentList === id) S.cartV2.currentList = 'want';
    CT.save(); C.render(); return true;
  };

  /* ---------- хэштеги ---------- */
  CT.getGroups = function () { return CT.DEFAULT_GROUPS.concat(S.cartV2.customGroups || []); };
  CT.getGroup = function (id) { return CT.getGroups().find(function (g) { return g.id === id; }) || null; };
  CT.addGroup = function (name) {
    if (!name) { name = prompt('Название группы', 'Моя группа'); if (!name) return null; }
    var g = { id: 'group_' + Date.now(), name: name.trim() };
    S.cartV2.customGroups.push(g); CT.save(); C.render(); return g;
  };
  CT.removeGroup = function (id) {
    if (CT.DEFAULT_GROUPS.find(function (g) { return g.id === id; })) { C.fx.toast('Нельзя удалить базовую группу'); return false; }
    S.cartV2.customGroups = S.cartV2.customGroups.filter(function (g) { return g.id !== id; });
    CT.save(); C.render(); return true;
  };
  CT.itemTags = function (it) { return Array.isArray(it.tags) ? it.tags : []; };
  CT.tagCounts = function (lid) {
    var m = {};
    CT.getItemsInList(lid || S.cartV2.currentList).forEach(function (it) {
      CT.itemTags(it).forEach(function (t) { m[t] = (m[t] || 0) + 1; });
    });
    return m;
  };
  CT.allTags = function () {
    var m = {};
    S.cartV2.items.forEach(function (it) { CT.itemTags(it).forEach(function (t) { m[t] = (m[t] || 0) + 1; }); });
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a] || a.localeCompare(b, 'ru'); });
  };
  CT.parseTags = function (str) {
    return String(str || '').split(/[,#;]/).map(function (s) { return s.trim().replace(/^#/, ''); })
      .filter(function (s, i, arr) { return s && arr.indexOf(s) === i; }).slice(0, 12);
  };

  /* ---------- товары ---------- */
  CT.addItem = function (d) {
    var it = { id: Date.now() + Math.random(), name: d.name || 'Товар', qty: d.qty || 1,
      weightTotal: d.weightTotal || '', priceCNY: d.priceCNY || '', priceRUB: d.priceRUB || '',
      note: d.note || '', marketplaceUrl: d.marketplaceUrl || '', photos: d.photos || [],
      defect: !!d.defect, offers: d.offers || [], tags: d.tags || [],
      list: d.list || 'want', group: d.group || 'other', priceHistory: [],
      createdAt: Date.now(), updatedAt: Date.now() };
    S.cartV2.items.push(it); CT.save(); return it;
  };
  CT.getItem = function (id) { return S.cartV2.items.find(function (x) { return String(x.id) === String(id); }) || null; };
  CT.removeItem = function (id) { S.cartV2.items = S.cartV2.items.filter(function (x) { return String(x.id) !== String(id); }); CT.save(); };
  CT.updateItem = function (id, d) {
    var it = CT.getItem(id); if (!it) return null;
    Object.keys(d).forEach(function (k) { it[k] = d[k]; });
    it.updatedAt = Date.now(); CT.save(); return it;
  };
  CT.moveItemToList = function (id, lid) {
    var it = CT.getItem(id); if (!it) return false;
    if (!CT.getList(lid)) { C.fx.toast('Список не найден'); return false; }
    it.list = lid; it.updatedAt = Date.now(); CT.save(); return true;
  };
  CT.setItemGroup = function (id, gid) {
    var it = CT.getItem(id); if (!it) return false;
    it.group = gid; it.updatedAt = Date.now(); CT.save(); return true;
  };
  CT.priceDelta = function (it) {
    var h = it.priceHistory || [];
    if (h.length < 2) return null;
    var a = h[h.length - 2].per, b = h[h.length - 1].per;
    if (!(a > 0) || !(b > 0)) return null;
    return Math.round((b - a) * 100) / 100;
  };

  /* ---------- предложения ---------- */
  CT.addOffer = function (itemId, offer) {
    var it = CT.getItem(itemId); if (!it) return false;
    var o = { id: Date.now() + Math.random(), marketplace: offer.marketplace || 'manual',
      supplier: offer.supplier || '', url: offer.url || '', price: offer.price || 0,
      currency: offer.currency || 'CNY', chinaDelivery: offer.chinaDelivery || 0,
      rfDelivery: offer.rfDelivery || 0, days: offer.days, rating: offer.rating || 0,
      origin: offer.origin || '', note: offer.note || '', createdAt: Date.now() };
    normOffer(o);
    it.offers.push(o);
    if (it.offers.length === 1) {
      if (o.priceCNY) it.priceCNY = o.priceCNY;
      if (o.priceRUB) it.priceRUB = o.priceRUB;
      it.marketplaceUrl = o.url || it.marketplaceUrl;
    }
    it.updatedAt = Date.now();
    if (it.offers.length === 2 && it.list === 'want') it.list = 'compare';
    CT.save(); return o;
  };
  CT.updateOffer = function (itemId, oid, patch) {
    var it = CT.getItem(itemId); if (!it) return false;
    var o = it.offers.find(function (x) { return String(x.id) === String(oid); });
    if (!o) return false;
    Object.keys(patch).forEach(function (k) { o[k] = patch[k]; });
    if (patch.price != null) { o.priceCNY = ''; o.priceRUB = ''; }
    normOffer(o);
    it.updatedAt = Date.now(); CT.save(); return true;
  };
  CT.removeOffer = function (itemId, oid) {
    var it = CT.getItem(itemId); if (!it) return false;
    it.offers = it.offers.filter(function (o) { return String(o.id) !== String(oid); });
    it.updatedAt = Date.now(); CT.save(); return true;
  };
  CT.getBestOffer = function (itemId) {
    var it = CT.getItem(itemId); if (!it) return null;
    var p = E.cp();
    if (!it.offers.length) {
      if (N(it.priceCNY) > 0 || N(it.priceRUB) > 0) {
        var o0 = { supplier: 'Основная цена', url: it.marketplaceUrl, price: N(it.priceCNY) || N(it.priceRUB),
          currency: N(it.priceCNY) > 0 ? 'CNY' : 'RUB', chinaDelivery: 0, priceCNY: it.priceCNY, priceRUB: it.priceRUB,
          origin: N(it.priceRUB) > 0 && !N(it.priceCNY) ? 'ru' : 'cn', days: 0 };
        return { offer: o0, calc: E.offerCalc(it, o0, p) };
      }
      return null;
    }
    var best = null, bp = Infinity;
    it.offers.forEach(function (o) {
      var c = E.offerCalc(it, o, p);
      if (c.per < bp) { bp = c.per; best = { offer: o, calc: c }; }
    });
    return best;
  };

  /* ---------- выборки и статистика ---------- */
  CT.getItemsInList = function (lid) { return S.cartV2.items.filter(function (i) { return i.list === lid; }); };
  CT.getItemsInGroup = function (gid) { return S.cartV2.items.filter(function (i) { return i.group === gid; }); };
  CT.getFilteredItems = function () {
    var items = S.cartV2.items.slice();
    if (S.cartV2.currentList) items = items.filter(function (i) { return i.list === S.cartV2.currentList; });
    if (S.cartV2.currentTag) items = items.filter(function (i) { return CT.itemTags(i).indexOf(S.cartV2.currentTag) >= 0; });
    var f = S.cartV2.filter || 'all';
    if (f === 'cheap') items = items.filter(function (i) { var d = CT.priceDelta(i); return d !== null && d < 0; });
    if (f === 'multi') items = items.filter(function (i) { return (i.offers || []).length > 1; });
    if (f === 'noprice') items = items.filter(function (i) { var b = CT.getBestOffer(i.id); return !b || b.calc.total <= 0; });
    if (S.cartQ) {
      var q = S.cartQ.toLowerCase();
      items = items.filter(function (i) {
        var hay = (i.name + ' ' + (i.note || '') + ' ' + CT.itemTags(i).join(' ')).toLowerCase();
        (i.offers || []).forEach(function (o) { hay += ' ' + (o.supplier || '') + ' ' + (o.url || ''); });
        return hay.indexOf(q) >= 0;
      });
    }
    items.sort(function (a, b) {
      if (S.cartSort === 'name') return String(a.name).localeCompare(String(b.name), 'ru');
      if (S.cartSort === 'price') {
        var pa = CT.getBestOffer(a.id), pb = CT.getBestOffer(b.id);
        return (pb ? pb.calc.per : 0) - (pa ? pa.calc.per : 0);
      }
      if (S.cartSort === 'date') return b.createdAt - a.createdAt;
      if (S.cartSort === 'manual') return S.cartV2.items.indexOf(a) - S.cartV2.items.indexOf(b);
      return b.updatedAt - a.updatedAt;
    });
    return items;
  };
  CT.getStats = function (lid) {
    var items = lid ? CT.getItemsInList(lid) : S.cartV2.items;
    var p = E.cp();
    var s = { items: items.length, offers: 0, totalQty: 0, totalWeight: 0, totalPrice: 0, totalSavings: 0, cheaper: 0 };
    items.forEach(function (it) {
      s.offers += (it.offers || []).length;
      s.totalQty += parseInt(it.qty) || 1;
      s.totalWeight += N(it.weightTotal);
      var d = CT.priceDelta(it); if (d !== null && d < 0) s.cheaper++;
      var best = CT.getBestOffer(it.id);
      if (best) {
        s.totalPrice += best.calc.total;
        if (it.offers.length > 1) {
          var wp = 0;
          it.offers.forEach(function (o) { var c = E.offerCalc(it, o, p); if (c.per > wp) wp = c.per; });
          s.totalSavings += (wp - best.calc.per) * best.calc.q;
        }
      }
    });
    return s;
  };

  /* ---------- перемещения и история ---------- */
  CT.moveToWant = function (id) { CT.moveItemToList(id, 'want'); C.fx.toast('Перемещено в «Хочу»'); C.render(); };
  CT.moveToCompare = function (id) { CT.moveItemToList(id, 'compare'); C.fx.toast('Перемещено в «Сравниваю»'); C.render(); };
  CT.moveToShip = function (id) { CT.moveItemToList(id, 'ship'); C.fx.toast('Перемещено в «В посылку»'); C.render(); };
  CT.moveToDone = function (id) {
    CT.moveItemToList(id, 'done');
    var it = CT.getItem(id);
    if (it) S.cartV2.history.push({ itemId: it.id, name: it.name, qty: it.qty, priceCNY: it.priceCNY, priceRUB: it.priceRUB, offers: it.offers, date: Date.now() });
    CT.save(); C.fx.toast('Отмечено как «Куплено»'); C.render();
  };
  CT.orderAgain = function (hid) {
    var h = S.cartV2.history.find(function (x) { return String(x.itemId) === String(hid); });
    if (!h) return;
    CT.addItem({ name: h.name, qty: h.qty, priceCNY: h.priceCNY, priceRUB: h.priceRUB, offers: JSON.parse(JSON.stringify(h.offers || [])), list: 'want', group: 'other' });
    C.fx.toast('Товар добавлен в «Хочу»'); C.render();
  };

  /* ---------- массовые операции ---------- */
  CT.selectAllInList = function (lid) { S.cartSel = S.cartSel || {}; CT.getItemsInList(lid).forEach(function (i) { S.cartSel[i.id] = true; }); C.render(); };
  CT.deselectAll = function () { S.cartSel = {}; C.render(); };
  CT.getSelectedItems = function () { return S.cartV2.items.filter(function (i) { return S.cartSel && S.cartSel[i.id]; }); };
  CT.moveSelectedToList = function (lid) {
    var items = CT.getSelectedItems(); if (!items.length) { C.fx.toast('Выберите товары'); return; }
    items.forEach(function (i) { CT.moveItemToList(i.id, lid); });
    S.cartSel = {}; C.fx.toast('Перемещено товаров: ' + items.length); C.render();
  };
  CT.removeSelected = function () {
    var items = CT.getSelectedItems(); if (!items.length) { C.fx.toast('Выберите товары'); return; }
    if (!confirm('Удалить ' + items.length + ' товаров?')) return;
    items.forEach(function (i) { CT.removeItem(i.id); });
    S.cartSel = {}; C.fx.toast('Удалено товаров: ' + items.length); C.render();
  };

  /* ---------- коробка из корзины ---------- */
  CT.createBoxFromList = function (lid) {
    var items = CT.getItemsInList(lid || S.cartV2.currentList);
    if (!items.length) { C.fx.toast('В списке нет товаров'); return; }
    if (C.auth.locked() && S.boxes.length >= 1) { C.fx.toast('На бесплатном тарифе доступна 1 коробка'); return; }
    var p = E.cp();
    var box = E.blankBox();
    box.name = 'Из корзины ' + new Date().toLocaleDateString('ru-RU');
    box.rateCNY = String(p.rate);
    var hasCn = false, hasRu = false, cnWeight = 0, chinaSum = 0;
    var trackItems = items.map(function (it) {
      var best = CT.getBestOffer(it.id);
      var o = best ? best.offer : {};
      var origin = o.origin || 'cn';
      if (origin === 'ru') hasRu = true; else { hasCn = true; cnWeight += N(it.weightTotal); chinaSum += N(o.chinaDelivery); }
      return {
        name: it.name, qty: it.qty,
        weightTotal: origin === 'ru' ? '0' : (it.weightTotal || ''),
        priceCNY: o.priceCNY || it.priceCNY || '', priceRUB: o.priceRUB || it.priceRUB || '',
        note: (it.note ? it.note + ' ' : '') + (origin === 'ru' ? '[Куплено в РФ, карго не требуется]' : ''),
        marketplaceUrl: o.url || it.marketplaceUrl || '',
        customRate: '', targetPrice: '', defect: false, photos: (it.photos || []).slice()
      };
    });
    if (hasCn) {
      box.tariff = { name: 'Тариф корзины', amount: p.tariff, currency: 'CNY' };
      box.totalWeight = String(Math.round(cnWeight * 1000) / 1000);
      if (!hasRu) { box.commission = String(p.comm); box.commBase = p.commBase; }
      else box.commission = '';
    } else { box.tariff = null; box.commission = ''; }
    box.tracks.push({ id: Date.now() + Math.random(), trackCode: 'Из корзины', weight: '',
      chinaDelivery: chinaSum > 0 ? String(Math.round(chinaSum * 100) / 100) : '',
      length: '', width: '', height: '', items: trackItems });
    S.boxes.push(box);
    var batch = Date.now();
    var prev = items.map(function (it) { return { id: it.id, list: it.list }; });
    items.forEach(function (it) {
      it.list = 'done'; it.updatedAt = Date.now();
      S.cartV2.history.push({ batch: batch, itemId: it.id, name: it.name, qty: it.qty, priceCNY: it.priceCNY, priceRUB: it.priceRUB, offers: it.offers, date: Date.now() });
    });
    S.boxId = box.id; S.view = 'editor';
    CT.save(); C.store.persist(); C.render();
    C.fx.toast('Создана коробка: ' + items.length + ' товаров', function () {
      S.boxes = S.boxes.filter(function (b) { return b.id !== box.id; });
      prev.forEach(function (pl) { var it = CT.getItem(pl.id); if (it) it.list = pl.list; });
      S.cartV2.history = S.cartV2.history.filter(function (h) { return h.batch !== batch; });
      CT.save(); C.render();
    });
  };

  /* ---------- заявка выкупщику (запасной вариант) ---------- */
  CT.buyerRequest = function (lid) {
    var items = lid ? CT.getItemsInList(lid) : CT.getFilteredItems();
    if (!items.length) { C.fx.toast('Нет товаров для заявки'); return; }
    var bySup = {};
    items.forEach(function (it) {
      var best = CT.getBestOffer(it.id); if (!best) return;
      var sup = best.offer.supplier || 'Поставщик';
      (bySup[sup] = bySup[sup] || []).push({ name: it.name, qty: parseInt(it.qty) || 1, price: best.offer.price, cur: best.offer.currency, url: best.offer.url, china: best.offer.chinaDelivery, days: best.calc.days, origin: best.calc.origin });
    });
    var text = 'Заявка выкупщику\n\n';
    Object.keys(bySup).forEach(function (s) {
      text += 'Поставщик: ' + s + '\n';
      bySup[s].forEach(function (x) {
        text += '· ' + x.name + ' — ' + x.qty + ' шт';
        if (x.price) text += ' × ' + x.price + ' ' + x.cur;
        if (x.origin === 'cn' && x.china) text += ' · доставка по Китаю ' + x.china + ' ¥';
        if (x.days) text += ' · срок ' + x.days + ' дн';
        text += '\n'; if (x.url) text += '  ' + x.url + '\n';
      });
      text += '\n';
    });
    var st = CT.getStats(lid);
    text += 'Итого: ' + U.fmt(st.totalPrice) + ' ₽';
    if (st.totalSavings > 0) text += '\nЭкономия на сравнении: ' + U.fmt(st.totalSavings) + ' ₽';
    text += C.brand.textFooter();
    C.A.open('Заявка выкупщику',
      '<textarea id="buyerText" rows="20" style="width:100%;font-family:monospace;font-size:13px">' + U.esc(text) + '</textarea>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="buyerCopy">Копировать</button><button class="btn" id="buyerTxt">Скачать .txt</button></div>');
    U.$('buyerCopy').onclick = function () {
      var ta = U.$('buyerText'); ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
      else C.fx.toast('Скопируйте вручную');
    };
    U.$('buyerTxt').onclick = function () { U.download('zayavka.txt', U.$('buyerText').value, 'text/plain;charset=utf-8'); };
  };

  /* ---------- экспорт и импорт ---------- */
  CT.exportList = function (lid) {
    var items = CT.getItemsInList(lid);
    if (!items.length) { C.fx.toast('Список пуст'); return; }
    var head = ['Название', 'Кол-во', 'Вес кг', 'Цена ¥', 'Цена ₽', 'Поставщик', 'Ссылка', 'Хэштеги', 'Срок дн'];
    var rows = items.map(function (it) {
      var best = CT.getBestOffer(it.id);
      return [it.name, it.qty, it.weightTotal || '',
        it.priceCNY || (best && best.offer.currency === 'CNY' ? String(best.offer.price) : ''),
        it.priceRUB || (best && best.offer.currency === 'RUB' ? String(best.offer.price) : ''),
        best ? best.offer.supplier : '', best ? best.offer.url : it.marketplaceUrl,
        CT.itemTags(it).join(', '), best ? best.calc.days : ''];
    });
    var text = C.brand.csvHeader()
      + [head].concat(rows).map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n')
      + C.brand.textFooter();
    var l = CT.getList(lid);
    U.download('cart-' + (l ? l.name : 'list') + '.csv', '﻿' + text, 'text/csv;charset=utf-8');
    C.fx.toast('CSV скачан');
  };
  CT.importFromFile = function () {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.csv';
    inp.onchange = function () {
      var file = inp.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = function (e) {
        try {
          var lines = String(e.target.result).split('\n').filter(function (l) { return l.trim(); });
          var n = 0;
          for (var i = 1; i < lines.length; i++) {
            var cols = lines[i].split(';').map(function (c) { return c.replace(/"/g, '').trim(); });
            if (cols.length >= 2 && cols[0] && cols[0].indexOf('Карго Калькулятор') < 0) {
              CT.addItem({ name: cols[0], qty: parseInt(cols[1]) || 1, weightTotal: cols[2] || '',
                priceCNY: cols[3] || '', priceRUB: cols[4] || '', marketplaceUrl: cols[6] || '',
                tags: CT.parseTags(cols[7] || ''), list: 'want', group: 'other' });
              n++;
            }
          }
          C.render(); C.fx.toast('Импортировано товаров: ' + n);
        } catch (err) { C.fx.toast('Ошибка импорта: ' + err.message); }
      };
      reader.readAsText(file, 'UTF-8');
    };
    inp.click();
  };

  CT.init();
})(window.CC);
