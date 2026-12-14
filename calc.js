/* ===== calc.js: расчёт карго (большее из суммы и подпунктов), сводка, история ===== */

let recalcTimer = null;
function scheduleRecalc(){ clearTimeout(recalcTimer); recalcTimer = setTimeout(recalc, 80); }
function getCurrentBox(){ return load(K.boxes, []).find(b => b.id === currentBoxId); }

/* Карго: берём БОЛЬШЕЕ из целой суммы и суммы подпунктов */
function cargoCosts(o, rates, tariffRateRub, fallbackWeight){
  const total = toRubWithRates(parseFloat(o.cargoTotal)||0, o.cargoTotalCur||'CNY', rates);
  const sub = {
    del:   toRubWithRates(parseFloat(o.cargoDel)||0,   o.cargoDelCur||'CNY',   rates),
    pack:  toRubWithRates(parseFloat(o.cargoPack)||0,  o.cargoPackCur||'CNY',  rates),
    ins:   toRubWithRates(parseFloat(o.cargoIns)||0,   o.cargoInsCur||'CNY',   rates),
    trans: toRubWithRates(parseFloat(o.cargoTrans)||0, o.cargoTransCur||'CNY', rates),
    other: toRubWithRates(parseFloat(o.cargoOther)||0, o.cargoOtherCur||'CNY', rates)
  };
  const subSum = sub.del + sub.pack + sub.ins + sub.trans + sub.other;
  let line = Math.max(total, subSum);
  let prelim = false;
  if (line === 0 && tariffRateRub > 0 && fallbackWeight > 0){ line = tariffRateRub * fallbackWeight; prelim = true; }
  return { total, sub, subSum, line, prelim };
}

function trackVolume(t, dimsOn){
  if (!dimsOn) return 0;
  const l = parseFloat(t.length)||0, w = parseFloat(t.width)||0, h = parseFloat(t.height)||0;
  return (l*w*h)/1000000;
}

/* Сумма коробки для списка */
function calcBoxTotal(box){
  const commission = parseFloat(box.commission) || parseFloat(document.getElementById('commissionRate').value) || 0;
  const rates = { cny: parseFloat(box.rateCNY)||0, usdt: parseFloat(box.rateUSDT)||0, usd: parseFloat(box.rateUSD)||0 };
  const dimsOn = box.showDims !== false;
  const tkRub = toRubWithRates(parseFloat(box.deliveryTK)||0, box.currencyTK||'CNY', rates);
  const extraRub = toRubWithRates(parseFloat(box.deliveryExtra)||0, box.currencyExtra||'CNY', rates);
  const tariffRateRub = box.tariff ? toRubWithRates(box.tariff.amount, box.tariff.currency, rates) : 0;
  const threshold = parseFloat(box.densityThreshold)||100;
  const tariffM3Rub = toRubWithRates(parseFloat(box.tariffM3)||0, box.tariffM3Cur||'USD', rates);

  let allW=0, allMqty=0, allNqty=0, effSum=0;
  const stats = new Map();
  (box.tracks||[]).forEach(track => {
    let itemsW=0, m=0, n=0;
    (track.items||[]).forEach(i => {
      if (i.defect) return;
      const wt = itemWeightTotal(i), q = parseInt(i.qty)||1;
      itemsW += wt;
      if (wt>0){ m+=q; allW+=wt; allMqty+=q; } else { n+=q; allNqty+=q; }
    });
    const packW = parseFloat(track.weight)||0;
    const vol = trackVolume(track, dimsOn);
    const eff = Math.max(packW, itemsW);
    effSum += eff;
    let baseW = eff, by = 'вес';
    const density = vol>0 ? eff/vol : 0;
    if (vol>0 && density>0 && density<threshold && tariffM3Rub>0){ baseW = vol*1000; by='объём'; }
    stats.set(track, { itemsW, m, n, eff, vol, baseW, by });
  });
  const boxWeight = parseFloat(box.totalWeight)||0;
  const costs = cargoCosts(box, rates, tariffRateRub, boxWeight>0?boxWeight:effSum);
  const boxPool = costs.line + tkRub + extraRub;
  const boxMode = distMode(allW, allMqty, allNqty);
  const boxB = mixedBase(allW, allMqty, allNqty, boxWeight);

  let total = 0;
  (box.tracks||[]).forEach(track => {
    const st = stats.get(track);
    const trackDel = (parseFloat(track.chinaDelivery)||0) * rates.cny;
    const trackMode = distMode(st.itemsW, st.m, st.n);
    const trackB = mixedBase(st.itemsW, st.m, st.n, parseFloat(track.weight)||0);
    (track.items||[]).forEach(i => {
      if (i.defect) return;
      const rate = parseFloat(i.customRate) || rates.cny;
      const priceRub = (parseFloat(i.priceRUB)||0) || ((parseFloat(i.priceCNY)||0)*rate);
      const qty = parseInt(i.qty)||1;
      const wt = itemWeightTotal(i);
      total += priceRub
        + shareFor(trackMode, trackDel, wt, qty, st.itemsW, st.n, trackB)
        + shareFor(boxMode, boxPool, wt, qty, allW, allNqty, boxB)
        + (priceRub*commission/100);
    });
  });
  return total;
}

