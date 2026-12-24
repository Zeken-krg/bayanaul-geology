import { readFileSync } from 'node:fs';
// Сквозная проверка: нажать КАЖДУЮ кнопку публичной страницы и убедиться, что нет ошибок JS,
// плюс безопасность ссылок, приходящих из content/*.json (редактируются через CMS).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, stopServer, waitFor } from './harness.mjs';
after(stopServer);

const click = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
const key = (w, el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const json = (w, o) => new w.Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
// jsdom не умеет проигрывать видео — подставляем заглушки, чтобы не путать это с ошибками сайта
const noMedia = (w) => { w.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; w.HTMLMediaElement.prototype.pause = function () {}; };
const mockContent = (map) => (w) => {
  const real = w.fetch;
  w.fetch = async (u, o) => { const k = String(u).split('?')[0]; return k in map ? new Response(JSON.stringify(map[k]), { headers: { 'Content-Type': 'application/json' } }) : real(u, o); };
};

test('кнопки главной: каждая кнопка и интерактивная точка нажимается без ошибок JS', async () => {
  const p = await openPage({ beforeParse: noMedia }); const { d, w } = p;
  await waitFor(() => d.querySelectorAll('#cards .card').length > 0 && d.querySelectorAll('#wkList .wk-card').length > 0, { msg: 'контент и объекты' });
  await p.settle(200);
  w.confirm = () => true; w.alert = () => {};
  let n = 0;
  // 1. все <button> страницы (в т.ч. созданные скриптами)
  for (const b of d.querySelectorAll('button')) { if (b.disabled || b.closest('[hidden]')) continue; click(b); n++; await p.settle(5); }
  // 2. все точки и области карты (мышь + клавиатура)
  for (const el of d.querySelectorAll('#kzmap .rg, #wkMk .mk, #wkList .wk-card')) { click(el); key(w, el, 'Enter'); key(w, el, ' '); n++; await p.settle(5); }
  // 3. клавиши Escape / стрелки при открытых окнах
  for (const k of ['ArrowRight', 'ArrowLeft', 'Escape']) key(w, d.body, k);
  // 4. все внутренние ссылки-якоря (меню, «Заказать услугу»)
  for (const a of d.querySelectorAll('a[href^="#"]')) { click(a); n++; await p.settle(3); }
  assert.ok(n > 25, 'нажато элементов: ' + n);
  assert.deepEqual(p.errors, []);
  p.close();
});

test('объекты: карточка открывает объект на карте, «Смотреть» — просмотр; стрелки листают объекты по кругу, ✕ и Escape закрывают', async () => {
  const p = await openPage({ beforeParse: noMedia }); const { d, w } = p;
  await waitFor(() => d.querySelectorAll('#wkList .wk-card').length > 0, { msg: 'объекты' });
  const O = JSON.parse(readFileSync(new URL('../../content/objects.json', import.meta.url), 'utf8'));
  const withMedia = O.points.filter((q) => (q.media || []).length);
  const card = [...d.querySelectorAll('#wkList .wk-card')].find((c) => c.querySelector('img'));
  assert.ok(card, 'есть карточка с фото');
  click(card); await p.settle(700);
  const pop = d.querySelector('.wk-pop'); assert.ok(pop, 'карточка на карте открылась');
  click(pop.querySelector('.go')); await p.settle(30);
  const wv = d.getElementById('wv');
  assert.ok(wv.classList.contains('open'), 'просмотр открылся');
  assert.equal(d.documentElement.style.overflow, 'hidden');
  const cnt = () => d.getElementById('wvCount').textContent;
  if (withMedia.length > 1) {
    const first = cnt(); click(wv.querySelector('.wv-next')); assert.notEqual(cnt(), first, '› переключает объект');
    click(wv.querySelector('.wv-prev')); assert.equal(cnt(), first, '‹ возвращает');
    click(wv.querySelector('.wv-prev')); assert.match(cnt(), new RegExp('^' + withMedia.length + ' / ' + withMedia.length), 'назад с первого — на последний');
  }
  click(wv.querySelector('.wv-x')); assert.ok(!wv.classList.contains('open'));
  click(pop.isConnected ? pop.querySelector('.go') : card); await p.settle(700);
  const go = d.querySelector('.wk-pop .go'); if (go) click(go); await p.settle(30);
  assert.ok(wv.classList.contains('open')); key(w, d.body, 'Escape'); assert.ok(!wv.classList.contains('open'), 'Escape закрывает');
  assert.equal(d.documentElement.style.overflow, '', 'прокрутка страницы возвращена после закрытия');
});

test('новости: «Показать ещё» подгружает порции, карточка открывает окно, ✕/фон/Escape закрывают, листание фото по кругу', async () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, tag: 'Т', title: 'Новость ' + i, text: 'Текст ' + i, images: i === 11 ? ['media/logo-mark.png', 'media/logo-mark.png', 'media/logo-mark.png'] : [], link: '' }));
  const p = await openPage({ hash: 'news', beforeParse: mockContent({ 'content/news.json': items }) }); const { d, w } = p;
  await waitFor(() => d.querySelector('#newsl .nfeat'), { msg: 'новости' });
  const shown = () => d.querySelectorAll('#newsl [data-n]').length;
  assert.equal(shown(), 4); click(d.getElementById('nall')); assert.equal(shown(), 10); click(d.getElementById('nall')); assert.equal(shown(), 12);
  assert.equal(d.getElementById('nall'), null, 'кнопка исчезает, когда показано всё');
  click(d.querySelector('#newsl .nfeat')); // самая свежая (12-я) — с тремя фото
  const nm = d.getElementById('nm'); assert.ok(nm.classList.contains('open'));
  const on = () => [...d.querySelectorAll('#nmi .nmframe img')].findIndex((x) => x.classList.contains('on'));
  assert.equal(on(), 0); click(d.querySelector('.nmprev')); assert.equal(on(), 2, 'назад с первого — на последнее'); click(d.querySelector('.nmnext')); assert.equal(on(), 0);
  click(d.querySelectorAll('.nmdots button')[1]); assert.equal(on(), 1);
  key(w, d.body, 'Escape'); assert.ok(!nm.classList.contains('open'));
  click(d.querySelector('#newsl .ncard')); click(nm); assert.ok(!nm.classList.contains('open'), 'клик по фону закрывает');
  click(d.querySelector('#newsl .ncard')); click(d.getElementById('nmx')); assert.ok(!nm.classList.contains('open'));
  assert.deepEqual(p.errors, []);
  p.close();
});

