/* ===== calc.js: расчёт, сводка, история. База — в app.js, UI — в box.js ===== */

let recalcTimer = null;
function scheduleRecalc() { clearTimeout(recalcTimer); recalcTimer = setTimeout(recalc, 80); }
function getCurrentBox() { return load(K.boxes, []).find(b => b.id === currentBoxId); }

/* Эффективный вес трека = max(вес упаковки, сумма весов товаров); если есть размеры и плотность ниже порога — объёмный вес */
function trackEffective(trackEl, itemsW, threshold, tariffM3Rub) {
  const packW = parseFloat(trackEl.querySelector('.trackWeight').value)||0;
  const l = parseFloat(trackEl.querySelector('.trackLength').value)||0;
  const w = parseFloat(trackEl.querySelector('.trackWidth').value)||0;
  const h = parseFloat(trackEl.querySelector('.trackHeight').value)||0;
  const volM3 = (l*w*h)/1000000;
  const density = volM3 > 0 ? (packW > 0 ? packW : itemsW) / volM3 : 0;
  let baseW = Math.max(packW, itemsW);
  let by = 'вес';
  if (volM3 > 0 && density > 0 && density < threshold) {
    if (tariffM3Rub > 0) { baseW = volM3 * 1000; by = 'объём'; }
    else if (packW > 0) { baseW = packW; by = 'вес'; }
    else { baseW = volM3 * 1000; by = 'объём'; }
  }
  return { baseW, volM3, by };
}

function calcBoxTotal(box) {
  let total = 0;
  const commission = parseFloat(box.commission) || parseFloat(document.getElementById('commissionRate').value) || 0;
  const rates = { cny: parseFloat(box.rateCNY)||0, usdt: parseFloat(box.rateUSDT)||0, usd: parseFloat(box.rateUSD)||0 };
  const cargoRub = toRubWithRates(parseFloat(box.deliveryCargo)||0, box.currencyCargo||'CNY', rates);
  const tkRub = toRubWithRates(parseFloat(box.deliveryTK)||0, box.currencyTK||'CNY', rates);
  const packRub = toRubWithRates(parseFloat(box.deliveryPack)||0, box.currencyPack||'CNY', rates);
  const frameRub = toRubWithRates(parseFloat(box.deliveryFrame)||0, box.currencyFrame||'CNY', rates);
  const insRub = toRubWithRates(parseFloat(box.deliveryIns)||0, box.currencyIns||'CNY', rates);
  const extraRub = toRubWithRates(parseFloat(box.deliveryExtra)||0, box.currencyExtra||'CNY', rates);
  const boxPool = cargoRub + tkRub + packRub + frameRub + insRub + extraRub;
  const usePrelim = !!box.tariff && cargoRub === 0;
  const tariffRateRub = usePrelim ? toRubWithRates(box.tariff.amount, box.tariff.currency, rates) : 0;
  const tariffM3Rub = toRubWithRates(parseFloat(box.tariffM3)||0, box.tariffM3Cur||'USD', rates);
  const threshold = parseFloat(box.densityThreshold)||100;
  const boxWeightInput = parseFloat(box.totalWeight)||0;

  let allW=0, allMqty=0, allNqty=0, prelimTotal=0;
  const stats = new Map();
  (box.tracks||[]).forEach(track => {
    let itemsW=0, m=0, n=0;
    (track.items||[]).forEach(i => { if (i.defect) return; const wt=itemWeightTotal(i), q=parseInt(i.qty)||1; if (wt>0){itemsW+=wt;m+=q;allW+=wt;allMqty+=q;} else {n+=q;allNqty+=q;} });
    const eff = trackEffective({ querySelector: s => ({ value: track[s.replace('.','')] || '' }) }, itemsW, threshold, tariffM3Rub);
    // пересчёт eff напрямую из полей трек-объекта
    const packW = parseFloat(track.weight)||0;
    const l = parseFloat(track.length)||0, w = parseFloat(track.width)||0, h = parseFloat(track.height)||0;
    const volM3 = (l*w*h)/1000000;
    const density = volM3 > 0 ? (packW>0?packW:itemsW)/volM3 : 0;
    let baseW = Math.max(packW, itemsW), by='вес';
    if (volM3>0 && density>0 && density<threshold) { if (tariffM3Rub>0){baseW=volM3*1000;by='объём';} else if(packW>0){baseW=packW;by='вес';} else {baseW=volM3*1000;by='объём';} }
    let prelim = 0;
    if (usePrelim && tariffRateRub > 0 && baseW > 0) prelim = tariffRateRub * baseW;
    prelimTotal += prelim;
    stats.set(track, { itemsW, m, n, baseW, volM3, prelim, by });
  });
  const cargoLine = cargoRub > 0 ? cargoRub : prelimTotal;
  const boxMode = distMode(allW, allMqty, allNqty);
  const boxB = mixedBase(allW, allMqty, allNqty, boxWeightInput);

  (box.tracks||[]).forEach(track => {
    const st = stats.get(track);
    const trackDel = (parseFloat(track.chinaDelivery)||0)*rates.cny;
    const trackPool = trackDel + st.prelim;
    const trackMode = distMode(st.itemsW, st.m, st.n);
    const trackB = mixedBase(st.itemsW, st.m, st.n, parseFloat(track.weight)||0);
    (track.items||[]).forEach(i => {
      if (i.defect) return;
      const rate = parseFloat(i.customRate) || rates.cny;
      const priceRub = (parseFloat(i.priceRUB)||0) || ((parseFloat(i.priceCNY)||0)*rate);
      const qty = parseInt(i.qty)||1;
      const wt = itemWeightTotal(i);
      total += priceRub + shareFor(trackMode, trackPool, wt, qty, st.itemsW, st.n, trackB) + shareFor(boxMode, boxPool, wt, qty, allW, allNqty, boxB) + (priceRub*commission/100);
    });
  });
  return total;
}

