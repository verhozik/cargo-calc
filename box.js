const K = { rates:'cargo_rates', history:'cargo_history', settings:'cargo_settings', cargo:'cargo_companies', boxes:'cargo_boxes', currentBox:'cargo_current_box', favorites:'cargo_favorites' };
const SCHEMA = 3;
const save = (k,d) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch(e) { alert('Нет места!'); } };
const load = (k,def) => { try { const d = localStorage.getItem(k); return d ? JSON.parse(d) : def; } catch(e) { return def; } };
const round2 = n => Math.round(n*100)/100;
const round4 = n => Math.round(n*10000)/10000;
const money2 = x => String(round2(x));
const smart = x => String(round4(x));
let currentBoxId = null;

function getBoxRates() {
  return {
    cny: parseFloat(document.getElementById('boxRateCNY').value) || 0,
    usdt: parseFloat(document.getElementById('boxRateUSDT').value) || 0,
    usd: parseFloat(document.getElementById('boxRateUSD').value) || 0
  };
}
function toRubWithRates(amount, currency, rates) {
  if (currency === 'RUB') return amount;
  if (currency === 'CNY') return amount * (rates.cny || 0);
  if (currency === 'USDT') return amount * (rates.usdt || 0);
  if (currency === 'USD') return amount * (rates.usd || 0);
  return 0;
}
function toRub(a,c) { return toRubWithRates(a,c,getBoxRates()); }
function rubToCny(r) { const c = getBoxRates().cny; return c ? r/c : 0; }
function rubToUsdt(r) { const u = getBoxRates().usdt; return u ? r/u : 0; }
function rubToUsd(r) { const u = getBoxRates().usd; return u ? r/u : 0; }

function migrateBox(box) {
  if (box.schema === SCHEMA) return;
  const prev = box.schema || 0;
  if (prev < 2) {
    const hasMulti = (box.tracks||[]).some(t => (t.items||[]).some(i => (parseInt(i.qty)||1) > 1));
    if (hasMulti && confirm(`Коробка «${box.name || 'Без названия'}» сохранена в старой версии, где цена вводилась за 1 шт.\n\nКонвертировать цены в общую сумму (× количество)?\n\nОК — конвертировать\nОтмена — оставить как есть`)) {
      (box.tracks||[]).forEach(t => (t.items||[]).forEach(i => {
        const q = parseInt(i.qty)||1;
        if (q > 1) {
          if (i.priceCNY) i.priceCNY = money2((parseFloat(i.priceCNY)||0)*q);
          if (i.priceRUB) i.priceRUB = money2((parseFloat(i.priceRUB)||0)*q);
          if (i.targetPrice) i.targetPrice = money2((parseFloat(i.targetPrice)||0)/q);
        }
      }));
    }
  }
  if (prev < 3) {
    (box.tracks||[]).forEach(t => (t.items||[]).forEach(i => {
      const q = parseInt(i.qty)||1;
      if (i.weightTotal === undefined || i.weightTotal === '') i.weightTotal = smart((parseFloat(i.weight)||0) * q);
      delete i.weight;
    }));
  }
  box.schema = SCHEMA;
  const boxes = load(K.boxes, []);
  const idx = boxes.findIndex(b => b.id === box.id);
  if (idx !== -1) { boxes[idx] = box; save(K.boxes, boxes); }
}

function distMode(W, Mqty, Nqty) { if (Nqty === 0 && W > 0) return 'weight'; if (Mqty === 0) return 'qty'; return 'mixed'; }
function mixedBase(W, Mqty, Nqty, enteredBase) {
  if (Mqty === 0) return 0;
  const avg = W / Mqty;
  const Beff = W + Nqty * avg;
  let B = enteredBase > 0 ? enteredBase : Beff;
  if (B < W) B = W;
  return B;
}
function shareFor(mode, pool, wTotal, qty, W, Nqty, B) {
  if (pool <= 0) return 0;
  if (mode === 'weight') return W > 0 ? (wTotal / W) * pool : 0;
  if (mode === 'qty') return Nqty > 0 ? (qty / Nqty) * pool : 0;
  if (wTotal > 0) return B > 0 ? (wTotal / B) * pool : 0;
  const remainder = pool * (1 - W / B);
  return Nqty > 0 ? (qty / Nqty) * remainder : 0;
}
function modeLabel(mode, Nqty) {
  if (mode === 'weight') return 'по весу';
  if (mode === 'qty') return 'по количеству (вес не указан)';
  return `смешанно: с весом — по весу, без веса (${Nqty} шт) — остаток поровну`;
}
function modeLabelShort(mode) {
  if (mode === 'weight') return 'по весу';
  if (mode === 'qty') return 'поровну по количеству (вес не указан)';
  return 'смешанно: с весом — по весу, без веса — остаток поровну';
}
function tariffSym(cur) { return cur==='CNY'?'¥':cur==='RUB'?'₽':cur==='USD'?'$':'₮'; }

function switchSumCur(sel) {
  const val = sel.parentElement.querySelector('.sum-val');
  const rub = parseFloat(val.dataset.rub)||0;
  const cur = sel.value;
  const rates = getBoxRates();
  let out = rub, sym = '₽';
  if (cur==='CNY') { out = rates.cny ? rub/rates.cny : 0; sym='¥'; }
  else if (cur==='USD') { out = rates.usd ? rub/rates.usd : 0; sym='$'; }
  else if (cur==='USDT') { out = rates.usdt ? rub/rates.usdt : 0; sym='₮'; }
  val.textContent = formatNum(out)+' '+sym;
}
function sumRow(label, rub) {
  return `<div class="sum-row"><span class="sum-label">${label}</span><b class="sum-val" data-rub="${rub}">${formatNum(rub)} ₽</b><select onchange="switchSumCur(this)"><option value="RUB">₽</option><option value="CNY">¥</option><option value="USD">$</option><option value="USDT">₮</option></select></div>`;
}

function detectMarketplace(url) {
  if (!url) return null;
  const u = url.toLowerCase();
  if (u.includes('taobao.com')||u.includes('tb.cn')||u.includes('tmall.com')) return { name:'Taobao/Tmall', color:'#ff4400', letter:'T' };
  if (u.includes('1688.com')) return { name:'1688', color:'#ff6a00', letter:'1' };
  if (u.includes('poizon.com')||u.includes('dewu.com')) return { name:'Poizon', color:'#00c853', letter:'P' };
  if (u.includes('pinduoduo.com')||u.includes('yangkeduo.com')) return { name:'Pinduoduo', color:'#ff5722', letter:'P' };
  if (u.includes('jd.com')) return { name:'JD', color:'#e4002b', letter:'J' };
  if (u.includes('aliexpress.com')) return { name:'AliExpress', color:'#ff4747', letter:'A' };
  return { name:'Ссылка', color:'#1976d2', letter:'L' };
}
function updateMpIcon(input) {
  const row = input.closest('.mp-row');
  const icon = row.querySelector('.mp-icon');
  const mp = detectMarketplace(input.value);
  if (mp) { icon.style.background = mp.color; icon.textContent = mp.letter; icon.style.display = 'flex'; }
  else icon.style.display = 'none';
}
function updateLinkButton(input) {
  const row = input.closest('.mp-row');
  const actions = row.querySelector('.mp-link-actions');
  const url = input.value.trim();
  const old = actions.querySelector('.link-open-btn');
  if (old) old.remove();
  if (url) {
    const btn = document.createElement('button');
    btn.className = 'btn-info btn-tiny link-open-btn';
    btn.textContent = '↗';
    btn.onclick = () => window.open(url, '_blank');
    actions.insertBefore(btn, actions.firstChild);
  }
}