test('лайтбокс оборудования: открытие, листание по кругу, закрытие', async () => {
  const eq = [{ name: 'Буровая', photo: 'media/logo-mark.png', photos: ['media/logo-mark.png', 'media/logo-mark.png'], text: 'т', specs: [{ label: 'a', value: 'b' }] }];
  const p = await openPage({ hash: 'equipment', beforeParse: mockContent({ 'content/equipment.json': eq}) }); const { d, w } = p;
  await waitFor(() => d.querySelector('#eql .eqp'), { msg: 'оборудование' });
  const lb = d.getElementById('lb');
  click(d.querySelector('#eql .eqp')); assert.ok(lb.classList.contains('open'));
  click(d.getElementById('lbnext')); click(d.getElementById('lbnext')); click(d.getElementById('lbprev'));
  click(d.querySelector('#lbthumbs .lbth')); key(w, d.body, 'ArrowRight');
  click(d.getElementById('lbx')); assert.ok(!lb.classList.contains('open'));
  click(d.querySelector('#eql .eqth')); assert.ok(lb.classList.contains('open')); key(w, d.body, 'Escape'); assert.ok(!lb.classList.contains('open'));
  assert.deepEqual(p.errors, []);
  p.close();
});

test('лицензия: кнопка открывает просмотрщик, ✕ и Escape закрывают, Ctrl+S/P/C заблокированы', async () => {
  const p = await openPage({ hash: 'license' }); const { d, w } = p;
  const dv = d.getElementById('dv'), lo = d.getElementById('licopen');
  click(lo); assert.ok(dv.classList.contains('open')); assert.equal(d.querySelectorAll('#dvs .dvp').length, 3);
  const ev = new w.KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true }); d.dispatchEvent(ev); assert.equal(ev.defaultPrevented, true);
  click(d.getElementById('dvx')); assert.ok(!dv.classList.contains('open'));
  click(lo); key(w, d.body, 'Escape'); assert.ok(!dv.classList.contains('open'));
  assert.deepEqual(p.errors, []);
  p.close();
});

test('бургер-меню: открывается, пункт меню его закрывает', async () => {
  const p = await openPage(); const { d } = p;
  const menu = d.getElementById('menu'), nav = d.getElementById('nav');
  click(menu); assert.equal(menu.getAttribute('aria-expanded'), 'true'); assert.ok(nav.classList.contains('open'));
  click(nav.querySelector('a')); assert.equal(menu.getAttribute('aria-expanded'), 'false'); assert.ok(!nav.classList.contains('open'));
  p.close();
});

test('«Заказать эту услугу» подставляет услугу в форму заявки', async () => {
  const p = await openPage(); const { d } = p;
  await waitFor(() => d.querySelectorAll('#cards .more').length > 1, { msg: 'карточки' });
  const a = d.querySelectorAll('#cards .more')[1]; click(a);
  assert.equal(d.getElementById('f-svc').selectedOptions[0].text, a.dataset.svc);
  p.close();
});

