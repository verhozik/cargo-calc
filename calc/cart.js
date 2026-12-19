/* cart.js — корзина целиком: навигация → панель → позиции → предложения → добавление товара.
   Самодостаточный модуль. Подключается последним, перехватывает свои события в capture-фазе.
   Данные и математика — общие (CC.S.cart, CC.E), конкурирующего состояния нет. */
(function (C) {
  "use strict";
  if (!C || C.CART) return;
  var U = C.U, S = C.S, E = C.E, A = C.A, esc = U.esc, fmt = U.fmt, N = U.N;
  var DRAG = null;

  /* ================= СТИЛЬ ================= */
  var css = ""
  + ".kc-navadd{margin-left:6px;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:1px solid var(--green);color:var(--green-d);background:var(--card);font:700 12px/1 inherit;cursor:pointer;flex:none}"
  + ".kc-navadd:hover{background:var(--green);color:#fff}"
  + ".kc-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:var(--card);border:1px solid var(--line);border-left:3px solid var(--steel);padding:7px 9px;margin-bottom:10px;position:sticky;top:calc(var(--nav-h,56px) + 6px);z-index:30;box-shadow:0 1px 3px rgba(38,37,31,.07)}"
  + ".kc-bar input,.kc-bar select{border-radius:0;border:1px solid var(--line);background:var(--surface);color:var(--ink);height:28px;padding:4px 7px;font:12px/1.2 inherit}"
  + ".kc-bar input:focus,.kc-bar select:focus{outline:none;border-color:var(--green);background:var(--card);box-shadow:none}"
  + ".kc-bar input[type=search]{flex:1;min-width:150px}"
  + ".kc-bar .kc-mini{width:70px;text-align:right;font-variant-numeric:tabular-nums}"
  + ".kc-bar .kc-tg{display:flex;align-items:center;gap:4px;font:700 10px/1 inherit;letter-spacing:.3px;text-transform:uppercase;color:var(--ink3);white-space:nowrap}"
  + ".kc-bar .kc-tg input[type=checkbox]{width:14px;height:14px;accent-color:var(--green);padding:0}"
  + ".kc-btn{border-radius:0;border:1px solid var(--green);background:var(--card);color:var(--green-d);padding:5px 9px;font:700 11px/1.3 inherit;cursor:pointer;transition:filter .14s,background .14s}"
  + ".kc-btn:hover{background:var(--green-s)}"
  + ".kc-btn:active{filter:brightness(.95)}"
  + ".kc-btn.pri{background:var(--grad);border-color:transparent;color:#fff}"
  + "body.dark .kc-btn.pri{color:#14180F}"
  + ".kc-btn.amb{background:linear-gradient(135deg,var(--amber),#D9A93F);border-color:transparent;color:#241C08}"
  + ".kc-btn.dgr{background:var(--clay);border-color:transparent;color:#fff}"
  + ".kc-btn.sm{padding:3px 6px;font-size:10.5px}"
  + ".kc-views{display:flex;gap:5px;align-items:center;overflow-x:auto;padding:5px 0;margin-bottom:8px;scrollbar-width:thin;scrollbar-color:var(--steel) var(--surface)}"
  + ".kc-views::-webkit-scrollbar{height:7px}"
  + ".kc-views::-webkit-scrollbar-track{background:var(--surface)}"
  + ".kc-views::-webkit-scrollbar-thumb{background:var(--steel)}"
  + ".kc-views::-webkit-scrollbar-thumb:hover{background:var(--amber)}"
  + ".kc-chip{display:inline-flex;align-items:center;gap:5px;flex:none;border:1px solid var(--line);background:var(--card);color:var(--green-d);padding:4px 8px;font:700 11px/1.3 inherit;cursor:grab}"
  + ".kc-chip.on{background:var(--steel);border-color:var(--steel);color:#fff}"
  + ".kc-chip.drag{opacity:.4}"
  + ".kc-chip b{font-weight:700;cursor:pointer}"
  + ".kc-chip i{font-style:normal;cursor:pointer;color:var(--clay);padding:0 2px}"
  + ".kc-chip.on i{color:#fff}"
  + ".kc-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:6px;margin-bottom:10px}"
  + ".kc-kpi{background:var(--card);border:1px solid var(--line);border-top:2px solid var(--green);padding:7px 9px}"
  + ".kc-kpi:nth-child(2){border-top-color:var(--amber)}"
  + ".kc-kpi:nth-child(3){border-top-color:var(--steel)}"
  + ".kc-kpi:nth-child(4){border-top-color:var(--teal)}"
  + ".kc-kpi:nth-child(5){border-top-color:var(--plum)}"
  + ".kc-kpi b{display:block;font:800 16px/1.2 inherit;color:var(--green-d);font-variant-numeric:tabular-nums;letter-spacing:-.2px}"
  + ".kc-kpi span{font:700 9.5px/1.3 inherit;letter-spacing:.3px;text-transform:uppercase;color:var(--ink3)}"
  + ".kc-bulk{display:none;gap:6px;align-items:center;flex-wrap:wrap;background:var(--steel-s);border:1px solid var(--steel);border-left:3px solid var(--steel);padding:6px 9px;margin-bottom:8px}"
  + ".kc-bulk.on{display:flex}"
  + ".kc-bulk b{font:700 11.5px/1 inherit;color:var(--steel)}"
  + ".kc-note{padding:7px 9px;font:600 11.5px/1.4 inherit;border:1px solid var(--amber);border-left:3px solid var(--amber);background:var(--amber-s);color:var(--amber);margin-bottom:8px}"
  + ".kc-note a{color:inherit}"
  + ".kc-item{border:1px solid var(--line);border-left:3px solid var(--steel);background:var(--card);padding:8px 9px;margin-bottom:8px;transition:border-color .14s}"
  + ".kc-item:hover{border-left-color:var(--green)}"
  + ".kc-item.drag{opacity:.35;border-style:dashed}"
  + ".kc-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}"
  + ".kc-grip{cursor:grab;color:var(--ink3);padding:0 3px;font-size:13px;line-height:1;touch-action:none}"
  + ".kc-grip:hover{color:var(--green)}"
  + ".kc-head input[type=checkbox]{width:14px;height:14px;accent-color:var(--green);flex:none;padding:0}"
  + ".kc-nm{flex:1;min-width:140px;height:26px;padding:3px 5px;border:1px solid transparent;background:transparent;font:700 13px/1.2 inherit;color:var(--green-d);border-radius:0}"
  + ".kc-nm:hover{border-color:var(--line)}"
  + ".kc-nm:focus{outline:none;border-color:var(--green);background:var(--surface)}"
  + ".kc-meta{display:flex;gap:4px;align-items:center;font:700 10px/1 inherit;letter-spacing:.3px;text-transform:uppercase;color:var(--ink3)}"
  + ".kc-meta input{width:58px;height:24px;padding:3px 5px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:11.5px/1.2 inherit;text-align:right;border-radius:0;font-variant-numeric:tabular-nums}"
  + ".kc-meta input:focus{outline:none;border-color:var(--green);background:var(--card)}"
  + ".kc-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;font:700 10px/1.35 inherit;border:1px solid transparent;border-radius:0}"
  + ".kc-badge.best{background:var(--amber);border-color:var(--amber);color:#241C08}"
  + ".kc-badge.ok{background:var(--green-s);border-color:var(--green);color:var(--green-d)}"
  + ".kc-badge.bad{background:var(--clay-s);border-color:var(--clay);color:var(--clay)}"
  + ".kc-badge.warn{background:var(--amber-s);border-color:var(--amber);color:var(--amber)}"
  + ".kc-badge.info{background:var(--steel-s);border-color:var(--steel);color:var(--steel)}"
  + ".kc-hrow{display:grid;grid-template-columns:18px 1.2fr 72px 72px 72px 96px 54px;gap:5px;padding:0 6px 3px;font:700 9px/1.3 inherit;letter-spacing:.4px;text-transform:uppercase;color:var(--ink3)}"
  + ".kc-op{display:grid;grid-template-columns:18px 1.2fr 72px 72px 72px 96px 54px;gap:5px;align-items:center;padding:5px 6px;margin-bottom:4px;border:1px solid var(--line);background:var(--surface);transition:border-color .14s,background .14s}"
  + ".kc-op:hover{border-color:var(--moss)}"
  + ".kc-op.best{border-color:var(--amber);border-left:3px solid var(--amber);background:var(--amber-s);padding-left:4px}"
  + ".kc-star{color:var(--amber);font-size:12px;text-align:center;line-height:1}"
  + ".kc-op input{height:24px;padding:3px 5px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:11.5px/1.2 inherit;border-radius:0;min-width:0}"
  + ".kc-op input[type=number]{text-align:right;font-variant-numeric:tabular-nums}"
  + ".kc-op input:focus{outline:none;border-color:var(--green)}"
  + ".kc-op input::placeholder{color:var(--ink3);font-size:11px}"
  + ".kc-land{text-align:right;font:800 12px/1.2 inherit;color:var(--green-d);font-variant-numeric:tabular-nums}"
  + ".kc-land small{display:block;font:600 9.5px/1.2 inherit;color:var(--ink3)}"
  + ".kc-acts{display:flex;gap:2px;justify-content:flex-end}"
  + ".kc-url{font:10px/1.3 inherit;margin:-1px 0 5px 23px}"
  + ".kc-url a{color:var(--steel);text-decoration:none;border-bottom:1px dotted var(--steel);word-break:break-all}"
  + ".kc-url a:hover{color:var(--green-d);border-bottom-color:var(--green-d)}"
  + ".kc-empty{padding:22px;border:1px dashed var(--line);background:var(--surface);text-align:center;color:var(--ink3);font-size:12px}"
  + ".kc-empty .kc-btn{margin-top:10px}"
  + ".kc-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}"
  + ".kc-top h1{margin:0;font:800 18px/1.2 inherit;color:var(--green-d);letter-spacing:-.2px}"
  + ".kc-top .sp{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}"
  + "body.kc-compact .kc-item{padding:6px 7px;margin-bottom:6px}"
  + "body.kc-compact .kc-hrow{display:none}"
  + "body.kc-compact .kc-op{padding:3px 5px;margin-bottom:3px;gap:4px}"
  + "body.kc-compact .kc-op input{height:22px;padding:2px 4px;font-size:11px}"
  + "body.kc-compact .kc-meta input{height:22px}"
  + "body.kc-compact .kc-url{display:none}"
  + "body.kc-compact .kc-land small{display:none}"
  + ".kc-form{display:grid;grid-template-columns:1fr 1fr;gap:8px}"
  + ".kc-form label{display:block;font:700 10px/1.3 inherit;letter-spacing:.3px;text-transform:uppercase;color:var(--ink3);margin:0 0 3px}"
  + ".kc-form input,.kc-form select,.kc-form textarea{width:100%;border-radius:0;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:5px 7px;font:12.5px/1.3 inherit}"
  + ".kc-form input:focus,.kc-form select:focus,.kc-form textarea:focus{outline:none;border-color:var(--green);background:var(--card)}"
  + ".kc-form .full{grid-column:1/-1}"
  + ".kc-sect{grid-column:1/-1;font:700 10px/1.3 inherit;letter-spacing:.4px;text-transform:uppercase;color:var(--steel);border-top:1px solid var(--line);padding-top:8px;margin-top:2px}"
  + ".kc-calc{border:1px solid var(--line);border-left:3px solid var(--green);background:var(--surface);padding:6px 8px;margin-top:10px}"
  + ".kc-calc .r{display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:12px;border-bottom:1px dashed var(--line)}"
  + ".kc-calc .r:last-child{border:none;font-weight:800;color:var(--green-d)}"
  + ".kc-actsrow{display:flex;gap:6px;margin-top:12px;flex-wrap:wrap}"
  + "@media(max-width:860px){"
  + ".kc-bar{position:static}"
  + ".kc-hrow{display:none}"
  + ".kc-op{grid-template-columns:18px 1fr 1fr;gap:4px;padding:6px}"
  + ".kc-op input[data-kco='supplier']{grid-column:2/4}"
  + ".kc-land{grid-column:2/4;text-align:left}"
  + ".kc-acts{grid-column:3/4;justify-content:flex-end}"
  + ".kc-nm{min-width:100%;order:-1}"
  + ".kc-form{grid-template-columns:1fr}"
  + "}";
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ================= НАВИГАЦИЯ ================= */
  function navHook() {
    var nav = document.querySelector('.nav[data-view="cart"]');
    if (!nav || nav.querySelector('.kc-navadd')) return;
    var b = document.createElement('span');
    b.className = 'kc-navadd'; b.setAttribute('data-kc', 'navadd');
    b.title = 'Добавить товар в корзину'; b.textContent = '＋';
    nav.appendChild(b);
  }
  function badge() { var e = U.$('cntCart'); if (e) e.textContent = S.cart.length; }

  /* ================= ЭКРАН ================= */
  function view() {
    navHook();
    var p = E.cp(), t = E.cartTotals(), list = E.cartList();
    document.body.classList.toggle('kc-compact', p.compact);
    var h = '<div class="kc-top"><h1>Корзина</h1><div class="sp">'
      + '<button class="kc-btn pri" data-kc="add">＋ Товар</button>'
      + '<button class="kc-btn" data-kc="frombox">Из коробки</button>'
      + '<button class="kc-btn" data-kc="buyer">Заявка выкупщику</button>'
      + '<button class="kc-btn amb" data-kc="transfer">В коробку</button>'
      + '<button class="kc-btn dgr" data-kc="clear">Очистить</button>'
      + '</div></div>';

    h += '<div class="kc-bar">'
      + '<input type="search" id="kcQ" placeholder="Поиск: товар, поставщик, ссылка…" value="' + esc(S.cartQ) + '">'
      + '<select id="kcFilter"><option value="all">Все позиции</option><option value="multi">Есть сравнение</option><option value="noprice">Без цены</option><option value="issue">Проблемы приёмки</option></select>'
      + '<select id="kcSort"><option value="name">По названию</option><option value="total">По сумме</option><option value="save">По экономии</option><option value="qty">По количеству</option></select>'
      + '<span class="kc-tg">Курс ¥<input class="kc-mini" type="number" step="0.01" id="kcRate" value="' + p.rate + '"></span>'
      + '<span class="kc-tg">Карго ¥/кг<input class="kc-mini" type="number" step="0.01" id="kcTariff" value="' + (p.tariff || '') + '"></span>'
      + '<span class="kc-tg">Комиссия %<input class="kc-mini" type="number" step="0.1" id="kcComm" value="' + (p.comm || '') + '"></span>'
      + '<label class="kc-tg"><input type="checkbox" id="kcSave"' + (p.savings ? ' checked' : '') + '> Экономия</label>'
      + '<label class="kc-tg"><input type="checkbox" id="kcCompact"' + (p.compact ? ' checked' : '') + '> Компактно</label>'
      + '<label class="kc-tg"><input type="checkbox" id="kcAll"> Все</label>'
      + '<button class="kc-btn" data-kc="csv">CSV</button>'
      + '<button class="kc-btn" data-kc="saveview">Сохранить вид</button>'
      + '</div>';

    if (S.cartViews.length) {
      h += '<div class="kc-views">' + S.cartViews.map(function (v, i) {
        return '<span class="kc-chip" draggable="true" data-kcv="' + i + '"><b data-kc="loadview" data-i="' + i + '">' + esc(v.name) + '</b><i data-kc="delview" data-i="' + i + '">✕</i></span>';
      }).join('') + '</div>';
    }

    h += '<div class="kc-kpis">'
      + '<div class="kc-kpi"><b>' + t.items + '</b><span>Позиций</span></div>'
      + '<div class="kc-kpi"><b>' + t.offers + '</b><span>Предложений</span></div>'
      + '<div class="kc-kpi"><b>' + t.qty + '</b><span>Штук</span></div>'
      + '<div class="kc-kpi"><b>' + fmt(t.sum) + ' ₽</b><span>По лучшим</span></div>'
      + '<div class="kc-kpi"><b>' + fmt(t.save) + ' ₽</b><span>Экономия</span></div>'
      + '</div>';

    if (C.auth.locked()) h += '<div class="kc-note">Бесплатный тариф: 1 позиция в корзине. <a href="index.html#price">Подписка →</a></div>';

    var selN = Object.keys(S.cartSel).length;
    h += '<div class="kc-bulk' + (selN ? ' on' : '') + '"><b>Выбрано: ' + selN + '</b>'
      + '<button class="kc-btn sm dgr" data-kc="bulkdel">Удалить</button>'
      + '<button class="kc-btn sm" data-kc="bulktransfer">В коробку</button>'
      + '<button class="kc-btn sm" data-kc="bulkclear">Снять</button></div>';

    if (!t.items) {
      h += '<div class="kc-empty">Корзина пуста. Добавьте товар вручную или загрузите позиции из коробки.<br><button class="kc-btn pri" data-kc="add">＋ Добавить товар</button></div>';
      return h;
    }

    list.forEach(function (x) {
      var it = x.it, e = x.e;
      h += '<div class="kc-item" draggable="true" data-kcitem="' + it.id + '">'
        + '<div class="kc-head"><span class="kc-grip">⠿</span>'
        + '<input type="checkbox" data-kcsel="' + it.id + '"' + (S.cartSel[it.id] ? ' checked' : '') + '>'
        + '<input class="kc-nm" data-kci="name" data-id="' + it.id + '" value="' + esc(it.name) + '">'
        + '<span class="kc-meta">шт<input type="number" data-kci="qty" data-id="' + it.id + '" value="' + esc(it.qty || 1) + '">кг<input type="number" step="0.001" data-kci="weightTotal" data-id="' + it.id + '" value="' + esc(it.weightTotal) + '"></span>'
        + (e.best ? '<span class="kc-badge best" data-kcbest="' + it.id + '">' + fmt(e.total) + ' ₽</span>' : '<span class="kc-badge bad" data-kcbest="' + it.id + '">нет цены</span>')
        + (p.savings && e.save > 0 ? '<span class="kc-badge ok" data-kcsave="' + it.id + '">экономия ' + fmt(e.save) + ' ₽</span>' : '<span class="kc-badge ok" data-kcsave="' + it.id + '" style="display:none"></span>')
        + recvBadge(it)
        + '<button class="kc-btn sm" data-kc="edit" data-id="' + it.id + '">Править</button>'
        + '<button class="kc-btn sm" data-kc="recv" data-id="' + it.id + '">Приёмка</button>'
        + '<button class="kc-btn sm dgr" data-kc="del" data-id="' + it.id + '">✕</button>'
        + '</div>';
      h += '<div class="kc-hrow"><span></span><span>Поставщик</span><span>Цена ¥</span><span>Цена ₽</span><span>Дост. Китаю ¥</span><span style="text-align:right">Себестоимость</span><span></span></div>';
      (it.offers || []).forEach(function (o) {
        var cc = E.offerCalc(it, o, p), isBest = e.best && e.best.o === o;
        h += '<div class="kc-op' + (isBest ? ' best' : '') + '" data-kcop="' + o.id + '">'
          + '<span class="kc-star">' + (isBest ? '★' : '') + '</span>'
          + '<input data-kco="supplier" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.supplier || '') + '" placeholder="Поставщик">'
          + '<input type="number" step="0.01" data-kco="priceCNY" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.priceCNY) + '" placeholder="0">'
          + '<input type="number" step="0.01" data-kco="priceRUB" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.priceRUB) + '" placeholder="0">'
          + '<input type="number" step="0.01" data-kco="chinaDelivery" data-id="' + it.id + '" data-oid="' + o.id + '" value="' + esc(o.chinaDelivery) + '" placeholder="0">'
          + '<span class="kc-land">' + fmt(cc.total) + ' ₽<small>' + fmt(cc.per) + ' ₽/шт</small></span>'
          + '<span class="kc-acts"><button class="kc-btn sm" data-kc="opedit" data-id="' + it.id + '" data-oid="' + o.id + '">⋮</button><button class="kc-btn sm dgr" data-kc="opdel" data-id="' + it.id + '" data-oid="' + o.id + '">✕</button></span>'
          + '</div>';
        if (o.url) h += '<div class="kc-url"><a href="' + esc(o.url) + '" target="_blank" rel="noopener">' + esc(o.url) + '</a></div>';
      });
      h += '<button class="kc-btn sm" data-kc="opadd" data-id="' + it.id + '">＋ Предложение</button></div>';
    });
    return h;
  }
  function recvBadge(it) {
    if (!it.received) return '';
    var m = { ok:['ok','Принято'], short:['warn','Недокомплект'], defect:['bad','Брак'], missing:['bad','Не пришло'] }[it.received];
    if (!m) return '';
    return '<span class="kc-badge ' + m[0] + '">' + m[1] + (it.receivedQty ? ' ' + esc(it.receivedQty) + ' шт' : '') + '</span>';
  }

  /* ================= ЖИВОЕ ОБНОВЛЕНИЕ ================= */
  function refresh(id) {
    var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) return;
    var p = E.cp(), e = E.cartEval(it, p);
    var card = document.querySelector('.kc-item[data-kcitem="' + id + '"]'); if (!card) return;
    card.querySelectorAll('.kc-op').forEach(function (row) {
      var o = (it.offers || []).find(function (y) { return String(y.id) === String(row.getAttribute('data-kcop')); }); if (!o) return;
      var cc = E.offerCalc(it, o, p), isBest = e.best && e.best.o === o;
      row.classList.toggle('best', isBest);
      var s = row.querySelector('.kc-star'); if (s) s.textContent = isBest ? '★' : '';
      var l = row.querySelector('.kc-land'); if (l) l.innerHTML = fmt(cc.total) + ' ₽<small>' + fmt(cc.per) + ' ₽/шт</small>';
    });
    var bb = card.querySelector('[data-kcbest]');
    if (bb) { bb.className = 'kc-badge ' + (e.best ? 'best' : 'bad'); bb.textContent = e.best ? fmt(e.total) + ' ₽' : 'нет цены'; }
    var sb = card.querySelector('[data-kcsave]');
    if (sb) { if (p.savings && e.save > 0) { sb.style.display = ''; sb.textContent = 'экономия ' + fmt(e.save) + ' ₽'; } else sb.style.display = 'none'; }
    kpis();
  }
  function kpis() {
    var t = E.cartTotals(), k = document.querySelectorAll('.kc-kpi b');
    if (k.length >= 5) { k[0].textContent = t.items; k[1].textContent = t.offers; k[2].textContent = t.qty; k[3].textContent = fmt(t.sum) + ' ₽'; k[4].textContent = fmt(t.save) + ' ₽'; }
    badge();
  }
  function bulk() {
    var n = Object.keys(S.cartSel).length, b = document.querySelector('.kc-bulk');
    if (b) { b.classList.toggle('on', n > 0); b.querySelector('b').textContent = 'Выбрано: ' + n; }
  }
  function repaint() { C.store.persist(); C.render(); }
  function focusBack(id) { var e = U.$(id); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }

  /* ================= ФОРМЫ ================= */
  function offerFields(o) {
    return '<div class="kc-sect">Предложение поставщика</div>'
      + '<div><label>Поставщик</label><input id="kOfSup" value="' + esc(o ? o.supplier : '') + '"></div>'
      + '<div><label>Доставка по Китаю, ¥</label><input type="number" step="0.01" id="kOfChina" value="' + esc(o ? o.chinaDelivery : '') + '"></div>'
      + '<div class="full"><label>Ссылка на товар</label><input id="kOfUrl" value="' + esc(o ? o.url : '') + '"></div>'
      + '<div><label>Цена ¥ (за всё количество)</label><input type="number" step="0.01" id="kOfCny" value="' + esc(o ? o.priceCNY : '') + '"></div>'
      + '<div><label>Цена ₽ (за всё количество)</label><input type="number" step="0.01" id="kOfRub" value="' + esc(o ? o.priceRUB : '') + '"></div>'
      + '<div class="full"><label>Заметка к предложению</label><textarea id="kOfNote" rows="2">' + esc(o ? o.note || '' : '') + '</textarea></div>';
  }
  function preview(it) {
    var c = E.offerCalc(it, { priceCNY:U.$('kOfCny').value, priceRUB:U.$('kOfRub').value, chinaDelivery:U.$('kOfChina').value }, E.cp());
    U.$('kCalc').innerHTML = '<div class="r"><span>Товар</span><b>' + fmt(c.goods) + ' ₽</b></div>'
      + '<div class="r"><span>Доставка по Китаю</span><b>' + fmt(c.china) + ' ₽</b></div>'
      + '<div class="r"><span>Карго</span><b>' + fmt(c.cargo) + ' ₽</b></div>'
      + '<div class="r"><span>Комиссия</span><b>' + fmt(c.comm) + ' ₽</b></div>'
      + '<div class="r"><span>Себестоимость</span><b>' + fmt(c.total) + ' ₽ · ' + fmt(c.per) + ' ₽/шт</b></div>';
  }
  function bindPreview(it) {
    ['kOfCny','kOfRub','kOfChina'].forEach(function (k) { U.$(k).oninput = function () { preview(it); }; });
    preview(it);
  }
  function readOffer() {
    return { supplier:U.$('kOfSup').value || U.hostOf(U.$('kOfUrl').value), url:U.$('kOfUrl').value,
      priceCNY:U.$('kOfCny').value, priceRUB:U.$('kOfRub').value, chinaDelivery:U.$('kOfChina').value, note:U.$('kOfNote').value };
  }

  function addForm() {
    if (C.auth.locked() && S.cart.length >= 1) { C.fx.toast('На бесплатном тарифе 1 позиция в корзине.'); return; }
    A.open('Добавить товар', '<div class="kc-form">'
      + '<div class="full"><label>Название товара</label><input id="kItName" placeholder="Например: Термос детский 500 мл"></div>'
      + '<div><label>Количество, шт</label><input type="number" id="kItQty" value="1"></div>'
      + '<div><label>Вес общий, кг</label><input type="number" step="0.001" id="kItW"></div>'
      + '<div class="full"><label>Заметка</label><textarea id="kItNote" rows="2"></textarea></div>'
      + offerFields(null)
      + '</div><div class="kc-calc" id="kCalc"></div>'
      + '<div class="kc-actsrow"><button class="kc-btn pri" id="kItSave">Добавить в корзину</button><button class="kc-btn" id="kItCancel">Отмена</button></div>');
    var probe = { qty:1, weightTotal:'' };
    U.$('kItQty').oninput = function () { probe.qty = this.value; preview(probe); };
    U.$('kItW').oninput = function () { probe.weightTotal = this.value; preview(probe); };
    bindPreview(probe);
    U.$('kItCancel').onclick = A.close;
    U.$('kItSave').onclick = function () {
      var name = U.$('kItName').value.trim();
      if (!name) { C.fx.toast('Введите название товара'); U.$('kItName').focus(); return; }
      var it = { id:Date.now()+Math.random(), name:name, qty:U.$('kItQty').value||1, weightTotal:U.$('kItW').value,
        note:U.$('kItNote').value, received:'', receivedQty:'', receiveNote:'', offers:[] };
      var o = readOffer();
      if (o.priceCNY || o.priceRUB || o.supplier || o.url) it.offers.push(Object.assign({ id:Date.now()+Math.random() }, o));
      S.cart.push(it); A.close(); repaint(); C.fx.toast('Товар добавлен в корзину');
    };
  }

  function editForm(id) {
    var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) return;
    A.open('Позиция корзины', '<div class="kc-form">'
      + '<div class="full"><label>Название товара</label><input id="kItName" value="' + esc(it.name) + '"></div>'
      + '<div><label>Количество, шт</label><input type="number" id="kItQty" value="' + esc(it.qty || 1) + '"></div>'
      + '<div><label>Вес общий, кг</label><input type="number" step="0.001" id="kItW" value="' + esc(it.weightTotal) + '"></div>'
      + '<div class="full"><label>Заметка</label><textarea id="kItNote" rows="2">' + esc(it.note || '') + '</textarea></div>'
      + '</div><div class="kc-sect" style="margin-top:10px">Предложения (' + (it.offers || []).length + ')</div>'
      + (it.offers || []).map(function (o) {
          var c = E.offerCalc(it, o, E.cp());
          return '<div class="r" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed var(--line);font-size:12px"><span>' + esc(o.supplier || 'Поставщик') + '</span><b>' + fmt(c.total) + ' ₽</b></div>';
        }).join('')
      + '<div class="kc-actsrow"><button class="kc-btn pri" id="kItSave">Сохранить</button><button class="kc-btn" id="kItOffer">＋ Предложение</button><button class="kc-btn" id="kItCancel">Отмена</button></div>');
    function save() {
      var name = U.$('kItName').value.trim(); if (!name) { C.fx.toast('Введите название'); return false; }
      it.name = name; it.qty = U.$('kItQty').value || 1; it.weightTotal = U.$('kItW').value; it.note = U.$('kItNote').value;
      C.store.persist(); return true;
    }
    U.$('kItCancel').onclick = A.close;
    U.$('kItOffer').onclick = function () { if (save()) offerForm(it.id, null); };
    U.$('kItSave').onclick = function () { if (save()) { A.close(); C.render(); C.fx.toast('Позиция сохранена'); } };
  }

  function offerForm(id, oid) {
    var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) return;
    var o = oid ? (it.offers || []).find(function (y) { return String(y.id) === String(oid); }) : null;
    A.open(o ? 'Предложение · ' + it.name : 'Новое предложение · ' + it.name,
      '<div class="kc-form">' + offerFields(o) + '</div><div class="kc-calc" id="kCalc"></div>'
      + '<div class="kc-actsrow"><button class="kc-btn pri" id="kOfSave">Сохранить</button><button class="kc-btn" id="kOfCancel">Отмена</button></div>');
    bindPreview(it);
    U.$('kOfCancel').onclick = A.close;
    U.$('kOfSave').onclick = function () {
      var data = readOffer();
      if (o) Object.assign(o, data);
      else { it.offers = it.offers || []; it.offers.push(Object.assign({ id:Date.now()+Math.random() }, data)); }
      A.close(); repaint(); C.fx.toast('Предложение сохранено');
    };
  }

  function receiveForm(id) {
    var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) return;
    A.open('Приёмка · ' + it.name, '<div class="kc-form">'
      + '<div class="full"><label>Результат</label><select id="kRcState"><option value="">— не отмечено —</option><option value="ok">Принято полностью</option><option value="short">Недокомплект</option><option value="defect">Брак</option><option value="missing">Не пришло</option></select></div>'
      + '<div><label>Принято, шт</label><input type="number" id="kRcQty" value="' + esc(it.receivedQty || '') + '"></div>'
      + '<div><label>Ожидалось, шт</label><input value="' + esc(it.qty || 1) + '" disabled></div>'
      + '<div class="full"><label>Комментарий</label><textarea id="kRcNote" rows="3">' + esc(it.receiveNote || '') + '</textarea></div>'
      + '</div><div class="kc-actsrow"><button class="kc-btn pri" id="kRcSave">Сохранить</button><button class="kc-btn" id="kRcCancel">Отмена</button></div>');
    U.$('kRcState').value = it.received || '';
    U.$('kRcCancel').onclick = A.close;
    U.$('kRcSave').onclick = function () {
      it.received = U.$('kRcState').value; it.receivedQty = U.$('kRcQty').value; it.receiveNote = U.$('kRcNote').value;
      A.close(); repaint(); C.fx.toast('Приёмка отмечена');
    };
  }

  function fromBoxForm() {
    if (!S.boxes.length) { C.fx.toast('Сначала создайте коробку'); return; }
    A.open('Загрузить из коробки', '<div class="kc-note">Корзина очищается перед загрузкой — позиции не задваиваются.</div>'
      + S.boxes.map(function (b) {
          var n = (b.tracks || []).reduce(function (a, t) { return a + (t.items || []).length; }, 0);
          return '<button class="kc-btn" style="width:100%;margin-bottom:6px;text-align:left" data-kcbox="' + b.id + '">' + esc(b.name) + ' · ' + n + ' товаров</button>';
        }).join(''));
    U.$('dBody').querySelectorAll('[data-kcbox]').forEach(function (btn) {
      btn.onclick = function () { var b = E.boxById(+btn.getAttribute('data-kcbox')); A.close(); E.boxToCart(b, true); };
    });
  }

  function transferForm(ids) {
    var p = E.cp();
    var pool = (ids && ids.length) ? S.cart.filter(function (x) { return S.cartSel[x.id]; }) : E.cartList().map(function (x) { return x.it; });
    if (!pool.length) { C.fx.toast('Нет позиций для переноса'); return; }
    A.open('Перенести в коробку', '<div class="kc-note">Берётся лучшее предложение каждой позиции. Перенесённые позиции убираются из корзины.</div>'
      + S.boxes.map(function (b) { return '<button class="kc-btn" style="width:100%;margin-bottom:6px;text-align:left" data-kctobox="' + b.id + '">' + esc(b.name) + '</button>'; }).join('')
      + '<button class="kc-btn pri" style="width:100%" data-kctobox="new">＋ Новая коробка</button>');
    U.$('dBody').querySelectorAll('[data-kctobox]').forEach(function (btn) {
      btn.onclick = function () {
        var v = btn.getAttribute('data-kctobox'), target;
        if (v === 'new') {
          if (C.auth.locked() && S.boxes.length >= 1) { C.fx.toast('На бесплатном тарифе доступна 1 коробка.'); return; }
          target = E.blankBox(); S.boxes.push(target);
        } else target = E.boxById(+v);
        var items = pool.map(function (it) {
          var e = E.cartEval(it, p), o = e.best ? e.best.o : (it.offers || [])[0] || {};
          return { name:it.name, priceCNY:o.priceCNY||'', priceRUB:o.priceRUB||'', qty:it.qty||1, weightTotal:it.weightTotal||'',
            customRate:'', targetPrice:'', note:it.note||'', marketplaceUrl:o.url||'', defect:false, photos:[] };
        });
        var china = pool.reduce(function (a, it) { var e = E.cartEval(it, p), o = e.best ? e.best.o : (it.offers||[])[0] || {}; return a + N(o.chinaDelivery); }, 0);
        C.fx.cartSnap();
        S.cart = S.cart.filter(function (x) { return pool.indexOf(x) < 0; }); S.cartSel = {};
        target.tracks.push({ id:Date.now()+Math.random(), trackCode:'Из корзины', weight:'', chinaDelivery:china?String(china):'', length:'', width:'', height:'', items:items });
        S.boxId = target.id; S.view = 'editor'; A.close(); repaint();
        C.fx.toast('Перенесено позиций: ' + items.length, C.fx.cartUndo);
      };
    });
  }

  function buyerForm() {
    var list = E.cartList(); if (!list.length) { C.fx.toast('Корзина пуста'); return; }
    var bySup = {};
    list.forEach(function (x) {
      var e = x.e, o = e.best ? e.best.o : (x.it.offers || [])[0] || {}, s = o.supplier || 'Поставщик';
      (bySup[s] = bySup[s] || []).push({ name:x.it.name, qty:e.qty, price:o.priceCNY||o.priceRUB, cur:o.priceCNY?'¥':'₽', url:o.url, china:o.chinaDelivery });
    });
    var text = 'Заявка выкупщику\n\n';
    Object.keys(bySup).forEach(function (s) {
      text += 'Поставщик: ' + s + '\n';
      bySup[s].forEach(function (x) {
        text += '· ' + x.name + ' — ' + x.qty + ' шт' + (x.price ? ' × ' + x.price + ' ' + x.cur : '') + (x.china ? ' · доставка по Китаю ' + x.china + ' ¥' : '') + (x.url ? '\n  ' + x.url : '') + '\n';
      });
      text += '\n';
    });
    var t = E.cartTotals();
    text += 'Итого по лучшим предложениям: ' + fmt(t.sum) + ' ₽\nЭкономия на сравнении: ' + fmt(t.save) + ' ₽';
    A.open('Заявка выкупщику', '<div class="kc-form"><div class="full"><textarea id="kBuyer" rows="16" style="font:12px/1.5 ui-monospace,Menlo,Consolas,monospace">' + esc(text) + '</textarea></div></div>'
      + '<div class="kc-actsrow"><button class="kc-btn pri" id="kBuyerCopy">Скопировать</button><button class="kc-btn" id="kBuyerDl">Скачать .txt</button></div>');
    U.$('kBuyerCopy').onclick = function () {
      var ta = U.$('kBuyer'); ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { C.fx.toast('Скопировано'); }, function () { try { document.execCommand('copy'); C.fx.toast('Скопировано'); } catch (e) { C.fx.toast('Скопируйте вручную'); } });
      else { try { document.execCommand('copy'); C.fx.toast('Скопировано'); } catch (e) { C.fx.toast('Скопируйте вручную'); } }
    };
    U.$('kBuyerDl').onclick = function () { U.download('zayavka.txt', U.$('kBuyer').value, 'text/plain;charset=utf-8'); };
  }

  function csv() {
    var head = ['Товар','Кол-во','Вес кг','Поставщик','Ссылка','Цена ¥','Цена ₽','Доставка Китаю ¥','Товар ₽','Китай ₽','Карго ₽','Комиссия ₽','Себестоимость ₽','₽/шт','Лучший','Приёмка'], rows = [];
    E.cartList().forEach(function (x) {
      x.e.offers.forEach(function (y) {
        rows.push([x.it.name, x.e.qty, x.it.weightTotal||'', y.o.supplier||'', y.o.url||'', y.o.priceCNY||'', y.o.priceRUB||'', y.o.chinaDelivery||'',
          fmt(y.c.goods), fmt(y.c.china), fmt(y.c.cargo), fmt(y.c.comm), fmt(y.c.total), fmt(y.c.per), x.e.best && x.e.best.o === y.o ? 'да' : '', x.it.received||'']);
      });
    });
    U.download('cargo-cart.csv', '\uFEFF' + [head].concat(rows).map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g,'""') + '"'; }).join(';'); }).join('\n'), 'text/csv;charset=utf-8');
    C.fx.toast('CSV корзины скачан');
  }

  /* ================= ПЕРЕХВАТ СОБЫТИЙ ================= */
  var LEGACY = { ctAdd:1, ctEdit:1, ctDel:1, ctOpAdd:1, ctOpEdit:1, ctOpDel:1, ctRecv:1, ctClear:1,
    ctBulkDel:1, ctBulkClear:1, ctBulkBox:1, ct2box:1, ctBuyer:1, ctCsv:1, ctSaveView:1, ctLoadView:1, ctDelView:1 };
  var LEGACY_MAP = { ctAdd:'add', ctEdit:'edit', ctDel:'del', ctOpAdd:'opadd', ctOpEdit:'opedit', ctOpDel:'opdel',
    ctRecv:'recv', ctClear:'clear', ctBulkDel:'bulkdel', ctBulkClear:'bulkclear', ctBulkBox:'bulktransfer',
    ct2box:'transfer', ctBuyer:'buyer', ctCsv:'csv', ctSaveView:'saveview', ctLoadView:'loadview', ctDelView:'delview' };

  function act(name, el) {
    var id = el.getAttribute('data-id'), oid = el.getAttribute('data-oid'), i = +el.getAttribute('data-i');
    switch (name) {
      case 'navadd': S.view = 'cart'; C.render(); addForm(); break;
      case 'add': addForm(); break;
      case 'edit': editForm(id); break;
      case 'del': C.fx.cartSnap(); S.cart = S.cart.filter(function (x) { return String(x.id) !== String(id); }); delete S.cartSel[id]; repaint(); C.fx.toast('Позиция удалена', C.fx.cartUndo); break;
      case 'opadd': offerForm(id, null); break;
      case 'opedit': offerForm(id, oid); break;
      case 'opdel': { var it = S.cart.find(function (x) { return String(x.id) === String(id); }); if (!it) break;
        C.fx.cartSnap(); it.offers = it.offers.filter(function (o) { return String(o.id) !== String(oid); }); repaint(); C.fx.toast('Предложение удалено', C.fx.cartUndo); break; }
      case 'recv': receiveForm(id); break;
      case 'clear': C.fx.cartSnap(); S.cart = []; S.cartSel = {}; repaint(); C.fx.toast('Корзина очищена', C.fx.cartUndo); break;
      case 'bulkdel': { C.fx.cartSnap(); var n = Object.keys(S.cartSel).length; S.cart = S.cart.filter(function (x) { return !S.cartSel[x.id]; }); S.cartSel = {}; repaint(); C.fx.toast('Удалено позиций: ' + n, C.fx.cartUndo); break; }
      case 'bulkclear': S.cartSel = {}; C.render(); break;
      case 'bulktransfer': transferForm(Object.keys(S.cartSel)); break;
      case 'transfer': transferForm(null); break;
      case 'frombox': fromBoxForm(); break;
      case 'buyer': buyerForm(); break;
      case 'csv': csv(); break;
      case 'saveview': { var nm = prompt('Название вида корзины', 'Мой вид'); if (nm) { S.cartViews.push({ name:nm, q:S.cartQ, filter:S.cartFilter, sort:S.cartSort, params:E.cp() }); repaint(); } break; }
      case 'loadview': { var v = S.cartViews[i]; if (v) { S.cartQ = v.q; S.cartFilter = v.filter; S.cartSort = v.sort; S.settings.cart = v.params; repaint(); } break; }
      case 'delview': S.cartViews.splice(i, 1); repaint(); break;
    }
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-kc]');
    if (el) { e.preventDefault(); e.stopPropagation(); act(el.getAttribute('data-kc'), el); return; }
    var old = e.target.closest('[data-act]');
    if (old && LEGACY[old.getAttribute('data-act')]) {
      e.preventDefault(); e.stopPropagation();
      act(LEGACY_MAP[old.getAttribute('data-act')], old);
    }
  }, true);

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'kcQ') { e.stopPropagation(); S.cartQ = t.value.toLowerCase(); C.render(); focusBack('kcQ'); return; }
    if (t.id === 'kcRate' || t.id === 'kcTariff' || t.id === 'kcComm') {
      e.stopPropagation();
      E.setCp(t.id === 'kcRate' ? 'rate' : t.id === 'kcTariff' ? 'tariff' : 'comm', N(t.value));
      S.cart.forEach(function (x) { refresh(x.id); }); return;
    }
    var ci = t.getAttribute && t.getAttribute('data-kci');
    if (ci) { e.stopPropagation(); var it = S.cart.find(function (x) { return String(x.id) === String(t.getAttribute('data-id')); });
      if (it) { it[ci] = t.value; C.store.persist(); refresh(it.id); } return; }
    var co = t.getAttribute && t.getAttribute('data-kco');
    if (co) { e.stopPropagation(); var it2 = S.cart.find(function (x) { return String(x.id) === String(t.getAttribute('data-id')); }); if (!it2) return;
      var o = (it2.offers || []).find(function (y) { return String(y.id) === String(t.getAttribute('data-oid')); });
      if (o) { o[co] = t.value; C.store.persist(); refresh(it2.id); } return; }
  }, true);

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'kcFilter') { e.stopPropagation(); S.cartFilter = t.value; C.render(); return; }
    if (t.id === 'kcSort') { e.stopPropagation(); S.cartSort = t.value; C.render(); return; }
    if (t.id === 'kcSave') { e.stopPropagation(); E.setCp('savings', t.checked); C.render(); return; }
    if (t.id === 'kcCompact') { e.stopPropagation(); E.setCp('compact', t.checked); C.render(); return; }
    if (t.id === 'kcAll') { e.stopPropagation(); S.cartSel = {}; if (t.checked) S.cart.forEach(function (x) { S.cartSel[x.id] = true; }); C.render(); return; }
    if (t.hasAttribute && t.hasAttribute('data-kcsel')) {
      e.stopPropagation(); var k = t.getAttribute('data-kcsel');
      if (t.checked) S.cartSel[k] = true; else delete S.cartSel[k];
      bulk(); return;
    }
  }, true);

  document.addEventListener('dragstart', function (e) {
    var it = e.target.closest && e.target.closest('.kc-item');
    if (it) { e.stopPropagation(); DRAG = it.getAttribute('data-kcitem'); it.classList.add('drag'); return; }
    var ch = e.target.closest && e.target.closest('.kc-chip');
    if (ch) { e.stopPropagation(); DRAG = 'v' + ch.getAttribute('data-kcv'); ch.classList.add('drag'); }
  }, true);
  document.addEventListener('dragend', function (e) {
    var it = e.target.closest && e.target.closest('.kc-item'); if (it) it.classList.remove('drag');
    var ch = e.target.closest && e.target.closest('.kc-chip'); if (ch) ch.classList.remove('drag');
  }, true);
  document.addEventListener('dragover', function (e) {
    if (!DRAG) return;
    if (e.target.closest && (e.target.closest('.kc-item') || e.target.closest('.kc-chip'))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('drop', function (e) {
    if (!DRAG) return;
    if (String(DRAG).charAt(0) === 'v') {
      var ch = e.target.closest && e.target.closest('.kc-chip'); if (!ch) { DRAG = null; return; }
      e.preventDefault(); e.stopPropagation();
      var from = +String(DRAG).slice(1), to = +ch.getAttribute('data-kcv');
      if (from !== to) { S.cartViews.splice(to, 0, S.cartViews.splice(from, 1)[0]); C.store.persist(); }
      DRAG = null; C.render(); return;
    }
    var over = e.target.closest && e.target.closest('.kc-item');
    if (!over) { DRAG = null; return; }
    e.preventDefault(); e.stopPropagation();
    var oid = over.getAttribute('data-kcitem');
    if (oid !== DRAG) {
      var i = S.cart.findIndex(function (x) { return String(x.id) === String(DRAG); });
      var j = S.cart.findIndex(function (x) { return String(x.id) === String(oid); });
      if (i >= 0 && j >= 0) { S.cart.splice(j, 0, S.cart.splice(i, 1)[0]); C.store.persist(); }
    }
    DRAG = null; C.render();
  }, true);

  /* ================= ПОДКЛЮЧЕНИЕ ================= */
  C.CART = { view: view, add: addForm, refresh: refresh, badge: badge };
  C.V.cart = view;
  A.cartItemForm = function (id) { id ? editForm(id) : addForm(); };
  A.offerForm = offerForm;
  A.receive = receiveForm;
  A.cartTransfer = transferForm;
  A.buyer = buyerForm;
  A.cartCsv = csv;

  navHook(); badge();
  if (S.view === 'cart') C.render();
})(window.CC);
