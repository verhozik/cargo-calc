/* ===== calc.js: расчёт, разбивка расходов, распределение по весу, история ===== */
let recalcTimer = null;
function scheduleRecalc(){ clearTimeout(recalcTimer); recalcTimer = setTimeout(recalc, 60); }
function getCurrentBox(){ return load(K.boxes, []).find(b => b.id === currentBoxId); }

const DIMK = 'cargo_dims_v1';
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const elVal = id => { const e = document.getElementById(id); return e ? e.value : ''; };
function dimStore(){ const s = load(DIMK, {}) || {}; if(!s.t) s.t = {}; if(!s.b) s.b = {}; return s; }
function trackDimsOn(boxId, t){
  const s = dimStore(), k = boxId + ':' + t.id;
  if (s.t[k] !== undefined) return !!s.t[k];
  return (num(t.length) || num(t.width) || num(t.height)) > 0;
}
function setTrackDims(boxId, tid, on){ const s = dimStore(); s.t[boxId + ':' + tid] = !!on; save(DIMK, s); }
function boxDimsOf(boxId){ const s = dimStore(); return s.b[boxId] || { l:'', w:'', h:'' }; }
function setBoxDims(boxId, d){ const s = dimStore(); s.b[boxId] = d; save(DIMK, s); }

/* ---------- деньги ---------- */
function cargoParts(o, r){
  return {
    total: toRubWithRates(num(o.cargoTotal), o.cargoTotalCur || 'CNY', r),
    del:   toRubWithRates(num(o.cargoDel),   o.cargoDelCur   || 'CNY', r),
    pack:  toRubWithRates(num(o.cargoPack),  o.cargoPackCur  || 'CNY', r),
    ins:   toRubWithRates(num(o.cargoIns),   o.cargoInsCur   || 'CNY', r),
    trans: toRubWithRates(num(o.cargoTrans), o.cargoTransCur || 'CNY', r),
    other: toRubWithRates(num(o.cargoOther), o.cargoOtherCur || 'CNY', r)
  };
}
function cargoLineOf(o, r){
  const p = cargoParts(o, r);
  const sum = p.del + p.pack + p.ins + p.trans + p.other;
  return { p, sum, line: Math.max(p.total, sum), fromTotal: p.total > sum && p.total > 0 };
}
/* Распределение: с весом — пропорционально весу; без веса — поровну между собой */
function splitPool(pool, list, W, M, Nn, entered){
  if (pool <= 0 || !list.length) return list.map(() => 0);
  if (M === 0) return list.map(x => Nn > 0 ? (x.q / Nn) * pool : 0);
  const avg = W / M;
  const B = entered > 0 ? Math.max(entered, W) : W + Nn * avg;
  const rest = pool * (1 - W / B);
  return list.map(x => x.w > 0 ? (x.w / B) * pool : (Nn > 0 ? (x.q / Nn) * rest : 0));
}
function splitLabel(M, Nn){
  if (M === 0) return 'поровну между всеми (вес не указан)';
  if (Nn === 0) return 'пропорционально весу';
  return 'с весом — по весу, без веса (' + Nn + ' шт) — остаток поровну';
}

/* ---------- метрики трека ---------- */
function trackMetrics(b, t, r){
  let W = 0, M = 0, Nn = 0, goods = 0, pieces = 0, def = 0;
  (t.items || []).forEach(i => {
    const q = parseInt(i.qty) || 1;
    if (i.defect){ def += q; return; }
    const w = num(i.weightTotal);
    W += w; if (w > 0) M += q; else Nn += q;
    pieces += q;
    goods += num(i.priceRUB) || num(i.priceCNY) * (num(i.customRate) || r.cny);
  });
  const pack = num(t.weight), eff = Math.max(pack, W);
  const on = trackDimsOn(b.id, t);
  const vol = on ? (num(t.length) * num(t.width) * num(t.height)) / 1e6 : 0;
  const dens = vol > 0 ? eff / vol : 0;
  return { W, M, Nn, goods, pieces, def, pack, eff, vol, dens, on };
}

