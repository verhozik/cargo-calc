/* ===== app.js: база, хранилище, курсы, миграции, навигация ===== */
const K = { rates:'cargo_rates', history:'cargo_history', settings:'cargo_settings', cargo:'cargo_companies', boxes:'cargo_boxes', currentBox:'cargo_current_box', favorites:'cargo_favorites' };
const SCHEMA = 4;
const save = (k,d) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch(e) { alert('Нет места!'); } };
const load = (k,def) => { try { const d = localStorage.getItem(k); return d ? JSON.parse(d) : def; } catch(e) { return def; } };
const round2 = n => Math.round(n*100)/100;
const round4 = n => Math.round(n*10000)/10000;
const money2 = x => String(round2(x));
const smart = x => String(round4(x));
let currentBoxId = null;

function formatNum(n) { if (isNaN(n) || n === 0) return '0.00'; return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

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

/* ===== миграция данных ===== */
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
  if (prev < 4) {
    // старые отдельные строки Упаковка/Обрешётка/Страховка -> подпункты карго
    const oldPack = parseFloat(box.deliveryPack)||0;
    const oldFrame = parseFloat(box.deliveryFrame)||0;
    const oldIns = parseFloat(box.deliveryIns)||0;
    const oldCur = box.currencyPack || box.currencyCargo || 'CNY';
    if (oldPack || oldFrame) { box.cargoPack = String(round2(oldPack + oldFrame)); box.cargoPackCur = oldCur; }
    if (oldIns) { box.cargoIns = String(round2(oldIns)); box.cargoInsCur = box.currencyIns || oldCur; }
    if (box.deliveryCargo !== undefined && box.cargoTotal === undefined) { box.cargoTotal = box.deliveryCargo; box.cargoTotalCur = box.currencyCargo || 'CNY'; }
    delete box.deliveryPack; delete box.currencyPack;
    delete box.deliveryFrame; delete box.currencyFrame;
    delete box.deliveryIns; delete box.currencyIns;
    delete box.deliveryCargo; delete box.currencyCargo;
  }
  box.schema = SCHEMA;
  const boxes = load(K.boxes, []);
  const idx = boxes.findIndex(b => b.id === box.id);
  if (idx !== -1) { boxes[idx] = box; save(K.boxes, boxes); }
}

function distMode(W, Mqty, Nqty) { if (Nqty===0 && W>0) return 'weight'; if (Mqty===0) return 'qty'; return 'mixed'; }
function mixedBase(W, Mqty, Nqty, enteredBase) { if (Mqty===0) return 0; const avg=W/Mqty; const Beff=W+Nqty*avg; let B=enteredBase>0?enteredBase:Beff; if (B<W) B=W; return B; }
function shareFor(mode, pool, wTotal, qty, W, Nqty, B) {
  if (pool<=0) return 0;
  if (mode==='weight') return W>0 ? (wTotal/W)*pool : 0;
  if (mode==='qty') return Nqty>0 ? (qty/Nqty)*pool : 0;
  if (wTotal>0) return B>0 ? (wTotal/B)*pool : 0;
  const rem = pool*(1-W/B);
  return Nqty>0 ? (qty/Nqty)*rem : 0;
}
function modeLabel(mode, Nqty) { if (mode==='weight') return 'по весу'; if (mode==='qty') return 'по количеству (вес не указан)'; return `смешанно: с весом — по весу, без веса (${Nqty} шт) — остаток поровну`; }
function modeLabelShort(mode) { if (mode==='weight') return 'по весу'; if (mode==='qty') return 'поровну по количеству (вес не указан)'; return 'смешанно: с весом — по весу, без веса — остаток поровну'; }
function tariffSym(cur) { return cur==='CNY'?'¥':cur==='RUB'?'₽':cur==='USD'?'$':'₮'; }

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
    btn.innerHTML = ic('ext');
    btn.onclick = () => window.open(url, '_blank');
    actions.insertBefore(btn, actions.firstChild);
  }
}

function compressImage(file, cb) {
  const r = new FileReader();
  r.onload = e => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); const M = 500; let w = img.width, h = img.height; if (w>h){if(w>M){h*=M/w;w=M;}}else{if(h>M){w*=M/h;h=M;}} c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h); cb(c.toDataURL('image/jpeg',0.7)); }; img.src = e.target.result; };
  r.readAsDataURL(file);
}

