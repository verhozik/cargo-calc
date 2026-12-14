/* ===== box.js ===== */
function itemWeightTotal(i){return parseFloat(i.weightTotal)||0;}

function createNewBox(){
  const def=load(K.rates,{});const boxes=load(K.boxes,[]);
  boxes.push({id:Date.now(),name:'Коробка '+new Date().toLocaleDateString('ru-RU'),schema:SCHEMA,cargoId:null,cellCode:'',tariff:null,status:'paid',date:new Date().toISOString().slice(0,10),arrival:'',rateCNY:def.cny||'12.5',rateUSDT:def.usdt||'92.0',rateUSD:def.usd||'90.0',totalWeight:'',tracksCount:'',deliveryCargo:'',deliveryTK:'',deliveryExtra:'',currencyCargo:'CNY',currencyTK:'CNY',currencyExtra:'CNY',cargoSubDelivery:'',cargoSubPack:'',cargoSubIns:'',cargoSubTrans:'',cargoSubOther:'',commission:'',densityThreshold:'',tariffM3:'',tariffM3Cur:'USD',dimsOn:false,showCommission:false,boxL:'',boxW:'',boxH:'',tracks:[]});
  save(K.boxes,boxes);openBox(boxes[boxes.length-1].id);
}

function openBox(id){
  currentBoxId=id;save(K.currentBox,id);
  const boxes=load(K.boxes,[]);const box=boxes.find(b=>b.id===id);if(!box)return;
  migrateBox(box);
  const g=id=>document.getElementById(id);
  g('boxName').value=box.name||'';g('boxStatus').value=box.status||'paid';
  g('boxDate').value=box.date||'';g('boxArrival').value=box.arrival||'';
  g('boxRateCNY').value=box.rateCNY||'';g('boxRateUSDT').value=box.rateUSDT||'';g('boxRateUSD').value=box.rateUSD||'';
  g('boxTotalWeight').value=box.totalWeight||'';g('boxTracksCount').value=box.tracksCount||'';
  g('boxDeliveryCargo').value=box.deliveryCargo||'';g('boxDeliveryTK').value=box.deliveryTK||'';g('boxDeliveryExtra').value=box.deliveryExtra||'';
  g('boxCurrencyCargo').value=box.currencyCargo||'CNY';g('boxCurrencyTK').value=box.currencyTK||'CNY';g('boxCurrencyExtra').value=box.currencyExtra||'CNY';
  g('cargoSubDelivery').value=box.cargoSubDelivery||'';g('cargoSubPack').value=box.cargoSubPack||'';g('cargoSubIns').value=box.cargoSubIns||'';g('cargoSubTrans').value=box.cargoSubTrans||'';g('cargoSubOther').value=box.cargoSubOther||'';
  g('boxCommission').value=box.commission||'';g('boxDensityThreshold').value=box.densityThreshold||'';g('boxTariffM3').value=box.tariffM3||'';g('boxTariffM3Cur').value=box.tariffM3Cur||'USD';
  g('boxL').value=box.boxL||'';g('boxW').value=box.boxW||'';g('boxH').value=box.boxH||'';
  document.body.classList.toggle('show-dims',!!box.dimsOn);
  g('commissionCard').classList.toggle('opt-hidden',!box.showCommission);
  g('boxInfoWrap').classList.remove('info-hidden');
  const sel=g('boxCargo');
  sel.innerHTML='<option value="">— Не выбрано —</option>'+load(K.cargo,[]).map(c=>`<option value="${c.id}" ${c.id===box.cargoId?'selected':''}>${c.name}</option>`).join('');
  populateCellSelect(box.cargoId,box.cellCode);
  populateTariffSelect(box.cargoId,box.tariff);
  syncCargoCurTags();
  g('tracksList').innerHTML='';g('searchBox').value='';
  if((!box.tracks||!box.tracks.length)&&box.items&&box.items.length){box.tracks=[{id:Date.now(),trackCode:'Старый трек',weight:'',chinaDelivery:'',length:'',width:'',height:'',items:box.items}];delete box.items;}
  (box.tracks||[]).forEach(t=>addTrack(t));
  if(!box.tracks||!box.tracks.length)addTrack();
  ['boxName','boxStatus','boxDate','boxArrival','boxCargo','boxCellCode','boxTariff','boxRateCNY','boxRateUSDT','boxRateUSD','boxTotalWeight','boxTracksCount','boxDeliveryCargo','boxDeliveryTK','boxDeliveryExtra','boxCurrencyCargo','boxCurrencyTK','boxCurrencyExtra','cargoSubDelivery','cargoSubPack','cargoSubIns','cargoSubTrans','cargoSubOther','boxCommission','boxDensityThreshold','boxTariffM3','boxTariffM3Cur','boxL','boxW','boxH'].forEach(fid=>{
    const el=g(fid);if(!el)return;
    el.onchange=()=>{saveCurrentBox();scheduleRecalc();};
    el.oninput=()=>{saveCurrentBox();scheduleRecalc();};
  });
  switchMode('BoxEdit');recalc();
}

function populateCellSelect(cargoId,selected){
  const sel=document.getElementById('boxCellCode');
  const cargo=load(K.cargo,[]).find(c=>c.id===parseInt(cargoId));
  const cells=(cargo&&cargo.cells&&cargo.cells.length)?cargo.cells:(cargo&&cargo.cellCode?[cargo.cellCode]:[]);
  sel.innerHTML='<option value="">— Не выбран —</option>'+cells.map(c=>`<option value="${c}" ${c===selected?'selected':''}>${c}</option>`).join('')+'<option value="__custom">Свой код…</option>';
  if(selected&&cells.indexOf(selected)===-1){sel.innerHTML+=`<option value="${selected}" selected>${selected}</option>`;}
  sel.onchange=()=>{if(sel.value==='__custom'){const v=prompt('Введи код ячейки:');if(v){sel.innerHTML+=`<option value="${v}" selected>${v}</option>`;sel.value=v;}else sel.value='';}saveCurrentBox();};
}