/* ---------- главный расчёт коробки ---------- */
function computeBox(b, o, r, bd){
  const thr = num(b.densityThreshold) || 100;
  const m3 = toRubWithRates(num(b.tariffM3), b.tariffM3Cur || 'USD', r);
  const tariff = b.tariff && num(b.tariff.amount) > 0 ? b.tariff : null;
  const tRub = tariff ? toRubWithRates(num(tariff.amount), tariff.currency, r) : 0;
  const cl = cargoLineOf(o, r);
  const tk = toRubWithRates(num(o.tk), o.tkCur || 'CNY', r);
  const extra = toRubWithRates(num(o.extra), o.extraCur || 'CNY', r);
  const commPct = num(b.commission) || num(elVal('commissionRate'));
  const boxEntered = num(b.totalWeight);

  const tracks = (b.tracks || []).map(t => ({ t, m: trackMetrics(b, t, r), china: num(t.chinaDelivery) * (r.cny || 0) }));
  let W = 0, M = 0, Nn = 0, effSum = 0, volSum = 0, goods = 0, pieces = 0, def = 0, china = 0, estSum = 0;
  tracks.forEach(x => {
    W += x.m.W; M += x.m.M; Nn += x.m.Nn; effSum += x.m.eff; volSum += x.m.vol;
    goods += x.m.goods; pieces += x.m.pieces; def += x.m.def; china += x.china;
    x.byVol = x.m.vol > 0 && x.m.dens > 0 && x.m.dens < thr && m3 > 0;
    x.est = x.byVol ? x.m.vol * m3 : x.m.eff * tRub;
    estSum += x.est;
  });

  const boxVol = bd.on ? (num(bd.l) * num(bd.w) * num(bd.h)) / 1e6 : 0;
  const boxEff = Math.max(boxEntered, effSum);
  const boxDens = boxVol > 0 ? boxEff / boxVol : 0;
  const boxByVol = boxVol > 0 && boxDens > 0 && boxDens < thr && m3 > 0;
  const boxEst = boxByVol ? boxVol * m3 : boxEff * tRub;

  let prelim = false, cargoLine = cl.line, basis = '';
  if (cargoLine === 0 && tRub + m3 > 0){
    if (bd.on && boxVol > 0){ cargoLine = boxEst; basis = boxByVol ? 'объём коробки' : 'вес коробки'; }
    else if (estSum > 0){ cargoLine = estSum; basis = 'сумма по трекам'; }
    prelim = cargoLine > 0;
  }
  const boxPool = cargoLine + tk + extra;

  /* плоский список товаров для распределения общих расходов */
  const flat = [];
  tracks.forEach((x, ti) => (x.t.items || []).forEach((it, ii) => {
    if (it.defect) return;
    flat.push({ ti, ii, it, w: num(it.weightTotal), q: parseInt(it.qty) || 1 });
  }));
  const shCargo = splitPool(cargoLine, flat, W, M, Nn, boxEntered);
  const shTk    = splitPool(tk,        flat, W, M, Nn, boxEntered);
  const shExtra = splitPool(extra,     flat, W, M, Nn, boxEntered);
  const map = {};
  flat.forEach((f, i) => { map[f.ti + ':' + f.ii] = { cargo: shCargo[i], tk: shTk[i], extra: shExtra[i] }; });

  let total = 0, margin = 0, revenue = 0;
  const rows = tracks.map((x, ti) => {
    const list = (x.t.items || []).filter(i => !i.defect).map(i => ({ w: num(i.weightTotal), q: parseInt(i.qty) || 1 }));
    const shChina = splitPool(x.china, list, x.m.W, x.m.M, x.m.Nn, x.m.pack);
    let ci = 0, sub = 0, tCargo = 0, tTk = 0, tExtra = 0, tComm = 0, tGoods = 0;
    const items = (x.t.items || []).map((it, ii) => {
      const q = parseInt(it.qty) || 1;
      const price = num(it.priceRUB) || num(it.priceCNY) * (num(it.customRate) || r.cny);
      if (it.defect) return { it, q, defect: true, total: 0, per: 0, price, dT: 0, dCargo: 0, dTk: 0, dExtra: 0, cm: 0, rev: 0, marg: 0, w: num(it.weightTotal) };
      const dT = shChina[ci++] || 0;
      const sh = map[ti + ':' + ii] || { cargo: 0, tk: 0, extra: 0 };
      const cm = price * commPct / 100;
      const tot = price + dT + sh.cargo + sh.tk + sh.extra + cm;
      const rev = num(it.targetPrice) * q, marg = rev > 0 ? rev - tot : 0;
      sub += tot; total += tot; margin += marg; revenue += rev;
      tCargo += sh.cargo; tTk += sh.tk; tExtra += sh.extra; tComm += cm; tGoods += price;
      return { it, q, defect: false, total: tot, per: q > 0 ? tot / q : 0, price, dT,
        dCargo: sh.cargo, dTk: sh.tk, dExtra: sh.extra, cm, rev, marg, w: num(it.weightTotal) };
    });
    return { x, items, sub, tCargo, tTk, tExtra, tComm, tGoods };
  });

  const missing = [];
  rows.forEach(rw => rw.items.forEach(d => { if (!d.defect && d.w <= 0) missing.push({ name: d.it.name || 'Без названия', code: rw.x.t.trackCode || 'Трек' }); }));

  return { r, thr, m3, tariff, tRub, cl, tk, extra, commPct, boxEntered, boxVol, boxEff, boxDens, boxByVol, boxEst,
    estSum, cargoLine, prelim, basis, boxPool, W, M, Nn, effSum, volSum, goods, pieces, def, china, total, margin, revenue,
    rows, missing, splitBox: splitLabel(M, Nn), noWeight: !!tariff && cargoLine === 0 };
}

