/* ===== Раздел «Объекты»: карта работ с видео =====
   Данные: content/objects.json → points[]. У точки: name, coords ("49.806, 73.085" — широта, долгота, как копирует Google/2ГИС),
   work (вид работ), date (ГГГГ-ММ или ГГГГ-ММ-ДД, необязательно), place (необязательно), text (необязательно), media[] (video/image).
   Фото и обложки видео берутся из превью media/<папка>/t/ (160 px) и m/ (640 px, только для jpg/png: WebP уже лёгкий), их делает build-thumbs.py; нет превью — показывается оригинал.
   Область считается сама по координатам. Близкие точки сливаются в кружок с числом (кластер), клик — приближение. */
(()=>{
const root=document.getElementById('wk');if(!root)return;
const $=s=>root.querySelector(s);
const cssq=s=>String(s).replace(/["\\]/g,'\\$&');
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const PHONE=matchMedia('(max-width:860px)');const isPhone=()=>PHONE.matches;
const NS='http://www.w3.org/2000/svg';
/* широта/долгота → координаты карты content/kzmap.json (подобрано по 21 городу, ошибка < 2 px) */
const CX=[-1105.499856,24.336497,-1.208831,0.000566,0.01179,0.001636],CY=[1168.157652,0.43605,0.054035,-0.002782,-0.38247,-0.001667];
const proj=(la,lo)=>{const v=[1,lo,la,lo*lo,la*la,lo*la];let x=0,y=0;for(let i=0;i<6;i++){x+=CX[i]*v[i];y+=CY[i]*v[i]}return[x,y]};
/* координаты: «49.6357, 72.8296» или как в свойствах фото / Google: 49°38'08.41"N 72°49'46.42"E */
const parseCoords=s=>{s=String(s||'');let a,b;
  const dms=[...s.matchAll(/(\d+(?:[.,]\d+)?)\s*°\s*(?:(\d+(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:["″”]|'')\s*)?/g)];
  if(dms.length>=2){const v=dms.slice(0,2).map(m=>+m[1].replace(',','.')+(m[2]?+m[2].replace(',','.')/60:0)+(m[3]?+m[3].replace(',','.')/3600:0));[a,b]=v}
  else{const m=s.match(/-?\d+(?:[.,]\d+)?/g);if(!m||m.length<2)return null;a=+m[0].replace(',','.');b=+m[1].replace(',','.')}
  return(a>35&&a<60&&b>45&&b<90)?[a,b]:(b>35&&b<60&&a>45&&a<90)?[b,a]:null};
/* виды работ: короткое имя для фильтра определяем по тексту */
const KINDS=[['igi','ИГИ',/инженерно-геолог|изыскан/i],['water','Скважины на воду',/бурени|скважин/i],['hydro','Гидрогеология',/гидрогеол/i],['geo','Геодезия',/геодез|топограф|съёмк|съемк/i],['tpi','Разведка ТПИ',/разведк|тпи|полезных/i]];
const kindOf=w=>{for(const k of KINDS)if(k[2].test(w||''))return k[0];return'other'};
const MON=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const fdate=d=>{const m=/^(\d{4})(?:-(\d{1,2}))?/.exec(d||'');return m?(m[2]?MON[+m[2]-1]+' ':'')+m[1]:''};
const pl=(n,f)=>{n=Math.abs(n)%100;const a=n%10;return n>10&&n<20?f[2]:a>1&&a<5?f[1]:a===1?f[0]:f[2]};
/* превью: media/objects/x.jpg → media/objects/t/x.webp (маленькое) или m/x.webp (среднее); нет файла — браузер берёт оригинал */
const VAR=(s,k)=>{if(k==='m'&&/\.webp$/i.test(s||''))return s;const m=/^(.*\/)([^\/]+)\.(?:jpe?g|png|webp)$/i.exec(s||'');return!m||/\/[tm]\/$/.test(m[1])||/^(?:https?:|data:)/.test(s)?s:m[1]+k+'/'+m[2]+'.webp'};
const IMG=(s,k,a)=>`<img src="${E(VAR(s,k))}" data-o="${E(s)}" ${a||'alt=""'} loading="lazy" decoding="async">`;
addEventListener('error',e=>{const i=e.target;if(i&&i.tagName==='IMG'&&i.dataset.o&&i.getAttribute('src')!==i.dataset.o)i.src=i.dataset.o},true);
const PAGE=24;
const PLAY='<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 1l7 4-7 4z" fill="currentColor"/></svg>';

let MAP,ALL=[],F=[],REG={};const S={q:'',k:null,vid:false,rid:null,sel:null,n:PAGE};
const view={s:1,tx:0,ty:0};
const mapw=$('#wkMap'),svg=$('#kzmap'),mks=$('#wkMk'),list=$('#wkList');
let vp,regEls={};

const start=async()=>{
  const small=matchMedia('(max-width:700px), (pointer:coarse) and (max-width:1000px)').matches;
  let OBJ;try{[MAP,OBJ]=await Promise.all([fetch(small?'content/kzmap-sm.json':'content/kzmap.json').then(r=>r.json()),fetch('content/objects.json').then(r=>r.json())])}catch(e){return}
  vp=document.createElementNS(NS,'g');svg.appendChild(vp);
  MAP.regions.forEach(r=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',r.d);p.setAttribute('class','rg');p.dataset.id=r.id;const t=document.createElementNS(NS,'title');t.textContent=r.name;p.appendChild(t);vp.appendChild(p);regEls[r.id]=p;REG[r.id]=r.name});
  const regAt=(x,y)=>{for(const id in regEls){try{if(regEls[id].isPointInFill(new DOMPoint(x,y)))return id}catch(e){}}return null};
  ALL=(OBJ.points||[]).map((p,i)=>{
    const c=parseCoords(p.coords);let x=p.x,y=p.y;if(c)[x,y]=proj(c[0],c[1]);
    if(!(isFinite(x)&&isFinite(y)))return null;
    const rid=p.rid||regAt(x,y)||'';const media=(p.media||[]).filter(m=>m&&m.src);
    return{id:p.id||'o'+i,name:p.name||'Объект',work:p.work||'',kind:kindOf(p.work),place:p.place||'',text:p.text||'',date:p.date||'',coords:c,x,y,rid,region:REG[rid]||p.region||'',media,hasV:media.some(m=>m.type==='video')};
  }).filter(Boolean);
  apply();setView(base());
  addEventListener('resize',()=>{if(!vw.classList.contains('open'))setView(base())});
};
const sorted=a=>a.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.hasV-a.hasV)||a.name.localeCompare(b.name,'ru'));
// Цифры над картой: рисуем один раз и считаем от 0 до значения, когда блок попадает на экран
let statsDone=false;
function stats(n,nv,nr){if(statsDone)return;statsDone=true;const box=document.getElementById('wkStats');
  box.innerHTML=`<div><b data-n="${n}">${n}</b>${pl(n,['объект','объекта','объектов'])}</div>${nv?`<div><b data-n="${nv}">${nv}</b>видео</div>`:''}<div><b data-n="${nr}">${nr}</b>${pl(nr,['регион','региона','регионов'])}</div>`;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const bs=[...box.querySelectorAll('b[data-n]')];bs.forEach(b=>{b.style.minWidth=b.offsetWidth+'px';b.textContent='0'});
  const run=()=>{const t0=performance.now(),D=1100;const f=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);bs.forEach(b=>b.textContent=Math.round(+b.dataset.n*e));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
  const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();run()}},{threshold:.6});io.observe(box)}
function apply(){
  S.n=PAGE;
  const q=S.q.trim().toLowerCase();
  F=sorted(ALL.filter(o=>(!S.k||o.kind===S.k)&&(!S.vid||o.hasV)&&(!S.rid||o.rid===S.rid)&&(!q||(o.name+' '+o.region+' '+o.work+' '+o.place).toLowerCase().includes(q))));
  const regs=new Set(ALL.map(o=>o.rid).filter(Boolean)),fr=new Set(F.map(o=>o.rid));
  const nv=ALL.filter(o=>o.hasV).length;
  stats(ALL.length,nv,regs.size);
  for(const id in regEls){regEls[id].classList.toggle('act',fr.has(id));regEls[id].classList.toggle('on',id===S.rid)}
  renderList();crumb();draw();reel();
}
let qt=0;$('#wkQ').addEventListener('input',e=>{S.q=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{closePop();apply()},150)});
const cover=o=>{const v=o.media.find(m=>m.type==='video');if(v&&v.poster)return v.poster;const i=o.media.find(m=>m.type!=='video');return i?i.src:''};
const badge=o=>{const v=o.media.filter(m=>m.type==='video').length,f=o.media.length-v;return v?`<span class="pl">${PLAY}${v>1?v+' видео':'видео'}</span>`:f?`<span class="ph">${f} фото</span>`:''};
const card=o=>{const c=cover(o);return`<button type="button" class="wk-card${S.sel===o.id?' sel':''}" data-id="${E(o.id)}"><span class="th">${c?IMG(c,'t'):'<i>фото скоро</i>'}${badge(o)}</span><span class="cb"><b>${E(o.name)}</b><span class="r">${E(o.region)}${o.place?' · '+E(o.place):''}</span><span class="w">${E(o.work)}</span>${o.date?`<span class="y">${fdate(o.date)}</span>`:''}</span></button>`};
function renderList(){
  const n=F.length;$('#wkCnt').textContent=n+' '+pl(n,['объект','объекта','объектов']);$('#wkSegN').textContent=n;
  list.innerHTML=n?F.slice(0,S.n).map(card).join('')+(n>S.n?`<button type="button" class="wk-more">Показать ещё ${Math.min(PAGE,n-S.n)} из ${n-S.n}</button>`:''):'<p class="wk-empty">Ничего не нашли. Попробуйте убрать фильтры.</p>';
}
list.addEventListener('click',e=>{if(e.target.closest('.wk-more')){const t=list.scrollTop;S.n+=PAGE;renderList();list.scrollTop=t;return}const b=e.target.closest('.wk-card');if(!b)return;const o=ALL.find(x=>x.id===b.dataset.id);if(!o)return;if(isPhone())setV('map');focusObj(o)});
list.addEventListener('mouseover',e=>{const b=e.target.closest('.wk-card');mks.querySelectorAll('.hl').forEach(m=>m.classList.remove('hl'));if(b){const m=mks.querySelector(`[data-ids~="${cssq(b.dataset.id)}"]`);if(m)m.classList.add('hl')}});
list.addEventListener('mouseleave',()=>mks.querySelectorAll('.hl').forEach(m=>m.classList.remove('hl')));
function crumb(){const c=$('#wkCrumb');c.innerHTML=S.rid?`<button type="button" class="wk-chip on">${E(REG[S.rid])} <span aria-hidden="true">✕</span><span class="vh">— показать все области</span></button>`:'';const b=c.firstChild;if(b)b.onclick=()=>{S.rid=null;closePop();apply();flyTo(base())}}

/* ---- камера карты ---- */
let BC=null;
function base(){const W=mapw.clientWidth,H=mapw.clientHeight,k=W+'x'+H+(isPhone()?'p':'')+ALL.length;if(BC&&BC.k===k)return BC.v;const v=base0(W,H);if(W&&H)BC={k,v};return v}
function base0(W,H){if(!W||!H)return{s:1,tx:0,ty:0,W,H};
  /* телефон: только области с объектами, крупнее */
  let x0=0,y0=0,x1=MAP.W,y1=MAP.H;
  if(isPhone()&&ALL.length){const act=Object.keys(regEls).filter(id=>ALL.some(o=>o.rid===id));if(act.length){x0=y0=1e9;x1=y1=-1e9;act.forEach(id=>{const b=regEls[id].getBBox();x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);x1=Math.max(x1,b.x+b.width);y1=Math.max(y1,b.y+b.height)})}}
  const s=Math.min(W/(x1-x0),H/(y1-y0))*.94;return{s,tx:W/2-(x0+x1)/2*s,ty:H/2-(y0+y1)/2*s,W,H}}
const minS=()=>Math.min(base().s,Math.min(mapw.clientWidth/MAP.W,mapw.clientHeight/MAP.H)*.94);
const clampS=s=>Math.max(minS(),Math.min(base().s*30,s));
let dq=0;const drawSoon=()=>{if(!dq)dq=requestAnimationFrame(()=>{dq=0;draw()})};
/* defer: при перетаскивании и колесе точки пересчитываются один раз за кадр, а не на каждое событие мыши */
function setView(v,defer){if(!vp)return;view.s=v.s;view.tx=v.tx;view.ty=v.ty;vp.setAttribute('transform',`translate(${view.tx} ${view.ty}) scale(${view.s})`);defer?drawSoon():draw()}
let anim=0;
function flyTo(t,ms=450){cancelAnimationFrame(anim);if(RM.matches){setView(t);return}const f={...view},t0=performance.now();
  const step=n=>{let k=Math.min(1,(n-t0)/ms);k=1-Math.pow(1-k,3);setView({s:f.s+(t.s-f.s)*k,tx:f.tx+(t.tx-f.tx)*k,ty:f.ty+(t.ty-f.ty)*k});if(k<1)anim=requestAnimationFrame(step)};anim=requestAnimationFrame(step)}
function zoomAt(cx,cy,f,an){const s=clampS(view.s*f),k=s/view.s,t={s,tx:cx-(cx-view.tx)*k,ty:cy-(cy-view.ty)*k};an?flyTo(t,260):setView(t,true)}
function fitBox(x0,y0,x1,y1,pad=70,mul=8){const b=base();const w=Math.max(x1-x0,8),h=Math.max(y1-y0,8);let s=Math.min((b.W-pad*2)/w,(b.H-pad*2)/h);s=Math.min(clampS(s),b.s*mul);return{s,tx:b.W/2-(x0+x1)/2*s,ty:b.H/2-(y0+y1)/2*s}}
const bbox=a=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;a.forEach(o=>{x0=Math.min(x0,o.x);y0=Math.min(y0,o.y);x1=Math.max(x1,o.x);y1=Math.max(y1,o.y)});return[x0,y0,x1,y1]};
$('#wkZin').onclick=()=>zoomAt(mapw.clientWidth/2,mapw.clientHeight/2,1.8,true);
$('#wkZout').onclick=()=>zoomAt(mapw.clientWidth/2,mapw.clientHeight/2,1/1.8,true);
$('#wkZrs').onclick=()=>{S.rid=null;closePop();apply();flyTo(base())};
mapw.addEventListener('wheel',e=>{e.preventDefault();const r=mapw.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*.0022),false)},{passive:false});
/* перетаскивание и щипок двумя пальцами */
const pts=new Map();let pan=null,moved=0;
const snap=()=>({...view,p:new Map([...pts].map(([k,v])=>[k,{...v}]))});
mapw.addEventListener('pointerdown',e=>{if(e.target.closest('.mk,.wk-pop,.wk-zoom,.wk-crumb'))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{mapw.setPointerCapture(e.pointerId)}catch(_){}moved=0;pan=snap();mapw.classList.add('drag')});
mapw.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!pan)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const r=mapw.getBoundingClientRect(),a=[...pts.values()],a0=[...pan.p.values()];
  if(a.length>=2&&a0.length>=2){const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),d0=Math.hypot(a0[0].x-a0[1].x,a0[0].y-a0[1].y)||1,s=clampS(pan.s*d/d0),k=s/pan.s;
    const c0x=(a0[0].x+a0[1].x)/2-r.left,c0y=(a0[0].y+a0[1].y)/2-r.top,cx=(a[0].x+a[1].x)/2-r.left,cy=(a[0].y+a[1].y)/2-r.top;setView({s,tx:cx-(c0x-pan.tx)*k,ty:cy-(c0y-pan.ty)*k},true);moved=99}
  else{const dx=a[0].x-a0[0].x,dy=a[0].y-a0[0].y;moved=Math.max(moved,Math.hypot(dx,dy));if(moved>4)setView({s:pan.s,tx:pan.tx+dx,ty:pan.ty+dy},true)}});
