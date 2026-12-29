/* 3D на главной: блок земли на первом экране и показ работ в «Услугах».
   Сама сцена в js/scene3d.js, она и three.js качаются, только когда блок рядом с экраном.
   Пока сцена не готова (или 3D недоступно), на её месте готовая картинка media/3d/*.webp. */
{
const X=6.5,Z=-.9; /* устье скважины на правой грани блока */
/* шаги показа: t заголовок, d пояснение, s состояние сцены (js/scene3d.js, ZERO), tags подписи на блоке */
const STEPS={
geo:[
 {t:'Бурим скважины на участке',d:'Там, где встанет здание, проходим несколько скважин.',s:{car:1,a:.6,b:.52,c:.45},tags:[{t:'Скважина',p:[2.2,-4,5]}]},
 {t:'Отбираем образцы грунта',d:'Поднимаем керн из каждого слоя и отправляем в лабораторию.',s:{car:1,a:.6,b:.52,c:.45,core:1,az:.8,y:-1.5,r:40},tags:[{t:'Образцы грунта',p:[9.6,2.3,-2.8]}]},
 {t:'Измеряем уровень подземных вод',d:'От него зависит, какой нужен фундамент и защита от воды.',s:{car:1,a:.6,b:.52,c:.45,lvl:1,water:1,az:.84},tags:[{t:'Уровень воды',p:[X,-1.5,3.6]}]},
 {t:'Даём рекомендации по фундаменту',d:'В отчёте видно, на какой слой можно опереть здание.',s:{house:1,piles:1,az:.78,r:33,y:-1},tags:[{t:'Прочный слой',p:[5.5,-3.9,5]}]}],
water:[
 {t:'Находим водоносный слой',d:'Определяем, на какой глубине в породе есть вода.',s:{car:1,water:1,az:.86,el:.22},tags:[{t:'Водоносный слой',p:[X,-2.6,3]}]},
 {t:'Бурим скважину',d:'Проходим до водоносного слоя.',s:{car:1,water:1,a:.43,az:.9,el:.22,r:31},tags:[{t:'Скважина',p:[X,-1,1.6]}]},
 {t:'Ставим трубы и фильтр',d:'Труба держит стенки, фильтр пропускает воду без песка.',s:{water:1,a:.43,pipe:1,az:.98,el:.2,r:30,y:-1.8},tags:[{t:'Фильтр',p:[X,-3.5,Z]}]},
 {t:'Откачиваем и считаем дебит',d:'Смотрим, сколько воды даёт скважина и как падает уровень.',s:{water:1,a:.43,pipe:1,pump:1,lvl:1,cone:1,az:.98,el:.2,r:30,y:-1.7},tags:[{t:'Уровень при откачке',p:[X,-1,2.6]}]},
 {t:'Подводим воду к дому',d:'Берём пробу воды и советуем, как обустроить скважину.',s:{water:1,a:.43,pipe:1,home:1,az:.76,el:.36,r:31,y:-1.6},tags:[{t:'Вода в доме',p:[2.7,2.4,2.9]}]}],
ore:[
 {t:'Намечаем сетку скважин',d:'Расставляем точки бурения так, чтобы проверить всю площадь.',s:{flags:1,car:1,el:.5,az:.68},tags:[{t:'Точки бурения',p:[-.4,1.6,3.2]}]},
 {t:'Бурим разведочные скважины',d:'Идём глубоко, до коренных пород.',s:{flags:1,car:1,a:.86,az:.9,el:.18,y:-2},tags:[{t:'Рудная жила',p:[X,-5.7,1.9]}]},
 {t:'Поднимаем и описываем керн',d:'Отмечаем рудный интервал и берём из него пробы.',s:{car:1,a:.86,core:1,oreCore:1,ore:1,az:.8,el:.18,y:-1.9,r:40},tags:[{t:'Рудный интервал',p:[9.6,-6.3,-2.8]}]},
 {t:'Считаем запасы',d:'По всем скважинам строим модель рудного тела.',s:{glass:1,body:1,lid:1.5,az:.66,el:.24,r:36,y:-2},tags:[{t:'Рудное тело',p:[-1.5,-2.5,1]}]}],
survey:[
 {t:'Ставим прибор и вешки',d:'Тахеометр стоит на точке с известными координатами.',s:{st:1,el:.4,r:31,y:-1.5},tags:[{t:'Тахеометр',p:[4.3,3.6,1.7]}]},
 {t:'Снимаем местность',d:'Прибор измеряет расстояние и высоту до каждой точки.',s:{st:1,rays:1,cloud:1,el:.5,r:32,y:-1.2}},
 {t:'Строим топографический план',d:'По точкам проводим линии одинаковой высоты.',s:{topo:1,el:.95,az:.5,r:34,y:-.4},tags:[{t:'Горизонтали',p:[1.2,2.9,-2]}]},
 {t:'Выносим оси здания',d:'Переносим проект на землю: строители видят точные границы.',s:{topo:.35,axes:1,el:.42,r:31,y:-1.5},tags:[{t:'Оси здания',p:[4.25,2.9,2.65]}]}]};
/* первый экран: сначала то же, что на картинке, потом бур идёт вниз до гранита */
const HERO={az:.74,el:.34,r:34,y:-1.1,car:1},corner=[X,0,-5],HTAGS=[['Почва',-.35],['Суглинок',-1.35],['Песок с водой',-2.55],['Выветрелый гранит',-3.85],['Гранит',-5.9]].map(([t,y],l)=>({t,l,p:[corner[0],y,corner[2]]}));

/* показ узнаём по названию услуги, поэтому в админке их можно переставлять и дополнять */
const kind=t=>/гидро|вод/i.test(t)?'water':/развед|ископ/i.test(t)?'ore':/геодез|топограф|съ[её]мк/i.test(t)?'survey':/геолог|грунт/i.test(t)?'geo':'';

const calm=!!window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,save=!!(navigator.connection&&navigator.connection.saveData),IO='IntersectionObserver' in window;
/* 0 — 3D нет; 1 — есть, но рисует процессор: только неподвижные кадры; 2 — обычная видеокарта */
let gl;const power=()=>{if(gl!==undefined)return gl;if(!window.WebGL2RenderingContext)return gl=0;const t=o=>{try{const x=document.createElement('canvas').getContext('webgl2',o);if(!x)return false;const l=x.getExtension('WEBGL_lose_context');if(l)l.loseContext();return true}catch(e){return false}};return gl=t({failIfMajorPerformanceCaveat:true})?2:t({})?1:0};
/* box: картинка, холст и место для подписей; после загрузки сцены box получает класс live */
const mount=async(box,o)=>{
  const c=box.querySelector('canvas'),L=box.querySelector('.v3t');let els=[];
  const {start}=await import('./scene3d.js?v=a165c28f');
  const api=start(c,(P,ready)=>{L.classList.toggle('in',ready);P.forEach((l,i)=>{const e=els[i];if(!e)return;const w=e.offsetWidth;e.style.transform=`translate(${o.side?l.x:Math.max(0,Math.min(l.x-w/2,c.clientWidth-w))}px,${Math.max(16,l.y)}px) translateY(-50%)`})},o);
  c.addEventListener('webglcontextlost',()=>box.classList.remove('live'));
  const tags=s=>{L.replaceChildren();els=(s.tags||[]).map((t,i)=>{const e=document.createElement('span');e.textContent=t.t;e.style.animationDelay=i*.09+'s';L.append(e);return e})};
  return{set(s){tags(s);api.set(s)},show(s,ch){tags(s);return api.show(s,ch)},open:api.open,live(){requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.add('live')))}}};
