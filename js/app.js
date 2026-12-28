{
/* ССЫЛКИ НА СОЦСЕТИ — замените "#" на свои ссылки */
const SICON={WhatsApp:'<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.6 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.4z"/>',Telegram:'<path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2l-11 6.9-4.7-1.5c-1-.3-1-1 .2-1.5l18.5-7.1c.9-.3 1.6.2 1.4 1.3z"/>',Instagram:'<path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21.9 8c0-1.6-.4-3-1.5-4.1S17.8 2.1 16.2 2c-1.7-.1-6.7-.1-8.4 0-1.6.1-3 .4-4.1 1.5S1.9 6.2 1.8 7.8c-.1 1.7-.1 6.7 0 8.4.1 1.6.4 3 1.5 4.1s2.5 1.5 4.1 1.5c1.7.1 6.7.1 8.4 0 1.6-.1 3-.4 4.1-1.5s1.5-2.5 1.5-4.1c.1-1.7.1-6.7 0-8.4zm-2.2 10.3a3.3 3.3 0 0 1-1.9 1.9c-1.3.5-4.4.4-5.8.4s-4.6.1-5.8-.4a3.3 3.3 0 0 1-1.9-1.9c-.5-1.3-.4-4.4-.4-5.8s-.1-4.6.4-5.8a3.3 3.3 0 0 1 1.9-1.9c1.3-.5 4.4-.4 5.8-.4s4.6-.1 5.8.4a3.3 3.3 0 0 1 1.9 1.9c.5 1.3.4 4.4.4 5.8s.1 4.6-.4 5.8z"/>',Facebook:'<path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z"/>',LinkedIn:'<path d="M20.4 2H3.6A1.6 1.6 0 0 0 2 3.6v16.8A1.6 1.6 0 0 0 3.6 22h16.8a1.6 1.6 0 0 0 1.6-1.6V3.6A1.6 1.6 0 0 0 20.4 2zM8 19H5V9.5h3V19zM6.5 8.2a1.7 1.7 0 1 1 0-3.5 1.7 1.7 0 0 1 0 3.5zM19 19h-3v-4.6c0-1.1 0-2.5-1.5-2.5S12.7 13 12.7 14.3V19h-3V9.5h2.8v1.3h.1c.4-.7 1.4-1.5 2.8-1.5 3 0 3.6 2 3.6 4.6V19z"/>'};
document.addEventListener('click',e=>{const a=e.target.closest('a[data-soon]');if(a)e.preventDefault()});
/* карта: на телефоне открываем приложение 2ГИС, на компьютере — сайт */
{
  const ua=navigator.userAgent,isAnd=/Android/i.test(ua);
  const web='https://2gis.kz/karaganda/geo/11822584677072527/73.160842,49.795671';
  const intent=u=>'intent://'+u.replace('https://','')+'#Intent;scheme=https;package=ru.dublgis.dgismobile;S.browser_fallback_url='+encodeURIComponent(u)+';end';
  if(isAnd){document.getElementById('go2gis').href=intent(web);const f=document.querySelector('.fmap');if(f)f.href=intent(web)}
  const initMap=()=>{if(!window.L)return;try{
    const P=[49.795671,73.160842];
    const m=L.map('lmap',{scrollWheelZoom:false,dragging:!L.Browser.mobile,tap:false,zoomControl:false,attributionControl:true}).setView(P,16);
    L.control.zoom({position:'bottomright',zoomInTitle:'Приблизить',zoomOutTitle:'Отдалить'}).addTo(m);m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile{s}.maps.2gis.com/tiles?x={x}&y={y}&z={z}&v=1',{subdomains:'0123',maxZoom:18,attribution:'© <a href="https://2gis.kz">2ГИС</a>'}).addTo(m);
    const ic=L.divIcon({className:'',iconSize:[34,46],iconAnchor:[17,46],html:'<svg class="dpin" viewBox="0 0 34 46"><path d="M17 0C7.6 0 0 7.6 0 17c0 12.7 17 29 17 29s17-16.3 17-29C34 7.6 26.4 0 17 0z" fill="#e31e24"/><circle cx="17" cy="17" r="6.5" fill="#fff"/></svg>'});
    L.marker(P,{icon:ic,title:'Bayanaul Geology'}).addTo(m).on('click',()=>{location.href=document.getElementById('go2gis').href});
    const box=document.getElementById('lmap'),card=document.querySelector('.mcard');
    const center=()=>{m.invalidateSize(false);m.setView(P,16,{animate:false});
      if(!matchMedia('(max-width:760px)').matches){const off=(card.offsetWidth+24)/2;m.panBy([-off,0],{animate:false})}};
    new ResizeObserver(()=>center()).observe(box);addEventListener('load',center);center();
  }catch(e){}};
  /* Leaflet (JS 144 КБ + CSS) грузим, только когда карта приблизилась к экрану */
  const loadMap=()=>{if(window.L)return initMap();const css=document.createElement('link');css.rel='stylesheet';css.href='vendor/leaflet/leaflet.css';document.head.appendChild(css);const sc=document.createElement('script');sc.src='vendor/leaflet/leaflet.js';sc.onload=initMap;document.head.appendChild(sc)};
  const mapEl=document.getElementById('lmap');
  if(mapEl&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();loadMap()}},{rootMargin:'600px'});io.observe(mapEl)}else loadMap();

}
const {esc}=window.BGU;
/* Ссылки из content/*.json (CMS): схемы javascript:, data:, vbscript: и т.п. отбрасываем; допустимы http(s), mailto, tel и относительные пути. */
const safeUrl=u=>{u=String(u??'').trim();const t=u.replace(/[\u0000-\u0020]/g,'');return(/^[a-z][a-z0-9+.-]*:/i.test(t)&&!/^(https?|mailto|tel):/i.test(t))?'':u};
const sel=document.getElementById('f-svc');
/* Телефон: ссылки на соцсети и карты открываются в приложениях.
   Android — через intent с запасной ссылкой на сайт; iPhone — через универсальные ссылки (обычный переход в той же вкладке). */
{
  const APPS=[[/(^|\.)instagram\.com$/,'com.instagram.android'],[/^wa\.me$|(^|\.)whatsapp\.com$/,'com.whatsapp'],[/^t\.me$|^telegram\.me$/,'org.telegram.messenger'],
    [/(^|\.)facebook\.com$|^fb\.com$/,'com.facebook.katana'],[/(^|\.)linkedin\.com$/,'com.linkedin.android'],[/(^|\.)2gis\.(kz|ru|com)$/,'ru.dublgis.dgismobile'],[/(^|\.)yandex\.(kz|ru)$/,'ru.yandex.yandexmaps']];
  const isAnd=/Android/i.test(navigator.userAgent);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="https://"]');if(!a||a.hasAttribute('data-soon')||e.defaultPrevented)return;
    let u;try{u=new URL(a.href)}catch(_){return}
    const app=APPS.find(([re])=>re.test(u.hostname));if(!app)return;
    e.preventDefault();
    if(isAnd){location.href='intent://'+u.host+u.pathname+u.search+u.hash+'#Intent;scheme=https;package='+app[1]+';S.browser_fallback_url='+encodeURIComponent(u.href)+';end'}
    else location.href=u.href; /* та же вкладка: iOS сам откроет приложение, если оно установлено */
  });
}
/* Разделы-страницы: пункт меню показывает только свой раздел */
{
  const PAGES=['services','works','equipment','team','news','request','cabinet'];
  const secs=[...document.querySelectorAll('[data-pg]')],links=[...document.querySelectorAll('[data-nav]')],pn=document.getElementById('pgnav');
  const route=()=>{
    const h=decodeURIComponent(location.hash.slice(1));
    const lic=h==='license'||h==='awards'; /* старые ссылки #awards ведут к лицензии */
    const map=h==='map'; /* карта офиса живёт в «Контактах» */
    const page=PAGES.includes(h)?h:lic?'services':map?'request':(h==='docs'||h==='admin'?'cabinet':(h===''||h==='top'?'home':null));
    if(!page)return; /* незнакомый якорь — просто прокрутка */
    secs.forEach(x=>x.classList.toggle('off',!x.dataset.pg.split(' ').includes(page)));
    links.forEach(a=>a.classList.toggle('on',a.dataset.nav===page));
    document.documentElement.dataset.page=page;
    pn.hidden=page==='home'||page==='request'||page==='cabinet';
    const ft=document.querySelector('body>footer');if(ft)ft.hidden=page==='cabinet'; /* в кабинете подвала нет */
    const mb=document.querySelector('.mbar');if(mb)mb.hidden=page==='cabinet'
    scrollTo({top:0,behavior:'instant'});
    if(page!=='home'){const t=document.getElementById(page);if(t)t.classList.remove('off')}
    if(lic||map){const l=document.getElementById(lic?'license':'map');if(l)l.scrollIntoView({behavior:'instant'})}
  };
  addEventListener('hashchange',route);route();
}

