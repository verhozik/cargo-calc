/* ===== app.js: база, хранилище, безопасные миграции, навигация, демо-лимиты ===== */

const K = {
  rates: 'cargo_rates',
  history: 'cargo_history',
  settings: 'cargo_settings',
  cargo: 'cargo_companies',
  boxes: 'cargo_boxes',
  currentBox: 'cargo_current_box',
  favorites: 'cargo_favorites'
};
const SCHEMA = 4;
const RESCUE_PREFIX = 'cargo_rescue_';
const API_URL = 'https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
const TRIAL_DAYS = 14;

/* ---- демо-лимиты: проверка и визуальные баннеры ---- */
function getTrialInfo() {
  var nowMs = Date.now();
  var raw = localStorage.getItem('cargo_demo_start');
  var start = parseInt(raw, 10);
  if (!raw || !isFinite(start) || start <= 0 || start > nowMs) {
    start = nowMs;
    try { localStorage.setItem('cargo_demo_start', String(start)); } catch(e) {}
  }
  var daysPassed = Math.floor((nowMs - start) / (1000 * 60 * 60 * 24));
  return {
    isTrial: daysPassed < TRIAL_DAYS,
    daysPassed: daysPassed,
    daysLeft: Math.max(0, TRIAL_DAYS - daysPassed),
    demoStart: String(start)
  };
}

function isPaidUser() {
  return !!(localStorage.getItem('cargo_token') && localStorage.getItem('cargo_access') === '1');
}

function isFreeTierLocked() {
  if (isPaidUser()) return false;
  return !getTrialInfo().isTrial;
}

/* Демо-режим: экспорт и импорт запрещены */
function isDemoMode() {
  return window.location.search.indexOf('demo=1') > -1;
}

function checkDemoLimits() {
  if (isPaidUser()) return;
  var info = getTrialInfo();
  if (info.isTrial) {
    showTrialCounter(info.daysLeft);
  } else {
    showFreeTierLimits();
  }
}

function showTrialCounter(daysLeft) {
  var old = document.getElementById('freeTierBar'); if (old) old.remove();
  var bar = document.getElementById('trialCounterBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'trialCounterBar';
    bar.style.cssText = 'position:sticky;top:0;z-index:300;background:#E4EDE5;color:#2F5239;border:1px solid #3F6B4C;border-radius:3px;padding:8px 12px;margin-bottom:10px;font-size:13px;line-height:1.45';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  bar.innerHTML = '<b>Пробный период:</b> осталось ' + daysLeft + ' дн. полного доступа. <a href="index.html#price" style="color:#2F5239;font-weight:600;">Оформить подписку →</a>';
}

function showFreeTierLimits() {
  var old = document.getElementById('trialCounterBar'); if (old) old.remove();
  var bar = document.getElementById('freeTierBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'freeTierBar';
    bar.style.cssText = 'position:sticky;top:0;z-index:300;background:#FFF4E5;color:#B4503C;border:1px solid #B4503C;border-radius:3px;padding:8px 12px;margin-bottom:10px;font-size:13px;line-height:1.45';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  bar.innerHTML = '<b>Бесплатный тариф:</b> 1 коробка, без экспорта/печати. <a href="index.html#price" style="color:#B4503C;font-weight:600;">Подписка 299₽/мес →</a>';
}

function addLockIcons() {
  if (isPaidUser()) return;
  var info = getTrialInfo();
  if (info.isTrial) {
    document.querySelectorAll('[data-locked="1"]').forEach(function(btn) {
      btn.dataset.locked = '';
      btn.style.opacity = '';
      btn.style.cursor = '';
    });
    return;
  }
  var blockedKeywords = ['экспорт', 'импорт', 'печать', 'этикетк', 'резервн', 'бэкап', 'backup'];
  var buttons = document.querySelectorAll('button, .btn, [onclick]');
  buttons.forEach(function(btn) {
    var text = (btn.textContent || '').toLowerCase();
    var isBlocked = blockedKeywords.some(function(kw) { return text.indexOf(kw) > -1; });
    if (isBlocked && btn.dataset.locked !== '1') {
      btn.dataset.locked = '1';
      btn.style.opacity = '0.4';
      btn.style.cursor = 'not-allowed';
      btn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        alert('Эта функция доступна в подписке (299₽/мес). Оформите подписку для неограниченной работы.');
      };
    }
  });
}

const save = (k, d) => {
  try {
    localStorage.setItem(k, JSON.stringify(d));
    checkDemoLimits();
    syncToServer();
    return true;
  } catch(e) {
    if (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014) {
      console.error('QuotaExceeded:', e);
      if (typeof showFatal === 'function') {
        showFatal('⚠️ Память браузера заполнена. Удалите старые коробки или оформите подписку для облачной синхронизации.');
      } else {
        alert('⚠️ Память браузера заполнена.\n\nУдалите старые завершённые коробки или оформите подписку, чтобы включить облачную синхронизацию и снять ограничения.');
      }
    } else {
      console.error('Save error:', e);
      if (typeof showFatal === 'function') {
        showFatal('Не удалось сохранить: ' + e.message);
      }
    }
    return false;
  }
};

function syncToServer() {
  var token = localStorage.getItem('cargo_token');
  if (!token) return;
  var data = {};
  try {
    Object.values(K).forEach(function(key) {
      var raw = localStorage.getItem(key);
      if (raw !== null) data[key] = JSON.parse(raw);
    });
  } catch(e) {
    console.error('syncToServer parse error:', e);
    return;
  }
  fetch(API_URL + '/data', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({ data: data })
  }).catch(function(err) {
    console.warn('syncToServer failed:', err);
  });
}