function calcA() {
  const rate = parseFloat(document.getElementById('rateA_cny').value)||0;
  const price = parseFloat(document.getElementById('priceA').value);
  const weight = parseFloat(document.getElementById('weightA').value);
  const dr = parseFloat(document.getElementById('rateA').value);
  if (!rate||!price||!weight||!dr) { alert('Заполни все поля!'); return; }
  const dc = weight*dr;
  document.getElementById('resultsA').innerHTML = `<div class="result-box"><div class="result-item" style="display:block"><h3>Себестоимость</h3><p>Цена: ${formatNum(price)} ¥ · Доставка: ${formatNum(dc)} ¥</p><p class="result-total">${formatNum((price+dc)*rate)} ₽</p></div></div>`;
}

function recalc() {
  if (!currentBoxId) return;
  const box = getCurrentBox(); if (!box) return;
  const commission = parseFloat(document.getElementById('boxCommission').value) || parseFloat(document.getElementById('commissionRate').value)||0;
  const rates = getBoxRates();
  const cnyRate = rates.cny;
  const cargoRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryCargo').value)||0, document.getElementById('boxCurrencyCargo').value, rates);
  const tkRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryTK').value)||0, document.getElementById('boxCurrencyTK').value, rates);
  const packRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryPack').value)||0, document.getElementById('boxCurrencyPack').value, rates);
  const frameRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryFrame').value)||0, document.getElementById('boxCurrencyFrame').value, rates);
  const insRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryIns').value)||0, document.getElementById('boxCurrencyIns').value, rates);
  const extraRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryExtra').value)||0, document.getElementById('boxCurrencyExtra').value, rates);
  const boxPool = cargoRub + tkRub + packRub + frameRub + insRub + extraRub;
  const boxWeightInput = parseFloat(document.getElementById('boxTotalWeight').value)||0;
  const tracksExpected = parseInt(document.getElementById('boxTracksCount').value)||0;
  const tariff = getSelectedTariff();
  const usePrelim = !!tariff && cargoRub === 0;
  const tariffRateRub = usePrelim ? toRubWithRates(tariff.amount, tariff.currency, rates) : 0;
  const tariffM3Rub = toRubWithRates(parseFloat(document.getElementById('boxTariffM3').value)||0, document.getElementById('boxTariffM3Cur').value, rates);
  const threshold = parseFloat(document.getElementById('boxDensityThreshold').value)||100;
  const tracks = Array.from(document.querySelectorAll('.track-card'));
  if (!tracks.length) { document.getElementById('results').innerHTML = ''; return; }

  let allW=0, allMqty=0, allNqty=0, allV=0;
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
      if (wt>0){m+=q;allW+=wt;allMqty+=q;} else {n+=q;allNqty+=q; missingWeight.push({ name: r.querySelector('.itemName').value || 'Без названия', trackCode: tCode });}
    });
    const packW = parseFloat(t.querySelector('.trackWeight').value)||0;
    const l = parseFloat(t.querySelector('.trackLength').value)||0;
    const w = parseFloat(t.querySelector('.trackWidth').value)||0;
    const h = parseFloat(t.querySelector('.trackHeight').value)||0;
    const volM3 = (l*w*h)/1000000;
    allV += volM3;
    const density = volM3 > 0 ? (packW>0?packW:itemsW)/volM3 : 0;
    let baseW = Math.max(packW, itemsW), by='вес';
    if (volM3>0 && density>0 && density<threshold) { if (tariffM3Rub>0){baseW=volM3*1000;by='объём';} else if(packW>0){baseW=packW;by='вес';} else {baseW=volM3*1000;by='объём';} }
    let prelim = 0;
    if (usePrelim && tariffRateRub > 0 && baseW > 0) prelim = tariffRateRub * baseW;
    stats.set(t, { itemsW, m, n, baseW, volM3, prelim, by, packW });
  });
  const boxMode = distMode(allW, allMqty, allNqty);
  const boxB = mixedBase(allW, allMqty, allNqty, boxWeightInput);
  let prelimTotal = 0; stats.forEach(s => prelimTotal += s.prelim);
  const cargoLine = cargoRub > 0 ? cargoRub : prelimTotal;
  const isPreliminary = cargoRub === 0 && prelimTotal > 0;
  const tariffNoWeight = !!tariff && cargoRub === 0 && prelimTotal === 0;

  let totalAll = 0, goodsRub = 0, chinaRub = 0, counted = 0, countedRub = 0, uncounted = 0;
  const allItems = [], tracksData = [];
  tracks.forEach((trackEl, ti) => {
    const trackCode = trackEl.querySelector('.trackCode').value.trim() || `Трек ${ti+1}`;
    const st = stats.get(trackEl);
    const trackCNY = parseFloat(trackEl.querySelector('.trackChinaDelivery').value)||0;
    const trackDel = trackCNY * cnyRate;
    chinaRub += trackDel;
    const trackPool = trackDel + st.prelim;
    const trackMode = distMode(st.itemsW, st.m, st.n);
    const trackB = mixedBase(st.itemsW, st.m, st.n, st.packW);
    const rows = Array.from(trackEl.querySelectorAll('.item-card'));
    if (!rows.length) return;
    let trackTotal = 0; const tItems = [];
    rows.forEach(row => {
      let live = row.querySelector('.item-live');
      if (!live) { live = document.createElement('div'); live.className = 'item-live'; row.appendChild(live); }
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
      const dTrack = defect ? 0 : shareFor(trackMode, trackPool, wt, qty, st.itemsW, st.n, trackB);
      const dBox = defect ? 0 : shareFor(boxMode, boxPool, wt, qty, allW, allNqty, boxB);
      const sub = priceRub;
      const comm = sub*commission/100;
      const total = defect ? 0 : sub + dTrack + dBox + comm;
      const revenue = target*qty;
      const costPer = (!defect && qty>0) ? total/qty : 0;
      if (costPerEl) costPerEl.value = costPer ? money2(costPer) : '';
      if (defect) uncounted += qty; else { counted += qty; countedRub += total; trackTotal += total; totalAll += total; goodsRub += sub; }
      const it = { name, priceCNY, priceRub, weight: weightTotal, volume: st.volM3 ? (wt/(st.itemsW||1))*st.volM3 : 0, qty, totalRub: total, costPer, marketplaceUrl: url, note, rate: cr, defect, targetPrice: target, trackCode, deliveryShareTrack: dTrack, deliveryShareBox: dBox, commissionRub: comm, subtotalRub: sub, revenue };
      tItems.push(it); allItems.push(it);
      if (defect) { live.innerHTML = `<div class="live-main"><span style="color:var(--danger); font-weight:600;">⚠️ Брак — исключён из расчёта</span></div>`; return; }
      const bd = 'bd_'+Math.random().toString(36).substr(2,9);
      let marginHtml = '';
      if (target>0) { const m = revenue-total; const mPct = revenue>0 ? (m/revenue*100) : 0; marginHtml = `<div class="live-margin" style="color:${m>=0?'#4caf50':'var(--danger)'}">💹 Маржа: ${formatNum(m)} ₽ (${mPct.toFixed(1)}%) · Выручка: ${formatNum(revenue)} ₽</div>`; }
      const delSum = dTrack + dBox;
      live.innerHTML = `
        <div class="live-main" onclick="this.nextElementSibling.classList.toggle('show')">
          <span class="live-total">💰 ${formatNum(total)} ₽</span>
          <span class="live-del">${qty>1?`себест./шт: ${money2(costPer)} ₽ `:''}${delSum>0 ? `· доставка: ${formatNum(delSum)} ₽` : ''}</span>
          <span class="live-arrow" style="color:var(--text3);">▼</span>
        </div>
        <div class="live-bd">
          <p style="margin:2px 0">• ${qty>1?`${qty} шт, общий вес ${formatNum(wt)} кг (${smart(wt/qty)} кг/шт)`:`Вес: ${formatNum(wt)} кг`}</p>
          <p style="margin:2px 0">• Товар: ${formatNum(sub)} ₽</p>
          ${dTrack>0?`<p style="margin:2px 0">• Доставка трека: ${formatNum(dTrack)} ₽</p>`:''}
          ${dBox>0?`<p style="margin:2px 0">• Общие расходы: ${formatNum(dBox)} ₽</p>`:''}
          ${comm>0?`<p style="margin:2px 0">• Комиссия: ${formatNum(comm)} ₽</p>`:''}
          <p style="margin:2px 0"><b>ИТОГО: ${formatNum(total)} ₽</b> ${qty>1?`(${money2(costPer)} ₽/шт)`:''}</p>
        </div>
        ${marginHtml}`;
    });
    const twarn = trackEl.querySelector('.track-warn');
    const warnParts = [];
    if (cargoRub === 0 && st.prelim > 0) warnParts.push(`⚠️ По тарифу (${st.by}): ${formatNum(st.prelim)} ₽`);
    if (cargoRub === 0 && st.prelim === 0 && tariff) warnParts.push(`⚠️ Тариф не рассчитан: нет веса/размеров`);
    if (st.n > 0) warnParts.push(`⚖️ Без веса: ${st.n} шт — по количеству`);
    if (twarn) { twarn.innerHTML = warnParts.join(' &nbsp;·&nbsp; '); twarn.style.display = warnParts.length ? '' : 'none'; }
    let tl = trackEl.querySelector('.track-live');
    if (!tl) { tl = document.createElement('div'); tl.className = 'track-live'; trackEl.insertBefore(tl, trackEl.querySelector('.track-minimize')); }
    const lines = [];
    if (trackCNY > 0) lines.push(`<p style="margin:2px 0">🚚 <b>Доставка по Китаю:</b> ${formatNum(trackCNY)} ¥ = <b>${formatNum(trackDel)} ₽</b>${st.packW>0?` · вес упак. ${formatNum(st.packW)} кг`:''}${st.volM3>0?` · объём ${formatNum(st.volM3)} м³`:''}</p>`);
    if (cargoRub === 0 && st.prelim > 0) lines.push(`<p style="margin:2px 0">⚠️ <b>Предварительно по тарифу (${st.by}):</b> ${formatNum(tariff.amount)} ${tariffSym(tariff.currency)}/кг × ${formatNum(st.baseW)} кг = <b>${formatNum(st.prelim)} ₽</b></p>`);
    if (cargoRub === 0 && st.prelim === 0 && tariff) lines.push(`<p style="margin:2px 0" class="warn-line">⚠️ Расходы по тарифу НЕ рассчитаны: нет веса упаковки, размеров и веса товаров.</p>`);
    if (st.n > 0) {
      const np = [];
      if (trackPool > 0) np.push(`доставка трека — ${modeLabel(trackMode, st.n)}`);
      if (boxPool > 0) np.push(`общие расходы — ${modeLabelShort(boxMode)}`);
      if (np.length) lines.push(`<p style="margin:2px 0">⚖️ Пометка: ${np.join('; ')}</p>`);
    }
    tl.innerHTML = `<div class="tl-lines">${lines.join('')}</div><div class="tl-subtotal"><span>📊 Подитог по треку</span><span>${formatNum(trackTotal)} ₽</span></div>`;
    tracksData.push({ trackCode, totalRub: trackTotal, deliveryRub: trackDel + st.prelim, deliveryCNY: trackCNY, prelim: st.prelim, prelimBy: st.by, weight: st.packW, volume: st.volM3, items: tItems });
  });

  const tracksActual = tracks.length;
  const missingTracks = tracksExpected > 0 ? Math.max(0, tracksExpected - tracksActual) : 0;
  const d = { items: allItems, tracks: tracksData, totals: { rub: totalAll, cny: rubToCny(totalAll), usd: rubToUsd(totalAll), usdt: rubToUsdt(totalAll) }, commission, commissionEff: commission, boxName: box.name, boxDate: box.date, countedItems: counted, uncounedItems: uncounted, countedRub, cnyRate, goodsRub, chinaRub, cargoLine, tracksActual, tracksExpected, missingTracks, boxDelivery: { cargo: cargoRub, tk: tkRub, pack: packRub, frame: frameRub, ins: insRub, extra: extraRub, total: boxPool }, prelimTotal, boxWeight: allW, boxVolume: allV, isPreliminary, tariffNoWeight, cellCode: box.cellCode, tariff, missingWeight };
  window._lastCalcData = d;
  document.getElementById('results').innerHTML = renderSummaryHTML(d, false);
}