function itemRate(row) { return parseFloat(row.querySelector('.itemCustomRate').value) || getBoxRates().cny; }
function syncPerFromTotal(row) {
  const qty = parseInt(row.querySelector('.itemQty').value)||1;
  const tC = parseFloat(row.querySelector('.itemPriceCNY').value)||0;
  const tR = parseFloat(row.querySelector('.itemPriceRUB').value)||0;
  const wT = parseFloat(row.querySelector('.itemWeightTotal').value)||0;
  row.querySelector('.itemPricePerCNY').value = qty ? money2(tC/qty) : '';
  row.querySelector('.itemPricePerRUB').value = qty ? money2(tR/qty) : '';
  row.querySelector('.itemWeightPer').value = qty ? smart(wT/qty) : '';
}
function onTotalCNY(inp) { const row=inp.closest('.item-card'); const cny=parseFloat(inp.value)||0; const rate=itemRate(row); row.querySelector('.itemPriceRUB').value = rate?money2(cny*rate):''; syncPerFromTotal(row); saveCurrentBox(); scheduleRecalc(); }
function onTotalRUB(inp) { const row=inp.closest('.item-card'); const rub=parseFloat(inp.value)||0; const rate=itemRate(row); row.querySelector('.itemPriceCNY').value = rate?money2(rub/rate):''; syncPerFromTotal(row); saveCurrentBox(); scheduleRecalc(); }
function onPerCNY(inp) { const row=inp.closest('.item-card'); const per=parseFloat(inp.value)||0; const qty=parseInt(row.querySelector('.itemQty').value)||1; const rate=itemRate(row); const tC=per*qty; row.querySelector('.itemPriceCNY').value=money2(tC); row.querySelector('.itemPriceRUB').value=rate?money2(tC*rate):''; row.querySelector('.itemPricePerRUB').value=rate?money2(per*rate):''; saveCurrentBox(); scheduleRecalc(); }
function onPerRUB(inp) { const row=inp.closest('.item-card'); const per=parseFloat(inp.value)||0; const qty=parseInt(row.querySelector('.itemQty').value)||1; const rate=itemRate(row); const tR=per*qty; row.querySelector('.itemPriceRUB').value=money2(tR); row.querySelector('.itemPriceCNY').value=rate?money2(tR/rate):''; row.querySelector('.itemPricePerCNY').value=rate?money2(per/rate):''; saveCurrentBox(); scheduleRecalc(); }
function onWeightTotal(inp) { const row=inp.closest('.item-card'); const qty=parseInt(row.querySelector('.itemQty').value)||1; const wT=parseFloat(inp.value)||0; row.querySelector('.itemWeightPer').value=qty?smart(wT/qty):''; saveCurrentBox(); scheduleRecalc(); }
function onWeightPer(inp) { const row=inp.closest('.item-card'); const qty=parseInt(row.querySelector('.itemQty').value)||1; const per=parseFloat(inp.value)||0; row.querySelector('.itemWeightTotal').value=smart(per*qty); saveCurrentBox(); scheduleRecalc(); }
function onQtyChange(inp) { const row=inp.closest('.item-card'); syncPerFromTotal(row); saveCurrentBox(); scheduleRecalc(); }
function onCustomRateChange(inp) { const row=inp.closest('.item-card'); const cny=parseFloat(row.querySelector('.itemPriceCNY').value)||0; const rate=itemRate(row); row.querySelector('.itemPriceRUB').value=rate?money2(cny*rate):''; syncPerFromTotal(row); saveCurrentBox(); scheduleRecalc(); }

function initApp() {
  const settings = load(K.settings, {});
  if (settings.dark) { document.body.classList.add('dark'); document.getElementById('darkToggle').checked = true; }
  if (settings.commission) document.getElementById('commissionRate').value = settings.commission;
  const def = load(K.rates, {});
  document.getElementById('defaultRateCNY').value = def.cny || '12.5';
  document.getElementById('defaultRateUSDT').value = def.usdt || '92.0';
  document.getElementById('defaultRateUSD').value = def.usd || '90.0';
  document.getElementById('rateA_cny').value = def.cny || '12.5';
  document.getElementById('commissionRate').addEventListener('input', () => { saveSettings(); scheduleRecalc(); });
  ['defaultRateCNY','defaultRateUSDT','defaultRateUSD'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => save(K.rates, { cny: document.getElementById('defaultRateCNY').value, usdt: document.getElementById('defaultRateUSDT').value, usd: document.getElementById('defaultRateUSD').value }));
  });
  renderBoxesList(); renderCargoList();
}
function saveSettings() { save(K.settings, { dark: document.body.classList.contains('dark'), commission: document.getElementById('commissionRate').value }); }