function saveCurrentBox(){
  if(!currentBoxId)return;
  const boxes=load(K.boxes,[]);const idx=boxes.findIndex(b=>b.id===currentBoxId);if(idx===-1)return;
  const tracks=[];
  document.querySelectorAll('.track-card').forEach(trackEl=>{
    const items=[];trackEl.querySelectorAll('.item-card').forEach(row=>items.push(collectItemData(row)));
    tracks.push({id:trackEl.dataset.trackId,trackCode:trackEl.querySelector('.trackCode').value,weight:trackEl.querySelector('.trackWeight').value,chinaDelivery:trackEl.querySelector('.trackChinaDelivery').value,length:trackEl.querySelector('.trackLength').value,width:trackEl.querySelector('.trackWidth').value,height:trackEl.querySelector('.trackHeight').value,minimized:trackEl.classList.contains('minimized'),items});
  });
  const g=id=>{const e=document.getElementById(id);return e?e.value:'';};
  boxes[idx]={...boxes[idx],schema:SCHEMA,name:g('boxName'),cargoId:parseInt(g('boxCargo'))||null,cellCode:g('boxCellCode'),tariff:getSelectedTariff(),status:g('boxStatus'),date:g('boxDate'),arrival:g('boxArrival'),rateCNY:g('boxRateCNY'),rateUSDT:g('boxRateUSDT'),rateUSD:g('boxRateUSD'),totalWeight:g('boxTotalWeight'),tracksCount:g('boxTracksCount'),deliveryCargo:g('boxDeliveryCargo'),deliveryTK:g('boxDeliveryTK'),deliveryExtra:g('boxDeliveryExtra'),currencyCargo:g('boxCurrencyCargo'),currencyTK:g('boxCurrencyTK'),currencyExtra:g('boxCurrencyExtra'),cargoSubDelivery:g('cargoSubDelivery'),cargoSubPack:g('cargoSubPack'),cargoSubIns:g('cargoSubIns'),cargoSubTrans:g('cargoSubTrans'),cargoSubOther:g('cargoSubOther'),commission:g('boxCommission'),densityThreshold:g('boxDensityThreshold'),tariffM3:g('boxTariffM3'),tariffM3Cur:g('boxTariffM3Cur'),boxL:g('boxL'),boxW:g('boxW'),boxH:g('boxH'),dimsOn:document.body.classList.contains('show-dims'),showCommission:!document.getElementById('commissionCard').classList.contains('opt-hidden'),tracks};
  save(K.boxes,boxes);
}
function backToBoxes(){saveCurrentBox();currentBoxId=null;switchMode('boxes');}
function deleteCurrentBox(){if(!confirm('Удалить коробку?'))return;save(K.boxes,load(K.boxes,[]).filter(b=>b.id!==currentBoxId));currentBoxId=null;switchMode('boxes');}
function duplicateCurrentBox(){
  saveCurrentBox();
  const boxes=load(K.boxes,[]);const box=boxes.find(b=>b.id===currentBoxId);if(!box)return;
  const copy=JSON.parse(JSON.stringify(box));copy.id=Date.now();copy.name=(box.name||'Коробка')+' (копия)';
  boxes.push(copy);save(K.boxes,boxes);openBox(copy.id);
}

/* ===== меню коробки ===== */
function boxMenu(btn){
  const dd=btn.parentElement.querySelector('.dropdown');const was=dd.classList.contains('open');closeAllMenus();if(was)return;
  const box=load(K.boxes,[]).find(b=>b.id===currentBoxId)||{};
  const dimsOn=document.body.classList.contains('show-dims');
  const commOn=!document.getElementById('commissionCard').classList.contains('opt-hidden');
  const infoHidden=document.getElementById('boxInfoWrap').classList.contains('info-hidden');
  dd.innerHTML=`
    <button class="dd-item" onclick="boxAct('info',this)">${ic(infoHidden?'chev-d':'chev-u')} ${infoHidden?'Развернуть информацию':'Свернуть информацию'}</button>
    <button class="dd-item" onclick="boxAct('dims',this)">${ic('ruler')} Габариты <span class="dd-check">${dimsOn?ic('check'):''}</span></button>
    <button class="dd-item" onclick="boxAct('comm',this)">${ic('percent')} Комиссия и объёмный тариф <span class="dd-check">${commOn?ic('check'):''}</span></button>
    <div class="dd-sep"></div>
    <button class="dd-item" onclick="boxAct('copy',this)">${ic('copy')} Копировать коробку</button>
    <button class="dd-item danger" onclick="boxAct('del',this)">${ic('trash')} Удалить коробку</button>`;
  dd.classList.add('open');
}
function boxAct(a,el){
  closeAllMenus();
  if(a==='info'){document.getElementById('boxInfoWrap').classList.toggle('info-hidden');}
  if(a==='dims'){document.body.classList.toggle('show-dims');saveCurrentBox();}
  if(a==='comm'){document.getElementById('commissionCard').classList.toggle('opt-hidden');saveCurrentBox();}
  if(a==='copy')duplicateCurrentBox();
  if(a==='del')deleteCurrentBox();
}

/* ===== карго: подпункты и авто-доставка ===== */
function toggleCargoSub(){document.getElementById('cargoSubWrap').classList.toggle('opt-hidden');}
function syncCargoCurTags(){
  const cur=document.getElementById('boxCurrencyCargo').value;
  const sym=tariffSym(cur);
  document.querySelectorAll('#cargoSubWrap .cur-tag').forEach(t=>t.textContent=sym);
  const first=document.getElementById('cargoSubCur');if(first)first.textContent=sym;
}
function cargoEffective(box){
  const rates={cny:parseFloat(box.rateCNY)||0,usdt:parseFloat(box.rateUSDT)||0,usd:parseFloat(box.rateUSD)||0};
  const cur=box.currencyCargo||'CNY';
  const row=toRubWithRates(parseFloat(box.deliveryCargo)||0,cur,rates);
  const subs=(parseFloat(box.cargoSubDelivery)||0)+(parseFloat(box.cargoSubPack)||0)+(parseFloat(box.cargoSubIns)||0)+(parseFloat(box.cargoSubTrans)||0)+(parseFloat(box.cargoSubOther)||0);
  const subRub=toRubWithRates(subs,cur,rates);
  return Math.max(row,subRub);
}
function onTariffOrWeightChange(){
  const box=getCurrentBox();if(!box)return;
  const w=parseFloat(document.getElementById('boxTotalWeight').value)||0;
  const tariff=getSelectedTariff();
  const cargoInput=document.getElementById('boxDeliveryCargo');
  if(w>0&&tariff&&(!cargoInput.value||parseFloat(cargoInput.value)===0)){
    const rates=getBoxRates();
    const rateRub=toRubWithRates(tariff.amount,tariff.currency,rates);
    const cur=document.getElementById('boxCurrencyCargo').value;
    const perUnit=cur==='CNY'?rates.cny:cur==='USD'?rates.usd:cur==='USDT'?rates.usdt:1;
    if(perUnit>0)cargoInput.value=money2(rateRub*w/perUnit);
  }
  saveCurrentBox();scheduleRecalc();
}