function calcA(){
  const rate = parseFloat(document.getElementById('rateA_cny').value)||0;
  const price = parseFloat(document.getElementById('priceA').value);
  const weight = parseFloat(document.getElementById('weightA').value);
  const dr = parseFloat(document.getElementById('rateA').value);
  if (!rate||!price||!weight||!dr){ alert('Заполни все поля!'); return; }
  const dc = weight*dr;
  document.getElementById('resultsA').innerHTML = `<div class="result-box"><div class="result-item" style="display:block"><h3>Себестоимость</h3><p>Цена: ${formatNum(price)} ¥ · Доставка: ${formatNum(dc)} ¥</p><p class="result-total">${formatNum((price+dc)*rate)} ₽</p></div></div>`;
}

function recalc(){
  if (!currentBoxId) return;
  const box = getCurrentBox(); if (!box) return;
  const commission = parseFloat(gv('boxCommission')) || parseFloat(document.getElementById('commissionRate').value) || 0;
  const rates = getBoxRates();
  const cnyRate = rates.cny;
  const dimsOn = boxUI.showDims;
  const tkRub = toRubWithRates(parseFloat(gv('boxDeliveryTK'))||0, gv('boxCurrencyTK'), rates);
  const extraRub = toRubWithRates(parseFloat(gv('boxDeliveryExtra'))||0, gv('boxCurrencyExtra'), rates);
  const boxWeightInput = parseFloat(gv('boxTotalWeight'))||0;
  const tracksExpected = parseInt(gv('boxTracksCount'))||0;
  const tariff = getSelectedTariff();
  const tariffRateRub = tariff ? toRubWithRates(tariff.amount, tariff.currency, rates) : 0;
  const tariffM3Rub = toRubWithRates(parseFloat(gv('boxTariffM3'))||0, gv('boxTariffM3Cur'), rates);
  const threshold = parseFloat(gv('boxDensityThreshold'))||100;
  const tracks = Array.from(document.querySelectorAll('.track-card'));
  if (!tracks.length){ document.getElementById('results').innerHTML = ''; return; }

  let allW=0, allMqty=0, allNqty=0, allV=0, allEff=0;
  const missingWeight = [];
  const stats = new Map();
  tracks.forEach(t => {
    const tCode = t.querySelector('.trackCode').value.trim() || 'Трек без номера';
    let itemsW=0, m=0, n=0;
    t.querySelectorAll('.item-card').forEach(r => {
      if (r.classList.contains('defect')) return;
      const wt = parseFloat(r.querySelector('.itemWeightTotal').value)||0;
      const q = parseInt(r.querySelector('.itemQty').value)||1;
      itemsW += wt;
      if (wt>0){ m+=q; allW+=wt; allMqty+=q; }
      else { n+=q; allNqty+=q; missingWeight.push({ name: r.querySelector('.itemName').value||'Без названия', trackCode: tCode }); }
    });
    const packW = parseFloat(t.querySelector('.trackWeight').value)||0;
    const l = parseFloat(t.querySelector('.trackLength').value)||0;
    const w = parseFloat(t.querySelector('.trackWidth').value)||0;
    const h = parseFloat(t.querySelector('.trackHeight').value)||0;
    const vol = dimsOn ? (l*w*h)/1000000 : 0;
    allV += vol;
    const eff = Math.max(packW, itemsW);
    allEff += eff;
    const density = vol>0 ? eff/vol : 0;
    let baseW = eff, by = 'вес';
    if (vol>0 && density>0 && density<threshold && tariffM3Rub>0){ baseW = vol*1000; by='объём'; }
    stats.set(t, { itemsW, m, n, packW, eff, vol, baseW, by, density });
  });

  const raw = { cargoTotal: gv('boxCargoTotal'), cargoTotalCur: gv('boxCargoTotalCur'),
    cargoDel: gv('boxCargoDel'), cargoDelCur: gv('boxCargoDelCur'),
    cargoPack: gv('boxCargoPack'), cargoPackCur: gv('boxCargoPackCur'),
    cargoIns: gv('boxCargoIns'), cargoInsCur: gv('boxCargoInsCur'),
    cargoTrans: gv('boxCargoTrans'), cargoTransCur: gv('boxCargoTransCur'),
    cargoOther: gv('boxCargoOther'), cargoOtherCur: gv('boxCargoOtherCur') };
  const costs = cargoCosts(raw, rates, tariffRateRub, boxWeightInput>0?boxWeightInput:allEff);
  const boxPool = costs.line + tkRub + extraRub;
  const boxMode = distMode(allW, allMqty, allNqty);
  const boxB = mixedBase(allW, allMqty, allNqty, boxWeightInput);
  const isPreliminary = costs.prelim;
  const tariffNoWeight = !!tariff && costs.line === 0;

  let totalAll=0, goodsRub=0, chinaRub=0, counted=0, countedRub=0, uncounted=0;
  const allItems=[], tracksData=[];
  tracks.forEach((trackEl, ti) => {
    const trackCode = trackEl.querySelector('.trackCode').value.trim() || `Трек ${ti+1}`;
    const st = stats.get(trackEl);
    const trackCNY = parseFloat(trackEl.querySelector('.trackChinaDelivery').value)||0;
    const trackDel = trackCNY * cnyRate;
    chinaRub += trackDel;
    const trackMode = distMode(st.itemsW, st.m, st.n);
    const trackB = mixedBase(st.itemsW, st.m, st.n, st.packW);
    const rows = Array.from(trackEl.querySelectorAll('.item-card'));
    let trackTotal = 0; const tItems = [];
    rows.forEach(row => {
      let live = row.querySelector('.item-live');
      if (!live){ live = document.createElement('div'); live.className='item-live'; row.appendChild(live); }
      const costPerEl = row.querySelector('.itemCostPer');
      const name = row.querySelector('.itemName').value||'Без названия';
      const priceCNY = parseFloat(row.querySelector('.itemPriceCNY').value)||0;
      const priceRUB = parseFloat(row.querySelector('.itemPriceRUB').value)||0;
      const weightTotal = parseFloat(row.querySelector('.itemWeightTotal').value)||0;
      const qty = parseInt(row.querySelector('.itemQty').value)||1;
      const url = row.querySelector('.itemMarketplace').value.trim();
      const note = row.querySelector('.itemNote').value.trim();
      const cr = parseFloat(row.querySelector('.itemCustomRate').value);
      const rate = cr || cnyRate;
      const priceRub = priceRUB || (priceCNY*rate);
      const target = parseFloat(row.querySelector('.itemTargetPrice').value)||0;
      const defect = row.classList.contains('defect');
      const wt = weightTotal;
      const dTrack = defect ? 0 : shareFor(trackMode, trackDel, wt, qty, st.itemsW, st.n, trackB);
      const dBox = defect ? 0 : shareFor(boxMode, boxPool, wt, qty, allW, allNqty, boxB);
      const sub = priceRub;
      const comm = sub*commission/100;
      const total = defect ? 0 : sub + dTrack + dBox + comm;
      const revenue = target*qty;
      const costPer = (!defect && qty>0) ? total/qty : 0;
      if (costPerEl) costPerEl.value = costPer ? money2(costPer) : '';
      if (defect) uncounted += qty;
      else { counted += qty; countedRub += total; trackTotal += total; totalAll += total; goodsRub += sub; }
      const it = { name, priceCNY, priceRub, weight: weightTotal, volume: st.vol ? (wt/(st.itemsW||1))*st.vol : 0,
        qty, totalRub: total, costPer, marketplaceUrl:url, note, rate:cr, defect, targetPrice:target, trackCode,
        deliveryShareTrack:dTrack, deliveryShareBox:dBox, commissionRub:comm, subtotalRub:sub, revenue };
      tItems.push(it); allItems.push(it);
      if (defect){ live.innerHTML = `<div class="live-main"><span style="color:var(--danger);font-weight:600;">${ic('alert')} Брак — исключён из расчёта</span></div>`; return; }
      let marginHtml = '';
      if (target>0){ const m=revenue-total; const p=revenue>0?(m/revenue*100):0;
        marginHtml = `<div class="live-margin" style="color:${m>=0?'var(--accent)':'var(--danger)'}">${ic('trend')} Маржа: ${formatNum(m)} ₽ (${p.toFixed(1)}%) · Выручка: ${formatNum(revenue)} ₽</div>`; }
      const delSum = dTrack + dBox;
      live.innerHTML = `
        <div class="live-main" onclick="this.nextElementSibling.classList.toggle('show')">
          <span class="live-total">${ic('coins')} ${formatNum(total)} ₽</span>
          <span class="live-del">${qty>1?`себест./шт: ${money2(costPer)} ₽ `:''}${delSum>0?`· доставка: ${formatNum(delSum)} ₽`:''}</span>
          <span class="live-arrow" style="color:var(--text3);">${ic('chev-d')}</span>
        </div>
        <div class="live-bd">
          <p style="margin:2px 0">· ${qty>1?`${qty} шт, общий вес ${formatNum(wt)} кг (${smart(wt/qty)} кг/шт)`:`Вес: ${formatNum(wt)} кг`}</p>
          <p style="margin:2px 0">· Товар: ${formatNum(sub)} ₽</p>
          ${dTrack>0?`<p style="margin:2px 0">· Доставка трека: ${formatNum(dTrack)} ₽</p>`:''}
          ${dBox>0?`<p style="margin:2px 0">· Общие расходы: ${formatNum(dBox)} ₽</p>`:''}
          ${comm>0?`<p style="margin:2px 0">· Комиссия: ${formatNum(comm)} ₽</p>`:''}
          <p style="margin:2px 0"><b>ИТОГО: ${formatNum(total)} ₽</b> ${qty>1?`(${money2(costPer)} ₽/шт)`:''}</p>
        </div>
        ${marginHtml}`;
    });

    const twarn = trackEl.querySelector('.track-warn');
    const warnParts = [];
    if (st.n > 0) warnParts.push(`${ic('scale')} Без веса: ${st.n} шт — по количеству`);
    if (dimsOn && st.vol>0 && st.density>0 && st.density<threshold) warnParts.push(`${ic('box')} Плотность ${formatNum(st.density)} кг/м³ — считаем по объёму`);
    if (twarn){ twarn.innerHTML = warnParts.join(' &nbsp;·&nbsp; '); twarn.style.display = warnParts.length ? '' : 'none'; }

    let tl = trackEl.querySelector('.track-live');
    if (!tl){ tl = document.createElement('div'); tl.className='track-live'; trackEl.insertBefore(tl, trackEl.querySelector('.track-minimize')); }
    const lines = [];
    if (trackCNY>0) lines.push(`<p style="margin:2px 0">${ic('truck2')} <b>Доставка по Китаю:</b> ${formatNum(trackCNY)} ¥ = <b>${formatNum(trackDel)} ₽</b>${st.packW>0?` · вес упак. ${formatNum(st.packW)} кг`:''}${st.vol>0?` · объём ${formatNum(st.vol)} м³`:''}</p>`);
    if (st.n>0){
      const np = [];
      if (trackDel>0) np.push(`доставка трека — ${modeLabel(trackMode, st.n)}`);
      if (boxPool>0) np.push(`общие расходы — ${modeLabelShort(boxMode)}`);
      if (np.length) lines.push(`<p style="margin:2px 0">${ic('scale')} Пометка: ${np.join('; ')}</p>`);
    }
    tl.innerHTML = `<div class="tl-lines">${lines.join('')}</div><div class="tl-subtotal"><span>Подитог по треку</span><span>${formatNum(trackTotal)} ₽</span></div>`;
    tracksData.push({ trackCode, totalRub: trackTotal, deliveryRub: trackDel, deliveryCNY: trackCNY, prelim: 0, prelimBy: st.by, weight: st.packW, volume: st.vol, items: tItems });
  });

  const tracksActual = tracks.length;
  const missingTracks = tracksExpected>0 ? Math.max(0, tracksExpected-tracksActual) : 0;

  const d = { items: allItems, tracks: tracksData,
    totals: { rub: totalAll, cny: rubToCny(totalAll), usd: rubToUsd(totalAll), usdt: rubToUsdt(totalAll) },
    commission, commissionEff: commission, boxName: box.name, boxDate: box.date, boxArrival: box.arrival,
    countedItems: counted, uncounedItems: uncounted, countedRub, cnyRate,
    goodsRub, chinaRub, cargoLine: costs.line, cargoSub: costs.sub, cargoSubSum: costs.subSum, cargoTotalEntered: costs.total,
    tracksActual, tracksExpected, missingTracks,
    boxDelivery: { cargo: costs.line, tk: tkRub, pack: costs.sub.pack, frame: 0, ins: costs.sub.ins, extra: extraRub, total: boxPool },
    prelimTotal: costs.prelim ? costs.line : 0, boxWeight: allEff, boxVolume: allV,
    isPreliminary, tariffNoWeight, cellCode: box.cellCode, tariff, missingWeight };
  window._lastCalcData = d;
  document.getElementById('results').innerHTML = renderSummaryHTML(d, false);
}