function switchMode(mode) {
  document.querySelectorAll('.mode').forEach(m => m.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('mode' + mode).classList.add('active');
  document.querySelectorAll(`.tab[data-mode="${mode}"]`).forEach(t => t.classList.add('active'));
  if (mode === 'H') renderHistory();
  if (mode === 'G') renderCargoList();
  if (mode === 'boxes') renderBoxesList();
  if (mode === 'search') document.getElementById('globalSearchInput').focus();
}

function renderBoxesList() {
  const boxes = load(K.boxes, []);
  const list = document.getElementById('boxesList');
  if (!boxes.length) { list.innerHTML = '<div class="empty-state"><div class="icon">📦</div><p>Нет коробок</p></div>'; return; }
  const cargoList = load(K.cargo, []);
  const st = { paid:'💳', warehouse:'🏭', transit:'✈️', received:'✅', problem:'⚠️' };
  list.innerHTML = boxes.map(b => {
    const cargo = cargoList.find(c => c.id === b.cargoId);
    return `<div class="card" onclick="openBox(${b.id})" style="cursor:pointer;"><div style="display:flex; justify-content:space-between; align-items:center;"><div><div style="font-weight:700; font-size:15px;">${st[b.status]||'💳'} ${b.name||'Без названия'}</div><div style="font-size:11px; color:var(--text2);">${cargo?cargo.name:'Карго не выбрано'}${b.cellCode?' • 🔑 '+b.cellCode:''} • ${(b.tracks||[]).length} трек(ов)</div></div><div style="font-size:15px; font-weight:700; color:var(--accent);">${formatNum(calcBoxTotal(b))} ₽</div></div></div>`;
  }).join('');
}

function itemWeightTotal(i) { return parseFloat(i.weightTotal)||0; }

function calcBoxTotal(box) {
  let total = 0;
  const commission = parseFloat(box.commission) || parseFloat(document.getElementById('commissionRate').value) || 0;
  const rates = { cny: parseFloat(box.rateCNY)||0, usdt: parseFloat(box.rateUSDT)||0, usd: parseFloat(box.rateUSD)||0 };
  const boxDeliveryRub = toRubWithRates(parseFloat(box.deliveryCargo)||0, box.currencyCargo||'CNY', rates) + toRubWithRates(parseFloat(box.deliveryTK)||0, box.currencyTK||'CNY', rates) + toRubWithRates(parseFloat(box.deliveryExtra)||0, box.currencyExtra||'CNY', rates);
  const usePrelim = !!box.tariff && boxDeliveryRub === 0;
  const tariffRateRub = usePrelim ? toRubWithRates(box.tariff.amount, box.tariff.currency, rates) : 0;
  let allW=0, allMqty=0, allNqty=0;
  (box.tracks||[]).forEach(t => (t.items||[]).forEach(i => { if (i.defect) return; const wt=itemWeightTotal(i); const q=parseInt(i.qty)||1; if (wt>0){allW+=wt;allMqty+=q;} else allNqty+=q; }));
  const boxWeightInput = parseFloat(box.totalWeight)||0;
  const boxMode = distMode(allW, allMqty, allNqty);
  const boxB = mixedBase(allW, allMqty, allNqty, boxWeightInput);
  (box.tracks||[]).forEach(track => {
    const trackDel = (parseFloat(track.chinaDelivery)||0)*rates.cny;
    let tw=0,tMqty=0,tNqty=0;
    (track.items||[]).forEach(i => { if (i.defect) return; const wt=itemWeightTotal(i); const q=parseInt(i.qty)||1; if (wt>0){tw+=wt;tMqty+=q;} else tNqty+=q; });
    let prelim = 0;
    if (usePrelim && tariffRateRub > 0) {
      const packW = parseFloat(track.weight)||0;
      const l = parseFloat(track.length)||0, w = parseFloat(track.width)||0, h = parseFloat(track.height)||0;
      const volM3 = (l*w*h)/1000000;
      const density = volM3 > 0 ? packW / volM3 : 0;
      const threshold = parseFloat(box.densityThreshold)||100;
      const baseW = density < threshold && volM3 > 0 ? volM3 * 1000 : (packW > 0 ? packW : tw);
      prelim = baseW>0 ? tariffRateRub*baseW : 0;
    }
    const trackPool = trackDel + prelim;
    const trackMode = distMode(tw,tMqty,tNqty);
    const trackB = mixedBase(tw,tMqty,tNqty, parseFloat(track.weight)||0);
    (track.items||[]).forEach(i => {
      if (i.defect) return;
      const rate = parseFloat(i.customRate) || rates.cny;
      const priceRub = (parseFloat(i.priceRUB)||0) || ((parseFloat(i.priceCNY)||0)*rate);
      const qty = parseInt(i.qty)||1;
      const wt = itemWeightTotal(i);
      total += priceRub + shareFor(trackMode, trackPool, wt, qty, tw, tNqty, trackB) + shareFor(boxMode, boxDeliveryRub, wt, qty, allW, allNqty, boxB) + (priceRub*commission/100);
    });
  });
  return total;
}

function createNewBox() {
  const def = load(K.rates, {});
  const boxes = load(K.boxes, []);
  boxes.push({ id: Date.now(), name: 'Коробка ' + new Date().toLocaleDateString('ru-RU'), schema: SCHEMA, cargoId: null, cellCode: '', tariff: null, status: 'paid', date: new Date().toISOString().slice(0,10), rateCNY: def.cny||'12.5', rateUSDT: def.usdt||'92.0', rateUSD: def.usd||'90.0', totalWeight:'', tracksCount:'', deliveryCargo:'', deliveryTK:'', deliveryExtra:'', currencyCargo:'CNY', currencyTK:'CNY', currencyExtra:'CNY', commission:'', densityThreshold:'', tracks: [] });
  save(K.boxes, boxes);
  openBox(boxes[boxes.length-1].id);
}

function openBox(id) {
  currentBoxId = id; save(K.currentBox, id);
  const boxes = load(K.boxes, []);
  const box = boxes.find(b => b.id === id);
  if (!box) return;
  migrateBox(box);
  document.getElementById('boxName').value = box.name || '';
  document.getElementById('boxStatus').value = box.status || 'paid';
  document.getElementById('boxDate').value = box.date || '';
  document.getElementById('boxCellCode').value = box.cellCode || '';
  document.getElementById('boxRateCNY').value = box.rateCNY || '';
  document.getElementById('boxRateUSDT').value = box.rateUSDT || '';
  document.getElementById('boxRateUSD').value = box.rateUSD || '';
  document.getElementById('boxTotalWeight').value = box.totalWeight || '';
  document.getElementById('boxTracksCount').value = box.tracksCount || '';
  document.getElementById('boxDeliveryCargo').value = box.deliveryCargo || '';
  document.getElementById('boxDeliveryTK').value = box.deliveryTK || '';
  document.getElementById('boxDeliveryExtra').value = box.deliveryExtra || '';
  document.getElementById('boxCurrencyCargo').value = box.currencyCargo || 'CNY';
  document.getElementById('boxCurrencyTK').value = box.currencyTK || 'CNY';
  document.getElementById('boxCurrencyExtra').value = box.currencyExtra || 'CNY';
  document.getElementById('boxCommission').value = box.commission || '';
  document.getElementById('boxDensityThreshold').value = box.densityThreshold || '';
  const sel = document.getElementById('boxCargo');
  sel.innerHTML = '<option value="">— Не выбрано —</option>' + load(K.cargo, []).map(c => `<option value="${c.id}" ${c.id===box.cargoId?'selected':''}>${c.name}</option>`).join('');
  populateTariffSelect(box.cargoId, box.tariff);
  document.getElementById('tracksList').innerHTML = '';
  document.getElementById('searchBox').value = '';
  if ((!box.tracks || !box.tracks.length) && box.items && box.items.length) { box.tracks = [{ id: Date.now(), trackCode: 'Старый трек', weight:'', chinaDelivery:'', length:'', width:'', height:'', items: box.items }]; delete box.items; }
  (box.tracks||[]).forEach(t => addTrack(t));
  if (!box.tracks || !box.tracks.length) addTrack();
  ['boxName','boxStatus','boxDate','boxCargo','boxCellCode','boxTariff','boxRateCNY','boxRateUSDT','boxRateUSD','boxTotalWeight','boxTracksCount','boxDeliveryCargo','boxDeliveryTK','boxDeliveryExtra','boxCurrencyCargo','boxCurrencyTK','boxCurrencyExtra','boxCommission','boxDensityThreshold'].forEach(fid => {
    const el = document.getElementById(fid);
    el.onchange = () => { saveCurrentBox(); scheduleRecalc(); };
    el.oninput = () => { saveCurrentBox(); scheduleRecalc(); };
  });
  switchMode('BoxEdit');
  recalc();
}

function onBoxCargoChange() { populateTariffSelect(document.getElementById('boxCargo').value, null); saveCurrentBox(); scheduleRecalc(); }
function populateTariffSelect(cargoId, selectedTariff) {
  const sel = document.getElementById('boxTariff');
  const cargo = load(K.cargo, []).find(c => c.id === parseInt(cargoId));
  sel.innerHTML = '<option value="">— Не выбран —</option>';
  if (cargo && cargo.tariffs) cargo.tariffs.forEach((t, idx) => { sel.innerHTML += `<option value="${idx}" ${selectedTariff && selectedTariff.name===t.name ? 'selected':''}>${t.name} — ${formatNum(t.amount)} ${tariffSym(t.currency)}/кг</option>`; });
}
function getSelectedTariff() {
  const sel = document.getElementById('boxTariff');
  const cargo = load(K.cargo, []).find(c => c.id === parseInt(document.getElementById('boxCargo').value));
  if (!cargo || !cargo.tariffs || sel.value === '') return null;
  return cargo.tariffs[parseInt(sel.value)] || null;
}

function toggleTrack(btn) {
  const card = btn.closest('.track-card');
  card.classList.toggle('collapsed');
  btn.textContent = card.classList.contains('collapsed') ? '▶' : '▼';
}
function minimizeTrack(btn) {
  const card = btn.closest('.track-card');
  card.classList.toggle('minimized');
  const isMin = card.classList.contains('minimized');
  btn.textContent = isMin ? '▼ Развернуть трек полностью' : '▲ Свернуть трек (фото + названия)';
  setTimeout(() => { card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 40);
}
function updateTrackTitle(input) {
  const card = input.closest('.track-card');
  const titleText = card.querySelector('.track-title-text');
  const code = input.value.trim();
  titleText.textContent = code ? `📦 ${code}` : '📦 Трек (упаковка)';
}

function addTrack(savedData) {
  const list = document.getElementById('tracksList');
  const track = document.createElement('div');
  track.className = 'track-card';
  const d = savedData || {};
  track.dataset.trackId = d.id || Date.now() + Math.random();
  track.innerHTML = `
    <div class="track-head">
      <div class="track-title"><button class="track-toggle" onclick="toggleTrack(this)">▼</button><span class="track-title-text">📦 Трек (упаковка)</span></div>
      <div class="track-head-actions"><button class="btn-secondary btn-tiny" onclick="duplicateTrack(this)">📋 Копия</button><button class="btn-danger btn-tiny" onclick="deleteTrack(this)">🗑️</button></div>
    </div>
    <div class="track-warn" style="display:none;"></div>
    <div class="track-fields">
      <label>🔢 Номер трека <span style="font-size:10px; color:var(--text3);">(необязательно)</span></label>
      <input type="text" class="trackCode" placeholder="Например: SF1234567890" value="${d.trackCode || ''}">
      <div class="track-fields-grid">
        <div><label>⚖️ Вес упаковки (кг)</label><input type="number" class="trackWeight" placeholder="0.00" step="0.01" value="${d.weight || ''}"></div>
      </div>
      <div class="track-fields-grid" style="margin-top:8px;">
        <div><label>📏 Длина (см)</label><input type="number" class="trackLength" placeholder="0" step="0.1" value="${d.length || ''}"></div>
        <div><label>📏 Ширина (см)</label><input type="number" class="trackWidth" placeholder="0" step="0.1" value="${d.width || ''}"></div>
      </div>
      <div class="track-fields-grid" style="margin-top:8px;">
        <div><label>📏 Высота (см)</label><input type="number" class="trackHeight" placeholder="0" step="0.1" value="${d.height || ''}"></div>
      </div>
      <p class="field-hint">Размеры нужны для расчёта объёмного веса. Объём считается автоматически.</p>
      <div class="track-china-delivery">
        <label>🚚 Доставка по Китаю</label>
        <div class="currency-field"><input type="number" class="trackChinaDelivery" placeholder="0.00" step="0.01" value="${d.chinaDelivery || ''}"><span class="cur-sym">¥</span></div>
        <p class="field-hint">Делится между товарами трека: с весом — по весу, остаток — без веса поровну.</p>
      </div>
    </div>
    <div class="track-items">
      <div class="track-items-head">🛍️ Товары внутри этого трека</div>
      <div class="track-items-list"></div>
      <div class="track-items-actions">
        <button class="btn-secondary btn-small" onclick="addItem(this.closest('.track-card'))">➕ Добавить товар</button>
        <button class="btn-fav btn-small" onclick="showFavorites(this.closest('.track-card'))">⭐ Избранное</button>
      </div>
    </div>
    <button class="btn-secondary btn-small track-minimize" onclick="minimizeTrack(this)">▲ Свернуть трек (фото + названия)</button>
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
  if (d.minimized) { track.classList.add('minimized'); track.querySelector('.track-minimize').textContent = '▼ Развернуть трек полностью'; }
  scheduleRecalc();
}

function deleteTrack(btn) { if (!confirm('Удалить трек и все товары?')) return; btn.closest('.track-card').remove(); saveCurrentBox(); scheduleRecalc(); }
function duplicateTrack(btn) {
  const trackEl = btn.closest('.track-card');
  const items = [];
  trackEl.querySelectorAll('.item-card').forEach(row => items.push(collectItemData(row)));
  const orig = trackEl.querySelector('.trackCode').value;
  addTrack({ trackCode: orig ? orig+' (копия)' : '', weight: trackEl.querySelector('.trackWeight').value, chinaDelivery: trackEl.querySelector('.trackChinaDelivery').value, length: trackEl.querySelector('.trackLength').value, width: trackEl.querySelector('.trackWidth').value, height: trackEl.querySelector('.trackHeight').value, items });
  saveCurrentBox();
}
function collectItemData(row) {
  const photos = []; row.querySelectorAll('.photo-thumb img').forEach(img => photos.push(img.src));
  return { name: row.querySelector('.itemName').value, marketplaceUrl: row.querySelector('.itemMarketplace').value, priceCNY: row.querySelector('.itemPriceCNY').value, priceRUB: row.querySelector('.itemPriceRUB').value, qty: row.querySelector('.itemQty').value, weightTotal: row.querySelector('.itemWeightTotal').value, customRate: row.querySelector('.itemCustomRate').value, targetPrice: row.querySelector('.itemTargetPrice').value, note: row.querySelector('.itemNote').value, defect: row.querySelector('.itemDefect').checked, photos };
}

function addItem(trackEl, savedData) {
  const list = trackEl.querySelector('.track-items-list');
  const row = document.createElement('div');
  row.className = 'item-card';
  const d = savedData || {};
  const photos = d.photos || [];
  const mp = detectMarketplace(d.marketplaceUrl);
  let wTotal = d.weightTotal;
  if ((wTotal === undefined || wTotal === '') && d.weight !== undefined) wTotal = smart((parseFloat(d.weight)||0) * (parseInt(d.qty)||1));
  row.innerHTML = `
    <div class="item-top">
      <div class="dd-wrap"><button class="dot-btn" onclick="itemMenu(this)">⋮</button><div class="dropdown left"></div></div>
      <span class="defect-badge">⚠️ Брак / не пришло</span>
    </div>
    <div class="photos-gallery">
      ${photos.map(p => `<div class="photo-thumb"><img src="${p}" onclick="openPhotoModal('${p.replace(/'/g,"\\'")}')"><div class="del-photo" onclick="removePhoto(this)">✕</div><button class="mv-left" onclick="photoShift(this,-1)">◀</button><button class="mv-right" onclick="photoShift(this,1)">▶</button></div>`).join('')}
      <div class="add-photo-btn" onclick="addPhoto(this)">📷</div>
      <input type="file" accept="image/*" multiple style="display:none" class="photo-input" onchange="handlePhotoSelect(this)">
    </div>
    <input type="text" placeholder="Название товара" class="itemName" value="${d.name || ''}" style="margin-bottom:6px;">
    <div class="item-details">
      <div class="price-row">
        <div class="currency-field" style="flex:1;"><input type="number" class="itemPriceCNY" step="0.01" value="${d.priceCNY || ''}" oninput="onTotalCNY(this)" placeholder="0.00"><span class="cur-sym">¥</span></div>
        <span style="color:var(--text3); font-size:12px;">⇄</span>
        <div class="currency-field" style="flex:1;"><input type="number" class="itemPriceRUB" step="0.01" value="${d.priceRUB || ''}" oninput="onTotalRUB(this)" placeholder="0.00"><span class="cur-sym">₽</span></div>
      </div>
      <div class="currency-field" style="margin-bottom:6px;">
        <input type="number" class="itemWeightTotal" step="0.001" value="${wTotal || ''}" oninput="onWeightTotal(this)" placeholder="0.00">
        <span class="cur-sym small">кг всего</span>
      </div>
      <p class="field-hint">Цена и вес — общие за всё количество товара.</p>
      <div class="qty-row"><label>Общее кол-во, шт:</label><input type="number" class="itemQty" step="1" value="${d.qty || 1}" min="1" oninput="onQtyChange(this)"></div>
      <div class="derived-row">
        <label>За 1 штуку (считается само, можно править)</label>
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
        <div class="mp-icon" style="background:${mp?mp.color:'#999'}; display:${mp?'flex':'none'};">${mp?mp.letter:''}</div>
        <input type="url" class="itemMarketplace" placeholder="Ссылка на Taobao/1688/Poizon..." value="${d.marketplaceUrl || ''}" oninput="updateMpIcon(this); updateLinkButton(this)">
        <div class="mp-link-actions">
          ${d.marketplaceUrl ? `<button class="btn-info btn-tiny link-open-btn" onclick="window.open('${d.marketplaceUrl}','_blank')">↗</button>` : ''}
          <button class="btn-danger btn-tiny" onclick="clearMarketplace(this)">✕</button>
        </div>
      </div>
      <div class="custom-rate-row opt-hidden"><label>Свой курс ¥</label><input type="number" class="itemCustomRate" step="0.01" value="${d.customRate || ''}" placeholder="из коробки" oninput="onCustomRateChange(this)"></div>
      <div class="margin-row"><label>💹 Продажа за 1 шт</label><div class="currency-field" style="flex:1;"><input type="number" class="itemTargetPrice" step="0.01" value="${d.targetPrice || ''}" placeholder="—"><span class="cur-sym">₽</span></div></div>
      <div class="note-row opt-hidden"><textarea placeholder="📝 Заметки" class="itemNote">${d.note || ''}</textarea></div>
      <div class="defect-row" style="display:none;"><input type="checkbox" class="itemDefect" ${d.defect?'checked':''} onchange="this.closest('.item-card').classList.toggle('defect', this.checked); saveCurrentBox(); scheduleRecalc();"><label style="color:var(--danger);">⚠️ Брак / не пришло</label></div>
      <div class="item-actions" style="display:none;">
        <button class="btn-fav" onclick="addToFavorites(this)">⭐</button>
        <button class="btn-move" onclick="moveItem(this)">↔</button>
        <button class="btn-secondary" onclick="duplicateItem(this)">📋</button>
        <button class="btn-danger" onclick="this.closest('.item-card').remove(); saveCurrentBox(); scheduleRecalc();">✖</button>
      </div>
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

function itemMenu(btn) {
  const dd = btn.parentElement.querySelector('.dropdown');
  const wasOpen = dd.classList.contains('open');
  closeAllMenus();
  if (wasOpen) return;
  const card = btn.closest('.item-card');
  const isDefect = card.classList.contains('defect');
  const hasRate = !card.querySelector('.custom-rate-row').classList.contains('opt-hidden');
  const hasNote = !card.querySelector('.note-row').classList.contains('opt-hidden');
  dd.innerHTML = `
    <button class="dd-item" onclick="addToFavorites(this.closest('.item-card'))">⭐ В избранное</button>
    <button class="dd-item" onclick="showFavorites(this.closest('.item-card').closest('.track-card'))">📥 Из избранного</button>
    <button class="dd-item" onclick="moveItem(this.closest('.item-card').querySelector('.btn-move'))">↔ Перенести в другой трек</button>
    <button class="dd-item" onclick="duplicateItem(this.closest('.item-card').querySelector('.btn-secondary'))">📋 Копировать</button>
    <button class="dd-item ${isDefect?'danger':''}" onclick="this.closest('.item-card').querySelector('.itemDefect').click()">${isDefect?'✅ Убрать брак':'⚠️ Брак / не пришло'}</button>
    <button class="dd-item" onclick="this.closest('.item-card').querySelector('.custom-rate-row').classList.toggle('opt-hidden')">${hasRate?'🚫 Скрыть свой курс':'💱 Свой курс'}</button>
    <button class="dd-item" onclick="this.closest('.item-card').querySelector('.note-row').classList.toggle('opt-hidden')">${hasNote?'🚫 Скрыть заметку':'📝 Заметка'}</button>
    <button class="dd-item danger" onclick="if(confirm('Удалить товар?')){this.closest('.item-card').remove(); saveCurrentBox(); scheduleRecalc();}">🗑 Удалить товар</button>
  `;
  dd.classList.add('open');
}
function closeAllMenus() { document.querySelectorAll('.dropdown.open').forEach(d => d.classList.remove('open')); }

function addToFavorites(card) {
  const item = collectItemData(card);
  if (!item.name) { alert('Введи название!'); return; }
  const fav = load(K.favorites, []);
  if (fav.find(f => f.name === item.name && f.priceCNY === item.priceCNY)) { alert('Уже в избранном!'); return; }
  item.id = Date.now();
  fav.push(item); save(K.favorites, fav); alert('✅ В избранном!');
}
function showFavorites(trackEl) {
  window._favTargetTrack = trackEl;
  const fav = load(K.favorites, []);
  let html = `<div class="modal-head"><h2>⭐ Избранные товары</h2><button class="modal-close" onclick="closeFavoritesModal()">✕</button></div>`;
  html += fav.length ? fav.map(f => `<div class="fav-item">${f.photos&&f.photos[0]?`<img src="${f.photos[0]}">`:''}<div class="fav-item-info"><div class="fav-item-name">${f.name}</div><div class="fav-item-meta">${f.priceCNY?f.priceCNY+' ¥ (общая)':''} ${f.qty?'· '+f.qty+' шт':''} ${f.weightTotal?'· '+f.weightTotal+' кг общ':''}</div></div><div class="fav-item-actions"><button class="btn-secondary btn-tiny" onclick="addFromFavorites(${f.id})">➕</button><button class="btn-danger btn-tiny" onclick="removeFromFavorites(${f.id})">✖</button></div></div>`).join('') : '<p style="color:var(--text3); text-align:center;">Избранное пусто.</p>';
  document.getElementById('favoritesModalContent').innerHTML = html;
  document.getElementById('favoritesModal').classList.add('active');
}
function addFromFavorites(id) { const f = load(K.favorites, []).find(x => x.id === id); if (!f || !window._favTargetTrack) return; addItem(window._favTargetTrack, f); saveCurrentBox(); closeFavoritesModal(); }
function removeFromFavorites(id) { if (!confirm('Удалить?')) return; save(K.favorites, load(K.favorites, []).filter(f => f.id !== id)); showFavorites(window._favTargetTrack); }
function closeFavoritesModal() { document.getElementById('favoritesModal').classList.remove('active'); }

function moveItem(btn) {
  const card = btn.closest('.item-card');
  window._moveItemCard = card;
  const cur = card.closest('.track-card').dataset.trackId;
  let html = `<div class="modal-head"><h2>↔ Переместить</h2><button class="modal-close" onclick="closeMoveModal()">✕</button></div>`;
  let has = false;
  document.querySelectorAll('.track-card').forEach((t, idx) => {
    if (t.dataset.trackId == cur) return;
    has = true;
    html += `<button class="btn-secondary" style="margin-bottom:8px;" onclick="doMoveItem('${t.dataset.trackId}')">📦 ${t.querySelector('.trackCode').value || 'Трек '+(idx+1)}</button>`;
  });
  if (!has) html += '<p style="color:var(--text3); text-align:center;">Нет других треков.</p>';
  document.getElementById('moveModalContent').innerHTML = html;
  document.getElementById('moveModal').classList.add('active');
}
function doMoveItem(id) { const card = window._moveItemCard; if (!card) return; const t = document.querySelector(`.track-card[data-track-id="${id}"]`); if (!t) return; t.querySelector('.track-items-list').appendChild(card); saveCurrentBox(); closeMoveModal(); scheduleRecalc(); }
function closeMoveModal() { document.getElementById('moveModal').classList.remove('active'); window._moveItemCard = null; }

function addPhoto(btn) { btn.nextElementSibling.click(); }
function handlePhotoSelect(input) {
  const gallery = input.closest('.photos-gallery');
  Array.from(input.files).forEach(file => compressImage(file, c => {
    const th = document.createElement('div'); th.className = 'photo-thumb';
    th.innerHTML = `<img src="${c}" onclick="openPhotoModal('${c.replace(/'/g,"\\'")}')"><div class="del-photo" onclick="removePhoto(this)">✕</div><button class="mv-left" onclick="photoShift(this,-1)">◀</button><button class="mv-right" onclick="photoShift(this,1)">▶</button>`;
    gallery.insertBefore(th, input.previousElementSibling); saveCurrentBox();
  }));
  input.value = '';
}
function removePhoto(b) { b.parentElement.remove(); saveCurrentBox(); }
function photoShift(btn, dir) {
  const th = btn.parentElement;
  const gallery = th.parentElement;
  const thumbs = Array.from(gallery.querySelectorAll('.photo-thumb'));
  const i = thumbs.indexOf(th);
  const j = i + dir;
  if (j < 0 || j >= thumbs.length) return;
  if (dir > 0) gallery.insertBefore(th, thumbs[j].nextSibling);
  else gallery.insertBefore(th, thumbs[j]);
  saveCurrentBox();
}
function openPhotoModal(src) { document.getElementById('modalPhoto').src = src; document.getElementById('photoModal').classList.add('active'); }
function closePhotoModal() { document.getElementById('photoModal').classList.remove('active'); }
function compressImage(file, cb) {
  const r = new FileReader();
  r.onload = e => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); const M = 500; let w = img.width, h = img.height; if (w>h){if(w>M){h*=M/w;w=M;}}else{if(h>M){w*=M/h;h=M;}} c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h); cb(c.toDataURL('image/jpeg',0.7)); }; img.src = e.target.result; };
  r.readAsDataURL(file);
}
function clearMarketplace(btn) { const row = btn.closest('.mp-row'); row.querySelector('input').value=''; updateMpIcon(row.querySelector('input')); updateLinkButton(row.querySelector('input')); saveCurrentBox(); }

