/* Вкладка «Заявки»: обращения с формы сайта. Только руководство (права проверяет база, миграция 027). */
(function(){
'use strict';
const {$,esc,note}=window.BGU;
const ST={new:'Новая',work:'В работе',done:'Выполнена',cancel:'Отменена'};
const FLTS=[['','Все'],['new','Новые'],['work','В работе'],['done','Выполнены'],['cancel','Отменены']];
let root=null,rows=[],FLT='',Q='';

const when=d=>{try{return new Date(d).toLocaleString('ru-RU',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
const tel=p=>String(p||'').replace(/[^\d+]/g,'');
/* номер для WhatsApp: только цифры, казахстанский «8 7XX…» превращаем в «7 7XX…» */
const wa=p=>{let d=String(p||'').replace(/\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);else if(d.length===10)d='7'+d;return d};

async function rpc(name,args){
  const sb=await window.BGSb.load(),r=await sb.rpc(name,args);
  if(r.error)throw new Error(r.error.message||'Ошибка');
  return r.data;
}
const badge=()=>{const b=document.querySelector('.wktabs button[data-wk=reqs] .acnt');if(!b)return;const n=rows.filter(r=>r.status==='new').length;b.textContent=n;b.hidden=!n};

async function load(){
  try{rows=await rpc('admin_requests',{p_limit:500})||[]}
  catch(e){root.innerHTML=`<div class="fcard"><p class="err">Не удалось загрузить заявки: ${esc(e.message)}. Проверьте, что в Supabase выполнен файл 027_requests_admin.sql.</p></div>`;return false}
  return true;
}
const history=h=>!h||!h.length?'':`<details class="rqh"><summary>Что делали (${h.length})</summary><ul>${h.map(x=>{const d=x.details||{};
  const what=[d.to?'статус: '+esc(ST[d.from]||d.from)+' → '+esc(ST[d.to]||d.to):'',d.note!==undefined?(d.note?'заметка: '+esc(d.note):'заметку убрали'):''].filter(Boolean).join('<br>');
  return `<li><small>${esc(when(x.at))}${x.who?' · '+esc(x.who):''}</small><span>${what}</span></li>`}).join('')}</ul></details>`;
const card=r=>`<li class="fcard rq" data-id="${esc(r.id)}">
  <div class="rqh1"><div><b>${esc(r.name)}</b><small>${esc(when(r.created_at))}</small></div><span class="st st-${esc(r.status)}">${esc(ST[r.status]||r.status)}</span></div>
  <p class="rqs">${esc(r.service||'Услуга не указана')}</p>
  ${r.message?`<p class="rqm">${esc(r.message)}</p>`:''}
  <div class="row-act"><a class="btn o sm" href="tel:${esc(tel(r.phone))}">Позвонить ${esc(r.phone)}</a><a class="btn o sm" href="https://wa.me/${esc(wa(r.phone))}" target="_blank" rel="noopener">WhatsApp</a></div>
  <form class="form rqf" novalidate>
    <label>Статус<select name="status">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${r.status===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="full">Что сделано (заметка для своих)<textarea name="note" rows="2" maxlength="2000">${esc(r.admin_note||'')}</textarea></label>
    <div class="full act"><button class="btn p sm" type="submit">Сохранить</button><span class="err" role="alert"></span></div>
  </form>
  ${history(r.history)}
</li>`;

function list(){
  const q=Q.toLowerCase(),qd=q.replace(/\D/g,'');
  const a=rows.filter(r=>(!FLT||r.status===FLT)&&(!q||[r.name,r.service,r.message,r.admin_note,r.phone].some(v=>String(v||'').toLowerCase().includes(q))||(qd.length>2&&wa(r.phone).includes(qd))));
  $('rq-list').innerHTML=a.length?a.map(card).join(''):`<li class="fcard"><p class="empty" style="margin:0">${rows.length?'По фильтру ничего нет.':'Заявок пока нет. Здесь появятся обращения с формы сайта.'}</p></li>`;
}
function chips(){
  $('rq-chips').innerHTML=FLTS.map(([k,l])=>`<button type="button" class="achip" data-f="${k}" aria-pressed="${FLT===k}">${l} <span>${k?rows.filter(r=>r.status===k).length:rows.length}</span></button>`).join('');
}
async function render(){
  if(!window.BGSb||!window.BGSb.LIVE){root.innerHTML='<div class="fcard"><p class="demo" style="margin:0">Заявки появятся после подключения сервера (см. README).</p></div>';return}
  root.innerHTML='<p class="demo">Загрузка…</p>';
  if(!(await load()))return;
  root.innerHTML=`<div class="fcard rqbar">
    <div class="rqtool"><input id="rq-q" type="search" placeholder="Поиск по имени, телефону, тексту" autocomplete="off" aria-label="Поиск по заявкам" value="${esc(Q)}"><button type="button" class="btn o sm" id="rq-reload">Обновить</button></div>
    <div class="achips" id="rq-chips" role="group" aria-label="Статус"></div></div>
    <ul class="rqlist" id="rq-list"></ul>`;
  chips();list();badge();
  $('rq-q').oninput=e=>{Q=e.target.value.trim();list()};
  $('rq-chips').onclick=e=>{const b=e.target.closest('button[data-f]');if(!b)return;FLT=b.dataset.f;chips();list()};
  $('rq-reload').onclick=render;
  $('rq-list').onsubmit=async e=>{
    e.preventDefault();const f=e.target,id=+f.closest('.rq').dataset.id,er=f.querySelector('.err'),b=f.querySelector('button[type=submit]');
    b.disabled=true;
    try{await rpc('update_request',{p_id:id,p_status:f.status.value,p_note:f.elements.note.value.trim()});if(await load()){chips();list();badge()}}
    catch(x){note(er,x.message);b.disabled=false}
  };
}
window.BGReqs={mount(el){root=el;root.classList.add('adm','rqs-root');return render()}};
})();
