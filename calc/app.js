/* app.js — роутер экранов, события, drag, доступ, старт.
   Проверка доступа запускается ПЕРВОЙ; любая ошибка выводится на экран,
   поэтому «зависшая проверка» больше невозможна.
   Текущая вкладка сохраняется сразу при переходе. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, V = C.V, A = C.A, N = U.N;
  var chartRAF = 0, dragId = null, dragCartId = null;
  var GATE_INITIAL = 'Проверка доступа…';

  function fail(msg) {
    var g = U.$('gateMsg'); if (g) g.textContent = msg;
    var ga = U.$('gateActions'); if (ga) ga.style.display = 'flex';
    var gt = U.$('gate'); if (gt) gt.style.display = 'flex';
  }
  function on(id, fn) { var e = U.$(id); if (e) e.onclick = fn; }

  window.addEventListener('error', function (e) {
    fail('Ошибка скрипта: ' + (e.message || 'неизвестная') + (e.filename ? ' (' + e.filename.split('/').pop() + ')' : ''));
  });

  C.render = function () {
    U.$('cntBoxes').textContent = S.boxes.length;
    U.$('cntCargo').textContent = S.companies.length;
    U.$('cntHist').textContent = S.history.length;
    U.$('cntFav').textContent = S.favorites.length;
    U.$('cntCart').textContent = S.cart.length;
    document.body.classList.toggle('ct-compact', S.view === 'cart' && E.cp().compact);
    document.querySelectorAll('.nav').forEach(function (n) {
      n.classList.toggle('on', n.getAttribute('data-view') === S.view || (S.view === 'editor' && n.getAttribute('data-view') === 'boxes'));
    });
    var m = U.$('main');
    if (S.view === 'boxes') m.innerHTML = V.boxes();
    else if (S.view === 'editor') m.innerHTML = V.editor();
    else if (S.view === 'goods') m.innerHTML = V.goods();
    else if (S.view === 'cart') m.innerHTML = V.cart();
    else if (S.view === 'cargo') m.innerHTML = V.cargo();
    else if (S.view === 'analytics') m.innerHTML = V.analytics();
    else if (S.view === 'history') m.innerHTML = V.history();
    else if (S.view === 'fav') m.innerHTML = V.fav();
    else m.innerHTML = V.settings();
    if (S.view === 'editor') V.updateLive();
    if (S.view === 'analytics') V.drawChart();
    if (S.view === 'cart') { var f = U.$('cFilter'); if (f) f.value = S.cartFilter; var s = U.$('cSort'); if (s) s.value = S.cartSort; }
    if (S.view === 'boxes') { var fs = U.$('fStatus'); if (fs) fs.value = S.status; var ss = U.$('fSort'); if (ss) ss.value = S.sort; }
  };

  function seedDemo() {
    var comp = { id:777, name:'Демо Карго', contacts:'demo@cargo.ru', shipMode:'sborny', volNorm:200, minCharge:'',
      tariffs:[ { name:'Сборный — 3.70 $/кг', amount:3.7, currency:'USD' }, { name:'Экспресс — 5.20 $/кг', amount:5.2, currency:'USD' } ] };
    S.companies = [comp];
    var b1 = E.blankBox();
    b1.id = 1001; b1.name = 'Демо · игрушки'; b1.cargoId = 777; b1.tariff = JSON.parse(JSON.stringify(comp.tariffs[0]));
    b1.cellCode = 'A-12'; b1.status = 'transit'; b1.rateCNY = '13.2'; b1.totalWeight = '18'; b1.tracksCount = '2';
    b1.commission = '5'; b1.cargoTotal = '240'; b1.cargoTotalCur = 'CNY'; b1.deliveryTK = '1500'; b1.currencyTK = 'RUB';
    b1.tracks = [
      { id:11, trackCode:'SF1001', weight:'2', chinaDelivery:'30', length:'40', width:'30', height:'20', items:[
        { name:'Конструктор 500 дет', priceCNY:'86', priceRUB:'', qty:10, weightTotal:'6', customRate:'', targetPrice:'1490', note:'', marketplaceUrl:'', defect:false, photos:[] },
        { name:'Плюш 30 см', priceCNY:'24', priceRUB:'', qty:20, weightTotal:'8', customRate:'', targetPrice:'690', note:'', marketplaceUrl:'', defect:false, photos:[] } ] },
      { id:12, trackCode:'SF1002', weight:'1.5', chinaDelivery:'20', length:'', width:'', height:'', items:[
        { name:'Погремушка набор', priceCNY:'12', priceRUB:'', qty:30, weightTotal:'3', customRate:'', targetPrice:'390', note:'', marketplaceUrl:'', defect:false, photos:[] } ] }
    ];
    var b2 = E.blankBox();
    b2.id = 1002; b2.name = 'Демо · кухня'; b2.cargoId = 777; b2.tariff = JSON.parse(JSON.stringify(comp.tariffs[1]));
    b2.cellCode = 'B-03'; b2.status = 'warehouse'; b2.rateCNY = '13.2'; b2.totalWeight = '9'; b2.commission = '5';
    b2.cargoDel = '120'; b2.cargoDelCur = 'CNY'; b2.cargoPack = '40'; b2.cargoPackCur = 'CNY';
    b2.tracks = [
      { id:21, trackCode:'YT2001', weight:'1', chinaDelivery:'15', length:'', width:'', height:'', items:[
        { name:'Термос 1 л', priceCNY:'', priceRUB:'2600', qty:6, weightTotal:'5', customRate:'', targetPrice:'1290', note:'проверить крышку', marketplaceUrl:'', defect:false, photos:[] },
        { name:'Силиконовые крышки', priceCNY:'9', priceRUB:'', qty:40, weightTotal:'2', customRate:'', targetPrice:'199', note:'', marketplaceUrl:'', defect:true, photos:[] } ] }
    ];
    S.boxes = [b1, b2];
    S.cart = [{ id:9001, name:'Термос 1 л', qty:6, weightTotal:'5', note:'', received:'', receivedQty:'', receiveNote:'', offers:[
      { id:91, supplier:'shop-a.example', url:'', priceCNY:'', priceRUB:'2600', chinaDelivery:'10', note:'' },
      { id:92, supplier:'shop-b.example', url:'', priceCNY:'', priceRUB:'2450', chinaDelivery:'12', note:'' } ] }];
    S.favorites = [{ id:9501, name:'Плюш 30 см', priceCNY:'24', priceRUB:'', qty:20, weightTotal:'8', note:'', marketplaceUrl:'', defect:false, photos:[] }];
    S.history = []; S.views = []; S.cartViews = []; S.boxId = null;
  }

  function newBox() {
    if (C.auth.locked() && S.boxes.length >= 1) { C.fx.toast('На бесплатном тарифе доступна 1 коробка. Оформите подписку.'); return; }
    var b = E.blankBox(); S.boxes.push(b); C.store.persist(); S.boxId = b.id; S.view = 'editor'; C.render();
  }
  function refocus(id) { var e = U.$(id); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }

  document.addEventListener('click', function (e) {
    var nav = e.target.closest('.nav');
    if (nav) {
      S.view = nav.getAttribute('data-view');
      S.sel = {};
      U.write(C.K.view, S.view);
      C.render();
      return;
    }
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.getAttribute('data-act'), id = a.getAttribute('data-id'), oid = a.getAttribute('data-oid'),
        tid = a.getAttribute('data-t'), ii = +a.getAttribute('data-i'), b = E.boxById(S.boxId);
    switch (act) {
      case 'newbox': newBox(); break;
      case 'open': S.boxId = +id; S.view = 'editor'; S.sel = {}; C.render(); break;
      case 'back': S.view = 'boxes'; S.sel = {}; C.render(); break;
      case 'addtrack': b.tracks.push({ id:Date.now()+Math.random(), trackCode:'', weight:'', chinaDelivery:'', length:'', width:'', height:'', items:[] }); C.store.persist(); C.render(); break;
      case 'additem': { var t = b.tracks.find(function (x) { return String(x.id) === String(id); });
        t.items.push({ name:'', priceCNY:'', priceRUB:'', qty:1, weightTotal:'', customRate:'', targetPrice:'', note:'', marketplaceUrl:'', defect:false, photos:[] }); C.store.persist(); C.render(); break; }
      case 'toggle': S.open[id] = S.open[id] === false ? true : false; C.render(); break;
      case 'trackup': case 'trackdn': {
        var i = b.tracks.findIndex(function (x) { return String(x.id) === String(id); }), j = act === 'trackup' ? i-1 : i+1;
        if (j >= 0 && j < b.tracks.length) { var tmp = b.tracks[i]; b.tracks[i] = b.tracks[j]; b.tracks[j] = tmp; C.store.persist(); C.render(); } break; }
      case 'trackmenu': A.trackMenu(id); break;
      case 'deltrack': C.fx.snap(); b.tracks = b.tracks.filter(function (x) { return String(x.id) !== String(id); }); C.store.persist(); C.render(); C.fx.toast('Трек удалён', C.fx.undo); break;
      case 'delbox': C.fx.snap(); S.boxes = S.boxes.filter(function (x) { return x.id !== S.boxId; }); C.store.persist(); S.view = 'boxes'; C.render(); C.fx.toast('Коробка удалена', C.fx.undo); break;
      case 'copybox': { if (C.auth.locked()) { C.fx.toast('Копирование доступно в подписке.'); break; }
        var cp = JSON.parse(JSON.stringify(b)); cp.id = Date.now(); cp.name = b.name + ' (копия)';
        cp.tracks.forEach(function (t) { t.id = Date.now()+Math.random(); });
        S.boxes.push(cp); C.store.persist(); S.boxId = cp.id; C.render(); C.fx.toast('Копия создана'); break; }
      case 'bulkgdel': { C.fx.snap(); var keys = Object.keys(S.sel);
        b.tracks.forEach(function (t) { t.items = t.items.filter(function (it, ix) { return !S.sel[t.id + ':' + ix]; }); });
        S.sel = {}; C.store.persist(); C.render(); C.fx.toast('Удалено позиций: ' + keys.length, C.fx.undo); break; }
      case 'bulkdefect': Object.keys(S.sel).forEach(function (k) { var p = k.split(':'); var t = b.tracks.find(function (x) { return String(x.id) === p[0]; }); if (t && t.items[+p[1]]) t.items[+p[1]].defect = !t.items[+p[1]].defect; }); S.sel = {}; C.store.persist(); C.render(); break;
      case 'bulkcart': Object.keys(S.sel).forEach(function (k) { var p = k.split(':'); var t = b.tracks.find(function (x) { return String(x.id) === p[0]; }); if (t && t.items[+p[1]]) E.pushItemToCart(t.items[+p[1]], t); }); S.sel = {}; C.store.persist(); C.render(); C.fx.toast('Добавлено в корзину'); break;
      case 'bulkclear': S.sel = {}; C.render(); break;
      case 'all2cart': E.boxToCart(b, true); break;
      case 'itemmenu': A.itemMenu(tid, ii); break;
      case 'favpick': A.favPicker(id); break;
      case 'favadd': { var f0 = S.favorites.find(function (x) { return x.id === +id; }), tb = b && (b.tracks||[])[0];
        if (!tb) { C.fx.toast('Откройте коробку с треком'); break; }
        tb.items.push(JSON.parse(JSON.stringify(f0))); C.store.persist(); C.render(); C.fx.toast('Добавлено в трек'); break; }
      case 'fav2cart': E.pushItemToCart(S.favorites.find(function (x) { return x.id === +id; }), null); C.store.persist(); C.render(); C.fx.toast('В корзине'); break;
      case 'savehist': { var c = E.compute(b); S.history.unshift({ id:Date.now(), name:b.name, date:new Date().toISOString(), total:c.totals.total, data:JSON.parse(JSON.stringify(b)) }); C.store.persist(); C.render(); C.fx.toast('Сохранено в историю'); break; }
      case 'histview': A.histView(+id); break;
      case 'histopen': { var x = S.history.find(function (y) { return y.id === +id; });
        if (x) { var cp2 = JSON.parse(JSON.stringify(x.data)); cp2.id = Date.now(); cp2.name = x.name + ' (копия)';
          cp2.tracks.forEach(function (t) { t.id = Date.now()+Math.random(); });
          S.boxes.push(cp2); C.store.persist(); S.boxId = cp2.id; S.view = 'editor'; C.render(); C.fx.toast('Открыта копия'); } break; }
      case 'histdel': C.fx.snap(); S.history = S.history.filter(function (y) { return y.id !== +id; }); C.store.persist(); C.render(); C.fx.toast('Запись удалена', C.fx.undo); break;
      case 'favdel': S.favorites = S.favorites.filter(function (y) { return y.id !== +id; }); C.store.persist(); C.render(); break;
      case 'newcargo': A.cargoForm(null); break;
      case 'editcargo': A.cargoForm(+id); break;
      case 'delcargo': C.fx.snap(); S.companies = S.companies.filter(function (y) { return y.id !== +id; }); C.store.persist(); C.render(); C.fx.toast('Компания удалена', C.fx.undo); break;
      case 'export': if (C.auth.locked()) C.fx.toast('Экспорт доступен в подписке.'); else A.backup(); break;
      case 'import': U.$('importFile').click(); break;
      case 'csv': if (C.auth.locked()) C.fx.toast('CSV доступен в подписке.'); else A.csv(); break;
      case 'excel': if (C.auth.locked()) C.fx.toast('Excel доступен в подписке.'); else A.excel(); break;
      case 'labels': A.labels(); break;
      case 'print': window.print(); break;
      case 'problems': A.problems(); break;
      case 'check': A.check(); break;
      case 'massrate': A.massRate(); break;
      case 'searchall': A.search(); break;
      case 'gcalc': { var p = N(U.$('gPrice').value), w = N(U.$('gWeight').value), t = N(U.$('gTariff').value), r = N(U.$('gRate').value);
        U.$('gResult').innerHTML = '<div class="note ok">Себестоимость: ' + U.fmt((p + w*t)*r) + ' ₽ · доставка ' + U.fmt(w*t*r) + ' ₽</div>'; break; }
      case 'exadd': b.extraCosts = b.extraCosts || []; b.extraCosts.push({ name:'', amount:'', cur:'CNY', alloc:'weight' }); C.store.persist(); C.render(); break;
      case 'exdel': b.extraCosts.splice(+a.getAttribute('data-i'),1); C.store.persist(); C.render(); break;
      case 'saveview': { var nm = prompt('Название вида','Мой вид'); if (nm) { S.views.push({ name:nm, q:S.q, status:S.status, sort:S.sort }); C.store.persist(); C.render(); } break; }
      case 'loadview': { var v = S.views[+a.getAttribute('data-i')]; S.q = v.q; S.status = v.status; S.sort = v.sort; C.render(); break; }
      case 'delview': S.views.splice(+a.getAttribute('data-i'),1); C.store.persist(); C.render(); break;
      case 'clear': if (confirm('Удалить все данные?')) { Object.keys(C.K).forEach(function (k) { localStorage.removeItem(C.K[k]); }); location.reload(); } break;
      case 'photo': A.photoView(+tid, ii, +a.getAttribute('data-pi')); break;
      case 'ctAdd': A.cartItemForm(null); break;
      case 'ctEdit': A.cartItemForm(id); break;
      case 'ctDel': C.fx.cartSnap(); S.cart = S.cart.filter(function (x) { return String(x.id) !== String(id); }); delete S.cartSel[id]; C.store.persist(); C.render(); C.fx.toast('Позиция удалена', C.fx.cartUndo); break;
      case 'ctOpAdd': A.offerForm(id, null); break;
      case 'ctOpEdit': A.offerForm(id, oid); break;
      case 'ctOpDel': { var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) break;
        C.fx.cartSnap(); it.offers = it.offers.filter(function (o) { return String(o.id) !== String(oid); }); C.store.persist(); C.render(); C.fx.toast('Предложение удалено', C.fx.cartUndo); break; }
      case 'ctRecv': A.receive(id); break;
      case 'ctClear': C.fx.cartSnap(); S.cart = []; S.cartSel = {}; C.store.persist(); C.render(); C.fx.toast('Корзина очищена', C.fx.cartUndo); break;
      case 'ctBulkDel': { C.fx.cartSnap(); var ks = Object.keys(S.cartSel); S.cart = S.cart.filter(function (x) { return !S.cartSel[x.id]; }); S.cartSel = {}; C.store.persist(); C.render(); C.fx.toast('Удалено позиций: ' + ks.length, C.fx.cartUndo); break; }
      case 'ctBulkClear': S.cartSel = {}; C.render(); break;
      case 'ctBulkBox': A.cartTransfer(Object.keys(S.cartSel)); break;
      case 'ct2box': A.cartTransfer(null); break;
      case 'ctBuyer': A.buyer(); break;
      case 'ctCsv': A.cartCsv(); break;
      case 'ctSaveView': { var n2 = prompt('Название вида корзины','Мой вид'); if (n2) { S.cartViews.push({ name:n2, q:S.cartQ, filter:S.cartFilter, sort:S.cartSort, params:E.cp() }); C.store.persist(); C.render(); } break; }
      case 'ctLoadView': { var vv = S.cartViews[+a.getAttribute('data-i')]; if (vv) { S.cartQ = vv.q; S.cartFilter = vv.filter; S.cartSort = vv.sort; S.settings.cart = vv.params; C.store.persist(); C.render(); } break; }
      case 'ctDelView': S.cartViews.splice(+a.getAttribute('data-i'),1); C.store.persist(); C.render(); break;
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'q') { S.q = t.value.toLowerCase(); C.render(); refocus('q'); return; }
    if (t.id === 'cq') { S.cartQ = t.value.toLowerCase(); C.render(); refocus('cq'); return; }
    if (t.id === 'cpRate' || t.id === 'cpTariff' || t.id === 'cpComm') {
      E.setCp(t.id === 'cpRate' ? 'rate' : t.id === 'cpTariff' ? 'tariff' : 'comm', N(t.value));
      S.cart.forEach(function (x) { V.refreshCartCard(x.id); }); return;
    }
    if (t.id === 'boxName') { var b0 = E.boxById(S.boxId); if (b0) { b0.name = t.value; C.store.persist(); } return; }
    var bf = t.getAttribute('data-b');
    if (bf) { var b = E.boxById(S.boxId); if (!b) return;
      if (bf === 'cargoId') { b.cargoId = +t.value || null; b.tariff = null; C.store.persist(); C.render(); return; }
      if (bf === 'tariffIdx') { var comp = E.company(b.cargoId); b.tariff = comp && comp.tariffs && t.value !== '' ? JSON.parse(JSON.stringify(comp.tariffs[+t.value])) : null; C.store.persist(); V.updateLive(); return; }
      b[bf] = t.value; C.store.persist(); V.updateLive(); return; }
    var tf = t.getAttribute('data-tf');
    if (tf) { var b2 = E.boxById(S.boxId), tr = b2.tracks.find(function (x) { return String(x.id) === String(t.getAttribute('data-t')); });
      if (tr) { tr[tf] = t.value; C.store.persist(); V.updateLive(); } return; }
    var iff = t.getAttribute('data-if');
    if (iff) { var b3 = E.boxById(S.boxId), tr3 = b3.tracks.find(function (x) { return String(x.id) === String(t.getAttribute('data-t')); });
      var it3 = tr3.items[+t.getAttribute('data-i')]; if (!it3) return;
      it3[iff] = t.value;
      if (iff === 'priceCNY') { var r = E.rates(b3); it3.priceRUB = N(it3.priceCNY) ? String(Math.round(N(it3.priceCNY)*(N(it3.customRate)||r.cny)*100)/100) : '';
        var re = document.querySelector('[data-t="' + tr3.id + '"][data-i="' + t.getAttribute('data-i') + '"][data-if="priceRUB"]'); if (re) re.value = it3.priceRUB; }
      if (iff === 'priceRUB') { var r2 = E.rates(b3); it3.priceCNY = N(it3.priceRUB) ? String(Math.round(N(it3.priceRUB)/(N(it3.customRate)||r2.cny)*100)/100) : '';
        var ce = document.querySelector('[data-t="' + tr3.id + '"][data-i="' + t.getAttribute('data-i') + '"][data-if="priceCNY"]'); if (ce) ce.value = it3.priceCNY; }
      C.store.persist(); V.updateLive(); return; }
    var sf = t.getAttribute('data-s'); if (sf) { S.settings[sf] = t.value; C.store.persist(); return; }
    var ex = t.getAttribute('data-ex');
    if (ex) { var b4 = E.boxById(S.boxId), x4 = b4.extraCosts[+t.getAttribute('data-i')]; if (x4) { x4[ex] = t.value; C.store.persist(); V.updateLive(); } return; }
    var ci = t.getAttribute('data-ci');
    if (ci) { var itc = S.cart.find(function (x) { return String(x.id) === String(t.getAttribute('data-id')); }); if (itc) { itc[ci] = t.value; C.store.persist(); V.refreshCartCard(itc.id); } return; }
    var co = t.getAttribute('data-co');
    if (co) { var ito = S.cart.find(function (x) { return String(x.id) === String(t.getAttribute('data-id')); }); if (!ito) return;
      var o = (ito.offers||[]).find(function (y) { return String(y.id) === String(t.getAttribute('data-oid')); });
      if (o) { o[co] = t.value; C.store.persist(); V.refreshCartCard(ito.id); } return; }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'fStatus') { S.status = t.value; C.render(); }
    if (t.id === 'fSort') { S.sort = t.value; C.render(); }
    if (t.id === 'cFilter') { S.cartFilter = t.value; C.render(); }
    if (t.id === 'cSort') { S.cartSort = t.value; C.render(); }
    if (t.id === 'cpSave') { E.setCp('savings', t.checked); C.render(); }
    if (t.id === 'cpCompact') { E.setCp('compact', t.checked); C.render(); }
    if (t.id === 'compactTgl') { S.settings.compact = t.checked; C.store.persist(); C.theme(); }
    if (t.hasAttribute('data-sel')) { var k = t.getAttribute('data-sel'); if (t.checked) S.sel[k] = true; else delete S.sel[k]; C.render(); }
    if (t.hasAttribute('data-ctsel')) { var ck = t.getAttribute('data-ctsel'); if (t.checked) S.cartSel[ck] = true; else delete S.cartSel[ck]; C.render(); }
    if (t.id === 'importFile') {
      var file = t.files[0]; if (!file) return;
      var r = new FileReader();
      r.onload = function () { try { var d = JSON.parse(String(r.result)); Object.keys(d).forEach(function (k) { U.write(k, d[k]); }); location.reload(); } catch (err) { C.fx.toast('Файл не похож на бэкап'); } };
      r.readAsText(file); t.value = '';
    }
  });

  document.addEventListener('dragstart', function (e) {
    var ci = e.target.closest && e.target.closest('.ct-item');
    if (ci) { dragCartId = ci.getAttribute('data-cartitem'); ci.classList.add('drag'); return; }
    var tr = e.target.closest && e.target.closest('.track'); if (tr) { dragId = tr.getAttribute('data-track'); tr.classList.add('drag'); }
  });
  document.addEventListener('dragend', function (e) {
    var ci = e.target.closest && e.target.closest('.ct-item'); if (ci) ci.classList.remove('drag');
    var tr = e.target.closest && e.target.closest('.track'); if (tr) tr.classList.remove('drag');
  });
  document.addEventListener('dragover', function (e) { if (dragId || dragCartId) e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    if (dragCartId) {
      var overc = e.target.closest && e.target.closest('.ct-item');
      if (overc) { e.preventDefault(); var oidc = overc.getAttribute('data-cartitem');
        if (oidc !== dragCartId) {
          var i = S.cart.findIndex(function (x) { return String(x.id) === String(dragCartId); });
          var j = S.cart.findIndex(function (x) { return String(x.id) === String(oidc); });
          if (i >= 0 && j >= 0) { S.cart.splice(j, 0, S.cart.splice(i,1)[0]); C.store.persist(); }
        } }
      dragCartId = null; C.render(); return;
    }
    if (!dragId) return;
    e.preventDefault();
    var over = e.target.closest && e.target.closest('.track'), b = E.boxById(S.boxId);
    if (!over || !b) { dragId = null; return; }
    var oid = over.getAttribute('data-track');
    if (oid !== dragId) {
      var i2 = b.tracks.findIndex(function (x) { return String(x.id) === String(dragId); });
      var j2 = b.tracks.findIndex(function (x) { return String(x.id) === String(oid); });
      if (i2 >= 0 && j2 >= 0) { b.tracks.splice(j2, 0, b.tracks.splice(i2,1)[0]); C.store.persist(); }
    }
    dragId = null; C.render();
  });

  /* ---------- доступ: запускается ПЕРВЫМ ---------- */
  function gate() {
    if (location.search.indexOf('demo=1') > -1) {
      S.demo = true;
      var g0 = U.$('gate'); if (g0) g0.style.display = 'none';
      boot();
      return;
    }
    var t = C.auth.tok();
    if (!t) { fail('Войдите, чтобы продолжить работу'); return; }
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
    fetch(C.API + '/auth/me', { headers:{ 'Authorization':'Bearer ' + t }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        if (d.error) { localStorage.removeItem('cargo_token'); fail('Сессия истекла — войдите снова'); return; }
        if (d.access) localStorage.setItem('cargo_access','1'); else localStorage.removeItem('cargo_access');
        var g = U.$('gate'); if (g) g.style.display = 'none';
        if (d.access) {
          fetch(C.API + '/data', { headers:{ 'Authorization':'Bearer ' + t } })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (dd) { if (dd && dd.data) { Object.keys(dd.data).forEach(function (k) { U.write(k, dd.data[k]); }); } })
            .catch(function(){})
            .then(function () { boot(); });
        } else boot();
      })
      .catch(function (err) {
        clearTimeout(timer);
        fail('Сервер не ответил: ' + ((err && err.message) || 'сеть недоступна') + '. Обновите страницу или откройте демо-режим.');
      });
    setTimeout(function () {
      var g = U.$('gate'), m = U.$('gateMsg');
      if (g && g.style.display !== 'none' && m && m.textContent === GATE_INITIAL) {
        fail('Проверка доступа не завершилась. Обновите страницу или откройте демо-режим.');
      }
    }, 15000);
  }
  function boot() {
    try {
      if (S.demo) seedDemo(); else C.store.load();
      C.theme(); C.render();
    } catch (err) {
      fail('Ошибка запуска: ' + (err && err.message || err));
    }
  }

  gate();

  on('dClose', function () { A.close(); });
  on('scrim', function () { A.close(); });
  on('gateDemo', function () { location.href = 'cargo.html?demo=1'; });
  on('themeBtn', function () { S.settings.dark = !S.settings.dark; C.store.persist(); C.theme(); });
  window.addEventListener('resize', function () { if (S.view === 'analytics') { cancelAnimationFrame(chartRAF); chartRAF = requestAnimationFrame(V.drawChart); } });
})(window.CC);