function duplicateItem(btn) { const card = btn.closest('.item-card'); addItem(card.closest('.track-card'), Object.assign(collectItemData(card), { name: card.querySelector('.itemName').value+' (копия)' })); saveCurrentBox(); }

function filterItems() {
  const q = (document.getElementById('searchBox').value||'').toLowerCase();
  document.querySelectorAll('.item-card').forEach(card => {
    const n = card.querySelector('.itemName').value.toLowerCase();
    const note = card.querySelector('.itemNote').value.toLowerCase();
    const tc = card.closest('.track-card').querySelector('.trackCode').value.toLowerCase();
    card.style.display = (!q || n.includes(q) || note.includes(q) || tc.includes(q)) ? '' : 'none';
  });
  document.querySelectorAll('.track-card').forEach(t => { t.style.display = (!q || t.querySelectorAll('.item-card:not([style*="display: none"])').length) ? '' : 'none'; });
}

function globalSearch() {
  const q = document.getElementById('globalSearchInput').value.toLowerCase().trim();
  const res = document.getElementById('globalSearchResults');
  if (!q) { res.innerHTML = '<div class="empty-state"><div class="icon">🔍</div><p>Введи запрос</p></div>'; return; }
  const matches = [];
  load(K.boxes, []).forEach(box => (box.tracks||[]).forEach(track => (track.items||[]).forEach(item => { if ((item.name||'').toLowerCase().includes(q) || (item.note||'').toLowerCase().includes(q) || (track.trackCode||'').toLowerCase().includes(q)) matches.push({box, track, item}); })));
  res.innerHTML = matches.length ? matches.map(m => `<div class="search-result-item" onclick="openBox(${m.box.id})"><div class="search-result-head">${m.item.photos&&m.item.photos[0]?`<img src="${m.item.photos[0]}" class="search-result-photo">`:''}<div class="search-result-info"><div class="search-result-name">${m.item.name||'Без названия'}</div><div class="search-result-meta"><span class="search-badge box">📦 ${m.box.name}</span><span class="search-badge track">🔖 ${m.track.trackCode||'Трек'}</span></div></div><div class="search-result-price">${m.item.priceCNY?formatNum(m.item.priceCNY)+' ¥':''}</div></div></div>`).join('') : '<div class="empty-state"><div class="icon">🔍</div><p>Ничего не найдено</p></div>';
}

