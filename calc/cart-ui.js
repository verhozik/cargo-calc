/* cart-ui.js — интерфейс корзины. Версия 8.
   Несколько ссылок на товар: каждая ссылка = отдельное предложение с ценой и условиями.
   Кнопка «Ссылка» на карточке, правка и копирование каждой ссылки,
   автоопределение площадки по адресу ссылки locally (без сети и парсера). */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, CT = C.CT, esc = U.esc, fmt = U.fmt, N = U.N;

  if (CT && CT.dnd) {
    var od = CT.dnd;
    document.removeEventListener('mousedown', od.onMouseDown, true);
    document.removeEventListener('mousemove', od.onMouseMove, true);
    document.removeEventListener('mouseup', od.onMouseUp, true);
    document.removeEventListener('touchstart', od.onTouchStart, false);
    document.removeEventListener('touchmove', od.onTouchMove, false);
    document.removeEventListener('touchend', od.onTouchEnd, true);
  }

  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    imp: '<path d="M12 3v11M7 10l5 5 5-5M4 20h16"/>',
    exp: '<path d="M12 14V3M7 8l5-5 5 5M4 20h16"/>',
    link: '<path d="M9.5 14.5l5-5M10 6.5l1.2-1.2a4 4 0 0 1 5.6 5.6L15.5 12M14 17.5l-1.2 1.2a4 4 0 0 1-5.6-5.6L8.5 12"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/>',
    compare: '<path d="M7 8h10M7 8l3-3M7 8l3 3M17 16H7M17 16l-3-3M17 16l-3 3"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    heart: '<path d="M12 20s-7.2-4.6-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-1.8 4.4-9 9-9 9z"/>',
    edit: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM13 8l3 3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></g>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8z"/><circle cx="12" cy="13" r="3.5"/>',
    doc: '<path d="M7 3h7l5 5v13H7V3zM14 3v5h5M10 12h6M10 16h6"/>',
    again: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    cart: '<path d="M3 4h2l2.4 12h11.2L21 8H6"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17.5" cy="19.5" r="1.5"/>',
    arrow: '<path d="M4 12h14M13 6l6 6-6 6"/>',
    tag: '<path d="M20 12l-8 8-9-9V4h7l10 8z"/><circle cx="7.5" cy="7.5" r="1"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    cols2: '<rect x="4" y="4" width="7.5" height="16" rx="1.5"/><rect x="12.5" y="4" width="7.5" height="16" rx="1.5"/>',
    cols3: '<rect x="3.5" y="4" width="5" height="16" rx="1.2"/><rect x="9.5" y="4" width="5" height="16" rx="1.2"/><rect x="15.5" y="4" width="5" height="16" rx="1.2"/>'
  };
  function ic(n, s) {
    s = s || 16;
    return '<svg class="cc-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
  }
  var LIST_ICON = { want: 'heart', compare: 'compare', ship: 'box', done: 'check' };
  var CHEV_URI = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'6\' viewBox=\'0 0 10 6\'%3E%3Cpath d=\'M1 1l4 4 4-4\' fill=\'none\' stroke=\'%2394a19a\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")';

  var old = document.getElementById('ccCartCss');
  if (old) old.parentNode.removeChild(old);
  var st = document.createElement('style');
  st.id = 'ccCartCss';
  st.textContent = [
    '.cc-cart{--cc-bg:#fbfaf6;--cc-surface:#fff;--cc-line:#e6e2d6;--cc-line2:#cfc9b8;--cc-ink:#20302a;--cc-ink2:#5f6f66;--cc-ink3:#94a19a;--cc-green:#235c43;--cc-green-soft:#eaf2ec;--cc-amber:#a8762a;--cc-amber-soft:#faf3e3;--cc-red:#a33a2e;--cc-red-soft:#f9ece9;--cc-r:10px;--cc-rs:7px;color:var(--cc-ink);font-size:13px;line-height:1.45;padding-bottom:10px}',
    'body.dark .cc-cart{--cc-bg:#1c211d;--cc-surface:#242a26;--cc-line:#39423c;--cc-line2:#4a554e;--cc-ink:#e6e9e4;--cc-ink2:#a7b2aa;--cc-ink3:#6f7a73;--cc-green:#7fbf9a;--cc-green-soft:#2b3a31;--cc-amber:#d3a45c;--cc-amber-soft:#332c1d;--cc-red:#d98a7e;--cc-red-soft:#3a2724}',
    '.cc-cart *,.cc-cart *::before,.cc-cart *::after{box-sizing:border-box}',
    '.cc-cart button,.cc-cart input,.cc-cart select,.cc-cart textarea{font:inherit;color:inherit}',
    '.cc-cart h1,.cc-cart h3,.cc-cart h4,.cc-cart p{margin:0}',
    '.cc-cart .cc-ic{flex:none;vertical-align:-3px}',
    '.cc-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-bottom:14px;margin-bottom:16px;border-bottom:1px solid var(--cc-line)}',
    '.cc-title{display:flex;align-items:center;gap:9px;font-size:17px;font-weight:600;letter-spacing:-.01em;color:var(--cc-ink)}',
    '.cc-title .cc-ic{color:var(--cc-green)}',
    '.cc-saved{font-size:11px;color:var(--cc-ink3);display:inline-flex;align-items:center;gap:5px;margin-left:10px}',
    '.cc-seg{display:inline-flex;background:var(--cc-bg);border:1px solid var(--cc-line);border-radius:var(--cc-rs);padding:2px;gap:2px}',
    '.cc-seg button{border:0;background:transparent;padding:6px 12px;border-radius:5px;font-size:12.5px;font-weight:500;color:var(--cc-ink2);cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:color .15s,background .15s}',
    '.cc-seg button:hover{color:var(--cc-ink)}',
    '.cc-seg button.on{background:var(--cc-surface);color:var(--cc-green);box-shadow:0 1px 2px rgba(30,40,35,.10)}',
    '.cc-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}',
    '.cc-search{position:relative;flex:1;min-width:200px}',
    '.cc-search .cc-ic{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--cc-ink3);pointer-events:none}',
    '.cc-cart input[type=search],.cc-cart input[type=text],.cc-cart input[type=url],.cc-cart input[type=number],.cc-cart select,.cc-cart textarea{font-size:13px;color:var(--cc-ink);background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:var(--cc-rs);width:100%;transition:border-color .15s,box-shadow .15s;box-sizing:border-box}',
    '.cc-cart input[type=search],.cc-cart input[type=text],.cc-cart input[type=url],.cc-cart input[type=number],.cc-cart select{height:34px!important;min-height:0!important;line-height:32px!important;padding-top:0!important;padding-bottom:0!important;padding-left:10px;padding-right:10px;vertical-align:middle;margin:0}',
    '.cc-cart textarea{height:auto;line-height:1.45;padding:8px 10px;resize:vertical}',
    '.cc-cart select{appearance:none;-webkit-appearance:none;-moz-appearance:none;padding-right:28px!important;cursor:pointer;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;background-image:none}',
    '.cc-cart select option{color:#20302a;background:#fff;line-height:1.4}',
    'body.dark .cc-cart select option{color:#e6e9e4;background:#242a26}',
    '.cc-cart input:focus,.cc-cart select:focus,.cc-cart textarea:focus{outline:none;border-color:var(--cc-green);box-shadow:0 0 0 3px var(--cc-green-soft)}',
    '.cc-search input{padding-left:32px!important;background:var(--cc-bg)}',
    '.cc-search input:focus{background:var(--cc-surface)}',
    '.cc-cart input::placeholder,.cc-cart textarea::placeholder{color:var(--cc-ink3)}',
    '.cc-dd{position:relative;flex:none}',
    '.cc-dd select{background:var(--cc-bg);width:auto}',
    '.cc-dd .cc-ic{position:absolute;right:9px;top:50%;transform:translateY(-50%);color:var(--cc-ink3);pointer-events:none}',
    '.cc-cart .btn,.cc-cart .btn-small{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:12.5px;font-weight:500;color:var(--cc-ink2);background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:var(--cc-rs);padding:7px 12px;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s,border-color .15s,transform .1s;box-shadow:none;background-image:none;text-shadow:none}',
    '.cc-cart .btn:hover,.cc-cart .btn-small:hover{background:var(--cc-bg);color:var(--cc-ink);border-color:var(--cc-line2)}',
    '.cc-cart .btn:active{transform:scale(.98)}',
    '.cc-cart .btn.btn-primary,.cc-cart .btn-small.btn-primary{background:var(--cc-green);border-color:var(--cc-green);color:#fff}',
    '.cc-cart .btn.btn-primary:hover{background:#1b4a36;border-color:#1b4a36;color:#fff}',
    'body.dark .cc-cart .btn.btn-primary{color:#12241b}',
    '.cc-cart .btn.btn-danger{color:var(--cc-red)}',
    '.cc-cart .btn.btn-danger:hover{background:var(--cc-red-soft);border-color:var(--cc-red);color:var(--cc-red)}',
    '.cc-cart .btn.icon{padding:7px 8px}',
    '.cc-cart .btn:focus-visible,.cc-cart .cc-seg button:focus-visible,.cc-cart .cc-tab:focus-visible,.cc-cart .cc-chip:focus-visible{outline:2px solid var(--cc-green);outline-offset:2px}',
    '.cc-params{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;background:var(--cc-bg);border:1px solid var(--cc-line);border-radius:var(--cc-r);padding:9px 12px;margin-bottom:12px}',
    '.cc-params .pf{display:flex;flex-direction:column;gap:3px;min-width:86px}',
    '.cc-params .pf label{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--cc-ink3)}',
    '.cc-params .pf input,.cc-params .pf select{height:30px!important;line-height:28px!important;font-size:12.5px;background:var(--cc-surface)}',
    '.cc-params .note{font-size:11.5px;color:var(--cc-ink3);flex:1;min-width:180px;align-self:center}',
    '.cc-tabs{display:flex;gap:2px;border-bottom:1px solid var(--cc-line);margin-bottom:12px;overflow-x:auto;scrollbar-width:thin;scrollbar-color:var(--cc-line2) transparent}',
    '.cc-tabs::-webkit-scrollbar{height:5px}',
    '.cc-tabs::-webkit-scrollbar-track{background:transparent}',
    '.cc-tabs::-webkit-scrollbar-thumb{background:var(--cc-line2);border-radius:3px}',
    '.cc-tabs::-webkit-scrollbar-thumb:hover{background:var(--cc-ink3)}',
    '.cc-tab{display:inline-flex;align-items:center;gap:7px;border:0;background:transparent;padding:9px 13px;margin-bottom:-1px;border-bottom:2px solid transparent;font-size:13px;font-weight:500;color:var(--cc-ink2);cursor:pointer;white-space:nowrap;transition:color .15s,border-color .15s,background .15s}',
    '.cc-tab:hover{color:var(--cc-ink)}',
    '.cc-tab.on{color:var(--cc-green);border-bottom-color:var(--cc-green)}',
    '.cc-tab .cc-ic{color:var(--cc-ink3)}',
    '.cc-tab.on .cc-ic{color:var(--cc-green)}',
    '.cc-tab .n{font-size:11px;font-weight:600;color:var(--cc-ink3);background:var(--cc-bg);border:1px solid var(--cc-line);border-radius:9px;padding:0 7px;line-height:16px}',
    '.cc-tab.on .n{color:var(--cc-green);background:var(--cc-green-soft);border-color:transparent}',
    '.cc-tab.drop{background:var(--cc-green-soft);border-bottom-color:var(--cc-green);color:var(--cc-green);border-radius:6px 6px 0 0}',
    '.cc-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;align-items:center}',
    '.cc-chip{font-size:11.5px;color:var(--cc-ink2);background:transparent;border:1px solid var(--cc-line);border-radius:12px;padding:3px 10px;cursor:pointer;transition:all .15s;display:inline-flex;align-items:center;gap:5px}',
    '.cc-chip:hover{border-color:var(--cc-line2);color:var(--cc-ink)}',
    '.cc-chip.on{background:var(--cc-ink);border-color:var(--cc-ink);color:var(--cc-bg)}',
    '.cc-chip .n{opacity:.65}',
    '.cc-chip.add{border-style:dashed;color:var(--cc-ink3)}',
    '.cc-stats{display:flex;gap:22px;flex-wrap:wrap;padding:10px 2px;border-bottom:1px solid var(--cc-line);margin-bottom:12px}',
    '.cc-stat{display:flex;align-items:baseline;gap:6px;min-width:0}',
    '.cc-stat span{font-size:11px;color:var(--cc-ink3);text-transform:uppercase;letter-spacing:.05em}',
    '.cc-stat b{font-size:13.5px;font-weight:600;color:var(--cc-ink);font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.cc-stat.save b{color:var(--cc-green)}',
    '.cc-selbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:7px 2px;margin-bottom:12px;font-size:12px;color:var(--cc-ink3)}',
    '.cc-selbar label{display:inline-flex;align-items:center;gap:7px;cursor:pointer;color:var(--cc-ink2)}',
    '.cc-selbar input[type=checkbox]{width:15px;height:15px;accent-color:var(--cc-green);cursor:pointer}',
    '.cc-selbar .hint{display:inline-flex;align-items:center;gap:6px;margin-left:auto;min-width:0}',
    '.cc-selbar .btn{padding:5px 10px;font-size:12px}',
    '.cc-selbar .cc-dd select{height:28px!important;line-height:26px!important;padding-right:26px!important;font-size:12px}',
    '.cc-grid{display:grid;gap:12px;align-items:start;grid-template-columns:repeat(auto-fill,minmax(252px,1fr))}',
    '.cc-cart[data-cols="2"] .cc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '.cc-cart[data-cols="3"] .cc-grid{grid-template-columns:repeat(3,minmax(0,1fr))}',
    '.cc-cart[data-cols="4"] .cc-grid{grid-template-columns:repeat(4,minmax(0,1fr))}',
    '@media (max-width:1180px){.cc-cart[data-cols="4"] .cc-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '@media (max-width:940px){.cc-cart[data-cols="4"] .cc-grid,.cc-cart[data-cols="3"] .cc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media (max-width:620px){.cc-cart .cc-grid{grid-template-columns:1fr}}',
    '.cc-card{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:var(--cc-r);padding:13px 14px;display:flex;flex-direction:column;gap:10px;min-width:0;transition:border-color .15s,box-shadow .15s,background .15s;position:relative}',
    '.cc-card:hover{border-color:var(--cc-line2);box-shadow:0 2px 10px rgba(30,40,35,.07)}',
    '.cc-card.sel{border-color:var(--cc-green);background:var(--cc-green-soft)}',
    '.cc-card.dragging{opacity:.45}',
    '.cc-card.drop-before{box-shadow:0 -3px 0 0 var(--cc-green)}',
    '.cc-card-h{display:flex;gap:9px;align-items:flex-start;min-width:0}',
    '.cc-grip{color:var(--cc-ink3);cursor:grab;padding:2px 0;flex:none;display:flex;align-items:center}',
    '.cc-grip:active{cursor:grabbing}',
    '.cc-grip:hover{color:var(--cc-ink2)}',
    '.cc-check{display:flex;padding-top:2px;flex:none}',
    '.cc-check input{width:15px;height:15px;accent-color:var(--cc-green);cursor:pointer}',
    '.cc-photo{width:44px;height:44px;flex:none;border:1px solid var(--cc-line);border-radius:var(--cc-rs);background:var(--cc-bg);display:flex;align-items:center;justify-content:center;color:var(--cc-ink3);overflow:hidden}',
    '.cc-photo img{width:100%;height:100%;object-fit:cover;display:block}',
    '.cc-id{flex:1;min-width:0}',
    '.cc-name{font-size:13.5px;font-weight:600;color:var(--cc-ink);letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cc-meta{display:flex;gap:7px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:var(--cc-ink3);margin-top:3px}',
    '.cc-meta .dot{width:3px;height:3px;border-radius:50%;background:var(--cc-line2);flex:none}',
    '.cc-tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}',
    '.cc-tag{font-size:10.5px;color:var(--cc-ink2);background:var(--cc-bg);border:1px solid var(--cc-line);border-radius:4px;padding:0 6px;cursor:pointer}',
    '.cc-tag:hover{border-color:var(--cc-green);color:var(--cc-green)}',
    '.cc-price{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}',
    '.cc-price .lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--cc-ink3)}',
    '.cc-price .val{font-size:15px;font-weight:600;color:var(--cc-ink);font-variant-numeric:tabular-nums;white-space:nowrap;cursor:pointer;border-bottom:1px dashed var(--cc-line2)}',
    '.cc-price .val:hover{color:var(--cc-green);border-bottom-color:var(--cc-green)}',
    '.cc-price .tot{font-size:12px;color:var(--cc-ink3);font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.cc-price .sup{font-size:11.5px;color:var(--cc-ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}',
    '.cc-price.none{font-size:12px;color:var(--cc-amber);background:var(--cc-amber-soft);border-radius:5px;padding:4px 8px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}',
    '.cc-price.none .btn{padding:3px 8px;font-size:11.5px}',
    '.cc-inline{width:88px;height:26px!important;line-height:24px!important;font-size:13px!important;padding:0 6px!important}',
    '.cc-hist{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--cc-ink3)}',
    '.cc-hist svg{display:block}',
    '.cc-delta.down{color:var(--cc-green);font-weight:600}',
    '.cc-delta.up{color:var(--cc-amber);font-weight:600}',
    '.cc-offers{border-top:1px dashed var(--cc-line);padding-top:9px}',
    '.cc-ohead{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
    '.cc-otgl{border:0;background:none;padding:0;font-size:12px;font-weight:500;color:var(--cc-green);cursor:pointer;display:inline-flex;align-items:center;gap:6px;max-width:100%}',
    '.cc-otgl:hover{text-decoration:underline}',
    '.cc-otgl .cc-ic:last-child{transition:transform .18s}',
    '.cc-otgl.open .cc-ic:last-child{transform:rotate(180deg)}',
    '.cc-oadd{padding:4px 9px;font-size:11.5px}',
    '.cc-olist{margin-top:8px;display:grid;gap:5px;max-height:260px;overflow-y:auto;padding-right:4px;scrollbar-width:thin;scrollbar-color:var(--cc-line2) transparent}',
    '.cc-olist::-webkit-scrollbar{width:6px}',
    '.cc-olist::-webkit-scrollbar-track{background:var(--cc-bg);border-radius:3px}',
    '.cc-olist::-webkit-scrollbar-thumb{background:var(--cc-line2);border-radius:3px}',
    '.cc-olist::-webkit-scrollbar-thumb:hover{background:var(--cc-ink3)}',
    '.cc-orow{display:flex;align-items:center;gap:8px;padding:7px 9px;background:var(--cc-bg);border:1px solid var(--cc-line);border-radius:var(--cc-rs);font-size:12px;min-width:0}',
    '.cc-orow.best{border-color:var(--cc-green);background:var(--cc-green-soft)}',
    '.cc-orow .who{flex:1;min-width:0}',
    '.cc-orow .who b{font-weight:600;color:var(--cc-ink);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cc-orow .mp{font-size:10.5px;color:var(--cc-ink2);border:1px solid var(--cc-line);border-radius:4px;padding:0 5px;background:var(--cc-surface);display:inline-block;margin-top:2px}',
    '.cc-orow .mp.ru{color:var(--cc-green);border-color:var(--cc-green)}',
    '.cc-orow .nums{color:var(--cc-ink3);font-variant-numeric:tabular-nums;margin-top:2px;font-size:11.5px}',
    '.cc-orow .url{display:block;font-size:10.5px;color:var(--cc-ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px}',
    '.cc-orow .best-tag{font-size:10px;font-weight:600;color:var(--cc-green);text-transform:uppercase;letter-spacing:.05em;display:inline-flex;align-items:center;gap:4px;margin-left:6px}',
    '.cc-orow .oacts{display:flex;gap:4px;flex:none}',
    '.cc-orow a{color:var(--cc-green);text-decoration:none;display:inline-flex;flex:none}',
    '.cc-orow a:hover{text-decoration:underline}',
    '.cc-orow .btn{padding:4px 6px;flex:none}',
    '.cc-note{padding:7px 10px;border-left:2px solid var(--cc-amber);background:var(--cc-amber-soft);border-radius:0 5px 5px 0;font-size:12px;color:var(--cc-ink2);overflow-wrap:anywhere}',
    '.cc-acts{display:flex;flex-direction:column;gap:7px;border-top:1px dashed var(--cc-line);padding-top:9px;margin-top:auto}',
    '.cc-actrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.cc-actrow .btn{padding:6px 9px;font-size:12px;flex:1;min-width:0}',
    '.cc-actrow .btn.icon{flex:none}',
    '.cc-move{position:relative;width:100%}',
    '.cc-move select{width:100%;height:30px!important;line-height:28px!important;padding-right:26px!important;font-size:12px;background:var(--cc-surface)}',
    '.cc-move .cc-ic{position:absolute;right:8px;top:50%;transform:translateY(-50%);color:var(--cc-ink3);pointer-events:none}',
    '.cc-empty{border:1px dashed var(--cc-line2);border-radius:var(--cc-r);background:var(--cc-bg);padding:44px 26px;text-align:center;color:var(--cc-ink2)}',
    '.cc-empty .cc-ic{color:var(--cc-ink3);margin-bottom:10px}',
    '.cc-empty h3{margin:0 0 6px;font-size:14px;font-weight:600;color:var(--cc-ink)}',
    '.cc-empty p{margin:0 0 16px;font-size:12.5px}',
    '.cc-empty .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}',
    '.cc-foot{position:sticky;bottom:0;z-index:15;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--cc-surface);border-top:1px solid var(--cc-line);padding:11px 4px calc(11px + env(safe-area-inset-bottom));margin-top:16px;box-shadow:0 -3px 10px rgba(30,40,35,.05)}',
    '.cc-foot .sum{font-size:12px;color:var(--cc-ink3);margin-right:auto;font-variant-numeric:tabular-nums;min-width:0}',
    '.cc-foot .sum b{color:var(--cc-ink);font-size:13.5px}',
    '.cc-fab{display:none;position:fixed;right:16px;bottom:calc(70px + env(safe-area-inset-bottom));z-index:40;width:52px;height:52px;border-radius:50%;border:0;background:var(--cc-green);color:#fff;cursor:pointer;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(20,40,30,.3)}',
    '.cc-pro .cc-card{padding:10px 12px;gap:8px}',
    '.cc-pro .cc-photo{width:34px;height:34px}',
    '.pro-only{display:none}',
    '.cc-pro .pro-only{display:inline-flex}',
    '.cc-form{display:grid;gap:12px;font-size:13px;color:#20302a}',
    '.cc-form label{display:block;font-size:11.5px;font-weight:500;color:#5f6f66;margin-bottom:4px}',
    '.cc-form input,.cc-form select,.cc-form textarea{font:inherit;font-size:13px;color:#20302a;background:#fff;border:1px solid #e6e2d6;border-radius:7px;width:100%;box-sizing:border-box}',
    '.cc-form input,.cc-form select{height:34px!important;min-height:0!important;line-height:32px!important;padding:0 10px!important;margin:0;vertical-align:middle}',
    '.cc-form textarea{height:auto;line-height:1.45;padding:8px 10px!important;resize:vertical}',
    '.cc-form select{appearance:none;-webkit-appearance:none;-moz-appearance:none;padding-right:28px!important;cursor:pointer;background-image:' + CHEV_URI + ';background-repeat:no-repeat;background-position:right 10px center;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}',
    '.cc-form select option{color:#20302a;background:#fff;line-height:1.4}',
    '.cc-form input:focus,.cc-form select:focus,.cc-form textarea:focus{outline:none;border-color:#235c43;box-shadow:0 0 0 3px #eaf2ec}',
    '.cc-form .r2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.cc-form .r3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}',
    '.cc-form .btnrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}',
    '.cc-form .btn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;font-weight:500;color:#5f6f66;background:#fff;border:1px solid #e6e2d6;border-radius:7px;padding:7px 12px;cursor:pointer;background-image:none;box-shadow:none;text-shadow:none}',
    '.cc-form .btn:hover{background:#fbfaf6;color:#20302a;border-color:#cfc9b8}',
    '.cc-form .btn.btn-primary{background:#235c43;border-color:#235c43;color:#fff}',
    '.cc-form .btn.btn-primary:hover{background:#1b4a36;color:#fff}',
    '.cc-form .photos{display:flex;gap:8px;flex-wrap:wrap}',
    '.cc-form .ph{position:relative;width:56px;height:56px;border:1px solid #e6e2d6;border-radius:7px;overflow:hidden;flex:none}',
    '.cc-form .ph img{width:100%;height:100%;object-fit:cover;display:block}',
    '.cc-form .ph button{position:absolute;top:2px;right:2px;width:18px;height:18px;border:0;border-radius:4px;background:rgba(32,48,42,.72);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}',
    '.cc-form .calc{background:#fbfaf6;border:1px solid #e6e2d6;border-radius:7px;padding:10px 12px;font-size:12.5px;color:#5f6f66;display:grid;gap:3px}',
    '.cc-form .calc b{color:#20302a;font-variant-numeric:tabular-nums}',
    '.cc-form .hintline{font-size:11.5px;color:#94a19a}',
    '.cc-mgr{display:grid;gap:8px}',
    '.cc-mgr .mrow{display:flex;align-items:center;gap:8px;border:1px solid #e6e2d6;border-radius:7px;padding:8px 10px;font-size:13px;min-width:0}',
    '.cc-mgr .mrow .nm{flex:1;font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cc-mgr .mrow .btn{padding:4px 8px;font-size:12px;flex:none}',
    '.cc-mgr h4{margin:6px 0 2px;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#94a19a}',
    '.cc-cmp{width:100%;border-collapse:collapse;font-size:12px}',
    '.cc-cmp th,.cc-cmp td{border:1px solid #e6e2d6;padding:6px 8px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.cc-cmp th{background:#fbfaf6;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:#5f6f66}',
    '.cc-cmp td:first-child,.cc-cmp th:first-child{text-align:left;white-space:normal;min-width:120px}',
    '.cc-cmp tr.best td{background:#eaf2ec;border-color:#235c43}',
    '.cc-cmp .wrap{overflow-x:auto;scrollbar-width:thin;scrollbar-color:#cfc9b8 transparent}',
    '.cc-cmp .wrap::-webkit-scrollbar{height:6px}',
    '.cc-cmp .wrap::-webkit-scrollbar-thumb{background:#cfc9b8;border-radius:3px}',
    'body.dark #drawer .cc-form{color:#e6e9e4}',
    'body.dark #drawer .cc-form label{color:#a7b2aa}',
    'body.dark #drawer .cc-form input,body.dark #drawer .cc-form select,body.dark #drawer .cc-form textarea{background:#242a26;color:#e6e9e4;border-color:#39423c}',
    'body.dark #drawer .cc-form select{background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'6\' viewBox=\'0 0 10 6\'%3E%3Cpath d=\'M1 1l4 4 4-4\' fill=\'none\' stroke=\'%236f7a73\' stroke-width=\'1.5\' stroke-linecap=\'round\'/%3E%3C/svg%3E")}',
    'body.dark #drawer .cc-form select option{background:#242a26;color:#e6e9e4}',
    'body.dark #drawer .cc-form .btn{background:#242a26;color:#a7b2aa;border-color:#39423c}',
    'body.dark #drawer .cc-form .btn:hover{background:#1c211d;color:#e6e9e4}',
    'body.dark #drawer .cc-form .btn.btn-primary{background:#7fbf9a;border-color:#7fbf9a;color:#12241b}',
    'body.dark #drawer .cc-form .calc{background:#1c211d;border-color:#39423c;color:#a7b2aa}',
    'body.dark #drawer .cc-form .calc b{color:#e6e9e4}',
    'body.dark #drawer .cc-form .hintline{color:#6f7a73}',
    'body.dark #drawer .cc-cmp th,body.dark #drawer .cc-cmp td{border-color:#39423c;color:#e6e9e4}',
    'body.dark #drawer .cc-cmp th{background:#1c211d;color:#a7b2aa}',
    'body.dark #drawer .cc-cmp tr.best td{background:#2b3a31;border-color:#7fbf9a}',
    'body.dark #drawer .cc-mgr .mrow{border-color:#39423c;color:#e6e9e4}',
    '@media (max-width:640px){',
    '.cc-search{min-width:100%}.cc-stats{gap:14px}.cc-form .r2,.cc-form .r3{grid-template-columns:1fr}',
    '.cc-selbar .hint{display:none}.cc-foot .sum{width:100%;margin:0 0 4px}',
    '.cc-fab{display:flex}',
    '.cc-cart .btn,.cc-cart .btn-small{min-height:40px}',
    '.cc-tab{padding:12px 14px}.cc-chip{padding:6px 12px}',
    '.cc-cart input[type=search],.cc-cart input[type=text],.cc-cart input[type=url],.cc-cart input[type=number],.cc-cart select{height:40px!important;line-height:38px!important}',
    '.cc-form input,.cc-form select{height:42px!important;line-height:40px!important}',
    '#drawer{top:auto!important;bottom:0!important;left:0!important;right:0!important;width:100%!important;max-height:88vh;border-left:0!important;border-top:1px solid var(--line,#e6e2d6);border-radius:14px 14px 0 0;transform:translateY(103%)!important}',
    '#drawer.on{transform:translateY(0)!important}',
    '}'
  ].join('\n');
  document.head.appendChild(st);

  /* ---------- утилиты ---------- */
  function curSym(c) { return c === 'CNY' ? '¥' : c === 'USD' ? '$' : c === 'USDT' ? '₮' : '₽'; }
  function selectedIds() { return Object.keys(S.cartSel || {}).filter(function (k) { return S.cartSel[k]; }); }
  function dateStr(ts) { try { return new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' }); } catch (e) { return ''; } }
  function timeStr(ts) { try { return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function viewItems() {
    var list = CT.getFilteredItems();
    if (S.cartSort === 'manual') list = list.slice().sort(function (a, b) { return S.cartV2.items.indexOf(a) - S.cartV2.items.indexOf(b); });
    return list;
  }
  function detectMp(url) {
    var u = String(url || '').toLowerCase();
    if (!u) return null;
    if (u.indexOf('ozon.') >= 0) return 'ozon';
    if (u.indexOf('wildberries.') >= 0 || u.indexOf('wb.ru') >= 0) return 'wildberries';
    if (u.indexOf('market.yandex') >= 0) return 'yandex';
    if (u.indexOf('megamarket') >= 0 || u.indexOf('sbermegamarket') >= 0) return 'megamarket';
    if (u.indexOf('taobao.') >= 0) return 'taobao';
    if (u.indexOf('1688.') >= 0) return '1688';
    if (u.indexOf('pinduoduo') >= 0 || u.indexOf('yangkeduo') >= 0 || u.indexOf('pdd.') >= 0) return 'pdd';
    return null;
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function spark(h) {
    if (!h || h.length < 2) return '';
    var pts = h.slice(-24);
    var min = Infinity, max = -Infinity;
    pts.forEach(function (p) { if (p.per < min) min = p.per; if (p.per > max) max = p.per; });
    if (max - min < 0.01) max = min + 1;
    var w = 72, hh = 18;
    var d = pts.map(function (p, i) {
      var x = (i / (pts.length - 1)) * (w - 2) + 1;
      var y = hh - 2 - ((p.per - min) / (max - min)) * (hh - 4);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ');
    return '<svg width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  /* ---------- рендер ---------- */
  C.V.cart = function () {
    CT.init();
    var pro = CT.getMode() === 'pro';
    var cols = S.cartV2.cols || 'auto';
    var h = '<div class="cc-cart' + (pro ? ' cc-pro' : '') + '" id="ccCartRoot" data-cols="' + esc(cols) + '">';
    h += '<div class="cc-head"><h1 class="cc-title">' + ic('cart', 19) + 'Корзина'
      + (S.cartV2.savedAt ? '<span class="cc-saved">' + ic('check', 12) + 'сохранено ' + timeStr(S.cartV2.savedAt) + '</span>' : '')
      + '</h1>' + C.V.cartModeSwitcher() + '</div>';
    h += C.V.cartToolbar();
    h += C.V.cartParams();
    h += C.V.cartLists();
    h += C.V.cartTags();
    h += C.V.cartStats();
    h += C.V.cartSelBar();
    h += C.V.cartItems();
    h += C.V.cartActionBar();
    h += '<button class="cc-fab" data-act="fab" title="Быстрое действие" aria-label="Быстрое действие">' + ic('plus', 22) + '</button>';
    h += '</div>';
    return h;
  };

  C.V.cartModeSwitcher = function () {
    var m = CT.getMode();
    return '<div class="cc-seg" role="tablist" aria-label="Режим корзины">'
      + '<button class="' + (m === 'shopping' ? 'on' : '') + '" data-mode="shopping">Закупки</button>'
      + '<button class="' + (m === 'pro' ? 'on' : '') + '" data-mode="pro">Профи</button></div>';
  };

  C.V.cartToolbar = function () {
    var cols = S.cartV2.cols || 'auto';
    function cb(v, icon, label, title) {
      return '<button class="' + (cols === v ? 'on' : '') + '" data-cols-set="' + v + '" title="' + title + '">' + ic(icon, 14) + (label ? '<span>' + label + '</span>' : '') + '</button>';
    }
    var f = S.cartV2.filter || 'all';
    return '<div class="cc-bar">'
      + '<div class="cc-search">' + ic('search', 15)
      + '<input type="search" id="cartSearch" placeholder="Поиск: название, тег, поставщик, ссылка  ( / )" value="' + esc(S.cartQ || '') + '"></div>'
      + '<div class="cc-dd"><select id="cartSortSelect" aria-label="Сортировка">'
      + '<option value="manual"' + (S.cartSort === 'manual' ? ' selected' : '') + '>По порядку</option>'
      + '<option value="date"' + (S.cartSort === 'date' ? ' selected' : '') + '>По дате</option>'
      + '<option value="name"' + (!S.cartSort || S.cartSort === 'name' ? ' selected' : '') + '>По названию</option>'
      + '<option value="price"' + (S.cartSort === 'price' ? ' selected' : '') + '>По цене</option>'
      + '</select>' + ic('chev', 13) + '</div>'
      + '<div class="cc-dd"><select id="cartFilterSelect" aria-label="Фильтр">'
      + '<option value="all"' + (f === 'all' ? ' selected' : '') + '>Все товары</option>'
      + '<option value="cheap"' + (f === 'cheap' ? ' selected' : '') + '>Подешевело</option>'
      + '<option value="multi"' + (f === 'multi' ? ' selected' : '') + '>Есть сравнение</option>'
      + '<option value="noprice"' + (f === 'noprice' ? ' selected' : '') + '>Без цены</option>'
      + '</select>' + ic('chev', 13) + '</div>'
      + '<div class="cc-seg" aria-label="Колонок">'
      + cb('auto', 'grid', '', 'Авто') + cb('2', 'cols2', '', 'Две колонки') + cb('3', 'cols3', '', 'Три колонки') + cb('4', 'grid', '4', 'Четыре колонки')
      + '</div>'
      + '<button class="btn btn-primary" data-act="newitem">' + ic('plus', 14) + 'Новый товар</button>'
      + '<button class="btn" data-act="import">' + ic('imp', 14) + 'Импорт</button>'
      + '<button class="btn" data-act="newlist">' + ic('plus', 14) + 'Список</button>'
      + '<button class="btn icon" data-act="manage" title="Списки и теги">' + ic('sliders', 14) + '</button>'
      + '</div>';
  };

  C.V.cartParams = function () {
    var p = E.cp();
    return '<div class="cc-params">'
      + '<div class="pf"><label>Курс ¥, ₽</label><input type="number" step="0.01" data-cp="rate" value="' + p.rate + '"></div>'
      + '<div class="pf"><label>Карго ¥/кг</label><input type="number" step="0.01" data-cp="tariff" value="' + p.tariff + '"></div>'
      + '<div class="pf"><label>Комиссия %</label><input type="number" step="0.1" data-cp="comm" value="' + p.comm + '"></div>'
      + '<div class="pf"><label>База комиссии</label><select data-cp="commBase">'
      + '<option value="goods_delivery"' + (p.commBase === 'goods_delivery' ? ' selected' : '') + '>Товар и доставка</option>'
      + '<option value="goods"' + (p.commBase === 'goods' ? ' selected' : '') + '>Только товар</option></select></div>'
      + '<span class="note">Каждая ссылка на магазин — отдельное предложение со своей ценой. Россия считается без карго и комиссии, Китай — полной цепочкой.</span>'
      + '</div>';
  };

  C.V.cartLists = function () {
    var cur = S.cartV2.currentList || 'want';
    var h = '<div class="cc-tabs" role="tablist">';
    CT.getLists().forEach(function (l) {
      var n = CT.getItemsInList(l.id).length;
      h += '<button class="cc-tab' + (l.id === cur ? ' on' : '') + '" role="tab" data-list="' + l.id + '">'
        + ic(LIST_ICON[l.id] || 'list', 14) + '<span>' + esc(l.name) + '</span><span class="n">' + n + '</span></button>';
    });
    return h + '</div>';
  };

  C.V.cartTags = function () {
    var counts = CT.tagCounts();
    var tags = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b, 'ru'); }).slice(0, 14);
    var cur = S.cartV2.currentTag || null;
    var h = '<div class="cc-chips"><button class="cc-chip' + (!cur ? ' on' : '') + '" data-tag="">Все теги</button>';
    tags.forEach(function (t) {
      h += '<button class="cc-chip' + (t === cur ? ' on' : '') + '" data-tag="' + esc(t) + '">#' + esc(t) + '<span class="n">' + counts[t] + '</span></button>';
    });
    return h + '</div>';
  };

  C.V.cartStats = function () {
    var s = CT.getStats(S.cartV2.currentList);
    if (!s.items) return '';
    var pro = CT.getMode() === 'pro';
    var perKg = s.totalWeight > 0 ? s.totalPrice / s.totalWeight : 0;
    var h = '<div class="cc-stats">'
      + '<div class="cc-stat"><span>Позиций</span><b>' + s.items + '</b></div>'
      + '<div class="cc-stat"><span>Штук</span><b>' + s.totalQty + '</b></div>'
      + '<div class="cc-stat"><span>Вес</span><b>' + fmt(s.totalWeight) + ' кг</b></div>'
      + '<div class="cc-stat"><span>Сумма</span><b>' + fmt(s.totalPrice) + ' ₽</b></div>';
    if (s.totalSavings > 0) h += '<div class="cc-stat save"><span>Экономия</span><b>' + fmt(s.totalSavings) + ' ₽</b></div>';
    if (s.cheaper > 0) h += '<div class="cc-stat save"><span>Подешевело</span><b>' + s.cheaper + '</b></div>';
    if (pro) {
      h += '<div class="cc-stat pro-only"><span>Предложений</span><b>' + s.offers + '</b></div>';
      if (perKg > 0) h += '<div class="cc-stat pro-only"><span>₽ за кг</span><b>' + fmt(perKg) + '</b></div>';
    }
    return h + '</div>';
  };

  C.V.cartSelBar = function () {
    var items = viewItems();
    if (!items.length) return '';
    var sel = selectedIds();
    var all = items.every(function (i) { return S.cartSel && S.cartSel[i.id]; });
    var h = '<div class="cc-selbar"><label><input type="checkbox" id="ccSelAll"' + (all ? ' checked' : '') + '>Выбрать все</label>';
    if (sel.length) {
      h += '<span>Выбрано: <b>' + sel.length + '</b></span><div class="cc-dd"><select id="ccBulkMove"><option value="">Переместить в…</option>';
      CT.getLists().forEach(function (l) { if (l.id !== S.cartV2.currentList) h += '<option value="' + l.id + '">' + esc(l.name) + '</option>'; });
      h += '</select>' + ic('chev', 12) + '</div>'
        + '<button class="btn btn-danger" data-act="bulkdel">' + ic('trash', 13) + 'Удалить</button>'
        + '<button class="btn" data-act="selnone">Снять выделение</button>';
    } else {
      h += '<span class="hint">' + ic('grip', 13) + 'Точки слева: тащите на вкладку списка или на другую карточку</span>';
    }
    return h + '</div>';
  };

  C.V.cartItems = function () {
    var items = viewItems();
    var list = CT.getList(S.cartV2.currentList);
    if (!items.length) {
      var filtered = (S.cartQ || S.cartV2.currentTag || (S.cartV2.filter && S.cartV2.filter !== 'all'));
      var h = '<div class="cc-empty">' + ic('box', 40)
        + '<h3>' + (filtered ? 'Ничего не найдено' : 'Список «' + esc(list ? list.name : '') + '» пуст') + '</h3>'
        + '<p>' + (filtered ? 'Измените запрос, тег или фильтр.' : 'Создайте товар, затем добавляйте по одной ссылке на каждый магазин: цены и условия сравнятся автоматически.') + '</p>'
        + '<div class="row">';
      if (!filtered) {
        h += '<button class="btn btn-primary" data-act="newitem">' + ic('plus', 14) + 'Новый товар</button>'
          + '<button class="btn" data-act="goquick">' + ic('arrow', 14) + 'Быстрый расчёт</button>'
          + '<button class="btn" data-act="import">' + ic('imp', 14) + 'Импорт CSV</button>';
      } else {
        h += '<button class="btn" data-act="resetfilter">' + ic('x', 13) + 'Сбросить фильтры</button>';
      }
      return h + '</div></div>';
    }
    var out = '<div class="cc-grid">';
    items.forEach(function (it) { out += C.V.cartItemCard(it); });
    return out + '</div>';
  };

  C.V.cartItemCard = function (item) {
    var sel = S.cartSel && S.cartSel[item.id];
    var best = CT.getBestOffer(item.id);
    var hasPrice = best && best.calc && best.calc.total > 0;
    var pro = CT.getMode() === 'pro';
    var done = item.list === 'done';
    var delta = CT.priceDelta(item);
    var h = '<div class="cc-card' + (sel ? ' sel' : '') + '" data-item="' + item.id + '">'
      + '<div class="cc-card-h">'
      + '<span class="cc-grip" draggable="true" data-grip="' + item.id + '" title="Перетащить в другой список или изменить порядок">' + ic('grip', 15) + '</span>'
      + '<label class="cc-check"><input type="checkbox" data-cart-sel="' + item.id + '"' + (sel ? ' checked' : '') + ' aria-label="Выбрать товар"></label>'
      + '<div class="cc-photo">' + (item.photos && item.photos.length ? '<img src="' + item.photos[0] + '" alt="">' : ic('box', 18)) + '</div>'
      + '<div class="cc-id"><div class="cc-name" title="' + esc(item.name || 'Товар') + '">' + esc(item.name || 'Товар') + '</div>'
      + '<div class="cc-meta"><span><span data-inline="qty" data-id="' + item.id + '" title="Кликните, чтобы изменить количество" style="cursor:pointer;border-bottom:1px dashed var(--cc-line2)">' + (parseInt(item.qty) || 1) + '</span> шт</span>';
    if (N(item.weightTotal) > 0) h += '<span class="dot"></span><span>' + fmt(item.weightTotal) + ' кг</span>';
    if (pro && item.offers.length) h += '<span class="dot"></span><span class="pro-only">ссылок ' + item.offers.length + '</span>';
    if (done && item.updatedAt) h += '<span class="dot"></span><span>' + dateStr(item.updatedAt) + '</span>';
    h += '</div>';
    var tags = CT.itemTags(item);
    if (tags.length) h += '<div class="cc-tags">' + tags.map(function (t) { return '<button class="cc-tag" data-tag="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('') + '</div>';
    h += '</div></div>';

    if (hasPrice) {
      h += '<div class="cc-price"><span class="lbl">Лучшая цена</span>'
        + '<span class="val" data-inline="price" data-id="' + item.id + '" title="Кликните, чтобы изменить цену лучшего предложения">' + fmt(best.calc.per) + ' ₽/шт</span>'
        + '<span class="tot">всего ' + fmt(best.calc.total) + ' ₽</span>'
        + '<span class="sup">' + esc(best.offer.supplier || CT.mpName(best.offer.marketplace)) + (best.calc.origin === 'ru' ? ' · РФ' : ' · Китай') + '</span>'
        + '</div>';
    } else {
      h += '<div class="cc-price none">' + ic('tag', 13) + '<span>Нет цены</span>'
        + '<button class="btn" data-addoffer="' + item.id + '">' + ic('link', 12) + 'Добавить ссылку и цену</button></div>';
    }

    if (item.priceHistory && item.priceHistory.length > 1) {
      h += '<div class="cc-hist">' + spark(item.priceHistory)
        + (delta !== null && delta !== 0 ? '<span class="cc-delta ' + (delta < 0 ? 'down' : 'up') + '">' + (delta < 0 ? 'дешевле на ' : 'дороже на ') + fmt(Math.abs(delta)) + ' ₽</span>' : '<span>история цены</span>')
        + '</div>';
    }

    var open = S.cartV2.openOffers && S.cartV2.openOffers[item.id];
    h += '<div class="cc-offers"><div class="cc-ohead">'
      + '<button class="cc-otgl' + (open ? ' open' : '') + '" data-toggle="' + item.id + '">'
      + ic('link', 13) + '<span>Ссылки и цены: ' + item.offers.length + (item.offers.length > 1 ? ' — сравнить' : '') + '</span>' + ic('chev', 12) + '</button>'
      + '<button class="btn cc-oadd" data-addoffer="' + item.id + '" title="Добавить ещё одну ссылку на магазин со своей ценой">' + ic('plus', 12) + 'Ссылка</button>'
      + '</div>';
    if (item.offers.length) {
      h += '<div class="cc-olist" id="offers-' + item.id + '" style="display:' + (open ? 'grid' : 'none') + '">';
      var p = E.cp();
      item.offers.forEach(function (o, oi) {
        var c = E.offerCalc(item, o, p);
        var isBest = hasPrice && best.offer && String(best.offer.id) === String(o.id);
        h += '<div class="cc-orow' + (isBest ? ' best' : '') + '">'
          + '<div class="who"><b>' + (oi + 1) + '. ' + esc(o.supplier || 'Поставщик') + '</b>'
          + '<span class="mp' + (c.origin === 'ru' ? ' ru' : '') + '">' + esc(CT.mpName(o.marketplace)) + (c.origin === 'ru' ? ' · РФ' : ' · Китай') + '</span>'
          + (isBest ? '<span class="best-tag">' + ic('check', 11) + 'лучшее</span>' : '')
          + '<div class="nums">' + fmt(c.per) + ' ₽/шт · ' + fmt(c.total) + ' ₽'
          + (N(o.price) > 0 ? ' · ' + fmt(o.price) + ' ' + curSym(o.currency) : '')
          + (c.origin === 'cn' && N(o.chinaDelivery) > 0 ? ' · Китай ' + fmt(o.chinaDelivery) + ' ¥' : '')
          + (c.origin === 'ru' && N(o.rfDelivery) > 0 ? ' · доставка РФ ' + fmt(o.rfDelivery) + ' ₽' : '')
          + (c.days ? ' · ' + c.days + ' дн' : '')
          + '</div>'
          + (o.url ? '<span class="url" title="' + esc(o.url) + '">' + esc(hostOf(o.url) || o.url) + '</span>' : '')
          + '</div>'
          + '<span class="oacts">'
          + (o.url ? '<a href="' + esc(o.url) + '" target="_blank" rel="noopener" title="Открыть ссылку">' + ic('arrow', 13) + '</a>' : '')
          + (o.url ? '<button class="btn icon" data-offer-copy="' + item.id + ':' + o.id + '" title="Копировать ссылку">' + ic('copy', 13) + '</button>' : '')
          + '<button class="btn icon" data-offer-edit="' + item.id + ':' + o.id + '" title="Изменить ссылку и цену">' + ic('edit', 13) + '</button>'
          + '<button class="btn icon" data-offer-del="' + item.id + ':' + o.id + '" title="Удалить предложение">' + ic('x', 13) + '</button>'
          + '</span></div>';
      });
      h += '</div>';
      if (item.offers.length > 1) h += '<div class="cc-actrow" style="margin-top:7px"><button class="btn" data-compare="' + item.id + '">' + ic('compare', 13) + 'Таблица сравнения</button></div>';
    }
    h += '</div>';

    if (item.note) h += '<div class="cc-note">' + esc(item.note) + '</div>';

    h += '<div class="cc-acts"><div class="cc-move"><select data-move="' + item.id + '" aria-label="Переместить в список"><option value="">Переместить в список…</option>';
    CT.getLists().forEach(function (l) { if (l.id !== item.list) h += '<option value="' + l.id + '">' + esc(l.name) + '</option>'; });
    h += '</select>' + ic('chev', 12) + '</div><div class="cc-actrow">'
      + '<button class="btn" data-edit="' + item.id + '">' + ic('edit', 13) + 'Изменить</button>'
      + '<button class="btn" data-addoffer="' + item.id + '" title="Добавить ссылку на магазин со своей ценой">' + ic('link', 13) + 'Ссылка</button>'
      + '<button class="btn icon" data-dup="' + item.id + '" title="Дублировать товар">' + ic('again', 13) + '</button>'
      + (done ? '<button class="btn" data-again="' + item.id + '" title="Заказать снова">' + ic('again', 13) + 'Снова</button>' : '')
      + '<button class="btn btn-danger icon" data-del="' + item.id + '" title="Удалить товар">' + ic('trash', 14) + '</button>'
      + '</div></div></div>';
    return h;
  };

  C.V.cartActionBar = function () {
    var s = CT.getStats(S.cartV2.currentList);
    if (!s.items) return '';
    var cur = S.cartV2.currentList;
    var h = '<div class="cc-foot"><span class="sum">Итого по списку: <b>' + fmt(s.totalPrice) + ' ₽</b> · ' + fmt(s.totalWeight) + ' кг</span>';
    if (cur === 'ship') h += '<button class="btn btn-primary" data-act="makebox">' + ic('box', 14) + 'Создать коробку</button>';
    h += '<button class="btn" data-act="buyer">' + ic('doc', 14) + 'Заявка выкупщику</button>'
      + '<button class="btn" data-act="csv">' + ic('exp', 14) + 'CSV</button>'
      + '<button class="btn btn-danger" data-act="clearlist">' + ic('trash', 14) + 'Очистить</button></div>';
    return h;
  };

  /* ---------- таблица сравнения ---------- */
  C.V.cartCompare = function (itemId) {
    var item = CT.getItem(itemId);
    if (!item || !item.offers.length) return;
    var crit = S.cartV2.cmpCrit || 'cheap';
    var p = E.cp();
    var rows = item.offers.map(function (o) { return { o: o, c: E.offerCalc(item, o, p) }; });
    function bestBy(fn) { var b = rows[0]; rows.forEach(function (r) { if (fn(r) < fn(b)) b = r; }); return b; }
    var best = crit === 'fast' ? bestBy(function (r) { return r.c.days || 999; })
      : crit === 'full' ? bestBy(function (r) { return r.c.total; })
      : bestBy(function (r) { return r.c.per; });
    var h = '<div class="cc-form"><div class="cc-seg" style="align-self:start">'
      + '<button class="' + (crit === 'cheap' ? 'on' : '') + '" data-cmp-crit="cheap">Дешевле за штуку</button>'
      + '<button class="' + (crit === 'fast' ? 'on' : '') + '" data-cmp-crit="fast">Быстрее</button>'
      + '<button class="' + (crit === 'full' ? 'on' : '') + '" data-cmp-crit="full">Выгоднее итого</button></div>'
      + '<div class="wrap"><table class="cc-cmp"><tr><th>Предложение</th><th>Цена</th><th>Товар ₽</th><th>Доставка</th><th>Карго ₽</th><th>Комиссия ₽</th><th>Итого ₽</th><th>₽/шт</th><th>Срок</th><th>Рейтинг</th></tr>';
    rows.forEach(function (r) {
      var o = r.o, c = r.c;
      h += '<tr' + (r === best ? ' class="best"' : '') + '><td><b>' + esc(o.supplier || 'Поставщик') + '</b><br>' + esc(CT.mpName(o.marketplace)) + (c.origin === 'ru' ? ' · РФ' : ' · Китай') + (o.url ? '<br><span style="font-size:10.5px;color:#94a19a;word-break:break-all">' + esc(hostOf(o.url)) + '</span>' : '') + '</td>'
        + '<td>' + (N(o.price) > 0 ? fmt(o.price) + ' ' + curSym(o.currency) : '—') + '</td>'
        + '<td>' + fmt(c.goods) + '</td>'
        + '<td>' + (c.origin === 'ru' ? (c.rf > 0 ? fmt(c.rf) + ' ₽' : 'включена') : (c.china > 0 ? fmt(o.chinaDelivery) + ' ¥' : '—')) + '</td>'
        + '<td>' + fmt(c.cargo) + '</td><td>' + fmt(c.comm) + '</td>'
        + '<td><b>' + fmt(c.total) + '</b></td><td><b>' + fmt(c.per) + '</b></td>'
        + '<td>' + (c.days ? c.days + ' дн' : '—') + '</td><td>' + (c.rating ? c.rating.toFixed(1) : '—') + '</td></tr>';
    });
    h += '</table></div><div class="hintline">Лучшее по выбранному критерию подсвечено. Для России карго и комиссия не начисляются.</div>'
      + '<div class="btnrow"><button class="btn" id="cmpCsv">' + ic('exp', 13) + 'CSV сравнения</button>'
      + '<button class="btn" id="cmpCopy">' + ic('doc', 13) + 'Копировать</button>'
      + '<button class="btn" id="cmpClose">Закрыть</button></div></div>';
    C.A.open('Сравнение · ' + (item.name || 'Товар'), h);
    U.$('cmpClose').onclick = C.A.close;
    function text() {
      var t = 'Сравнение: ' + (item.name || 'Товар') + '\n';
      rows.forEach(function (r) {
        t += '· ' + (r.o.supplier || 'Поставщик') + ' (' + CT.mpName(r.o.marketplace) + ', ' + (r.c.origin === 'ru' ? 'РФ' : 'Китай') + '): '
          + fmt(r.c.total) + ' ₽ итого, ' + fmt(r.c.per) + ' ₽/шт, срок ' + (r.c.days || '—') + ' дн' + (r.o.url ? ' · ' + r.o.url : '') + '\n';
      });
      t += 'Лучшее: ' + (best.o.supplier || 'Поставщик') + ' — ' + fmt(best.c.total) + ' ₽';
      return t + C.brand.textFooter();
    }
    U.$('cmpCopy').onclick = function () {
      if (navigator.clipboard) navigator.clipboard.writeText(text()).then(function () { C.fx.toast('Скопировано'); }, function () { C.fx.toast('Скопируйте вручную'); });
      else C.fx.toast('Скопируйте вручную');
    };
    U.$('cmpCsv').onclick = function () {
      var head = ['Поставщик', 'Площадка', 'Происхождение', 'Цена', 'Валюта', 'Товар ₽', 'Доставка', 'Карго ₽', 'Комиссия ₽', 'Итого ₽', '₽/шт', 'Срок дн', 'Рейтинг', 'Ссылка'];
      var rr = rows.map(function (r) {
        return [r.o.supplier || '', CT.mpName(r.o.marketplace), r.c.origin === 'ru' ? 'РФ' : 'Китай', r.o.price || '', r.o.currency || '',
          fmt(r.c.goods), r.c.origin === 'ru' ? fmt(r.c.rf) + ' ₽' : fmt(r.o.chinaDelivery || 0) + ' ¥', fmt(r.c.cargo), fmt(r.c.comm), fmt(r.c.total), fmt(r.c.per), r.c.days || '', r.c.rating || '', r.o.url || ''];
      });
      var txt = C.brand.csvHeader() + [head].concat(rr).map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n') + C.brand.textFooter();
      U.download('compare-' + (item.name || 'item') + '.csv', '﻿' + txt, 'text/csv;charset=utf-8');
      C.fx.toast('CSV сравнения скачан');
    };
  };

  /* ---------- фото ---------- */
  function paintPhotos(box, photos, onDel) {
    box.innerHTML = photos.map(function (ph, i) {
      return '<div class="ph"><img src="' + ph + '" alt=""><button type="button" data-ph-del="' + i + '" title="Удалить фото">' + ic('x', 11) + '</button></div>';
    }).join('');
    box.querySelectorAll('[data-ph-del]').forEach(function (b) { b.onclick = function () { onDel(+b.getAttribute('data-ph-del')); }; });
  }
  function addPhotoFlow(photos, done) {
    if (photos.length >= C.PHOTO_MAX) { C.fx.toast('Максимум ' + C.PHOTO_MAX + ' фото на товар'); return; }
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var file = inp.files[0]; if (!file) return;
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var M = C.PHOTO_PX, w = img.width, h = img.height;
          if (w > h) { if (w > M) { h *= M / w; w = M; } } else { if (h > M) { w *= M / h; h = M; } }
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          photos.push(cv.toDataURL('image/jpeg', C.PHOTO_Q));
          done();
        };
        img.onerror = function () { C.fx.toast('Не удалось прочитать изображение'); };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    };
    inp.click();
  }

  /* ---------- форма товара ---------- */
  C.V.cartItemForm = function (id) {
    var item = id ? CT.getItem(id) : null;
    var isNew = !item;
    var photos = item ? (item.photos || []).slice() : [];
    var lOpts = CT.getLists().map(function (l) {
      var on = item ? item.list === l.id : l.id === S.cartV2.currentList;
      return '<option value="' + l.id + '"' + (on ? ' selected' : '') + '>' + esc(l.name) + '</option>';
    }).join('');
    var tagList = CT.allTags().map(function (t) { return '<option value="' + esc(t) + '">'; }).join('');
    C.A.open(isNew ? 'Новый товар' : 'Товар · ' + (item.name || 'Без названия'),
      '<div class="cc-form">'
      + '<div><label>Название</label><input id="eName" type="text" value="' + esc(item ? item.name : '') + '" placeholder="Например: кроссовки, размер 42"></div>'
      + '<div class="r2"><div><label>Количество, шт</label><input id="eQty" type="number" min="1" value="' + (item ? (parseInt(item.qty) || 1) : 1) + '"></div>'
      + '<div><label>Вес общий, кг</label><input id="eWeight" type="number" step="0.001" value="' + esc(item ? (item.weightTotal || '') : '') + '"></div></div>'
      + '<div class="r2"><div><label>Цена ¥</label><input id="ePriceCNY" type="number" step="0.01" value="' + esc(item ? (item.priceCNY || '') : '') + '"></div>'
      + '<div><label>Цена ₽</label><input id="ePriceRUB" type="number" step="0.01" value="' + esc(item ? (item.priceRUB || '') : '') + '"></div></div>'
      + '<div><label>Основная ссылка (витрина товара, необязательно)</label><input id="eUrl" type="url" value="' + esc(item ? (item.marketplaceUrl || '') : '') + '" placeholder="https://…"></div>'
      + '<div class="hintline">Ссылки на конкретные магазины с их ценами добавляются отдельно: кнопка «Ссылка» на карточке или кнопка ниже. Каждое предложение сравнивается автоматически.</div>'
      + '<div class="r2"><div><label>Хэштеги через запятую</label><input id="eTags" type="text" list="ccTagList" value="' + esc(item ? CT.itemTags(item).join(', ') : '') + '" placeholder="подарок, новое, до 1000"><datalist id="ccTagList">' + tagList + '</datalist></div>'
      + '<div><label>Список</label><select id="eList">' + lOpts + '</select></div></div>'
      + '<div><label>Заметка</label><textarea id="eNote" rows="2">' + esc(item ? (item.note || '') : '') + '</textarea></div>'
      + '<div><label>Фото</label><div class="photos" id="ePhotos"></div>'
      + '<div class="btnrow"><button class="btn" type="button" id="ePhoto">' + ic('camera', 14) + 'Добавить фото</button>'
      + '<button class="btn" type="button" id="eAddOffer">' + ic('link', 14) + 'Добавить ссылку магазина</button></div></div>'
      + '<div class="btnrow"><button class="btn" id="eCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="eSave">' + ic('check', 14) + (isNew ? 'Создать товар' : 'Сохранить') + '</button></div></div>');
    function refreshPhotos() {
      paintPhotos(U.$('ePhotos'), photos, function (i) {
        photos.splice(i, 1);
        if (item) CT.updateItem(item.id, { photos: photos });
        refreshPhotos();
      });
    }
    refreshPhotos();
    U.$('eCancel').onclick = C.A.close;
    U.$('ePhoto').onclick = function () {
      addPhotoFlow(photos, function () {
        if (item) CT.updateItem(item.id, { photos: photos });
        refreshPhotos(); C.fx.toast('Фото добавлено');
      });
    };
    function collect() {
      return { name: U.$('eName').value.trim(), qty: Math.max(1, parseInt(U.$('eQty').value) || 1),
        weightTotal: U.$('eWeight').value, priceCNY: U.$('ePriceCNY').value, priceRUB: U.$('ePriceRUB').value,
        marketplaceUrl: U.$('eUrl').value.trim(), tags: CT.parseTags(U.$('eTags').value),
        note: U.$('eNote').value, photos: photos.slice() };
    }
    function saveItem() {
      var d = collect();
      if (!d.name) { C.fx.toast('Введите название товара'); U.$('eName').focus(); return null; }
      var listTo = U.$('eList').value;
      if (isNew) {
        var created = CT.addItem(Object.assign(d, { list: listTo }));
        S.cartV2.currentList = listTo;
        return created;
      }
      CT.updateItem(item.id, d);
      if (listTo !== item.list) CT.moveItemToList(item.id, listTo);
      return item;
    }
    U.$('eAddOffer').onclick = function () {
      var it = saveItem();
      if (!it) return;
      C.A.close(); C.render();
      setTimeout(function () { C.V.cartOfferForm(it.id, null); }, 160);
    };
    U.$('eSave').onclick = function () {
      var it = saveItem();
      if (!it) return;
      C.A.close(); C.render();
      C.fx.toast(isNew ? 'Товар создан' : 'Товар сохранён');
    };
    setTimeout(function () { var n = U.$('eName'); if (n) n.focus(); }, 60);
  };
  C.V.cartEditItem = function (id) { C.V.cartItemForm(id); };
  C.V.cartCreateItem = function () { C.V.cartItemForm(null); };

  /* ---------- форма ссылки и цены (предложения): создание и правка ---------- */
  C.V.cartOfferForm = function (itemId, oid) {
    var item = CT.getItem(itemId);
    if (!item) return;
    var o = oid ? (item.offers || []).find(function (x) { return String(x.id) === String(oid); }) : null;
    var isEdit = !!o;
    var num = isEdit ? (item.offers.indexOf(o) + 1) : (item.offers.length + 1);
    var mp = '<optgroup label="Китай">';
    Object.keys(CT.MARKETPLACES.china).forEach(function (k) {
      var m = CT.MARKETPLACES.china[k];
      mp += '<option value="' + k + '" data-cur="' + m.currency + '" data-origin="' + m.origin + '" data-days="' + m.days + '">' + esc(m.name) + '</option>';
    });
    mp += '</optgroup><optgroup label="Россия">';
    Object.keys(CT.MARKETPLACES.russia).forEach(function (k) {
      var m = CT.MARKETPLACES.russia[k];
      mp += '<option value="' + k + '" data-cur="' + m.currency + '" data-origin="' + m.origin + '" data-days="' + m.days + '">' + esc(m.name) + '</option>';
    });
    mp += '</optgroup>';
    C.A.open((isEdit ? 'Правка ссылки №' : 'Новая ссылка №') + num + ' · ' + (item.name || 'Товар'),
      '<div class="cc-form">'
      + '<div class="hintline">Это предложение №' + num + ' для товара. Каждая ссылка на магазин — отдельное предложение со своей ценой и условиями; лучшее по цене подсвечивается в карточке.</div>'
      + '<div><label>Ссылка на товар в магазине</label><input id="oUrl" type="url" value="' + esc(o ? (o.url || '') : '') + '" placeholder="https://… вставьте ссылку, площадка определится сама"></div>'
      + '<div class="hintline" id="oMpHint"></div>'
      + '<div class="r2"><div><label>Маркетплейс</label><select id="oMp"><option value="manual" data-cur="CNY" data-origin="cn" data-days="30">Ввести вручную</option>' + mp + '</select></div>'
      + '<div><label>Поставщик</label><input id="oSup" type="text" value="' + esc(o ? (o.supplier || '') : '') + '" placeholder="Магазин или продавец"></div></div>'
      + '<div class="r2"><div><label>Происхождение</label><select id="oOrigin"><option value="cn">Китай (через карго)</option><option value="ru">Россия (без карго)</option></select></div>'
      + '<div><label>Цена за всё количество</label><input id="oPrice" type="number" step="0.01" value="' + (o && N(o.price) > 0 ? o.price : '') + '"></div></div>'
      + '<div class="r3"><div><label>Валюта</label><select id="oCur"><option value="CNY">¥ юань</option><option value="RUB">₽ рубль</option><option value="USD">$ доллар</option><option value="USDT">₮ tether</option></select></div>'
      + '<div id="wChina"><label>Доставка по Китаю, ¥</label><input id="oChina" type="number" step="0.01" value="' + (o ? (o.chinaDelivery || '') : '') + '"></div>'
      + '<div id="wRf" style="display:none"><label>Доставка по РФ, ₽</label><input id="oRf" type="number" step="0.01" value="' + (o ? (o.rfDelivery || 0) : 0) + '"></div>'
      + '<div><label>Срок, дней</label><input id="oDays" type="number" step="1" value="' + (o ? (o.days || 30) : 30) + '"></div>'
      + '<div><label>Рейтинг продавца</label><input id="oRating" type="number" step="0.1" min="0" max="5" value="' + (o && o.rating ? o.rating : '') + '" placeholder="4.8"></div></div>'
      + '<div><label>Заметка</label><textarea id="oNote" rows="2">' + esc(o ? (o.note || '') : '') + '</textarea></div>'
      + '<div class="calc" id="oCalc"></div>'
      + '<div class="btnrow"><button class="btn" id="oCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="oSave">' + ic('check', 14) + (isEdit ? 'Сохранить предложение' : 'Добавить предложение') + '</button></div></div>');

    if (o) {
      U.$('oMp').value = o.marketplace || 'manual';
      U.$('oCur').value = o.currency || 'CNY';
      U.$('oOrigin').value = o.origin || 'cn';
    }
    function applyMpDefaults(key) {
      var m = CT.mpInfo(key);
      if (!m) return;
      U.$('oCur').value = m.currency;
      U.$('oOrigin').value = m.origin;
      U.$('oDays').value = m.days;
      if (!U.$('oSup').value.trim()) U.$('oSup').value = m.name;
    }
    function syncOrigin() {
      var ru = U.$('oOrigin').value === 'ru';
      U.$('wChina').style.display = ru ? 'none' : '';
      U.$('wRf').style.display = ru ? '' : 'none';
      if (ru && U.$('oCur').value === 'CNY') U.$('oCur').value = 'RUB';
      preview();
    }
    function preview() {
      var price = parseFloat(U.$('oPrice').value) || 0;
      var cur = U.$('oCur').value;
      var r = E.rates(null);
      var oo = { origin: U.$('oOrigin').value, chinaDelivery: U.$('oChina').value, rfDelivery: U.$('oRf').value, days: U.$('oDays').value };
      if (cur === 'CNY') oo.priceCNY = String(price);
      else if (cur === 'RUB') oo.priceRUB = String(price);
      else if (cur === 'USD') oo.priceRUB = String(Math.round(price * r.usd * 100) / 100);
      else if (cur === 'USDT') oo.priceRUB = String(Math.round(price * r.usdt * 100) / 100);
      var c = E.offerCalc(item, oo, E.cp());
      U.$('oCalc').innerHTML =
        '<span>Товар <b>' + fmt(c.goods) + ' ₽</b>' + (c.origin === 'cn' ? ' · Китай <b>' + fmt(c.china) + ' ₽</b> · Карго <b>' + fmt(c.cargo) + ' ₽</b> · Комиссия <b>' + fmt(c.comm) + ' ₽</b>' : ' · Доставка РФ <b>' + fmt(c.rf) + ' ₽</b>') + '</span>'
        + '<span>Себестоимость <b>' + fmt(c.total) + ' ₽</b> · <b>' + fmt(c.per) + ' ₽/шт</b> · срок ' + (N(oo.days) || '—') + ' дн</span>';
    }
    function autoDetect() {
      var key = detectMp(U.$('oUrl').value);
      var hint = U.$('oMpHint');
      if (key && U.$('oMp').value === 'manual') {
        U.$('oMp').value = key;
        applyMpDefaults(key);
        hint.textContent = 'Площадка определена по ссылке: ' + CT.mpName(key) + '. Проверьте цену и условия.';
        syncOrigin();
      } else if (key) {
        hint.textContent = 'Ссылка похожа на ' + CT.mpName(key) + '.';
      } else {
        hint.textContent = U.$('oUrl').value.trim() ? 'Площадка не распознана — выберите вручную или оставьте «Ввести вручную».' : '';
      }
    }
    U.$('oUrl').addEventListener('input', autoDetect);
    U.$('oUrl').addEventListener('change', autoDetect);
    ['oPrice', 'oChina', 'oRf', 'oDays', 'oCur'].forEach(function (k) { U.$(k).oninput = preview; });
    U.$('oOrigin').onchange = syncOrigin;
    U.$('oMp').onchange = function () {
      if (this.value !== 'manual') applyMpDefaults(this.value);
      syncOrigin();
    };
    syncOrigin();
    if (!isEdit) autoDetect();
    U.$('oCancel').onclick = C.A.close;
    U.$('oSave').onclick = function () {
      var price = parseFloat(U.$('oPrice').value) || 0;
      if (price <= 0) { C.fx.toast('Укажите цену предложения'); U.$('oPrice').focus(); return; }
      var data = {
        marketplace: U.$('oMp').value, supplier: U.$('oSup').value.trim() || 'Поставщик',
        url: U.$('oUrl').value.trim(), price: price, currency: U.$('oCur').value,
        origin: U.$('oOrigin').value, chinaDelivery: parseFloat(U.$('oChina').value) || 0,
        rfDelivery: parseFloat(U.$('oRf').value) || 0, days: parseInt(U.$('oDays').value) || 0,
        rating: parseFloat(U.$('oRating').value) || 0, note: U.$('oNote').value
      };
      if (isEdit) { CT.updateOffer(itemId, oid, data); C.fx.toast('Предложение №' + num + ' обновлено'); }
      else { CT.addOffer(itemId, data); C.fx.toast('Ссылка №' + num + ' добавлена'); }
      S.cartV2.openOffers = S.cartV2.openOffers || {};
      S.cartV2.openOffers[itemId] = true;
      C.A.close(); C.render();
    };
    setTimeout(function () { var p = U.$(isEdit ? 'oPrice' : 'oUrl'); if (p) p.focus(); }, 60);
  };
  C.V.cartAddOffer = function (itemId) { C.V.cartOfferForm(itemId, null); };

  /* ---------- управление списками и тегами ---------- */
  C.V.cartManage = function () {
    var custom = S.cartV2.customLists || [];
    var tags = CT.allTags();
    var h = '<div class="cc-form"><div class="cc-mgr"><h4>Свои списки</h4>';
    if (!custom.length) h += '<div class="mrow"><span class="nm" style="color:#94a19a">Пока нет своих списков</span></div>';
    custom.forEach(function (l) {
      h += '<div class="mrow"><span class="nm">' + esc(l.name) + '</span><button class="btn" data-lren="' + l.id + '" title="Переименовать">' + ic('edit', 12) + '</button><button class="btn" data-ldel="' + l.id + '">Удалить</button></div>';
    });
    h += '<div class="btnrow"><button class="btn" id="mNewList">' + ic('plus', 13) + 'Новый список</button></div><h4>Хэштеги в использовании</h4>';
    if (!tags.length) h += '<div class="mrow"><span class="nm" style="color:#94a19a">Теги появятся, когда вы добавите их товарам</span></div>';
    tags.forEach(function (t) {
      h += '<div class="mrow"><span class="nm">#' + esc(t) + '</span><button class="btn" data-tren="' + esc(t) + '" title="Переименовать во всех товарах">' + ic('edit', 12) + '</button><button class="btn" data-tdel="' + esc(t) + '">Удалить</button></div>';
    });
    h += '</div></div>';
    C.A.open('Списки и хэштеги', h);
    U.$('mNewList').onclick = function () { C.A.close(); CT.addList(); };
    U.$('dBody').querySelectorAll('[data-lren]').forEach(function (b) { b.onclick = function () { CT.renameList(b.getAttribute('data-lren')); C.V.cartManage(); }; });
    U.$('dBody').querySelectorAll('[data-ldel]').forEach(function (b) { b.onclick = function () { if (CT.removeList(b.getAttribute('data-ldel'))) C.V.cartManage(); }; });
    U.$('dBody').querySelectorAll('[data-tren]').forEach(function (b) {
      b.onclick = function () {
        var old = b.getAttribute('data-tren');
        var nw = prompt('Новое имя тега', old); if (!nw || !nw.trim()) return;
        nw = nw.trim().replace(/^#/, '');
        S.cartV2.items.forEach(function (it) {
          var t = CT.itemTags(it); var i = t.indexOf(old);
          if (i >= 0) { t[i] = nw; it.tags = t.filter(function (x, j, a) { return a.indexOf(x) === j; }); }
        });
        CT.save(); C.render(); C.V.cartManage();
      };
    });
    U.$('dBody').querySelectorAll('[data-tdel]').forEach(function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-tdel');
        if (!confirm('Удалить тег «' + t + '» из всех товаров?')) return;
        S.cartV2.items.forEach(function (it) { it.tags = CT.itemTags(it).filter(function (x) { return x !== t; }); });
        if (S.cartV2.currentTag === t) S.cartV2.currentTag = null;
        CT.save(); C.render(); C.V.cartManage();
      };
    });
  };

  C.V.cartFabMenu = function () {
    C.A.open('Быстрое действие',
      '<div class="cc-form"><div class="btnrow" style="flex-direction:column">'
      + '<button class="btn btn-primary" id="fabNew" style="min-height:44px">' + ic('plus', 15) + 'Новый товар вручную</button>'
      + '<button class="btn" id="fabList" style="min-height:44px">' + ic('list', 15) + 'Новый список</button>'
      + '<button class="btn" id="fabImport" style="min-height:44px">' + ic('imp', 15) + 'Импорт CSV</button>'
      + '<button class="btn" id="fabQuick" style="min-height:44px">' + ic('arrow', 15) + 'Быстрый расчёт товара</button>'
      + '</div></div>');
    U.$('fabNew').onclick = function () { C.A.close(); setTimeout(function () { C.V.cartCreateItem(); }, 150); };
    U.$('fabList').onclick = function () { C.A.close(); CT.addList(); };
    U.$('fabImport').onclick = function () { C.A.close(); CT.importFromFile(); };
    U.$('fabQuick').onclick = function () { C.A.close(); S.view = 'goods'; C.store.persist(); C.render(); };
  };

  /* ---------- операции с отменой ---------- */
  function removeWithUndo(ids) {
    var saved = [];
    ids.forEach(function (id) {
      var idx = S.cartV2.items.findIndex(function (x) { return String(x.id) === String(id); });
      if (idx >= 0) saved.push({ idx: idx, item: S.cartV2.items[idx] });
    });
    if (!saved.length) return;
    saved.sort(function (a, b) { return b.idx - a.idx; }).forEach(function (s) { S.cartV2.items.splice(s.idx, 1); });
    ids.forEach(function (id) { if (S.cartSel) delete S.cartSel[id]; });
    CT.save(); C.render();
    C.fx.toast(saved.length === 1 ? 'Товар удалён' : 'Удалено товаров: ' + saved.length, function () {
      saved.sort(function (a, b) { return a.idx - b.idx; }).forEach(function (s) { S.cartV2.items.splice(Math.min(s.idx, S.cartV2.items.length), 0, s.item); });
      CT.save(); C.render();
    });
  }
  function moveWithUndo(ids, to) {
    var prev = [];
    ids.forEach(function (id) { var it = CT.getItem(id); if (it && it.list !== to) { prev.push({ id: id, list: it.list }); CT.moveItemToList(id, to); } });
    if (!prev.length) { C.render(); return; }
    var list = CT.getList(to);
    S.cartV2.currentList = to; S.cartSel = {};
    CT.save(); C.render();
    C.fx.toast((prev.length === 1 ? 'Перемещено' : 'Перемещено товаров: ' + prev.length) + ' в «' + (list ? list.name : to) + '»', function () {
      prev.forEach(function (p) { CT.moveItemToList(p.id, p.list); });
      CT.save(); C.render();
    });
  }
  function reorderWithUndo(ids, beforeId) {
    var snapshot = S.cartV2.items.slice();
    var dragged = snapshot.filter(function (x) { return ids.indexOf(String(x.id)) >= 0; });
    if (!dragged.length) return;
    var rest = snapshot.filter(function (x) { return ids.indexOf(String(x.id)) < 0; });
    var at = rest.findIndex(function (x) { return String(x.id) === String(beforeId); });
    if (at < 0) at = rest.length;
    S.cartV2.items = rest.slice(0, at).concat(dragged, rest.slice(at));
    S.cartSort = 'manual';
    CT.save(); C.render();
    C.fx.toast('Порядок изменён', function () { S.cartV2.items = snapshot; CT.save(); C.render(); });
  }

  /* ---------- перетаскивание ---------- */
  var dragIds = [];
  function clearDropMarks() {
    document.querySelectorAll('.cc-tab.drop').forEach(function (el) { el.classList.remove('drop'); });
    document.querySelectorAll('.cc-card.drop-before').forEach(function (el) { el.classList.remove('drop-before'); });
  }
  document.addEventListener('dragstart', function (e) {
    var grip = e.target.closest && e.target.closest('[data-grip]');
    if (!grip) return;
    var id = grip.getAttribute('data-grip');
    var sel = selectedIds();
    dragIds = (sel.length > 1 && sel.indexOf(String(id)) >= 0) ? sel : [String(id)];
    var card = grip.closest('.cc-card');
    if (card) card.classList.add('dragging');
    try { e.dataTransfer.setData('text/plain', dragIds.join(',')); e.dataTransfer.effectAllowed = 'move'; if (card) e.dataTransfer.setDragImage(card, 24, 24); } catch (err) {}
  }, true);
  document.addEventListener('dragend', function () {
    dragIds = [];
    document.querySelectorAll('.cc-card.dragging').forEach(function (el) { el.classList.remove('dragging'); });
    clearDropMarks();
  }, true);
  document.addEventListener('dragover', function (e) {
    if (!dragIds.length) return;
    var t = e.target;
    var tab = t.closest && t.closest('.cc-tab');
    var card = t.closest && t.closest('.cc-card');
    clearDropMarks();
    if (tab) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; tab.classList.add('drop'); }
    else if (card && dragIds.indexOf(card.getAttribute('data-item')) < 0) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; card.classList.add('drop-before'); }
  }, true);
  document.addEventListener('drop', function (e) {
    if (!dragIds.length) return;
    var t = e.target;
    var tab = t.closest && t.closest('.cc-tab');
    var card = t.closest && t.closest('.cc-card');
    var ids = dragIds.slice(); dragIds = []; clearDropMarks();
    if (tab) { e.preventDefault(); moveWithUndo(ids, tab.getAttribute('data-list')); }
    else if (card && ids.indexOf(card.getAttribute('data-item')) < 0) { e.preventDefault(); reorderWithUndo(ids, card.getAttribute('data-item')); }
  }, true);

  /* ---------- inline-правка ---------- */
  function startInline(span) {
    var id = span.getAttribute('data-id');
    var kind = span.getAttribute('data-inline');
    var item = CT.getItem(id); if (!item) return;
    var cur = kind === 'qty' ? (parseInt(item.qty) || 1) : (function () { var b = CT.getBestOffer(id); return b ? N(b.offer.price) : 0; })();
    var inp = document.createElement('input');
    inp.type = 'number'; inp.step = kind === 'qty' ? '1' : '0.01'; inp.min = kind === 'qty' ? '1' : '0';
    inp.className = 'cc-inline'; inp.value = cur;
    span.replaceWith(inp); inp.focus(); inp.select();
    var done = false;
    function commit(ok) {
      if (done) return; done = true;
      var v = parseFloat(inp.value);
      if (ok && isFinite(v) && v > 0) {
        if (kind === 'qty') CT.updateItem(id, { qty: Math.max(1, Math.round(v)) });
        else {
          var b = CT.getBestOffer(id);
          if (b && b.offer.id) CT.updateOffer(id, b.offer.id, { price: v });
          else CT.updateItem(id, N(item.priceCNY) > 0 ? { priceCNY: String(v) } : { priceRUB: String(v) });
        }
        C.fx.toast(kind === 'qty' ? 'Количество обновлено' : 'Цена обновлена');
      }
      C.render();
    }
    inp.addEventListener('blur', function () { commit(true); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commit(true); }
      if (e.key === 'Escape') { e.preventDefault(); commit(false); }
    });
  }

  /* ---------- делегированные обработчики ---------- */
  if (!C.__ccCartUIv8) {
    C.__ccCartUIv8 = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      var inCart = t.closest && t.closest('.cc-cart');
      var inDrawer = t.closest && t.closest('#drawer');
      if (!inCart && !inDrawer) return;
      if (inDrawer) {
        var cr = t.closest('[data-cmp-crit]');
        if (cr) { S.cartV2.cmpCrit = cr.getAttribute('data-cmp-crit'); CT.save(); var cid = S.cartV2.cmpItem; if (cid) C.V.cartCompare(cid); return; }
        return;
      }
      var inl = t.closest('[data-inline]');
      if (inl && inl.tagName !== 'INPUT') { startInline(inl); return; }
      var mode = t.closest('[data-mode]');
      if (mode) { CT.setMode(mode.getAttribute('data-mode')); return; }
      var colb = t.closest('[data-cols-set]');
      if (colb) { S.cartV2.cols = colb.getAttribute('data-cols-set'); CT.save(); C.render(); return; }
      var tab = t.closest('[data-list]');
      if (tab) { S.cartV2.currentList = tab.getAttribute('data-list'); S.cartSel = {}; CT.save(); C.render(); return; }
      var chip = t.closest('[data-tag]');
      if (chip) { var tg = chip.getAttribute('data-tag'); S.cartV2.currentTag = tg || null; CT.save(); C.render(); return; }
      var act = t.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'newitem') C.V.cartCreateItem();
        else if (a === 'fab') C.V.cartFabMenu();
        else if (a === 'import') CT.importFromFile();
        else if (a === 'newlist') CT.addList();
        else if (a === 'manage') C.V.cartManage();
        else if (a === 'goquick') { S.view = 'goods'; C.store.persist(); C.render(); }
        else if (a === 'resetfilter') { S.cartQ = ''; S.cartV2.currentTag = null; S.cartV2.filter = 'all'; CT.save(); C.render(); }
        else if (a === 'selnone') { S.cartSel = {}; C.render(); }
        else if (a === 'bulkdel') removeWithUndo(selectedIds());
        else if (a === 'makebox') CT.createBoxFromList(S.cartV2.currentList);
        else if (a === 'buyer') { if (C.B) C.B.openDialog(S.cartV2.currentList); else CT.buyerRequest(S.cartV2.currentList); }
        else if (a === 'csv') CT.exportList(S.cartV2.currentList);
        else if (a === 'clearlist') { var ids = CT.getItemsInList(S.cartV2.currentList).map(function (i) { return String(i.id); }); if (ids.length) removeWithUndo(ids); }
        return;
      }
      var tog = t.closest('[data-toggle]');
      if (tog) {
        var id = tog.getAttribute('data-toggle');
        S.cartV2.openOffers = S.cartV2.openOffers || {};
        S.cartV2.openOffers[id] = !S.cartV2.openOffers[id];
        var box = U.$('offers-' + id);
        if (box) box.style.display = S.cartV2.openOffers[id] ? 'grid' : 'none';
        tog.classList.toggle('open', !!S.cartV2.openOffers[id]);
        CT.save(); return;
      }
      var cmp = t.closest('[data-compare]');
      if (cmp) { S.cartV2.cmpItem = cmp.getAttribute('data-compare'); CT.save(); C.V.cartCompare(S.cartV2.cmpItem); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { C.V.cartItemForm(ed.getAttribute('data-edit')); return; }
      var ao = t.closest('[data-addoffer]');
      if (ao) { C.V.cartOfferForm(ao.getAttribute('data-addoffer'), null); return; }
      var oe = t.closest('[data-offer-edit]');
      if (oe) { var pe = oe.getAttribute('data-offer-edit').split(':'); C.V.cartOfferForm(pe[0], pe[1]); return; }
      var oc = t.closest('[data-offer-copy]');
      if (oc) {
        var pc = oc.getAttribute('data-offer-copy').split(':');
        var itc = CT.getItem(pc[0]);
        var ofc = itc && (itc.offers || []).find(function (x) { return String(x.id) === pc[1]; });
        if (ofc && ofc.url && navigator.clipboard) navigator.clipboard.writeText(ofc.url).then(function () { C.fx.toast('Ссылка скопирована'); }, function () { C.fx.toast('Скопируйте вручную'); });
        else C.fx.toast('Скопируйте вручную');
        return;
      }
      var dup = t.closest('[data-dup]');
      if (dup) {
        var src = CT.getItem(dup.getAttribute('data-dup'));
        if (src) {
          CT.addItem({ name: src.name + ' (копия)', qty: src.qty, weightTotal: src.weightTotal, priceCNY: src.priceCNY, priceRUB: src.priceRUB, note: src.note, marketplaceUrl: src.marketplaceUrl, photos: (src.photos || []).slice(), tags: CT.itemTags(src).slice(), offers: JSON.parse(JSON.stringify(src.offers || [])), list: src.list, group: src.group });
          C.render(); C.fx.toast('Товар продублирован');
        }
        return;
      }
      var ag = t.closest('[data-again]');
      if (ag) {
        var s2 = CT.getItem(ag.getAttribute('data-again'));
        if (s2) {
          CT.addItem({ name: s2.name, qty: s2.qty, weightTotal: s2.weightTotal, priceCNY: s2.priceCNY, priceRUB: s2.priceRUB, note: s2.note, marketplaceUrl: s2.marketplaceUrl, photos: (s2.photos || []).slice(), tags: CT.itemTags(s2).slice(), offers: JSON.parse(JSON.stringify(s2.offers || [])), list: 'want', group: s2.group });
          S.cartV2.currentList = 'want'; CT.save(); C.render();
          C.fx.toast('Товар добавлен в «Хочу» — обновите цену перед заказом');
        }
        return;
      }
      var odel = t.closest('[data-offer-del]');
      if (odel) {
        var parts = odel.getAttribute('data-offer-del').split(':');
        var it = CT.getItem(parts[0]);
        var off = it && (it.offers || []).find(function (o) { return String(o.id) === parts[1]; });
        CT.removeOffer(parts[0], parts[1]); C.render();
        C.fx.toast('Предложение удалено', off ? function () { var i2 = CT.getItem(parts[0]); if (i2) { i2.offers.push(off); CT.save(); C.render(); } } : null);
        return;
      }
      var del = t.closest('[data-del]');
      if (del) { removeWithUndo([del.getAttribute('data-del')]); return; }
    }, true);

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t.closest || !t.closest('.cc-cart')) return;
      if (t.id === 'ccSelAll') { S.cartSel = S.cartSel || {}; var on = t.checked; viewItems().forEach(function (i) { S.cartSel[i.id] = on; }); C.render(); return; }
      var sel = t.closest('[data-cart-sel]');
      if (sel) { S.cartSel = S.cartSel || {}; S.cartSel[sel.getAttribute('data-cart-sel')] = sel.checked; C.render(); return; }
      if (t.id === 'ccBulkMove' && t.value) { moveWithUndo(selectedIds(), t.value); return; }
      var mv = t.closest('[data-move]');
      if (mv && mv.value) { moveWithUndo([mv.getAttribute('data-move')], mv.value); return; }
      if (t.id === 'cartSortSelect') { S.cartSort = t.value; C.render(); return; }
      if (t.id === 'cartFilterSelect') { S.cartV2.filter = t.value; CT.save(); C.render(); return; }
      var cp = t.closest('[data-cp]');
      if (cp) {
        var k = cp.getAttribute('data-cp');
        if (k === 'commBase') { S.settings.cart = S.settings.cart || {}; S.settings.cart.commBase = cp.value; C.store.persist(); }
        else E.setCp(k, parseFloat(cp.value) || 0);
        C.render(); return;
      }
    }, true);

    document.addEventListener('input', function (e) {
      if (e.target.id === 'cartSearch') {
        S.cartQ = e.target.value;
        C.render();
        setTimeout(function () { var inp = U.$('cartSearch'); if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (err) {} } }, 0);
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if (S.view !== 'cart') return;
      var tag = (e.target.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
      if (e.key === '/') { e.preventDefault(); var s = U.$('cartSearch'); if (s) s.focus(); }
      else if (e.key === 'n' || e.key === 'т') { e.preventDefault(); C.V.cartCreateItem(); }
      else if (e.key === 'Escape') { C.A.close(); }
    }, true);
  }
})(window.CC);
