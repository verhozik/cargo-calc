<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Аналитика — Карго Калькулятор</title>
<style>
:root{--bg:#F2F0E9;--surface:#FBFAF6;--card:#fff;--ink:#26251F;--ink2:#6B675B;--ink3:#9B9689;--green:#3F6B4C;--green-d:#2F5239;--green-s:#E4EDE5;--amber:#C08A2E;--amber-s:#F7EEDC;--clay:#B4503C;--clay-s:#F7E7E3;--steel:#3E6B8A;--steel-s:#E3EBF1;--line:#E0DBCC;--teal:#2E7C6F;--plum:#7A4A6B}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif}
body::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(700px 320px at 8% -6%,rgba(63,107,76,.10),transparent 60%),radial-gradient(620px 300px at 96% 0%,rgba(192,138,46,.10),transparent 62%),radial-gradient(560px 400px at 50% 108%,rgba(62,107,138,.08),transparent 60%)}
.wrap{position:relative;z-index:1;max-width:1180px;margin:0 auto;padding:22px 18px 60px}
h1{font-size:26px;color:var(--green-d);margin:0 0 4px;letter-spacing:-.3px}
.sub{color:var(--ink2);font-size:13px;margin:0 0 18px}
.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--card);border:1px solid var(--line);border-left:3px solid var(--green);border-radius:4px;padding:10px 12px;margin-bottom:16px;position:sticky;top:64px;z-index:40;box-shadow:0 2px 14px rgba(38,37,31,.07)}
.bar select,.bar input{margin:0;padding:8px 10px;font:13px inherit;border:1px solid var(--line);border-radius:3px;background:var(--surface);color:var(--ink)}
.bar input.grow{flex:1;min-width:160px}
.btn{background:var(--green);color:#fff;border:none;padding:9px 14px;border-radius:3px;font:700 13px inherit;cursor:pointer;transition:filter .15s,transform .1s}
.btn:hover{filter:brightness(1.1)} .btn:active{transform:translateY(1px)}
.btn.sec{background:var(--card);color:var(--green-d);border:1.5px solid var(--green)}
.btn.amb{background:linear-gradient(150deg,var(--amber),#D9A93F);color:#241C08}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px}
.kpi{background:var(--card);border:1px solid var(--line);border-top:3px solid var(--green);border-radius:4px;padding:12px 14px;animation:rise .5s ease-out both}
.kpi:nth-child(2){border-top-color:var(--amber)} .kpi:nth-child(3){border-top-color:var(--steel)} .kpi:nth-child(4){border-top-color:var(--teal)} .kpi:nth-child(5){border-top-color:var(--plum)} .kpi:nth-child(6){border-top-color:var(--clay)}
.kpi b{display:block;font-size:22px;color:var(--green-d);font-variant-numeric:tabular-nums;letter-spacing:-.4px}
.kpi span{font-size:11px;color:var(--ink2)}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
.panel{background:var(--card);border:1px solid var(--line);border-radius:4px;padding:14px;animation:rise .5s ease-out both}
.panel h3{margin:0 0 10px;font-size:13px;color:var(--green-d);text-transform:uppercase;letter-spacing:.6px}
.panel canvas{width:100%;height:220px;display:block}
.panel.wide{grid-column:1/-1}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th,td{border-bottom:1px solid var(--line);padding:7px 8px;text-align:left;white-space:nowrap}
th{cursor:pointer;color:var(--green-d);font-size:11px;text-transform:uppercase;letter-spacing:.4px;user-select:none}
th:hover{color:var(--amber)}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}
tr:hover td{background:var(--green-s)}
.tblwrap{overflow:auto;max-height:420px;border:1px solid var(--line);border-radius:4px}
.tblwrap::-webkit-scrollbar{width:10px;height:10px}
.tblwrap::-webkit-scrollbar-track{background:var(--surface)}
.tblwrap::-webkit-scrollbar-thumb{background:var(--green);border:2px solid var(--surface);border-radius:6px}
.tblwrap::-webkit-scrollbar-thumb:hover{background:var(--amber)}
.demo{background:var(--amber-s);border:1px solid var(--amber);border-radius:4px;padding:12px 14px;margin-bottom:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.tip{position:fixed;z-index:90;pointer-events:none;background:var(--ink);color:#fff;font:12px inherit;padding:6px 9px;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.3);display:none;max-width:240px}
.legend{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--ink2);margin-top:8px}
.legend i{width:9px;height:9px;border-radius:2px;display:inline-block;margin-right:4px}
@media(max-width:860px){.grid{grid-template-columns:1fr}.bar{position:static}}
</style>
</head>
<body>
<div class="wrap">
<h1>Аналитика закупок</h1>
<p class="sub">Себестоимость, маржа и структура расходов по вашим коробкам — в реальном времени из калькулятора.</p>

<div class="bar">
  <select id="fPeriod"><option value="all">Всё время</option><option value="30">30 дней</option><option value="90">90 дней</option><option value="365">Год</option></select>
  <select id="fCargo"><option value="all">Все карго</option></select>
  <input class="grow" id="fSearch" placeholder="Поиск: товар, трек, коробка">
  <button class="btn sec" id="btnCsvItems">⬇ Excel: товары</button>
  <button class="btn sec" id="btnCsvSum">⬇ Excel: коробки</button>
  <button class="btn amb" id="btnDemo">Демо-данные</button>
</div>

<div class="demo" id="demoBanner" style="display:none">Показаны демонстрационные данные. Ваши реальные коробки появятся здесь автоматически, как только вы их создадите в калькуляторе. <button class="btn sec" id="btnReal">Вернуть мои данные</button></div>

<div class="kpis" id="kpis"></div>

<div class="grid">
  <div class="panel"><h3>Структура себестоимости</h3><canvas id="cDonut"></canvas><div class="legend" id="legDonut"></div></div>
  <div class="panel"><h3>Расходы по коробкам</h3><canvas id="cBox"></canvas></div>
  <div class="panel"><h3>Расходы по месяцам</h3><canvas id="cMonth"></canvas></div>
  <div class="panel"><h3>Топ товаров по себестоимости</h3><canvas id="cItems"></canvas></div>
  <div class="panel wide"><h3>Сравнение карго-компаний</h3><div class="tblwrap"><table id="tCargo"></table></div></div>
  <div class="panel wide"><h3>Товары</h3><div class="tblwrap"><table id="tItems"></table></div></div>
</div>
</div>
<div class="tip" id="tip"></div>
<script src="nav.js"></script>
<script>
(function(){
"use strict";
var PAL={green:'#3F6B4C',amber:'#C08A2E',steel:'#3E6B8A',teal:'#2E7C6F',plum:'#7A4A6B',clay:'#B4503C'};
var DEMO=false, SORT={k:'landed',dir:-1}, ROWS=[], BOXES=[];
function N(v){var n=parseFloat(v);return isFinite(n)?n:0;}
function fmt(n){return (Math.round(N(n)*100)/100).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});}
function read(k,d){try{var r=localStorage.getItem(k);return r?JSON.parse(r):d;}catch(e){return d;}}
function rates(b){return{cny:N(b.rateCNY)||12.5,usd:N(b.rateUSD)||90,usdt:N(b.rateUSDT)||92};}
function rub(a,c,r){if(c==='RUB')return N(a);if(c==='CNY')return N(a)*r.cny;if(c==='USD')return N(a)*r.usd;if(c==='USDT')return N(a)*r.usdt;return 0;}
function cargoRub(b,r){var t=N(b.cargoTotal)?rub(b.cargoTotal,b.cargoTotalCur||'CNY',r):(rub(b.cargoDel,b.cargoDelCur,r)+rub(b.cargoPack,b.cargoPackCur,r)+rub(b.cargoIns,b.cargoInsCur,r)+rub(b.cargoTrans,b.cargoTransCur,r)+rub(b.cargoOther,b.cargoOtherCur,r));return t+rub(b.deliveryTK,b.currencyTK,r)+rub(b.deliveryExtra,b.currencyExtra,r);}
function seed(){var t=Date.now();return[
 {id:1,name:'Заказ №14 · книги',cargoId:1,status:'transit',date:new Date(t-20*864e5).toISOString().slice(0,10),rateCNY:'12.5',commission:'8',cargoTotal:'4200',cargoTotalCur:'CNY',tracks:[{id:11,trackCode:'79159163020314',chinaDelivery:'180',weight:'9.6',items:[{name:'Тело человека',qty:'12',weightTotal:'6.0',priceCNY:'96',targetPrice:'1190'},{name:'Про слонят',qty:'8',weightTotal:'2.4',priceCNY:'52',targetPrice:'690'},{name:'Аэропорт',qty:'6',weightTotal:'1.2',priceCNY:'40',targetPrice:'540'}]},{id:12,trackCode:'79158827091527',chinaDelivery:'60',weight:'8.8',items:[{name:'Термос детский',qty:'4',weightTotal:'2.4',priceCNY:'88',targetPrice:'1190'},{name:'Глазок',qty:'2',weightTotal:'0.4',priceCNY:'30',targetPrice:'390'}]}]},
 {id:2,name:'Заказ №15 · мебель',cargoId:2,status:'warehouse',date:new Date(t-8*864e5).toISOString().slice(0,10),rateCNY:'12.5',commission:'8',cargoTotal:'9800',cargoTotalCur:'CNY',tracks:[{id:21,trackCode:'MB-2201',chinaDelivery:'300',weight:'146',items:[{name:'Кресло велюр',qty:'2',weightTotal:'62',priceCNY:'1040',targetPrice:'24900'},{name:'Столик складной',qty:'1',weightTotal:'18',priceCNY:'380',targetPrice:'8900'}]}]},
 {id:3,name:'Заказ №16 · текстиль',cargoId:1,status:'paid',date:new Date(t-2*864e5).toISOString().slice(0,10),rateCNY:'12.6',commission:'8',cargoTotal:'2600',cargoTotalCur:'CNY',tracks:[{id:31,trackCode:'TX-8890',chinaDelivery:'90',weight:'12',items:[{name:'Носки детские набор',qty:'10',weightTotal:'1.6',priceCNY:'47',targetPrice:'199'},{name:'Плед велюр',qty:'4',weightTotal:'6.0',priceCNY:'120',targetPrice:'2490'}]}]}
];}
function cargoName(id){var c=read('cargo_companies',[]).find(function(x){return x&&x.id===id;});return c?c.name:(DEMO?(id===1?'Union cargo':'Прямой контейнер'):'Без карго');}
function build(){
  var boxes=DEMO?seed():read('cargo_boxes',[]);
  if(!Array.isArray(boxes))boxes=[];
  var period=document.getElementById('fPeriod').value;
  var cargoF=document.getElementById('fCargo').value;
  var q=document.getElementById('fSearch').value.toLowerCase().trim();
  var cutoff=period==='all'?0:Date.now()-Number(period)*864e5;
  ROWS=[];BOXES=[];
  boxes.forEach(function(b){
    if(!b||typeof b!=='object')return;
    if(cutoff&&new Date(b.date||0).getTime()<cutoff)return;
    if(cargoF!=='all'&&String(b.cargoId)!==cargoF)return;
    var r=rates(b),comm=N(b.commission)/100;
    var items=[];var china=0,cargo=cargoRub(b,r),goods=0,wsum=0,qsum=0;
    (b.tracks||[]).forEach(function(t){
      china+=rub(t.chinaDelivery,'CNY',r);
      (t.items||[]).forEach(function(i){
        if(i.defect)return;
        var qty=Math.max(1,parseInt(i.qty)||1);
        var g=N(i.priceRUB)||N(i.priceCNY)*(N(i.customRate)||r.cny);
        var w=N(i.weightTotal);
        goods+=g;wsum+=w;qsum+=qty;
        items.push({box:b.name,boxId:b.id,cargo:cargoName(b.cargoId),track:t.trackCode||'',name:i.name||'Товар',qty:qty,w:w,goods:g,target:N(i.targetPrice)*qty,url:i.marketplaceUrl||'',date:b.date});
      });
    });
    if(!items.length)return;
    var base=wsum>0?wsum:qsum;
    var boxLand=0,boxMargin=0;
    items.forEach(function(it){
      var share=base>0?(wsum>0?it.w/base:it.qty/base):1/items.length;
      it.china=china*share;it.cargo=cargo*share;it.comm=(goods*comm)*share;
      it.landed=it.goods+it.china+it.cargo+it.comm;
      it.unit=it.landed/it.qty;
      it.margin=it.target-it.landed;
      if(q&&((it.name+' '+it.track+' '+it.box).toLowerCase().indexOf(q)<0))return;
      ROWS.push(it);boxLand+=it.landed;boxMargin+=it.margin;
    });
    BOXES.push({name:b.name,cargo:cargoName(b.cargoId),date:b.date,landed:boxLand,margin:boxMargin,items:items.length,weight:wsum});
  });
}
function kpis(){
  var land=0,w=0,q=0,margin=0,target=0;
  ROWS.forEach(function(r){land+=r.landed;w+=r.w;q+=r.qty;margin+=r.margin;target+=r.target;});
  var cards=[
    [fmt(land)+' ₽','Расходы всего'],
    [fmt(w)+' кг','Общий вес'],
    [q+' шт','Товаров'],
    [BOXES.length,'Коробок'],
    [fmt(q?land/q:0)+' ₽','Себестоимость / шт'],
    [fmt(margin)+' ₽','Маржа при планах продаж']
  ];
  document.getElementById('kpis').innerHTML=cards.map(function(c,i){return '<div class="kpi" style="animation-delay:'+(i*60)+'ms"><b>'+c[0]+'</b><span>'+c[1]+'</span></div>';}).join('');
}
function ctx(id){var c=document.getElementById(id);var dpr=Math.min(2,window.devicePixelRatio||1);var w=c.clientWidth,h=c.clientHeight;c.width=w*dpr;c.height=h*dpr;var g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);return{g:g,w:w,h:h,c:c};}
var HOTS=[];
function hot(c,x,y,w,h,label){HOTS.push({c:c,x:x,y:y,w:w,h:h,label:label});}
function donut(){
  var o=ctx('cDonut'),g=o.g;HOTS=HOTS.filter(function(h){return h.c!==o.c;});
  var sums={goods:0,china:0,cargo:0,comm:0};ROWS.forEach(function(r){sums.goods+=r.goods;sums.china+=r.china;sums.cargo+=r.cargo;sums.comm+=r.comm;});
  var total=sums.goods+sums.china+sums.cargo+sums.comm;
  var keys=[['goods','Товар',PAL.green],['china','Китай',PAL.amber],['cargo','Карго',PAL.steel],['comm','Комиссия',PAL.plum]];
  var cx=o.w/2,cy=o.h/2,R=Math.min(o.w,o.h)/2-10,r0=R*0.62,a=-Math.PI/2;
  if(total<=0){g.fillStyle='#9B9689';g.font='13px sans-serif';g.textAlign='center';g.fillText('Нет данных',cx,cy);return;}
  keys.forEach(function(k){
    var v=sums[k[0]];if(v<=0)return;var a2=a+(v/total)*Math.PI*2;
    g.beginPath();g.arc(cx,cy,R,a,a2);g.arc(cx,cy,r0,a2,a,true);g.closePath();g.fillStyle=k[2];g.fill();
    hot(o.c,cx-R,cy-R,2*R,2*R,k[1]+': '+fmt(v)+' ₽ ('+Math.round(v/total*100)+'%)');
    a=a2;
  });
  g.fillStyle='#2F5239';g.font='700 16px sans-serif';g.textAlign='center';g.fillText(fmt(total)+' ₽',cx,cy);
  g.fillStyle='#6B675B';g.font='11px sans-serif';g.fillText('себестоимость',cx,cy+16);
  document.getElementById('legDonut').innerHTML=keys.map(function(k){return '<span><i style="background:'+k[2]+'"></i>'+k[1]+'</span>';}).join('');
}
function bars(id,labels,values,color){
  var o=ctx(id),g=o.g;HOTS=HOTS.filter(function(h){return h.c!==o.c;});
  if(!values.length){g.fillStyle='#9B9689';g.font='13px sans-serif';g.textAlign='center';g.fillText('Нет данных',o.w/2,o.h/2);return;}
  var max=Math.max.apply(null,values)||1;var pad=30,bw=(o.w-pad*2)/values.length;
  values.forEach(function(v,i){
    var h=(v/max)*(o.h-50);var x=pad+i*bw+bw*0.15,y=o.h-30-h,w=bw*0.7;
    var grad=g.createLinearGradient(0,y,0,o.h-30);grad.addColorStop(0,color);grad.addColorStop(1,color+'55');
    g.fillStyle=grad;g.fillRect(x,y,w,h);
    g.fillStyle='#6B675B';g.font='10px sans-serif';g.textAlign='center';
    var lab=labels[i].length>10?labels[i].slice(0,9)+'…':labels[i];
    g.fillText(lab,x+w/2,o.h-16);
    g.fillText(Math.round(v).toLocaleString('ru-RU'),x+w/2,y-4);
    hot(o.c,x,y,w,h,labels[i]+': '+fmt(v)+' ₽');
  });
}
function line(){
  var o=ctx('cMonth'),g=o.g;HOTS=HOTS.filter(function(h){return h.c!==o.c;});
  var map={};ROWS.forEach(function(r){var m=(r.date||'').slice(0,7)||'—';map[m]=(map[m]||0)+r.landed;});
  var keys=Object.keys(map).sort();if(!keys.length){g.fillStyle='#9B9689';g.font='13px sans-serif';g.textAlign='center';g.fillText('Нет данных',o.w/2,o.h/2);return;}
  var vals=keys.map(function(k){return map[k];});var max=Math.max.apply(null,vals)||1;
  var pad=34,step=keys.length>1?(o.w-pad*2)/(keys.length-1):0;
  g.strokeStyle='#E0DBCC';g.beginPath();g.moveTo(pad,o.h-30);g.lineTo(o.w-pad,o.h-30);g.stroke();
  g.beginPath();
  keys.forEach(function(k,i){var x=pad+i*step,y=o.h-30-(vals[i]/max)*(o.h-60);if(i)g.lineTo(x,y);else g.moveTo(x,y);});
  g.strokeStyle=PAL.green;g.lineWidth=2.5;g.stroke();
  g.lineTo(pad+(keys.length-1)*step,o.h-30);g.lineTo(pad,o.h-30);g.closePath();
  var grad=g.createLinearGradient(0,0,0,o.h);grad.addColorStop(0,PAL.green+'44');grad.addColorStop(1,PAL.green+'05');g.fillStyle=grad;g.fill();
  keys.forEach(function(k,i){var x=pad+i*step,y=o.h-30-(vals[i]/max)*(o.h-60);g.beginPath();g.arc(x,y,4,0,7);g.fillStyle=PAL.amber;g.fill();g.fillStyle='#6B675B';g.font='10px sans-serif';g.textAlign='center';g.fillText(k,x,o.h-14);hot(o.c,x-8,y-8,16,16,k+': '+fmt(vals[i])+' ₽');});
}
function tables(){
  var byCargo={};ROWS.forEach(function(r){var c=byCargo[r.cargo]||(byCargo[r.cargo]={land:0,w:0,q:0,n:0});c.land+=r.landed;c.w+=r.w;c.q+=r.qty;c.n++;});
  var ck=Object.keys(byCargo).sort(function(a,b){return byCargo[b].land-byCargo[a].land;});
  document.getElementById('tCargo').innerHTML='<tr><th>Карго</th><th class="num">Расходы ₽</th><th class="num">Вес кг</th><th class="num">Товаров</th><th class="num">₽/кг</th></tr>'+ck.map(function(k){var c=byCargo[k];return '<tr><td>'+k+'</td><td class="num">'+fmt(c.land)+'</td><td class="num">'+fmt(c.w)+'</td><td class="num">'+c.q+'</td><td class="num">'+fmt(c.w?c.land/c.w:0)+'</td></tr>';}).join('')||'<tr><td colspan="5">Нет данных</td></tr>';
  var rows=ROWS.slice().sort(function(a,b){var k=SORT.k;var av=a[k],bv=b[k];if(typeof av==='string')return av.localeCompare(bv,'ru')*SORT.dir;return (av-bv)*SORT.dir;});
  var cols=[['box','Коробка'],['track','Трек'],['name','Товар'],['qty','Кол-во',1],['w','Вес кг',1],['goods','Товар ₽',1],['china','Китай ₽',1],['cargo','Карго ₽',1],['comm','Комиссия ₽',1],['landed','Себестоимость ₽',1],['unit','₽/шт',1],['margin','Маржа ₽',1]];
  document.getElementById('tItems').innerHTML='<tr>'+cols.map(function(c){return '<th data-k="'+c[0]+'" class="'+(c[2]?'num':'')+'">'+c[1]+(SORT.k===c[0]?(SORT.dir<0?' ↓':' ↑'):'')+'</th>';}).join('')+'</tr>'+rows.map(function(r){return '<tr>'+cols.map(function(c){var v=r[c[0]];return '<td class="'+(c[2]?'num':'')+'">'+(c[2]?fmt(v):v)+'</td>';}).join('')+'</tr>';}).join('')||'<tr><td colspan="12">Нет данных</td></tr>';
  document.querySelectorAll('#tItems th').forEach(function(th){th.onclick=function(){var k=th.getAttribute('data-k');if(SORT.k===k)SORT.dir*=-1;else{SORT.k=k;SORT.dir=-1;}tables();};});
}
function csv(name,head,rows){
  var s='\uFEFF'+head.join(';')+'\n'+rows.map(function(r){return r.map(function(v){return '"'+String(v).replace(/"/g,'""')+'"';}).join(';');}).join('\n');
  var b=new Blob([s],{type:'text/csv;charset=utf-8'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();
}
function render(){build();kpis();donut();bars('cBox',BOXES.map(function(b){return b.name;}),BOXES.map(function(b){return b.landed;}),PAL.amber);line();var top=ROWS.slice().sort(function(a,b){return b.landed-a.landed;}).slice(0,8);bars('cItems',top.map(function(r){return r.name;}),top.map(function(r){return r.landed;}),PAL.steel);tables();}
function fillCargo(){var sel=document.getElementById('fCargo');var names={};(DEMO?seed():read('cargo_boxes',[])).forEach(function(b){if(b)names[cargoName(b.cargoId)]=b.cargoId;});var cur=sel.value;sel.innerHTML='<option value="all">Все карго</option>'+Object.keys(names).map(function(n){return '<option value="'+names[n]+'">'+n+'</option>';}).join('');sel.value=cur||'all';}
document.getElementById('fPeriod').onchange=render;
document.getElementById('fCargo').onchange=render;
document.getElementById('fSearch').oninput=render;
document.getElementById('btnCsvItems').onclick=function(){csv('cargo-items.csv',['Коробка','Трек','Товар','Кол-во','Вес кг','Товар ₽','Китай ₽','Карго ₽','Комиссия ₽','Себестоимость ₽','₽/шт','Маржа ₽','Ссылка'],ROWS.map(function(r){return [r.box,r.track,r.name,r.qty,fmt(r.w),fmt(r.goods),fmt(r.china),fmt(r.cargo),fmt(r.comm),fmt(r.landed),fmt(r.unit),fmt(r.margin),r.url];}));};
document.getElementById('btnCsvSum').onclick=function(){csv('cargo-boxes.csv',['Коробка','Карго','Дата','Товаров','Вес кг','Себестоимость ₽','Маржа ₽'],BOXES.map(function(b){return [b.name,b.cargo,b.date,b.items,fmt(b.weight),fmt(b.landed),fmt(b.margin)];}));};
document.getElementById('btnDemo').onclick=function(){DEMO=true;document.getElementById('demoBanner').style.display='flex';fillCargo();render();};
document.getElementById('btnReal').onclick=function(){DEMO=false;document.getElementById('demoBanner').style.display='none';fillCargo();render();};
var tip=document.getElementById('tip');
document.addEventListener('mousemove',function(e){
  var hit=null;for(var i=HOTS.length-1;i>=0;i--){var h=HOTS[i];var r=h.c.getBoundingClientRect();var x=e.clientX-r.left,y=e.clientY-r.top;if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h){hit=h;break;}}
  if(hit){tip.style.display='block';tip.textContent=hit.label;tip.style.left=Math.min(window.innerWidth-250,e.clientX+14)+'px';tip.style.top=(e.clientY+14)+'px';}else tip.style.display='none';
});
var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(render,150);});
if(!read('cargo_boxes',[]).length){DEMO=true;document.getElementById('demoBanner').style.display='flex';}
fillCargo();render();
})();
</script>
</body>
</html>