function showMassRateModal() { document.getElementById('massRateModal').classList.add('active'); }
function closeMassRateModal() { document.getElementById('massRateModal').classList.remove('active'); }
function applyMassRate() {
  const mode = document.querySelector('input[name="massRateMode"]:checked').value;
  const rates = getBoxRates();
  if (!rates.cny) { alert('Заполни курс юаня коробки!'); return; }
  if (!confirm(`Пересчитать общие цены по курсу ¥ = ${rates.cny} ₽?`)) return;
  let n = 0;
  document.querySelectorAll('.item-card').forEach(card => {
    const crf = card.querySelector('.itemCustomRate');
    const cr = parseFloat(crf.value);
    const cny = parseFloat(card.querySelector('.itemPriceCNY').value)||0;
    const rub = parseFloat(card.querySelector('.itemPriceRUB').value)||0;
    let up = false;
    if (mode==='all') { up = true; crf.value=''; }
    else if (mode==='custom' && cr) { up = true; crf.value=''; }
    else if (mode==='no-custom' && !cr) up = true;
    if (up) { if (cny>0) card.querySelector('.itemPriceRUB').value = money2(cny*rates.cny); else if (rub>0) card.querySelector('.itemPriceCNY').value = money2(rub/rates.cny); n++; }
    syncPerFromTotal(card);
  });
  saveCurrentBox(); closeMassRateModal(); scheduleRecalc(); alert(`✅ Обновлено: ${n}`);
}