function closeAllMenus() { document.querySelectorAll('.dropdown.open').forEach(d => d.classList.remove('open')); }

const ST = { paid:['st-paid','Оплачен'], warehouse:['st-warehouse','Склад'], transit:['st-transit','В пути'], received:['st-received','Получен'], problem:['st-problem','Проблема'] };
function renderBoxesList() {
  const boxes = load(K.boxes, []);
  const list = document.getElementById('boxesList');
  if (!boxes.length) { list.innerHTML = `<div class="empty-state">${ic('box').replace('class="ic"','class="ic big"')}<p>Нет коробок</p></div>`; return; }
  const cargoList = load(K.cargo, []);
  list.innerHTML = boxes.map(b => {
    const cargo = cargoList.find(c => c.id === b.cargoId);
    const st = ST[b.status] || ST.paid;
    return `<div class="card" onclick="openBox(${b.id})" style="cursor:pointer;"><div style="display:flex; justify-content:space-between; align-items:center;"><div><div style="font-weight:700; font-size:15px;"><span class="st-dot ${st[0]}"></span>${b.name||'Без названия'}</div><div style="font-size:11px; color:var(--text2);">${cargo?cargo.name:'Карго не выбрано'}${b.cellCode?' · ячейка '+b.cellCode:''} · ${(b.tracks||[]).length} трек(ов)</div></div><div style="font-size:15px; font-weight:700; color:var(--accent); white-space:nowrap;">${formatNum(calcBoxTotal(b))} ₽</div></div></div>`;
  }).join('');
}