const load = (k, def) => {
  try {
    const d = localStorage.getItem(k);
    return d ? JSON.parse(d) : def;
  } catch(e) {
    console.warn('load error for', k, e);
    return def;
  }
};

const round2 = n => Math.round(n * 100) / 100;
const round4 = n => Math.round(n * 10000) / 10000;
const money2 = x => String(round2(x));
const smart = x => String(round4(x));

let currentBoxId = null;

function formatNum(n) {
  if (isNaN(n) || n === 0) return '0.00';
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function rescueSnapshot(label) {
  try {
    const dump = {};
    Object.values(K).forEach(k => {
      const r = localStorage.getItem(k);
      if (r !== null) dump[k] = r;
    });
    if (!Object.keys(dump).length) return null;
    const id = RESCUE_PREFIX + Date.now();
    localStorage.setItem(id, JSON.stringify({
      label: label || 'авто',
      at: new Date().toISOString(),
      dump
    }));
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(RESCUE_PREFIX)) keys.push(k);
    }
    keys.sort().reverse().slice(12).forEach(k => localStorage.removeItem(k));
    return id;
  } catch(e) {
    console.error('rescueSnapshot error:', e);
    return null;
  }
}

function getBoxRates() {
  const g = id => {
    const e = document.getElementById(id);
    return e ? (parseFloat(e.value) || 0) : 0;
  };
  return {
    cny: g('boxRateCNY'),
    usdt: g('boxRateUSDT'),
    usd: g('boxRateUSD')
  };
}

function toRubWithRates(amount, currency, rates) {
  if (currency === 'RUB') return amount;
  if (currency === 'CNY') return amount * (rates.cny || 0);
  if (currency === 'USDT') return amount * (rates.usdt || 0);
  if (currency === 'USD') return amount * (rates.usd || 0);
  return 0;
}

function toRub(a, c) { return toRubWithRates(a, c, getBoxRates()); }
function rubToCny(r) { const c = getBoxRates().cny; return c ? r / c : 0; }
function rubToUsdt(r) { const u = getBoxRates().usdt; return u ? r / u : 0; }
function rubToUsd(r) { const u = getBoxRates().usd; return u ? r / u : 0; }