function saveCurrentBox() {
  if (!currentBoxId) return;
  const boxes = load(K.boxes, []);
  const idx = boxes.findIndex(b => b.id === currentBoxId);
  if (idx === -1) return;
  const tracks = [];
  document.querySelectorAll('.track-card').forEach(trackEl => {
    const items = [];
    trackEl.querySelectorAll('.item-card').forEach(row => items.push(collectItemData(row)));
    tracks.push({ id: trackEl.dataset.trackId, trackCode: trackEl.querySelector('.trackCode').value, weight: trackEl.querySelector('.trackWeight').value, chinaDelivery: trackEl.querySelector('.trackChinaDelivery').value, length: trackEl.querySelector('.trackLength').value, width: trackEl.querySelector('.trackWidth').value, height: trackEl.querySelector('.trackHeight').value, minimized: trackEl.classList.contains('minimized'), items });
  });
  boxes[idx] = { ...boxes[idx], schema: SCHEMA, name: document.getElementById('boxName').value, cargoId: parseInt(document.getElementById('boxCargo').value) || null, cellCode: document.getElementById('boxCellCode').value, tariff: getSelectedTariff(), status: document.getElementById('boxStatus').value, date: document.getElementById('boxDate').value, rateCNY: document.getElementById('boxRateCNY').value, rateUSDT: document.getElementById('boxRateUSDT').value, rateUSD: document.getElementById('boxRateUSD').value, totalWeight: document.getElementById('boxTotalWeight').value, tracksCount: document.getElementById('boxTracksCount').value, deliveryCargo: document.getElementById('boxDeliveryCargo').value, deliveryTK: document.getElementById('boxDeliveryTK').value, deliveryExtra: document.getElementById('boxDeliveryExtra').value, currencyCargo: document.getElementById('boxCurrencyCargo').value, currencyTK: document.getElementById('boxCurrencyTK').value, currencyExtra: document.getElementById('boxCurrencyExtra').value, commission: document.getElementById('boxCommission').value, densityThreshold: document.getElementById('boxDensityThreshold').value, tracks };
  save(K.boxes, boxes);
}
function backToBoxes() { saveCurrentBox(); currentBoxId = null; switchMode('boxes'); }
function deleteCurrentBox() { if (!confirm('Удалить коробку?')) return; save(K.boxes, load(K.boxes, []).filter(b => b.id !== currentBoxId)); currentBoxId = null; switchMode('boxes'); }