/* ---------- итог коробки для списка ---------- */
function calcBoxTotal(b){
  try {
    const r = { cny: num(b.rateCNY), usdt: num(b.rateUSDT), usd: num(b.rateUSD) };
    const o = { cargoTotal: b.cargoTotal, cargoTotalCur: b.cargoTotalCur, cargoDel: b.cargoDel, cargoDelCur: b.cargoDelCur,
      cargoPack: b.cargoPack, cargoPackCur: b.cargoPackCur, cargoIns: b.cargoIns, cargoInsCur: b.cargoInsCur,
      cargoTrans: b.cargoTrans, cargoTransCur: b.cargoTransCur, cargoOther: b.cargoOther, cargoOtherCur: b.cargoOtherCur,
      tk: b.deliveryTK, tkCur: b.currencyTK, extra: b.deliveryExtra, extraCur: b.currencyExtra };
    const bd = boxDimsOf(b.id); bd.on = !!b.showDims;
    return computeBox(b, o, r, bd).total;
  } catch(e){ return 0; }
}

function calcA(){
  const rate = num(elVal('rateA_cny')), price = num(elVal('priceA')), weight = num(elVal('weightA')), dr = num(elVal('rateA'));
  if (!rate || !price || !weight || !dr){ alert('Заполни все поля!'); return; }
  const dc = weight * dr;
  document.getElementById('resultsA').innerHTML = `<div class="result-box"><div class="result-item" style="display:block"><h3>Себестоимость</h3><p>Цена: ${formatNum(price)} ¥ · Доставка: ${formatNum(dc)} ¥</p><p class="result-total">${formatNum((price + dc) * rate)} ₽</p></div></div>`;
}