// ---------- безопасность ссылок из CMS ----------
const BAD = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'vbscript:msgbox(1)'];
const hrefs = (d, sel) => [...d.querySelectorAll(sel)].map((a) => (a.getAttribute('href') || '').trim().toLowerCase());
const dangerous = (h) => /^(javascript|data|vbscript):/.test(h.replace(/[\u0000- ]/g, ''));

test('безопасность: ссылка новости не может быть javascript:/data: (href попадает на кнопку в окне новости)', async () => {
  const items = BAD.map((l, i) => ({ date: '2026-01-0' + (i + 1), title: 'N' + i, text: 't', images: [], link: l }));
  const p = await openPage({ hash: 'news', beforeParse: mockContent({ 'content/news.json': items }) }); const { d } = p;
  await waitFor(() => d.querySelector('#newsl [data-n]'), { msg: 'новости' });
  const bad = [];
  for (const c of d.querySelectorAll('#newsl [data-n]')) { click(c); bad.push(...hrefs(d, '#nml a').filter(dangerous)); }
  assert.deepEqual(bad, []);
  p.close();
});

test('безопасность: ссылки партнёров не могут быть javascript:/data:', async () => {
  const ps = BAD.map((l, i) => ({ name: 'P' + i, logo: '', link: l }));
  const p = await openPage({ beforeParse: mockContent({ 'content/partners.json': ps }) }); const { d } = p;
  await waitFor(() => d.querySelector('#mtrack .plogo'), { msg: 'партнёры' });
  assert.deepEqual(hrefs(d, '#mtrack a').filter(dangerous), []);
  p.close();
});

test('безопасность: ссылки соцсетей из settings.json не могут быть javascript:/data:', async () => {
  const st = { phone: '+7 747 279 22 71', whatsapp: '77472792271', telegram: BAD[0], instagram: BAD[1], facebook: BAD[3], linkedin: BAD[4] };
  const p = await openPage({ beforeParse: mockContent({ 'content/settings.json': st }) }); const { d } = p;
  await waitFor(() => d.querySelector('[data-soc] a'), { msg: 'соцсети' });
  assert.deepEqual(hrefs(d, '[data-soc] a').filter(dangerous), []);
  p.close();
});

test('безопасность: ссылки на картинки/видео из CMS не ломают атрибуты (кавычка в пути)', async () => {
  const evil = 'x" onerror="window.__xss=1';
  const eq = [{ name: 'E', photo: evil, photos: [evil, evil], text: '' }];
  const tm = [{ name: 'T', role: 'r', photo: evil }];
  const p = await openPage({ hash: 'equipment', beforeParse: mockContent({ 'content/equipment.json': eq, 'content/team.json': tm }) }); const { d, w } = p;
  await waitFor(() => d.querySelector('#eql img'), { msg: 'оборудование' }); await p.settle(100);
  assert.equal(d.querySelectorAll('img[onerror]').length, 0); assert.equal(w.__xss, undefined);
  p.close();
});

test('безопасность: все внешние ссылки открываются без утечки window.opener (rel=noopener у target=_blank)', async () => {
  const p = await openPage(); const { d } = p;
  await waitFor(() => d.querySelectorAll('#cards .card').length > 0);
  for (const a of d.querySelectorAll('a[target=_blank]')) assert.match(a.rel, /noopener/, a.href);
  p.close();
});

test('просмотр фото техники: колесо и перетаскивание листают, перетаскивание не закрывает', async () => {
  const p = await openPage({ hash: 'equipment' });
  const { d, w } = p;
  await waitFor(() => d.querySelector('#eql .eqp'), { msg: 'карточки техники' });
  click(d.querySelector('#eql .eqp'));
  const lb = d.getElementById('lb'), img = d.getElementById('lbi');
  const fire = (el, t, x) => el.dispatchEvent(new w.MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: 100 }));
  const wheel = new w.WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 100 });
  assert.match(img.src, /zil-1/);
  lb.dispatchEvent(wheel);
  assert.ok(wheel.defaultPrevented, 'страница под просмотром не прокручивается');
  assert.match(img.src, /zil-2/);
  fire(img, 'pointerdown', 300); fire(img, 'pointermove', 200); fire(img, 'pointerup', 200); fire(lb, 'click', 200);
  assert.match(img.src, /zil-3/);
  assert.ok(lb.classList.contains('open'), 'после перетаскивания просмотр открыт');
  fire(img, 'pointerdown', 200); fire(img, 'pointermove', 300); fire(img, 'pointerup', 300); fire(lb, 'click', 300);
  assert.match(img.src, /zil-2/);
  fire(lb, 'pointerdown', 10); fire(lb, 'pointerup', 10); fire(lb, 'click', 10);
  assert.ok(!lb.classList.contains('open'), 'нажатие на фон закрывает');
  assert.equal(d.documentElement.style.overflow, '');
  assert.deepEqual(p.errors, []);
  p.close();
});