function calcA() {
  const rate = parseFloat(document.getElementById('rateA_cny').value)||0;
  const price = parseFloat(document.getElementById('priceA').value);
  const weight = parseFloat(document.getElementById('weightA').value);
  const dr = parseFloat(document.getElementById('rateA').value);
  if (!rate||!price||!weight||!dr) { alert('Заполни все поля!'); return; }
  const dc = weight*dr;
  document.getElementById('resultsA').innerHTML = `<div class="result-box"><div class="result-item" style="display:block"><h3>Себестоимость</h3><p>Цена: ${formatNum(price)} ¥ | Доставка: ${formatNum(dc)} ¥</p><p class="result-total">${formatNum((price+dc)*rate)} ₽</p></div></div>`;
}

let recalcTimer = null;
function scheduleRecalc() { clearTimeout(recalcTimer); recalcTimer = setTimeout(recalc, 80); }

function getCurrentBox() { return load(K.boxes, []).find(b => b.id === currentBoxId); }

function renderCargoList() {
  const list = load(K.cargo, []);
  const c = document.getElementById('cargoList');
  if (!list.length) { c.innerHTML = '<div class="empty-state"><div class="icon">🚚</div><p>Нет карго</p></div>'; return; }
  c.innerHTML = list.map(cargo => `<div class="cargo-item"><div class="cargo-header"><div class="cargo-name">${cargo.name}</div><button class="btn-tiny btn-danger" onclick="deleteCargo(${cargo.id})">🗑️</button></div><div class="cargo-details"><strong>📍</strong> ${cargo.address||'—'}</div><div class="cargo-details"><strong>📞</strong> ${cargo.contacts||'—'}</div>${cargo.tariffs&&cargo.tariffs.length?`<div class="tariff-list">${cargo.tariffs.map((t,i)=>`<div class="tariff-item"><div class="tariff-info"><div class="tariff-name">${t.name}</div><div class="tariff-price">${formatNum(t.amount)} ${tariffSym(t.currency)}/кг</div></div><button class="btn-tiny btn-danger" onclick="deleteTariff(${cargo.id},${i})">✖</button></div>`).join('')}</div>`:''}<button class="btn-secondary btn-small" onclick="editCargo(${cargo.id})">✏️ Редактировать</button></div>`).join('');
}
function showCargoForm(id) {
  const c = document.getElementById('cargoFormContainer');
  const cargo = id ? load(K.cargo, []).find(x => x.id === id) : null;
  c.innerHTML = `<div class="cargo-form"><h3>${cargo?'✏️':'➕'} карго</h3><label>Название</label><input type="text" id="cargoName" value="${cargo?cargo.name:''}"><label>Адрес</label><textarea id="cargoAddress">${cargo?cargo.address:''}</textarea><label>Контакты</label><textarea id="cargoContacts">${cargo?cargo.contacts:''}</textarea><label>💰 Тарифы</label><div id="tariffsList">${cargo&&cargo.tariffs?cargo.tariffs.map(t=>`<div class="tariff-form-row"><input type="text" class="tariff-name-input" value="${t.name}" placeholder="Название"><div style="display:flex; gap:5px;"><input type="number" class="tariff-amount-input" value="${t.amount}" placeholder="Цена/кг" step="0.01" style="flex:1"><select class="tariff-currency-input" style="flex:0 0 70px;"><option value="CNY" ${t.currency==='CNY'?'selected':''}>¥</option><option value="RUB" ${t.currency==='RUB'?'selected':''}>₽</option><option value="USD" ${t.currency==='USD'?'selected':''}>$</option><option value="USDT" ${t.currency==='USDT'?'selected':''}>₮</option></select></div><button class="btn-tiny btn-danger" onclick="this.parentElement.remove()">✖</button></div>`).join(''):''}</div><button class="btn-secondary btn-small" onclick="addTariffInput()">+ Тариф</button><button onclick="saveCargo(${id||'null'})">💾 Сохранить</button><button class="btn-secondary" onclick="document.getElementById('cargoFormContainer').innerHTML=''">Отмена</button></div>`;
}
function addTariffInput() {
  const l = document.getElementById('tariffsList');
  const d = document.createElement('div'); d.className = 'tariff-form-row';
  d.innerHTML = `<input type="text" class="tariff-name-input" placeholder="Название"><div style="display:flex; gap:5px;"><input type="number" class="tariff-amount-input" placeholder="Цена/кг" step="0.01" style="flex:1"><select class="tariff-currency-input" style="flex:0 0 70px;"><option value="CNY">¥</option><option value="RUB">₽</option><option value="USD">$</option><option value="USDT">₮</option></select></div><button class="btn-tiny btn-danger" onclick="this.parentElement.remove()">✖</button>`;
  l.appendChild(d);
}
function saveCargo(id) {
  const name = document.getElementById('cargoName').value.trim(); if (!name) { alert('Введи название'); return; }
  const tariffs = [];
  document.querySelectorAll('.tariff-form-row').forEach(r => { const n = r.querySelector('.tariff-name-input').value.trim(); const a = parseFloat(r.querySelector('.tariff-amount-input').value)||0; const cur = r.querySelector('.tariff-currency-input').value; if (n && a>0) tariffs.push({ name:n, amount:a, currency:cur, updatedAt:new Date().toISOString() }); });
  const list = load(K.cargo, []);
  if (id) { const i = list.findIndex(c => c.id === id); if (i !== -1) list[i] = { ...list[i], name, address: document.getElementById('cargoAddress').value, contacts: document.getElementById('cargoContacts').value, tariffs }; }
  else list.push({ id: Date.now(), name, address: document.getElementById('cargoAddress').value, contacts: document.getElementById('cargoContacts').value, tariffs });
  save(K.cargo, list); document.getElementById('cargoFormContainer').innerHTML = ''; renderCargoList();
}
function editCargo(id) { showCargoForm(id); }
function deleteCargo(id) { if (!confirm('Удалить?')) return; save(K.cargo, load(K.cargo, []).filter(c => c.id !== id)); renderCargoList(); }
function deleteTariff(cid, i) { if (!confirm('Удалить тариф?')) return; const l = load(K.cargo, []); const c = l.find(x => x.id === cid); if (c) { c.tariffs.splice(i,1); save(K.cargo, l); renderCargoList(); } }