function migrateBox(box) {
  if (!box || typeof box !== 'object') return;
  const prev = parseInt(box.schema) || 0;
  if (prev >= SCHEMA) return;

  try {
    if (prev < 3) {
      (box.tracks || []).forEach(t => (t.items || []).forEach(i => {
        if ((i.weightTotal === undefined || i.weightTotal === '') && i.weight !== undefined) {
          i.weightTotal = smart((parseFloat(i.weight) || 0) * (parseInt(i.qty) || 1));
        }
      }));
    }

    if (prev < 4) {
      const cur = box.currencyPack || box.currencyCargo || 'CNY';
      const pack = (parseFloat(box.deliveryPack) || 0) + (parseFloat(box.deliveryFrame) || 0);
      if (pack && box.cargoPack === undefined) {
        box.cargoPack = String(round2(pack));
        box.cargoPackCur = cur;
      }
      const ins = parseFloat(box.deliveryIns) || 0;
      if (ins && box.cargoIns === undefined) {
        box.cargoIns = String(round2(ins));
        box.cargoInsCur = box.currencyIns || cur;
      }
      if (box.cargoTotal === undefined && box.deliveryCargo !== undefined) {
        box.cargoTotal = box.deliveryCargo;
        box.cargoTotalCur = box.currencyCargo || 'CNY';
      }
      if (box.cargoTotal === undefined) box.cargoTotal = '';
      if (box.cargoTotalCur === undefined) box.cargoTotalCur = 'CNY';
      ['cargoDel', 'cargoPack', 'cargoIns', 'cargoTrans', 'cargoOther'].forEach(k => {
        if (box[k] === undefined) box[k] = '';
        if (box[k + 'Cur'] === undefined) box[k + 'Cur'] = 'CNY';
      });
      if (box.showDims === undefined) {
        box.showDims = (box.tracks || []).some(t =>
          (parseFloat(t.length) || 0) || (parseFloat(t.width) || 0) || (parseFloat(t.height) || 0)
        );
      }
      if (box.showCommission === undefined) {
        box.showCommission = !!(parseFloat(box.commission) || parseFloat(box.tariffM3));
      }
      if (box.infoCollapsed === undefined) box.infoCollapsed = false;
      if (box.arrival === undefined) box.arrival = '';
    }

    box.schema = SCHEMA;
    const boxes = load(K.boxes, []);
    const idx = boxes.findIndex(b => b && b.id === box.id);
    if (idx !== -1) {
      boxes[idx] = box;
      save(K.boxes, boxes);
    }
  } catch(e) {
    console.error('migrateBox error:', e);
  }
}

function distMode(W, Mqty, Nqty) {
  if (Nqty === 0 && W > 0) return 'weight';
  if (Mqty === 0) return 'qty';
  return 'mixed';
}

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
  const rem = pool * (1 - W / B);
  return Nqty > 0 ? (qty / Nqty) * rem : 0;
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

function tariffSym(cur) {
  return cur === 'CNY' ? '¥' : cur === 'RUB' ? '₽' : cur === 'USD' ? '$' : '₮';
}

function detectMarketplace(url) {
  if (!url) return null;
  const u = String(url).toLowerCase();
  if (u.includes('taobao.com') || u.includes('tb.cn') || u.includes('tmall.com'))
    return { name: 'Taobao/Tmall', color: '#C4553B', letter: 'T' };
  if (u.includes('1688.com'))
    return { name: '1688', color: '#B9762F', letter: '1' };
  if (u.includes('poizon.com') || u.includes('dewu.com'))
    return { name: 'Poizon', color: '#3E7C4F', letter: 'P' };
  if (u.includes('pinduoduo.com') || u.includes('yangkeduo.com'))
    return { name: 'Pinduoduo', color: '#A8503C', letter: 'P' };
  if (u.includes('jd.com'))
    return { name: 'JD', color: '#8A3033', letter: 'J' };
  if (u.includes('aliexpress.com'))
    return { name: 'AliExpress', color: '#B4503C', letter: 'A' };
  return { name: 'Ссылка', color: '#3E6B8A', letter: 'L' };
}

function updateMpIcon(input) {
  const row = input.closest('.mp-row'); if (!row) return;
  const icon = row.querySelector('.mp-icon'); if (!icon) return;
  const mp = detectMarketplace(input.value);
  if (mp) {
    icon.style.background = mp.color;
    icon.textContent = mp.letter;
    icon.style.display = 'flex';
  } else {
    icon.style.display = 'none';
  }
}

function updateLinkButton(input) {
  const row = input.closest('.mp-row'); if (!row) return;
  const actions = row.querySelector('.mp-link-actions'); if (!actions) return;
  const url = input.value.trim();
  const old = actions.querySelector('.link-open-btn'); if (old) old.remove();
  if (url) {
    const btn = document.createElement('button');
    btn.className = 'btn-info btn-tiny link-open-btn';
    btn.innerHTML = ic('ext');
    btn.onclick = () => {
      const s = url.toLowerCase();
      if (s.startsWith('javascript:') || s.startsWith('vbscript:') || s.startsWith('data:text/html')) {
        console.warn('Blocked unsafe URL:', url);
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    };
    actions.insertBefore(btn, actions.firstChild);
  }
}

function compressImage(file, cb) {
  const r = new FileReader();
  r.onload = e => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        const M = 500;
        let w = img.width, h = img.height;
        if (w > h) {
          if (w > M) { h *= M / w; w = M; }
        } else {
          if (h > M) { w *= M / h; h = M; }
        }
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL('image/jpeg', 0.7));
      } catch(err) {
        console.error('compressImage error:', err);
      }
    };
    img.onerror = () => console.error('Image load error');
    img.src = e.target.result;
  };
  r.onerror = () => console.error('FileReader error');
  r.readAsDataURL(file);
}

