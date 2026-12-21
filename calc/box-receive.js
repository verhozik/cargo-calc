/* box-receive.js — приёмка товаров в коробке.
   Кнопка «Приёмка» в шапке редактора коробки, значки статуса на карточках товаров,
   форма отметки в выдвижной панели. Данные хранятся в полях товара коробки. */
(function (C) {
  "use strict";
  var U = C.U, S = C.S, E = C.E, esc = U.esc, N = U.N;
  var R = C.RCV = {};

  R.STATES = [
    { id: '', name: 'Не отмечено', cls: 'info' },
    { id: 'ok', name: 'Принято', cls: 'ok' },
    { id: 'short', name: 'Недокомплект', cls: 'warn' },
    { id: 'defect', name: 'Брак', cls: 'bad' },
    { id: 'missing', name: 'Не пришло', cls: 'bad' }
  ];
  function stateOf(id) { return R.STATES.find(function (x) { return x.id === id; }) || R.STATES[0]; }

  var ICONS = {
    clip: '<path d="M9 4h6v3H9zM7 5H5v16h14V5h-2M9 11h6M9 15h6"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>'
  };
  function ic(n, s) {
    s = s || 14;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;flex:none">' + (ICONS[n] || '') + '</svg>';
  }

  /* ---------- значки на карточках и кнопка в шапке ---------- */
  function decorate() {
    if (S.view !== 'editor') return;
    var sp = document.querySelector('.topline .sp');
    if (sp && !sp.querySelector('[data-recv-open]')) {
      var b = document.createElement('button');
      b.className = 'btn sec sm';
      b.type = 'button';
      b.setAttribute('data-recv-open', '1');
      b.innerHTML = ic('clip', 13) + ' Приёмка';
      sp.insertBefore(b, sp.firstChild);
    }
    var box = E.boxById(S.boxId); if (!box) return;
    document.querySelectorAll('.item').forEach(function (card) {
      if (card.querySelector('.rcv-badge')) return;
      var tin = card.querySelector('[data-t]'); if (!tin) return;
      var tid = tin.getAttribute('data-t'), ii = +tin.getAttribute('data-i');
      var tr = (box.tracks || []).find(function (x) { return String(x.id) === String(tid); });
      var it = tr && tr.items[ii]; if (!it || !it.received) return;
      var nm = card.querySelector('.nm'); if (!nm) return;
      var st = stateOf(it.received);
      var span = document.createElement('span');
      span.className = 'badge ' + st.cls + ' rcv-badge';
      span.style.marginLeft = '6px';
      span.textContent = st.name + (N(it.receivedQty) > 0 ? ' ' + it.receivedQty + ' шт' : '');
      nm.parentNode.insertBefore(span, nm.nextSibling);
    });
  }

  var origRender = C.render;
  C.render = function () { origRender.apply(this, arguments); decorate(); };

  /* ---------- форма приёмки ---------- */
  R.openForm = function () {
    var box = E.boxById(S.boxId);
    if (!box) { C.fx.toast('Откройте коробку'); return; }
    var counts = { ok: 0, short: 0, defect: 0, missing: 0, none: 0 };
    var html = '<div class="cc-form">';
    (box.tracks || []).forEach(function (t, ti) {
      html += '<h4 style="margin:10px 0 6px;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:#94a19a">' + esc(t.trackCode || ('Трек ' + (ti + 1))) + '</h4>';
      (t.items || []).forEach(function (it, ii) {
        var st = it.received || '';
        counts[st || 'none'] = (counts[st || 'none'] || 0) + 1;
        var key = ti + ':' + ii;
        html += '<div style="display:grid;gap:6px;border:1px solid #e6e2d6;border-radius:7px;padding:9px 10px;margin-bottom:8px">'
          + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">'
          + '<div style="font-weight:600;font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(it.name || 'Товар') + '</div>'
          + '<div style="font-size:11px;color:#94a19a;white-space:nowrap">ожидалось ' + (parseInt(it.qty) || 1) + ' шт</div></div>'
          + '<div style="display:grid;grid-template-columns:1fr 76px;gap:6px">'
          + '<select data-rcv="' + key + '" style="height:34px;font-size:12.5px">'
          + R.STATES.map(function (s) { return '<option value="' + s.id + '"' + (s.id === st ? ' selected' : '') + '>' + s.name + '</option>'; }).join('')
          + '</select>'
          + '<input data-rcvq="' + key + '" type="number" min="0" placeholder="шт" value="' + esc(it.receivedQty || '') + '" style="height:34px;font-size:12.5px">'
          + '</div>'
          + '<input data-rcvn="' + key + '" type="text" placeholder="Комментарий к приёмке" value="' + esc(it.receiveNote || '') + '" style="height:32px;font-size:12.5px">'
          + '</div>';
      });
    });
    html += '<div style="font-size:11.5px;color:#94a19a">' + summaryText(counts) + '</div>'
      + '<div class="btnrow"><button class="btn" id="rcvCancel">Отмена</button>'
      + '<button class="btn btn-primary" id="rcvSave">' + ic('check', 13) + ' Сохранить приёмку</button></div></div>';
    C.A.open('Приёмка · ' + box.name, html);
    U.$('rcvCancel').onclick = C.A.close;
    U.$('rcvSave').onclick = function () {
      U.$('dBody').querySelectorAll('[data-rcv]').forEach(function (sel) {
        var key = sel.getAttribute('data-rcv');
        var p = key.split(':');
        var it = box.tracks[+p[0]].items[+p[1]];
        if (!it) return;
        it.received = sel.value;
        var q = U.$('dBody').querySelector('[data-rcvq="' + key + '"]');
        var n = U.$('dBody').querySelector('[data-rcvn="' + key + '"]');
        it.receivedQty = q ? q.value : '';
        it.receiveNote = n ? n.value : '';
      });
      C.store.persist(); C.A.close(); C.render();
      C.fx.toast('Приёмка сохранена');
    };
  };

  function summaryText(c) {
    var parts = [];
    if (c.ok) parts.push('принято: ' + c.ok);
    if (c.short) parts.push('недокомплект: ' + c.short);
    if (c.defect) parts.push('брак: ' + c.defect);
    if (c.missing) parts.push('не пришло: ' + c.missing);
    if (c.none) parts.push('без отметки: ' + c.none);
    return parts.join(' · ');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-recv-open]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    R.openForm();
  }, true);

  decorate();
})(window.CC);
