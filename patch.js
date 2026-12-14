/* ===== patch.js: интерфейс — стрелка у трека, меню коробки справа, габариты по уровням,
   пересчёт при смене валюты, кнопки вверх/вниз, вход по заголовку ===== */
(function(){
  "use strict";
  var st = document.createElement('style');
  st.textContent = ""
    + "h1{cursor:pointer;user-select:none}h1:hover{filter:brightness(1.12)}"
    + ".scroll-btns{position:fixed;right:12px;bottom:16px;display:flex;flex-direction:column;gap:8px;z-index:92}"
    + ".scroll-btns button{width:42px;height:42px;border-radius:50%;padding:0;margin:0;display:flex;align-items:center;justify-content:center;"
    + "background:var(--accent);color:#fff;border:none;box-shadow:0 4px 14px rgba(30,28,20,.28);cursor:pointer}"
    + ".scroll-btns button:hover{filter:brightness(1.1)}"
    + ".track-head-actions .track-toggle{background:var(--btn-sec-bg);color:var(--text2);border:1px solid var(--border);"
    + "border-radius:3px;width:30px;height:28px;padding:0;margin:0;display:flex;align-items:center;justify-content:center;font-size:14px}"
    + ".track-head-actions .track-toggle:hover{color:var(--accent);border-color:var(--accent)}"
    + ".track-toggle-head{display:none!important}"
    + ".tl-break{display:flex;justify-content:space-between;gap:8px;font-size:11.5px;margin:2px 0;align-items:baseline}"
    + ".tl-break span{color:var(--text2);display:flex;align-items:center;gap:5px}"
    + ".tl-break b{color:var(--text);white-space:nowrap;font-variant-numeric:tabular-nums}"
    + ".tl-break.tl-sub2{padding-left:14px;font-size:11px}"
    + ".tl-break.tl-sub2 span{color:var(--text3)}"
    + "#boxDimsRow{margin-top:8px;padding:8px;border:1px dashed var(--border);border-radius:3px;background:var(--item-bg)}"
    + "#boxDimsRow .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}"
    + "@media(max-width:620px){#boxDimsRow .g3{grid-template-columns:1fr}}"
    + ".dd .ddi input[type=checkbox]{width:15px;height:15px;margin:0;flex:none;accent-color:var(--accent)}";
  document.head.appendChild(st);

  function ready(fn){ if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  function rateOf(cur, r){ return cur === 'RUB' ? 1 : cur === 'CNY' ? r.cny : cur === 'USD' ? r.usd : cur === 'USDT' ? r.usdt : 0; }
  var PAIR = { boxCargoTotalCur:'boxCargoTotal', boxCargoDelCur:'boxCargoDel', boxCargoPackCur:'boxCargoPack',
    boxCargoInsCur:'boxCargoIns', boxCargoTransCur:'boxCargoTrans', boxCargoOtherCur:'boxCargoOther',
    boxCurrencyTK:'boxDeliveryTK', boxCurrencyExtra:'boxDeliveryExtra' };

  function scrollBtns(){
    if (document.querySelector('.scroll-btns')) return;
    var d = document.createElement('div'); d.className = 'scroll-btns';
    d.innerHTML = '<button title="Наверх" aria-label="Наверх">' + ic('chev-u') + '</button><button title="Вниз" aria-label="Вниз">' + ic('chev-d') + '</button>';
    d.children[0].onclick = function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); };
    d.children[1].onclick = function(){ window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); };
    document.body.appendChild(d);
  }

  function homeTitle(){
    var h = document.querySelector('h1'); if (!h || h.dataset.home) return;
    h.dataset.home = '1'; h.title = 'На главную — список коробок';
    h.addEventListener('click', function(){
      if (typeof currentBoxId !== 'undefined' && currentBoxId && typeof backToBoxes === 'function') backToBoxes();
      else switchMode('boxes');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function boxHeader(){
    var edit = document.getElementById('modeBoxEdit'); if (!edit) return;
    var back = Array.from(edit.querySelectorAll('button')).find(function(b){ return (b.getAttribute('onclick') || '').indexOf('backToBoxes') >= 0; });
    if (back){
      var head = back.parentElement;
      back.remove();
      head.style.justifyContent = 'flex-end';
      var dd = head.querySelector('.dropdown'); if (dd) dd.classList.remove('left');
    }
  }

  function boxDimsRow(){
    var w = document.getElementById('boxTotalWeight'); if (!w) return;
    var host = w.closest('.two-col') || w.parentElement;
    if (!document.getElementById('boxDimsRow')){
      var row = document.createElement('div');
      row.id = 'boxDimsRow';
      row.innerHTML = '<label style="margin-bottom:6px">' + ic('box') + ' Габариты коробки · расчёт по плотности</label>'
        + '<div class="g3">'
        + '<div><label>Длина, см</label><input type="number" step="0.1" id="boxL" placeholder="0"></div>'
        + '<div><label>Ширина, см</label><input type="number" step="0.1" id="boxW" placeholder="0"></div>'
        + '<div><label>Высота, см</label><input type="number" step="0.1" id="boxH" placeholder="0"></div>'
        + '</div><div style="margin-top:8px"><label>Объём коробки</label><input id="boxDimsVol" readonly value="—"></div>'
        + '<p class="hint">Плотность = вес коробки ÷ объём. Ниже порога и при заданном тарифе за м³ доставка считается по объёму.</p>';
      host.parentNode.insertBefore(row, host.nextSibling);
      ['boxL','boxW','boxH'].forEach(function(id){
        document.getElementById(id).addEventListener('input', function(){
          if (!currentBoxId) return;
          setBoxDims(currentBoxId, { l: elVal('boxL'), w: elVal('boxW'), h: elVal('boxH') });
          scheduleRecalc();
        });
      });
    }
    var d = boxDimsOf(currentBoxId);
    document.getElementById('boxL').value = d.l || '';
    document.getElementById('boxW').value = d.w || '';
    document.getElementById('boxH').value = d.h || '';
    var on = (typeof boxUI !== 'undefined') ? boxUI.showDims : !!(getCurrentBox() || {}).showDims;
    document.getElementById('boxDimsRow').classList.toggle('opt-hidden', !on);
  }

  function fixTracks(){
    document.querySelectorAll('.track-card').forEach(function(card){
      var acts = card.querySelector('.track-head-actions');
      var arrow = card.querySelector('.track-toggle');
      if (acts && arrow && !acts.contains(arrow)) acts.insertBefore(arrow, acts.firstChild);
      var head = card.querySelector('.track-toggle-head'); if (head) head.remove();
      if (arrow){
        arrow.title = 'Свернуть/развернуть информацию о треке';
        arrow.innerHTML = ic(card.classList.contains('collapsed') ? 'chev-r' : 'chev-d');
      }
      var dims = card.querySelector('.track-dims');
      if (dims){
        var t = { id: card.dataset.trackId,
          length: (card.querySelector('.trackLength') || {}).value,
          width: (card.querySelector('.trackWidth') || {}).value,
          height: (card.querySelector('.trackHeight') || {}).value };
        dims.classList.toggle('opt-hidden', !trackDimsOn(currentBoxId, t));
      }
    });
  }

  function initCurrency(){
    Object.keys(PAIR).forEach(function(id){
      var s = document.getElementById(id); if (!s) return;
      if (!s.dataset.prev) s.dataset.prev = s.value;
      s.addEventListener('pointerdown', function(){ s.dataset.prev = s.value; });
      s.addEventListener('focus', function(){ s.dataset.prev = s.value; });
    });
  }

  document.addEventListener('change', function(e){
    var s = e.target;
    if (s.id && PAIR[s.id]){
      var inp = document.getElementById(PAIR[s.id]); if (!inp) return;
      var r = getBoxRates(), oldC = s.dataset.prev || s.value, newC = s.value;
      var oR = rateOf(oldC, r), nR = rateOf(newC, r), v = parseFloat(inp.value) || 0;
      if (v && oR > 0 && nR > 0 && oldC !== newC){
        inp.value = money2(v * oR / nR);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      s.dataset.prev = newC;
      saveCurrentBox(); scheduleRecalc();
    }
    if (s.id === 'boxRateCNY' || s.id === 'boxRateUSDT' || s.id === 'boxRateUSD'){
      setTimeout(function(){ autoFillCargoDelivery(); saveCurrentBox(); scheduleRecalc(); initCurrency(); }, 0);
    }
    if (s.dataset && s.dataset.pdims !== undefined){
      var id = s.dataset.pdims;
      setTrackDims(currentBoxId, id, s.checked);
      var card = document.querySelector('.track-card[data-track-id="' + id + '"]');
      if (card){ var d = card.querySelector('.track-dims'); if (d) d.classList.toggle('opt-hidden', !s.checked); }
      scheduleRecalc();
    }
  });

  function wrap(name, after){
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function(){ var r = orig.apply(this, arguments); try { after.apply(this, arguments); } catch(e){} return r; };
  }

  ready(function(){
    scrollBtns(); homeTitle(); initCurrency();

    window.toggleTrack = function(btn){
      var card = btn.closest('.track-card'); if (!card) return;
      card.classList.toggle('collapsed');
      var a = card.querySelector('.track-head-actions .track-toggle');
      if (a) a.innerHTML = ic(card.classList.contains('collapsed') ? 'chev-r' : 'chev-d');
    };
    window.toggleDims = function(on){
      if (typeof boxUI !== 'undefined') boxUI.showDims = !!on;
      var row = document.getElementById('boxDimsRow'); if (row) row.classList.toggle('opt-hidden', !on);
      document.querySelectorAll('.track-card').forEach(function(card){
        var d = card.querySelector('.track-dims');
        if (d) d.classList.toggle('opt-hidden', !trackDimsOn(currentBoxId, { id: card.dataset.trackId,
          length: (card.querySelector('.trackLength') || {}).value,
          width: (card.querySelector('.trackWidth') || {}).value,
          height: (card.querySelector('.trackHeight') || {}).value }));
      });
      saveCurrentBox(); scheduleRecalc();
    };

    wrap('addTrack', function(){ fixTracks(); });
    wrap('openBox', function(){ boxHeader(); boxDimsRow(); fixTracks(); initCurrency(); scrollBtns(); homeTitle(); });
    wrap('recalc', function(){ fixTracks(); scrollBtns(); });
    wrap('trackMenu', function(btn){
      var card = btn.closest('.track-card'); if (!card) return;
      var dd = btn.parentElement.querySelector('.dropdown'); if (!dd) return;
      var id = card.dataset.trackId;
      var t = { id: id, length: (card.querySelector('.trackLength') || {}).value,
        width: (card.querySelector('.trackWidth') || {}).value, height: (card.querySelector('.trackHeight') || {}).value };
      var sep = document.createElement('div'); sep.className = 'dd-sep';
      var lab = document.createElement('label'); lab.className = 'ddi'; lab.style.cursor = 'pointer';
      lab.innerHTML = '<input type="checkbox" data-pdims="' + id + '"' + (trackDimsOn(currentBoxId, t) ? ' checked' : '') + '> ' + ic('box') + ' Габариты трека';
      dd.appendChild(sep); dd.appendChild(lab);
    });
    wrap('boxMenu', function(btn){
      var dd = btn.parentElement.querySelector('.dropdown'); if (!dd) return;
      dd.classList.remove('left');
      var lab = Array.from(dd.querySelectorAll('.ddi')).find(function(x){ return /Габариты/.test(x.textContent); });
      if (lab) lab.innerHTML = lab.innerHTML.replace('Габариты (Д×Ш×В)', 'Габариты коробки + плотность').replace('Габариты', 'Габариты коробки + плотность');
    });

    if (typeof currentBoxId !== 'undefined' && currentBoxId){ boxHeader(); boxDimsRow(); fixTracks(); }
  });
})();