const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);mapw.classList.remove('drag');
  if(pts.size===0){if(moved<5&&pan&&e.type==='pointerup'){const g=document.elementFromPoint(e.clientX,e.clientY);const reg=g&&g.closest&&g.closest('#kzmap .rg');if(reg)pickReg(reg.dataset.id);else closePop()}pan=null}else pan=snap()};
mapw.addEventListener('pointerup',up);mapw.addEventListener('pointercancel',up);
function pickReg(id){if(!ALL.some(o=>o.rid===id)){closePop();return}S.rid=S.rid===id?null:id;closePop();apply();if(S.rid){const b=regEls[id].getBBox();flyTo(fitBox(b.x,b.y,b.x+b.width,b.y+b.height,40,5))}else flyTo(base())}

/* ---- точки и кластеры (в пикселях экрана) ---- */
let CL=[];
function draw(){
  if(!MAP)return;const R=isPhone()?40:46,W=mapw.clientWidth,H=mapw.clientHeight;
  const scr=F.map(o=>({o,x:o.x*view.s+view.tx,y:o.y*view.s+view.ty})).sort((a,b)=>(b.o.hasV-a.o.hasV)||(a.o.id<b.o.id?-1:1));
  const used=new Set();CL=[];
  /* точки раскладываются по клеткам R×R: соседей ищем только в 9 клетках, а не перебором всех (с сотнями объектов карта не тормозит) */
  const grid=new Map();scr.forEach((p,i)=>{p.i=i;p.gx=Math.floor(p.x/R);p.gy=Math.floor(p.y/R);const k=p.gx+','+p.gy;const a=grid.get(k);a?a.push(p):grid.set(k,[p])});
  const sp=scr.find(p=>p.o.id===S.sel);if(sp){used.add(sp.o.id);CL.push({x:sp.x,y:sp.y,m:[sp.o]})}
  for(const p of scr){if(used.has(p.o.id))continue;const m=[p];used.add(p.o.id);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const a=grid.get((p.gx+dx)+','+(p.gy+dy));if(a)for(const q of a)if(!used.has(q.o.id)&&Math.hypot(q.x-p.x,q.y-p.y)<R){m.push(q);used.add(q.o.id)}}
    m.sort((a,b)=>a.i-b.i);
    CL.push({x:m.reduce((a,q)=>a+q.x,0)/m.length,y:m.reduce((a,q)=>a+q.y,0)/m.length,m:m.map(q=>q.o)})}
  /* подпись у точки — только если название не повторяется: одинаковые «Разведочное бурение» ничего не говорят */
  const lbl=!isPhone()&&view.s>base().s*2.2,cnt={};ALL.forEach(o=>cnt[o.name]=(cnt[o.name]||0)+1);let h='';
  CL.forEach((c,i)=>{if(c.x<-40||c.y<-40||c.x>W+40||c.y>H+40)return;const ids=E(c.m.map(o=>o.id).join(' ')),pos=`left:${c.x.toFixed(1)}px;top:${c.y.toFixed(1)}px`;
    if(c.m.length===1){const o=c.m[0];h+=`<button type="button" class="mk one${o.hasV?' v':''}${S.sel===o.id?' sel':''}" style="${pos}" data-c="${i}" data-ids="${ids}" aria-label="${E(o.name+(o.work?', '+o.work:''))}">${o.hasV?PLAY:''}</button>`+(lbl&&cnt[o.name]===1?`<span class="mkl" style="left:${(c.x+(o.hasV?10:4)).toFixed(1)}px;top:${c.y.toFixed(1)}px">${E(o.name)}</span>`:'')}
    else{const sz=Math.round(Math.min(56,28+Math.sqrt(c.m.length)*5));h+=`<button type="button" class="mk cl${c.m.some(o=>o.id===S.sel)?' sel':''}" style="${pos};width:${sz}px;height:${sz}px" data-c="${i}" data-ids="${ids}" aria-label="${c.m.length} ${pl(c.m.length,['объект','объекта','объектов'])}: приблизить">${c.m.length}</button>`}});
  mks.innerHTML=h;placePop();
}
mks.addEventListener('click',e=>{const b=e.target.closest('.mk');if(!b)return;const c=CL[+b.dataset.c];if(!c)return;
  if(c.m.length===1){openPop(c.m[0]);return}
  const [x0,y0,x1,y1]=bbox(c.m);const spread=Math.max(x1-x0,y1-y0)*view.s;
  if(view.s>=base().s*29||spread<6){openGroup(c);return}
  const t=fitBox(x0,y0,x1,y1,90,30);if(t.s<=view.s*1.05){openGroup(c);return}flyTo(t)});
