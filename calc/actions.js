/* actions.js — панели-ящик, экспорт, этикетки, тесты, фото с лимитом и сжатием. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, V = C.V, esc = U.esc, fmt = U.fmt, N = U.N;
  var A = C.A = {};

  A.open = function (title, html) { U.$('dTitle').textContent = title; U.$('dBody').innerHTML = html; U.$('drawer').classList.add('on'); U.$('scrim').classList.add('on'); };
  A.close = function () { U.$('drawer').classList.remove('on'); U.$('scrim').classList.remove('on'); };

  A.itemMenu = function (tid, ii) {
    var b = E.boxById(S.boxId), t = b.tracks.find(function (x) { return String(x.id) === String(tid); }), it = t.items[ii];
    var c = E.compute(b), rec = c.items.find(function (x) { return x.it === it; }) || {};
    A.open(it.name || 'Товар',
      '<p>Себестоимость <b>' + fmt(rec.total||0) + ' ₽</b><br>За штуку <b>' + fmt(rec.per||0) + ' ₽</b><br>Маржа <b>' + fmt(rec.margin||0) + ' ₽</b></p>' +
      '<p><textarea id="dNote" rows="3" style="width:100%">' + esc(it.note||'') + '</textarea></p>' +
      '<p><input id="dRate" type="number" step="0.01" placeholder="Свой курс ¥" value="' + esc(it.customRate||'') + '" style="width:100%"></p>' +
      '<p><input id="dUrl" type="url" placeholder="Ссылка на товар" value="' + esc(it.marketplaceUrl||'') + '" style="width:100%"></p>' +
      '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:12px">' +
      '<button class="btn" data-im="defect">' + (it.defect ? '✓ Брак' : 'Отметить брак') + '</button>' +
      '<button class="btn" data-im="cart">В корзину</button>' +
      '<button class="btn" data-im="fav">В избранное</button>' +
      '<button class="btn" data-im="copy">Копировать</button>' +
      '<button class="btn" data-im="move">Перенести</button>' +
      '<button class="btn btn-danger" data-im="del">Удалить</button>' +
      '<button class="btn" data-im="photo">+ Фото</button>' +
      '<button class="btn btn-primary" data-im="save">Сохранить</button>' +
      '</div>');
    U.$('dBody').querySelectorAll('[data-im]').forEach(function (btn) {
      btn.onclick = function () {
        var a = btn.getAttribute('data-im');
        it.note = U.$('dNote').value; it.customRate = U.$('dRate').value; it.marketplaceUrl = U.$('dUrl').value;
        if (a === 'defect') it.defect = !it.defect;
        if (a === 'cart') { E.pushItemToCart(it, t); C.fx.toast('В корзине'); }
        if (a === 'fav') { S.favorites.push(Object.assign({ id:Date.now() }, JSON.parse(JSON.stringify(it)))); C.fx.toast('В избранном'); }
        if (a === 'copy') t.items.push(JSON.parse(JSON.stringify(it)));
        if (a === 'move') { C.store.persist(); A.moveItem(tid, ii); return; }
        if (a === 'del') { C.fx.snap(); t.items.splice(ii,1); C.fx.toast('Товар удалён', C.fx.undo); }
        if (a === 'photo') { C.store.persist(); A.addPhoto(t, it); return; }
        C.store.persist(); A.close(); C.render();
      };
    });
  };
  A.moveItem = function (tid, ii) {
    var b = E.boxById(S.boxId);
    A.open('Перенести товар', b.tracks.map(function (t) { return '<button class="btn" data-mv="' + t.id + '">' + esc(t.trackCode||'Трек') + ' (' + (t.items||[]).length + ')</button>'; }).join(''));
    U.$('dBody').querySelectorAll('[data-mv]').forEach(function (btn) {
      btn.onclick = function () {
        var from = b.tracks.find(function (x) { return String(x.id) === String(tid); });
        var to = b.tracks.find(function (x) { return String(x.id) === btn.getAttribute('data-mv'); });
        if (from === to) { A.close(); return; }
        to.items.push(from.items.splice(ii,1)[0]); C.store.persist(); A.close(); C.render(); C.fx.toast('Товар перенесён');
      };
    });
  };
  A.trackMenu = function (tid) {
    var b = E.boxById(S.boxId);
    A.open('Трек', '<div style="display:grid;gap:8px">' +
      '<button class="btn" data-tm="copy">Дублировать</button>' +
      '<button class="btn" data-tm="move">Перенести в коробку</button>' +
      '<button class="btn btn-danger" data-tm="del">Удалить трек</button>' +
      '</div>');
    U.$('dBody').querySelectorAll('[data-tm]').forEach(function (btn) {
      btn.onclick = function () {
        var a = btn.getAttribute('data-tm'), t = b.tracks.find(function (x) { return String(x.id) === String(tid); });
        if (a === 'copy') { var cp = JSON.parse(JSON.stringify(t)); cp.id = Date.now()+Math.random(); cp.trackCode = (t.trackCode||'') + ' (копия)'; b.tracks.push(cp); C.store.persist(); A.close(); C.render(); }
        if (a === 'del') { C.fx.snap(); b.tracks = b.tracks.filter(function (x) { return String(x.id) !== String(tid); }); C.store.persist(); A.close(); C.render(); C.fx.toast('Трек удалён', C.fx.undo); }
        if (a === 'move') {
          A.open('Перенести трек', S.boxes.filter(function (x) { return x.id !== b.id; }).map(function (x) { return '<button class="btn" data-bx="' + x.id + '">' + esc(x.name) + '</button>'; }).join('') || '<p>Нет других коробок</p>');
          U.$('dBody').querySelectorAll('[data-bx]').forEach(function (bb) {
            bb.onclick = function () { var target = E.boxById(+bb.getAttribute('data-bx')); b.tracks = b.tracks.filter(function (x) { return String(x.id) !== String(tid); }); target.tracks.push(t); C.store.persist(); A.close(); C.render(); C.fx.toast('Трек перенесён'); };
          });
        }
      };
    });
  };
  A.favPicker = function (tid) {
    if (!S.favorites.length) { C.fx.toast('Избранное пусто'); return; }
    A.open('Из избранного', S.favorites.map(function (x) { return '<button class="btn" data-fp="' + x.id + '">' + esc(x.name) + '</button>'; }).join(''));
    U.$('dBody').querySelectorAll('[data-fp]').forEach(function (btn) {
      btn.onclick = function () { var b = E.boxById(S.boxId); var t = b.tracks.find(function (x) { return String(x.id) === String(tid); });
        t.items.push(JSON.parse(JSON.stringify(S.favorites.find(function (y) { return y.id === +btn.getAttribute('data-fp'); }))));
        C.store.persist(); A.close(); C.render(); C.fx.toast('Добавлено'); };
    });
  };
  A.histView = function (id) {
    var x = S.history.find(function (y) { return y.id === id; }); if (!x) return;
    var c = E.compute(x.data);
    A.open(x.name, '<p>Итог <b>' + fmt(c.totals.total) + ' ₽</b><br>Товары <b>' + fmt(c.totals.goods) + ' ₽</b><br>Китай <b>' + fmt(c.totals.china) + ' ₽</b><br>Карго <b>' + fmt(c.totals.cargo) + ' ₽</b><br>Комиссия <b>' + fmt(c.totals.comm) + ' ₽</b><br>Вес / штук <b>' + fmt(c.totals.weight) + ' кг · ' + c.totals.qty + '</b></p>');
  };
  A.problems = function () {
    var c = E.compute(E.boxById(S.boxId));
    A.open('Проблемы', c.problems.map(function (p, i) { return '<p><span>' + esc(p.text) + '</span>' + (p.field ? '<button class="btn" data-pf="' + i + '">Перейти</button>' : '') + '</p>'; }).join('') || '<p>Проблем нет</p>');
    U.$('dBody').querySelectorAll('[data-pf]').forEach(function (btn) {
      btn.onclick = function () { var p = c.problems[+btn.getAttribute('data-pf')]; A.close();
        var sel = p.tid ? '[data-t="' + p.tid + '"][data-i="' + p.ii + '"][data-if="' + p.field + '"]' : '[data-b="' + p.field + '"]';
        var el = document.querySelector(sel); if (el) { el.scrollIntoView({ behavior:'smooth', block:'center' }); el.focus(); } };
    });
  };
  A.massRate = function () {
    A.open('Обновить курсы', '<div style="display:grid;gap:8px">' +
      '<label><input type="radio" name="mr" value="all" checked> Ко всем товарам</label>' +
      '<label><input type="radio" name="mr" value="custom"> Только со своим курсом</label>' +
      '<label><input type="radio" name="mr" value="no"> Только без своего курса</label>' +
      '<button class="btn btn-primary" id="mrGo">Применить</button></div>');
    U.$('mrGo').onclick = function () {
      var mode = document.querySelector('input[name="mr"]:checked').value, b = E.boxById(S.boxId), r = E.rates(b), n = 0;
      b.tracks.forEach(function (t) { t.items.forEach(function (it) {
        var cr = N(it.customRate), use = mode === 'all' || (mode === 'custom' && cr) || (mode === 'no' && !cr);
        if (!use) return;
        if (mode !== 'no') it.customRate = '';
        var rate = cr || r.cny;
        if (N(it.priceCNY)) it.priceRUB = String(Math.round(N(it.priceCNY)*rate*100)/100);
        else if (N(it.priceRUB)) it.priceCNY = String(Math.round(N(it.priceRUB)/rate*100)/100);
        n++;
      }); });
      C.store.persist(); A.close(); C.render(); C.fx.toast('Обновлено позиций: ' + n);
    };
  };
  A.search = function () {
    A.open('Поиск по товарам', '<input id="sq" type="search" placeholder="Искать..." style="width:100%;padding:10px;margin-bottom:10px"><div id="sres"></div>');
    U.$('sq').oninput = function () {
      var q = this.value.toLowerCase(), out = [];
      S.boxes.forEach(function (b) { (b.tracks||[]).forEach(function (t) { (t.items||[]).forEach(function (it, ii) {
        var hay = (it.name||'') + ' ' + (it.note||'') + ' ' + (t.trackCode||'');
        if (q && hay.toLowerCase().indexOf(q) >= 0) out.push({ b:b, t:t, ii:ii, it:it });
      }); }); });
      U.$('sres').innerHTML = out.slice(0,30).map(function (x, i) { return '<button class="btn" data-sr="' + i + '">' + esc(x.it.name||'Товар') + ' · ' + esc(x.b.name) + '</button>'; }).join('') || '<p>Ничего не найдено</p>';
      U.$('sres').querySelectorAll('[data-sr]').forEach(function (btn) {
        btn.onclick = function () { var x = out[+btn.getAttribute('data-sr')]; S.boxId = x.b.id; S.view = 'editor'; A.close(); C.render();
          setTimeout(function () { var el = document.querySelector('[data-t="' + x.t.id + '"][data-i="' + x.ii + '"][data-if="name"]'); if (el) { el.scrollIntoView({ behavior:'smooth', block:'center' }); el.focus(); } }, 60); };
      });
    };
  };
    A.photoView = function (tid, ii, pi) {
    var b = E.boxById(S.boxId), t = b.tracks.find(function (x) { return String(x.id) === String(tid); }), it = t.items[ii];
    var photoSrc = it.photos[pi];
    var html = '<img id="photoViewImg" src="" style="max-width:100%;max-height:70vh"><div id="photoLoading" style="padding:20px;text-align:center;color:#666">Загрузка...</div><p id="photoNote"><small></small></p><button class="btn btn-danger" id="delPhoto">Удалить</button>';
    A.open('Фото', html);
    
    var img = U.$('photoViewImg');
    var loading = U.$('photoLoading');
    var note = U.$('photoNote');
    
    if (photoSrc.indexOf('phkey:') === 0) {
      // Облачное фото — получаем URL
      var key = photoSrc.replace('phkey:', '');
      C.ph.getUrl(key).then(function(url) {
        img.src = url;
        loading.style.display = 'none';
        note.querySelector('small').textContent = 'Фото синхронизировано в облаке';
      }).catch(function(err) {
        loading.textContent = 'Ошибка загрузки: ' + err.message;
        note.querySelector('small').textContent = 'Фото недоступно';
      });
    } else {
      // Локальное фото (base64)
      img.src = photoSrc;
      loading.style.display = 'none';
      note.querySelector('small').textContent = 'Фото хранится только на этом устройстве';
    }
    
    U.$('delPhoto').onclick = function () { it.photos.splice(pi,1); C.store.persist(); A.close(); C.render(); };
  };
   A.addPhoto = function (t, it) {
    it.photos = it.photos || [];
    if (it.photos.length >= C.PHOTO_MAX) { C.fx.toast('Максимум ' + C.PHOTO_MAX + ' фото на товар'); return; }
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var file = inp.files[0]; if (!file) return;
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var M = C.PHOTO_PX, w = img.width, h = img.height;
          if (w > h) { if (w > M) { h *= M/w; w = M; } } else { if (h > M) { w *= M/h; h = M; } }
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          var base64 = cv.toDataURL('image/jpeg', C.PHOTO_Q);
          
          // Если есть модуль облачной загрузки — используем его
          if (C.ph && C.ph.upload && C.auth.access()) {
            C.fx.toast('Загружаю фото в облако...');
            C.ph.upload(base64).then(function(key) {
              it.photos.push('phkey:' + key);
              C.store.persist(); C.render();
              C.fx.toast('Фото загружено в облако (' + it.photos.length + ' из ' + C.PHOTO_MAX + ')');
            }).catch(function(err) {
              C.fx.toast('Ошибка загрузки в облако: ' + err.message + '. Сохраняю локально.');
              it.photos.push(base64);
              C.store.persist(); C.render();
            });
          } else {
            // Локальное сохранение (без подписки или без модуля)
            it.photos.push(base64);
            C.store.persist(); C.render();
            C.fx.toast('Фото добавлено локально (' + it.photos.length + ' из ' + C.PHOTO_MAX + ')');
          }
        };
        img.onerror = function () { C.fx.toast('Не удалось прочитать изображение'); };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    };
    inp.click();
  };
  A.cargoForm = function (id) {
    var c = id ? E.company(id) : null;
    A.open(c ? 'Править компанию' : 'Новая компания',
      '<label>Название<input id="cName" type="text" value="' + esc(c?c.name:'') + '" style="width:100%"></label>' +
      '<label style="margin-top:8px;display:block">Контакты<textarea id="cContacts" rows="2" style="width:100%">' + esc(c?c.contacts:'') + '</textarea></label>' +
      '<label style="margin-top:8px;display:block">Режим<select id="cMode" style="width:100%"><option value="sborny"' + (c&&c.shipMode==='sborny'?' selected':'') + '>Сборный</option><option value="oversize"' + (c&&c.shipMode==='oversize'?' selected':'') + '>Крупногабарит</option></select></label>' +
      '<label style="margin-top:8px;display:block">Норматив кг/м³<input id="cNorm" type="number" value="' + esc(c?c.volNorm:200) + '" style="width:100%"></label>' +
      '<label style="margin-top:8px;display:block">Минималка ₽<input id="cMin" type="number" value="' + esc(c?c.minCharge:'') + '" style="width:100%"></label>' +
      '<label style="margin-top:8px;display:block">Тарифы (название, цена/кг, валюта; по строке)<textarea id="cTariffs" rows="4" style="width:100%">' + esc(c?c.tariffs.map(function(t){return t.name+', '+t.amount+', '+t.currency;}).join('\n'):'') + '</textarea></label>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="cCancel">Отмена</button><button class="btn btn-primary" id="cSave">Сохранить</button></div>');
    U.$('cCancel').onclick = A.close;
    U.$('cSave').onclick = function () {
      var name = U.$('cName').value.trim(); if (!name) { C.fx.toast('Введите название'); return; }
      var tariffs = U.$('cTariffs').value.split('\n').map(function (l) { var p = l.split(','); return { name:(p[0]||'').trim(), amount:N(p[1]), currency:(p[2]||'CNY').trim().toUpperCase() }; }).filter(function (t) { return t.name && t.amount > 0; });
      var data = { name:name, contacts:U.$('cContacts').value, shipMode:U.$('cMode').value, volNorm:U.$('cNorm').value, minCharge:U.$('cMin').value, tariffs:tariffs };
      if (c) Object.assign(c, data); else S.companies.push(Object.assign({ id:Date.now() }, data));
      C.store.persist(); A.close(); C.render(); C.fx.toast('Компания сохранена');
    };
  };
  A.cartItemForm = function (id) {
    var it = id ? S.cart.find(function (x) { return String(x.id) === String(id); }) : null;
    if (!it && C.auth.locked() && S.cart.length >= 1) { C.fx.toast('На бесплатном тарифе 1 позиция в корзине.'); return; }
    A.open(it ? 'Позиция корзины' : 'Новая позиция',
      '<label>Название товара<input id="ciName" type="text" value="' + esc(it?it.name:'') + '" style="width:100%"></label>' +
      V.f('Количество, шт','ciQty', it?it.qty:1) + V.f('Вес общий, кг','ciW', it?it.weightTotal:'') +
      '<label style="margin-top:8px;display:block">Заметка<textarea id="ciNote" rows="2" style="width:100%">' + esc(it?it.note:'') + '</textarea></label>' +
      (it ? '<p style="margin-top:12px">Предложения (' + (it.offers||[]).length + ')</p>' + (it.offers||[]).map(function (o) { return '<p>' + esc(o.supplier||'Поставщик') + ' <b>' + fmt(E.offerCalc(it,o,E.cp()).total) + ' ₽</b></p>'; }).join('') : '') +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
      (it ? '<button class="btn" id="ciAddOffer">+ Предложение</button>' : '') +
      '<button class="btn" id="ciCancel">Отмена</button><button class="btn btn-primary" id="ciSave">Сохранить</button>' +
      '</div>');
    function save() {
      var name = U.$('ciName').value.trim(); if (!name) { C.fx.toast('Введите название'); return null; }
      if (it) { it.name = name; it.qty = U.$('ciQty').value||1; it.weightTotal = U.$('ciW').value; it.note = U.$('ciNote').value; }
      else { it = { id:Date.now()+Math.random(), name:name, qty:U.$('ciQty').value||1, weightTotal:U.$('ciW').value, note:U.$('ciNote').value, received:'', receivedQty:'', receiveNote:'', offers:[] }; S.cart.push(it); }
      C.store.persist(); return it;
    }
    U.$('ciCancel').onclick = A.close;
    if (it) U.$('ciAddOffer').onclick = function () { if (save()) A.offerForm(it.id, null); };
    U.$('ciSave').onclick = function () { if (save()) { A.close(); C.render(); C.fx.toast('Позиция сохранена'); } };
  };
  A.offerForm = function (itemId, oid) {
    var it = S.cart.find(function (x) { return String(x.id) === String(itemId); }); if (!it) return;
    var o = oid ? (it.offers||[]).find(function (y) { return String(y.id) === String(oid); }) : null;
    A.open(o ? 'Предложение · ' + it.name : 'Новое предложение · ' + it.name,
      '<label>Поставщик<input id="ofSup" type="text" value="' + esc(o?o.supplier:'') + '" style="width:100%"></label>' +
      '<label style="margin-top:8px;display:block">Доставка по Китаю, ¥<input id="ofChina" type="number" value="' + esc(o?o.chinaDelivery:'') + '" style="width:100%"></label>' +
      '<label style="margin-top:8px;display:block">Ссылка на товар<input id="ofUrl" type="url" value="' + esc(o?o.url:'') + '" style="width:100%"></label>' +
      V.f('Цена ¥ (за всё количество)','ofCny', o?o.priceCNY:'') + V.f('Цена ₽ (за всё количество)','ofRub', o?o.priceRUB:'') +
      '<label style="margin-top:8px;display:block">Заметка<textarea id="ofNote" rows="2" style="width:100%">' + esc(o?o.note:'') + '</textarea></label>' +
      '<div id="ofCalc" style="margin-top:12px;padding:12px;background:#f5f5f5;border-radius:6px"></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="ofCancel">Отмена</button><button class="btn btn-primary" id="ofSave">Сохранить</button></div>');
    function preview() {
      var c = E.offerCalc(it, { priceCNY:U.$('ofCny').value, priceRUB:U.$('ofRub').value, chinaDelivery:U.$('ofChina').value }, E.cp());
      U.$('ofCalc').innerHTML = '<p>Товар <b>' + fmt(c.goods) + ' ₽</b><br>Доставка по Китаю <b>' + fmt(c.china) + ' ₽</b><br>Карго <b>' + fmt(c.cargo) + ' ₽</b><br>Комиссия <b>' + fmt(c.comm) + ' ₽</b><br>Себестоимость <b>' + fmt(c.total) + ' ₽ · ' + fmt(c.per) + ' ₽/шт</b></p>';
    }
    ['ofCny','ofRub','ofChina'].forEach(function (k) { U.$(k).oninput = preview; }); preview();
    U.$('ofCancel').onclick = A.close;
    U.$('ofSave').onclick = function () {
      var data = { supplier:U.$('ofSup').value || U.hostOf(U.$('ofUrl').value), url:U.$('ofUrl').value,
        priceCNY:U.$('ofCny').value, priceRUB:U.$('ofRub').value, chinaDelivery:U.$('ofChina').value, note:U.$('ofNote').value };
      if (o) Object.assign(o, data); else { it.offers = it.offers || []; it.offers.push(Object.assign({ id:Date.now()+Math.random() }, data)); }
      A.close(); C.store.persist(); C.render(); C.fx.toast('Предложение сохранено');
    };
  };
  A.receive = function (id) {
    var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) return;
    A.open('Приёмка · ' + it.name,
      '<label>Результат<select id="rcState" style="width:100%"><option value="">—</option><option value="ok">Ок</option><option value="partial">Частично</option><option value="fail">Брак</option></select></label>' +
      '<label style="margin-top:8px;display:block">Принято, шт<input id="rcQty" type="number" style="width:100%"></label>' +
      '<label style="margin-top:8px;display:block">Комментарий<textarea id="rcNote" rows="2" style="width:100%">' + esc(it.receiveNote||'') + '</textarea></label>' +
      '<p style="margin-top:8px">Ожидалось: ' + esc(it.qty||1) + ' шт</p>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="rcCancel">Отмена</button><button class="btn btn-primary" id="rcSave">Сохранить</button></div>');
    U.$('rcState').value = it.received || '';
    U.$('rcSave').onclick = function () { it.received = U.$('rcState').value; it.receivedQty = U.$('rcQty').value; it.receiveNote = U.$('rcNote').value; C.store.persist(); A.close(); C.render(); C.fx.toast('Приёмка отмечена'); };
  };
  A.cartTransfer = function (ids) {
    var p = E.cp();
    var pool = (ids && ids.length) ? S.cart.filter(function (x) { return S.cartSel[x.id]; }) : E.cartList().map(function (x) { return x.it; });
    if (!pool.length) { C.fx.toast('Нет позиций для переноса'); return; }
    A.open('Перенести в коробку', '<p><small>Берётся лучшее предложение каждой позиции. Корзина очищается перед загрузкой.</small></p>'
      + S.boxes.map(function (b) { return '<button class="btn" data-cb="' + b.id + '">' + esc(b.name) + '</button>'; }).join('')
      + '<button class="btn" data-cb="new">＋ Новая коробка</button>');
    U.$('dBody').querySelectorAll('[data-cb]').forEach(function (btn) {
      btn.onclick = function () {
        var v = btn.getAttribute('data-cb'), target;
        if (v === 'new') { if (C.auth.locked() && S.boxes.length >= 1) { C.fx.toast('На бесплатном тарифе доступна 1 коробка.'); return; } target = E.blankBox(); S.boxes.push(target); }
        else target = E.boxById(+v);
        var items = pool.map(function (it) {
          var e = E.cartEval(it, p), o = e.best ? e.best.o : (it.offers||[])[0] || {};
          return { name:it.name, priceCNY:o.priceCNY||'', priceRUB:o.priceRUB||'', qty:it.qty||1, weightTotal:it.weightTotal||'', customRate:'', targetPrice:'', note:it.note||'', marketplaceUrl:o.url||'', defect:false, photos:[] };
        });
        var china = pool.reduce(function (a, it) { var e = E.cartEval(it, p), o = e.best ? e.best.o : (it.offers||[])[0] || {}; return a + N(o.chinaDelivery); }, 0);
        C.fx.cartSnap();
        S.cart = S.cart.filter(function (x) { return pool.indexOf(x) < 0; }); S.cartSel = {};
        target.tracks.push({ id:Date.now()+Math.random(), trackCode:'Из корзины', weight:'', chinaDelivery:china?String(china):'', length:'', width:'', height:'', items:items });
        S.boxId = target.id; S.view = 'editor'; A.close(); C.store.persist(); C.render();
        C.fx.toast('Перенесено позиций: ' + items.length, C.fx.cartUndo);
      };
    });
  };
  A.buyer = function () {
    var list = E.cartList(); if (!list.length) { C.fx.toast('Корзина пуста'); return; }
    var bySup = {};
    list.forEach(function (x) {
      var e = x.e, o = e.best ? e.best.o : (x.it.offers||[])[0] || {}, s = o.supplier || 'Поставщик';
      (bySup[s] = bySup[s] || []).push({ name:x.it.name, qty:e.qty, price:o.priceCNY||o.priceRUB, cur:o.priceCNY?'¥':'₽', url:o.url, china:o.chinaDelivery });
    });
    var text = 'Заявка выкупщику\n\n';
    Object.keys(bySup).forEach(function (s) {
      text += 'Поставщик: ' + s + '\n';
      bySup[s].forEach(function (x) { text += '· ' + x.name + ' — ' + x.qty + ' шт' + (x.price ? ' × ' + x.price + ' ' + x.cur : '') + (x.china ? ' · доставка по Китаю ' + x.china + ' ¥' : '') + (x.url ? '\n  ' + x.url : '') + '\n'; });
      text += '\n';
    });
    var t = E.cartTotals();
    text += 'Итого по лучшим предложениям: ' + fmt(t.sum) + ' ₽\nЭкономия на сравнении: ' + fmt(t.save) + ' ₽';
    text += C.brand.textFooter();
    A.open('Заявка выкупщику', '<textarea id="buyerText" rows="20" style="width:100%;font-family:monospace;font-size:13px">' + esc(text) + '</textarea><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="buyerCopy">Копировать</button><button class="btn" id="buyerTxt">Скачать .txt</button></div>');
    U.$('buyerCopy').onclick = function () { var ta = U.$('buyerText'); ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { C.fx.toast('Скопировано'); }, function () { try { document.execCommand('copy'); C.fx.toast('Скопировано'); } catch (e) { C.fx.toast('Скопируйте вручную'); } });
      else { try { document.execCommand('copy'); C.fx.toast('Скопировано'); } catch (e) { C.fx.toast('Скопируйте вручную'); } } };
    U.$('buyerTxt').onclick = function () { U.download('zayavka.txt', U.$('buyerText').value, 'text/plain;charset=utf-8'); };
  };

  /* ---- этикетки ---- */
  var C128 = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
  A.code128Values = function (text) {
    var vals = [104], sum = 104;
    for (var i = 0; i < text.length; i++) { var v = text.charCodeAt(i) - 32; if (v < 0 || v > 94) v = 0; vals.push(v); sum += v * (i+1); }
    vals.push(sum % 103); vals.push(106); return vals;
  };
  A.code128 = function (text) {
    var vals = A.code128Values(text), x = 0, bars = '';
    vals.forEach(function (v) { var p = C128[v]; for (var k = 0; k < p.length; k++) { var w = +p[k]; if (k % 2 === 0) bars += '<rect x="' + x + '" width="' + w + '" height="100%"/>'; x += w; } });
    return '<svg viewBox="0 0 ' + x + ' 100%" preserveAspectRatio="none" style="display:block;width:100%;height:12mm">' + bars + '</svg>';
  };
  A.labels = function () {
    var b = E.boxById(S.boxId); if (!b) { C.fx.toast('Откройте коробку'); return; }
    var w = window.open('', '_blank'); if (!w) { C.fx.toast('Разрешите всплывающие окна'); return; }
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Этикетки</title><style>body{font:12px Arial;margin:0;padding:10mm;display:grid;grid-template-columns:repeat(2,1fr);gap:6mm}.lb{border:1px solid #000;padding:4mm;break-inside:avoid;border-radius:3px}.lb h3{margin:0 0 2mm;font-size:14px}.lb .row{display:flex;justify-content:space-between;margin:1mm 0}.lb svg{width:100%;height:12mm}</style></head><body>'
      + C.brand.htmlHeader();
    (b.tracks||[]).forEach(function (t) {
      var q = (t.items||[]).reduce(function (a,i) { return a + Math.max(1, parseInt(i.qty)||1); }, 0);
      html += '<div class="lb"><h3>' + esc(b.name) + '</h3><div class="row"><span>Ячейка</span><b>' + esc(b.cellCode||'—') + '</b></div><div class="row"><span>Трек</span><b>' + esc(t.trackCode||'—') + '</b></div><div class="row"><span>Мест / шт</span><b>1 / ' + q + '</b></div><div class="row"><span>Вес, кг</span><b>' + esc(t.weight||'—') + '</b></div>' + A.code128(String(t.trackCode || b.id)) + '</div>';
    });
    html += '</body></html>';
    w.document.write(html); w.document.close(); setTimeout(function () { w.print(); }, 350);
  };

  /* ---- экспорт ---- */
  A.boxRows = function () {
    var b = E.boxById(S.boxId), c = E.compute(b);
    return { head:['Коробка','Трек','Товар','Кол-во','Вес кг','Товар ₽','Китай ₽','Карго ₽','Комиссия ₽','Себестоимость ₽','₽/шт','Маржа ₽'],
      rows:c.items.map(function (x) { return [b.name, x.t.trackCode||'', x.it.name||'', x.q, fmt(x.w), fmt(x.goods), fmt(x.china), fmt(x.cargo), fmt(x.comm), fmt(x.total), fmt(x.per), fmt(x.margin)]; }) };
  };
  A.csv = function () {
    var d = A.boxRows();
    var text = C.brand.csvHeader()
      + [d.head].concat(d.rows).map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g,'""') + '"'; }).join(';'); }).join('\n')
      + C.brand.textFooter();
    U.download('cargo.csv', '\uFEFF' + text, 'text/csv;charset=utf-8');
    C.fx.toast('CSV скачан');
  };
  A.excel = function () {
    var d = A.boxRows();
    var paid = C.auth.access();
    var html = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>'
      + '<table border="1" style="margin-bottom:8px"><tr><th>Источник</th><td>' + C.site + '</td></tr><tr><th>Тариф</th><td>' + (paid ? 'Подписка' : 'Демо / бесплатный') + '</td></tr></table>'
      + '<table border="1"><tr>' + d.head.map(function (h) { return '<th>' + C.U.esc(h) + '</th>'; }).join('') + '</tr>' + d.rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + C.U.esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>';
    U.download('cargo.xls', html, 'application/vnd.ms-excel');
    C.fx.toast('Excel скачан');
  };
  A.cartCsv = function () {
    var head = ['Товар','Кол-во','Вес кг','Поставщик','Ссылка','Цена ¥','Цена ₽','Доставка Китаю ¥','Товар ₽','Китай ₽','Карго ₽','Комиссия ₽','Себестоимость ₽','₽/шт','Лучший','Приёмка'], rows = [];
    E.cartList().forEach(function (x) {
      x.e.offers.forEach(function (y) {
        rows.push([x.it.name, x.e.qty, x.it.weightTotal||'', y.o.supplier||'', y.o.url||'', y.o.priceCNY||'', y.o.priceRUB||'', y.o.chinaDelivery||'', fmt(y.c.goods), fmt(y.c.china), fmt(y.c.cargo), fmt(y.c.comm), fmt(y.c.total), fmt(y.c.per), x.e.best && x.e.best.o === y.o ? 'да' : '', x.it.received||'']);
      });
    });
    U.download('cargo-cart.csv', '\uFEFF' + [head].concat(rows).map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g,'""') + '"'; }).join(';'); }).join('\n'), 'text/csv;charset=utf-8');
    C.fx.toast('CSV корзины скачан');
  };
  A.backup = function () {
    var data = {};
    Object.keys(C.K).forEach(function (k) { var r = localStorage.getItem(C.K[k]); if (r !== null) { try { data[C.K[k]] = JSON.parse(r); } catch (e) {} } });
    U.download('cargo-backup.json', JSON.stringify(data, null, 2), 'application/json'); C.fx.toast('Бэкап скачан');
  };

  /* ---- тесты ---- */
  A.tests = function () {
    var T = [], ok = function (n, c) { T.push([n, !!c]); };
    ok('Копейки: 0.1+0.2 = 0.30', Math.round(0.1*100) + Math.round(0.2*100) === 30);
    ok('Распределение сохраняет сумму', E.allocK(1000,[1,2,3]).reduce(function (a,b) { return a+b; },0) === 1000);
    ok('Остаток отдан корректно', E.allocK(10,[1,1,1]).join() === '4,3,3');
    ok('Все без веса — по количеству', E.weightBasis([{w:0,q:1},{w:0,q:2}],0,3,0).join() === '1,2');
    ok('Смешанно: вес + остаток', E.weightBasis([{w:4,q:2},{w:0,q:1}],4,1,6).join() === '4,2');
    ok('Курс ноль не создаёт денег', E.rub(100,'USD',{cny:12,usd:0,usdt:90}) === 0);
    var b = E.blankBox(); b.rateCNY = '10';
    b.tracks = [{ id:1, trackCode:'T', weight:'', chinaDelivery:'10', items:[{name:'A',priceCNY:'100',qty:2,weightTotal:'2'},{name:'B',priceCNY:'50',qty:1,weightTotal:'1'}] }];
    var c = E.compute(b);
    ok('Товары пересчитаны по курсу', Math.round(c.totals.goods) === 1500);
    ok('Доставка по Китаю распределена', Math.round(c.totals.china) === 100);
    ok('Сумма позиций сходится с итогом', Math.abs(c.items.reduce(function (a,x) { return a + Math.round(x.total*100); }, 0) - Math.round(c.totals.total*100)) < 1);
    ok('Разбивка сходится с итогом', Math.abs(Math.round((c.totals.goods + c.totals.china + c.totals.cargo + c.totals.comm)*100) - Math.round(c.totals.total*100)) === 0);
    var b2 = E.blankBox(); b2.rateCNY = '10'; b2.cargoTotal = '300'; b2.cargoTotalCur = 'CNY';
    b2.tracks = [{ id:1, items:[{name:'A',priceCNY:'10',qty:1,weightTotal:''},{name:'B',priceCNY:'10',qty:1,weightTotal:''}] }];
    var c2 = E.compute(b2);
    ok('Все без веса — карго поровну', Math.abs(c2.items[0].cargo - c2.items[1].cargo) < 0.005 && Math.round(c2.totals.cargo) === 3000);
    var b3 = E.blankBox(); b3.rateCNY = '10'; b3.commission = '10';
    b3.tracks = [{ id:1, items:[{name:'A',priceCNY:'100',qty:1,weightTotal:'1',defect:true},{name:'B',priceCNY:'100',qty:1,weightTotal:'1'}] }];
    var c3 = E.compute(b3);
    ok('Брак исключён из итога', Math.round(c3.totals.goods) === 1000 && c3.totals.defectLoss > 0);
    var oc = E.offerCalc({ qty:2, weightTotal:'3' }, { priceCNY:'100', chinaDelivery:'10' }, { rate:10, tariff:2, comm:10 });
    ok('Корзина: товар+Китай+карго+комиссия', Math.round(oc.total) === Math.round((1000+100+60)*1.1));
    ok('Корзина: цена за штуку', Math.abs(oc.per - oc.total/2) < 0.001);
    ok('Code128 контрольная сумма', A.code128Values('ABC').slice(-2)[0] === ((104 + 1*33 + 2*34 + 3*35) % 103));
    return T;
  };
  A.check = function () {
    var T = A.tests(), pass = T.filter(function (x) { return x[1]; }).length, issues = [];
    S.boxes.forEach(function (b) { E.compute(b).problems.forEach(function (p) { issues.push(b.name + ': ' + p.text); }); });
    S.cart.forEach(function (it) { if (!(it.offers||[]).length) issues.push('Корзина: ' + it.name + ' — нет предложений'); });
    A.open('Проверка: ' + pass + ' / ' + T.length,
      T.map(function (x) { return '<p>' + (x[1] ? '✓' : '✕') + ' ' + esc(x[0]) + '</p>'; }).join('') +
      '<h3 style="margin-top:12px">Данные: ' + (issues.length ? 'замечаний ' + issues.length : 'всё чисто') + '</h3>' +
      (issues.slice(0,20).map(function (x) { return '<p style="color:#c62828">' + esc(x) + '</p>'; }).join('') || ''));
  };
})(window.CC);