function toggleDark() { document.body.classList.toggle('dark'); saveSettings(); }
function exportAllData() {
  const data = {}; Object.keys(K).forEach(k => data[k] = load(K[k], {}));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'cargo-backup.json'; a.click(); URL.revokeObjectURL(url);
}
function importAllData(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => { try { const data = JSON.parse(ev.target.result); if (!confirm('Заменить все данные?')) return; Object.keys(K).forEach(k => { if (data[k]) save(K[k], data[k]); }); alert('✅ Импортировано'); setTimeout(() => location.reload(), 1000); } catch(err) { alert('❌ Ошибка'); } };
  r.readAsText(f);
}
function clearAllData() { if (!confirm('Удалить ВСЁ?')) return; Object.values(K).forEach(k => localStorage.removeItem(k)); alert('✅ Удалено'); setTimeout(() => location.reload(), 1000); }
function formatNum(n) { if (isNaN(n) || n === 0) return '0.00'; return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

// В конец box.js, перед document.addEventListener
window.createNewBox = createNewBox;
window.addTrack = addTrack;
window.addItem = addItem;
window.calcA = calcA;
window.deleteCurrentBox = deleteCurrentBox;
window.backToBoxes = backToBoxes;
window.onBoxCargoChange = onBoxCargoChange;
window.showCargoForm = showCargoForm;
window.editCargo = editCargo;
window.deleteCargo = deleteCargo;
window.deleteTariff = deleteTariff;
window.addTariffInput = addTariffInput;
window.saveCargo = saveCargo;
window.exportAllData = exportAllData;
window.importAllData = importAllData;
window.clearAllData = clearAllData;
window.toggleDark = toggleDark;
window.showMassRateModal = showMassRateModal;
window.closeMassRateModal = closeMassRateModal;
window.applyMassRate = applyMassRate;
window.filterItems = filterItems;
window.globalSearch = globalSearch;
window.switchMode = switchMode;
window.saveSettings = saveSettings;
window.renderBoxesList = renderBoxesList;
window.renderCargoList = renderCargoList;
window.renderHistory = renderHistory;
window.viewHistory = viewHistory;
window.closeHistoryView = closeHistoryView;
window.deleteHistory = deleteHistory;
document.addEventListener('click', e => { if (!e.target.closest('.dd-wrap') && !e.target.closest('.dropdown')) closeAllMenus(); });