function closeAllMenus() {
  document.querySelectorAll('.dropdown.open').forEach(d => d.classList.remove('open'));
}

const ST = {
  paid: ['st-paid', 'Оплачен'],
  warehouse: ['st-warehouse', 'Склад'],
  transit: ['st-transit', 'В пути'],
  received: ['st-received', 'Получен'],
  problem: ['st-problem', 'Проблема']
};

function renderBoxesList() {
  const list = document.getElementById('boxesList');
  if (!list) return;
  const raw = load(K.boxes, []);
  const boxes = Array.isArray(raw) ? raw.filter(b => b && typeof b === 'object') : [];
  if (!boxes.length) {
    list.innerHTML = `<div class="empty-state">${ic('box').replace('class="ic"', 'class="ic big"')}<p>Нет коробок</p><p style="font-size:11px;margin-top:6px;">Если данные пропали — открой <a href="recovery.html">восстановление данных</a>.</p></div>`;
    return;
  }
  const cargoList = load(K.cargo, []);
  list.innerHTML = boxes.map(b => {
    let sum = 0, broken = false;
    try {
      sum = typeof calcBoxTotal === 'function' ? calcBoxTotal(b) : 0;
    } catch(e) {
      broken = true;
    }
    const cargo = Array.isArray(cargoList) ? cargoList.find(c => c && c.id === b.cargoId) : null;
    const st = ST[b.status] || ST.paid;
    const trackCount = Array.isArray(b.tracks) ? b.tracks.length : (Array.isArray(b.items) ? 1 : 0);
    return `<div class="card" onclick="openBox(${b.id})" style="cursor:pointer;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:15px;"><span class="st-dot ${st[0]}"></span>${b.name || 'Без названия'}</div>
          <div style="font-size:11px;color:var(--text2);">${cargo ? cargo.name : 'Карго не выбрано'}${b.cellCode ? ' · ячейка ' + b.cellCode : ''} · ${trackCount} трек(ов)</div>
        </div>
        <div style="font-size:15px;font-weight:700;color:${broken ? 'var(--danger)' : 'var(--accent)'};white-space:nowrap;">${broken ? 'ошибка расчёта' : formatNum(sum) + ' ₽'}</div>
      </div>
    </div>`;
  }).join('');
}