const IC={
 geo:'<svg class="i" viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18"/><path d="M12 3v18"/><circle cx="12" cy="20" r="1.5"/></svg>',
 water:'<svg class="i" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/></svg>',
 survey:'<svg class="i" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="5" rx="1"/><path d="M12 8v3M12 11l-6 10M12 11l6 10M12 11v10"/></svg>',
 ore:'<svg class="i" viewBox="0 0 24 24"><path d="M6 9l6-6 6 6-6 12z"/><path d="M6 9h12M9 9l3 12 3-12"/></svg>',
 ok:'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>'
};
let svc=[];const SVCI=['geo','water','ore','survey'];
/* фото к услугам (по порядку в content/services.json); для пятой и дальше услуги фото нет — карточка без него */
const SVCP=['media/svc/geo.webp','media/svc/water.webp','media/svc/ore.webp','media/svc/survey.webp'];
const renderSvc=()=>{document.getElementById('cards').innerHTML=svc.map((s,i)=>`<article class="card">${SVCP[i]?`<div class="cimg"><img src="${SVCP[i]}" alt="" width="900" height="558" loading="lazy"></div>`:''}<div class="ic">${IC[SVCI[i%4]]}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><ul>${(s.items||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><a class="more btn o" href="#request" data-svc="${esc(s.title)}">Заказать эту услугу</a></article>`).join('');
  sel.innerHTML=[...svc.map(s=>s.title),'Комплексные изыскания','Другое'].map(t=>`<option>${esc(t)}</option>`).join('')};

