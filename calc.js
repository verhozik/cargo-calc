/* ===== calc.js ===== */
let recalcTimer=null;
function scheduleRecalc(){clearTimeout(recalcTimer);recalcTimer=setTimeout(recalc,80);}
function getCurrentBox(){return load(K.boxes,[]).find(b=>b.id===currentBoxId);}

function trackStats(track,items){
  let itemsW=0,m=0,n=0;
  items.forEach(i=>{if(i.defect)return;const wt=itemWeightTotal(i),q=parseInt(i.qty)||1;if(wt>0){itemsW+=wt;m+=q;}else n+=q;});
  const packW=parseFloat(track.weight)||0;
  const l=parseFloat(track.length)||0,w=parseFloat(track.width)||0,h=parseFloat(track.height)||0;
  const volM3=(l*w*h)/1000000;
  return {itemsW,m,n,packW,volM3};
}
function trackBase(st,threshold,tariffM3Rub){
  const density=st.volM3>0?(st.packW>0?st.packW:st.itemsW)/st.volM3:0;
  let baseW=Math.max(st.packW,st.itemsW),by='вес';
  if(st.volM3>0&&density>0&&density<threshold){if(tariffM3Rub>0){baseW=st.volM3*1000;by='объём';}else if(st.packW>0){baseW=st.packW;by='вес';}else{baseW=st.volM3*1000;by='объём';}}
  return {baseW,by};
}

function calcBoxTotal(box){
  const commission=parseFloat(box.commission)||parseFloat(document.getElementById('commissionRate').value)||0;
  const rates={cny:parseFloat(box.rateCNY)||0,usdt:parseFloat(box.rateUSDT)||0,usd:parseFloat(box.rateUSD)||0};
  const cargoEff=cargoEffective(box);
  const tkRub=toRubWithRates(parseFloat(box.deliveryTK)||0,box.currencyTK||'CNY',rates);
  const extraRub=toRubWithRates(parseFloat(box.deliveryExtra)||0,box.currencyExtra||'CNY',rates);
  const boxPool=cargoEff+tkRub+extraRub;
  const usePrelim=!!box.tariff&&cargoEff===0;
  const tariffRateRub=usePrelim?toRubWithRates(box.tariff.amount,box.tariff.currency,rates):0;
  const tariffM3Rub=toRubWithRates(parseFloat(box.tariffM3)||0,box.tariffM3Cur||'USD',rates);
  const threshold=parseFloat(box.densityThreshold)||100;
  const boxWeightInput=parseFloat(box.totalWeight)||0;
  let allW=0,allM=0,allN=0,prelimTotal=0;const stats=new Map();
  (box.tracks||[]).forEach(tr=>{
    const st=trackStats(tr,tr.items||[]);allW+=st.itemsW;allM+=st.m;allN+=st.n;
    const b=trackBase(st,threshold,tariffM3Rub);
    let prelim=0;if(usePrelim&&tariffRateRub>0&&b.baseW>0)prelim=tariffRateRub*b.baseW;
    prelimTotal+=prelim;stats.set(tr,{...st,...b,prelim});
  });
  const boxMode=distMode(allW,allM,allN);const boxB=mixedBase(allW,allM,allN,boxWeightInput);
  let total=0;
  (box.tracks||[]).forEach(tr=>{
    const st=stats.get(tr);const trackDel=(parseFloat(tr.chinaDelivery)||0)*rates.cny;const trackPool=trackDel+st.prelim;
    const tm=distMode(st.itemsW,st.m,st.n);const tb=mixedBase(st.itemsW,st.m,st.n,st.packW);
    (tr.items||[]).forEach(i=>{
      if(i.defect)return;
      const rate=parseFloat(i.customRate)||rates.cny;
      const priceRub=(parseFloat(i.priceRUB)||0)||((parseFloat(i.priceCNY)||0)*rate);
      const qty=parseInt(i.qty)||1;const wt=itemWeightTotal(i);
      total+=priceRub+shareFor(tm,trackPool,wt,qty,st.itemsW,st.n,tb)+shareFor(boxMode,boxPool,wt,qty,allW,allN,boxB)+(priceRub*commission/100);
    });
  });
  return total;
}