function switchSumCur(sel){
  const val = sel.parentElement.querySelector('.sum-val');
  const rub = parseFloat(val.dataset.rub)||0;
  const cur = sel.value; const rates = getBoxRates();
  let out = rub, sym = '₽';
  if (cur==='CNY'){ out = rates.cny ? rub/rates.cny : 0; sym='¥'; }
  else if (cur==='USD'){ out = rates.usd ? rub/rates.usd : 0; sym='$'; }
  else if (cur==='USDT'){ out = rates.usdt ? rub/rates.usdt : 0; sym='₮'; }
  val.textContent = formatNum(out)+' '+sym;
}
function curSelect(){ return `<select onchange="switchSumCur(this)"><option value="RUB">₽</option><option value="CNY">¥</option><option value="USD">$</option><option value="USDT">₮</option></select>`; }
function sumRow(label, rub){
  return `<div class="sum-row"><span class="sum-label">${label}</span><b class="sum-val" data-rub="${rub}">${formatNum(rub)} ₽</b>${curSelect()}</div>`;
}
function toggleCargoSummary(){
  const el = document.getElementById('cargoSummarySub');
  if (el) el.classList.toggle('opt-hidden');
}

function renderSummaryHTML(d, isHistory){
  let html = '<div class="result-box" style="margin-top:12px;">';
  if (d.missingWeight && d.missingWeight.length){
    const shown = d.missingWeight.slice(0,5).map(m => `«${m.name}» (${m.trackCode})`).join(', ');
    const more = d.missingWeight.length>5 ? ` и ещё ${d.missingWeight.length-5}` : '';
    html += `<div class="prelim-notice danger">${ic('alert')}<div><b>Вес отсутствует полностью</b> у товаров: ${shown}${more}. Доставка для них считается по количеству штук.</div></div>`;
  }
  if (d.isPreliminary){
    html += `<div class="prelim-notice">${ic('info')}<div><b>Предварительно по тарифу:</b> строка «Карго» и подпункты пустые — доставка посчитана как вес × тариф «${d.tariff.name}» (${formatNum(d.tariff.amount)} ${tariffSym(d.tariff.currency)}/кг). ТК и прочее учтены сверху.</div></div>`;
  } else if (d.tariffNoWeight){
    html += `<div class="prelim-notice">${ic('info')}<div>Выбран тариф «${d.tariff.name}», но нет ни суммы карго, ни веса. Заполни строку «Карго» или вес коробки.</div></div>`;
  }
  html += `<div class="result-item total-box"><div class="result-info">
    <h3>${ic('coins')} ${d.isPreliminary?'Предварительная':'Общая'} стоимость</h3>
    <p class="result-total" style="font-size:20px;">${formatNum(d.totals.rub)} ₽</p>`;

  if ((d.goodsRub||0) > 0) html += sumRow(ic('bag')+' Стоимость товаров', d.goodsRub);

  const sub = d.cargoSub || {};
  const subRows = [];
  if (sub.del>0) subRows.push(sumRow('Доставка', sub.del));
  if (sub.pack>0) subRows.push(sumRow('Упаковка (мешок, уголки, коробка, обрешётка)', sub.pack));
  if (sub.ins>0) subRows.push(sumRow('Страховка', sub.ins));
  if (sub.trans>0) subRows.push(sumRow('Перевалка', sub.trans));
  if (sub.other>0) subRows.push(sumRow('Другое', sub.other));
  const canExpand = subRows.length > 0;
  if ((d.cargoLine||0) > 0 || canExpand){
    html += `<div class="sum-row"><span class="sum-label" ${canExpand?`style="cursor:pointer;" onclick="toggleCargoSummary()"`:''}>${ic('truck')} Доставка карго${canExpand?' '+ic('chev-d'):''}${d.isPreliminary?' <span style="font-size:10px;color:var(--text3);">(по тарифу)</span>':''}</span><b class="sum-val" data-rub="${d.cargoLine||0}">${formatNum(d.cargoLine||0)} ₽</b>${curSelect()}</div>`;
    if (canExpand){
      html += `<div id="cargoSummarySub" class="opt-hidden" style="padding-left:14px; border-left:2px solid var(--border); margin:4px 0 4px 6px;">${subRows.join('')}`;
      if ((d.cargoTotalEntered||0) > (d.cargoSubSum||0)) html += `<p class="field-hint" style="margin:4px 0 0;">В расчёт взята целая сумма «Карго» (${formatNum(d.cargoTotalEntered)} ₽) — она больше суммы подпунктов (${formatNum(d.cargoSubSum)} ₽).</p>`;
      html += `</div>`;
    }
  }
  if ((d.chinaRub||0) > 0) html += sumRow(ic('truck2')+' Доставка по Китаю', d.chinaRub);
  if ((d.boxDelivery.tk||0) > 0) html += sumRow(ic('truck2')+' Доставка ТК', d.boxDelivery.tk);
  if ((d.boxDelivery.extra||0) > 0) html += sumRow(ic('clip')+' Прочее', d.boxDelivery.extra);
  html += sumRow(ic('wallet')+' Общая сумма затрат', d.totals.rub);

  html += `<div class="summary-row">
      <div class="summary-block ok"><div class="num">${formatNum(d.boxWeight||0)} кг</div><div class="lbl">${ic('scale')} Вес учтённого товара</div></div>
      ${d.boxVolume>0?`<div class="summary-block ok"><div class="num">${formatNum(d.boxVolume)} м³</div><div class="lbl">${ic('box')} Объём</div></div>`:''}
      <div class="summary-block ${d.missingTracks>0?'warn':'ok'}"><div class="num">${d.tracksActual}${d.tracksExpected?'/'+d.tracksExpected:''}</div><div class="lbl">${ic('box')} Треки${d.missingTracks?` (не внесено ${d.missingTracks})`:''}</div></div>
    </div>
    <p class="summary-hint">Карго = большее из целой суммы и суммы подпунктов. Вес трека = большее из веса упаковки и суммы весов товаров. Брак исключён из всех сумм.</p>
    <div style="display:flex; gap:5px; margin-top:10px; flex-wrap:wrap;">
      <button class="btn-secondary btn-small" onclick="copyResults()">${ic('clip')} Текст</button>
      <button class="btn-info btn-small" onclick="exportPDF()">${ic('file')} PDF</button>
      <button class="btn-secondary btn-small" onclick="exportExcel()">${ic('table')} Excel</button>
      ${isHistory ? '' : `<button class="btn-secondary btn-small" onclick="saveToHistory()">${ic('save')} В историю</button>`}
    </div>
  </div></div></div>`;
  return html;
}