let gal=[];
const lb=document.getElementById('lb'),lbi=document.getElementById('lbi'),lbc=document.getElementById('lbc');
let LBSET=[],LBI=0;const lbprev=document.getElementById('lbprev'),lbnext=document.getElementById('lbnext'),lbthumbs=document.getElementById('lbthumbs');
const lbThumbs=()=>{const multi=LBSET.length>1;lbprev.style.display=lbnext.style.display=multi?'grid':'none';lbthumbs.style.display=multi?'flex':'none';if(!multi){lbthumbs.innerHTML='';return}lbthumbs.innerHTML=LBSET.map((s,i)=>`<button class="lbth${i===LBI?' on':''}" data-i="${i}" aria-label="Фото ${i+1}"><img src="${esc(thumbOf(s))}" data-full="${esc(s)}" alt="" decoding="async"></button>`).join('');const on=lbthumbs.querySelector('.lbth.on');if(on)on.scrollIntoView({inline:'center',block:'nearest'})};
const showLb=i=>{if(!LBSET.length)return;LBI=(i%LBSET.length+LBSET.length)%LBSET.length;lbi.src=LBSET[LBI];lbThumbs()};
const openSet=(list,i,cap,nowm)=>{lb.classList.toggle('nowm',!!nowm);LBSET=list||[];lbc.textContent=cap||'';lbi.alt=cap||'';showLb(i||0);lb.classList.add('open');document.documentElement.style.overflow='hidden'};
const openImg=(src,cap)=>openSet([src],0,cap);
const openLb=i=>openSet(gal.map(g=>g.image),i,gal[i].caption);
const closeLb=()=>{if(!lb.classList.contains('open'))return;lb.classList.remove('open');document.documentElement.style.overflow=''};
lbprev.addEventListener('click',()=>showLb(LBI-1));
lbnext.addEventListener('click',()=>showLb(LBI+1));
lbthumbs.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)showLb(+b.dataset.i)});
addEventListener('keydown',e=>{if(!lb.classList.contains('open')||LBSET.length<2)return;if(e.key==='ArrowLeft')showLb(LBI-1);else if(e.key==='ArrowRight')showLb(LBI+1)});
const G=document.getElementById('gal');
if(G){G.addEventListener('click',e=>{const f=e.target.closest('figure');if(f)openLb(+f.dataset.i)});
G.addEventListener('keydown',e=>{const f=e.target.closest('figure');if(f&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openLb(+f.dataset.i)}});}
/* листание фото колесом мыши, перетаскиванием и пальцем */
let lbDragged=false;
{let x0=null,y0=0,dx=0,wheelAt=0;
 const lbStep=d=>{showLb(LBI+d);lbi.style.transition='none';lbi.style.transform=`translateX(${d*40}px)`;void lbi.offsetWidth;lbi.style.transition=lbi.style.transform=''};
 const back=()=>{x0=null;lbi.style.transition=lbi.style.transform=''};
 lb.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();if(LBSET.length<2)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,now=Date.now();if(Math.abs(d)<4||now-wheelAt<350)return;wheelAt=now;lbStep(d>0?1:-1)},{passive:false});
 lb.addEventListener('pointerdown',e=>{lbDragged=false;if(e.isPrimary===false){if(x0!==null)back();return}if(e.button||LBSET.length<2||e.target.closest('button,.lbthumbs'))return;x0=e.clientX;y0=e.clientY;dx=0});
 addEventListener('pointermove',e=>{if(x0===null||e.isPrimary===false)return;dx=e.clientX-x0;if(Math.abs(dx)>8||Math.abs(e.clientY-y0)>8)lbDragged=true;if(lbDragged){lbi.style.transition='none';lbi.style.transform=`translateX(${dx}px)`}});
 addEventListener('pointerup',e=>{if(x0===null||e.isPrimary===false)return;back();if(Math.abs(dx)>=50)lbStep(dx<0?1:-1)});
 addEventListener('pointercancel',()=>{if(x0!==null)back()});}
