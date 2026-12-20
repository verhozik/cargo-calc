/* cart-ui.js — корзина в тихом стиле быстрого расчёта.
   Самодостаточный модуль: сам внедряет свои стили (как quick.js),
   поэтому не зависит от подключения cart.css и не конфликтует с calc.css.
   Только векторные значки, без эмодзи. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, CT = C.CT, esc = U.esc, fmt = U.fmt, N = U.N;
  if (!CT) return;

  /* ---------- тихие векторные значки ---------- */
  function ic(n, s) {
    s = s || 15;
    var p = {
      cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.4 12h10.2L20 8H6"/>',
      bag: '<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      case: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
      heart: '<path d="M12 20s-7-4.6-9-9c-1.2-2.8.6-6 3.8-6 2 0 3.4 1.2 5.2 3.4C13.8 6.2 15.2 5 17.2 5c3.2 0 5 3.2 3.8 6-2 4.4-9 9-9 9z"/>',
      scale: '<path d="M12 4v16"/><path d="M8 20h8"/><path d="M4 7h16"/><path d="M6 7l-3 6a3 3 0 0 0 6 0L6 7z"/><path d="M18 7l-3 6a3 3 0 0 0 6 0l-3-6z"/>',
      box: '<path d="M3 8l9-4 9 4v8l-9 4-9-4V8z"/><path d="M3 8l9 4 9-4"/><path d="M12 12v8"/>',
      check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.5"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>',
      edit: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/>',
      trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
      link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6L12.5 17.5"/>',
      doc: '<path d="M6 3h8l4 4v14H6V3z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
      down: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
      up: '<path d="M12 20V9"/><path d="M7 13l5-5 5 5"/><path d="M4 4h16"/>',
      chev: '<path d="M6 9l6 6 6-6"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8z"/><circle cx="12" cy="13" r="3.4"/>',
      more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
      tag: '<path d="M4 4h7l9 9-7 7-9-9V4z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
      list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
      grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
      repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
      arrow: '<path d="M4 12h15"/><path d="M13 6l6 6-6 6"/>'
    }[n] || '';
    return '<svg class="cv2-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  var LIST_IC = { want: 'heart', compare: 'scale', ship: 'box', done: 'check' };
  var GROUP_IC = { electronics: 'case', clothing: 'tag', home: 'box', gifts: 'heart', other: 'tag' };

  /* ---------- собственные стили (внедряются один раз) ---------- */
  if (!document.getElementById('cv2Css')) {
    var st = document.createElement('style'); st.id = 'cv2Css';
    st.textContent = ''
      + '.cv2{--pp:#f6f2e9;--cd:#fbf9f2;--cd2:#f0ebdf;--ln:#e1dac9;--ln2:#cdc5ae;--ik:#26301f;--mu:#757e6a;--ft:#a2a791;--gr:#3d6b47;--grs:#e7ecdf;--am:#a97e2c;--cl:#a4553f;--cls:#f4e5de;--r:10px;--rs:8px;color:var(--ik);font-size:13px;line-height:1.45}'
      + 'body.dark .cv2{--pp:#161a13;--cd:#1e231b;--cd2:#262c22;--ln:#333a2c;--ln2:#48513c;--ik:#e9e7da;--mu:#9ba38b;--ft:#6d7561;--gr:#93c09d;--grs:#28352a;--am:#d3ab5c;--cl:#d99a86;--cls:#3a2c26}'
      + '.cv2 *{box-sizing:border-box}.cv2 .cv2-ic{flex:none;vertical-align:-2px}'
      + '.cv2 button{font:inherit;color:inherit}'
      /* шапка */
      + '.cv2-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-bottom:14px;margin-bottom:16px;border-bottom:1px solid var(--ln)}'
      + '.cv2-title{display:flex;align-items:center;gap:9px;margin:0;font-size:17px;font-weight:600;letter-spacing:-.01em}'
      + '.cv2-title .cv2-ic{color:var(--gr)}'
      + '.cv2-seg{display:inline-flex;background:var(--cd2);border:1px solid var(--ln);border-radius:var(--r);padding:2px}'
      + '.cv2-seg button{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border:0;background:transparent;border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:500;color:var(--mu);transition:all .15s}'
      + '.cv2-seg button:hover{color:var(--ik)}'
      + '.cv2-seg button.on{background:var(--cd);color:var(--ik);box-shadow:0 1px 2px rgba(30,40,25,.08)}'
      /* тулбар */
      + '.cv2-tool{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px}'
      + '.cv2-search{position:relative;flex:1;min-width:190px}'
      + '.cv2-search .cv2-ic{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--ft);pointer-events:none}'
      + '.cv2-search input{width:100%;padding:8px 12px 8px 32px;border:1px solid var(--ln);border-radius:var(--rs);background:var(--cd);color:var(--ik);font-size:13px;transition:border-color .15s}'
      + '.cv2-search input:focus{outline:none;border-color:var(--gr)}'
      + '.cv2-search input::placeholder{color:var(--ft)}'
      + '.cv2 select{appearance:none;-webkit-appearance:none;padding:8px 28px 8px 11px;border:1px solid var(--ln);border-radius:var(--rs);background:var(--cd) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'6\' viewBox=\'0 0 10 6\' fill=\'none\' stroke=\'%23999\' stroke-width=\'1.5\' stroke-linecap=\'round\'%3E%3Cpath d=\'M1 1l4 4 4-4\'/%3E%3C/svg%3E") right 10px center no-repeat;color:var(--ik);font-size:12.5px;cursor:pointer}'
      + '.cv2 select:focus{outline:none;border-color:var(--gr)}'
      /* кнопки — тихие, без градиентов */
      + '.cv2 .btn,.cv2 .btn-small{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid var(--ln);border-radius:var(--rs);background:var(--cd);background-image:none;color:var(--mu);font-size:12.5px;font-weight:500;cursor:pointer;box-shadow:none;transition:all .15s;white-space:nowrap}'
      + '.cv2 .btn:hover,.cv2 .btn-small:hover{background:var(--cd2);color:var(--ik);border-color:var(--ln2)}'
      + '.cv2 .btn.pri{background:var(--gr);border-color:var(--gr);color:var(--pp)}'
      + '.cv2 .btn.pri:hover{filter:brightness(1.07);color:var(--pp)}'
      + '.cv2 .btn.dgr:hover{background:var(--cls);color:var(--cl);border-color:var(--cl)}'
      + '.cv2 .ibtn{padding:6px 8px}'
      /* вкладки списков */
      + '.cv2-tabs{display:flex;gap:2px;border-bottom:1px solid var(--ln);overflow-x:auto;margin-bottom:12px;scrollbar-width:thin;scrollbar-color:var(--ln2) transparent}'
      + '.cv2-tabs::-webkit-scrollbar{height:5px}.cv2-tabs::-webkit-scrollbar-thumb{background:var(--ln2);border-radius:3px}.cv2-tabs::-webkit-scrollbar-track{background:transparent}'
      + '.cv2-tab{display:inline-flex;align-items:center;gap:7px;padding:9px 13px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--mu);font-size:13px;font-weight:500;cursor:pointer;white-space:nowrap;margin-bottom:-1px;transition:color .15s,border-color .15s,background .15s;border-radius:6px 6px 0 0}'
      + '.cv2-tab:hover{color:var(--ik)}'
      + '.cv2-tab.on{color:var(--gr);border-bottom-color:var(--gr)}'
      + '.cv2-tab.drop{background:var(--grs);color:var(--gr)}'
      + '.cv2-tab .cnt{padding:1px 7px;border-radius:9px;background:var(--cd2);color:var(--ft);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}'
      + '.cv2-tab.on .cnt{background:var(--grs);color:var(--gr)}'
      + '.cv2-tab .kb{display:inline-flex;padding:2px;border:0;background:transparent;color:var(--ft);border-radius:5px;cursor:pointer}'
      + '.cv2-tab .kb:hover{background:var(--cd2);color:var(--ik)}'
      /* группы */
      + '.cv2-groups{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}'
      + '.cv2-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border:1px solid var(--ln);border-radius:13px;background:transparent;color:var(--mu);font-size:12px;cursor:pointer;transition:all .15s}'
      + '.cv2-chip:hover{border-color:var(--ln2);color:var(--ik)}'
      + '.cv2-chip.on{background:var(--ik);border-color:var(--ik);color:var(--pp)}'
      + '.cv2-chip small{opacity:.65;font-variant-numeric:tabular-nums}'
      + '.cv2-chip.add{border-style:dashed;color:var(--ft)}'
      + '.cv2-chip .kb{display:inline-flex;border:0;background:transparent;color:inherit;opacity:.6;padding:0;cursor:pointer}'
      /* статистика */
      + '.cv2-stats{display:flex;gap:0;flex-wrap:wrap;border:1px solid var(--ln);border-radius:var(--r);background:var(--cd);margin-bottom:14px;overflow:hidden}'
      + '.cv2-stat{flex:1;min-width:104px;padding:10px 14px;border-right:1px solid var(--ln)}'
      + '.cv2-stat:last-child{border-right:0}'
      + '.cv2-stat span{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--ft);margin-bottom:2px}'
      + '.cv2-stat b{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em}'
      + '.cv2-stat.save b{color:var(--gr)}'
      /* массовая панель */
      + '.cv2-bulk{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;border:1px solid var(--gr);border-radius:var(--r);background:var(--grs);margin-bottom:12px}'
      + '.cv2-bulk b{font-size:12.5px;color:var(--gr)}'
      /* список товаров */
      + '.cv2-items{border:1px solid var(--ln);border-radius:var(--r);background:var(--cd);overflow:hidden}'
      + '.cv2-item{padding:14px 16px;border-bottom:1px solid var(--ln);transition:background .15s;position:relative}'
      + '.cv2-item:last-child{border-bottom:0}'
      + '.cv2-item:hover{background:var(--cd2)}'
      + '.cv2-item.sel{background:var(--grs)}'
      + '.cv2-item.sel::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--gr)}'
      + '.cv2-item.dragging{opacity:.4}'
      + '.cv2-row{display:flex;gap:12px;align-items:flex-start}'
      + '.cv2-check{display:flex;margin-top:3px;cursor:pointer}'
      + '.cv2-check input{width:15px;height:15px;accent-color:var(--gr);cursor:pointer}'
      + '.cv2-thumb{width:50px;height:50px;flex:none;border:1px solid var(--ln);border-radius:var(--rs);background:var(--cd2);display:flex;align-items:center;justify-content:center;color:var(--ft);overflow:hidden}'
      + '.cv2-thumb img{width:100%;height:100%;object-fit:cover}'
      + '.cv2-main{flex:1;min-width:0}'
      + '.cv2-name{font-size:13.5px;font-weight:600;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.cv2-meta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:3px;font-size:11.5px;color:var(--mu)}'
      + '.cv2-meta .g{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:5px;background:var(--cd2);border:1px solid var(--ln)}'
      + '.cv2-meta .d{width:3px;height:3px;border-radius:50%;background:var(--ln2)}'
      + '.cv2-price{text-align:right;flex:none;min-width:128px}'
      + '.cv2-price .l{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--ft)}'
      + '.cv2-price .v{display:block;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em}'
      + '.cv2-price .t{display:block;font-size:11.5px;color:var(--mu);font-variant-numeric:tabular-nums}'
      + '.cv2-price.none{color:var(--ft);font-size:11.5px;font-style:italic;align-self:center}'
      + '.cv2-note{margin-top:9px;padding:7px 10px;border-left:2px solid var(--am);background:var(--cd2);border-radius:0 6px 6px 0;font-size:12px;color:var(--mu)}'
      /* предложения */
      + '.cv2-offers{margin-top:10px}'
      + '.cv2-otgl{display:inline-flex;align-items:center;gap:6px;border:0;background:transparent;color:var(--gr);font-size:12px;font-weight:500;cursor:pointer;padding:0}'
      + '.cv2-otgl:hover{text-decoration:underline}'
      + '.cv2-olist{margin-top:8px;display:grid;gap:4px;max-height:236px;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--ln2) transparent}'
      + '.cv2-olist::-webkit-scrollbar{width:5px}.cv2-olist::-webkit-scrollbar-thumb{background:var(--ln2);border-radius:3px}'
      + '.cv2-orow{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--ln);border-radius:var(--rs);background:var(--cd)}'
      + '.cv2-orow.best{border-color:var(--gr);background:var(--grs)}'
      + '.cv2-orow .oi{flex:1;min-width:0}'
      + '.cv2-orow .oi b{font-size:12.5px;font-weight:600}'
      + '.cv2-orow .oi small{display:block;color:var(--mu);font-size:11.5px;font-variant-numeric:tabular-nums}'
      + '.cv2-orow .bp{font-size:10px;color:var(--gr);border:1px solid var(--gr);border-radius:5px;padding:1px 6px;flex:none}'
      /* действия карточки */
      + '.cv2-acts{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-top:11px;padding-top:11px;border-top:1px dashed var(--ln)}'
      + '.cv2-acts select{flex:0 1 190px}'
      + '.cv2-acts .sp{flex:1}'
      /* пустое состояние */
      + '.cv2-empty{border:1px dashed var(--ln2);border-radius:var(--r);background:var(--cd);padding:44px 26px;text-align:center;color:var(--mu)}'
      + '.cv2-empty .cv2-ic{color:var(--ft);margin-bottom:10px}'
      + '.cv2-empty h3{margin:0 0 5px;font-size:14px;font-weight:600;color:var(--ik)}'
      + '.cv2-empty p{margin:0 0 16px;font-size:12.5px}'
      + '.cv2-empty .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}'
      /* нижняя панель */
      + '.cv2-bar{position:sticky;bottom:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:16px;padding:11px 14px;border:1px solid var(--ln);border-radius:var(--r);background:var(--cd);box-shadow:0 4px 14px rgba(30,40,25,.08)}'
      + '.cv2-bar .sum{margin-left:auto;font-size:12.5px;color:var(--mu);font-variant-numeric:tabular-nums}'
      + '.cv2-bar .sum b{color:var(--ik);font-size:14px}'
      /* формы в ящике */
      + '#dBody .cv2-form{display:grid;gap:12px;font-size:13px}'
      + '#dBody .cv2-form label{display:block;font-size:11.5px;font-weight:500;color:var(--mu);margin-bottom:4px}'
      + '#dBody .cv2-form input,#dBody .cv2-form select,#dBody .cv2-form textarea{width:100%;padding:8px 10px;border:1px solid var(--ln,#e1dac9);border-radius:8px;background:var(--cd,#fbf9f2);color:var(--ik,#26301f);font:inherit}'
      + '#dBody .cv2-form input:focus,#dBody .cv2-form select:focus,#dBody .cv2-form textarea:focus{outline:none;border-color:var(--gr,#3d6b47)}'
      + '#dBody .cv2-form .fr{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
      + '#dBody .cv2-form .fa{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}'
      + 'body.compact .cv2-item{padding:10px 12px}body.compact .cv2-thumb{width:40px;height:40px}'
      + '@media(max-width:640px){.cv2-row{flex-wrap:wrap}.cv2-price{text-align:left;min-width:0;width:100%;padding-left:74px}.cv2-price.none{padding-left:74px}.cv2-stat{min-width:50%;border-bottom:1px solid var(--ln)}.cv2-search{min-width:100%}#dBody .cv2-form .fr{grid-template-columns:1fr}.cv2-acts select{flex:1 1 100%}}';
    document.head.appendChild(st);
  }

  /* ---------- нормализация предложений (чинит расчёт 0,00) ---------- */
  function normOffer(o) {
    var r = E.rates(null), n = Object.assign({}, o);
    if (o.priceCNY == null && o.priceRUB == null && o.price != null) {
      var v = N(o.price), c = o.currency || 'CNY';
      if (c === 'CNY') n.priceCNY = v;
      else if (c === 'RUB') n.priceRUB = v;
      else if (c === 'USD') n.priceRUB = Math.round(v * r.usd * 100) / 100;
      else if (c === 'USDT') n.priceRUB = Math.round(v * r.usdt * 100) / 100;
    }
    n.currency = o.currency || (N(o.priceCNY) ? 'CNY' : 'RUB');
    n.price = o.price != null ? o.price : (N(o.priceCNY) || N(o.priceRUB));
    return n;
  }
  function calcOf(item, o) { return E.offerCalc(item, normOffer(o), E.cp()); }
  CT.getBestOffer = function (id) {
    var item = CT.getItem(id); if (!item) return null;
    var src = (item.offers && item.offers.length) ? item.offers : [{ supplier: 'Основная цена', url: item.marketplaceUrl, priceCNY: item.priceCNY, priceRUB: item.priceRUB, chinaDelivery: 0 }];
    if (!N(item.priceCNY) && !N(item.priceRUB) && !(item.offers || []).length) return null;
    var best = null;
    src.forEach(function (o) {
      var c = calcOf(item, o);
      if (c.total > 0 && (!best || c.per < best.calc.per)) best = { offer: normOffer(o), calc: c };
    });
    return best;
  };
  CT.getStats = function (listId) {
    var items = listId ? CT.getItemsInList(listId) : S.cartV2.items;
    var s = { items: items.length, offers: 0, totalQty: 0, totalWeight: 0, totalPrice: 0, totalSavings: 0 };
    items.forEach(function (it) {
      s.offers += (it.offers || []).length;
      s.totalQty += parseInt(it.qty) || 1;
      s.totalWeight += N(it.weightTotal);
      var b = CT.getBestOffer(it.id); if (!b) return;
      s.totalPrice += b.calc.total;
      if ((it.offers || []).length > 1) {
        var worst = 0;
        it.offers.forEach(function (o) { worst = Math.max(worst, calcOf(it, o).total); });
        s.totalSavings += Math.max(0, worst - b.calc.total);
      }
    });
    return s;
  };

  /* ---------- undo-снапшоты ---------- */
  function snap() { return JSON.parse(JSON.stringify(S.cartV2.items)); }
  function restore(s) { S.cartV2.items = s; CT.save(); C.render(); }

  /* ---------- рендер ---------- */
  C.V.cart = function () {
    CT.init();
    return '<section class="cv2">'
      + head() + tool() + tabs() + groups() + stats() + bulk() + items() + bar()
      + '</section>';
  };

  function head() {
    var m = CT.getMode();
    return '<div class="cv2-head"><h1 class="cv2-title">' + ic('cart', 18) + 'Корзина</h1>'
      + '<div class="cv2-seg" role="tablist">'
      + '<button class="' + (m === 'shopping' ? 'on' : '') + '" data-mode="shopping">' + ic('bag', 14) + 'Закупки</button>'
      + '<button class="' + (m === 'pro' ? 'on' : '') + '" data-mode="pro">' + ic('case', 14) + 'Профи</button>'
      + '</div></div>';
  }

  function tool() {
    return '<div class="cv2-tool">'
      + '<div class="cv2-search">' + ic('search', 14) + '<input id="cv2Q" type="search" placeholder="Поиск по названию, заметке, поставщику…" value="' + esc(S.cartQ || '') + '"></div>'
      + '<select id="cv2Sort" title="Сортировка">'
      + '<option value="date"' + (S.cartSort === 'date' ? ' selected' : '') + '>Сначала новые</option>'
      + '<option value="name"' + (!S.cartSort || S.cartSort === 'name' ? ' selected' : '') + '>По названию</option>'
      + '<option value="price"' + (S.cartSort === 'price' ? ' selected' : '') + '>По цене</option>'
      + '</select>'
      + '<button class="btn" data-act="additem">' + ic('plus', 14) + 'Товар</button>'
      + '<button class="btn" data-act="import">' + ic('up', 14) + 'Импорт</button>'
      + (C.P ? '<button class="btn" data-act="parser">' + ic('link', 14) + 'Парсер</button>' : '')
      + '<button class="btn" data-act="addlist">' + ic('list', 14) + 'Список</button>'
      + '</div>';
  }

  function tabs() {
    var cur = S.cartV2.currentList || 'want';
    var h = '<div class="cv2-tabs">';
    CT.getLists().forEach(function (l) {
      var custom = String(l.id).indexOf('custom_') === 0;
      h += '<button class="cv2-tab' + (l.id === cur ? ' on' : '') + '" data-list="' + l.id + '">'
        + ic(LIST_IC[l.id] || 'list', 14)
        + '<span>' + esc(l.name) + '</span>'
        + '<span class="cnt">' + CT.getItemsInList(l.id).length + '</span>'
        + (custom ? '<span class="kb" data-listmenu="' + l.id + '" title="Настройки списка">' + ic('more', 13) + '</span>' : '')
        + '</button>';
    });
    return h + '</div>';
  }

  function groups() {
    var cur = S.cartV2.currentGroup;
    var h = '<div class="cv2-groups"><button class="cv2-chip' + (!cur ? ' on' : '') + '" data-group="">Все группы</button>';
    CT.getGroups().forEach(function (g) {
      var n = CT.getItemsInGroup(g.id).length;
      if (!n && cur !== g.id) return;
      var custom = String(g.id).indexOf('group_') === 0;
      h += '<button class="cv2-chip' + (g.id === cur ? ' on' : '') + '" data-group="' + g.id + '">'
        + ic(GROUP_IC[g.id] || 'tag', 12) + esc(g.name) + ' <small>' + n + '</small>'
        + (custom ? '<span class="kb" data-groupmenu="' + g.id + '">' + ic('more', 12) + '</span>' : '')
        + '</button>';
    });
    return h + '<button class="cv2-chip add" data-act="addgroup">' + ic('plus', 12) + 'Группа</button></div>';
  }

  function stats() {
    var s = CT.getStats(S.cartV2.currentList);
    if (!s.items) return '';
    return '<div class="cv2-stats">'
      + '<div class="cv2-stat"><span>Позиций</span><b>' + s.items + '</b></div>'
      + '<div class="cv2-stat"><span>Штук</span><b>' + s.totalQty + '</b></div>'
      + '<div class="cv2-stat"><span>Вес</span><b>' + fmt(s.totalWeight) + ' кг</b></div>'
      + '<div class="cv2-stat"><span>Сумма</span><b>' + fmt(s.totalPrice) + ' ₽</b></div>'
      + (s.totalSavings > 0 ? '<div class="cv2-stat save"><span>Экономия</span><b>−' + fmt(s.totalSavings) + ' ₽</b></div>' : '')
      + '</div>';
  }

  function selCount() { return Object.keys(S.cartSel || {}).filter(function (k) { return S.cartSel[k]; }).length; }

  function bulk() {
    var n = selCount(); if (!n) return '';
    var h = '<div class="cv2-bulk"><b>Выбрано: ' + n + '</b>'
      + '<select id="cv2BulkMove"><option value="">Переместить в…</option>';
    CT.getLists().forEach(function (l) { if (l.id !== S.cartV2.currentList) h += '<option value="' + l.id + '">' + esc(l.name) + '</option>'; });
    h += '</select><button class="btn dgr" data-act="bulkdel">' + ic('trash', 13) + 'Удалить</button>'
      + '<button class="btn" data-act="unsel">' + ic('x', 13) + 'Снять выбор</button></div>';
    return h;
  }

  function items() {
    var list = CT.getFilteredItems();
    var lname = (CT.getList(S.cartV2.currentList) || {}).name || '';
    if (!list.length) {
      return '<div class="cv2-empty">' + ic('box', 30)
        + '<h3>Список «' + esc(lname) + '» пуст</h3>'
        + '<p>Добавьте товар вручную, из быстрого расчёта или импортируйте список из файла.</p>'
        + '<div class="row"><button class="btn pri" data-act="additem">' + ic('plus', 14) + 'Добавить товар</button>'
        + '<button class="btn" data-act="import">' + ic('up', 14) + 'Импорт CSV</button></div></div>';
    }
    var h = '<div class="cv2-items">';
    list.forEach(function (it) { h += card(it); });
    return h + '</div>';
  }

  function card(it) {
    var sel = S.cartSel && S.cartSel[it.id];
    var g = CT.getGroup(it.group), b = CT.getBestOffer(it.id);
    var h = '<div class="cv2-item' + (sel ? ' sel' : '') + '" draggable="true" data-item="' + it.id + '">'
      + '<div class="cv2-row">'
      + '<label class="cv2-check"><input type="checkbox" data-sel="' + it.id + '"' + (sel ? ' checked' : '') + '></label>'
      + '<div class="cv2-thumb">' + (it.photos && it.photos.length ? '<img src="' + it.photos[0] + '" alt="">' : ic('box', 20)) + '</div>'
      + '<div class="cv2-main"><div class="cv2-name">' + esc(it.name || 'Товар') + '</div>'
      + '<div class="cv2-meta">'
      + (g ? '<span class="g">' + ic(GROUP_IC[g.id] || 'tag', 11) + esc(g.name) + '</span><span class="d"></span>' : '')
      + '<span>' + (parseInt(it.qty) || 1) + ' шт</span>'
      + (N(it.weightTotal) > 0 ? '<span class="d"></span><span>' + fmt(it.weightTotal) + ' кг</span>' : '')
      + '</div></div>';
    if (b) {
      h += '<div class="cv2-price"><span class="l">Лучшая цена</span><span class="v">' + fmt(b.calc.per) + ' ₽/шт</span><span class="t">всего ' + fmt(b.calc.total) + ' ₽</span></div>';
    } else {
      h += '<div class="cv2-price none">нет цены — добавьте предложение</div>';
    }
    h += '</div>';

    if (it.note) h += '<div class="cv2-note">' + esc(it.note) + '</div>';

    if ((it.offers || []).length) {
      var bestId = b && b.offer.id;
      h += '<div class="cv2-offers"><button class="cv2-otgl" data-toggle="' + it.id + '">' + ic('scale', 13)
        + 'Предложения: ' + it.offers.length + (it.offers.length > 1 ? ' — сравнить' : '') + '</button>'
        + '<div class="cv2-olist" id="cv2off-' + it.id + '" style="display:none">';
      it.offers.slice().sort(function (a, c) { return calcOf(it, a).per - calcOf(it, c).per; }).forEach(function (o) {
        var c = calcOf(it, o), isBest = o.id === bestId;
        var sym = o.currency === 'CNY' ? '¥' : o.currency === 'USD' ? '$' : o.currency === 'USDT' ? '₮' : '₽';
        h += '<div class="cv2-orow' + (isBest ? ' best' : '') + '">'
          + '<div class="oi"><b>' + esc(o.supplier || 'Поставщик') + '</b> · ' + fmt(N(o.price)) + ' ' + sym
          + '<small>' + fmt(c.per) + ' ₽/шт · всего ' + fmt(c.total) + ' ₽' + (N(o.chinaDelivery) ? ' · доставка ' + fmt(o.chinaDelivery) + ' ¥' : '') + '</small></div>'
          + (isBest ? '<span class="bp">лучшее</span>' : '')
          + (o.url ? '<a class="btn ibtn" href="' + esc(o.url) + '" target="_blank" rel="noopener" title="Открыть ссылку">' + ic('link', 13) + '</a>' : '')
          + '<button class="btn ibtn dgr" data-offdel="' + it.id + ':' + o.id + '" title="Удалить предложение">' + ic('x', 13) + '</button>'
          + '</div>';
      });
      h += '</div></div>';
    }

    h += '<div class="cv2-acts">'
      + '<select data-move="' + it.id + '"><option value="">Переместить в…</option>';
    CT.getLists().forEach(function (l) { if (l.id !== it.list) h += '<option value="' + l.id + '">' + esc(l.name) + '</option>'; });
    h += '</select>'
      + '<button class="btn" data-edit="' + it.id + '">' + ic('edit', 13) + 'Изменить</button>'
      + '<button class="btn" data-addoff="' + it.id + '">' + ic('plus', 13) + 'Предложение</button>'
      + (it.list === 'done' ? '<button class="btn" data-again="' + it.id + '">' + ic('repeat', 13) + 'Заказать снова</button>' : '')
      + '<span class="sp"></span>'
      + '<button class="btn ibtn dgr" data-del="' + it.id + '" title="Удалить товар">' + ic('trash', 13) + '</button>'
      + '</div></div>';
    return h;
  }

  function bar() {
    var s = CT.getStats(S.cartV2.currentList), cur = S.cartV2.currentList;
    if (!s.items) return '';
    var h = '<div class="cv2-bar">';
    if (cur === 'ship') h += '<button class="btn pri" data-act="mkbox">' + ic('box', 14) + 'Создать коробку</button>';
    h += '<button class="btn" data-act="buyer">' + ic('doc', 14) + 'Заявка выкупщику</button>'
      + '<button class="btn" data-act="csv">' + ic('down', 14) + 'CSV</button>'
      + '<span class="sum">Итого <b>' + fmt(s.totalPrice) + ' ₽</b> · ' + fmt(s.totalWeight) + ' кг</span></div>';
    return h;
  }

  /* ---------- модальные формы ---------- */
  function groupOpts(sel) {
    return CT.getGroups().map(function (g) { return '<option value="' + g.id + '"' + (g.id === sel ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('');
  }

  function itemForm(id) {
    var it = id ? CT.getItem(id) : null;
    C.A.open(it ? 'Товар · ' + it.name : 'Новый товар',
      '<div class="cv2-form">'
      + '<div><label>Название</label><input id="fName" value="' + esc(it ? it.name : '') + '" placeholder="Например: кроссовки Nike"></div>'
      + '<div class="fr"><div><label>Количество, шт</label><input id="fQty" type="number" min="1" value="' + (it ? it.qty || 1 : 1) + '"></div>'
      + '<div><label>Вес общий, кг</label><input id="fW" type="number" step="0.01" value="' + esc(it ? it.weightTotal : '') + '"></div></div>'
      + '<div class="fr"><div><label>Цена, ¥</label><input id="fCny" type="number" step="0.01" value="' + esc(it ? it.priceCNY : '') + '"></div>'
      + '<div><label>Цена, ₽</label><input id="fRub" type="number" step="0.01" value="' + esc(it ? it.priceRUB : '') + '"></div></div>'
      + '<div><label>Ссылка на товар</label><input id="fUrl" type="url" value="' + esc(it ? it.marketplaceUrl : '') + '" placeholder="https://…"></div>'
      + '<div><label>Группа</label><select id="fGroup">' + groupOpts(it ? it.group : 'other') + '</select></div>'
      + '<div><label>Заметка</label><textarea id="fNote" rows="2">' + esc(it ? it.note : '') + '</textarea></div>'
      + '<div class="fa">'
      + (it ? '<button class="btn" id="fPhoto">' + ic('cam', 14) + 'Фото (' + (it.photos || []).length + '/' + C.PHOTO_MAX + ')</button>' : '')
      + (it && C.P ? '<button class="btn" id="fParse">' + ic('link', 14) + 'Парсер</button>' : '')
      + '</div>'
      + '<div class="fa"><button class="btn" id="fCancel">Отмена</button><button class="btn pri" id="fSave">' + (it ? 'Сохранить' : 'Добавить в «' + esc((CT.getList(S.cartV2.currentList) || {}).name || 'Хочу') + '»') + '</button></div>'
      + '</div>');
    U.$('fCancel').onclick = C.A.close;
    if (it) {
      U.$('fPhoto').onclick = function () {
        it.photos = it.photos || [];
        if (it.photos.length >= C.PHOTO_MAX) { C.fx.toast('Максимум ' + C.PHOTO_MAX + ' фото'); return; }
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = function () {
          var f = inp.files[0]; if (!f) return;
          var r = new FileReader();
          r.onload = function () {
            var img = new Image();
            img.onload = function () {
              var M = C.PHOTO_PX, w = img.width, h = img.height;
              if (w > h) { if (w > M) { h *= M / w; w = M; } } else { if (h > M) { w *= M / h; h = M; } }
              var cv = document.createElement('canvas');
              cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
              cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
              it.photos.push(cv.toDataURL('image/jpeg', C.PHOTO_Q));
              CT.updateItem(id, { photos: it.photos });
              C.A.close(); C.render(); C.fx.toast('Фото добавлено');
            };
            img.src = r.result;
          };
          r.readAsDataURL(f);
        };
        inp.click();
      };
      if (C.P) U.$('fParse').onclick = function () { C.A.close(); setTimeout(function () { C.P.openUrlParser(id); }, 180); };
    }
    U.$('fSave').onclick = function () {
      var name = U.$('fName').value.trim();
      if (!name) { C.fx.toast('Введите название'); return; }
      var data = { name: name, qty: U.$('fQty').value || 1, weightTotal: U.$('fW').value, priceCNY: U.$('fCny').value, priceRUB: U.$('fRub').value, marketplaceUrl: U.$('fUrl').value, group: U.$('fGroup').value, note: U.$('fNote').value };
      if (it) CT.updateItem(id, data);
      else CT.addItem(Object.assign({ list: S.cartV2.currentList || 'want' }, data));
      C.A.close(); C.render(); C.fx.toast(it ? 'Сохранено' : 'Товар добавлен');
    };
  }

  function offerForm(itemId) {
    var it = CT.getItem(itemId); if (!it) return;
    var mp = '<optgroup label="Китай">';
    Object.keys(CT.MARKETPLACES.china).forEach(function (k) { var m = CT.MARKETPLACES.china[k]; mp += '<option value="' + k + '" data-cur="' + m.currency + '">' + m.name + '</option>'; });
    mp += '</optgroup><optgroup label="Россия">';
    Object.keys(CT.MARKETPLACES.russia).forEach(function (k) { var m = CT.MARKETPLACES.russia[k]; mp += '<option value="' + k + '" data-cur="' + m.currency + '">' + m.name + '</option>'; });
    mp += '</optgroup>';
    C.A.open('Предложение · ' + it.name,
      '<div class="cv2-form">'
      + '<div><label>Маркетплейс</label><select id="oMp"><option value="">Выбрать…</option>' + mp + '<option value="manual">Ввести вручную</option></select></div>'
      + '<div><label>Поставщик</label><input id="oSup" placeholder="Название магазина"></div>'
      + '<div><label>Ссылка</label><input id="oUrl" type="url" placeholder="https://…"></div>'
      + '<div class="fr"><div><label>Цена</label><input id="oPrice" type="number" step="0.01"></div>'
      + '<div><label>Валюта</label><select id="oCur"><option value="CNY">¥ юань</option><option value="RUB">₽ рубль</option><option value="USD">$ доллар</option><option value="USDT">₮ USDT</option></select></div></div>'
      + '<div><label>Доставка по Китаю, ¥</label><input id="oChina" type="number" step="0.01"></div>'
      + '<div><label>Заметка</label><textarea id="oNote" rows="2"></textarea></div>'
      + '<div class="fa"><button class="btn" id="oCancel">Отмена</button><button class="btn pri" id="oSave">Добавить</button></div></div>');
    U.$('oMp').onchange = function () {
      var o = this.options[this.selectedIndex];
      if (this.value && this.value !== 'manual') { U.$('oSup').value = o.textContent.trim(); U.$('oCur').value = o.getAttribute('data-cur') || 'CNY'; }
    };
    U.$('oCancel').onclick = C.A.close;
    U.$('oSave').onclick = function () {
      if (!N(U.$('oPrice').value)) { C.fx.toast('Укажите цену'); return; }
      CT.addOffer(itemId, { marketplace: U.$('oMp').value, supplier: U.$('oSup').value || 'Поставщик', url: U.$('oUrl').value, price: N(U.$('oPrice').value), currency: U.$('oCur').value, chinaDelivery: N(U.$('oChina').value), note: U.$('oNote').value });
      C.A.close(); C.render(); C.fx.toast('Предложение добавлено');
    };
  }

  function nameForm(title, value, cb) {
    C.A.open(title, '<div class="cv2-form"><div><label>Название</label><input id="nVal" value="' + esc(value || '') + '"></div>'
      + '<div class="fa"><button class="btn" id="nCancel">Отмена</button><button class="btn pri" id="nOk">Сохранить</button></div></div>');
    U.$('nCancel').onclick = C.A.close;
    U.$('nOk').onclick = function () {
      var v = U.$('nVal').value.trim(); if (!v) { C.fx.toast('Введите название'); return; }
      C.A.close(); cb(v);
    };
    setTimeout(function () { U.$('nVal').focus(); }, 60);
  }

  function listMenu(id) {
    var l = CT.getList(id); if (!l) return;
    C.A.open('Список · ' + l.name, '<div class="cv2-form"><div class="fa">'
      + '<button class="btn" id="lmRen">' + ic('edit', 14) + 'Переименовать</button>'
      + '<button class="btn dgr" id="lmDel">' + ic('trash', 14) + 'Удалить список</button></div>'
      + '<p style="font-size:12px;color:var(--mu,#757e6a)">При удалении товары переедут в «Хочу».</p></div>');
    U.$('lmRen').onclick = function () { C.A.close(); nameForm('Переименовать список', l.name, function (v) { l.name = v; CT.save(); C.render(); }); };
    U.$('lmDel').onclick = function () { C.A.close(); CT.removeList(id); };
  }
  function groupMenu(id) {
    var g = CT.getGroup(id); if (!g) return;
    C.A.open('Группа · ' + g.name, '<div class="cv2-form"><div class="fa">'
      + '<button class="btn" id="gmRen">' + ic('edit', 14) + 'Переименовать</button>'
      + '<button class="btn dgr" id="gmDel">' + ic('trash', 14) + 'Удалить группу</button></div>'
      + '<p style="font-size:12px;color:var(--mu,#757e6a)">При удалении товары переедут в «Разное».</p></div>');
    U.$('gmRen').onclick = function () { C.A.close(); nameForm('Переименовать группу', g.name, function (v) { g.name = v; CT.save(); C.render(); }); };
    U.$('gmDel').onclick = function () { C.A.close(); CT.removeGroup(id); };
  }

  /* ---------- события ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, q;
    if (!t.closest || !t.closest('.cv2')) return;

    if ((q = t.closest('[data-listmenu]'))) { e.stopPropagation(); listMenu(q.getAttribute('data-listmenu')); return; }
    if ((q = t.closest('[data-groupmenu]'))) { e.stopPropagation(); groupMenu(q.getAttribute('data-groupmenu')); return; }
    if ((q = t.closest('[data-mode]'))) { CT.setMode(q.getAttribute('data-mode')); return; }
    if ((q = t.closest('[data-list]'))) { S.cartV2.currentList = q.getAttribute('data-list'); S.cartSel = {}; CT.save(); C.render(); return; }
    if ((q = t.closest('[data-group]'))) { S.cartV2.currentGroup = q.getAttribute('data-group') || null; CT.save(); C.render(); return; }
    if ((q = t.closest('[data-toggle]'))) {
      var box = U.$('cv2off-' + q.getAttribute('data-toggle'));
      if (box) box.style.display = box.style.display === 'none' ? 'grid' : 'none';
      return;
    }
    if ((q = t.closest('[data-edit]'))) { itemForm(q.getAttribute('data-edit')); return; }
    if ((q = t.closest('[data-addoff]'))) { offerForm(q.getAttribute('data-addoff')); return; }
    if ((q = t.closest('[data-again]'))) { CT.orderAgain(q.getAttribute('data-again')); return; }
    if ((q = t.closest('[data-offdel]'))) {
      var pp = q.getAttribute('data-offdel').split(':'), it = CT.getItem(pp[0]);
      if (!it) return;
      var before = JSON.parse(JSON.stringify(it.offers));
      CT.removeOffer(pp[0], pp[1]); C.render();
      C.fx.toast('Предложение удалено', function () { CT.updateItem(pp[0], { offers: before }); C.render(); });
      return;
    }
    if ((q = t.closest('[data-del]'))) {
      var id = q.getAttribute('data-del'), s0 = snap();
      CT.removeItem(id); C.render();
      C.fx.toast('Товар удалён', function () { restore(s0); });
      return;
    }
    if ((q = t.closest('[data-act]'))) {
      var a = q.getAttribute('data-act');
      if (a === 'additem') itemForm(null);
      else if (a === 'import') CT.importFromFile();
      else if (a === 'parser' && C.P) C.P.openUrlParser(null);
      else if (a === 'addlist') nameForm('Новый список', '', function (v) { var l = CT.addList(v, 'list'); if (l) { S.cartV2.currentList = l.id; CT.save(); C.render(); } });
      else if (a === 'addgroup') nameForm('Новая группа', '', function (v) { CT.addGroup(v, 'tag'); });
      else if (a === 'unsel') { S.cartSel = {}; C.render(); }
      else if (a === 'bulkdel') {
        var s1 = snap(), n = selCount();
        CT.getSelectedItems().forEach(function (x) { CT.removeItem(x.id); });
        S.cartSel = {}; C.render();
        C.fx.toast('Удалено: ' + n, function () { restore(s1); });
      }
      else if (a === 'mkbox') CT.createBoxFromList('ship');
      else if (a === 'buyer') { if (C.B) C.B.openDialog(S.cartV2.currentList); else CT.buyerRequest(S.cartV2.currentList); }
      else if (a === 'csv') CT.exportList(S.cartV2.currentList);
      return;
    }
  }, true);

  document.addEventListener('change', function (e) {
    var t = e.target, q;
    if (t.id === 'cv2Sort') { S.cartSort = t.value; C.render(); return; }
    if (t.id === 'cv2BulkMove' && t.value) {
      var s2 = snap(), to = t.value, n = selCount();
      CT.moveSelectedToList(to);
      C.fx.toast('Перемещено: ' + n, function () { restore(s2); });
      return;
    }
    if ((q = t.closest && t.closest('[data-sel]'))) {
      S.cartSel = S.cartSel || {};
      S.cartSel[q.getAttribute('data-sel')] = q.checked;
      C.render(); return;
    }
    if ((q = t.closest && t.closest('[data-move]')) && q.value) {
      var id = q.getAttribute('data-move'), s3 = snap();
      CT.moveItemToList(id, q.value);
      var ln = (CT.getList(q.value) || {}).name || '';
      C.render();
      C.fx.toast('Перемещено в «' + ln + '»', function () { restore(s3); });
    }
  }, true);

  document.addEventListener('input', function (e) {
    if (e.target.id !== 'cv2Q') return;
    var pos = e.target.selectionStart;
    S.cartQ = e.target.value;
    C.render();
    requestAnimationFrame(function () {
      var inp = U.$('cv2Q');
      if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (err) {} }
    });
  }, true);

  /* ---------- drag & drop между списками ---------- */
  var dragIds = null;
  document.addEventListener('dragstart', function (e) {
    var cardEl = e.target.closest && e.target.closest('.cv2-item');
    if (!cardEl) return;
    if (e.target.closest('input,select,textarea,button,a,label')) { e.preventDefault(); return; }
    var id = cardEl.getAttribute('data-item');
    dragIds = (S.cartSel && S.cartSel[id] && selCount() > 1)
      ? CT.getSelectedItems().map(function (x) { return String(x.id); })
      : [String(id)];
    cardEl.classList.add('dragging');
    try { e.dataTransfer.setData('text/plain', dragIds.join(',')); e.dataTransfer.effectAllowed = 'move'; } catch (err) {}
  }, true);
  document.addEventListener('dragend', function () {
    dragIds = null;
    document.querySelectorAll('.cv2-item.dragging,.cv2-tab.drop').forEach(function (el) { el.classList.remove('dragging', 'drop'); });
  }, true);
  document.addEventListener('dragover', function (e) {
    var tab = e.target.closest && e.target.closest('.cv2-tab');
    if (!tab || !dragIds) return;
    e.preventDefault();
    document.querySelectorAll('.cv2-tab.drop').forEach(function (el) { el.classList.remove('drop'); });
    tab.classList.add('drop');
  }, true);
  document.addEventListener('drop', function (e) {
    var tab = e.target.closest && e.target.closest('.cv2-tab');
    if (!tab || !dragIds) return;
    e.preventDefault();
    var to = tab.getAttribute('data-list'), s4 = snap(), n = dragIds.length;
    if (to !== S.cartV2.currentList) {
      dragIds.forEach(function (id) { CT.moveItemToList(id, to); });
      S.cartSel = {};
      C.render();
      C.fx.toast('Перемещено: ' + n + ' → «' + ((CT.getList(to) || {}).name || '') + '»', function () { restore(s4); });
    }
    dragIds = null;
  }, true);

})(window.CC);