/* позвать fn один раз, когда el рядом с экраном и страница уже загружена */
const near=(el,fn)=>{if(!IO)return;const go=()=>{const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();('requestIdleCallback' in window?requestIdleCallback:setTimeout)(fn)}},{rootMargin:'300px'});io.observe(el)};document.readyState==='complete'?go():addEventListener('load',go,{once:true})};

/* ---------- первый экран ---------- */
const hv=document.getElementById('hero3d');
if(hv&&!save)near(hv,async()=>{if(power()<2)return;
  try{const v=await mount(hv,{fit:1.34,still:calm,side:true});
    v.set({s:{...HERO,a:.3}});v.live();
    if(calm)return v.set({s:{...HERO,a:.3},tags:HTAGS});
    setTimeout(()=>v.show({s:{...HERO,a:.8},tags:HTAGS}),500);
    /* при прокрутке вниз слои расходятся */
    const f=()=>{const h=hv.getBoundingClientRect();v.open(Math.min(.6,Math.max(0,(70-h.top)/h.height*1.5-.12)))};addEventListener('scroll',f,{passive:true});f();
  }catch(e){console.error(e)}});

/* ---------- услуги ---------- */
const list=document.getElementById('cards'),sv=document.getElementById('svc3d'),pic=sv.querySelector('img'),TIME=5200;
let api=null,loading=null,si=-1,sj=0,play=!calm&&!save,seen=false,t0=0,left=0;
const steps=()=>{const c=list.children[si];return(c&&STEPS[c.dataset.kind])||null};
/* разметка шагов для карточки услуги; вызывает js/app.js */
const markup=t=>{const k=STEPS[kind(t)];return k?`<ol class="svst">${k.map((s,j)=>`<li><button type="button" data-j="${j}"><b>${s.t}</b><span>${s.d}</span><i></i></button></li>`).join('')}</ol>`:''};
const paint=()=>{[...list.children].forEach((c,i)=>{c.classList.toggle('on',i===si);c.querySelector('.svh').setAttribute('aria-expanded',i===si)});
  const c=list.children[si];if(!c)return;
  c.querySelectorAll('.svst button').forEach((b,j)=>{j===sj?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current');b.lastChild.style.transform=''});
  const p=c.querySelector('.svp');if(p)p.textContent=play?'Пауза':'Смотреть по порядку'};
const go=(i,j,change)=>{si=i;sj=j;paint();const k=steps();if(!k)return;
  if(!api)pic.src=`media/3d/svc-${list.children[si].dataset.kind}.webp`;
  const end=api?api.show(k[j],change):0;t0=performance.now()+Math.max(0,end-2)*1000;left=0};
const load=()=>loading||(loading=(async()=>{const p=power();if(!p)return;
  try{const v=await mount(sv,{still:calm||p<2,onGrab:()=>{play=false;paint()}});api=v;const k=steps();if(k){v.set(k[sj]);t0=performance.now()}v.live();sv.parentElement.classList.add('is3d')}catch(e){console.error(e)}})());
list.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;load();
  if(b.classList.contains('svh')){const i=[...list.children].indexOf(b.closest('.card')),y=b.getBoundingClientRect().top;if(i===si)return;
    play=!calm;go(i,0,true);
    /* телефон: прошлая услуга над ней закрылась, строка сместилась; держим её под пальцем и подводим под блок */
    const V=sv.getBoundingClientRect(),B=b.getBoundingClientRect();if(!V.height||B.left>V.right||V.left>B.right)return;
    scrollBy({top:B.top-y,behavior:'instant'});
    const top=parseFloat(getComputedStyle(sv).top)+V.height+8;scrollBy({top:b.getBoundingClientRect().top-top,behavior:calm?'instant':'smooth'})}
  else if(b.dataset.j){play=false;go(si,+b.dataset.j)}
  else if(b.classList.contains('svp')){play=!play;const n=steps().length,end=sj===n-1;if(play)go(si,end?0:sj);else paint()}});
const tick=t=>{requestAnimationFrame(tick);if(!play||!seen||!api||document.hidden){if(t0)t0+=t-(left||t);left=t;return}left=t;
  const k=steps();if(!k)return;const p=Math.min(1,Math.max(0,(t-t0)/TIME)),bar=list.children[si].querySelector('[aria-current] i');if(bar)bar.style.transform=`scaleX(${p})`;
  if(p>=1){if(sj<k.length-1)go(si,sj+1);else{play=false;paint()}}};
let on=false;
window.BG3D={kind,markup,ready(){if(!list.children.length)return;go(0,0);if(!IO||on)return;on=true;if(!save)near(sv,load);new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting},{threshold:.4}).observe(sv);requestAnimationFrame(tick)}};
}
