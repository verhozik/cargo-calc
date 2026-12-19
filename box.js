/* ===== box.js: коробки, треки, товары, меню, избранное, карго ===== */

// === УТИЛИТЫ БЕЗОПАСНОСТИ ===
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeImageUrl(url) {
  if (!url) return false;
  const s = String(url).trim().toLowerCase();
  return s.startsWith('data:image/') || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('blob:');
}

function safeOpenUrl(url) {
  if (!url) return;
  const s = String(url).trim().toLowerCase();
  if (s.startsWith('javascript:') || s.startsWith('vbscript:') || s.startsWith('data:text/html')) {
    console.warn('Blocked unsafe URL:', url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

// === КОНСТАНТЫ И БАЗОВЫЕ ФУНКЦИИ ===
let boxUI = { showDims:false, showCommission:false, infoCollapsed:false };

const BOX_FIELDS = ['boxName','boxStatus','boxDate','boxArrival','boxCargo','boxCellCode','boxTariff','boxRateCNY','boxRateUSDT','boxRateUSD','boxTotalWeight','boxTracksCount','boxCommission','boxDensityThreshold','boxTariffM3','boxTariffM3Cur','boxCargoTotal','boxCargoTotalCur','boxCargoDel','boxCargoDelCur','boxCargoPack','boxCargoPackCur','boxCargoIns','boxCargoInsCur','boxCargoTrans','boxCargoTransCur','boxCargoOther','boxCargoOtherCur','boxDeliveryTK','boxCurrencyTK','boxDeliveryExtra','boxCurrencyExtra'];

function gv(id){ const e=document.getElementById(id); return e?e.value:''; }
function sv(id,v){ const e=document.getElementById(id); if(e) e.value=(v===undefined||v===null)?'':v; }
function itemWeightTotal(i){ return parseFloat(i.weightTotal)||0; }

// === КОРОБКИ ===
function createNewBox() {
  const def = load(K.rates, {});
  const boxes = load(K.boxes, []);
  if (typeof isFreeTierLocked === 'function' && isFreeTierLocked() && boxes.length >= 1) {
    alert('На бесплатном тарифе доступна только 1 коробка. Оформите подписку (299₽/мес) для неограниченной работы.');
    return;
  }
  boxes.push({ id: Date.now(), name: 'Коробка ' + new Date().toLocaleDateString('ru-RU'), schema: SCHEMA,
    cargoId:null, cellCode:'', tariff:null, status:'paid', date:new Date().toISOString().slice(0,10), arrival:'',
    rateCNY:def.cny||'12.5', rateUSDT:def.usdt||'92.0', rateUSD:def.usd||'90.0',
    totalWeight:'', tracksCount:'', commission:'', densityThreshold:'', tariffM3:'', tariffM3Cur:'USD',
    cargoTotal:'', cargoTotalCur:'CNY', cargoDel:'', cargoDelCur:'CNY', cargoPack:'', cargoPackCur:'CNY',
    cargoIns:'', cargoInsCur:'CNY', cargoTrans:'', cargoTransCur:'CNY', cargoOther:'', cargoOtherCur:'CNY',
    deliveryTK:'', currencyTK:'CNY', deliveryExtra:'', currencyExtra:'CNY',
    showDims:false, showCommission:false, infoCollapsed:false, tracks:[] });
  save(K.boxes, boxes);
  openBox(boxes[boxes.length-1].id);
}

function openBox(id) {
  currentBoxId = id; save(K.currentBox, id);
  const box = load(K.boxes, []).find(b => b.id === id);
  if (!box) return;
  migrateBox(box);

  sv('boxName', box.name); sv('boxStatus', box.status||'paid'); sv('boxDate', box.date); sv('boxArrival', box.arrival);
  sv('boxCellCode', box.cellCode);
  sv('boxRateCNY', box.rateCNY); sv('boxRateUSDT', box.rateUSDT); sv('boxRateUSD', box.rateUSD);
  sv('boxTotalWeight', box.totalWeight); sv('boxTracksCount', box.tracksCount);
  sv('boxCommission', box.commission); sv('boxDensityThreshold', box.densityThreshold);
  sv('boxTariffM3', box.tariffM3); sv('boxTariffM3Cur', box.tariffM3Cur||'USD');
  sv('boxCargoTotal', box.cargoTotal); sv('boxCargoTotalCur', box.cargoTotalCur||'CNY');
  sv('boxCargoDel', box.cargoDel); sv('boxCargoDelCur', box.cargoDelCur||'CNY');
  sv('boxCargoPack', box.cargoPack); sv('boxCargoPackCur', box.cargoPackCur||'CNY');
  sv('boxCargoIns', box.cargoIns); sv('boxCargoInsCur', box.cargoInsCur||'CNY');
  sv('boxCargoTrans', box.cargoTrans); sv('boxCargoTransCur', box.cargoTransCur||'CNY');
  sv('boxCargoOther', box.cargoOther); sv('boxCargoOtherCur', box.cargoOtherCur||'CNY');
  sv('boxDeliveryTK', box.deliveryTK); sv('boxCurrencyTK', box.currencyTK||'CNY');
  sv('boxDeliveryExtra', box.deliveryExtra); sv('boxCurrencyExtra', box.currencyExtra||'CNY');

  const hasDims = (box.tracks||[]).some(t => (parseFloat(t.length)||0) || (parseFloat(t.width)||0) || (parseFloat(t.height)||0));
  boxUI.showDims = box.showDims !== undefined ? !!box.showDims : hasDims;
  boxUI.showCommission = box.showCommission !== undefined ? !!box.showCommission : !!(parseFloat(box.commission)||parseFloat(box.tariffM3));
  boxUI.infoCollapsed = !!box.infoCollapsed;

  document.getElementById('boxInfoWrap').classList.toggle('opt-hidden', boxUI.infoCollapsed);
  document.getElementById('boxCommissionCard').classList.toggle('opt-hidden', !boxUI.showCommission);
  document.getElementById('cargoSubWrap').classList.add('opt-hidden');

  const sel = document.getElementById('boxCargo');
  sel.innerHTML = '<option value="">— Не выбрано —</option>' + load(K.cargo, []).map(c => `<option value="${c.id}" ${c.id===box.cargoId?'selected':''}>${escapeHtml(c.name)}</option>`).join('');
  populateTariffSelect(box.cargoId, box.tariff);
  refreshCellCodes();

  document.getElementById('tracksList').innerHTML = '';
  document.getElementById('searchBox').value = '';
  if ((!box.tracks || !box.tracks.length) && box.items && box.items.length) {
    box.tracks = [{ id: Date.now(), trackCode:'Старый трек', weight:'', chinaDelivery:'', length:'', width:'', height:'', items: box.items }];
    delete box.items;
  }
  (box.tracks||[]).forEach(t => addTrack(t));
  if (!box.tracks || !box.tracks.length) addTrack();

  BOX_FIELDS.forEach(fid => {
    if (['boxTotalWeight','boxTariff','boxCargo'].includes(fid)) return;
    const el = document.getElementById(fid); if (!el) return;
    el.onchange = () => { saveCurrentBox(); scheduleRecalc(); };
    el.oninput = () => { saveCurrentBox(); scheduleRecalc(); };
  });

  switchMode('BoxEdit');
  recalc();
}

function saveCurrentBox() {
  if (!currentBoxId) return;
  try {
    const boxes = load(K.boxes, []);
    const idx = boxes.findIndex(b => b.id === currentBoxId);
    if (idx === -1) return;
    const tracks = [];
    document.querySelectorAll('.track-card').forEach(trackEl => {
      const items = [];
      trackEl.querySelectorAll('.item-card').forEach(row => {
        try { items.push(collectItemData(row)); } catch(e) { console.error('collectItemData error:', e); }
      });
      tracks.push({
        id: trackEl.dataset.trackId,
        trackCode: trackEl.querySelector('.trackCode')?.value || '',
        weight: trackEl.querySelector('.trackWeight')?.value || '',
        chinaDelivery: trackEl.querySelector('.trackChinaDelivery')?.value || '',
        length: trackEl.querySelector('.trackLength')?.value || '',
        width: trackEl.querySelector('.trackWidth')?.value || '',
        height: trackEl.querySelector('.trackHeight')?.value || '',
        minimized: trackEl.classList.contains('minimized'),
        items
      });
    });
    boxes[idx] = { ...boxes[idx], schema: SCHEMA,
      name: gv('boxName'), cargoId: parseInt(gv('boxCargo'))||null, cellCode: gv('boxCellCode'), tariff: getSelectedTariff(),
      status: gv('boxStatus'), date: gv('boxDate'), arrival: gv('boxArrival'),
      rateCNY: gv('boxRateCNY'), rateUSDT: gv('boxRateUSDT'), rateUSD: gv('boxRateUSD'),
      totalWeight: gv('boxTotalWeight'), tracksCount: gv('boxTracksCount'),
      commission: gv('boxCommission'), densityThreshold: gv('boxDensityThreshold'), tariffM3: gv('boxTariffM3'), tariffM3Cur: gv('boxTariffM3Cur'),
      cargoTotal: gv('boxCargoTotal'), cargoTotalCur: gv('boxCargoTotalCur'),
      cargoDel: gv('boxCargoDel'), cargoDelCur: gv('boxCargoDelCur'),
      cargoPack: gv('boxCargoPack'), cargoPackCur: gv('boxCargoPackCur'),
      cargoIns: gv('boxCargoIns'), cargoInsCur: gv('boxCargoInsCur'),
      cargoTrans: gv('boxCargoTrans'), cargoTransCur: gv('boxCargoTransCur'),
      cargoOther: gv('boxCargoOther'), cargoOtherCur: gv('boxCargoOtherCur'),
      deliveryTK: gv('boxDeliveryTK'), currencyTK: gv('boxCurrencyTK'),
      deliveryExtra: gv('boxDeliveryExtra'), currencyExtra: gv('boxCurrencyExtra'),
      showDims: boxUI.showDims, showCommission: boxUI.showCommission, infoCollapsed: boxUI.infoCollapsed,
      tracks
    };
    save(K.boxes, boxes);
  } catch(e) {
    console.error('saveCurrentBox error:', e);
    if (typeof showFatal === 'function') showFatal('Ошибка сохранения коробки: ' + e.message);
  }
}

function backToBoxes(){ saveCurrentBox(); currentBoxId=null; switchMode('boxes'); }
function deleteCurrentBox(){ if(!confirm('Удалить коробку со всеми треками и товарами?')) return; save(K.boxes, load(K.boxes,[]).filter(b=>b.id!==currentBoxId)); currentBoxId=null; switchMode('boxes'); }
function copyCurrentBox(){
  if (typeof isFreeTierLocked === 'function' && isFreeTierLocked()) { alert('Копирование коробок доступно в подписке (299₽/мес).'); return; }
  saveCurrentBox();
  const boxes = load(K.boxes, []);
  const src = boxes.find(b => b.id === currentBoxId); if(!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = Date.now(); copy.name = (src.name||'Коробка') + ' (копия)';
  (copy.tracks||[]).forEach((t,i) => { 
    t.id = Date.now() + '-' + i + '-' + Math.random().toString(36).substr(2, 5); 
    (t.items||[]).forEach(it => delete it.id); 
  });
  boxes.push(copy); save(K.boxes, boxes);
  openBox(copy.id);
  alert('✅ Копия коробки создана.');
}

// === МЕНЮ КОРОБКИ ===
function boxMenu(btn){
  const dd = btn.parentElement.querySelector('.dropdown');
  const wasOpen = dd.classList.contains('open');
  closeAllMenus();
  if (wasOpen) return;
  dd.innerHTML = `
    <button class="dd-item" onclick="boxAct('info',this)">${ic(boxUI.infoCollapsed?'chev-d':'chev-u')} ${boxUI.infoCollapsed?'Развернуть информацию':'Свернуть информацию'}</button>
    <label class="dd-item" style="cursor:pointer;"><input type="checkbox" ${boxUI.showDims?'checked':''} onchange="toggleDims(this.checked)" style="width:auto;margin:0;"> ${ic('scale')} Габариты (Д×Ш×В)</label>
    <label class="dd-item" style="cursor:pointer;"><input type="checkbox" ${boxUI.showCommission?'checked':''} onchange="toggleCommissionCard(this.checked)" style="width:auto;margin:0;"> ${ic('percent')} Комиссия и объёмный тариф</label>
    <div class="dd-sep"></div>
    <button class="dd-item" onclick="boxAct('copy',this)">${ic('copy')} Копировать коробку</button>
    <button class="dd-item danger" onclick="boxAct('del',this)">${ic('trash')} Удалить коробку</button>`;
  dd.classList.add('open');
}
function boxAct(action){
  closeAllMenus();
  if (action==='info') toggleBoxInfo();
  if (action==='copy') copyCurrentBox();
  if (action==='del') deleteCurrentBox();
}
function toggleBoxInfo(){
  boxUI.infoCollapsed = !boxUI.infoCollapsed;
  document.getElementById('boxInfoWrap').classList.toggle('opt-hidden', boxUI.infoCollapsed);
  saveCurrentBox();
}
function toggleDims(on){
  boxUI.showDims = !!on;
  document.querySelectorAll('.track-dims').forEach(el => el.classList.toggle('opt-hidden', !boxUI.showDims));
  saveCurrentBox(); scheduleRecalc();
}
function toggleCommissionCard(on){
  boxUI.showCommission = !!on;
  document.getElementById('boxCommissionCard').classList.toggle('opt-hidden', !boxUI.showCommission);
  saveCurrentBox(); scheduleRecalc();
}
function toggleCargoSub(){
  const w = document.getElementById('cargoSubWrap');
  w.classList.toggle('opt-hidden');
}

// === АВТОПОДСТАНОВКА ДОСТАВКИ ===
function autoFillCargoDelivery(){
  const w = parseFloat(gv('boxTotalWeight'))||0;
  const t = getSelectedTariff();
  if (w>0 && t && t.amount>0){
    sv('boxCargoDel', money2(w*t.amount));
    sv('boxCargoDelCur', t.currency||'CNY');
    document.getElementById('cargoSubWrap').classList.remove('opt-hidden');
  }
}
function onBoxWeightChange(){ autoFillCargoDelivery(); saveCurrentBox(); scheduleRecalc(); }
function onBoxTariffChange(){ autoFillCargoDelivery(); saveCurrentBox(); scheduleRecalc(); }
function onBoxCargoChange(){ populateTariffSelect(gv('boxCargo'), null); refreshCellCodes(); autoFillCargoDelivery(); saveCurrentBox(); scheduleRecalc(); }

function refreshCellCodes(){
  const cargoId = parseInt(gv('boxCargo'));
  const cargo = isNaN(cargoId) ? null : load(K.cargo, []).find(c => c.id === cargoId);
  let dl = document.getElementById('cellCodeList');
  if (!dl){ dl = document.createElement('datalist'); dl.id='cellCodeList'; document.body.appendChild(dl); }
  const cells = cargo ? (cargo.cells||[]) : [];
  dl.innerHTML = cells.map(c => `<option value="${escapeHtml(c.text||'')}"></option>`).join('');
  const inp = document.getElementById('boxCellCode');
  if (inp) inp.setAttribute('list','cellCodeList');
}

function populateTariffSelect(cargoId, selectedTariff){
  const sel = document.getElementById('boxTariff');
  const cid = parseInt(cargoId);
  const cargo = isNaN(cid) ? null : load(K.cargo, []).find(c => c.id === cid);
  sel.innerHTML = '<option value="">— Не выбран —</option>';
  if (cargo && cargo.tariffs) cargo.tariffs.forEach((t, idx) => {
    sel.innerHTML += `<option value="${idx}" ${selectedTariff && selectedTariff.name===t.name ? 'selected':''}>${escapeHtml(t.name)} — ${formatNum(t.amount)} ${tariffSym(t.currency)}/кг</option>`;
  });
}
function getSelectedTariff(){
  const sel = document.getElementById('boxTariff');
  const cargoId = parseInt(gv('boxCargo'));
  const cargo = isNaN(cargoId) ? null : load(K.cargo, []).find(c => c.id === cargoId);
  if (!cargo || !cargo.tariffs || !sel || sel.value === '') return null;
  return cargo.tariffs[parseInt(sel.value)] || null;
}

// === ТРЕКИ ===
function toggleTrack(btn){
  const card = btn.closest('.track-card');
  card.classList.toggle('collapsed');
  const hb = card.querySelector('.track-toggle-head');
  if (hb) hb.style.display = card.classList.contains('collapsed') ? 'inline-flex' : 'none';
}
function minimizeTrack(btn){
  const card = btn.closest('.track-card');
  card.classList.toggle('minimized');
  const isMin = card.classList.contains('minimized');
  btn.innerHTML = isMin ? `${ic('chev-d')} Развернуть трек полностью` : `${ic('chev-u')} Свернуть трек`;
  setTimeout(() => card.scrollIntoView({behavior:'smooth', block:'nearest'}), 40);
}
function updateTrackTitle(input){
  const card = input.closest('.track-card');
  const t = card.querySelector('.track-title-text');
  const code = input.value.trim();
  t.innerHTML = `${ic('box')} <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(code || 'Трек (упаковка)')}</span>`;
}

function addTrack(savedData){
  const list = document.getElementById('tracksList');
  const track = document.createElement('div');
  track.className = 'track-card';
  const d = savedData || {};
  track.dataset.trackId = d.id || (Date.now() + '-' + Math.random().toString(36).substr(2, 9));
  track.innerHTML = `
    <div class="track-head">
      <div class="track-title">
        <button class="track-toggle" onclick="toggleTrack(this)">${ic('chev-d')}</button>
        <span class="track-title-text">${ic('box')} <span>Трек (упаковка)</span></span>
      </div>
      <div class="track-head-actions">
        <button class="btn-secondary btn-tiny track-toggle-head" style="display:none;" onclick="toggleTrack(this)">${ic('chev-r')} Инфо</button>
        <div class="dd-wrap"><button class="dot-btn" onclick="trackMenu(this)">⋮</button><div class="dropdown"></div></div>
      </div>
    </div>
    <div class="track-warn" style="display:none;"></div>
    <div class="track-fields">
      <label>${ic('hash')} Номер трека <span style="font-size:10px;color:var(--text3);">(необязательно)</span></label>
      <input type="text" class="trackCode" placeholder="Например: SF1234567890" value="${escapeHtml(d.trackCode || '')}">
      <div class="track-fields-grid">
        <div><label>${ic('scale')} Вес упаковки (кг)</label><input type="number" class="trackWeight" placeholder="0.00" step="0.01" value="${escapeHtml(d.weight || '')}"></div>
      </div>
      <div class="track-dims ${boxUI.showDims ? '' : 'opt-hidden'}">
        <div class="track-fields-grid" style="margin-top:8px;">
          <div><label>Длина (см)</label><input type="number" class="trackLength" placeholder="0" step="0.1" value="${escapeHtml(d.length || '')}"></div>
          <div><label>Ширина (см)</label><input type="number" class="trackWidth" placeholder="0" step="0.1" value="${escapeHtml(d.width || '')}"></div>
        </div>
        <div class="track-fields-grid" style="margin-top:8px;">
          <div><label>Высота (см)</label><input type="number" class="trackHeight" placeholder="0" step="0.1" value="${escapeHtml(d.height || '')}"></div>
        </div>
        <p class="field-hint">Объём считается автоматически и участвует в расчёте по плотности.</p>
      </div>
      <div class="track-china-delivery">
        <label>${ic('truck2')} Доставка по Китаю</label>
        <div class="currency-field"><input type="number" class="trackChinaDelivery" placeholder="0.00" step="0.01" value="${escapeHtml(d.chinaDelivery || '')}"><span class="cur-sym">¥</span></div>
        <p class="field-hint">Делится между товарами трека: с весом — по весу, остаток — без веса поровну.</p>
      </div>
      <div style="display:flex; justify-content:flex-end; margin-top:4px;">
        <button class="btn-secondary btn-tiny" onclick="toggleTrack(this.closest('.track-card'))">${ic('chev-u')} Скрыть инфо трека</button>
      </div>
    </div>
    <div class="track-items">
      <div class="track-items-head">${ic('bag')} Товары внутри этого трека</div>
      <div class="track-items-list"></div>
      <div class="track-items-actions">
        <button class="btn-secondary btn-small" onclick="addItem(this.closest('.track-card'))">${ic('plus')} Добавить товар</button>
      </div>
    </div>
    <button class="btn-secondary btn-small track-minimize" onclick="minimizeTrack(this)">${ic('chev-u')} Свернуть трек</button>
  `;
  list.appendChild(track);
  (d.items || []).forEach(item => addItem(track, item));
  track.querySelectorAll('input, select').forEach(inp => {
    inp.addEventListener('input', () => { saveCurrentBox(); scheduleRecalc(); });
    inp.addEventListener('change', () => { saveCurrentBox(); scheduleRecalc(); });
  });
  const codeInput = track.querySelector('.trackCode');
  codeInput.addEventListener('input', () => updateTrackTitle(codeInput));
  updateTrackTitle(codeInput);
  if (d.minimized){ track.classList.add('minimized'); track.querySelector('.track-minimize').innerHTML = `${ic('chev-d')} Развернуть трек полностью`; }
  scheduleRecalc();
}

function deleteTrack(btn){ if(!confirm('Удалить трек и все товары?')) return; btn.closest('.track-card').remove(); saveCurrentBox(); scheduleRecalc(); }
function duplicateTrack(card){
  const items = [];
  card.querySelectorAll('.item-card').forEach(row => items.push(collectItemData(row)));
  const orig = card.querySelector('.trackCode')?.value || '';
  addTrack({ trackCode: orig ? orig+' (копия)' : '', weight: card.querySelector('.trackWeight')?.value || '',
    chinaDelivery: card.querySelector('.trackChinaDelivery')?.value || '', length: card.querySelector('.trackLength')?.value || '',
    width: card.querySelector('.trackWidth')?.value || '', height: card.querySelector('.trackHeight')?.value || '', items });
  saveCurrentBox();
}

function collectItemData(row){
  const photos = []; 
  row.querySelectorAll('.photo-thumb img').forEach(img => {
    if (isSafeImageUrl(img.src)) photos.push(img.src);
  });
  return { 
    name: row.querySelector('.itemName')?.value || '', 
    marketplaceUrl: row.querySelector('.itemMarketplace')?.value || '',
    priceCNY: row.querySelector('.itemPriceCNY')?.value || '', 
    priceRUB: row.querySelector('.itemPriceRUB')?.value || '',
    qty: row.querySelector('.itemQty')?.value || '', 
    weightTotal: row.querySelector('.itemWeightTotal')?.value || '',
    customRate: row.querySelector('.itemCustomRate')?.value || '', 
    targetPrice: row.querySelector('.itemTargetPrice')?.value || '',
    note: row.querySelector('.itemNote')?.value || '', 
    defect: row.classList.contains('defect'), 
    photos 
  };
}

function photoThumbHTML(p){
  if (!isSafeImageUrl(p)) return '';
  return `<div class="photo-thumb"><img src="${escapeHtml(p)}" onclick="openPhotoFromThumb(this)"><div class="del-photo" onclick="removePhoto(this)">${ic('x')}</div><button class="mv-left" onclick="photoShift(this,-1)">${ic('chev-r')}</button><button class="mv-right" onclick="photoShift(this,1)">${ic('chev-r')}</button></div>`;
}

function addItem(trackEl, savedData){
  const list = trackEl.querySelector('.track-items-list');
  const row = document.createElement('div');
  row.className = 'item-card';
  const d = savedData || {};
  const photos = (d.photos || []).filter(isSafeImageUrl);
  const mp = detectMarketplace(d.marketplaceUrl);
  let wTotal = d.weightTotal;
  if ((wTotal === undefined || wTotal === '') && d.weight !== undefined) wTotal = smart((parseFloat(d.weight)||0)*(parseInt(d.qty)||1));
  if (d.defect) row.classList.add('defect');
  const qtyVal = parseInt(d.qty || 1);
  row.innerHTML = `
    <div class="item-top" style="display:flex; align-items:center; gap:6px; justify-content:space-between;">
      <span class="defect-badge">${ic('alert')} Брак / не пришло</span>
      <div class="dd-wrap"><button class="dot-btn" onclick="itemMenu(this)">⋮</button><div class="dropdown"></div></div>
    </div>
    <div class="photos-gallery">
      ${photos.map(photoThumbHTML).join('')}
      <div class="add-camera-btn" onclick="this.nextElementSibling.click()" title="Сфотографировать">${ic('camera')}</div>
      <input type="file" accept="image/*" capture="environment" style="display:none" class="cam-input" onchange="handlePhotoSelect(this)">
      <div class="add-photo-btn" onclick="this.nextElementSibling.click()" title="Из галереи">${ic('image')}</div>
      <input type="file" accept="image/*" multiple style="display:none" class="photo-input" onchange="handlePhotoSelect(this)">
    </div>
    <input type="text" placeholder="Название товара" class="itemName" value="${escapeHtml(d.name || '')}" style="margin-bottom:7px;">
    <div class="item-details">
      <div class="price-row">
        <div class="currency-field" style="flex:1;"><input type="number" class="itemPriceCNY" step="0.01" value="${escapeHtml(d.priceCNY || '')}" oninput="onTotalCNY(this)" placeholder="0.00"><span class="cur-sym">¥</span></div>
        <span style="color:var(--text3); font-size:12px;">⇄</span>
        <div class="currency-field" style="flex:1;"><input type="number" class="itemPriceRUB" step="0.01" value="${escapeHtml(d.priceRUB || '')}" oninput="onTotalRUB(this)" placeholder="0.00"><span class="cur-sym">₽</span></div>
      </div>
      <div class="currency-field" style="margin-bottom:7px;">
        <input type="number" class="itemWeightTotal" step="0.001" value="${escapeHtml(wTotal || '')}" oninput="onWeightTotal(this)" placeholder="0.00">
        <span class="cur-sym small">кг всего</span>
      </div>
      <p class="field-hint">Цена и вес — общие за всё количество товара.</p>
      <div class="qty-row"><label>${ic('hash')} Общее кол-во, шт</label><input type="number" class="itemQty" step="1" value="${escapeHtml(d.qty || 1)}" min="1" oninput="onQtyChange(this)"></div>
      <div class="derived-row ${qtyVal > 1 ? '' : 'opt-hidden'}">
        <label>${ic('info')} За 1 штуку (считается само, можно править)</label>
        <div class="price-row">
          <div class="currency-field" style="flex:1;"><input type="number" class="itemPricePerCNY" step="0.01" oninput="onPerCNY(this)" placeholder="0.00"><span class="cur-sym small">¥/шт</span></div>
          <span style="color:var(--text3); font-size:12px;">⇄</span>
          <div class="currency-field" style="flex:1;"><input type="number" class="itemPricePerRUB" step="0.01" oninput="onPerRUB(this)" placeholder="0.00"><span class="cur-sym small">₽/шт</span></div>
        </div>
        <div class="price-row" style="margin-bottom:0;">
          <div class="currency-field" style="flex:1;"><input type="number" class="itemWeightPer" step="0.0001" oninput="onWeightPer(this)" placeholder="0.00"><span class="cur-sym small">кг/шт</span></div>
          <div class="currency-field" style="flex:1;"><input type="text" class="itemCostPer" readonly placeholder="—"><span class="cur-sym small">₽/шт с дост.</span></div>
        </div>
      </div>
      <div class="mp-row">
        <div class="mp-icon" style="background:${mp?mp.color:'#9B9689'}; display:${mp?'flex':'none'};">${mp?mp.letter:''}</div>
        <input type="url" class="itemMarketplace" placeholder="Ссылка на маркетплейс…" value="${escapeHtml(d.marketplaceUrl || '')}" oninput="updateMpIcon(this); updateLinkButton(this)">
        <div class="mp-link-actions">
          ${d.marketplaceUrl ? `<button class="btn-info btn-tiny link-open-btn" data-url="${escapeHtml(d.marketplaceUrl)}" onclick="safeOpenUrl(this.dataset.url)">${ic('ext')}</button>` : ''}
          <button class="btn-danger btn-tiny" onclick="clearMarketplace(this)" title="Очистить">${ic('x')}</button>
        </div>
      </div>
      <div class="custom-rate-row ${d.customRate ? '' : 'opt-hidden'}"><label>${ic('refresh')} Свой курс ¥</label><input type="number" class="itemCustomRate" step="0.01" value="${escapeHtml(d.customRate || '')}" placeholder="из коробки" oninput="onCustomRateChange(this)"></div>
      <div class="margin-row"><label>${ic('trend')} Продажа за 1 шт</label><div class="currency-field" style="flex:1;"><input type="number" class="itemTargetPrice" step="0.01" value="${escapeHtml(d.targetPrice || '')}" placeholder="—"><span class="cur-sym">₽</span></div></div>
      <div class="note-row ${d.note ? '' : 'opt-hidden'}"><textarea placeholder="Заметки…" class="itemNote">${escapeHtml(d.note || '')}</textarea></div>
    </div>
    <div class="item-live"></div>
  `;
  list.appendChild(row);
  syncPerFromTotal(row);
  row.querySelectorAll('input, textarea, select').forEach(inp => {
    if (['itemPriceCNY','itemPriceRUB','itemPricePerCNY','itemPricePerRUB','itemWeightTotal','itemWeightPer','itemQty','itemCustomRate'].some(c => inp.classList.contains(c))) return;
    inp.addEventListener('input', () => { saveCurrentBox(); scheduleRecalc(); });
    inp.addEventListener('change', () => { saveCurrentBox(); scheduleRecalc(); });
  });
  scheduleRecalc();
}

// === МЕНЮ ТОВАРА ===
function itemMenu(btn){
  const dd = btn.parentElement.querySelector('.dropdown');
  const wasOpen = dd.classList.contains('open');
  closeAllMenus();
  if (wasOpen) return;
  const card = btn.closest('.item-card');
  const isDefect = card.classList.contains('defect');
  const hasRate = !card.querySelector('.custom-rate-row').classList.contains('opt-hidden');
  const hasNote = !card.querySelector('.note-row').classList.contains('opt-hidden');
  dd.innerHTML = `
    <button class="dd-item" onclick="itemAct('fav',this)">${ic('star')} В избранное</button>
    <button class="dd-item" onclick="itemAct('favpick',this)">${ic('down')} Добавить из избранного</button>
    <button class="dd-item" onclick="itemAct('move',this)">${ic('move')} Перенести в другой трек</button>
    <button class="dd-item" onclick="itemAct('copy',this)">${ic('copy')} Копировать</button>
    <div class="dd-sep"></div>
    <button class="dd-item ${isDefect?'danger':''}" onclick="itemAct('defect',this)">${ic(isDefect?'check':'alert')} ${isDefect?'Убрать брак':'Брак / не пришло'}</button>
    <button class="dd-item" onclick="itemAct('rate',this)">${ic('refresh')} ${hasRate?'Скрыть свой курс':'Свой курс'}</button>
    <button class="dd-item" onclick="itemAct('note',this)">${ic('clip')} ${hasNote?'Скрыть заметку':'Заметка'}</button>
    <div class="dd-sep"></div>
    <button class="dd-item danger" onclick="itemAct('del',this)">${ic('trash')} Удалить товар</button>`;
  dd.classList.add('open');
}
function itemAct(action, el){
  const card = el.closest('.item-card');
  closeAllMenus();
  if (action==='fav') addToFavorites(card);
  if (action==='favpick') showFavorites(card.closest('.track-card'));
  if (action==='move') moveItem(card);
  if (action==='copy') duplicateItem(card);
  if (action==='defect'){ card.classList.toggle('defect'); saveCurrentBox(); scheduleRecalc(); }
  if (action==='rate'){ const r=card.querySelector('.custom-rate-row'); r.classList.toggle('opt-hidden'); if(!r.classList.contains('opt-hidden')) r.querySelector('input').focus(); }
  if (action==='note'){ const n=card.querySelector('.note-row'); n.classList.toggle('opt-hidden'); if(!n.classList.contains('opt-hidden')) n.querySelector('textarea').focus(); }
  if (action==='del'){ if(!confirm('Удалить товар?')) return; card.remove(); saveCurrentBox(); scheduleRecalc(); }
}

function trackMenu(btn){
  const dd = btn.parentElement.querySelector('.dropdown');
  const wasOpen = dd.classList.contains('open');
  closeAllMenus();
  if (wasOpen) return;
  dd.innerHTML = `
    <button class="dd-item" onclick="trackAct('copy',this)">${ic('copy')} Копировать трек</button>
    <button class="dd-item" onclick="trackAct('movebox',this)">${ic('box')} Перенести в другую коробку</button>
    <button class="dd-item" onclick="trackAct('info',this)">${ic('chev-d')} Свернуть/развернуть инфо трека</button>
    <button class="dd-item" onclick="trackAct('min',this)">${ic('chev-u')} Свернуть/развернуть трек полностью</button>
    <button class="dd-item" onclick="trackAct('additem',this)">${ic('plus')} Добавить товар</button>
    <button class="dd-item" onclick="trackAct('fav',this)">${ic('star')} Избранное</button>
    <div class="dd-sep"></div>
    <button class="dd-item danger" onclick="trackAct('del',this)">${ic('trash')} Удалить трек</button>`;
  dd.classList.add('open');
}
function trackAct(action, el){
  const card = el.closest('.track-card');
  closeAllMenus();
  if (action==='copy') duplicateTrack(card);
  if (action==='movebox') showBoxMoveModal(card);
  if (action==='info') toggleTrack(card.querySelector('.track-toggle'));
  if (action==='min') minimizeTrack(card.querySelector('.track-minimize'));
  if (action==='additem') addItem(card);
  if (action==='fav') showFavorites(card);
  if (action==='del'){ if(!confirm('Удалить трек и все товары?')) return; card.remove(); saveCurrentBox(); scheduleRecalc(); }
}

function showBoxMoveModal(card){
  window._moveTrackCard = card;
  const boxes = load(K.boxes, []);
  let html = `<div class="modal-head"><h2>${ic('box')} Перенести трек</h2><button class="modal-close" onclick="closeBoxMoveModal()">${ic('x')}</button></div><p style="font-size:13px;color:var(--text2);margin-bottom:10px;">В какую коробку перенести трек «${escapeHtml(card.querySelector('.trackCode')?.value || 'без номера')}»?</p>`;
  let has = false;
  boxes.forEach(b => {
    if (b.id === currentBoxId) return;
    has = true;
    html += `<button class="btn-secondary" style="margin-bottom:8px;" onclick="doBoxMove(${b.id})">${ic('box')} ${escapeHtml(b.name || 'Без названия')}</button>`;
  });
  if (!has) html += `<p style="color:var(--text3);text-align:center;padding:12px 0;">Нет других коробок.</p>`;
  document.getElementById('boxMoveContent').innerHTML = html;
  document.getElementById('boxMoveModal').classList.add('active');
}
function closeBoxMoveModal(){ document.getElementById('boxMoveModal').classList.remove('active'); window._moveTrackCard=null; }
function doBoxMove(targetId){
  const card = window._moveTrackCard; if(!card) return;
  const items = [];
  card.querySelectorAll('.item-card').forEach(row => items.push(collectItemData(row)));
  const trackData = { 
    id: card.dataset.trackId, 
    trackCode: card.querySelector('.trackCode')?.value || '',
    weight: card.querySelector('.trackWeight')?.value || '', 
    chinaDelivery: card.querySelector('.trackChinaDelivery')?.value || '',
    length: card.querySelector('.trackLength')?.value || '', 
    width: card.querySelector('.trackWidth')?.value || '', 
    height: card.querySelector('.trackHeight')?.value || '',
    minimized: card.classList.contains('minimized'), 
    items 
  };
  card.remove(); saveCurrentBox();
  const boxes = load(K.boxes, []);
  const tb = boxes.find(b => b.id === targetId);
  if (tb){ tb.tracks = tb.tracks||[]; tb.tracks.push(trackData); save(K.boxes, boxes); }
  closeBoxMoveModal(); scheduleRecalc();
  alert('✅ Трек перенесён в коробку «' + (tb ? tb.name : '') + '»');
}

// === ИЗБРАННОЕ ===
function addToFavorites(card){
  const item = collectItemData(card);
  if (!item.name){ alert('Введи название товара!'); return; }
  const fav = load(K.favorites, []);
  if (fav.find(f => f.name === item.name && f.priceCNY === item.priceCNY)){ alert('Уже в избранном!'); return; }
  item.id = Date.now();
  fav.push(item); save(K.favorites, fav);
  alert('✅ Добавлено в избранное');
}
function showFavorites(trackEl){
  window._favTargetTrack = trackEl;
  const fav = load(K.favorites, []);
  let html = `<div class="modal-head"><h2>${ic('star')} Избранные товары</h2><button class="modal-close" onclick="closeFavoritesModal()">${ic('x')}</button></div>`;
  html += fav.length ? fav.map(f => {
    const photo = f.photos && f.photos[0] && isSafeImageUrl(f.photos[0]) ? `<img src="${escapeHtml(f.photos[0])}">` : '';
    return `<div class="fav-item">${photo}<div class="fav-item-info"><div class="fav-item-name">${escapeHtml(f.name)}</div><div class="fav-item-meta">${f.priceCNY?escapeHtml(f.priceCNY)+' ¥ (общая)':''} ${f.qty?'· '+escapeHtml(f.qty)+' шт':''} ${f.weightTotal?'· '+escapeHtml(f.weightTotal)+' кг общ':''}</div></div><div class="fav-item-actions"><button class="btn-secondary btn-tiny" onclick="addFromFavorites(${f.id})" title="Добавить в трек">${ic('plus')}</button><button class="btn-danger btn-tiny" onclick="removeFromFavorites(${f.id})" title="Удалить">${ic('trash')}</button></div></div>`;
  }).join('') : `<p style="color:var(--text3);text-align:center;padding:12px 0;">Избранное пусто. Меню товара «⋮» → «В избранное».</p>`;
  document.getElementById('favoritesModalContent').innerHTML = html;
  document.getElementById('favoritesModal').classList.add('active');
}
function addFromFavorites(id){ const f=load(K.favorites,[]).find(x=>x.id===id); if(!f||!window._favTargetTrack) return; addItem(window._favTargetTrack, f); saveCurrentBox(); closeFavoritesModal(); }
function removeFromFavorites(id){ if(!confirm('Удалить из избранного?')) return; save(K.favorites, load(K.favorites,[]).filter(f=>f.id!==id)); showFavorites(window._favTargetTrack); }
function closeFavoritesModal(){ document.getElementById('favoritesModal').classList.remove('active'); }

function moveItem(card){
  window._moveItemCard = card;
  const cur = card.closest('.track-card').dataset.trackId;
  let html = `<div class="modal-head"><h2>${ic('move')} Переместить товар</h2><button class="modal-close" onclick="closeMoveModal()">${ic('x')}</button></div>`;
  let has = false;
  document.querySelectorAll('.track-card').forEach((t, idx) => {
    if (t.dataset.trackId == cur) return;
    has = true;
    html += `<button class="btn-secondary" style="margin-bottom:8px;" onclick="doMoveItem('${escapeHtml(t.dataset.trackId)}')">${ic('box')} ${escapeHtml(t.querySelector('.trackCode')?.value || 'Трек '+(idx+1))}</button>`;
  });
  if (!has) html += `<p style="color:var(--text3);text-align:center;padding:12px 0;">Нет других треков.</p>`;
  document.getElementById('moveModalContent').innerHTML = html;
  document.getElementById('moveModal').classList.add('active');
}
function doMoveItem(id){ 
  const card=window._moveItemCard; 
  if(!card) return; 
  const t=document.querySelector(`.track-card[data-track-id="${CSS.escape(id)}"]`); 
  if(!t) return; 
  t.querySelector('.track-items-list').appendChild(card); 
  saveCurrentBox(); 
  closeMoveModal(); 
  scheduleRecalc(); 
}
function closeMoveModal(){ document.getElementById('moveModal').classList.remove('active'); window._moveItemCard=null; }

// === ФОТО ===
function handlePhotoSelect(input){
  const gallery = input.closest('.photos-gallery');
  const anchor = gallery.querySelector('.add-camera-btn');
  Array.from(input.files).forEach(file => compressImage(file, c => {
    const wrap = document.createElement('div');
    wrap.innerHTML = photoThumbHTML(c);
    gallery.insertBefore(wrap.firstChild, anchor);
    saveCurrentBox();
  }));
  input.value = '';
}
function removePhoto(b){ b.parentElement.remove(); saveCurrentBox(); scheduleRecalc(); }
function photoShift(btn, dir){
  const th = btn.closest('.photo-thumb');
  const gallery = th.parentElement;
  const thumbs = Array.from(gallery.querySelectorAll('.photo-thumb'));
  const i = thumbs.indexOf(th), j = i + dir;
  if (j < 0 || j >= thumbs.length) return;
  if (dir > 0) gallery.insertBefore(th, thumbs[j].nextSibling);
  else gallery.insertBefore(th, thumbs[j]);
  saveCurrentBox();
}
function clearMarketplace(btn){ const row=btn.closest('.mp-row'); const inp=row.querySelector('input'); inp.value=''; updateMpIcon(inp); updateLinkButton(inp); saveCurrentBox(); }
function duplicateItem(card){ addItem(card.closest('.track-card'), Object.assign(collectItemData(card), { name: (card.querySelector('.itemName')?.value || '')+' (копия)' })); saveCurrentBox(); }

function filterItems(){
  const q = (document.getElementById('searchBox').value||'').toLowerCase();
  document.querySelectorAll('.item-card').forEach(card => {
    const n = (card.querySelector('.itemName')?.value || '').toLowerCase();
    const note = (card.querySelector('.itemNote')?.value || '').toLowerCase();
    const tc = (card.closest('.track-card')?.querySelector('.trackCode')?.value || '').toLowerCase();
    card.style.display = (!q || n.includes(q) || note.includes(q) || tc.includes(q)) ? '' : 'none';
  });
  document.querySelectorAll('.track-card').forEach(t => { t.style.display = (!q || t.querySelectorAll('.item-card:not([style*="display: none"])').length) ? '' : 'none'; });
}

function showMassRateModal(){ document.getElementById('massRateModal').classList.add('active'); }
function closeMassRateModal(){ document.getElementById('massRateModal').classList.remove('active'); }
function applyMassRate(){
  const mode = document.querySelector('input[name="massRateMode"]:checked')?.value;
  const rates = getBoxRates();
  if (!rates.cny){ alert('Заполни курс юаня коробки!'); return; }
  if (!confirm(`Пересчитать общие цены по курсу ¥ = ${rates.cny} ₽?`)) return;
  let n = 0;
  document.querySelectorAll('.item-card').forEach(card => {
    const crf = card.querySelector('.itemCustomRate');
    const cr = crf ? parseFloat(crf.value) : 0;
    const cny = parseFloat(card.querySelector('.itemPriceCNY')?.value)||0;
    const rub = parseFloat(card.querySelector('.itemPriceRUB')?.value)||0;
    let up = false;
    if (mode==='all'){ up=true; if(crf) crf.value=''; }
    else if (mode==='custom' && cr){ up=true; if(crf) crf.value=''; }
    else if (mode==='no-custom' && !cr) up=true;
    if (up){ 
      if(cny>0) {
        const rubInput = card.querySelector('.itemPriceRUB');
        if(rubInput) rubInput.value=money2(cny*rates.cny);
      } else if(rub>0) {
        const cnyInput = card.querySelector('.itemPriceCNY');
        if(cnyInput) cnyInput.value=money2(rub/rates.cny);
      }
      n++; 
    }
    syncPerFromTotal(card);
  });
  saveCurrentBox(); closeMassRateModal(); scheduleRecalc();
  alert(`✅ Обновлено: ${n}`);
}

// === СИНХРОНИЗАЦИЯ ЦЕН ===
function itemRate(row){ const el=row.querySelector('.itemCustomRate'); return (el && parseFloat(el.value)) || getBoxRates().cny; }
function syncPerFromTotal(row){
  const qty = parseInt(row.querySelector('.itemQty')?.value)||1;
  const tC = parseFloat(row.querySelector('.itemPriceCNY')?.value)||0;
  const tR = parseFloat(row.querySelector('.itemPriceRUB')?.value)||0;
  const wT = parseFloat(row.querySelector('.itemWeightTotal')?.value)||0;
  const perCNY = row.querySelector('.itemPricePerCNY');
  const perRUB = row.querySelector('.itemPricePerRUB');
  const weightPer = row.querySelector('.itemWeightPer');
  if(perCNY) perCNY.value = qty ? money2(tC/qty) : '';
  if(perRUB) perRUB.value = qty ? money2(tR/qty) : '';
  if(weightPer) weightPer.value = qty ? smart(wT/qty) : '';
}
function onTotalCNY(inp){ const r=inp.closest('.item-card'); const v=parseFloat(inp.value)||0; const rate=itemRate(r); const rubInput=r.querySelector('.itemPriceRUB'); if(rubInput) rubInput.value=rate?money2(v*rate):''; syncPerFromTotal(r); saveCurrentBox(); scheduleRecalc(); }
function onTotalRUB(inp){ const r=inp.closest('.item-card'); const v=parseFloat(inp.value)||0; const rate=itemRate(r); const cnyInput=r.querySelector('.itemPriceCNY'); if(cnyInput) cnyInput.value=rate?money2(v/rate):''; syncPerFromTotal(r); saveCurrentBox(); scheduleRecalc(); }
function onPerCNY(inp){ const r=inp.closest('.item-card'); const p=parseFloat(inp.value)||0; const q=parseInt(r.querySelector('.itemQty')?.value)||1; const rate=itemRate(r); const t=p*q; const cnyInput=r.querySelector('.itemPriceCNY'); const rubInput=r.querySelector('.itemPriceRUB'); const perRUB=r.querySelector('.itemPricePerRUB'); if(cnyInput) cnyInput.value=money2(t); if(rubInput) rubInput.value=rate?money2(t*rate):''; if(perRUB) perRUB.value=rate?money2(p*rate):''; saveCurrentBox(); scheduleRecalc(); }
function onPerRUB(inp){ const r=inp.closest('.item-card'); const p=parseFloat(inp.value)||0; const q=parseInt(r.querySelector('.itemQty')?.value)||1; const rate=itemRate(r); const t=p*q; const rubInput=r.querySelector('.itemPriceRUB'); const cnyInput=r.querySelector('.itemPriceCNY'); const perCNY=r.querySelector('.itemPricePerCNY'); if(rubInput) rubInput.value=money2(t); if(cnyInput) cnyInput.value=rate?money2(t/rate):''; if(perCNY) perCNY.value=rate?money2(p/rate):''; saveCurrentBox(); scheduleRecalc(); }
function onWeightTotal(inp){ const r=inp.closest('.item-card'); const q=parseInt(r.querySelector('.itemQty')?.value)||1; const w=parseFloat(inp.value)||0; const weightPer=r.querySelector('.itemWeightPer'); if(weightPer) weightPer.value=q?smart(w/q):''; saveCurrentBox(); scheduleRecalc(); }
function onWeightPer(inp){ const r=inp.closest('.item-card'); const q=parseInt(r.querySelector('.itemQty')?.value)||1; const p=parseFloat(inp.value)||0; const weightTotal=r.querySelector('.itemWeightTotal'); if(weightTotal) weightTotal.value=smart(p*q); saveCurrentBox(); scheduleRecalc(); }
function onQtyChange(inp){
  const row = inp.closest('.item-card');
  const qty = parseInt(inp.value)||1;
  const derived = row.querySelector('.derived-row');
  if (derived) derived.classList.toggle('opt-hidden', qty <= 1);
  syncPerFromTotal(row); saveCurrentBox(); scheduleRecalc();
}
function onCustomRateChange(inp){ const r=inp.closest('.item-card'); const v=parseFloat(r.querySelector('.itemPriceCNY')?.value)||0; const rate=itemRate(r); const rubInput=r.querySelector('.itemPriceRUB'); if(rubInput) rubInput.value=rate?money2(v*rate):''; syncPerFromTotal(r); saveCurrentBox(); scheduleRecalc(); }

// === КАРГО-КОМПАНИИ ===
function cargoAddresses(c){ return (c.addresses && c.addresses.length) ? c.addresses : (c.address ? [{text:c.address}] : []); }
function cargoCells(c){ return (c.cells && c.cells.length) ? c.cells : (c.cellCode ? [{text:c.cellCode}] : []); }

function renderCargoList(){
  const list = load(K.cargo, []);
  const c = document.getElementById('cargoList');
  if (!list.length){ c.innerHTML = `<div class="empty-state">${ic('truck').replace('class="ic"','class="ic big"')}<p>Нет карго-компаний</p></div>`; return; }
  c.innerHTML = list.map(cargo => {
    const addrs = cargoAddresses(cargo), cells = cargoCells(cargo);
    return `<div class="cargo-item">
      <div class="cargo-header"><div class="cargo-name">${ic('truck')} ${escapeHtml(cargo.name)}</div><button class="btn-tiny btn-danger" onclick="deleteCargo(${cargo.id})">${ic('trash')}</button></div>
      <div class="cargo-details">${ic('phone')} ${escapeHtml(cargo.contacts||'контакты не указаны')}</div>
      ${addrs.length?`<div class="tariff-list">${addrs.map(a=>`<div class="tariff-item"><div class="tariff-info"><div class="tariff-name">${ic('pin')} Склад</div><div class="tariff-price">${escapeHtml(a.text)}</div></div></div>`).join('')}</div>`:`<div class="cargo-details">${ic('pin')} адреса складов не указаны</div>`}
      ${cells.length?`<div class="cargo-details">${ic('key')} Ячейки: ${cells.map(x=>escapeHtml(x.text)).join(', ')}</div>`:''}
      ${cargo.tariffs&&cargo.tariffs.length?`<div class="tariff-list">${cargo.tariffs.map((t,i)=>`<div class="tariff-item"><div class="tariff-info"><div class="tariff-name">${ic('tag')} ${escapeHtml(t.name)}</div><div class="tariff-price">${formatNum(t.amount)} ${tariffSym(t.currency)}/кг</div></div><button class="btn-tiny btn-danger" onclick="deleteTariff(${cargo.id},${i})">${ic('x')}</button></div>`).join('')}</div>`:''}
      <button class="btn-secondary btn-small" onclick="editCargo(${cargo.id})">${ic('pencil')} Редактировать</button>
    </div>`;
  }).join('');
}

function addrRowHTML(text){ return `<div class="tariff-form-row addr-row"><div style="display:flex;gap:5px;"><input type="text" class="addr-input" value="${escapeHtml(text||'')}" placeholder="Адрес склада" style="flex:1"><button class="btn-tiny btn-danger" onclick="this.closest('.addr-row').remove()">${ic('x')}</button></div></div>`; }
function cellRowHTML(text){ return `<div class="tariff-form-row cell-row"><div style="display:flex;gap:5px;"><input type="text" class="cell-input" value="${escapeHtml(text||'')}" placeholder="Код ячейки, напр. A-123" style="flex:1"><button class="btn-tiny btn-danger" onclick="this.closest('.cell-row').remove()">${ic('x')}</button></div></div>`; }
function tariffRowHTML(t){
  return `<div class="tariff-form-row"><input type="text" class="tariff-name-input" value="${t?escapeHtml(t.name):''}" placeholder="Название тарифа"><div style="display:flex;gap:5px;"><input type="number" class="tariff-amount-input" value="${t?escapeHtml(t.amount):''}" placeholder="Цена/кг" step="0.01" style="flex:1"><select class="tariff-currency-input" style="flex:0 0 72px;"><option value="CNY" ${t&&t.currency==='CNY'?'selected':''}>¥</option><option value="RUB" ${t&&t.currency==='RUB'?'selected':''}>₽</option><option value="USD" ${t&&t.currency==='USD'?'selected':''}>$</option><option value="USDT" ${t&&t.currency==='USDT'?'selected':''}>₮</option></select></div><button class="btn-tiny btn-danger" onclick="this.parentElement.remove()">${ic('x')}</button></div>`;
}

function showCargoForm(id){
  const c = document.getElementById('cargoFormContainer');
  const cargo = id ? load(K.cargo, []).find(x => x.id === id) : null;
  const addrs = cargo ? cargoAddresses(cargo) : [];
  const cells = cargo ? cargoCells(cargo) : [];
  c.innerHTML = `<div class="cargo-form">
    <h3>${ic(cargo?'pencil':'plus')} ${cargo?'Редактировать':'Новая'} карго</h3>
    <label>${ic('pencil')} Название</label><input type="text" id="cargoName" value="${cargo?escapeHtml(cargo.name):''}">
    <label>${ic('phone')} Контакты</label><textarea id="cargoContacts">${cargo?escapeHtml(cargo.contacts||''):''}</textarea>
    <label>${ic('pin')} Адреса складов</label><div id="addrList">${addrs.map(a=>addrRowHTML(a.text)).join('')}</div>
    <button class="btn-secondary btn-small" onclick="addWarehouseAddress()">${ic('plus')} Адрес склада</button>
    <label style="margin-top:10px;">${ic('key')} Коды ячеек</label><div id="cellList">${cells.map(x=>cellRowHTML(x.text)).join('')}</div>
    <button class="btn-secondary btn-small" onclick="addWarehouseCell()">${ic('plus')} Код ячейки</button>
    <label style="margin-top:10px;">${ic('tag')} Тарифы (за 1 кг)</label><div id="tariffsList">${cargo&&cargo.tariffs?cargo.tariffs.map(t=>tariffRowHTML(t)).join(''):''}</div>
    <button class="btn-secondary btn-small" onclick="addTariffInput()">${ic('plus')} Тариф</button>
    <button onclick="saveCargo(${id||'null'})">${ic('save')} Сохранить</button>
    <button class="btn-secondary" onclick="document.getElementById('cargoFormContainer').innerHTML=''">Отмена</button>
  </div>`;
}
function addWarehouseAddress(){ document.getElementById('addrList').insertAdjacentHTML('beforeend', addrRowHTML('')); }
function addWarehouseCell(){ document.getElementById('cellList').insertAdjacentHTML('beforeend', cellRowHTML('')); }
function addTariffInput(){ document.getElementById('tariffsList').insertAdjacentHTML('beforeend', tariffRowHTML(null)); }

function saveCargo(id){
  const name = document.getElementById('cargoName').value.trim();
  if (!name){ alert('Введи название'); return; }
  const addresses = []; document.querySelectorAll('#addrList .addr-input').forEach(i => { const v=i.value.trim(); if(v) addresses.push({text:v}); });
  const cells = []; document.querySelectorAll('#cellList .cell-input').forEach(i => { const v=i.value.trim(); if(v) cells.push({text:v}); });
  const tariffs = [];
  document.querySelectorAll('#tariffsList .tariff-form-row').forEach(r => {
    const n = r.querySelector('.tariff-name-input').value.trim();
    const a = parseFloat(r.querySelector('.tariff-amount-input').value)||0;
    const cur = r.querySelector('.tariff-currency-input').value;
    if (n && a>0) tariffs.push({ name:n, amount:a, currency:cur, updatedAt:new Date().toISOString() });
  });
  const list = load(K.cargo, []);
  const data = { name, contacts: document.getElementById('cargoContacts').value, addresses, cells, address: addresses[0]?addresses[0].text:'', tariffs };
  if (id){ const i=list.findIndex(c=>c.id===id); if(i!==-1) list[i]={ ...list[i], ...data }; }
  else list.push({ id: Date.now(), ...data });
  save(K.cargo, list);
  document.getElementById('cargoFormContainer').innerHTML = '';
  renderCargoList();
  if (currentBoxId){ 
    const sel=document.getElementById('boxCargo'); 
    const cur=sel.value; 
    sel.innerHTML='<option value="">— Не выбрано —</option>'+list.map(c=>`<option value="${c.id}" ${String(c.id)===cur?'selected':''}>${escapeHtml(c.name)}</option>`).join(''); 
    populateTariffSelect(cur, getSelectedTariff()); 
    refreshCellCodes(); 
  }
}
function editCargo(id){ showCargoForm(id); }
function deleteCargo(id){ if(!confirm('Удалить карго?')) return; save(K.cargo, load(K.cargo,[]).filter(c=>c.id!==id)); renderCargoList(); }
function deleteTariff(cid, i){ if(!confirm('Удалить тариф?')) return; const l=load(K.cargo,[]); const c=l.find(x=>x.id===cid); if(c){ c.tariffs.splice(i,1); save(K.cargo,l); renderCargoList(); } }