function switchSumCur(sel) {
  const val = sel.parentElement.querySelector('.sum-val');
  const rub = parseFloat(val.dataset.rub)||0;
  const cur = sel.value; const rates = getBoxRates();
  let out = rub, sym = '₽';
  if (cur==='CNY') { out = rates.cny ? rub/rates.cny : 0; sym='¥'; }
  else if (cur==='USD') { out = rates.usd ? rub/rates.usd : 0; sym='$'; }
  else if (cur==='USDT') { out = rates.usdt ? rub/rates.usdt : 0; sym='₮'; }
  val.textContent = formatNum(out)+' '+sym;
}
function sumRow(label, rub) {
  return `<div class="sum-row"><span class="sum-label">${label}</span><b class="sum-val" data-rub="${rub}">${formatNum(rub)} ₽</b><select onchange="switchSumCur(this)"><option value="RUB">₽</option><option value="CNY">¥</option><option value="USD">$</option><option value="USDT">₮</option></select></div>`;
}
function renderSummaryHTML(d, isHistory) {
  let html = '<div class="result-box" style="margin-top:12px;">';
  if (d.missingWeight && d.missingWeight.length) {
    const shown = d.missingWeight.slice(0,5).map(m => `«${m.name}» (${m.trackCode})`).join(', ');
    const more = d.missingWeight.length>5 ? ` и ещё ${d.missingWeight.length-5}` : '';
    html += `<div class="prelim-notice danger">⚠️ <b>Вес отсутствует полностью</b> у товаров: ${shown}${more}. Доставка для них считается по количеству штук, а если в треке нет никакого веса — не считается вовсе.</div>`;
  }
  if (d.isPreliminary) {
    html += `<div class="prelim-notice">⚠️ <b>Предварительный расчёт:</b> строка «Карго» не заполнена — её заменил тариф «${d.tariff.name}» (${formatNum(d.tariff.amount)} ${tariffSym(d.tariff.currency)}/кг) по весу или объёму каждого трека. ТК, упаковка, обрешётка, страховка и доп. учтены сверху.</div>`;
  } else if (d.tariffNoWeight) {
    html += `<div class="prelim-notice">⚠️ Выбран тариф «${d.tariff.name}», но нет веса и размеров. Укажи вес упаковки, размеры трека (или вес товаров) — и появится предварительный расчёт.</div>`;
  }
  html += `<div class="result-item total-box"><div class="result-info">
    <h3>💰 ${d.isPreliminary?'Предварительная':'Общая'} стоимость</h3>
    <p class="result-total" style="font-size:20px;">${formatNum(d.totals.rub)} ₽</p>`;
  html += sumRow('🛍 Стоимость товаров', d.goodsRub||0);
  html += sumRow('🚚 Доставка карго' + (d.isPreliminary ? ' (по тарифу)' : ''), d.cargoLine||0);
  if ((d.chinaRub||0) > 0) html += sumRow('🚚 Доставка по Китаю', d.chinaRub);
  if ((d.boxDelivery.tk||0) > 0) html += sumRow('🚛 Доставка ТК', d.boxDelivery.tk);
  if ((d.boxDelivery.pack||0) > 0) html += sumRow('📦 Упаковка', d.boxDelivery.pack);
  if ((d.boxDelivery.frame||0) > 0) html += sumRow('🧱 Обрешётка', d.boxDelivery.frame);
  if ((d.boxDelivery.ins||0) > 0) html += sumRow('🛡️ Страховка', d.boxDelivery.ins);
  if ((d.boxDelivery.extra||0) > 0) html += sumRow('📋 Прочее', d.boxDelivery.extra);
  html += sumRow('💰 Общая сумма затрат', d.totals.rub);
  html += `<div class="summary-row">
      <div class="summary-block ok"><div class="num">${formatNum(d.boxWeight||0)} кг</div><div class="lbl">⚖️ Вес учтённого товара</div></div>
      <div class="summary-block ok"><div class="num">${formatNum(d.boxVolume||0)} м³</div><div class="lbl">📦 Объём учтённого товара</div></div>
      <div class="summary-block ${d.missingTracks>0?'warn':'ok'}"><div class="num">${d.tracksActual}${d.tracksExpected?'/'+d.tracksExpected:''}</div><div class="lbl">📦 Треки внесено/ожидаем${d.missingTracks?` (не внесено ${d.missingTracks})`:''}</div></div>
    </div>
    <p class="summary-hint">Вес трека = большее из веса упаковки и суммы весов товаров; если плотность ниже порога — берётся объёмный вес. Брак исключён из всех сумм, веса и объёма.</p>
    <div style="display:flex; gap:5px; margin-top:10px; flex-wrap:wrap;">
      <button class="btn-secondary btn-small" onclick="copyResults()">📋 Текст</button>
      <button class="btn-info btn-small" onclick="exportPDF()">📄 PDF</button>
      <button class="btn-secondary btn-small" onclick="exportExcel()">📊 Excel</button>
      ${isHistory ? '' : `<button class="btn-secondary btn-small" onclick="saveToHistory()">💾 В историю</button>`}
    </div>
  </div></div></div>`;
  return html;
}

