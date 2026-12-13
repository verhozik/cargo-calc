/* ===== export.js: Excel, PDF, текст, регистрация service worker ===== */

function exportExcel() {
  const d = window._lastCalcData; if (!d) { alert('Сначала дождись расчёта!'); return; }
  const b = d.boxDelivery || {};
  const info = [
    ['КАРГО КАЛЬКУЛЯТОР'],[],
    ['Коробка:', d.boxName],['Ячейка:', d.cellCode||'—'],['Тариф:', d.tariff?d.tariff.name:'—'],[],
    ['Курс ¥:', d.cnyRate],['Комиссия %:', d.commissionEff],[],
    ['Стоимость товаров:', d.goodsRub],
    ['Доставка карго (итог):', d.cargoLine],
    ['Доставка по Китаю:', d.chinaRub],
    ['ТК:', b.tk||0],
    ['Упаковка:', b.pack||0],
    ['Обрешётка:', b.frame||0],
    ['Страховка:', b.ins||0],
    ['Прочее:', b.extra||0],[],
    ['Вес учтённого товара (кг):', d.boxWeight],
    ['Объём учтённого (м³):', d.boxVolume||0],
    ['ОБЩАЯ СТОИМОСТЬ:', d.totals.rub]
  ];
  const items = [['Трек','Товар','Кол-во','Цена ¥ (общ)','Курс','Цена ₽ (общ)','Цена ₽/шт','Вес общ кг','Вес/шт кг','Объём м³','Дост.трека','Общ.расх','Комиссия','Себест.','Себест./шт','Продажа/шт','Выручка','Маржа','Маржа%']];
  let r = 2;
  d.tracks.forEach(t => t.items.forEach(i => {
    items.push([t.trackCode,i.name,i.qty,parseFloat(i.priceCNY)||0,i.rate||d.cnyRate,
      {f:`D${r}*E${r}`},{f:`IF(C${r}>0,F${r}/C${r},0)`},parseFloat(i.weight)||0,{f:`IF(C${r}>0,H${r}/C${r},0)`},parseFloat(i.volume)||0,
      Math.round(i.deliveryShareTrack*100)/100,Math.round(i.deliveryShareBox*100)/100,Math.round(i.commissionRub*100)/100,
      {f:`F${r}+K${r}+L${r}+M${r}`},{f:`IF(C${r}>0,N${r}/C${r},0)`},parseFloat(i.targetPrice)||0,{f:`P${r}*C${r}`},{f:`Q${r}-N${r}`},{f:`IF(Q${r}>0,ROUND(R${r}/Q${r}*100,1),0)`}]);
    r++;
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(info), 'Инфо');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(items), 'Товары');
  XLSX.writeFile(wb, `cargo-${new Date().toISOString().slice(0,10)}.xlsx`);
}

async function exportPDF() {
  const d = window._lastCalcData; if (!d) { alert('Сначала дождись расчёта!'); return; }
  const loader = document.getElementById('pdfLoader'); loader.classList.add('active');
  try {
    const area = document.getElementById('pdfRenderArea');
    let tbl = '<table><tr><th>Трек</th><th>Товар</th><th>Кол-во</th><th>Цена ₽ (общ)</th><th>Себест./шт</th><th>Итого ₽</th></tr>';
    d.tracks.forEach(t => t.items.forEach(i => { tbl += `<tr${i.defect?' style="opacity:0.5"':''}><td>${t.trackCode}</td><td>${i.name}</td><td>${i.qty}</td><td>${formatNum(i.priceRub)}</td><td>${formatNum(i.costPer||0)}</td><td><b>${formatNum(i.totalRub)}</b></td></tr>`; }));
    tbl += '</table>';
    const b = d.boxDelivery || {};
    area.innerHTML = `<h1>${d.boxName}</h1><p>Ячейка: ${d.cellCode||'—'} | Тариф: ${d.tariff?d.tariff.name:'—'} | Комиссия: ${d.commissionEff}%</p><h2 style="font-size:24px; color:#ff6b00;">${formatNum(d.totals.rub)} RUB</h2><p>Товары: ${formatNum(d.goodsRub)} | Карго: ${formatNum(d.cargoLine)} | Китай: ${formatNum(d.chinaRub)}</p><p>ТК: ${formatNum(b.tk||0)} | Упаковка: ${formatNum(b.pack||0)} | Обрешётка: ${formatNum(b.frame||0)} | Страховка: ${formatNum(b.ins||0)} | Прочее: ${formatNum(b.extra||0)}</p><p>Вес: ${formatNum(d.boxWeight)} кг | Объём: ${formatNum(d.boxVolume||0)} м³</p>${tbl}`;
    const canvas = await html2canvas(area, { scale: 2 });
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p','mm','a4');
    const w = pdf.internal.pageSize.getWidth()-20;
    const imgH = (canvas.height*w)/canvas.width;
    const pageH = pdf.internal.pageSize.getHeight()-20;
    const imgData = canvas.toDataURL('image/jpeg',0.95);
    let heightLeft = imgH, position = 10;
    pdf.addImage(imgData,'JPEG',10,position,w,imgH);
    heightLeft -= pageH;
    while (heightLeft > 0) { position = heightLeft - imgH + 10; pdf.addPage(); pdf.addImage(imgData,'JPEG',10,position,w,imgH); heightLeft -= pageH; }
    pdf.save(`cargo-${new Date().toISOString().slice(0,10)}.pdf`);
    area.innerHTML = '';
  } catch(e) { alert('Ошибка: '+e.message); } finally { loader.classList.remove('active'); }
}

function copyResults() {
  const d = window._lastCalcData; if (!d) return;
  const b = d.boxDelivery || {};
  let t = `КОРОБКА: ${d.boxName}\nЯчейка: ${d.cellCode||'—'} | Тариф: ${d.tariff?d.tariff.name:'—'} | Комиссия: ${d.commissionEff}%\n`;
  t += `Товары: ${formatNum(d.goodsRub)} ₽ | Карго: ${formatNum(d.cargoLine)} ₽\n`;
  if (d.chinaRub>0) t += `Китай: ${formatNum(d.chinaRub)} ₽\n`;
  const extras = [];
  if (b.tk>0) extras.push(`ТК ${formatNum(b.tk)}`);
  if (b.pack>0) extras.push(`упаковка ${formatNum(b.pack)}`);
  if (b.frame>0) extras.push(`обрешётка ${formatNum(b.frame)}`);
  if (b.ins>0) extras.push(`страховка ${formatNum(b.ins)}`);
  if (b.extra>0) extras.push(`прочее ${formatNum(b.extra)}`);
  if (extras.length) t += `Доп: ${extras.join(', ')} ₽\n`;
  t += `Вес: ${formatNum(d.boxWeight)} кг | Объём: ${formatNum(d.boxVolume||0)} м³\nИТОГО: ${formatNum(d.totals.rub)} ₽\n`;
  if (d.tracksExpected) t += `Треки: ${d.tracksActual} из ${d.tracksExpected}${d.missingTracks?` (не внесено ${d.missingTracks})`:''}\n`;
  if (d.uncounedItems>0) t += `Брак: ${d.uncounedItems} шт\n`;
  if (d.missingWeight && d.missingWeight.length) t += `Без веса: ${d.missingWeight.map(m=>m.name).join(', ')}\n`;
  t += `\n`;
  d.tracks.forEach(tr => {
    t += `[${tr.trackCode}] ${formatNum(tr.totalRub)} ₽`;
    if (tr.volume>0) t += ` | объём ${formatNum(tr.volume)} м³`;
    t += `\n`;
    if (tr.deliveryCNY>0) t += `  Китай: ${formatNum(tr.deliveryCNY)} ¥ = ${formatNum(tr.deliveryRub)} ₽\n`;
    if (tr.prelim>0) t += `  По тарифу (предв.): ${formatNum(tr.prelim)} ₽ (${tr.prelimBy||'вес'})\n`;
    tr.items.forEach(i => {
      if (i.defect) { t += `  - ${i.name}: БРАК\n`; return; }
      t += `  - ${i.name}${i.qty>1?' x'+i.qty:''}: ${formatNum(i.totalRub)} ₽ (${money2(i.costPer||0)} ₽/шт)\n`;
    });
  });
  navigator.clipboard.writeText(t).then(() => alert('✅ Скопировано'));
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