/* после перетаскивания браузер присылает click — он не должен закрывать просмотр */
lb.addEventListener('click',e=>{if(lbDragged){lbDragged=false;return}if(e.target===lb||e.target===lbc)closeLb()});
document.getElementById('lbx').addEventListener('click',e=>{e.stopPropagation();closeLb()});
addEventListener('keydown',e=>{if(e.key==='Escape')closeLb()});

const steps=[["Заявка","Позвоните или оставьте заявку: расскажите об объекте и задаче."], ["Смета и рабочая программа","Составляем рабочую программу, согласуем объём, сроки и стоимость работ."], ["Полевые работы","Бригада выезжает на участок: бурение, съёмка, отбор проб."], ["Лабораторные работы","Исследуем отобранные пробы грунта, воды и горных пород: определяем их состав и свойства."], ["Отчёт","Выполняем камеральную обработку и передаём окончательный отчёт с документами для дальнейшего проектирования и прохождения экспертизы."]];
document.getElementById('steps').innerHTML=steps.map((s,i)=>`<li class="tl"><span class="dot" aria-hidden="true"></span><div class="step"><div class="en">Этап ${i+1}</div><h3>${s[0]}</h3><p>${s[1]}</p></div></li>`).join('');
// «Прожектор»: мягкое свечение за курсором; на телефоне подсветка по нажатию.
{const S=document.getElementById('steps'),T=[...S.children],C=T.map(t=>t.querySelector('.step'));
S.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;for(const c of C){const r=c.getBoundingClientRect();c.style.setProperty('--x',e.clientX-r.left+'px');c.style.setProperty('--y',e.clientY-r.top+'px')}});
S.addEventListener('click',e=>{const c=e.target.closest('.step');if(c)for(const x of C)x.classList.toggle('tap',x===c)});
// Этапы появляются строго по очереди, один раз: линия дотягивается до следующей точки, затем выезжает карточка.
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  S.classList.add('rv');let shown=0,want=0,busy=false;
  const next=()=>{if(shown>=want){busy=false;return}busy=true;const i=shown++;if(i)T[i-1].classList.add('go');
    setTimeout(()=>{T[i].classList.add('in');setTimeout(next,80)},i?160:0)};
  const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){want=Math.max(want,T.indexOf(e.target)+1);io.unobserve(e.target)}if(!busy)next()},{rootMargin:'0px 0px -15% 0px',threshold:.2});
  T.forEach(t=>io.observe(t))}}

// Появление блоков при прокрутке: заголовки разделов и карточки мягко поднимаются по очереди.
// Карточки дорисовываются из content/*.json позже, поэтому новые элементы ловим через MutationObserver.
// После анимации классы снимаются, чтобы не мешать ховерам. Тень шапки при прокрутке.
{const H=document.querySelector('header');if(H){const f=()=>H.classList.toggle('sc',scrollY>8);addEventListener('scroll',f,{passive:true});f()}}
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const SEL='.band:not(#cabinet):not(#works)>.wrap>:is(.kicker,h2,.lead,p),.strip>.wrap>*,#cards>.card,#eql>.eqc,#news .nfeat,#news .ncard,#teaml>.tm,#wl>div,#license :is(.licmark,.licpdf),.req :is(.fcard,.cl a)';
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target;io.unobserve(el);el.classList.add('in');
    setTimeout(()=>el.classList.remove('rvx','in'),900+(+el.style.getPropertyValue('--ri')||0)*90)}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  const scan=()=>{const seen=new Map();document.querySelectorAll(SEL).forEach(el=>{if(el.dataset.rv)return;el.dataset.rv=1;
    const p=el.parentElement,n=seen.get(p)||0;seen.set(p,n+1);el.style.setProperty('--ri',Math.min(n,5));el.classList.add('rvx');io.observe(el)})};
  scan();let t;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(scan,30)}).observe(document.querySelector('main'),{childList:true,subtree:true});
}