function calcA(){
  const rate=parseFloat(document.getElementById('rateA_cny').value)||0;
  const price=parseFloat(document.getElementById('priceA').value);const weight=parseFloat(document.getElementById('weightA').value);const dr=parseFloat(document.getElementById('rateA').value);
  if(!rate||!price||!weight||!dr){alert('Заполни все поля!');return;}
  const dc=weight*dr;
  document.getElementById('resultsA').innerHTML=`<div class="result-box"><div class="result-item" style="display:block"><h3>Себестоимость</h3><p>Цена: ${formatNum(price)} ¥ · Доставка: ${formatNum(dc)} ¥</p><p class="result-total">${formatNum((price+dc)*rate)} ₽</p></div></div>`;
}

function recalc(){
  if(!currentBoxId)return;const box=getCurrentBox();if(!box)return;
  const commission=parseFloat(document.getElementById('boxCommission').value)||parseFloat(document.getElementById('commissionRate').value)||0;
  const rates=getBoxRates();const cnyRate=rates.cny;
  const cargoRowRub=toRubWithRates(parseFloat(document.getElementById('boxDeliveryCargo').value)||0,document.getElementById('boxCurrencyCargo').value,rates);
  const subs={delivery:parseFloat(document.getElementById('cargoSubDelivery').value)||0,pack:parseFloat(document.getElementById('cargoSubPack').value)||0,ins:parseFloat(document.getElementById('cargoSubIns').value)||0,trans:parseFloat(document.getElementById('cargoSubTrans').value)||0,other:parseFloat(document.getElementById('cargoSubOther').value)||0};
  const subSum=subs.delivery+subs.pack+subs.ins+subs.trans+subs.other;
  const subRub=toRubWithRates(subSum,document.getElementById('boxCurrencyCargo').value,rates);
  const cargoEff=Math.max(cargoRowRub,subRub);
  const tkRub=toRubWithRates(parseFloat(document.getElementById('boxDeliveryTK').value)||0,document.getElementById('boxCurrencyTK').value,rates);
  const extraRub=toRubWithRates(parseFloat(document.getElementById('boxDeliveryExtra').value)||0,document.getElementById('boxCurrencyExtra').value,rates);
  const boxPool=cargoEff+tkRub+extraRub;
  const boxWeightInput=parseFloat(document.getElementById('boxTotalWeight').value)||0;
  const tracksExpected=parseInt(document.getElementById('boxTracksCount').value)||0;
  const tariff=getSelectedTariff();
  const usePrelim=!!tariff&&cargoEff===0;
  const tariffRateRub=usePrelim?toRubWithRates(tariff.amount,tariff.currency,rates):0;
  const tariffM3Rub=toRubWithRates(parseFloat(document.getElementById('boxTariffM3').value)||0,document.getElementById('boxTariffM3Cur').value,rates);
  const threshold=parseFloat(document.getElementById('boxDensityThreshold').value)||100;
  const tracks=Array.from(document.querySelectorAll('.track-card'));
  if(!tracks.length){document.getElementById('results').innerHTML='';return;}

  let allW=0,allM=0,allN=0,allV=0;const missingWeight=[];const stats=new Map();
  tracks.forEach(t=>{
    const tCode=t.querySelector('.trackCode').value.trim()||'Трек без номера';
    const items=Array.from(t.querySelectorAll('.item-card')).map(r=>({defect:r.classList.contains('defect'),weightTotal:parseFloat(r.querySelector('.itemWeightTotal').value)||0,qty:parseInt(r.querySelector('.itemQty').value)||1,name:r.querySelector('.itemName').value||'Без названия'}));
    const st=trackStats({weight:t.querySelector('.trackWeight').value,length:t.querySelector('.trackLength').value,width:t.querySelector('.trackWidth').value,height:t.querySelector('.trackHeight').value},items);
    items.forEach(i=>{if(!i.defect&&i.weightTotal<=0)missingWeight.push({name:i.name,trackCode:tCode});});
    allW+=st.itemsW;allM+=st.m;allN+=st.n;allV+=st.volM3;
    const b=trackBase(st,threshold,tariffM3Rub);
    let prelim=0;if(usePrelim&&tariffRateRub>0&&b.baseW>0)prelim=tariffRateRub*b.baseW;
    stats.set(t,{...st,...b,prelim});
  });
  const boxMode=distMode(allW,allM,allN);const boxB=mixedBase(allW,allM,allN,boxWeightInput);
  let prelimTotal=0;stats.forEach(s=>prelimTotal+=s.prelim);
  const cargoLine=cargoEff>0?cargoEff:prelimTotal;
  const isPreliminary=cargoEff===0&&prelimTotal>0;
  const tariffNoWeight=!!tariff&&cargoEff===0&&prelimTotal===0;

  let totalAll=0,goodsRub=0,chinaRub=0,counted=0,countedRub=0,uncounted=0;
  const allItems=[],tracksData=[];
  tracks.forEach((trackEl,ti)=>{
    const trackCode=trackEl.querySelector('.trackCode').value.trim()||`Трек ${ti+1}`;
    const st=stats.get(trackEl);
    const trackCNY=parseFloat(trackEl.querySelector('.trackChinaDelivery').value)||0;
    const trackDel=trackCNY*cnyRate;chinaRub+=trackDel;
    const trackPool=trackDel+st.prelim;
    const tm=distMode(st.itemsW,st.m,st.n);const tb=mixedBase(st.itemsW,st.m,st.n,st.packW);
    const rows=Array.from(trackEl.querySelectorAll('.item-card'));if(!rows.length)return;
    let trackTotal=0;const tItems=[];
    rows.forEach(row=>{
      let live=row.querySelector('.item-live');if(!live){live=document.createElement('div');live.className='item-live';row.appendChild(live);}
      const costPerEl=row.querySelector('.itemCostPer');
      const name=row.querySelector('.itemName').value||'Без названия';
      const priceCNY=parseFloat(row.querySelector('.itemPriceCNY').value)||0;
      const priceRUB=parseFloat(row.querySelector('.itemPriceRUB').value)||0;
      const weightTotal=parseFloat(row.querySelector('.itemWeightTotal').value)||0;
      const qty=parseInt(row.querySelector('.itemQty').value)||1;
      const url=row.querySelector('.itemMarketplace').value.trim();
      const note=row.querySelector('.itemNote').value.trim();
      const cr=parseFloat(row.querySelector('.itemCustomRate').value);
      const rate=cr||cnyRate;const priceRub=priceRUB||(priceCNY*rate);
      const target=parseFloat(row.querySelector('.itemTargetPrice').value)||0;
      const defect=row.classList.contains('defect');const wt=weightTotal;
      const dTrack=defect?0:shareFor(tm,trackPool,wt,qty,st.itemsW,st.n,tb);
      const dBox=defect?0:shareFor(boxMode,boxPool,wt,qty,allW,allN,boxB);
      const sub=priceRub;const comm=sub*commission/100;
      const total=defect?0:sub+dTrack+dBox+comm;
      const revenue=target*qty;const costPer=(!defect&&qty>0)?total/qty:0;
      if(costPerEl)costPerEl.value=costPer?money2(costPer):'';
      if(defect)uncounted+=qty;else{counted+=qty;countedRub+=total;trackTotal+=total;totalAll+=total;goodsRub+=sub;}
      const it={name,priceCNY,priceRub,weight:weightTotal,qty,totalRub:total,costPer,marketplaceUrl:url,note,rate:cr,defect,targetPrice:target,trackCode,deliveryShareTrack:dTrack,deliveryShareBox:dBox,commissionRub:comm,subtotalRub:sub,revenue};
      tItems.push(it);allItems.push(it);
      if(defect){live.innerHTML=`<div class="live-main"><span style="color:var(--danger);font-weight:600;">${ic('alert')} Брак — исключён из расчёта</span></div>`;return;}
      let marginHtml='';
      if(target>0){const m=revenue-total;const mp=revenue>0?(m/revenue*100):0;marginHtml=`<div class="live-margin" style="color:${m>=0?'var(--accent)':'var(--danger)'}">${ic('trend')} Маржа: ${formatNum(m)} ₽ (${mp.toFixed(1)}%) · Выручка: ${formatNum(revenue)} ₽</div>`;}
      const delSum=dTrack+dBox;
      live.innerHTML=`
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
        </div>${marginHtml}`;
    });
    const twarn=trackEl.querySelector('.track-warn');const wp=[];
    if(cargoEff===0&&st.prelim>0)wp.push(`${ic('alert')} По тарифу (${st.by}): ${formatNum(st.prelim)} ₽`);
    if(cargoEff===0&&st.prelim===0&&tariff)wp.push(`${ic('alert')} Тариф не рассчитан: нет веса/размеров`);
    if(st.n>0)wp.push(`${ic('scale')} Без веса: ${st.n} шт — по количеству`);
    if(twarn){twarn.innerHTML=wp.join(' &nbsp;·&nbsp; ');twarn.style.display=wp.length?'':'none';}
    let tl=trackEl.querySelector('.track-live');if(!tl){tl=document.createElement('div');tl.className='track-live';trackEl.insertBefore(tl,trackEl.querySelector('.track-minimize'));}
    const lines=[];
    if(trackCNY>0)lines.push(`<p style="margin:2px 0">${ic('truck2')} <b>Доставка по Китаю:</b> ${formatNum(trackCNY)} ¥ = <b>${formatNum(trackDel)} ₽</b>${st.packW>0?` · вес упак. ${formatNum(st.packW)} кг`:''}${st.volM3>0?` · объём ${formatNum(st.volM3)} м³`:''}</p>`);
    if(cargoEff===0&&st.prelim>0)lines.push(`<p style="margin:2px 0">${ic('alert')} <b>По тарифу (${st.by}):</b> ${formatNum(tariff.amount)} ${tariffSym(tariff.currency)}/кг × ${formatNum(st.baseW)} = <b>${formatNum(st.prelim)} ₽</b></p>`);
    if(cargoEff===0&&st.prelim===0&&tariff)lines.push(`<p style="margin:2px 0" class="warn-line">${ic('alert')} Расходы по тарифу НЕ рассчитаны: нет веса и размеров.</p>`);
    if(st.n>0){const np=[];if(trackPool>0)np.push(`доставка трека — ${modeLabel(tm,st.n)}`);if(boxPool>0)np.push(`общие расходы — ${modeLabelShort(boxMode)}`);if(np.length)lines.push(`<p style="margin:2px 0">${ic('scale')} Пометка: ${np.join('; ')}</p>`);}
    tl.innerHTML=`<div class="tl-lines">${lines.join('')}</div><div class="tl-subtotal"><span>Подитог по треку</span><span>${formatNum(trackTotal)} ₽</span></div>`;
    tracksData.push({trackCode,totalRub:trackTotal,deliveryRub:trackDel+st.prelim,deliveryCNY:trackCNY,prelim:st.prelim,prelimBy:st.by,weight:st.packW,volume:st.volM3,items:tItems});
  });

  const tracksActual=tracks.length;
  const missingTracks=tracksExpected>0?Math.max(0,tracksExpected-tracksActual):0;
  const d={items:allItems,tracks:tracksData,totals:{rub:totalAll,cny:rubToCny(totalAll),usd:rubToUsd(totalAll),usdt:rubToUsdt(totalAll)},commission,commissionEff:commission,boxName:box.name,boxDate:box.date,countedItems:counted,uncounedItems:uncounted,countedRub,cnyRate,goodsRub,chinaRub,cargoLine,cargoSubs:{delivery:toRubWithRates(subs.delivery,document.getElementById('boxCurrencyCargo').value,rates),pack:toRubWithRates(subs.pack,document.getElementById('boxCurrencyCargo').value,rates),ins:toRubWithRates(subs.ins,document.getElementById('boxCurrencyCargo').value,rates),trans:toRubWithRates(subs.trans,document.getElementById('boxCurrencyCargo').value,rates),other:toRubWithRates(subs.other,document.getElementById('boxCurrencyCargo').value,rates)},tracksActual,tracksExpected,missingTracks,boxDelivery:{cargo:cargoEff,tk:tkRub,extra:extraRub,total:boxPool},prelimTotal,boxWeight:allW,boxVolume:allV,isPreliminary,tariffNoWeight,cellCode:box.cellCode,tariff,missingWeight};
  window._lastCalcData=d;
  document.getElementById('results').innerHTML=renderSummaryHTML(d,false);
}

