/* cart-v2.js — новая корзина с двумя режимами, списками, группами и сравнением маркетплейсов.
   Режимы: 'personal' (для себя) и 'pro' (профи для логистов).
   Списки: 4 базовых + пользовательские.
   Группы: предустановленные + свои.
   Маркетплейсы: Китай (1688, Taobao, Pinduoduo) + Россия (Ozon, WB, YM, MM). */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E;
  var CT = C.CT = {};

  // ---------- НАСТРОЙКИ ----------
  CT.MODES = {
    personal: { name: 'Для себя', icon: '🛍️', desc: 'Покупки для себя и семьи' },
    pro: { name: 'Профи', icon: '💼', desc: 'Для логистов и выкупщиков' }
  };

  CT.DEFAULT_LISTS = [
    { id: 'want', name: 'Хочу', icon: '🛍️', order: 1 },
    { id: 'compare', name: 'Сравниваю', icon: '⚖️', order: 2 },
    { id: 'ship', name: 'В посылку', icon: '📦', order: 3 },
    { id: 'done', name: 'Куплено', icon: '✅', order: 4 }
  ];

  CT.DEFAULT_GROUPS = [
    { id: 'electronics', name: 'Электроника', icon: '📱' },
    { id: 'clothing', name: 'Одежда', icon: '👕' },
    { id: 'home', name: 'Для дома', icon: '🏠' },
    { id: 'gifts', name: 'Подарки', icon: '🎁' },
    { id: 'other', name: 'Разное', icon: '📦' }
  ];

  CT.MARKETPLACES = {
    china: {
      taobao: { name: 'Taobao', icon: '🟠', currency: 'CNY' },
      pdd: { name: 'Pinduoduo', icon: '🟡', currency: 'CNY' },
      '1688': { name: '1688', icon: '🔴', currency: 'CNY' }
    },
    russia: {
      ozon: { name: 'Ozon', icon: '🔵', currency: 'RUB' },
      wildberries: { name: 'Wildberries', icon: '🟣', currency: 'RUB' },
      yandex: { name: 'Яндекс.Маркет', icon: '🟡', currency: 'RUB' },
      megamarket: { name: 'МегаМаркет', icon: '🟢', currency: 'RUB' }
    }
  };

  // ---------- СОСТОЯНИЕ ----------
  CT.init = function () {
    if (!S.cartV2) {
      S.cartV2 = {
        mode: 'personal', // 'personal' или 'pro'
        items: [], // список товаров
        customLists: [], // пользовательские списки
        customGroups: [], // пользовательские группы
        currentList: 'want', // активный список
        currentGroup: null, // активная группа (фильтр)
        history: [] // история покупок для кнопки "Заказать снова"
      };
    }
    // Миграция со старой корзины
    if (S.cart && S.cart.length && !S.cartV2.items.length) {
      CT.migrateFromLegacy();
    }
  };

  CT.save = function () {
    U.write('cargo_cart_v2', S.cartV2);
    C.store.persist();
  };

  CT.load = function () {
    var saved = U.read('cargo_cart_v2', null);
    if (saved) {
      S.cartV2 = saved;
    }
  };

  // ---------- МИГРАЦИЯ ----------
  CT.migrateFromLegacy = function () {
    // Переносим товары из старой корзины в новую
    S.cart.forEach(function (item) {
      CT.addItem({
        name: item.name,
        qty: item.qty || 1,
        weightTotal: item.weightTotal,
        note: item.note,
        offers: item.offers || [],
        list: 'want',
        group: 'other'
      });
    });
    C.fx.toast('Корзина обновлена до новой версии');
    CT.save();
  };

  // ---------- РЕЖИМЫ ----------
  CT.getMode = function () {
    return S.cartV2.mode || 'personal';
  };

  CT.setMode = function (mode) {
    if (!CT.MODES[mode]) return;
    S.cartV2.mode = mode;
    CT.save();
    C.render();
    C.fx.toast('Режим: ' + CT.MODES[mode].name);
  };

  CT.isPro = function () {
    return CT.getMode() === 'pro';
  };

  CT.isPersonal = function () {
    return CT.getMode() === 'personal';
  };

  // ---------- СПИСКИ ----------
  CT.getLists = function () {
    var lists = CT.DEFAULT_LISTS.slice();
    if (S.cartV2.customLists) {
      lists = lists.concat(S.cartV2.customLists);
    }
    return lists.sort(function (a, b) { return (a.order || 999) - (b.order || 999); });
  };

  CT.addList = function (name, icon) {
    if (!name) {
      name = prompt('Название списка', 'Мой список');
      if (!name) return null;
    }
    if (!icon) icon = '📋';
    var id = 'custom_' + Date.now();
    var list = {
      id: id,
      name: name,
      icon: icon,
      order: CT.DEFAULT_LISTS.length + (S.cartV2.customLists || []).length + 1
    };
    S.cartV2.customLists = S.cartV2.customLists || [];
    S.cartV2.customLists.push(list);
    CT.save();
    C.render();
    return list;
  };

  CT.removeList = function (id) {
    // Нельзя удалить базовые списки
    if (CT.DEFAULT_LISTS.find(function (l) { return l.id === id; })) {
      C.fx.toast('Нельзя удалить базовый список');
      return false;
    }
    if (!confirm('Удалить список? Товары переместятся в "Хочу"')) return false;
    
    // Перемещаем товары в "Хочу"
    CT.getItemsInList(id).forEach(function (item) {
      CT.moveItemToList(item.id, 'want');
    });
    
    // Удаляем список
    S.cartV2.customLists = S.cartV2.customLists.filter(function (l) { return l.id !== id; });
    CT.save();
    C.render();
    return true;
  };

  CT.renameList = function (id) {
    var list = CT.getList(id);
    if (!list) return;
    var name = prompt('Новое название', list.name);
    if (!name) return;
    list.name = name;
    CT.save();
    C.render();
  };

  CT.getList = function (id) {
    return CT.getLists().find(function (l) { return l.id === id; });
  };

  // ---------- ГРУППЫ ----------
  CT.getGroups = function () {
    var groups = CT.DEFAULT_GROUPS.slice();
    if (S.cartV2.customGroups) {
      groups = groups.concat(S.cartV2.customGroups);
    }
    return groups;
  };

  CT.addGroup = function (name, icon) {
    if (!name) {
      name = prompt('Название группы', 'Моя группа');
      if (!name) return null;
    }
    if (!icon) icon = '🏷️';
    var id = 'group_' + Date.now();
    var group = { id: id, name: name, icon: icon };
    S.cartV2.customGroups = S.cartV2.customGroups || [];
    S.cartV2.customGroups.push(group);
    CT.save();
    C.render();
    return group;
  };

  CT.removeGroup = function (id) {
    // Нельзя удалить базовые группы
    if (CT.DEFAULT_GROUPS.find(function (g) { return g.id === id; })) {
      C.fx.toast('Нельзя удалить базовую группу');
      return false;
    }
    if (!confirm('Удалить группу? Товары переместятся в "Разное"')) return false;
    
    // Перемещаем товары в "Разное"
    CT.getItemsInGroup(id).forEach(function (item) {
      CT.setItemGroup(item.id, 'other');
    });
    
    // Удаляем группу
    S.cartV2.customGroups = S.cartV2.customGroups.filter(function (g) { return g.id !== id; });
    CT.save();
    C.render();
    return true;
  };

  CT.getGroup = function (id) {
    return CT.getGroups().find(function (g) { return g.id === id; });
  };

  // ---------- ТОВАРЫ ----------
  CT.addItem = function (data) {
    var item = {
      id: Date.now() + Math.random(),
      name: data.name || 'Товар',
      qty: data.qty || 1,
      weightTotal: data.weightTotal || '',
      note: data.note || '',
      offers: data.offers || [],
      list: data.list || 'want',
      group: data.group || 'other',
      image: data.image || null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    S.cartV2.items.push(item);
    CT.save();
    return item;
  };

  CT.getItem = function (id) {
    return S.cartV2.items.find(function (item) { return String(item.id) === String(id); });
  };

  CT.removeItem = function (id) {
    S.cartV2.items = S.cartV2.items.filter(function (item) { return String(item.id) !== String(id); });
    CT.save();
  };

  CT.updateItem = function (id, data) {
    var item = CT.getItem(id);
    if (!item) return null;
    Object.keys(data).forEach(function (key) {
      item[key] = data[key];
    });
    item.updatedAt = Date.now();
    CT.save();
    return item;
  };

  CT.moveItemToList = function (id, listId) {
    var item = CT.getItem(id);
    if (!item) return false;
    if (!CT.getList(listId)) {
      C.fx.toast('Список не найден');
      return false;
    }
    item.list = listId;
    item.updatedAt = Date.now();
    CT.save();
    return true;
  };

  CT.setItemGroup = function (id, groupId) {
    var item = CT.getItem(id);
    if (!item) return false;
    if (!CT.getGroup(groupId)) {
      C.fx.toast('Группа не найдена');
      return false;
    }
    item.group = groupId;
    item.updatedAt = Date.now();
    CT.save();
    return true;
  };

  // ---------- ПРЕДЛОЖЕНИЯ ----------
  CT.addOffer = function (itemId, offer) {
    var item = CT.getItem(itemId);
    if (!item) return false;
    var o = {
      id: Date.now() + Math.random(),
      marketplace: offer.marketplace || 'manual',
      supplier: offer.supplier || '',
      url: offer.url || '',
      price: offer.price || 0,
      currency: offer.currency || 'CNY',
      chinaDelivery: offer.chinaDelivery || 0,
      note: offer.note || '',
      createdAt: Date.now()
    };
    item.offers.push(o);
    item.updatedAt = Date.now();
    
    // Автоматически перемещаем в "Сравниваю" если больше одного предложения
    if (item.offers.length === 2 && item.list === 'want') {
      item.list = 'compare';
    }
    
    CT.save();
    return o;
  };

  CT.removeOffer = function (itemId, offerId) {
    var item = CT.getItem(itemId);
    if (!item) return false;
    item.offers = item.offers.filter(function (o) { return String(o.id) !== String(offerId); });
    item.updatedAt = Date.now();
    CT.save();
    return true;
  };

  CT.getBestOffer = function (itemId) {
    var item = CT.getItem(itemId);
    if (!item || !item.offers.length) return null;
    var p = E.cp();
    var best = null, bestPrice = Infinity;
    item.offers.forEach(function (o) {
      var c = E.offerCalc(item, o, p);
      if (c.per < bestPrice) {
        bestPrice = c.per;
        best = { offer: o, calc: c };
      }
    });
    return best;
  };

  // ---------- ФИЛЬТРАЦИЯ ----------
  CT.getItemsInList = function (listId) {
    return S.cartV2.items.filter(function (item) { return item.list === listId; });
  };

  CT.getItemsInGroup = function (groupId) {
    return S.cartV2.items.filter(function (item) { return item.group === groupId; });
  };

  CT.getFilteredItems = function () {
    var items = S.cartV2.items;
    
    // Фильтр по списку
    if (S.cartV2.currentList) {
      items = items.filter(function (item) { return item.list === S.cartV2.currentList; });
    }
    
    // Фильтр по группе
    if (S.cartV2.currentGroup) {
      items = items.filter(function (item) { return item.group === S.cartV2.currentGroup; });
    }
    
    // Поиск
    if (S.cartQ) {
      var q = S.cartQ.toLowerCase();
      items = items.filter(function (item) {
        var hay = (item.name + ' ' + (item.note || '')).toLowerCase();
        item.offers.forEach(function (o) {
          hay += ' ' + (o.supplier || '') + ' ' + (o.url || '');
        });
        return hay.indexOf(q) >= 0;
      });
    }
    
    // Сортировка
    items.sort(function (a, b) {
      if (S.cartSort === 'name') return String(a.name).localeCompare(String(b.name), 'ru');
      if (S.cartSort === 'price') {
        var pa = CT.getBestOffer(a.id), pb = CT.getBestOffer(b.id);
        return (pb ? pb.calc.per : 0) - (pa ? pa.calc.per : 0);
      }
      if (S.cartSort === 'date') return b.createdAt - a.createdAt;
      return b.updatedAt - a.updatedAt; // по умолчанию: недавно обновлённые
    });
    
    return items;
  };

  // ---------- СТАТИСТИКА ----------
  CT.getStats = function (listId) {
    var items = listId ? CT.getItemsInList(listId) : S.cartV2.items;
    var p = E.cp();
    var stats = {
      items: items.length,
      offers: 0,
      totalQty: 0,
      totalWeight: 0,
      totalPrice: 0,
      totalSavings: 0
    };
    
    items.forEach(function (item) {
      stats.offers += item.offers.length;
      stats.totalQty += parseInt(item.qty) || 1;
      stats.totalWeight += U.N(item.weightTotal);
      
      var best = CT.getBestOffer(item.id);
      if (best) {
        stats.totalPrice += best.calc.total;
        
        // Экономия: разница между лучшим и худшим
        if (item.offers.length > 1) {
          var worst = null, worstPrice = 0;
          item.offers.forEach(function (o) {
            var c = E.offerCalc(item, o, p);
            if (c.per > worstPrice) {
              worstPrice = c.per;
              worst = c;
            }
          });
          if (worst) {
            stats.totalSavings += (worst.total - best.calc.total);
          }
        }
      }
    });
    
    return stats;
  };

  // ---------- ПЕРЕМЕЩЕНИЕ МЕЖДУ СПИСКАМИ ----------
  CT.moveToWant = function (id) {
    CT.moveItemToList(id, 'want');
    C.fx.toast('Перемещено в "Хочу"');
    C.render();
  };

  CT.moveToCompare = function (id) {
    CT.moveItemToList(id, 'compare');
    C.fx.toast('Перемещено в "Сравниваю"');
    C.render();
  };

  CT.moveToShip = function (id) {
    CT.moveItemToList(id, 'ship');
    C.fx.toast('Перемещено в "В посылку"');
    C.render();
  };

  CT.moveToDone = function (id) {
    CT.moveItemToList(id, 'done');
    // Добавляем в историю
    var item = CT.getItem(id);
    if (item) {
      S.cartV2.history.push({
        itemId: item.id,
        name: item.name,
        qty: item.qty,
        offers: item.offers,
        date: Date.now()
      });
    }
    C.fx.toast('Отмечено как "Куплено"');
    C.render();
  };

  CT.orderAgain = function (historyItemId) {
    var hist = S.cartV2.history.find(function (h) { return String(h.itemId) === String(historyItemId); });
    if (!hist) return;
    
    // Создаём копию товара в "Хочу"
    CT.addItem({
      name: hist.name,
      qty: hist.qty,
      offers: hist.offers,
      list: 'want',
      group: 'other'
    });
    
    C.fx.toast('Товар добавлен в "Хочу"');
    C.render();
  };

  // ---------- МАССОВЫЕ ОПЕРАЦИИ ----------
  CT.selectAllInList = function (listId) {
    S.cartSel = S.cartSel || {};
    CT.getItemsInList(listId).forEach(function (item) {
      S.cartSel[item.id] = true;
    });
    C.render();
  };

  CT.deselectAll = function () {
    S.cartSel = {};
    C.render();
  };

  CT.getSelectedItems = function () {
    return S.cartV2.items.filter(function (item) { return S.cartSel && S.cartSel[item.id]; });
  };

  CT.moveSelectedToList = function (listId) {
    var items = CT.getSelectedItems();
    if (!items.length) {
      C.fx.toast('Выберите товары');
      return;
    }
    items.forEach(function (item) {
      CT.moveItemToList(item.id, listId);
    });
    S.cartSel = {};
    C.fx.toast('Перемещено товаров: ' + items.length);
    C.render();
  };

  CT.removeSelected = function () {
    var items = CT.getSelectedItems();
    if (!items.length) {
      C.fx.toast('Выберите товары');
      return;
    }
    if (!confirm('Удалить ' + items.length + ' товаров?')) return;
    items.forEach(function (item) {
      CT.removeItem(item.id);
    });
    S.cartSel = {};
    C.fx.toast('Удалено товаров: ' + items.length);
    C.render();
  };

  // ---------- СОЗДАНИЕ КОРОБКИ ИЗ СПИСКА ----------
  CT.createBoxFromList = function (listId) {
    var items = CT.getItemsInList(listId);
    if (!items.length) {
      C.fx.toast('В списке нет товаров');
      return;
    }
    
    // Создаём новую коробку
    if (C.auth.locked() && S.boxes.length >= 1) {
      C.fx.toast('На бесплатном тарифе доступна 1 коробка');
      return;
    }
    
    var box = E.blankBox();
    box.name = 'Из корзины ' + new Date().toLocaleDateString('ru-RU');
    
    // Создаём трек и добавляем товары
    var track = {
      id: Date.now() + Math.random(),
      trackCode: 'Из корзины',
      weight: '',
      chinaDelivery: '',
      items: items.map(function (item) {
        var best = CT.getBestOffer(item.id);
        return {
          name: item.name,
          priceCNY: best && best.offer.currency === 'CNY' ? String(best.offer.price) : '',
          priceRUB: best && best.offer.currency === 'RUB' ? String(best.offer.price) : '',
          qty: item.qty,
          weightTotal: item.weightTotal,
          note: item.note,
          marketplaceUrl: best ? best.offer.url : '',
          photos: [],
          defect: false
        };
      })
    };
    
    box.tracks.push(track);
    S.boxes.push(box);
    
    // Перемещаем товары в "Куплено"
    items.forEach(function (item) {
      CT.moveToDone(item.id);
    });
    
    // Переключаемся на редактор коробки
    S.boxId = box.id;
    S.view = 'boxes';
    
    C.store.persist();
    C.render();
    C.fx.toast('Создана коробка с ' + items.length + ' товарами');
  };

  // ---------- ЭКСПОРТ ----------
  CT.exportList = function (listId) {
    var items = CT.getItemsInList(listId);
    if (!items.length) {
      C.fx.toast('Список пуст');
      return;
    }
    
    var p = E.cp();
    var head = ['Название', 'Кол-во', 'Вес кг', 'Лучшая цена', 'Валюта', 'Поставщик', 'Ссылка'];
    var rows = items.map(function (item) {
      var best = CT.getBestOffer(item.id);
      return [
        item.name,
        item.qty,
        item.weightTotal || '',
        best ? best.offer.price : '',
        best ? best.offer.currency : '',
        best ? best.offer.supplier : '',
        best ? best.offer.url : ''
      ];
    });
    
    var text = C.brand.csvHeader()
      + [head].concat(rows).map(function (r) {
          return r.map(function (v) { return '"' + String(v).replace(/"/g,'""') + '"'; }).join(';');
        }).join('\n')
      + C.brand.textFooter();
    
    var list = CT.getList(listId);
    U.download('cart-' + (list ? list.name : 'list') + '.csv', '\uFEFF' + text, 'text/csv;charset=utf-8');
    C.fx.toast('CSV скачан');
  };

  // ---------- ИМПОРТ ----------
  CT.importFromFile = function () {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.csv,.xlsx,.xls';
    inp.onchange = function () {
      var file = inp.files[0];
      if (!file) return;
      
      var reader = new FileReader();
      reader.onload = function (e) {
        try {
          // Простой парсер CSV (для XLSX нужен SheetJS)
          if (file.name.endsWith('.csv')) {
            var lines = e.target.result.split('\n').filter(function (l) { return l.trim(); });
            var headers = lines[0].split(';').map(function (h) { return h.replace(/"/g, '').trim(); });
            
            for (var i = 1; i < lines.length; i++) {
              var cols = lines[i].split(';').map(function (c) { return c.replace(/"/g, '').trim(); });
              if (cols.length >= 2) {
                CT.addItem({
                  name: cols[0] || 'Товар',
                  qty: parseInt(cols[1]) || 1,
                  weightTotal: cols[2] || '',
                  list: 'want',
                  group: 'other'
                });
              }
            }
            C.render();
            C.fx.toast('Импортировано товаров: ' + (lines.length - 1));
          } else {
            C.fx.toast('Для Excel файлов нужен дополнительный модуль');
          }
        } catch (err) {
          C.fx.toast('Ошибка импорта: ' + err.message);
        }
      };
      reader.readAsText(file, 'UTF-8');
    };
    inp.click();
  };

  // ---------- ИНИЦИАЛИЗАЦИЯ ----------
  CT.init();
})(window.CC);