mks.addEventListener('mouseover',e=>{const b=e.target.closest('.mk');list.querySelectorAll('.hl').forEach(c=>c.classList.remove('hl'));if(b&&!isPhone())b.dataset.ids.split(' ').forEach(id=>{const c=list.querySelector(`[data-id="${cssq(id)}"]`);if(c)c.classList.add('hl')})});

/* ---- карточка объекта на карте ---- */
let pop=null,popAt=null;
function closePop(){if(pop){pop.remove();pop=null;popAt=null}if(S.sel){S.sel=null;list.querySelectorAll('.wk-card.sel').forEach(c=>c.classList.remove('sel'));draw()}}
function openPop(o){closePop();S.sel=o.id;const c=cover(o),v=o.media.find(m=>m.type==='video');
  pop=document.createElement('div');pop.className='wk-pop';popAt=o;
  pop.innerHTML=`<button type="button" class="x" aria-label="Закрыть">✕</button><div class="pi">${c?IMG(c,'m'):''}${v?`<button type="button" class="play go" aria-label="Смотреть видео">${PLAY}</button>`:''}</div><div class="pb"><h3>${E(o.name)}</h3><div class="r">${E(o.region)}${o.place?' · '+E(o.place):''}${o.date?' · '+fdate(o.date):''}</div><div class="w">${E(o.work)}</div>${o.media.length?`<button type="button" class="wk-btn go">${v?PLAY+'Смотреть видео':'Смотреть фото · '+o.media.length}</button>`:'<div class="r">Фото и видео скоро добавим</div>'}</div>`;
  if(!c)pop.classList.add('noimg');
  mapw.appendChild(pop);pop.querySelector('.x').onclick=e=>{e.stopPropagation();closePop()};
  pop.querySelectorAll('.go').forEach(b=>b.onclick=()=>openViewer(o));
  draw();const ix=F.indexOf(o);if(ix>=S.n){S.n=ix+1;renderList()}list.querySelectorAll('.wk-card').forEach(c=>c.classList.toggle('sel',c.dataset.id===o.id));
  const lc=list.querySelector(`[data-id="${cssq(o.id)}"]`);if(lc&&!isPhone()){const lr=list.getBoundingClientRect(),cr=lc.getBoundingClientRect();if(cr.top<lr.top||cr.bottom>lr.bottom)list.scrollTo({top:list.scrollTop+cr.top-lr.top-list.clientHeight/3,behavior:RM.matches?'auto':'smooth'})}
}
function openGroup(c){closePop();pop=document.createElement('div');pop.className='wk-pop g';popAt={x:c.m[0].x,y:c.m[0].y};
  pop.innerHTML=`<button type="button" class="x lt" aria-label="Закрыть">✕</button><div class="gh">${E(place(c.m))} · ${c.m.length} ${pl(c.m.length,['объект','объекта','объектов'])}</div><div class="gl">${c.m.map(card).join('')}</div>`;
  mapw.appendChild(pop);pop.querySelector('.x').onclick=()=>closePop();pop.querySelector('.gl').onclick=e=>{const b=e.target.closest('.wk-card');if(!b)return;const o=ALL.find(o=>o.id===b.dataset.id);if(o.hasV)openViewer(o);else openPop(o)};placePop()}