const who=["Частные заказчики", "Строительные компании", "Проектные организации", "Застройщики", "Сельские хозяйства", "Промышленные предприятия", "Добывающие компании", "Государственные организации"];
document.getElementById('wl').innerHTML=who.map(x=>`<div>${IC.ok}${x}</div>`).join('');

const MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const fdate=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?`${+m[3]} ${MON[+m[2]-1]} ${m[1]}`:esc(d||'')};
let NEWS=[],NSHOW=4;
const npics=n=>(n.images&&n.images.length)?n.images:(n.image?[n.image]:[]);
const nimg=n=>{const p=npics(n)[0];return `<div class="nimg">${p?`<img src="${esc(p)}" alt="" loading="lazy">`:`<div class="ncover"><img src="media/logo-mark.png" alt=""></div>`}${npics(n).length>1?`<span class="eqcount">${npics(n).length} фото</span>`:''}</div>`};
const nmeta=n=>`<div class="nmeta">${n.tag?`<span class="ntag">${esc(n.tag)}</span>`:''}<time>${fdate(n.date)}</time></div>`;
const renderNews=nw=>{if(nw)NEWS=[...nw].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const L=NEWS.slice(0,NSHOW),[f,...rest]=L,box=document.getElementById('newsl');
  if(!f){box.innerHTML='';return}
  box.innerHTML=`<button class="nfeat" data-n="0">${nimg(f)}<div class="nb">${nmeta(f)}<h3>${esc(f.title)}</h3><p>${esc(f.text)}</p><span class="nmore">Читать полностью →</span></div></button>`
   +(rest.length?`<div class="ngrid">${rest.map((n,i)=>`<button class="ncard" data-n="${i+1}">${nimg(n)}<div class="nb">${nmeta(n)}<h3>${esc(n.title)}</h3><p>${esc(n.text)}</p><span class="nmore">Подробнее →</span></div></button>`).join('')}</div>`:'')
   +(NEWS.length>NSHOW?`<button class="btn o nall" id="nall">Показать ещё новости</button>`:'');
};
{
  const nm=document.getElementById('nm'),box=document.getElementById('newsl');
  let CI=0,CP=[];const nmi=document.getElementById('nmi');
  const drawCar=()=>{if(!CP.length){nmi.innerHTML='';return}if(CP.length===1){nmi.innerHTML=`<div class="nimg"><img src="${esc(CP[0])}" alt=""></div>`;return}
    nmi.innerHTML=`<div class="nmcar"><div class="nmframe">${CP.map((s,k)=>`<img src="${esc(s)}" alt="" class="${k===CI?'on':''}" loading="lazy">`).join('')}</div><button class="nmnav nmprev" aria-label="Назад">‹</button><button class="nmnav nmnext" aria-label="Вперёд">›</button><div class="nmdots">${CP.map((s,k)=>`<button class="${k===CI?'on':''}" data-d="${k}" aria-label="Фото ${k+1}"></button>`).join('')}</div></div>`};
  const car=k=>{CI=(k%CP.length+CP.length)%CP.length;drawCar()};
  nmi.addEventListener('click',e=>{if(e.target.closest('.nmnext'))return car(CI+1);if(e.target.closest('.nmprev'))return car(CI-1);const d=e.target.closest('[data-d]');if(d)car(+d.dataset.d)});
  const open=i=>{const n=NEWS[i];if(!n)return;CP=npics(n);CI=0;drawCar();document.getElementById('nmm').innerHTML=nmeta(n).replace(/^<div class="nmeta">|<\/div>$/g,'');
    document.getElementById('nmt').textContent=n.title||'';document.getElementById('nmtx').textContent=n.text||'';
    document.getElementById('nml').innerHTML=safeUrl(n.link)?`<a class="btn o" href="${esc(safeUrl(n.link))}">${/instagram\.com/.test(n.link)?'Открыть пост в Instagram':'Открыть ссылку'}</a>`:'';
    nm.classList.add('open');document.getElementById('nmx').focus()};
  const close=()=>nm.classList.remove('open');
  box.addEventListener('click',e=>{if(e.target.id==='nall'){NSHOW+=6;renderNews();return}const c=e.target.closest('[data-n]');if(c)open(+c.dataset.n)});
  document.getElementById('nmx').addEventListener('click',close);
  nm.addEventListener('click',e=>{if(e.target===nm)close()});
  addEventListener('keydown',e=>{if(e.key==='Escape')close();else if(nm.classList.contains('open')&&CP.length>1){if(e.key==='ArrowLeft')car(CI-1);else if(e.key==='ArrowRight')car(CI+1)}});
}