/* ---------- живой расчёт ---------- */
function recalc(){
  if (!currentBoxId) return;
  const box = getCurrentBox(); if (!box) return;
  const cards = Array.from(document.querySelectorAll('.track-card'));
  if (!cards.length){ document.getElementById('results').innerHTML = ''; return; }

  const r = getBoxRates();
  const o = { cargoTotal: elVal('boxCargoTotal'), cargoTotalCur: elVal('boxCargoTotalCur'),
    cargoDel: elVal('boxCargoDel'), cargoDelCur: elVal('boxCargoDelCur'),
    cargoPack: elVal('boxCargoPack'), cargoPackCur: elVal('boxCargoPackCur'),
    cargoIns: elVal('boxCargoIns'), cargoInsCur: elVal('boxCargoInsCur'),
    cargoTrans: elVal('boxCargoTrans'), cargoTransCur: elVal('boxCargoTransCur'),
    cargoOther: elVal('boxCargoOther'), cargoOtherCur: elVal('boxCargoOtherCur'),
    tk: elVal('boxDeliveryTK'), tkCur: elVal('boxCurrencyTK'),
    extra: elVal('boxDeliveryExtra'), extraCur: elVal('boxCurrencyExtra') };

  const bLive = Object.assign({}, box, {
    totalWeight: elVal('boxTotalWeight'), commission: elVal('boxCommission'),
    densityThreshold: elVal('boxDensityThreshold'), tariffM3: elVal('boxTariffM3'), tariffM3Cur: elVal('boxTariffM3Cur'),
    tariff: getSelectedTariff(), showDims: (typeof boxUI !== 'undefined' ? boxUI.showDims : box.showDims),
    tracks: cards.map(c => ({
      id: c.dataset.trackId,
      trackCode: c.querySelector('.trackCode').value,
      weight: c.querySelector('.trackWeight').value,
      chinaDelivery: c.querySelector('.trackChinaDelivery').value,
      length: c.querySelector('.trackLength').value,
      width: c.querySelector('.trackWidth').value,
      height: c.querySelector('.trackHeight').value,
      items: Array.from(c.querySelectorAll('.item-card')).map(collectItemData)
    }))
  });
  const bd = boxDimsOf(box.id); bd.on = !!bLive.showDims;
  const c = computeBox(bLive, o, r, bd);

  /* живые блоки товаров и треков */
  cards.forEach((card, ti) => {
    const rw = c.rows[ti]; if (!rw) return;
    const itemEls = Array.from(card.querySelectorAll('.item-card'));
    itemEls.forEach((el, ii) => {
      const d = rw.items[ii]; if (!d) return;
      let live = el.querySelector('.item-live');
      if (!live){ live = document.createElement('div'); live.className = 'item-live'; el.appendChild(live); }
      const per = el.querySelector('.itemCostPer'); if (per) per.value = d.per ? money2(d.per) : '';
      live.innerHTML = itemLive(d);
    });
    const warn = card.querySelector('.track-warn');
    if (warn){
      const parts = [];
      if (rw.x.m.Nn > 0) parts.push(`${ic('scale')} Без веса: ${rw.x.m.Nn} шт — их доля делится поровну`);
      if (rw.x.m.on && rw.x.m.vol > 0) parts.push(`${ic('box')} Объём ${formatNum(rw.x.m.vol)} м³ · плотность ${formatNum(rw.x.m.dens)} кг/м³${rw.x.byVol ? ' — ниже порога, считаем по объёму' : ''}`);
      warn.innerHTML = parts.join(' &nbsp;·&nbsp; ');
      warn.style.display = parts.length ? '' : 'none';
    }
    let tl = card.querySelector('.track-live');
    if (!tl){ tl = document.createElement('div'); tl.className = 'track-live'; card.insertBefore(tl, card.querySelector('.track-minimize')); }
    tl.innerHTML = trackLive(rw, c);
  });

  const expected = parseInt(elVal('boxTracksCount')) || 0;
  const d = {
    items: c.rows.flatMap(rw => rw.items.map(x => ({
      name: x.it.name, priceCNY: x.it.priceCNY, priceRub: x.price, weight: x.w, volume: 0, qty: x.q,
      totalRub: x.total, costPer: x.per, marketplaceUrl: x.it.marketplaceUrl, note: x.it.note,
      rate: num(x.it.customRate), defect: x.defect, targetPrice: x.it.targetPrice,
      trackCode: rw.x.t.trackCode, deliveryShareTrack: x.dT, deliveryShareBox: x.dCargo + x.dTk + x.dExtra,
      commissionRub: x.cm, subtotalRub: x.price, revenue: x.rev
    }))),
    tracks: c.rows.map(rw => ({ trackCode: rw.x.t.trackCode, totalRub: rw.sub, deliveryRub: rw.x.china,
      deliveryCNY: num(rw.x.t.chinaDelivery), prelim: rw.x.est, prelimBy: rw.x.byVol ? 'объём' : 'вес',
      weight: rw.x.m.pack, volume: rw.x.m.vol,
      items: rw.items.map(x => ({ name: x.it.name, priceCNY: x.it.priceCNY, priceRub: x.price, weight: x.w, volume: 0,
        qty: x.q, totalRub: x.total, costPer: x.per, marketplaceUrl: x.it.marketplaceUrl, note: x.it.note,
        rate: num(x.it.customRate), defect: x.defect, targetPrice: x.it.targetPrice, trackCode: rw.x.t.trackCode,
        deliveryShareTrack: x.dT, deliveryShareBox: x.dCargo + x.dTk + x.dExtra, commissionRub: x.cm, subtotalRub: x.price, revenue: x.rev })) })),
    totals: { rub: c.total, cny: rubToCny(c.total), usd: rubToUsd(c.total), usdt: rubToUsdt(c.total) },
    commission: c.commPct, commissionEff: c.commPct, boxName: box.name, boxDate: box.date, boxArrival: box.arrival,
    countedItems: c.pieces, uncounedItems: c.def, countedRub: c.total, cnyRate: r.cny,
    goodsRub: c.goods, chinaRub: c.china, cargoLine: c.cargoLine, cargoSub: c.cl.p, cargoSubSum: c.cl.sum, cargoTotalEntered: c.cl.total,
    tracksActual: cards.length, tracksExpected: expected, missingTracks: expected > 0 ? Math.max(0, expected - cards.length) : 0,
    boxDelivery: { cargo: c.cargoLine, tk: c.tk, pack: c.cl.p.pack, frame: 0, ins: c.cl.p.ins, extra: c.extra, total: c.boxPool },
    prelimTotal: c.prelim ? c.cargoLine : 0, boxWeight: c.effSum, boxVolume: c.volSum + c.boxVol,
    isPreliminary: c.prelim, tariffNoWeight: c.noWeight, cellCode: box.cellCode, tariff: c.tariff, missingWeight: c.missing,
    calc: c
  };
  window._lastCalcData = d;
  document.getElementById('results').innerHTML = renderSummaryHTML(d, false);
  const vol = document.getElementById('boxDimsVol');
  if (vol) vol.value = bd.on ? formatNum(c.boxVol) + ' м³' : 'габариты выключены';
}