// Общее название места группы: «Павлодар» из «Павлодар, север» и «Павлодар, юг», иначе область
const place=m=>{const n=new Set(m.map(o=>o.name.split(',')[0].trim()));return n.size===1?[...n][0]:new Set(m.map(o=>o.region)).size===1?m[0].region:'Объекты рядом'};
function placePop(){if(!pop||!popAt||isPhone()){if(pop){pop.style.left='';pop.style.top=''}return}const x=popAt.x*view.s+view.tx,y=popAt.y*view.s+view.ty,W=mapw.clientWidth,H=mapw.clientHeight,ph=pop.offsetHeight||300;
  let l=x+22,t=y-ph/2;if(l+270>W-12)l=x-292;t=Math.max(12,Math.min(H-ph-12,t));pop.style.left=l+'px';pop.style.top=t+'px'}
function focusObj(o){const b=base();let md=1e9;F.forEach(x=>{if(x!==o){const d=Math.hypot(x.x-o.x,x.y-o.y);if(d>.01)md=Math.min(md,d)}});
  const s=clampS(Math.max(view.s,b.s*4,((isPhone()?40:46)+14)/md));
  flyTo({s,tx:mapw.clientWidth/2-o.x*s-(isPhone()?0:120),ty:mapw.clientHeight*(isPhone()?.32:.5)-o.y*s});setTimeout(()=>openPop(o),RM.matches?0:470)}