function onBoxCargoChange(){
  const cid=document.getElementById('boxCargo').value;
  populateTariffSelect(cid,null);populateCellSelect(cid,'');
  saveCurrentBox();scheduleRecalc();
}
function populateTariffSelect(cargoId,selectedTariff){
  const sel=document.getElementById('boxTariff');
  const cargo=load(K.cargo,[]).find(c=>c.id===parseInt(cargoId));
  sel.innerHTML='<option value="">— Не выбран —</option>';
  if(cargo&&cargo.tariffs)cargo.tariffs.forEach((t,idx)=>{sel.innerHTML+=`<option value="${idx}" ${selectedTariff&&selectedTariff.name===t.name?'selected':''}>${t.name} — ${formatNum(t.amount)} ${tariffSym(t.currency)}/кг</option>`;});
}
function getSelectedTariff(){
  const sel=document.getElementById('boxTariff');
  const cargo=load(K.cargo,[]).find(c=>c.id===parseInt(document.getElementById('boxCargo').value));
  if(!cargo||!cargo.tariffs||sel.value==='')return null;
  return cargo.tariffs[parseInt(sel.value)]||null;
}

function toggleTrack(btn){const card=btn.closest('.track-card');card.classList.toggle('collapsed');const hb=card.querySelector('.track-toggle-head');if(hb)hb.style.display=card.classList.contains('collapsed')?'inline-flex':'none';}
function minimizeTrack(btn){const card=btn.closest('.track-card');card.classList.toggle('minimized');const m=card.classList.contains('minimized');btn.innerHTML=m?`${ic('chev-d')} Развернуть трек полностью`:`${ic('chev-u')} Свернуть трек`;setTimeout(()=>card.scrollIntoView({behavior:'smooth',block:'nearest'}),40);}
function updateTrackTitle(input){const card=input.closest('.track-card');const t=card.querySelector('.track-title-text');const c=input.value.trim();t.innerHTML=`${ic('box')} <span style="overflow:hidden;text-overflow:ellipsis;">${c||'Трек (упаковка)'}</span>`;}

function addTrack(savedData){
  const list=document.getElementById('tracksList');const track=document.createElement('div');track.className='track-card';
  const d=savedData||{};track.dataset.trackId=d.id||Date.now()+Math.random();
  track.innerHTML=`
    <div class="track-head">
      <div class="track-title"><button class="track-toggle" onclick="toggleTrack(this)">${ic('chev-d')}</button><span class="track-title-text">${ic('box')} <span>Трек (упаковка)</span></span></div>
      <div class="track-head-actions">
        <button class="btn-secondary btn-tiny track-toggle-head" style="display:none;" onclick="toggleTrack(this)">${ic('chev-r')} Инфо</button>
        <div class="dd-wrap"><button class="dot-btn" onclick="trackMenu(this)">⋮</button><div class="dropdown"></div></div>
      </div>
    </div>
    <div class="track-warn" style="display:none;"></div>
    <div class="track-fields">
      <label>${ic('hash')} Номер трека <span style="font-size:10px;color:var(--text3);">(необязательно)</span></label>
      <input type="text" class="trackCode" placeholder="Например: SF1234567890" value="${d.trackCode||''}">
      <div class="track-fields-grid"><div><label>${ic('scale')} Вес упаковки (кг)</label><input type="number" class="trackWeight" placeholder="0.00" step="0.01" value="${d.weight||''}"></div></div>
      <div class="track-fields-grid dims-field" style="margin-top:8px;">
        <div><label>${ic('ruler')} Длина (см)</label><input type="number" class="trackLength" placeholder="0" step="0.1" value="${d.length||''}"></div>
        <div><label>${ic('ruler')} Ширина (см)</label><input type="number" class="trackWidth" placeholder="0" step="0.1" value="${d.width||''}"></div>
      </div>
      <div class="track-fields-grid dims-field" style="margin-top:8px;"><div><label>${ic('ruler')} Высота (см)</label><input type="number" class="trackHeight" placeholder="0" step="0.1" value="${d.height||''}"></div></div>
      <div class="track-china-delivery">
        <label>${ic('truck2')} Доставка по Китаю</label>
        <div class="currency-field"><input type="number" class="trackChinaDelivery" placeholder="0.00" step="0.01" value="${d.chinaDelivery||''}"><span class="cur-sym">¥</span></div>
        <p class="field-hint">Делится между товарами трека: с весом — по весу, остаток — без веса поровну.</p>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:4px;"><button class="btn-secondary btn-tiny" onclick="toggleTrack(this.closest('.track-card'))">${ic('chev-u')} Скрыть инфо трека</button></div>
    </div>
    <div class="track-items">
      <div class="track-items-head">${ic('bag')} Товары внутри этого трека</div>
      <div class="track-items-list"></div>
      <div class="track-items-actions"><button class="btn-secondary btn-small" onclick="addItem(this.closest('.track-card'))">${ic('plus')} Добавить товар</button></div>
    </div>
    <button class="btn-secondary btn-small track-minimize" onclick="minimizeTrack(this)">${ic('chev-u')} Свернуть трек</button>`;
  list.appendChild(track);
  (d.items||[]).forEach(item=>addItem(track,item));
  track.querySelectorAll('input,select').forEach(inp=>{inp.addEventListener('input',()=>{saveCurrentBox();scheduleRecalc();});inp.addEventListener('change',()=>{saveCurrentBox();scheduleRecalc();});});
  const ci=track.querySelector('.trackCode');ci.addEventListener('input',()=>updateTrackTitle(ci));updateTrackTitle(ci);
  if(d.minimized){track.classList.add('minimized');track.querySelector('.track-minimize').innerHTML=`${ic('chev-d')} Развернуть трек полностью`;}
  scheduleRecalc();
}
function deleteTrack(btn){if(!confirm('Удалить трек и все товары?'))return;btn.closest('.track-card').remove();saveCurrentBox();scheduleRecalc();}
function duplicateTrack(btn){const t=btn.closest('.track-card');const items=[];t.querySelectorAll('.item-card').forEach(r=>items.push(collectItemData(r)));const o=t.querySelector('.trackCode').value;addTrack({trackCode:o?o+' (копия)':'',weight:t.querySelector('.trackWeight').value,chinaDelivery:t.querySelector('.trackChinaDelivery').value,length:t.querySelector('.trackLength').value,width:t.querySelector('.trackWidth').value,height:t.querySelector('.trackHeight').value,items});saveCurrentBox();}
function collectItemData(row){
  const photos=[];row.querySelectorAll('.photo-thumb img').forEach(img=>photos.push(img.src));
  const gv=c=>{const e=row.querySelector('.'+c);return e?e.value:'';};
  return {name:gv('itemName'),marketplaceUrl:gv('itemMarketplace'),priceCNY:gv('itemPriceCNY'),priceRUB:gv('itemPriceRUB'),qty:gv('itemQty'),weightTotal:gv('itemWeightTotal'),customRate:gv('itemCustomRate'),targetPrice:gv('itemTargetPrice'),note:gv('itemNote'),itemL:gv('itemL'),itemW:gv('itemW'),itemH:gv('itemH'),defect:row.classList.contains('defect'),photos};
}
function photoThumbHTML(p){return `<div class="photo-thumb"><img src="${p}" onclick="openPhotoFromThumb(this)"><div class="del-photo" onclick="removePhoto(this)">${ic('x')}</div><button class="mv-left" onclick="photoShift(this,-1)">◀</button><button class="mv-right" onclick="photoShift(this,1)">▶</button></div>`;}