function itemLive(d){
  if (d.defect) return `<div class="live-main"><span style="color:var(--danger);font-weight:600;">${ic('alert')} Брак — исключён из расчёта</span></div>`;
  const del = d.dT + d.dCargo + d.dTk + d.dExtra;
  let mg = '';
  if (num(d.it.targetPrice) > 0){
    const p = d.rev > 0 ? (d.marg / d.rev * 100) : 0;
    mg = `<div class="live-margin" style="color:${d.marg >= 0 ? 'var(--accent)' : 'var(--danger)'}">${ic('trend')} Маржа: ${formatNum(d.marg)} ₽ (${p.toFixed(1)}%) · выручка ${formatNum(d.rev)} ₽</div>`;
  }
  return `<div class="live-main" onclick="this.nextElementSibling.classList.toggle('show')">
      <span class="live-total">${ic('coins')} ${formatNum(d.total)} ₽</span>
      <span class="live-del">${d.q > 1 ? money2(d.per) + ' ₽/шт ' : ''}${del > 0 ? '· доставка ' + formatNum(del) + ' ₽' : ''}</span>
      <span class="live-arrow" style="color:var(--text3)">${ic('chev-d')}</span>
    </div>
    <div class="live-bd">
      <p>· ${d.q > 1 ? d.q + ' шт · ' + formatNum(d.w) + ' кг (' + smart(d.w / d.q) + ' кг/шт)' : 'Вес ' + formatNum(d.w) + ' кг'}${d.w <= 0 ? ' — доля поровну' : ' — доля по весу'}</p>
      <p>· Товар: ${formatNum(d.price)} ₽</p>
      ${d.dT > 0 ? `<p>· Доставка по Китаю: ${formatNum(d.dT)} ₽</p>` : ''}
      ${d.dCargo > 0 ? `<p>· Доставка карго: ${formatNum(d.dCargo)} ₽</p>` : ''}
      ${d.dTk > 0 ? `<p>· Доставка ТК: ${formatNum(d.dTk)} ₽</p>` : ''}
      ${d.dExtra > 0 ? `<p>· Прочее: ${formatNum(d.dExtra)} ₽</p>` : ''}
      ${d.cm > 0 ? `<p>· Комиссия: ${formatNum(d.cm)} ₽</p>` : ''}
      <p><b>ИТОГО ${formatNum(d.total)} ₽</b>${d.q > 1 ? ' (' + money2(d.per) + ' ₽/шт)' : ''}</p>
    </div>${mg}`;
}