function switchMode(mode) {
  document.querySelectorAll('.mode').forEach(m => m.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  const el = document.getElementById('mode' + mode);
  if (el) el.classList.add('active');
  document.querySelectorAll(`.tab[data-mode="${mode}"]`).forEach(t => t.classList.add('active'));
  if (mode === 'H') renderHistory();
  if (mode === 'G') renderCargoList();
  if (mode === 'F') renderFavoritesList();
  if (mode === 'boxes') renderBoxesList();
}

/* ===== ИЗБРАННОЕ: отдельная вкладка ===== */
function renderFavoritesList() {
  const fav = load(K.favorites, []);
  const list = document.getElementById('favList');
  if (!fav.length) { list.innerHTML = `<div class="empty-state">${ic('star').replace('class="ic"','class="ic big"')}<p>Избранное пусто.</p><p style="font-size:11px;">Добавляй товары через меню «⋮» товара → «В избранное».</p></div>`; return; }
  list.innerHTML = fav.map(f => `<div class="fav-item">${f.photos&&f.photos[0]?`<img src="${f.photos[0]}">`:''}<div class="fav-item-info"><div class="fav-item-name">${f.name}</div><div class="fav-item-meta">${f.priceCNY?f.priceCNY+' ¥ (общая)':''} ${f.qty?'· '+f.qty+' шт':''} ${f.weightTotal?'· '+f.weightTotal+' кг общ':''}</div></div><div class="fav-item-actions"><button class="btn-secondary btn-tiny" onclick="addFavToCurrentBox(${f.id})" title="Добавить в открытую коробку">${ic('plus')}</button><button class="btn-danger btn-tiny" onclick="removeFavFromList(${f.id})" title="Удалить">${ic('trash')}</button></div></div>`).join('');
}
function addFavToCurrentBox(id) {
  const f = load(K.favorites, []).find(x => x.id === id);
  if (!f) return;
  if (!currentBoxId) { alert('Сначала открой коробку, куда добавить товар.'); return; }
  const tracks = document.querySelectorAll('.track-card');
  if (!tracks.length) { alert('В открытой коробке нет треков — добавь трек.'); return; }
  addItem(tracks[tracks.length-1], f);
  saveCurrentBox();
  alert('✅ Товар добавлен в последний трек открытой коробки.');
}
function removeFavFromList(id) { if (!confirm('Удалить из избранного?')) return; save(K.favorites, load(K.favorites, []).filter(f => f.id !== id)); renderFavoritesList(); }

/* ===== ГЛОБАЛЬНЫЙ ПОИСК (строка под вкладками) ===== */
function globalSearch() {
  const q = document.getElementById('globalSearchInput').value.toLowerCase().trim();
  const res = document.getElementById('globalSearchResults');
  if (!q) { res.innerHTML = ''; return; }
  const matches = [];
  load(K.boxes, []).forEach(box => (box.tracks||[]).forEach(track => (track.items||[]).forEach(item => {
    if ((item.name||'').toLowerCase().includes(q) || (item.note||'').toLowerCase().includes(q) || (track.trackCode||'').toLowerCase().includes(q)) matches.push({box, track, item});
  })));
  res.innerHTML = matches.length ? matches.slice(0,20).map(m => `<div class="search-result-item" onclick="openBox(${m.box.id})"><div class="search-result-head">${m.item.photos&&m.item.photos[0]?`<img src="${m.item.photos[0]}" class="search-result-photo">`:''}<div class="search-result-info"><div class="search-result-name">${m.item.name||'Без названия'}</div><div class="search-result-meta"><span class="search-badge box">${ic('box')} ${m.box.name}</span><span class="search-badge track">${ic('tag')} ${m.track.trackCode||'Трек'}</span></div></div><div class="search-result-price">${m.item.priceCNY?formatNum(m.item.priceCNY)+' ¥':''}</div></div></div>`).join('') : `<p class="field-hint" style="margin:6px 0 0;">Ничего не найдено.</p>`;
}

function saveSettings() { save(K.settings, { dark: document.body.classList.contains('dark'), compact: document.body.classList.contains('compact'), commission: document.getElementById('commissionRate').value }); }
function toggleDark() { document.body.classList.toggle('dark'); saveSettings(); }
function toggleCompact() { document.body.classList.toggle('compact'); saveSettings(); }
function toggleImportText() {
  const t = document.getElementById('importText');
  const b = document.getElementById('applyTextBtn');
  const show = t.style.display === 'none';
  t.style.display = show ? 'block' : 'none';
  b.style.display = show ? 'block' : 'none';
}

function exportAllData() {
  const data = {}; Object.keys(K).forEach(k => data[k] = load(K[k], {}));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'cargo-backup.json'; a.click(); URL.revokeObjectURL(url);
}

function applyImported(data) {
  let imported = 0;
  Object.keys(K).forEach(k => { if (data[k]) { save(K[k], data[k]); imported++; } });
  const oldMap = { cargo_boxes: K.boxes, cargo_rates: K.rates, cargo_settings: K.settings, cargo_companies: K.cargo, cargo_favorites: K.favorites, cargo_history: K.history, cargo_current_box: K.currentBox };
  Object.keys(oldMap).forEach(oldKey => {
    if (data[oldKey] && !data[oldMap[oldKey]]) { save(oldMap[oldKey], data[oldKey]); imported++; }
  });
  return imported;
}
function importAllData(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!confirm('Заменить все текущие данные данными из бэкапа?')) return;
      const n = applyImported(data);
      alert(`✅ Импортировано разделов: ${n}. Страница перезагрузится.`);
      setTimeout(() => location.reload(), 1000);
    } catch(err) { alert('❌ Ошибка файла: ' + err.message); }
  };
  r.readAsText(f);
}
function importFromText() {
  const raw = document.getElementById('importText').value.trim();
  if (!raw) { alert('Вставь текст бэкапа в поле выше'); return; }
  try {
    const data = JSON.parse(raw);
    if (!confirm('Заменить текущие данные вставленными?')) return;
    const n = applyImported(data);
    alert(`✅ Импортировано разделов: ${n}. Страница перезагрузится.`);
    setTimeout(() => location.reload(), 1000);
  } catch(err) { alert('❌ Не похоже на JSON: ' + err.message); }
}
function clearAllData() { if (!confirm('Удалить ВСЁ?')) return; Object.values(K).forEach(k => localStorage.removeItem(k)); alert('✅ Удалено'); setTimeout(() => location.reload(), 1000); }

function initApp() {
  const settings = load(K.settings, {});
  if (settings.dark) { document.body.classList.add('dark'); document.getElementById('darkToggle').checked = true; }
  if (settings.compact) { document.body.classList.add('compact'); document.getElementById('compactToggle').checked = true; }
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
  document.addEventListener('click', e => { if (!e.target.closest('.dd-wrap')) closeAllMenus(); });
  renderBoxesList(); renderCargoList();
}