function switchMode(mode) {
  document.querySelectorAll('.mode').forEach(m => m.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  const el = document.getElementById('mode' + mode);
  if (el) el.classList.add('active');
  document.querySelectorAll(`.tab[data-mode="${mode}"]`).forEach(t => t.classList.add('active'));
  try {
    if (mode === 'H' && typeof renderHistory === 'function') renderHistory();
    if (mode === 'G' && typeof renderCargoList === 'function') renderCargoList();
    if (mode === 'F' && typeof renderFavoritesList === 'function') renderFavoritesList();
    if (mode === 'boxes' && typeof renderBoxesList === 'function') renderBoxesList();
  } catch(e) {
    console.error('switchMode error:', e);
  }
}

function renderFavoritesList() {
  const fav = load(K.favorites, []);
  const list = document.getElementById('favList');
  if (!list) return;
  const arr = Array.isArray(fav) ? fav : [];
  if (!arr.length) {
    list.innerHTML = `<div class="empty-state">${ic('star').replace('class="ic"', 'class="ic big"')}<p>Избранное пусто</p><p style="font-size:11px;">Меню товара «⋮» → «В избранное».</p></div>`;
    return;
  }
  list.innerHTML = arr.map(f => {
    const photo = f.photos && f.photos[0] ? `<img src="${f.photos[0]}">` : '';
    return `<div class="fav-item">${photo}<div class="fav-item-info"><div class="fav-item-name">${f.name || 'Без названия'}</div><div class="fav-item-meta">${f.priceCNY ? f.priceCNY + ' ¥ (общая)' : ''} ${f.qty ? '· ' + f.qty + ' шт' : ''} ${f.weightTotal ? '· ' + f.weightTotal + ' кг' : ''}</div></div><div class="fav-item-actions"><button class="btn-secondary btn-tiny" onclick="addFavToCurrentBox(${f.id})" title="В открытую коробку">${ic('plus')}</button><button class="btn-danger btn-tiny" onclick="removeFavFromList(${f.id})" title="Удалить">${ic('trash')}</button></div></div>`;
  }).join('');
}

function addFavToCurrentBox(id) {
  const f = load(K.favorites, []).find(x => x.id === id);
  if (!f) return;
  if (!currentBoxId) {
    alert('Сначала открой коробку, куда добавить товар.');
    return;
  }
  const tracks = document.querySelectorAll('.track-card');
  if (!tracks.length) {
    alert('В открытой коробке нет треков — добавь трек.');
    return;
  }
  if (typeof addItem === 'function') addItem(tracks[tracks.length - 1], f);
  if (typeof saveCurrentBox === 'function') saveCurrentBox();
  alert('✅ Товар добавлен в последний трек открытой коробки.');
}

function removeFavFromList(id) {
  if (!confirm('Удалить из избранного?')) return;
  rescueSnapshot('удаление из избранного');
  save(K.favorites, load(K.favorites, []).filter(f => f.id !== id));
  renderFavoritesList();
}

function globalSearch() {
  const inp = document.getElementById('globalSearchInput');
  const res = document.getElementById('globalSearchResults');
  if (!inp || !res) return;
  const q = inp.value.toLowerCase().trim();
  if (!q) { res.innerHTML = ''; return; }
  const matches = [];
  load(K.boxes, []).forEach(box => {
    if (!box) return;
    (box.tracks || []).forEach(track => (track.items || []).forEach(item => {
      if ((item.name || '').toLowerCase().includes(q) ||
          (item.note || '').toLowerCase().includes(q) ||
          (track.trackCode || '').toLowerCase().includes(q)) {
        matches.push({ box, track, item });
      }
    }));
  });
  res.innerHTML = matches.length ? matches.slice(0, 20).map(m => {
    const photo = m.item.photos && m.item.photos[0] ? `<img src="${m.item.photos[0]}" class="search-result-photo">` : '';
    return `<div class="search-result-item" onclick="openBox(${m.box.id})">
      <div class="search-result-head">
        ${photo}
        <div class="search-result-info">
          <div class="search-result-name">${m.item.name || 'Без названия'}</div>
          <div class="search-result-meta">
            <span class="search-badge box">${ic('box')} ${m.box.name}</span>
            <span class="search-badge track">${ic('tag')} ${m.track.trackCode || 'Трек'}</span>
          </div>
        </div>
        <div class="search-result-price">${m.item.priceCNY ? formatNum(m.item.priceCNY) + ' ¥' : ''}</div>
      </div>
    </div>`;
  }).join('') : `<p class="field-hint" style="margin:6px 0 0;">Ничего не найдено.</p>`;
}

function saveSettings() {
  save(K.settings, {
    dark: document.body.classList.contains('dark'),
    compact: document.body.classList.contains('compact'),
    commission: document.getElementById('commissionRate') ? document.getElementById('commissionRate').value : ''
  });
}

function toggleDark() {
  document.body.classList.toggle('dark');
  saveSettings();
}

function toggleCompact() {
  document.body.classList.toggle('compact');
  saveSettings();
}

function toggleImportText() {
  const t = document.getElementById('importText');
  const b = document.getElementById('applyTextBtn');
  if (!t || !b) return;
  const show = t.style.display === 'none' || !t.style.display;
  t.style.display = show ? 'block' : 'none';
  b.style.display = show ? 'flex' : 'none';
  if (show) t.focus();
}

/* ---- экспорт / импорт (с проверкой тарифа и меткой владельца) ---- */
function exportAllData() {
  if (isDemoMode()) {
    alert('Экспорт данных недоступен в демо-версии. Зарегистрируйтесь и оформите подписку.');
    return;
  }
  if (isFreeTierLocked()) {
    alert('Экспорт данных недоступен на бесплатном тарифе. Оформите подписку (299₽/мес).');
    return;
  }
  const data = {};
  Object.keys(K).forEach(k => data[K[k]] = load(K[k], null));
  Object.keys(data).forEach(k => {
    if (data[k] === null) delete data[k];
  });
  // Метка владельца файла бэкапа
  data._ownerEmail = localStorage.getItem('cargo_email') || '';
  data._exportDate = new Date().toISOString();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cargo-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function normalizeImport(data) {
  if (!data || typeof data !== 'object') throw new Error('это не JSON-объект');
  if (Array.isArray(data)) return { [K.boxes]: data };
  const alias = {
    boxes: K.boxes,
    favorites: K.favorites,
    history: K.history,
    cargo: K.cargo,
    companies: K.cargo,
    rates: K.rates,
    settings: K.settings,
    currentBox: K.currentBox
  };
  const out = {};
  Object.keys(data).forEach(k => {
    const target = Object.values(K).includes(k) ? k : alias[k];
    if (target) out[target] = data[k];
  });
  if (!Object.keys(out).length) throw new Error('в файле нет ни одного знакомого раздела');
  if (out[K.boxes] && !Array.isArray(out[K.boxes])) throw new Error('раздел коробок должен быть массивом');
  return out;
}

function applyImported(data) {
  const norm = normalizeImport(data);
  rescueSnapshot('перед импортом');
  let n = 0;
  Object.keys(norm).forEach(k => {
    if (save(k, norm[k])) n++;
  });
  return {
    count: n,
    boxes: Array.isArray(norm[K.boxes]) ? norm[K.boxes].length : 0
  };
}

/* Проверка метки владельца: файл должен принадлежать текущему аккаунту */
function checkBackupOwner(data) {
  if (!data._ownerEmail) return true; // старые бэкапы без метки — пропускаем
  const currentEmail = localStorage.getItem('cargo_email') || '';
  if (!currentEmail) {
    alert('❌ Войдите в аккаунт, чтобы импортировать данные.');
    return false;
  }
  if (data._ownerEmail !== currentEmail) {
    alert('❌ Этот файл бэкапа принадлежит другому аккаунту (' + data._ownerEmail + ').\n\nИмпорт данных с другого аккаунта невозможен. Войдите под тем email, под которым был сделан бэкап.');
    return false;
  }
  return true;
}

function importAllData(e) {
  if (isDemoMode()) {
    alert('Импорт данных недоступен в демо-версии. Зарегистрируйтесь и оформите подписку.');
    e.target.value = '';
    return;
  }
  if (isFreeTierLocked()) {
    alert('Импорт данных недоступен на бесплатном тарифе. Оформите подписку (299₽/мес).');
    e.target.value = '';
    return;
  }
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const data = JSON.parse(String(ev.target.result).replace(/^\uFEFF/, ''));
      // Проверка метки владельца
      if (!checkBackupOwner(data)) {
        e.target.value = '';
        return;
      }
      const probe = normalizeImport(data);
      const cnt = Array.isArray(probe[K.boxes]) ? probe[K.boxes].length : 0;
      if (!confirm(`В файле ${cnt} коробок. Заменить текущие данные? Текущее состояние уйдёт в резервную копию.`)) {
        e.target.value = '';
        return;
      }
      const r2 = applyImported(data);
      alert(`✅ Восстановлено разделов: ${r2.count}, коробок: ${r2.boxes}.`);
      location.reload();
    } catch(err) {
      alert('❌ ' + err.message + '\n\nПопробуй «Импорт текстом» или открой recovery.html');
    }
    e.target.value = '';
  };
  r.onerror = () => alert('❌ Не удалось прочитать файл');
  r.readAsText(f);
}