function saveToHistory() {
  const d = window._lastCalcData; if (!d) return;
  const name = prompt('Название:', d.boxName); if (!name) return;
  const h = load(K.history, []); h.unshift({ id: Date.now(), name, date: new Date().toISOString(), data: d });
  save(K.history, h); alert('✅ Сохранено в историю');
}
function renderHistory() {
  const h = load(K.history, []);
  const list = document.getElementById('historyList');
  if (!h.length) { list.innerHTML = '<div class="empty-state"><div class="icon">📜</div><p>История пуста</p></div>'; return; }
  list.innerHTML = h.map(x => `<div class="card" style="cursor:pointer;" onclick="viewHistory(${x.id})"><div style="display:flex; justify-content:space-between;"><div><div style="font-weight:600;">${x.name}</div><div style="font-size:11px; color:var(--text3);">${new Date(x.date).toLocaleDateString('ru-RU')}</div></div><div style="font-size:14px; font-weight:700; color:var(--accent);">${formatNum(x.data.totals.rub)} ₽</div></div><button class="btn-tiny btn-danger" onclick="event.stopPropagation(); deleteHistory(${x.id})" style="margin-top:5px;">🗑</button></div>`).join('');
}
function viewHistory(id) { const x = load(K.history, []).find(y => y.id === id); if (!x) return; window._lastCalcData = x.data; document.getElementById('historyViewContent').innerHTML = `<div class="modal-head"><h2>📜 ${x.name}</h2><button class="modal-close" onclick="closeHistoryView()">✕</button></div>` + renderSummaryHTML(x.data, true); document.getElementById('historyViewModal').classList.add('active'); }
function closeHistoryView() { document.getElementById('historyViewModal').classList.remove('active'); }
function deleteHistory(id) { if (!confirm('Удалить запись?')) return; save(K.history, load(K.history, []).filter(x => x.id !== id)); renderHistory(); }