function trackLive(rw, c){
  const m = rw.x.m, L = [];
  L.push(`<div class="tl-break"><span>${ic('bag')} Товары трека</span><b>${formatNum(rw.tGoods)} ₽</b></div>`);
  if (rw.x.china > 0) L.push(`<div class="tl-break"><span>${ic('truck2')} Доставка по Китаю (${formatNum(num(rw.x.t.chinaDelivery))} ¥)</span><b>${formatNum(rw.x.china)} ₽</b></div>`);
  if (rw.tCargo + rw.tTk + rw.tExtra > 0){
    L.push(`<div class="tl-break" style="border-top:1px dashed var(--border);padding-top:4px;margin-top:4px"><span>${ic('wallet')} Общие расходы — доля трека</span><b>${formatNum(rw.tCargo + rw.tTk + rw.tExtra)} ₽</b></div>`);
    if (rw.tCargo > 0) L.push(`<div class="tl-break tl-sub2"><span>· доставка карго${c.prelim ? ' (по тарифу)' : ''}</span><b>${formatNum(rw.tCargo)} ₽</b></div>`);
    if (rw.tTk > 0) L.push(`<div class="tl-break tl-sub2"><span>· доставка ТК</span><b>${formatNum(rw.tTk)} ₽</b></div>`);
    if (rw.tExtra > 0) L.push(`<div class="tl-break tl-sub2"><span>· прочее</span><b>${formatNum(rw.tExtra)} ₽</b></div>`);
  }
  if (rw.tComm > 0) L.push(`<div class="tl-break"><span>${ic('percent')} Комиссия ${c.commPct}%</span><b>${formatNum(rw.tComm)} ₽</b></div>`);
  const notes = [];
  notes.push(`${ic('scale')} Вес трека ${formatNum(m.eff)} кг (упаковка ${formatNum(m.pack)} / товары ${formatNum(m.W)})`);
  notes.push(`Общие расходы: ${c.splitBox}`);
  if (m.Nn > 0 && rw.x.china > 0) notes.push(`Китай: ${splitLabel(m.M, m.Nn)}`);
  if (m.on && m.vol > 0) notes.push(`${ic('box')} Объём ${formatNum(m.vol)} м³ · плотность ${formatNum(m.dens)} кг/м³ · ${rw.x.byVol ? 'объёмный тариф' : 'весовой тариф'}`);
  if (c.prelim && rw.x.est > 0) notes.push(`${ic('alert')} Оценка по тарифу: ${formatNum(rw.x.est)} ₽ (${rw.x.byVol ? 'объём' : 'вес'})`);
  return `<div class="tl-lines">${L.join('')}<p class="hint" style="margin-top:6px">${notes.join('<br>')}</p></div>
    <div class="tl-subtotal"><span>Подитог по треку</span><span>${formatNum(rw.sub)} ₽</span></div>`;
}

/* ---------- сводка ---------- */
function switchSumCur(sel){
  const val = sel.parentElement.querySelector('.sum-val');
  const rub = num(val.dataset.rub), cur = sel.value, r = getBoxRates();
  let out = rub, sym = '₽';
  if (cur === 'CNY'){ out = r.cny ? rub / r.cny : 0; sym = '¥'; }
  else if (cur === 'USD'){ out = r.usd ? rub / r.usd : 0; sym = '$'; }
  else if (cur === 'USDT'){ out = r.usdt ? rub / r.usdt : 0; sym = '₮'; }
  val.textContent = formatNum(out) + ' ' + sym;
}
const curSel = () => `<select onchange="switchSumCur(this)"><option value="RUB">₽</option><option value="CNY">¥</option><option value="USD">$</option><option value="USDT">₮</option></select>`;
const sumRow = (label, rub) => `<div class="sum-row"><span class="sum-label">${label}</span><b class="sum-val" data-rub="${rub}">${formatNum(rub)} ₽</b>${curSel()}</div>`;
function toggleCargoSummary(){ const el = document.getElementById('cargoSummarySub'); if (el) el.classList.toggle('opt-hidden'); }