/* ---- лента видео ---- */
const reelSec=document.getElementById('wkReel'),strip=document.getElementById('wkStrip');
const RQ=()=>sorted(ALL.filter(o=>o.hasV)).slice(0,16);
function reel(){if(!reelSec)return;const v=RQ();reelSec.classList.toggle('none',!v.length);
  strip.innerHTML=v.map(o=>`<button type="button" class="wk-rc" data-id="${E(o.id)}"><span class="im">${cover(o)?IMG(cover(o),'m'):''}<span class="du">${PLAY}</span><span class="tx"><b>${E(o.name)}</b><span>${E(o.work)}${o.date?' · '+fdate(o.date).replace(/^\S+ /,''):''}</span></span></span></button>`).join('')}
if(strip)strip.addEventListener('click',e=>{const b=e.target.closest('.wk-rc');if(b)openViewer(ALL.find(x=>x.id===b.dataset.id),RQ())});

/* ---- просмотр: вертикальное видео как сторис ---- */
const vw=document.getElementById('wv');let Q=[],qi=0,mi=0,last=null;
const V=s=>vw.querySelector(s);
function openViewer(o,queue){if(!o)return;last=document.activeElement;Q=(queue||F).filter(x=>x.media.length);qi=Q.indexOf(o);if(qi<0){Q=[o];qi=0}mi=Math.max(0,o.media.findIndex(m=>m.type==='video'));
  vw.classList.add('open');vw.setAttribute('aria-hidden','false');document.documentElement.style.overflow='hidden';show();V('.wv-x').focus({preventScroll:true,focusVisible:false})}
