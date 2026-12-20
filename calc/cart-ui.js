/* cart-ui.js — интерфейс корзины: вкладки, группы, карточки товаров, модалки.
   Минималистичный дизайн в стиле быстрого расчёта. Без эмодзи.
   Работает вместе с cart-v2.js (логика) и engine.js (расчёты). */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, CT = C.CT, esc = U.esc, fmt = U.fmt, N = U.N;

  // ---------- ОСНОВНОЙ РЕНДЕР КОРЗИНЫ ----------
  C.V.cart = function () {
    CT.init();
    var h = '<div class="cart-header">'
      + '<h1>Корзина</h1>'
      + C.V.cartModeSwitcher()
      + '</div>'
      + C.V.cartToolbar()
      + C.V.cartLists()
      + C.V.cartGroups()
      + C.V.cartStats()
      + C.V.cartItems()
      + C.V.cartActionBar();
    return h;
  };

  // ---------- ПЕРЕКЛЮЧАТЕЛЬ РЕЖИМОВ ----------
  C.V.cartModeSwitcher = function () {
    var mode = CT.getMode();
    return '<div class="mode-switcher">'
      + '<button class="mode-btn' + (mode === 'shopping' ? ' active' : '') + '" data-mode="shopping">Закупки</button>'
      + '<button class="mode-btn' + (mode === 'pro' ? ' active' : '') + '" data-mode="pro">Профи</button>'
      + '</div>';
  };

  // ---------- ВЕРХНЯЯ ПАНЕЛЬ ----------
  C.V.cartToolbar = function () {
    return '<div class="cart-toolbar">'
      + '<div class="cart-search">'
      + '<input type="search" id="cartSearch" placeholder="Поиск товаров..." value="' + esc(S.cartQ || '') + '">'
      + '</div>'
      + '<div class="cart-sort">'
      + '<select id="cartSortSelect">'
      + '<option value="date"' + (S.cartSort === 'date' ? ' selected' : '') + '>По дате</option>'
      + '<option value="name"' + (S.cartSort === 'name' ? ' selected' : '') + '>По названию</option>'
      + '<option value="price"' + (S.cartSort === 'price' ? ' selected' : '') + '>По цене</option>'
      + '</select>'
      + '</div>'
      + '<button class="btn btn-small" onclick="CC.CT.importFromFile()">Импорт</button>'
      + (C.P ? '<button class="btn btn-small" onclick="CC.P.openUrlParser(null)">Парсер</button>' : '')
      + '<button class="btn btn-small" onclick="CC.CT.addList()">+ Список</button>'
      + '</div>';
  };

  // ---------- ВКЛАДКИ СПИСКОВ ----------
  C.V.cartLists = function () {
    var lists = CT.getLists();
    var current = S.cartV2.currentList || 'want';
    var h = '<div class="cart-lists">';
    lists.forEach(function (l) {
      var count = CT.getItemsInList(l.id).length;
      var active = l.id === current ? ' active' : '';
      h += '<button class="list-tab' + active + '" data-list="' + l.id + '">'
        + '<span class="list-name">' + esc(l.name) + '</span>'
        + '<span class="list-count">' + count + '</span>'
        + '</button>';
    });
    h += '</div>';
    return h;
  };

  // ---------- ГРУППЫ (фильтр) ----------
  C.V.cartGroups = function () {
    var groups = CT.getGroups();
    var current = S.cartV2.currentGroup || null;
    var h = '<div class="cart-groups">'
      + '<button class="group-tab' + (!current ? ' active' : '') + '" data-group="">Все</button>';
    groups.forEach(function (g) {
      var count = CT.getItemsInGroup(g.id).length;
      if (count === 0 && current !== g.id) return;
      var active = g.id === current ? ' active' : '';
      h += '<button class="group-tab' + active + '" data-group="' + g.id + '">'
        + esc(g.name) + ' <small>(' + count + ')</small>'
        + '</button>';
    });
    h += '<button class="group-tab add" onclick="CC.CT.addGroup()">+</button>';
    h += '</div>';
    return h;
  };

  // ---------- СТАТИСТИКА СПИСКА ----------
  C.V.cartStats = function () {
    var stats = CT.getStats(S.cartV2.currentList);
    var list = CT.getList(S.cartV2.currentList);
    if (!stats.items) {
      return '<div class="cart-empty">'
        + '<p>Список «' + esc(list ? list.name : '') + '» пуст</p>'
        + '<p>Добавьте товары из быстрого расчёта или импортируйте из файла.</p>'
        + '</div>';
    }
    return '<div class="cart-stats">'
      + '<div class="stat"><span>Позиций</span><b>' + stats.items + '</b></div>'
      + '<div class="stat"><span>Штук</span><b>' + stats.totalQty + '</b></div>'
      + '<div class="stat"><span>Вес</span><b>' + fmt(stats.totalWeight) + ' кг</b></div>'
      + '<div class="stat"><span>Сумма</span><b>' + fmt(stats.totalPrice) + ' ₽</b></div>'
      + (stats.totalSavings > 0 ? '<div class="stat save"><span>Экономия</span><b>−' + fmt(stats.totalSavings) + ' ₽</b></div>' : '')
      + '</div>';
  };

  // ---------- СПИСОК ТОВАРОВ ----------
  C.V.cartItems = function () {
    var items = CT.getFilteredItems();
    if (!items.length) return '';
    var h = '<div class="cart-items">';
    items.forEach(function (item) {
      h += C.V.cartItemCard(item);
    });
    h += '</div>';
    return h;
  };

  // ---------- КАРТОЧКА ТОВАРА ----------
  C.V.cartItemCard = function (item) {
    var selected = S.cartSel && S.cartSel[item.id] ? ' selected' : '';
    var group = CT.getGroup(item.group);
    var best = CT.getBestOffer(item.id);
    var h = '<div class="cart-item' + selected + '" data-item="' + item.id + '">'
      + '<div class="item-top">'
      + '<label class="item-check"><input type="checkbox" data-cart-sel="' + item.id + '"' + (selected ? ' checked' : '') + '></label>';

    // Фото
    if (item.photos && item.photos.length) {
      h += '<div class="item-photo"><img src="' + item.photos[0] + '" alt=""></div>';
    } else {
      h += '<div class="item-photo placeholder"></div>';
    }

    // Основная инфа
    h += '<div class="item-info">'
      + '<div class="item-name">' + esc(item.name || 'Товар') + '</div>'
      + '<div class="item-meta">';
    if (group) h += '<span class="item-group">' + esc(group.name) + '</span>';
    h += '<span>' + (parseInt(item.qty) || 1) + ' шт</span>';
    if (N(item.weightTotal) > 0) h += '<span>' + fmt(item.weightTotal) + ' кг</span>';
    h += '</div>';

    // Цена
    if (best) {
      h += '<div class="item-price">'
        + '<span class="price-label">Лучшая цена</span>'
        + '<span class="price-value">' + fmt(best.calc.per) + ' ₽/шт</span>'
        + '<span class="price-total">Всего ' + fmt(best.calc.total) + ' ₽</span>'
        + '</div>';
    } else {
      h += '<div class="item-price empty">Нет цены — добавьте предложение</div>';
    }

    h += '</div>'; // item-info
    h += '</div>'; // item-top

    // Предложения
    if (item.offers && item.offers.length) {
      h += '<div class="item-offers">'
        + '<button class="offers-toggle" data-toggle="' + item.id + '">'
        + 'Предложений: ' + item.offers.length + (item.offers.length > 1 ? ' — сравнить' : '')
        + '</button>'
        + '<div class="offers-list" style="display:none" id="offers-' + item.id + '">';
      item.offers.forEach(function (o) {
        var c = E.offerCalc(item, o, E.cp());
        h += '<div class="offer-row">'
          + '<div class="offer-info">'
          + '<b>' + esc(o.supplier || 'Поставщик') + '</b>'
          + (o.marketplace ? ' · ' + esc(o.marketplace) : '')
          + '<small>' + fmt(c.per) + ' ₽/шт · ' + fmt(c.total) + ' ₽</small>'
          + '</div>'
          + '<button class="btn btn-small" data-offer-del="' + item.id + ':' + o.id + '">✕</button>'
          + '</div>';
      });
      h += '</div></div>';
    }

    // Заметка
    if (item.note) {
      h += '<div class="item-note">' + esc(item.note) + '</div>';
    }

    // Действия
    h += '<div class="item-actions">';
    h += '<select class="move-select" data-move="' + item.id + '">'
      + '<option value="">Переместить в список…</option>';
    CT.getLists().forEach(function (l) {
      if (l.id !== item.list) {
        h += '<option value="' + l.id + '">' + esc(l.name) + '</option>';
      }
    });
    h += '</select>';
    h += '<button class="btn btn-small" data-edit="' + item.id + '">Изменить</button>';
    h += '<button class="btn btn-small" data-addoffer="' + item.id + '">+ Предложение</button>';
    h += '<button class="btn btn-small btn-danger" data-del="' + item.id + '">Удалить</button>';
    h += '</div>';

    h += '</div>';
    return h;
  };

  // ---------- НИЖНЯЯ ПАНЕЛЬ ДЕЙСТВИЙ ----------
  C.V.cartActionBar = function () {
    var stats = CT.getStats(S.cartV2.currentList);
    var current = S.cartV2.currentList;
    if (!stats.items) return '';

    var h = '<div class="cart-action-bar">'
      + '<div class="action-left">';

    // Для списка "В посылку" — кнопка создания коробки
    if (current === 'ship') {
      h += '<button class="btn btn-primary" onclick="CC.CT.createBoxFromList(\'ship\')">Создать коробку</button>';
    }

    // Заявка выкупщику: новый модуль buyer.js если есть, иначе старый
    if (C.B) {
      h += '<button class="btn" onclick="CC.B.openDialog(\'' + current + '\')">Заявка выкупщику</button>';
    } else {
      h += '<button class="btn" onclick="CC.CT.buyerRequest(\'' + current + '\')">Заявка выкупщику</button>';
    }
    h += '<button class="btn" onclick="CC.CT.exportList(\'' + current + '\')">Скачать CSV</button>';

    h += '</div></div>';
    return h;
  };

  // ---------- МОДАЛКА: РЕДАКТИРОВАНИЕ ТОВАРА ----------
  C.V.cartEditItem = function (id) {
    var item = CT.getItem(id);
    if (!item) return;
    var groups = CT.getGroups();

    var groupsHtml = groups.map(function (g) {
      return '<option value="' + g.id + '"' + (item.group === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>';
    }).join('');

    C.A.open('Редактирование · ' + item.name,
      '<div class="modal-form">'
      + '<label>Название<input id="eName" type="text" value="' + esc(item.name) + '" style="width:100%"></label>'
      + '<div class="form-row">'
      + '<label>Количество<input id="eQty" type="number" value="' + (item.qty || 1) + '" style="width:100%"></label>'
      + '<label>Вес, кг<input id="eWeight" type="number" step="0.01" value="' + esc(item.weightTotal || '') + '" style="width:100%"></label>'
      + '</div>'
      + '<div class="form-row">'
      + '<label>Цена ¥<input id="ePriceCNY" type="number" step="0.01" value="' + esc(item.priceCNY || '') + '" style="width:100%"></label>'
      + '<label>Цена ₽<input id="ePriceRUB" type="number" step="0.01" value="' + esc(item.priceRUB || '') + '" style="width:100%"></label>'
      + '</div>'
      + '<label>Ссылка на товар<input id="eUrl" type="url" value="' + esc(item.marketplaceUrl || '') + '" style="width:100%"></label>'
      + '<label>Группа<select id="eGroup" style="width:100%">' + groupsHtml + '</select></label>'
      + '<label>Заметка<textarea id="eNote" rows="2" style="width:100%">' + esc(item.note || '') + '</textarea></label>'
      + '<div class="form-row">'
      + '<button class="btn" id="ePhoto" type="button">Добавить фото</button>'
      + (C.P ? '<button class="btn" id="eParse" type="button">Парсер</button>' : '')
      + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:12px">'
      + '<button class="btn" id="eCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="eSave">Сохранить</button>'
      + '</div>'
      + '</div>');

    U.$('eCancel').onclick = C.A.close;

    // Кнопка фото
    U.$('ePhoto').onclick = function () {
      item.photos = item.photos || [];
      if (item.photos.length >= C.PHOTO_MAX) {
        C.fx.toast('Максимум ' + C.PHOTO_MAX + ' фото');
        return;
      }
      var inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/*';
      inp.onchange = function () {
        var file = inp.files[0];
        if (!file) return;
        var r = new FileReader();
        r.onload = function () {
          var img = new Image();
          img.onload = function () {
            var M = C.PHOTO_PX, w = img.width, h = img.height;
            if (w > h) { if (w > M) { h *= M / w; w = M; } }
            else { if (h > M) { w *= M / h; h = M; } }
            var cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(w));
            cv.height = Math.max(1, Math.round(h));
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            item.photos.push(cv.toDataURL('image/jpeg', C.PHOTO_Q));
            CT.updateItem(id, { photos: item.photos });
            C.A.close();
            C.render();
            C.fx.toast('Фото добавлено');
          };
          img.src = r.result;
        };
        r.readAsDataURL(file);
      };
      inp.click();
    };

    // Кнопка парсера (если модуль загружен)
    var parseBtn = U.$('eParse');
    if (parseBtn) {
      parseBtn.onclick = function () {
        C.A.close();
        setTimeout(function () {
          C.P.openUrlParser(id);
        }, 200);
      };
    }

    // Кнопка сохранить
    U.$('eSave').onclick = function () {
      CT.updateItem(id, {
        name: U.$('eName').value,
        qty: U.$('eQty').value || 1,
        weightTotal: U.$('eWeight').value,
        priceCNY: U.$('ePriceCNY').value,
        priceRUB: U.$('ePriceRUB').value,
        marketplaceUrl: U.$('eUrl').value,
        group: U.$('eGroup').value,
        note: U.$('eNote').value
      });
      C.A.close();
      C.render();
      C.fx.toast('Сохранено');
    };
  };

  // ---------- МОДАЛКА: ДОБАВИТЬ ПРЕДЛОЖЕНИЕ ----------
  C.V.cartAddOffer = function (itemId) {
    var item = CT.getItem(itemId);
    if (!item) return;

    var mpHtml = '<optgroup label="Китай">';
    Object.keys(CT.MARKETPLACES.china).forEach(function (k) {
      var mp = CT.MARKETPLACES.china[k];
      mpHtml += '<option value="' + k + '" data-cur="' + mp.currency + '">' + mp.name + '</option>';
    });
    mpHtml += '</optgroup><optgroup label="Россия">';
    Object.keys(CT.MARKETPLACES.russia).forEach(function (k) {
      var mp = CT.MARKETPLACES.russia[k];
      mpHtml += '<option value="' + k + '" data-cur="' + mp.currency + '">' + mp.name + '</option>';
    });
    mpHtml += '</optgroup>';

    C.A.open('Новое предложение · ' + item.name,
      '<div class="modal-form">'
      + '<label>Маркетплейс / поставщик<select id="oMp" style="width:100%">'
      + '<option value="">— Выбрать —</option>'
      + mpHtml
      + '<option value="manual">Ввести вручную</option>'
      + '</select></label>'
      + '<label>Название поставщика<input id="oSup" type="text" placeholder="Pinduoduo, Ozon..." style="width:100%"></label>'
      + '<label>Ссылка<input id="oUrl" type="url" placeholder="https://..." style="width:100%"></label>'
      + '<div class="form-row">'
      + '<label>Цена<input id="oPrice" type="number" step="0.01" style="width:100%"></label>'
      + '<label>Валюта<select id="oCur" style="width:100%">'
      + '<option value="CNY">¥ юани</option>'
      + '<option value="RUB">₽ рубли</option>'
      + '<option value="USD">$ доллары</option>'
      + '</select></label>'
      + '</div>'
      + '<label>Доставка по Китаю, ¥<input id="oChina" type="number" step="0.01" style="width:100%"></label>'
      + '<label>Заметка<textarea id="oNote" rows="2" style="width:100%"></textarea></label>'
      + '<div style="display:flex;gap:8px;margin-top:12px">'
      + '<button class="btn" id="oCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="oSave">Добавить</button>'
      + '</div>'
      + '</div>');

    U.$('oMp').onchange = function () {
      var opt = this.options[this.selectedIndex];
      if (this.value === 'manual') {
        U.$('oSup').value = '';
        U.$('oUrl').value = '';
      } else {
        U.$('oSup').value = opt.textContent.trim();
        U.$('oCur').value = opt.getAttribute('data-cur') || 'CNY';
      }
    };

    U.$('oCancel').onclick = C.A.close;

    U.$('oSave').onclick = function () {
      if (!U.$('oPrice').value) {
        C.fx.toast('Укажите цену');
        return;
      }
      CT.addOffer(itemId, {
        marketplace: U.$('oMp').value,
        supplier: U.$('oSup').value || 'Поставщик',
        url: U.$('oUrl').value,
        price: parseFloat(U.$('oPrice').value) || 0,
        currency: U.$('oCur').value,
        chinaDelivery: parseFloat(U.$('oChina').value) || 0,
        note: U.$('oNote').value
      });
      C.A.close();
      C.render();
      C.fx.toast('Предложение добавлено');
    };
  };

  // ---------- ОБРАБОТЧИКИ СОБЫТИЙ ----------
  document.addEventListener('click', function (e) {
    // Переключение режимов
    var modeBtn = e.target.closest('[data-mode]');
    if (modeBtn) {
      CT.setMode(modeBtn.getAttribute('data-mode'));
      return;
    }

    // Вкладки списков
    var listTab = e.target.closest('[data-list]');
    if (listTab) {
      S.cartV2.currentList = listTab.getAttribute('data-list');
      S.cartSel = {};
      CT.save();
      C.render();
      return;
    }

    // Группы
    var groupTab = e.target.closest('[data-group]');
    if (groupTab) {
      var g = groupTab.getAttribute('data-group');
      S.cartV2.currentGroup = g || null;
      CT.save();
      C.render();
      return;
    }

    // Выбор товара
    var sel = e.target.closest('[data-cart-sel]');
    if (sel) {
      S.cartSel = S.cartSel || {};
      S.cartSel[sel.getAttribute('data-cart-sel')] = sel.checked;
      C.render();
      return;
    }

    // Раскрыть предложения
    var tog = e.target.closest('[data-toggle]');
    if (tog) {
      var id = tog.getAttribute('data-toggle');
      var list = U.$('offers-' + id);
      if (list) list.style.display = list.style.display === 'none' ? 'block' : 'none';
      return;
    }

    // Редактировать товар
    var edit = e.target.closest('[data-edit]');
    if (edit) {
      C.V.cartEditItem(edit.getAttribute('data-edit'));
      return;
    }

    // Добавить предложение
    var addo = e.target.closest('[data-addoffer]');
    if (addo) {
      C.V.cartAddOffer(addo.getAttribute('data-addoffer'));
      return;
    }

    // Удалить предложение
    var delo = e.target.closest('[data-offer-del]');
    if (delo) {
      var parts = delo.getAttribute('data-offer-del').split(':');
      CT.removeOffer(parts[0], parts[1]);
      C.render();
      C.fx.toast('Предложение удалено');
      return;
    }

    // Удалить товар
    var del = e.target.closest('[data-del]');
    if (del) {
      if (confirm('Удалить товар?')) {
        CT.removeItem(del.getAttribute('data-del'));
        C.render();
        C.fx.toast('Товар удалён');
      }
      return;
    }
  }, true);

  // Смена списка у товара
  document.addEventListener('change', function (e) {
    var move = e.target.closest('[data-move]');
    if (move && move.value) {
      var id = move.getAttribute('data-move');
      var to = move.value;
      CT.moveItemToList(id, to);
      var list = CT.getList(to);
      C.fx.toast('Перемещено в «' + (list ? list.name : to) + '»');
      C.render();
    }

    if (e.target.id === 'cartSortSelect') {
      S.cartSort = e.target.value;
      C.render();
    }
  }, true);

  // Поиск
  document.addEventListener('input', function (e) {
    if (e.target.id === 'cartSearch') {
      S.cartQ = e.target.value;
      C.render();
      // Восстанавливаем фокус
      setTimeout(function () {
        var inp = U.$('cartSearch');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      }, 10);
    }
  }, true);

})(window.CC);