function switchSumCur(sel){
  const val=sel.parentElement.querySelector('.sum-val');const rub=parseFloat(val.dataset.rub)||0;const cur=sel.value;const rates=getBoxRates();
  let out=rub,sym='₽';
  if(cur==='CNY'){out=rates.cny?rub/rates.cny:0;sym='¥';}else if(cur==='USD'){out=rates.usd?rub/rates.usd:0;sym='$';}else if(cur==='USDT'){out=rates.usdt?rub/rates.usdt:0;sym='₮';}
  val.textContent=formatNum(out)+' '+sym;
}
function sumRow(label,rub){return `<div class="sum-row"><span class="sum-label">${label}</span><b class="sum-val" data-rub="${rub}">${formatNum(rub)} ₽</b><select onchange="switchSumCur(this)"><option value="RUB">₽</option><option value="CNY">¥</option><option value="USD">$</option><option value="USDT">₮</option></select></div>`;}
function toggleSumSub(btn){const w=btn.closest('.sum-row').nextElementSibling;if(w&&w.classList.contains('sum-sub'))w.classList.toggle('opt-hidden');}

function renderSummaryHTML(d,isHistory){
  let html='<div class="result-box" style="margin-top:12px;">';
  if(d.missingWeight&&d.missingWeight.length){
    const shown=d.missingWeight.slice(0,5).map(m=>`«${m.name}» (${m.trackCode})`).join(', ');
    const more=d.missingWeight.length>5?` и ещё ${d.missingWeight.length-5}`:'';
    html+=`<div class="prelim-notice danger">${ic('alert')}<div><b>Вес отсутствует полностью</b> у товаров: ${shown}${more}. Доставка для них считается по количеству штук.</div></div>`;
  }
  if(d.isPreliminary)html+=`<div class="prelim-notice">${ic('info')}<div><b>Предварительный расчёт:</b> строка «Карго» не заполнена — её заменил тариф «${d.tariff.name}» по весу или объёму каждого трека. ТК и прочее учтены сверху.</div></div>`;
  else if(d.tariffNoWeight)html+=`<div class="prelim-notice">${ic('info')}<div>Выбран тариф «${d.tariff.name}», но нет веса и размеров. Укажи вес упаковки или размеры трека.</div></div>`;
  html+=`<div class="result-item total-box"><div class="result-info"><h3>${ic('coins')} ${d.isPreliminary?'Предварительная':'Общая'} стоимость</h3><p class="result-total" style="font-size:20px;">${formatNum(d.totals.rub)} ₽</p>`;
  if((d.goodsRub||0)>0)html+=sumRow(ic('bag')+' Стоимость товаров',d.goodsRub);
  const cs=d.cargoSubs||{};const hasSub=(cs.delivery||0)+(cs.pack||0)+(cs.ins||0)+(cs.trans||0)+(cs.other||0)>0;
  if((d.cargoLine||0)>0||hasSub){
    html+=`<div class="sum-row"><span class="sum-label">${ic('truck')} Доставка карго${d.isPreliminary?' (по тарифу)':''}</span><b class="sum-val" data-rub="${d.cargoLine||0}">${formatNum(d.cargoLine||0)} ₽</b><select onchange="switchSumCur(this)"><option value="RUB">₽</option><option value="CNY">¥</option><option value="USD">$</option><option value="USDT">₮</option></select>${hasSub?`<button class="btn-tiny btn-secondary" onclick="toggleSumSub(this)">${ic('chev-d')}</button>`:''}</div>`;
    if(hasSub){
      html+=`<div class="sum-sub opt-hidden">`;
      if(cs.delivery>0)html+=sumRow('Доставка',cs.delivery);
      if(cs.pack>0)html+=sumRow('Упаковка',cs.pack);
      if(cs.ins>0)html+=sumRow('Страховка',cs.ins);
      if(cs.trans>0)html+=sumRow('Перевалка',cs.trans);
      if(cs.other>0)html+=sumRow('Другое',cs.other);
      html+=`</div>`;
    }
  }
  if((d.chinaRub||0)>0)html+=sumRow(ic('truck2')+' Доставка по Китаю',d.chinaRub);
  if((d.boxDelivery.tk||0)>0)html+=sumRow(ic('truck2')+' Доставка ТК',d.boxDelivery.tk);
  if((d.boxDelivery.extra||0)>0)html+=sumRow(ic('clip')+' Прочее',d.boxDelivery.extra);
  html+=sumRow(ic('wallet')+' Общая сумма затрат',d.totals.rub);
  html+=`<div class="summary-row">
    <div class="summary-block ok"><div class="num">${formatNum(d.boxWeight||0)} кг</div><div class="lbl">${ic('scale')} Вес учтённого товара</div></div>
    <div class="summary-block ok"><div class="num">${formatNum(d.boxVolume||0)} м³</div><div class="lbl">${ic('box')} Объём</div></div>
    <div class="summary-block ${d.missingTracks>0?'warn':'ok'}"><div class="num">${d.tracksActual}${d.tracksExpected?'/'+d.tracksExpected:''}</div><div class="lbl">${ic('box')} Треки${d.missingTracks?` (не внесено ${d.missingTracks})`:''}</div></div>
  </div>
  <p class="summary-hint">Вес трека = большее из веса упаковки и суммы весов товаров; при плотности ниже порога — объёмный вес. Брак исключён из сумм, веса и объёма.</p>
  <div style="display:flex;gap:5px;margin-top:10px;flex-wrap:wrap;">
    <button class="btn-secondary btn-small" onclick="copyResults()">${ic('clip')} Текст</button>
    <button class="btn-info btn-small" onclick="exportPDF()">${ic('file')} PDF</button>
    <button class="btn-secondary btn-small" onclick="exportExcel()">${ic('table')} Excel</button>
    ${isHistory?'':`<button class="btn-secondary btn-small" onclick="saveToHistory()">${ic('save')} В историю</button>`}
  </div></div></div></div>`;
  return html;
}