/* Контент из админки: content/*.json */
let WA='77472792271';
const applySettings=st=>{
  const ph=(st.phone||'').trim(),digits=ph.replace(/\D/g,'');
  if(ph){document.querySelectorAll('[data-phone]').forEach(e=>e.textContent=ph);document.querySelectorAll('a[href^="tel:"]').forEach(a=>a.href='tel:+'+digits)}
  const w=(st.whatsapp||'').replace(/\D/g,'');if(w){WA=w;document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a=>a.href='https://wa.me/'+w)}
  if(st.address)document.querySelectorAll('[data-addr]').forEach(e=>e.textContent=st.address);
  const S=[['WhatsApp',w?'https://wa.me/'+w:''],['Telegram',safeUrl(st.telegram)],['Instagram',safeUrl(st.instagram)],['Facebook',safeUrl(st.facebook)],['LinkedIn',safeUrl(st.linkedin)]];
  const h=S.map(([n,u])=>`<a href="${u?esc(u):'#'}" aria-label="${n}" title="${n}"${u?'':' data-soon'}><svg viewBox="0 0 24 24">${SICON[n]}</svg></a>`).join('');
  document.querySelectorAll('[data-soc]').forEach(el=>el.innerHTML=h);
};
const J=p=>fetch(p,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
const renderPartners=ps=>{const one=ps.map(p=>{const inner=p.logo?`<img src="${esc(p.logo)}" alt="${esc(p.name)}" loading="lazy">`:`<span>${esc(p.name)}</span>`;
    return safeUrl(p.link)?`<a class="plogo" href="${esc(safeUrl(p.link))}" title="${esc(p.name)}">${inner}</a>`:`<div class="plogo" title="${esc(p.name)}">${inner}</div>`}).join('');
  const t=document.getElementById('mtrack');t.innerHTML=one+one.replace(/<(a|div) class="plogo"/g,'<$1 aria-hidden="true" tabindex="-1" class="plogo"');
  t.style.setProperty('--mdur',Math.max(20,ps.length*6)+'s');document.getElementById('partners').hidden=!ps.length};
let EQ=[];
/* превью 160 px лежат в media/equipment/t/*.webp (python build-thumbs.py); нет превью — показываем оригинал */
const thumbOf=u=>String(u).replace(/^(.*\/)([^/]+)\.(jpe?g|png|webp)$/i,'$1t/$2.webp');
/* характеристики у всех машин идут в одном порядке, чтобы их было легко сравнивать; остальные — следом, как в файле */
const EQORD=['Шасси','Глубина бурения','Диаметр скважины','Способ бурения'],eqRank=r=>{const k=EQORD.indexOf((r.label||'').trim());return k<0?EQORD.length:k};
const renderEq=e=>{EQ=e;document.getElementById('eql').innerHTML=e.map((x,i)=>{const ph=(x.photos&&x.photos.length)?x.photos:(x.photo?[x.photo]:[]);const main=ph[0]||'';const thumbs=ph.length>1?`<div class="eqthumbs">${ph.map((u,k)=>`<button class="eqth" data-ei="${i}" data-pi="${k}" aria-label="Открыть фото ${k+1}: ${esc(x.name)}"><img src="${esc(thumbOf(u))}" data-full="${esc(u)}" alt="${esc(x.name)}" loading="lazy"></button>`).join('')}</div>`:'';return `<article class="eqc"><div class="eqp" data-ei="${i}" data-pi="0">${main?'':''}${main?`<img src="${esc(main)}" alt="${esc(x.name)}" loading="lazy">`:''}${x.example?'<span class="eqbadge">Пример</span>':''}${ph.length>1?`<span class="eqcount">${ph.length} фото</span>`:''}</div><div class="eqb"><h3>${esc(x.name)}</h3>${thumbs}${x.text?`<p>${esc(x.text)}</p>`:''}${(x.specs||[]).length?`<table class="eqt"><tbody>${[...x.specs].sort((a,b)=>eqRank(a)-eqRank(b)).map(r=>`<tr><td>${esc(r.label)}</td><td>${esc(r.value)}</td></tr>`).join('')}</tbody></table>`:''}<a class="btn o" href="#request">Заказать выезд</a></div></article>`}).join('')};
/* нет превью (не запускали build-thumbs.py после добавления фото) — показываем оригинал */
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.dataset.full&&!i.dataset.fb){i.dataset.fb='1';i.src=i.dataset.full}},true);
document.getElementById('eql').addEventListener('click',e=>{const t=e.target.closest('[data-ei]');if(!t)return;const x=EQ[+t.dataset.ei];if(!x)return;const list=(x.photos&&x.photos.length)?x.photos:(x.photo?[x.photo]:[]);if(list.length)openSet(list,+t.dataset.pi||0,x.name,true)});
const PERSON='<svg viewBox="0 0 100 100"><circle cx="50" cy="34" r="20"/><path d="M8 100c2-24 20-38 42-38s40 14 42 38z"/></svg>';
const soon=t=>`<p class="soon">${t}</p>`;
const renderTeam=t=>{document.querySelectorAll('[data-nav="team"]').forEach(a=>{a.hidden=!t.length}); /* пока людей нет, раздела в меню нет */
  if(!t.length){document.getElementById('teaml').innerHTML=soon('Информация о руководстве скоро появится.');return}
  document.getElementById('teaml').innerHTML=t.map(p=>`<article class="tm"><div class="tph">${p.photo?`<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy">`:PERSON}</div><div class="tb"><h3>${esc(p.name)}</h3><div class="trole">${esc(p.role)}</div>${p.text?`<p>${esc(p.text)}</p>`:''}</div></article>`).join('')};
{const LIC=['media/license/lic-1.webp','media/license/lic-2.webp','media/license/lic-3.webp'];
 /* первую страницу лицензии качаем заранее, когда блок появляется на экране: по нажатию она открывается сразу */
 {const lb=document.getElementById('license');if(lb&&window.IntersectionObserver){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();const im=new Image();im.decoding='async';im.src=LIC[0]}},{rootMargin:'300px'});io.observe(lb)}}
 const dv=document.getElementById('dv');document.body.appendChild(dv);const dvs=document.getElementById('dvs'),dvc=document.getElementById('dvc');let dvLast=null;
 const dvOpen=()=>{dvLast=document.activeElement;dvs.innerHTML=LIC.map((u,k)=>`<div class="dvp"><img src="${u}" alt="Лицензия, страница ${k+1}" width="1241" height="1754" draggable="false"${k?' loading="lazy" decoding="async"':''}></div>`).join('');dvs.scrollTop=0;dvc.textContent='Страница 1 из '+LIC.length;dv.classList.add('open');dv.setAttribute('aria-hidden','false');document.documentElement.style.overflow='hidden';dvs.focus({preventScroll:true})};
 const dvClose=()=>{if(!dv.classList.contains('open'))return;dv.classList.remove('open');dv.setAttribute('aria-hidden','true');document.documentElement.style.overflow='';setTimeout(()=>{if(!dv.classList.contains('open'))dvs.innerHTML=''},350);if(dvLast&&dvLast.focus)dvLast.focus({preventScroll:true})};
 const lo=document.getElementById('licopen');if(lo)lo.addEventListener('click',dvOpen);
 document.getElementById('dvx').addEventListener('click',dvClose);
 dvs.addEventListener('scroll',()=>{const h=dvs.querySelectorAll('.dvp');let cur=1;const mid=dvs.getBoundingClientRect().top+dvs.clientHeight*.4;h.forEach((n,k)=>{if(n.getBoundingClientRect().top<=mid)cur=k+1});dvc.textContent='Страница '+cur+' из '+h.length},{passive:true});
 dv.addEventListener('contextmenu',e=>e.preventDefault());dv.addEventListener('dragstart',e=>e.preventDefault());dv.addEventListener('copy',e=>e.preventDefault());dv.addEventListener('cut',e=>e.preventDefault());
 document.addEventListener('keydown',e=>{if(!dv.classList.contains('open'))return;if(e.key==='Escape'){e.stopImmediatePropagation();dvClose();return}if((e.ctrlKey||e.metaKey)&&/^[spcuax]$/i.test(e.key))e.preventDefault()},true);
 lb.classList.add('nodl');lbi.setAttribute('draggable','false');
 lb.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if((e.ctrlKey||e.metaKey)&&/^[spcua]$/i.test(e.key))e.preventDefault()});
 lbi.addEventListener('dragstart',e=>e.preventDefault());}