function saveToHistory(){
  const d = window._lastCalcData; if (!d) return;
  const name = prompt('Название:', d.boxName); if (!name) return;
  const h = load(K.history, []); h.unshift({ id: Date.now(), name, date: new Date().toISOString(), data: d });
  save(K.history, h); alert('✅ Сохранено в историю');
}
function renderHistory(){
  const h = load(K.history, []);
  const list = document.getElementById('historyList');
  if (!h.length){ list.innerHTML = `<div class="empty-state">${ic('clock').replace('class="ic"','class="ic big"')}<p>История пуста</p></div>`; return; }
  list.innerHTML = h.map(x => `<div class="card" style="cursor:pointer;" onclick="viewHistory(${x.id})"><div style="display:flex;justify-content:space-between;"><div><div style="font-weight:600;">${x.name}</div><div style="font-size:11px;color:var(--text3);">${new Date(x.date).toLocaleDateString('ru-RU')}</div></div><div style="font-size:14px;font-weight:700;color:var(--accent);">${formatNum(x.data.totals.rub)} ₽</div></div><button class="btn-tiny btn-danger" onclick="event.stopPropagation(); deleteHistory(${x.id})" style="margin-top:5px;">${ic('trash')}</button></div>`).join('');
}
function viewHistory(id){
  const x = load(K.history, []).find(y => y.id === id); if (!x) return;
  window._lastCalcData = x.data;
  document.getElementById('historyViewContent').innerHTML = `<div class="modal-head"><h2>${ic('clock')} ${x.name}</h2><button class="modal-close" onclick="closeHistoryView()">${ic('x')}</button></div>` + renderSummaryHTML(x.data, true);
  document.getElementById('historyViewModal').classList.add('active');
}
function closeHistoryView(){ document.getElementById('historyViewModal').classList.remove('active'); }
function deleteHistory(id){ if(!confirm('Удалить запись?')) return; save(K.history, load(K.history,[]).filter(x=>x.id!==id)); renderHistory(); }