function closeViewer(){if(!vw.classList.contains('open'))return;clearTimeout(T);vw.classList.remove('open');vw.setAttribute('aria-hidden','true');document.documentElement.style.overflow='';const v=V('video');if(v)v.pause();V('#wvMedia').innerHTML='';if(last&&last.focus)last.focus({preventScroll:true})}
const coordTxt=o=>o.coords?o.coords[0].toFixed(4)+'° с. ш., '+o.coords[1].toFixed(4)+'° в. д.':'';
/* мини-карта: рисуем только области, попадающие в окно (контуры всех областей — сотни КБ, их нельзя вставлять при каждом листании) */
const RB={};const rbox=id=>RB[id]||(RB[id]=(()=>{try{const b=regEls[id].getBBox();return b.width?b:null}catch(e){return null}})());
function mini(o){const s=.75,w=340/s,h=150/s,x0=o.x-w/2,y0=o.y-h/2;return`<svg viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${MAP.regions.filter(r=>{const b=rbox(r.id);return!b||(b.x<x0+w&&b.x+b.width>x0&&b.y<y0+h&&b.y+b.height>y0)}).map(r=>`<path class="${r.id===o.rid?'a':''}" d="${r.d}"/>`).join('')}<circle cx="${o.x}" cy="${o.y}" r="5"/></svg>`}
let T=0;const PH=5000;// фото листаются сами через 5 с, видео — по окончании
const autoM=()=>{const o=Q[qi];if(!vw.classList.contains('open')||o.media.length<2)return;mi=(mi+1)%o.media.length;show()};
function show(){clearTimeout(T);const o=Q[qi],m=o.media[mi],many=o.media.length>1;
  V('#wvCount').textContent=Q.length>1?(qi+1)+' / '+Q.length:'';
  V('#wvProg').innerHTML=o.media.length?o.media.map((_,i)=>`<i data-pi="${i}" title="${i+1} из ${o.media.length}"><b style="width:${i<mi?100:0}%"></b></i>`).join(''):'';
  const md=V('#wvMedia');
  if(m.type==='video'){md.innerHTML=`<video src="${E(m.src)}"${m.poster?` poster="${E(VAR(m.poster,'m'))}"`:''} autoplay muted playsinline${many?'':' loop'} preload="metadata"></video><button type="button" class="wv-snd" aria-label="Включить звук">🔇</button>`;
    const v=md.querySelector('video'),pr=V('#wvProg').children[mi],bar=pr&&pr.firstChild,sb=md.querySelector('.wv-snd');
    const p=v.play();if(p&&p.catch)p.catch(()=>{});if(many)v.onended=autoM;
    v.ontimeupdate=()=>{if(bar&&v.duration)bar.style.width=(v.currentTime/v.duration*100)+'%'};v.onclick=()=>v.paused?v.play():v.pause();
    sb.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    sb.onclick=e=>{e.stopPropagation();v.muted=!v.muted;sb.setAttribute('aria-label',v.muted?'Включить звук':'Выключить звук');sb.innerHTML=v.muted?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'}}
  else{md.innerHTML=`<img src="${E(m.src)}" alt="${E(o.name)}">`;const b=V('#wvProg').children[mi];if(b){const w=b.firstChild;if(many&&!RM.matches){w.style.transition='width '+PH+'ms linear';requestAnimationFrame(()=>requestAnimationFrame(()=>w.style.width='100%'));T=setTimeout(autoM,PH)}else w.style.width='100%'}}
  const th=o.media.length>1?`<div class="wv-more" data-own>${o.media.map((x,i)=>`<button type="button" data-mi="${i}" class="${i===mi?'cur':''}${x.type==='video'?' v':''}" aria-label="${x.type==='video'?'Видео':'Фото'} ${i+1}">${IMG(x.poster||x.src,'t')}</button>`).join('')}</div>`:'';
  const near=sorted(ALL.filter(x=>x.rid===o.rid&&x.id!==o.id&&x.media.length)).slice(0,6);
  const info=`<div class="r">${E(o.region)}${o.date?' · '+fdate(o.date):''}</div><h2>${E(o.name)}</h2><div class="w">${E(o.work)}${o.place?' · '+E(o.place):''}</div>`;
  V('#wvSide').innerHTML=info+th+(o.text?`<p class="d">${E(o.text)}</p>`:'')+(o.coords?`<div class="c">${coordTxt(o)}</div>`:'')+`<div class="mini">${mini(o)}</div><div class="act"><button type="button" class="wk-btn lt" data-map>Показать на карте</button><a class="wk-btn dk" href="#request">Заявка на похожий объект</a></div>`+(near.length?`<div class="r nh">Ещё в этой области</div><div class="wv-more" data-near>${near.map(x=>`<button type="button" data-id="${E(x.id)}" aria-label="${E(x.name)}">${IMG(cover(x),'t')}</button>`).join('')}</div>`:'');
  V('#wvInfo').innerHTML=info+(o.coords?`<div class="c">${coordTxt(o)}</div>`:'')+`<div class="act"><button type="button" class="wk-btn lt" data-map>На карте</button><a class="wk-btn dk" href="#request">Заявка на похожий</a></div>`;
}
const nextM=d=>{const o=Q[qi];if(d>0&&mi<o.media.length-1){mi++;show();return}if(d<0&&mi>0){mi--;show();return}nextO(d)};
const nextO=d=>{if(Q.length<2)return;qi=(qi+d+Q.length)%Q.length;const o=Q[qi];mi=Math.max(0,o.media.findIndex(m=>m.type==='video'));show()};
vw.addEventListener('click',e=>{
  if(e.target===vw||e.target.closest('.wv-x')){closeViewer();return}
  if(e.target.closest('.wv-prev')){nextO(-1);return}if(e.target.closest('.wv-next')){nextO(1);return}
  if(e.target.closest('[data-map]')){const o=Q[qi];closeViewer();if(isPhone())setV('map');root.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'start'});setTimeout(()=>focusObj(o),350);return}
  if(e.target.closest('a[href="#request"]')){closeViewer();return}
  const pi=e.target.closest('#wvProg [data-pi]');if(pi){mi=+pi.dataset.pi;show();return}
  const t=e.target.closest('[data-own] button');if(t){mi=+t.dataset.mi;show();return}
  const n=e.target.closest('[data-near] button');if(n){const x=ALL.find(z=>z.id===n.dataset.id);let k=Q.indexOf(x);if(k<0){Q.splice(qi+1,0,x);k=qi+1}qi=k;mi=Math.max(0,x.media.findIndex(m=>m.type==='video'));show()}
});
document.addEventListener('keydown',e=>{if(!vw.classList.contains('open'))return;if(e.key==='Escape'){e.stopImmediatePropagation();closeViewer()}else if(e.key==='ArrowRight')nextO(1);else if(e.key==='ArrowLeft')nextO(-1);else if(e.key==='ArrowDown'){e.preventDefault();nextM(1)}else if(e.key==='ArrowUp'){e.preventDefault();nextM(-1)}},true);
/* телефон: свайп вверх/вниз — следующий/предыдущий объект, тап по краям — фото внутри объекта */
let ts=null;const stage=V('.wv-stage');
stage.addEventListener('touchstart',e=>{ts={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
stage.addEventListener('touchend',e=>{if(!ts)return;const t=e.changedTouches[0],dx=t.clientX-ts.x,dy=t.clientY-ts.y;ts=null;
  if(Math.abs(dy)>50&&Math.abs(dy)>Math.abs(dx))nextO(dy<0?1:-1);else if(Math.abs(dx)>50)nextM(dx<0?1:-1);
  else if(Math.abs(dx)<10&&Math.abs(dy)<10&&!e.target.closest('button,a')){const w=stage.clientWidth;if(t.clientX<w*.25)nextM(-1);else if(t.clientX>w*.75)nextM(1)}},{passive:true});

/* ---- телефон: «Карта / Список» ---- */
function setV(v){root.dataset.v=v;$('#wkSegMap').setAttribute('aria-pressed',v==='map');$('#wkSegList').setAttribute('aria-pressed',v==='list');if(v==='map')requestAnimationFrame(()=>setView(view.s<minS()+.0001||!vp?base():view))}
$('#wkSegMap').onclick=()=>setV('map');$('#wkSegList').onclick=()=>setV('list');
PHONE.addEventListener&&PHONE.addEventListener('change',()=>{closePop();setView(base())});
/* шапка липкая: панель фильтров на телефоне встаёт под неё */
const hd=document.querySelector('body>header');const hh=()=>root.style.setProperty('--wk-top',(hd?hd.offsetHeight:0)+'px');hh();addEventListener('resize',hh);

/* карта не нужна, пока раздел скрыт или далеко: грузим, когда он показался */
const go=()=>{if(go.done)return;go.done=1;start()};
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go()}},{rootMargin:'700px'});io.observe(root)}else go();
/* раздел мог быть скрыт (другая страница) — пересчитать камеру, когда он стал видимым */
if('ResizeObserver' in window){let w0=0;const ro=new ResizeObserver(()=>{const w=mapw.clientWidth;if(w&&w!==w0&&MAP){w0=w;closePop();setView(base())}});ro.observe(mapw)}
window.__works={focus:n=>{const o=ALL.find(x=>x.name===n);if(o)focusObj(o)},open:n=>openViewer(n?ALL.find(x=>x.id===n||x.name===n):ALL.find(x=>x.media.length)),setV,all:()=>ALL};
})();
