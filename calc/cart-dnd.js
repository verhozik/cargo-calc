/* cart-dnd.js — перетаскивание товаров между списками мышкой.
   Работает на десктопе и мобильных устройствах.
   Поддерживает: перемещение в другой список, массовое перемещение, визуальную подсветку. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, CT = C.CT;
  var draggedItem = null; // перетаскиваемый товар
  var draggedIds = [];    // если выбрано несколько

  // ---------- ИНИЦИАЛИЗАЦИЯ ----------
  CT.dnd = {
    init: function () {
      document.addEventListener('mousedown', CT.dnd.onMouseDown, true);
      document.addEventListener('touchstart', CT.dnd.onTouchStart, { passive: false });
      document.addEventListener('mousemove', CT.dnd.onMouseMove, true);
      document.addEventListener('touchmove', CT.dnd.onTouchMove, { passive: false });
      document.addEventListener('mouseup', CT.dnd.onMouseUp, true);
      document.addEventListener('touchend', CT.dnd.onTouchEnd, true);
    }
  };

  // ---------- ПОДГОТОВКА: что перетаскиваем ----------
  function prepareDrag(startEl, e) {
    // Ищем карточку товара под курсором
    var card = startEl.closest('.cart-item');
    if (!card) return false;

    var id = card.getAttribute('data-item');
    if (!id) return false;

    // Не начинаем перетаскивание если клик по кнопке/инпуту
    if (startEl.closest('button, input, select, textarea, a, label, .item-actions, .offers-toggle, .offer-row, .move-select')) {
      return false;
    }

    draggedItem = card;
    draggedIds = [];

    // Если выбрано несколько товаров — тащим их все
    var selected = CT.getSelectedItems();
    if (selected.length > 1 && S.cartSel && S.cartSel[id]) {
      draggedIds = selected.map(function (it) { return String(it.id); });
    } else {
      draggedIds = [String(id)];
    }

    // Визуально выделяем перетаскиваемый
    card.classList.add('dragging');

    return true;
  }

  // ---------- ОБРАБОТЧИКИ МЫШИ ----------
  CT.dnd.onMouseDown = function (e) {
    if (e.button !== 0) return; // только левая кнопка
    CT.dnd._prepare(e.target, e.clientX, e.clientY);
  };

  CT.dnd.onMouseMove = function (e) {
    CT.dnd._move(e.clientX, e.clientY, e);
  };

  CT.dnd.onMouseUp = function (e) {
    CT.dnd._drop(e.clientX, e.clientY);
  };

  // ---------- ОБРАБОТЧИКИ ТАЧСКРИНА ----------
  CT.dnd.onTouchStart = function (e) {
    if (e.touches.length !== 1) return;
    var t = e.touches[0];
    if (CT.dnd._prepare(e.target, t.clientX, t.clientY)) {
      e.preventDefault(); // блокируем скролл при перетаскивании
    }
  };

  CT.dnd.onTouchMove = function (e) {
    if (!draggedItem) return;
    var t = e.touches[0];
    CT.dnd._move(t.clientX, t.clientY, e);
    e.preventDefault();
  };

  CT.dnd.onTouchEnd = function (e) {
    if (!draggedItem) return;
    var t = e.changedTouches[0];
    CT.dnd._drop(t.clientX, t.clientY);
  };

  // ---------- ВНУТРЕННИЕ ФУНКЦИИ ----------
  CT.dnd._startX = 0;
  CT.dnd._startY = 0;
  CT.dnd._active = false;

  CT.dnd._prepare = function (target, x, y) {
    if (!prepareDrag(target, null)) return false;
    CT.dnd._startX = x;
    CT.dnd._startY = y;
    CT.dnd._active = false;
    return true;
  };

  CT.dnd._move = function (x, y, e) {
    if (!draggedItem) return;

    // Активируем только если сдвинулись больше чем на 5px (защита от обычных кликов)
    if (!CT.dnd._active) {
      var dx = Math.abs(x - CT.dnd._startX);
      var dy = Math.abs(y - CT.dnd._startY);
      if (dx < 5 && dy < 5) return;
      CT.dnd._active = true;
    }

    // Подсвечиваем вкладку-список под курсором
    var el = document.elementFromPoint(x, y);
    if (!el) return;

    // Убираем подсветку со всех вкладок
    document.querySelectorAll('.list-tab.drag-over').forEach(function (tab) {
      tab.classList.remove('drag-over');
    });

    // Если курсор над вкладкой списка — подсвечиваем её
    var tab = el.closest('.list-tab');
    if (tab) {
      tab.classList.add('drag-over');
    }
  };

  CT.dnd._drop = function (x, y) {
    if (!draggedItem) return;

    // Убираем подсветку
    document.querySelectorAll('.list-tab.drag-over, .cart-item.dragging').forEach(function (el) {
      el.classList.remove('drag-over', 'dragging');
    });

    if (!CT.dnd._active) {
      // Был просто клик, не перетаскивание
      draggedItem = null;
      draggedIds = [];
      return;
    }

    // Находим вкладку под курсором
    var el = document.elementFromPoint(x, y);
    var tab = el ? el.closest('.list-tab') : null;

    if (tab) {
      var targetList = tab.getAttribute('data-list');
      var currentList = S.cartV2.currentList;

      // Если перетащили в тот же список — ничего не делаем
      if (targetList === currentList) {
        C.fx.toast('Товар уже в этом списке');
      } else {
        // Перемещаем все выделенные товары
        draggedIds.forEach(function (id) {
          CT.moveItemToList(id, targetList);
        });

        var list = CT.getList(targetList);
        var count = draggedIds.length;
        C.fx.toast((count === 1 ? 'Перемещено' : 'Перемещено ' + count + ' товаров') + ' в «' + (list ? list.name : targetList) + '»');

        // Переключаемся на целевой список, чтобы увидеть результат
        S.cartV2.currentList = targetList;
        CT.save();
      }
    } else {
      C.fx.toast('Перетащите на вкладку списка');
    }

    draggedItem = null;
    draggedIds = [];
    CT.dnd._active = false;
    C.render();
  };

  // ---------- ЗАПУСК ----------
  CT.dnd.init();
})(window.CC);