Promise.all([J('content/settings.json'),J('content/services.json'),J('content/gallery.json'),J('content/news.json'),J('content/team.json'),J('content/equipment.json'),J('content/partners.json')]).then(([st,sv,gl,nw,tm,eq,pt])=>{
  if(Array.isArray(pt))renderPartners(pt);
  if(Array.isArray(eq))renderEq(eq);
  if(Array.isArray(tm))renderTeam(tm);
  if(st)applySettings(st);
  if(Array.isArray(sv)){svc=sv;renderSvc()}
  if(Array.isArray(gl))gal=gl;
  if(Array.isArray(nw))renderNews(nw);
});

const menu=document.getElementById('menu'),nav=document.getElementById('nav');
menu.addEventListener('click',()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o)});
nav.addEventListener('click',e=>{if(e.target.tagName==='A'){nav.classList.remove('open');menu.setAttribute('aria-expanded',false)}});

document.getElementById('cards').addEventListener('click',e=>{const a=e.target.closest('a.more');if(!a)return;const o=[...sel.options].find(o=>o.text===a.dataset.svc);if(o)sel.value=o.value});

const form=document.getElementById('form'),err=document.getElementById('err'),ok=document.getElementById('ok');
form.addEventListener('submit',e=>{
  e.preventDefault();
  const n=document.getElementById('f-name').value.trim(),p=document.getElementById('f-phone').value.trim(),msg=document.getElementById('f-msg').value.trim();
  if(!n||p.replace(/\D/g,'').length<10){err.textContent='Укажите имя и телефон (не менее 10 цифр).';return}
  err.textContent='';
  if(window.BGCab)BGCab.submitRequest({name:n,phone:p,service:sel.value,message:msg});
  const text=`Здравствуйте! Заявка с сайта.\nИмя: ${n}\nТелефон: ${p}\nУслуга: ${sel.value}`+(msg?`\nОбъект и задача: ${msg}`:'');
  ok.innerHTML=`<b>Спасибо, ${esc(n)}!</b> Нажмите кнопку — сообщение с заявкой уже составлено.<div class="act"><a class="btn wa" href="https://wa.me/${WA}?text=${encodeURIComponent(text)}">Отправить в WhatsApp</a><a class="btn o" href="tel:+77472792271">Позвонить</a></div>`;
  ok.classList.add('show');
});
document.getElementById('yr').textContent='© '+new Date().getFullYear()+' Bayanaul Geology. Все права защищены.';

}

