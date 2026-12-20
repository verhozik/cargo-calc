/* subnote.js — блок «как отменить подписку» и контакты в кабинете и на главной */
(function(){
"use strict";
var API='https://d5dp37nfqlccbp2nljhr.c9rejyzt.apigw.yandexcloud.net';
function N(v){var n=parseFloat(v);return isFinite(n)?n:0;}
fetch(API+'/public/config').then(function(r){return r.ok?r.json():null;}).then(function(cfg){
  var mail=(cfg&&cfg.contacts&&cfg.contacts.mail)||'';
  var tok=localStorage.getItem('cargo_token');
  if(tok){
    fetch(API+'/auth/me',{headers:{'Authorization':'Bearer '+tok}}).then(function(r){return r.json();}).then(function(d){
      var host=document.getElementById('subRenew');
      if(!host)return;
      var card=host.closest('.card')||host.parentElement;
      var note=document.createElement('div');
      note.style.cssText='margin-top:12px;padding:10px 12px;border:1px solid var(--line,#E0DBCC);border-left:3px solid var(--amber,#C08A2E);background:var(--amber-s,#F7EEDC);font-size:12.5px;line-height:1.5;color:var(--ink2,#6B675B);border-radius:3px';
      var next=d.sub&&d.sub.until?new Date(d.sub.until).toLocaleDateString('ru-RU'):'—';
      note.innerHTML='<b style="color:var(--green-d,#2F5239)">Подписка и отмена автоплатежа</b><br>'
        +(d.sub&&d.sub.rebillId?'Следующее списание: <b>'+next+'</b>. За 1–4 дня придёт email-напоминание с суммой и ссылкой отмены.<br>':'Автоплатёж сейчас выключен: списаний не будет.<br>')
        +'Отменить в любой момент: кнопка «Отключить автосписание» выше, письмом на <a href="mailto:'+mail+'" style="color:var(--steel,#3E6B8A)">'+(mail||'поддержку')+'</a> или в приложении банка (рекуррентные платежи).<br>'
        +'После отмены доступ сохранится до конца оплаченного периода.';
      card.appendChild(note);
    }).catch(function(){});
  }
  var price=document.getElementById('price');
  if(price&&!document.getElementById('subTerms')){
    var d=document.createElement('div');
    d.id='subTerms';
    d.style.cssText='max-width:760px;margin:14px auto 0;padding:10px 12px;border:1px solid var(--line,#E0DBCC);border-left:3px solid var(--steel,#3E6B8A);background:var(--steel-s,#E3EBF1);font-size:12.5px;line-height:1.5;color:var(--ink2,#6B675B);border-radius:3px';
    d.innerHTML='<b>Подписка с автопродлением:</b> сумма и периодичность списаний указываются перед оплатой рядом с чек-боксом согласия. '
      +'Напоминание о списании приходит за 1–4 дня, уведомление в день списания — на email. '
      +'Отмена: личный кабинет → «Подписка» → «Отключить автосписание», письмом на <a href="mailto:'+mail+'" style="color:var(--steel,#3E6B8A)">'+(mail||'поддержку')+'</a> или в банке. Доступ после отмены сохранится до конца оплаченного периода.';
    price.appendChild(d);
  }
}).catch(function(){});
})();
