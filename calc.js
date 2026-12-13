function recalc() {
  if (!currentBoxId) return;
  const box = getCurrentBox(); if (!box) return;
  const commission = parseFloat(document.getElementById('boxCommission').value) || parseFloat(document.getElementById('commissionRate').value)||0;
  const rates = getBoxRates();
  const cnyRate = rates.cny;
  const boxCargoRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryCargo').value)||0, document.getElementById('boxCurrencyCargo').value, rates);
  const boxTKRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryTK').value)||0, document.getElementById('boxCurrencyTK').value, rates);
  const boxExtraRub = toRubWithRates(parseFloat(document.getElementById('boxDeliveryExtra').value)||0, document.getElementById('boxCurrencyExtra').value, rates);
  const boxDeliveryRub = boxCargoRub + boxTKRub + boxExtraRub;
  const boxWeightInput = parseFloat(document.getElementById('boxTotalWeight').value)||0;
  const tracksExpected = parseInt(document.getElementById('boxTracksCount').value)||0;
  const tariff = getSelectedTariff();
  const usePrelim = !!tariff && boxDeliveryRub === 0;
  const tariffRateRub = usePrelim ? toRubWithRates(tariff.amount, tariff.currency, rates) : 0;
  const densityThreshold = parseFloat(document.getElementById('boxDensityThreshold').value)||100;
  const tracks = Array.from(document.querySelectorAll('.track-card'));
  if (!tracks.length) { document.getElementById('results').innerHTML = ''; return; }

  let allW=0, allMqty=0, allNqty=0, allV=0;
  tracks.forEach(t => t.querySelectorAll('.item-card').forEach(r => {
    if (r.classList.contains('defect')) return;
    const wt = parseFloat(r.querySelector('.itemWeightTotal').value)||0;
    const q = parseInt(r.querySelector('.itemQty').value)||1;
    if (wt>0){allW+=wt;allMqty+=q;} else allNqty+=q;
  }));
  const boxMode = distMode(allW, allMqty, allNqty);
  const boxB = mixedBase(allW, allMqty, allNqty, boxWeightInput);

  const prelimMap = new Map();
  const missingWeight = [];
  let anyPrelim = 0;
  tracks.forEach(t => {
    const tCode = t.querySelector('.trackCode').value.trim() || 'Трек без номера';
    let prelim = 0, baseW = 0, iw = 0;
    const l = parseFloat(t.querySelector('.trackLength').value)||0;
    const w = parseFloat(t.querySelector('.trackWidth').value)||0;
    const h = parseFloat(t.querySelector('.trackHeight').value)||0;
    const volM3 = (l*w*h)/1000000;
    allV += volM3;
    t.querySelectorAll('.item-card').forEach(r => {
      if (r.classList.contains('defect')) return;
      const wt = parseFloat(r.querySelector('.itemWeightTotal').value)||0;
      iw += wt;
      if (wt <= 0) missingWeight.push({ name: r.querySelector('.itemName').value || 'Без названия', trackCode: tCode });
    });
    if (usePrelim && tariffRateRub > 0) {
      const packW = parseFloat(t.querySelector('.trackWeight').value)||0;
      const density = volM3 > 0 ? packW / volM3 : 0;
      baseW = density < densityThreshold && volM3 > 0 ? volM3 * 1000 : (packW > 0 ? packW : iw);
      prelim = baseW>0 ? tariffRateRub*baseW : 0;
    }
    prelimMap.set(t, { prelim, baseW, volM3 });
    anyPrelim += prelim;
  });
  const isPreliminary = usePrelim && anyPrelim > 0;

  let totalAll = 0, goodsRub = 0, chinaRub = 0, counted = 0, countedRub = 0, uncounted = 0;
  const allItems = [], tracksData = [];
  tracks.forEach((trackEl, ti) => {
    const trackCode = trackEl.querySelector('.trackCode').value.trim() || `Трек ${ti+1}`;
    const trackWInput = parseFloat(trackEl.querySelector('.trackWeight').value)||0;
    const trackCNY = parseFloat(trackEl.querySelector('.trackChinaDelivery').value)||0;
    const trackDel = trackCNY * cnyRate;
    chinaRub += trackDel;
    const pm = prelimMap.get(trackEl) || { prelim: 0, baseW: 0, volM3: 0 };
    const prelim = pm.prelim, baseW = pm.baseW;
    const trackPool = trackDel + prelim;
    const rows = Array.from(trackEl.querySelectorAll('.item-card'));
    if (!rows.length) return;
    let tw=0, tMqty=0, tNqty=0;
    rows.forEach(r => { if (r.classList.contains('defect')) return; const wt=parseFloat(r.querySelector('.itemWeightTotal').value)||0; const q=parseInt(r.querySelector('.itemQty').value)||1; if (wt>0){tw+=wt;tMqty+=q;} else tNqty+=q; });
    const trackMode = distMode(tw, tMqty, tNqty);
    const trackB = mixedBase(tw, tMqty, tNqty, trackWInput);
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
      const dTrack = defect ? 0 : shareFor(trackMode, trackPool, wt, qty, tw, tNqty, trackB);
      const dBox = defect ? 0 : shareFor(boxMode, boxDeliveryRub, wt, qty, allW, allNqty, boxB);
      const sub = priceRub;
      const comm = sub*commission/100;
      const total = defect ? 0 : sub + dTrack + dBox + comm;
      const revenue = target*qty;
      const costPer = (!defect && qty>0) ? total/qty : 0;
      if (costPerEl) costPerEl.value = costPer ? money2(costPer) : '';
      if (defect) uncounted += qty; else { counted += qty; countedRub += total; trackTotal += total; totalAll += total; goodsRub += sub; }
      const it = { name, priceCNY, priceRub, weight: weightTotal, qty, totalRub: total, costPer, marketplaceUrl: url, note, rate: cr, defect, targetPrice: target, trackCode, deliveryShareTrack: dTrack, deliveryShareBox: dBox, commissionRub: comm, subtotalRub: sub, revenue };
      tItems.push(it); allItems.push(it);
      if (defect) { live.innerHTML = `<div class="live-main"><span style="color:var(--danger); font-weight:600;">⚠️ Брак — исключён из расчёта</span></div>`; return; }
      const bd = 'bd_'+Math.random().toString(36).substr(2,9);
      let marginHtml = '';
      if (target>0) { const m = revenue-total; const mPct = revenue>0 ? (m/revenue*100) : 0; marginHtml = `<div class="live-margin" style="color:${m>=0?'#4caf50':'var(--danger)'}">💹 Маржа: ${formatNum(m)} ₽ (${mPct.toFixed(1)}%) · Выручка: ${formatNum(revenue)} ₽</div>`; }
      const delSum = dTrack + dBox;
      live.innerHTML = `
        <div class="live-main" onclick="this.nextElementSibling.classList.toggle('show')">
          <span class="live-total">💰 ${formatNum(total)} ₽</span>
          <span class="live-del">${qty>1?`себест./шт: ${money2(costPer)} ₽ `:''}${delSum>0 ? `доставка: ${formatNum(delSum)} ₽` : ''}</span>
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
    let tl = trackEl.querySelector('.track-live');
    if (!tl) { tl = document.createElement('div'); tl.className = 'track-live'; trackEl.insertBefore(tl, trackEl.querySelector('.track-minimize')); }
    const lines = [];
    if (trackCNY > 0) lines.push(`<p style="margin:2px 0">🚚 <b>Доставка по Китаю:</b> ${formatNum(trackCNY)} ¥ = <b>${formatNum(trackDel)} ₽</b>${trackWInput>0?` · вес упаковки ${formatNum(trackWInput)} кг`:''}</p>`);
    if (prelim > 0) lines.push(`<p style="margin:2px 0">⚠️ <b>Предварительно по тарифу:</b> ${formatNum(tariff.amount)} ${tariffSym(tariff.currency)}/кг × ${formatNum(baseW)} кг = <b>${formatNum(prelim)} ₽</b>${pm.volM3>0?` (объём ${formatNum(pm.volM3)} м³)`:''}</p>`);
    if (usePrelim && prelim === 0) lines.push(`<p style="margin:2px 0" class="warn-line">⚠️ Расходы по тарифу в этом треке НЕ рассчитаны: нет веса упаковки, размеров или веса товаров.</p>`);
    if (tNqty > 0) {
      const np = [];
      if (trackPool > 0) np.push(`доставка трека — ${modeLabel(trackMode, tNqty)}`);
      if (boxDeliveryRub > 0) np.push(`общие расходы — ${modeLabelShort(boxMode)}`);
      if (np.length) lines.push(`<p style="margin:2px 0">⚖️ Пометка: ${np.join('; ')}</p>`);
    }
    tl.innerHTML = `<div class="tl-lines">${lines.join('')}</div><div class="tl-subtotal"><span>📊 Подитог по треку</span><span>${formatNum(trackTotal)} ₽</span></div>`;
    tracksData.push({ trackCode, totalRub: trackTotal, deliveryRub: trackDel + prelim, deliveryCNY: trackCNY, prelim, weight: trackWInput, volume: pm.volM3, items: tItems });
  });

  const tracksActual = tracks.length;
  const missingTracks = tracksExpected > 0 ? Math.max(0, tracksExpected - tracksActual) : 0;
  const cargoDeliveryRub = boxCargoRub + anyPrelim;

  const d = { items: allItems, tracks: tracksData, totals: { rub: totalAll, cny: rubToCny(totalAll), usd: rubToUsd(totalAll), usdt: rubToUsdt(totalAll) }, commission, boxName: box.name, boxDate: box.date, countedItems: counted, uncounedItems: uncounted, countedRub, cnyRate, goodsRub, chinaRub, cargoDeliveryRub, tracksActual, tracksExpected, missingTracks, boxDelivery: { cargo: boxCargoRub, tk: boxTKRub, extra: boxExtraRub, total: boxDeliveryRub }, prelimTotal: anyPrelim, boxWeight: allW, boxVolume: allV, isPreliminary, tariffNoWeight: !!tariff && boxDeliveryRub === 0 && anyPrelim === 0, cellCode: box.cellCode, tariff, missingWeight };
  window._lastCalcData = d;
  document.getElementById('results').innerHTML = renderSummaryHTML(d, false);
}

function renderSummaryHTML(d, isHistory) {
  let html = '<div class="result-box" style="margin-top:12px;">';
  if (d.missingWeight && d.missingWeight.length) {
    const shown = d.missingWeight.slice(0,5).map(m => `«${m.name}» (${m.trackCode})`).join(', ');
    const more = d.missingWeight.length>5 ? ` и ещё ${d.missingWeight.length-5}` : '';
    html += `<div class="prelim-notice danger">⚠️ <b>Вес отсутствует полностью</b> у товаров: ${shown}${more}. Доставка для них считается по количеству штук, а если в треке нет никакого веса — не считается вовсе.</div>`;
  }
  if (d.isPreliminary) {
    html += `<div class="prelim-notice">⚠️ <b>Предварительный расчёт:</b> общие расходы не указаны. Доставка считана по тарифу «${d.tariff.name}» (${formatNum(d.tariff.amount)} ${tariffSym(d.tariff.currency)}/кг) отдельно по весу или объёму каждого трека.</div>`;
  } else if (d.tariffNoWeight) {
    html += `<div class="prelim-notice">⚠️ Выбран тариф «${d.tariff.name}», но нет веса и размеров. Укажи вес упаковки, размеры трека (или вес товаров) — и появится предварительный расчёт.</div>`;
  }
  html += `<div class="result-item total-box"><div class="result-info">
    <h3>💰 ${d.isPreliminary?'Предварительная':'Общая'} стоимость</h3>
    <p class="result-total" style="font-size:20px;">${formatNum(d.totals.rub)} ₽</p>`;
  html += sumRow('🛍 Стоимость товаров', d.goodsRub||0);
  html += sumRow('🚚 Доставка карго' + (d.prelimTotal>0 ? ' (вкл. предварительную)' : ''), d.cargoDeliveryRub||0);
  if ((d.chinaRub||0) > 0) html += sumRow('🚚 Доставка по Китаю', d.chinaRub);
  if ((d.boxDelivery.tk||0) > 0) html += sumRow('🚛 Доставка ТК', d.boxDelivery.tk);
  if ((d.boxDelivery.extra||0) > 0) html += sumRow('📋 Доп. расходы', d.boxDelivery.extra);
  html += sumRow('💰 Общая сумма затрат', d.totals.rub);
  html += `<div class="summary-row">
      <div class="summary-block ok"><div class="num">${formatNum(d.boxWeight||0)} кг</div><div class="lbl">⚖️ Вес учтённого товара</div></div>
      <div class="summary-block ok"><div class="num">${formatNum(d.boxVolume||0)} м³</div><div class="lbl">📦 Объём учтённого товара</div></div>
      <div class="summary-block ${d.missingTracks>0?'warn':'ok'}"><div class="num">${d.tracksActual}${d.tracksExpected?'/'+d.tracksExpected:''}</div><div class="lbl">📦 Треки внесено/ожидаем${d.missingTracks?` (не внесено ${d.missingTracks})`:''}</div></div>
    </div>
    <p class="summary-hint">Вес — суммарный вес товаров без брака. Объём — из размеров треков. Треки — сколько упаковок внесено из ожидаемого количества. Брак исключён из всех сумм, веса и объёма.</p>
    <div style="display:flex; gap:5px; margin-top:10px; flex-wrap:wrap;">
      <button class="btn-secondary btn-small" onclick="copyResults()">📋 Текст</button>
      <button class="btn-info btn-small" onclick="exportPDF()">📄 PDF</button>
      <button class="btn-secondary btn-small" onclick="exportExcel()">📊 Excel</button>
      ${isHistory ? '' : `<button class="btn-secondary btn-small" onclick="saveToHistory()">💾 В историю</button>`}
    </div>
  </div></div></div>`;
  return html;
}