/* защита от случайного копирования картинки лицензии (раньше inline-обработчик, он запрещён политикой CSP) */
(function(){const b=document.getElementById('licopen');if(b)b.addEventListener('contextmenu',e=>e.preventDefault())})();

/* Вошли в аккаунт — сверху нет полосы с контактами и соцсетями на всех разделах сайта; вышли — полоса снова на месте. */
(function(){
  const authed=()=>{try{
    const d=localStorage.getItem('bg_demo_user');if(d&&d!=='null')return true;
    for(const st of [localStorage,sessionStorage])for(let i=0;i<st.length;i++){const k=st.key(i);if(/^sb-.+-auth-token$/.test(k)&&st.getItem(k))return true}
  }catch(e){}return false};
  const sync=()=>document.documentElement.classList.toggle('in-auth',authed());
  window.bgSyncAuth=sync;sync();addEventListener('storage',sync);
})();

/* футер: видео бригады грузится, когда футер рядом, и стоит на паузе, пока его не видно; без видео остаётся рисунок */
{const f=document.querySelector('.fart');
if(f&&'IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!(navigator.connection&&navigator.connection.saveData)){
  let v=null;
  new IntersectionObserver(es=>{const on=es[es.length-1].isIntersecting;
    if(on&&!v){v=document.createElement('video');v.muted=true;v.loop=true;v.autoplay=true;v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
      v.addEventListener('playing',()=>v.classList.add('on'),{once:true});
      v.src=matchMedia('(max-width:760px)').matches?'media/futer-video-m.mp4':'media/futer-video.mp4';f.appendChild(v)}
    else if(v){if(on){const p=v.play();if(p)p.catch(()=>{})}else v.pause()}
  },{rootMargin:'200px'}).observe(f)}}

try{if(localStorage.getItem('bg_dark')==='1')document.documentElement.classList.add('cab-dark')}catch(e){}