function saveToHistory(){const d=window._lastCalcData;if(!d)return;const name=prompt('Название:',d.boxName);if(!name)return;const h=load(K.history,[]);h.unshift({id:Date.now(),name,date:new Date().toISOString(),data:d});save(K.history,h);alert('Сохранено в историю');}
function renderHistory(){
  const h=load(K.history,[]);const list=document.getElementById('historyList');
  if(!h.length){list.innerHTML=`<div class="empty-state">${ic('clock').replace('class="ic"','class="ic big"')}<p>История пуста</p></div>`;return;}
  list.innerHTML=h.map(x=>`<div class="card" style="cursor:pointer;" onclick="viewHistory(${x.id})"><div style="display:flex;justify-content:space-between;"><div><div style="font-weight:600;">${x.name}</div><div style="font-size:11px;color:var(--text3);">${new Date(x.date).toLocaleDateString('ru-RU')}</div></div><div style="font-size:14px;font-weight:700;color:var(--accent);">${formatNum(x.data.totals.rub)} ₽</div></div><button class="btn-tiny btn-danger" onclick="event.stopPropagation();deleteHistory(${x.id})" style="margin-top:5px;">${ic('trash')}</button></div>`).join('');
}
function viewHistory(id){const x=load(K.history,[]).find(y=>y.id===id);if(!x)return;window._lastCalcData=x.data;document.getElementById('historyViewContent').innerHTML=`<div class="modal-head"><h2>${ic('clock')} ${x.name}</h2><button class="modal-close" onclick="closeHistoryView()">${ic('x')}</button></div>`+renderSummaryHTML(x.data,true);document.getElementById('historyViewModal').classList.add('active');}
function closeHistoryView(){document.getElementById('historyViewModal').classList.remove('active');}
function deleteHistory(id){if(!confirm('Удалить запись?'))return;save(K.history,load(K.history,[]).filter(x=>x.id!==id));renderHistory();}