function importFromText() {
  if (isDemoMode()) {
    alert('Импорт данных недоступен в демо-версии. Зарегистрируйтесь и оформите подписку.');
    return;
  }
  if (isFreeTierLocked()) {
    alert('Импорт данных недоступен на бесплатном тарифе. Оформите подписку (299₽/мес).');
    return;
  }
  const t = document.getElementById('importText');
  const raw = t ? t.value.trim() : '';
  if (!raw) {
    alert('Вставь текст бэкапа в поле выше');
    return;
  }
  try {
    const data = JSON.parse(raw.replace(/^\uFEFF/, ''));
    // Проверка метки владельца
    if (!checkBackupOwner(data)) return;
    const probe = normalizeImport(data);
    const cnt = Array.isArray(probe[K.boxes]) ? probe[K.boxes].length : 0;
    if (!confirm(`В тексте ${cnt} коробок. Заменить текущие данные? Текущее состояние уйдёт в резервную копию.`)) return;
    const r = applyImported(data);
    alert(`✅ Восстановлено разделов: ${r.count}, коробок: ${r.boxes}.`);
    location.reload();
  } catch(err) {
    alert('❌ ' + err.message + '\n\nСкопируй файл целиком, от первой { до последней }.');
  }
}

function clearAllData() {
  if (!confirm('Удалить ВСЁ? Сначала сделай экспорт.')) return;
  rescueSnapshot('перед полной очисткой');
  Object.values(K).forEach(k => localStorage.removeItem(k));
  localStorage.removeItem('cargo_demo_start');
  alert('✅ Удалено. Резервная копия сохранена — её можно вернуть через recovery.html');
  location.reload();
}