function renderSummaryHTML(d, isHistory){
  const dlv = d.boxDelivery || {}, sub = d.cargoSub || {};
  let html = '<div class="result-box" style="margin-top:12px;">';
  if (d.missingWeight && d.missingWeight.length){
    const shown = d.missingWeight.slice(0, 5).map(m => `«${m.name}» (${m.code || m.trackCode})`).join(', ');
    const more = d.missingWeight.length > 5 ? ` и ещё ${d.missingWeight.length - 5}` : '';
    html += `<div class="prelim-notice danger">${ic('alert')}<div><b>Без веса:</b> ${shown}${more}. Их доля общих расходов делится поровну между собой.</div></div>`;
  }
  if (d.isPreliminary){
    const c = d.calc;
    html += `<div class="prelim-notice">${ic('info')}<div><b>Предварительно по тарифу:</b> строка «Карго» и подпункты пустые. Основа — ${c ? c.basis : 'вес'}: ${formatNum(d.cargoLine)} ₽. ТК и прочее учтены сверху.</div></div>`;
  } else if (d.tariffNoWeight){
    html += `<div class="prelim-notice">${ic('info')}<div>Тариф выбран, но нет ни суммы карго, ни веса. Заполни «Карго» или вес коробки.</div></div>`;
  }
  html += `<div class="result-item total-box"><div class="result-info">
    <h3>${ic('coins')} ${d.isPreliminary ? 'Предварительная' : 'Общая'} стоимость</h3>
    <p class="result-total" style="font-size:20px;">${formatNum(d.totals.rub)} ₽</p>`;
  if ((d.goodsRub || 0) > 0) html += sumRow(ic('bag') + ' Стоимость товаров', d.goodsRub);
  const subRows = [];
  if (sub.del > 0) subRows.push(sumRow('Доставка', sub.del));
  if (sub.pack > 0) subRows.push(sumRow('Упаковка (мешок, уголки, коробка, обрешётка)', sub.pack));
  if (sub.ins > 0) subRows.push(sumRow('Страховка', sub.ins));
  if (sub.trans > 0) subRows.push(sumRow('Перевалка', sub.trans));
  if (sub.other > 0) subRows.push(sumRow('Другое', sub.other));
  const canOpen = subRows.length > 0;
  if ((d.cargoLine || 0) > 0 || canOpen){
    html += `<div class="sum-row"><span class="sum-label"${canOpen ? ' style="cursor:pointer" onclick="toggleCargoSummary()"' : ''}>${ic('truck')} Доставка карго${canOpen ? ' ' + ic('chev-d') : ''}${d.isPreliminary ? ' <span style="font-size:10px;color:var(--text3)">(по тарифу)</span>' : ''}</span><b class="sum-val" data-rub="${d.cargoLine || 0}">${formatNum(d.cargoLine || 0)} ₽</b>${curSel()}</div>`;
    if (canOpen){
      html += `<div id="cargoSummarySub" class="opt-hidden" style="padding-left:14px;border-left:2px solid var(--border);margin:4px 0 4px 6px">${subRows.join('')}`;
      if ((d.cargoTotalEntered || 0) > (d.cargoSubSum || 0)) html += `<p class="hint">Взята целая сумма «Карго» ${formatNum(d.cargoTotalEntered)} ₽ — она больше суммы подпунктов ${formatNum(d.cargoSubSum)} ₽.</p>`;
      html += '</div>';
    }
  }
  if ((d.chinaRub || 0) > 0) html += sumRow(ic('truck2') + ' Доставка по Китаю', d.chinaRub);
  if ((dlv.tk || 0) > 0) html += sumRow(ic('truck2') + ' Доставка ТК', dlv.tk);
  if ((dlv.extra || 0) > 0) html += sumRow(ic('clip') + ' Прочее', dlv.extra);
  html += sumRow(ic('wallet') + ' Общая сумма затрат', d.totals.rub);
  html += `<div class="summary-row">
      <div class="summary-block ok"><div class="num">${formatNum(d.boxWeight || 0)} кг</div><div class="lbl">${ic('scale')} Вес учтённого</div></div>
      ${(d.boxVolume || 0) > 0 ? `<div class="summary-block ok"><div class="num">${formatNum(d.boxVolume)} м³</div><div class="lbl">${ic('box')} Объём</div></div>` : ''}
      <div class="summary-block ${d.missingTracks > 0 ? 'warn' : 'ok'}"><div class="num">${d.tracksActual}${d.tracksExpected ? '/' + d.tracksExpected : ''}</div><div class="lbl">${ic('box')} Треки${d.missingTracks ? ' (не внесено ' + d.missingTracks + ')' : ''}</div></div>
      ${(d.uncounedItems || 0) > 0 ? `<div class="summary-block warn"><div class="num">${d.uncounedItems}</div><div class="lbl">${ic('alert')} Брак, шт</div></div>` : ''}
    </div>
    <p class="summary-hint">Общие расходы делятся пропорционально весу товара; товары без веса получают равные доли остатка. Карго — большее из целой суммы и суммы подпунктов. Вес трека — большее из упаковки и суммы товаров.</p>
    <div style="display:flex;gap:5px;margin-top:10px;flex-wrap:wrap">
      <button class="btn-secondary btn-small" onclick="copyResults()">${ic('clip')} Текст</button>
      <button class="btn-info btn-small" onclick="exportPDF()">${ic('file')} PDF</button>
      <button class="btn-secondary btn-small" onclick="exportExcel()">${ic('table')} Excel</button>
      ${isHistory ? '' : `<button class="btn-secondary btn-small" onclick="saveToHistory()">${ic('save')} В историю</button>`}
    </div></div></div></div>`;
  return html;
}