function addItem(trackEl,savedData){
  const list=trackEl.querySelector('.track-items-list');const row=document.createElement('div');row.className='item-card';
  const d=savedData||{};const photos=d.photos||[];const mp=detectMarketplace(d.marketplaceUrl);
  let wTotal=d.weightTotal;if((wTotal===undefined||wTotal==='')&&d.weight!==undefined)wTotal=smart((parseFloat(d.weight)||0)*(parseInt(d.qty)||1));
  if(d.defect)row.classList.add('defect');
  const qtyVal=parseInt(d.qty||1);
  row.innerHTML=`
    <div class="item-top">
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
    <input type="text" placeholder="Название товара" class="itemName" value="${d.name||''}" style="margin-bottom:7px;">
    <div class="item-details">
      <div class="price-row">
        <div class="currency-field" style="flex:1;"><input type="number" class="itemPriceCNY" step="0.01" value="${d.priceCNY||''}" oninput="onTotalCNY(this)" placeholder="0.00"><span class="cur-sym">¥</span></div>
        <span style="color:var(--text3);font-size:12px;">⇄</span>
        <div class="currency-field" style="flex:1;"><input type="number" class="itemPriceRUB" step="0.01" value="${d.priceRUB||''}" oninput="onTotalRUB(this)" placeholder="0.00"><span class="cur-sym">₽</span></div>
      </div>
      <div class="currency-field" style="margin-bottom:7px;"><input type="number" class="itemWeightTotal" step="0.001" value="${wTotal||''}" oninput="onWeightTotal(this)" placeholder="0.00"><span class="cur-sym small">кг всего</span></div>
      <p class="field-hint">Цена и вес — общие за всё количество товара.</p>
      <div class="qty-row"><label>${ic('hash')} Общее кол-во, шт</label><input type="number" class="itemQty" step="1" value="${d.qty||1}" min="1" oninput="onQtyChange(this)"></div>
      <div class="derived-row ${qtyVal>1?'':'opt-hidden'}">
        <label>${ic('info')} За 1 штуку (считается само, можно править)</label>
        <div class="price-row">
          <div class="currency-field" style="flex:1;"><input type="number" class="itemPricePerCNY" step="0.01" oninput="onPerCNY(this)" placeholder="0.00"><span class="cur-sym small">¥/шт</span></div>
          <span style="color:var(--text3);font-size:12px;">⇄</span>
          <div class="currency-field" style="flex:1;"><input type="number" class="itemPricePerRUB" step="0.01" oninput="onPerRUB(this)" placeholder="0.00"><span class="cur-sym small">₽/шт</span></div>
        </div>
        <div class="price-row" style="margin-bottom:0;">
          <div class="currency-field" style="flex:1;"><input type="number" class="itemWeightPer" step="0.0001" oninput="onWeightPer(this)" placeholder="0.00"><span class="cur-sym small">кг/шт</span></div>
          <div class="currency-field" style="flex:1;"><input type="text" class="itemCostPer" readonly placeholder="—"><span class="cur-sym small">₽/шт с дост.</span></div>
        </div>
      </div>
      <div class="two-col dims-field" style="margin-bottom:6px;">
        <div><label>${ic('ruler')} Длина (см)</label><input type="number" class="itemL" step="0.1" value="${d.itemL||''}" placeholder="0"></div>
        <div><label>${ic('ruler')} Ширина (см)</label><input type="number" class="itemW" step="0.1" value="${d.itemW||''}" placeholder="0"></div>
      </div>
      <div class="two-col dims-field" style="margin-bottom:6px;"><div><label>${ic('ruler')} Высота (см)</label><input type="number" class="itemH" step="0.1" value="${d.itemH||''}" placeholder="0"></div></div>
      <div class="mp-row">
        <div class="mp-icon" style="background:${mp?mp.color:'#999'};display:${mp?'flex':'none'};">${mp?mp.letter:''}</div>
        <input type="url" class="itemMarketplace" placeholder="Ссылка на маркетплейс…" value="${d.marketplaceUrl||''}" oninput="updateMpIcon(this);updateLinkButton(this)">
        <div class="mp-link-actions">
          ${d.marketplaceUrl?`<button class="btn-info btn-tiny link-open-btn" onclick="window.open('${d.marketplaceUrl}','_blank')">${ic('ext')}</button>`:''}
          <button class="btn-danger btn-tiny" onclick="clearMarketplace(this)" title="Очистить">${ic('x')}</button>
        </div>
      </div>
      <div class="custom-rate-row ${d.customRate?'':'opt-hidden'}"><label>${ic('refresh')} Свой курс ¥</label><input type="number" class="itemCustomRate" step="0.01" value="${d.customRate||''}" placeholder="из коробки" oninput="onCustomRateChange(this)"></div>
      <div class="margin-row"><label>${ic('trend')} Продажа за 1 шт</label><div class="currency-field" style="flex:1;"><input type="number" class="itemTargetPrice" step="0.01" value="${d.targetPrice||''}" placeholder="—"><span class="cur-sym">₽</span></div></div>
      <div class="note-row ${d.note?'':'opt-hidden'}"><textarea placeholder="Заметки…" class="itemNote">${d.note||''}</textarea></div>
    </div>
    <div class="item-live"></div>`;
  list.appendChild(row);syncPerFromTotal(row);
  row.querySelectorAll('input,textarea,select').forEach(inp=>{
    if(['itemPriceCNY','itemPriceRUB','itemPricePerCNY','itemPricePerRUB','itemWeightTotal','itemWeightPer','itemQty','itemCustomRate'].some(c=>inp.classList.contains(c)))return;
    inp.addEventListener('input',()=>{saveCurrentBox();scheduleRecalc();});
    inp.addEventListener('change',()=>{saveCurrentBox();scheduleRecalc();});
  });
  scheduleRecalc();
}