function showFatal(msg) {
  if (document.getElementById('fatalBar')) return;
  const bar = document.createElement('div');
  bar.id = 'fatalBar';
  bar.style.cssText = 'position:sticky;top:0;z-index:300;background:#F7E7E3;color:#B4503C;border:1px solid #B4503C;border-radius:3px;padding:10px 12px;margin-bottom:10px;font-size:13px;line-height:1.45';
  bar.innerHTML = `<b>Часть интерфейса не загрузилась.</b> ${String(msg).slice(0, 180)}<br><a href="recovery.html" style="color:#B4503C;font-weight:600;">Открыть восстановление данных</a> — там видно, что реально сохранено, и можно скачать дамп.`;
  document.body.insertBefore(bar, document.body.firstChild);
}

window.addEventListener('error', e => {
  if (e && e.message) showFatal(e.message);
});

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => {
          console.log('✅ SW зарегистрирован:', reg.scope);
        })
        .catch(err => {
          console.warn('⚠️ Ошибка регистрации SW:', err);
        });
    });
  }
}

function initApp() {
  try {
    if (!localStorage.getItem('cargo_rescue_boot')) {
      rescueSnapshot('первый запуск версии');
      try { localStorage.setItem('cargo_rescue_boot', '1'); } catch(e) {}
    }

    const settings = load(K.settings, {}) || {};
    if (settings.dark) {
      document.body.classList.add('dark');
      const t = document.getElementById('darkToggle');
      if (t) t.checked = true;
    }
    if (settings.compact) {
      document.body.classList.add('compact');
      const t = document.getElementById('compactToggle');
      if (t) t.checked = true;
    }
    const cr = document.getElementById('commissionRate');
    if (cr && settings.commission) cr.value = settings.commission;

    const def = load(K.rates, {}) || {};
    const set = (id, v) => {
      const e = document.getElementById(id);
      if (e) e.value = v;
    };
    set('defaultRateCNY', def.cny || '12.5');
    set('defaultRateUSDT', def.usdt || '92.0');
    set('defaultRateUSD', def.usd || '90.0');
    set('rateA_cny', def.cny || '12.5');

    if (cr) {
      cr.addEventListener('input', () => {
        saveSettings();
        if (typeof scheduleRecalc === 'function') scheduleRecalc();
      });
    }

    ['defaultRateCNY', 'defaultRateUSDT', 'defaultRateUSD'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => save(K.rates, {
        cny: document.getElementById('defaultRateCNY').value,
        usdt: document.getElementById('defaultRateUSDT').value,
        usd: document.getElementById('defaultRateUSD').value
      }));
    });

    document.addEventListener('click', e => {
      if (!e.target.closest('.dd-wrap')) closeAllMenus();
    });

    loadFromServer();
    renderBoxesList();
    if (typeof syncToServer === 'function') syncToServer();
    if (typeof renderCargoList === 'function') renderCargoList();
    checkDemoLimits();
    setTimeout(addLockIcons, 1000);
    setInterval(addLockIcons, 5000);

    registerServiceWorker();

  } catch(e) {
    showFatal(e.message);
    console.error('initApp error:', e);
  }
}

function loadFromServer() {
  var token = localStorage.getItem('cargo_token');
  if (!token) return;
  fetch(API_URL + '/data', {
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(r) {
    if (!r.ok) return null;
    return r.json();
  })
  .then(function(d) {
    if (!d || !d.data) return;
    var keys = Object.keys(d.data);
    if (!keys.length) return;
    keys.forEach(function(k) {
      try {
        localStorage.setItem(k, JSON.stringify(d.data[k]));
      } catch(e) {
        console.warn('loadFromServer setItem error for', k, e);
      }
    });
  })
  .catch(function(err) {
    console.warn('loadFromServer failed:', err);
  });
}