/* ---------- история ---------- */
function saveToHistory(){
  const d = window._lastCalcData; if (!d) return;
  const name = prompt('Название:', d.boxName); if (!name) return;
  const h = load(K.history, []); h.unshift({ id: Date.now(), name, date: new Date().toISOString(), data: d });
  save(K.history, h); alert('✅ Сохранено в историю');
}
function renderHistory(){
  const h = load(K.history, []), list = document.getElementById('historyList');
  if (!list) return;
  if (!h.length){ list.innerHTML = `<div class="empty-state">${ic('clock').replace('class="ic"', 'class="ic big"')}<p>История пуста</p></div>`; return; }
  list.innerHTML = h.map(x => `<div class="card" style="cursor:pointer" onclick="viewHistory(${x.id})"><div style="display:flex;justify-content:space-between"><div><div style="font-weight:600">${x.name}</div><div style="font-size:11px;color:var(--text3)">${new Date(x.date).toLocaleDateString('ru-RU')}</div></div><div style="font-size:14px;font-weight:700;color:var(--accent)">${formatNum(x.data.totals.rub)} ₽</div></div><button class="btn-tiny btn-danger" onclick="event.stopPropagation();deleteHistory(${x.id})" style="margin-top:5px">${ic('trash')}</button></div>`).join('');
}
function viewHistory(id){
  const x = load(K.history, []).find(y => y.id === id); if (!x) return;
  window._lastCalcData = x.data;
  document.getElementById('historyViewContent').innerHTML = `<div class="modal-head"><h2>${ic('clock')} ${x.name}</h2><button class="modal-close" onclick="closeHistoryView()">${ic('x')}</button></div>` + renderSummaryHTML(x.data, true);
  document.getElementById('historyViewModal').classList.add('active');
}
function closeHistoryView(){ document.getElementById('historyViewModal').classList.remove('active'); }
function deleteHistory(id){ if (!confirm('Удалить запись?')) return; save(K.history, load(K.history, []).filter(x => x.id !== id)); renderHistory(); }