function itemMenu(btn){
  const dd=btn.parentElement.querySelector('.dropdown');const was=dd.classList.contains('open');closeAllMenus();if(was)return;
  const card=btn.closest('.item-card');const isD=card.classList.contains('defect');
  const hasR=!card.querySelector('.custom-rate-row').classList.contains('opt-hidden');
  const hasN=!card.querySelector('.note-row').classList.contains('opt-hidden');
  dd.innerHTML=`
    <button class="dd-item" onclick="itemAct('fav',this)">${ic('star')} В избранное</button>
    <button class="dd-item" onclick="itemAct('favpick',this)">${ic('down')} Добавить из избранного</button>
    <button class="dd-item" onclick="itemAct('move',this)">${ic('move')} Перенести в другой трек</button>
    <button class="dd-item" onclick="itemAct('copy',this)">${ic('copy')} Копировать</button>
    <div class="dd-sep"></div>
    <button class="dd-item ${isD?'danger':''}" onclick="itemAct('defect',this)">${ic(isD?'check':'alert')} ${isD?'Убрать брак':'Брак / не пришло'}</button>
    <button class="dd-item" onclick="itemAct('rate',this)">${ic('refresh')} ${hasR?'Скрыть свой курс':'Свой курс'}</button>
    <button class="dd-item" onclick="itemAct('note',this)">${ic('clip')} ${hasN?'Скрыть заметку':'Заметка'}</button>
    <div class="dd-sep"></div>
    <button class="dd-item danger" onclick="itemAct('del',this)">${ic('trash')} Удалить товар</button>`;
  dd.classList.add('open');
}
function itemAct(a,el){
  const card=el.closest('.item-card');closeAllMenus();
  if(a==='fav')addToFavorites(card);
  if(a==='favpick')showFavorites(card.closest('.track-card'));
  if(a==='move')moveItem(card);
  if(a==='copy')duplicateItem(card);
  if(a==='defect'){card.classList.toggle('defect');saveCurrentBox();scheduleRecalc();}
  if(a==='rate'){const r=card.querySelector('.custom-rate-row');r.classList.toggle('opt-hidden');if(!r.classList.contains('opt-hidden'))r.querySelector('input').focus();}
  if(a==='note'){const n=card.querySelector('.note-row');n.classList.toggle('opt-hidden');if(!n.classList.contains('opt-hidden'))n.querySelector('textarea').focus();}
  if(a==='del'){if(!confirm('Удалить товар?'))return;card.remove();saveCurrentBox();scheduleRecalc();}
}
function trackMenu(btn){
  const dd=btn.parentElement.querySelector('.dropdown');const was=dd.classList.contains('open');closeAllMenus();if(was)return;
  dd.innerHTML=`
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
function trackAct(a,el){
  const card=el.closest('.track-card');closeAllMenus();
  if(a==='copy')duplicateTrack(card);
  if(a==='movebox')showBoxMoveModal(card);
  if(a==='info')toggleTrack({closest:()=>({classList:card.classList})});
  if(a==='min')minimizeTrack(card);
  if(a==='additem')addItem(card);
  if(a==='fav')showFavorites(card);
  if(a==='del'){if(!confirm('Удалить трек и все товары?'))return;card.remove();saveCurrentBox();scheduleRecalc();}
}

function showBoxMoveModal(card){
  window._moveTrackCard=card;const boxes=load(K.boxes,[]);
  let html=`<div class="modal-head"><h2>${ic('box')} Перенести трек</h2><button class="modal-close" onclick="closeBoxMoveModal()">${ic('x')}</button></div><p style="font-size:13px;color:var(--text2);margin-bottom:10px;">В какую коробку перенести трек «${card.querySelector('.trackCode').value||'без номера'}»?</p>`;
  let has=false;boxes.forEach(b=>{if(b.id===currentBoxId)return;has=true;html+=`<button class="btn-secondary" style="margin-bottom:8px;" onclick="doBoxMove(${b.id})">${ic('box')} ${b.name||'Без названия'}</button>`;});
  if(!has)html+=`<p style="color:var(--text3);text-align:center;padding:12px 0;">Нет других коробок.</p>`;
  document.getElementById('boxMoveContent').innerHTML=html;document.getElementById('boxMoveModal').classList.add('active');
}
function closeBoxMoveModal(){document.getElementById('boxMoveModal').classList.remove('active');window._moveTrackCard=null;}
function doBoxMove(tid){
  const card=window._moveTrackCard;if(!card)return;
  const items=[];card.querySelectorAll('.item-card').forEach(r=>items.push(collectItemData(r)));
  const td={id:card.dataset.trackId,trackCode:card.querySelector('.trackCode').value,weight:card.querySelector('.trackWeight').value,chinaDelivery:card.querySelector('.trackChinaDelivery').value,length:card.querySelector('.trackLength').value,width:card.querySelector('.trackWidth').value,height:card.querySelector('.trackHeight').value,minimized:card.classList.contains('minimized'),items};
  card.remove();saveCurrentBox();
  const boxes=load(K.boxes,[]);const tb=boxes.find(b=>b.id===tid);
  if(tb){tb.tracks=tb.tracks||[];tb.tracks.push(td);save(K.boxes,boxes);}
  closeBoxMoveModal();scheduleRecalc();alert('Трек перенесён в коробку «'+(tb?tb.name:'')+'»');
}

function addToFavorites(card){
  const item=collectItemData(card);if(!item.name){alert('Введи название товара!');return;}
  const fav=load(K.favorites,[]);
  if(fav.find(f=>f.name===item.name&&f.priceCNY===item.priceCNY)){alert('Уже в избранном!');return;}
  item.id=Date.now();fav.push(item);save(K.favorites,fav);alert('Добавлено в избранное');renderFavoritesPage();
}
function showFavorites(trackEl){
  window._favTargetTrack=trackEl;const fav=load(K.favorites,[]);
  let html=`<div class="modal-head"><h2>${ic('star')} Избранные товары</h2><button class="modal-close" onclick="closeFavoritesModal()">${ic('x')}</button></div>`;
  html+=fav.length?fav.map(f=>`<div class="fav-item">${f.photos&&f.photos[0]?`<img src="${f.photos[0]}">`:''}<div class="fav-item-info"><div class="fav-item-name">${f.name}</div><div class="fav-item-meta">${f.priceCNY?f.priceCNY+' ¥ (общая)':''} ${f.qty?'· '+f.qty+' шт':''} ${f.weightTotal?'· '+f.weightTotal+' кг':''}</div></div><div class="fav-item-actions"><button class="btn-secondary btn-tiny" onclick="addFromFavorites(${f.id})">${ic('plus')}</button><button class="btn-danger btn-tiny" onclick="removeFromFavorites(${f.id})">${ic('x')}</button></div></div>`).join(''):`<p style="color:var(--text3);text-align:center;padding:12px 0;">Избранное пусто.</p>`;
  document.getElementById('favoritesModalContent').innerHTML=html;document.getElementById('favoritesModal').classList.add('active');
}
function addFromFavorites(id){const f=load(K.favorites,[]).find(x=>x.id===id);if(!f||!window._favTargetTrack)return;addItem(window._favTargetTrack,f);saveCurrentBox();closeFavoritesModal();}
function removeFromFavorites(id){if(!confirm('Удалить из избранного?'))return;save(K.favorites,load(K.favorites,[]).filter(f=>f.id!==id));showFavorites(window._favTargetTrack);renderFavoritesPage();}
function closeFavoritesModal(){document.getElementById('favoritesModal').classList.remove('active');}
function renderFavoritesPage(){
  const el=document.getElementById('favoritesPage');if(!el)return;
  const fav=load(K.favorites,[]);
  if(!fav.length){el.innerHTML=`<div class="empty-state">${ic('star').replace('class="ic"','class="ic big"')}<p>Избранное пусто. Добавляй товары через меню «⋮» → «В избранное».</p></div>`;return;}
  el.innerHTML=fav.map(f=>`<div class="fav-page-item">${f.photos&&f.photos[0]?`<img src="${f.photos[0]}">`:''}<div class="fav-page-info"><div class="fav-page-name">${f.name}</div><div class="fav-page-meta">${f.priceCNY?f.priceCNY+' ¥':''} ${f.qty?'· '+f.qty+' шт':''} ${f.weightTotal?'· '+f.weightTotal+' кг':''}</div></div><div class="fav-item-actions"><button class="btn-secondary btn-tiny" onclick="favToCurrentBox(${f.id})" title="Добавить в открытую коробку">${ic('plus')}</button><button class="btn-danger btn-tiny" onclick="removeFromFavoritesPage(${f.id})" title="Удалить">${ic('x')}</button></div></div>`).join('');
}
function favToCurrentBox(id){
  const f=load(K.favorites,[]).find(x=>x.id===id);if(!f)return;
  if(!currentBoxId){alert('Сначала открой коробку во вкладке «Коробки».');return;}
  const firstTrack=document.querySelector('.track-card');if(!firstTrack){alert('В коробке нет трека.');return;}
  addItem(firstTrack,f);saveCurrentBox();alert('Добавлено в первый трек открытой коробки.');
}
function removeFromFavoritesPage(id){if(!confirm('Удалить из избранного?'))return;save(K.favorites,load(K.favorites,[]).filter(f=>f.id!==id));renderFavoritesPage();}

function moveItem(card){
  window._moveItemCard=card;const cur=card.closest('.track-card').dataset.trackId;
  let html=`<div class="modal-head"><h2>${ic('move')} Переместить товар</h2><button class="modal-close" onclick="closeMoveModal()">${ic('x')}</button></div>`;
  let has=false;document.querySelectorAll('.track-card').forEach((t,i)=>{if(t.dataset.trackId==cur)return;has=true;html+=`<button class="btn-secondary" style="margin-bottom:8px;" onclick="doMoveItem('${t.dataset.trackId}')">${ic('box')} ${t.querySelector('.trackCode').value||'Трек '+(i+1)}</button>`;});
  if(!has)html+=`<p style="color:var(--text3);text-align:center;padding:12px 0;">Нет других треков.</p>`;
  document.getElementById('moveModalContent').innerHTML=html;document.getElementById('moveModal').classList.add('active');
}
function doMoveItem(id){const c=window._moveItemCard;if(!c)return;const t=document.querySelector(`.track-card[data-track-id="${id}"]`);if(!t)return;t.querySelector('.track-items-list').appendChild(c);saveCurrentBox();closeMoveModal();scheduleRecalc();}
function closeMoveModal(){document.getElementById('moveModal').classList.remove('active');window._moveItemCard=null;}

function handlePhotoSelect(input){
  const gallery=input.closest('.photos-gallery');const anchor=gallery.querySelector('.add-camera-btn');
  Array.from(input.files).forEach(file=>compressImage(file,c=>{const w=document.createElement('div');w.innerHTML=photoThumbHTML(c);gallery.insertBefore(w.firstChild,anchor);saveCurrentBox();}));
  input.value='';
}
function removePhoto(b){b.parentElement.remove();saveCurrentBox();scheduleRecalc();}
function photoShift(btn,dir){const th=btn.closest('.photo-thumb');const g=th.parentElement;const ts=Array.from(g.querySelectorAll('.photo-thumb'));const i=ts.indexOf(th);const j=i+dir;if(j<0||j>=ts.length)return;if(dir>0)g.insertBefore(th,ts[j].nextSibling);else g.insertBefore(th,ts[j]);saveCurrentBox();}
function clearMarketplace(btn){const r=btn.closest('.mp-row');r.querySelector('input').value='';updateMpIcon(r.querySelector('input'));updateLinkButton(r.querySelector('input'));saveCurrentBox();}
function duplicateItem(card){addItem(card.closest('.track-card'),Object.assign(collectItemData(card),{name:card.querySelector('.itemName').value+' (копия)'}));saveCurrentBox();}

function filterItems(){
  const q=(document.getElementById('searchBox').value||'').toLowerCase();
  document.querySelectorAll('.item-card').forEach(c=>{const n=c.querySelector('.itemName').value.toLowerCase();const nt=c.querySelector('.itemNote').value.toLowerCase();const tc=c.closest('.track-card').querySelector('.trackCode').value.toLowerCase();c.style.display=(!q||n.includes(q)||nt.includes(q)||tc.includes(q))?'':'none';});
  document.querySelectorAll('.track-card').forEach(t=>{t.style.display=(!q||t.querySelectorAll('.item-card:not([style*="display: none"])').length)?'':'none';});
}

function showMassRateModal(){document.getElementById('massRateModal').classList.add('active');}
function closeMassRateModal(){document.getElementById('massRateModal').classList.remove('active');}
function applyMassRate(){
  const mode=document.querySelector('input[name="massRateMode"]:checked').value;const rates=getBoxRates();
  if(!rates.cny){alert('Заполни курс юаня коробки!');return;}
  if(!confirm(`Пересчитать общие цены по курсу ¥ = ${rates.cny} ₽?`))return;
  let n=0;document.querySelectorAll('.item-card').forEach(card=>{
    const crf=card.querySelector('.itemCustomRate');const cr=parseFloat(crf.value);
    const cny=parseFloat(card.querySelector('.itemPriceCNY').value)||0;const rub=parseFloat(card.querySelector('.itemPriceRUB').value)||0;
    let up=false;if(mode==='all'){up=true;crf.value='';}else if(mode==='custom'&&cr){up=true;crf.value='';}else if(mode==='no-custom'&&!cr)up=true;
    if(up){if(cny>0)card.querySelector('.itemPriceRUB').value=money2(cny*rates.cny);else if(rub>0)card.querySelector('.itemPriceCNY').value=money2(rub/rates.cny);n++;}
    syncPerFromTotal(card);
  });
  saveCurrentBox();closeMassRateModal();scheduleRecalc();alert(`Обновлено: ${n}`);
}

function itemRate(row){const el=row.querySelector('.itemCustomRate');return (el&&parseFloat(el.value))||getBoxRates().cny;}
function syncPerFromTotal(row){
  const qty=parseInt(row.querySelector('.itemQty').value)||1;
  const tC=parseFloat(row.querySelector('.itemPriceCNY').value)||0;const tR=parseFloat(row.querySelector('.itemPriceRUB').value)||0;const wT=parseFloat(row.querySelector('.itemWeightTotal').value)||0;
  row.querySelector('.itemPricePerCNY').value=qty?money2(tC/qty):'';row.querySelector('.itemPricePerRUB').value=qty?money2(tR/qty):'';row.querySelector('.itemWeightPer').value=qty?smart(wT/qty):'';
}
function onTotalCNY(i){const r=i.closest('.item-card');const c=parseFloat(i.value)||0;const rt=itemRate(r);r.querySelector('.itemPriceRUB').value=rt?money2(c*rt):'';syncPerFromTotal(r);saveCurrentBox();scheduleRecalc();}
function onTotalRUB(i){const r=i.closest('.item-card');const v=parseFloat(i.value)||0;const rt=itemRate(r);r.querySelector('.itemPriceCNY').value=rt?money2(v/rt):'';syncPerFromTotal(r);saveCurrentBox();scheduleRecalc();}
function onPerCNY(i){const r=i.closest('.item-card');const p=parseFloat(i.value)||0;const q=parseInt(r.querySelector('.itemQty').value)||1;const rt=itemRate(r);const t=p*q;r.querySelector('.itemPriceCNY').value=money2(t);r.querySelector('.itemPriceRUB').value=rt?money2(t*rt):'';r.querySelector('.itemPricePerRUB').value=rt?money2(p*rt):'';saveCurrentBox();scheduleRecalc();}
function onPerRUB(i){const r=i.closest('.item-card');const p=parseFloat(i.value)||0;const q=parseInt(r.querySelector('.itemQty').value)||1;const rt=itemRate(r);const t=p*q;r.querySelector('.itemPriceRUB').value=money2(t);r.querySelector('.itemPriceCNY').value=rt?money2(t/rt):'';r.querySelector('.itemPricePerCNY').value=rt?money2(p/rt):'';saveCurrentBox();scheduleRecalc();}
function onWeightTotal(i){const r=i.closest('.item-card');const q=parseInt(r.querySelector('.itemQty').value)||1;const w=parseFloat(i.value)||0;r.querySelector('.itemWeightPer').value=q?smart(w/q):'';saveCurrentBox();scheduleRecalc();}
function onWeightPer(i){const r=i.closest('.item-card');const q=parseInt(r.querySelector('.itemQty').value)||1;const p=parseFloat(i.value)||0;r.querySelector('.itemWeightTotal').value=smart(p*q);saveCurrentBox();scheduleRecalc();}
function onQtyChange(i){const r=i.closest('.item-card');const q=parseInt(i.value)||1;const d=r.querySelector('.derived-row');if(d){if(q>1)d.classList.remove('opt-hidden');else d.classList.add('opt-hidden');}syncPerFromTotal(r);saveCurrentBox();scheduleRecalc();}
function onCustomRateChange(i){const r=i.closest('.item-card');const c=parseFloat(r.querySelector('.itemPriceCNY').value)||0;const rt=itemRate(r);r.querySelector('.itemPriceRUB').value=rt?money2(c*rt):'';syncPerFromTotal(r);saveCurrentBox();scheduleRecalc();}

/* ===== карго-компании: несколько адресов и ячеек ===== */
function renderCargoList(){
  const list=load(K.cargo,[]);const c=document.getElementById('cargoList');
  if(!list.length){c.innerHTML=`<div class="empty-state">${ic('truck').replace('class="ic"','class="ic big"')}<p>Нет карго-компаний</p></div>`;return;}
  c.innerHTML=list.map(cargo=>{
    const addrs=(cargo.addresses&&cargo.addresses.length)?cargo.addresses:(cargo.address?[cargo.address]:[]);
    const cells=(cargo.cells&&cargo.cells.length)?cargo.cells:(cargo.cellCode?[cargo.cellCode]:[]);
    return `<div class="cargo-item"><div class="cargo-header"><div class="cargo-name">${ic('truck')} ${cargo.name}</div><button class="btn-tiny btn-danger" onclick="deleteCargo(${cargo.id})">${ic('trash')}</button></div>
      ${addrs.map(a=>`<div class="cargo-details">${ic('pin')} ${a}</div>`).join('')||`<div class="cargo-details">${ic('pin')} адрес не указан</div>`}
      ${cells.map(cl=>`<div class="cargo-details">${ic('key')} ${cl}</div>`).join('')}
      <div class="cargo-details">${ic('phone')} ${cargo.contacts||'контакты не указаны'}</div>
      ${cargo.tariffs&&cargo.tariffs.length?`<div class="tariff-list">${cargo.tariffs.map((t,i)=>`<div class="tariff-item"><div class="tariff-info"><div class="tariff-name">${ic('tag')} ${t.name}</div><div class="tariff-price">${formatNum(t.amount)} ${tariffSym(t.currency)}/кг</div></div><button class="btn-tiny btn-danger" onclick="deleteTariff(${cargo.id},${i})">${ic('x')}</button></div>`).join('')}</div>`:''}
      <button class="btn-secondary btn-small" onclick="editCargo(${cargo.id})">${ic('pencil')} Редактировать</button></div>`;
  }).join('');
}
function showCargoForm(id){
  const c=document.getElementById('cargoFormContainer');
  const cargo=id?load(K.cargo,[]).find(x=>x.id===id):null;
  const addrs=(cargo&&cargo.addresses&&cargo.addresses.length)?cargo.addresses:(cargo&&cargo.address?[cargo.address]:['']);
  const cells=(cargo&&cargo.cells&&cargo.cells.length)?cargo.cells:(cargo&&cargo.cellCode?[cargo.cellCode]:['']);
  c.innerHTML=`<div class="cargo-form"><h3>${ic(cargo?'pencil':'plus')} ${cargo?'Редактировать':'Новая'} карго</h3>
    <label>${ic('pencil')} Название</label><input type="text" id="cargoName" value="${cargo?cargo.name:''}">
    <label>${ic('pin')} Адреса склада</label><div id="addrList">${addrs.map(a=>addrRow(a)).join('')}</div>
    <button class="btn-secondary btn-small" onclick="addAddrRow()">${ic('plus')} Адрес</button>
    <label style="margin-top:8px;">${ic('key')} Коды ячеек</label><div id="cellList">${cells.map(cl=>cellRow(cl)).join('')}</div>
    <button class="btn-secondary btn-small" onclick="addCellRow()">${ic('plus')} Код ячейки</button>
    <label style="margin-top:8px;">${ic('phone')} Контакты</label><textarea id="cargoContacts">${cargo?cargo.contacts:''}</textarea>
    <label>${ic('tag')} Тарифы (за 1 кг)</label><div id="tariffsList">${cargo&&cargo.tariffs?cargo.tariffs.map(t=>tariffRow(t)).join(''):''}</div>
    <button class="btn-secondary btn-small" onclick="addTariffInput()">${ic('plus')} Тариф</button>
    <button onclick="saveCargo(${id||'null'})">${ic('save')} Сохранить</button>
    <button class="btn-secondary" onclick="document.getElementById('cargoFormContainer').innerHTML=''">Отмена</button></div>`;
}
function addrRow(v){return `<div class="tariff-form-row addr-row"><input type="text" class="addr-input" value="${v||''}" placeholder="Адрес склада"><button class="btn-tiny btn-danger" onclick="this.parentElement.remove()">${ic('x')}</button></div>`;}
function cellRow(v){return `<div class="tariff-form-row cell-row"><input type="text" class="cell-input" value="${v||''}" placeholder="Код ячейки"><button class="btn-tiny btn-danger" onclick="this.parentElement.remove()">${ic('x')}</button></div>`;}
function tariffRow(t){return `<div class="tariff-form-row"><input type="text" class="tariff-name-input" value="${t.name}" placeholder="Название"><div style="display:flex;gap:5px;"><input type="number" class="tariff-amount-input" value="${t.amount}" placeholder="Цена/кг" step="0.01" style="flex:1"><select class="tariff-currency-input" style="flex:0 0 72px;"><option value="CNY" ${t.currency==='CNY'?'selected':''}>¥</option><option value="RUB" ${t.currency==='RUB'?'selected':''}>₽</option><option value="USD" ${t.currency==='USD'?'selected':''}>$</option><option value="USDT" ${t.currency==='USDT'?'selected':''}>₮</option></select></div><button class="btn-tiny btn-danger" onclick="this.parentElement.remove()">${ic('x')}</button></div>`;}
function addAddrRow(){document.getElementById('addrList').insertAdjacentHTML('beforeend',addrRow(''));}
function addCellRow(){document.getElementById('cellList').insertAdjacentHTML('beforeend',cellRow(''));}
function addTariffInput(){document.getElementById('tariffsList').insertAdjacentHTML('beforeend',tariffRow({name:'',amount:'',currency:'CNY'}));}
function saveCargo(id){
  const name=document.getElementById('cargoName').value.trim();if(!name){alert('Введи название');return;}
  const addresses=Array.from(document.querySelectorAll('.addr-input')).map(i=>i.value.trim()).filter(Boolean);
  const cells=Array.from(document.querySelectorAll('.cell-input')).map(i=>i.value.trim()).filter(Boolean);
  const tariffs=[];document.querySelectorAll('.tariff-form-row').forEach(r=>{const n=r.querySelector('.tariff-name-input');if(!n)return;const nm=n.value.trim();const a=parseFloat(r.querySelector('.tariff-amount-input').value)||0;const cur=r.querySelector('.tariff-currency-input').value;if(nm&&a>0)tariffs.push({name:nm,amount:a,currency:cur,updatedAt:new Date().toISOString()});});
  const list=load(K.cargo,[]);
  const obj={name,addresses,cells,address:addresses[0]||'',cellCode:cells[0]||'',contacts:document.getElementById('cargoContacts').value,tariffs};
  if(id){const i=list.findIndex(c=>c.id===id);if(i!==-1)list[i]={...list[i],...obj};}
  else list.push({id:Date.now(),...obj});
  save(K.cargo,list);document.getElementById('cargoFormContainer').innerHTML='';renderCargoList();
}
function editCargo(id){showCargoForm(id);}
function deleteCargo(id){if(!confirm('Удалить карго?'))return;save(K.cargo,load(K.cargo,[]).filter(c=>c.id!==id));renderCargoList();}
function deleteTariff(cid,i){if(!confirm('Удалить тариф?'))return;const l=load(K.cargo,[]);const c=l.find(x=>x.id===cid);if(c){c.tariffs.splice(i,1);save(K.cargo,l);renderCargoList();}}

/* ===== навигация (переопределяет app.js) ===== */
function switchMode(mode){
  document.querySelectorAll('.mode').forEach(m=>m.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  const target=document.getElementById('mode'+mode);if(target)target.classList.add('active');
  document.querySelectorAll(`.tab[data-mode="${mode}"]`).forEach(t=>t.classList.add('active'));
  if(mode==='H')renderHistory();
  if(mode==='G')renderCargoList();
  if(mode==='boxes')renderBoxesList();
  if(mode==='fav')renderFavoritesPage();
}
