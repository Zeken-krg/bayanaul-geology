/* Интерактивный 3D-блок грунта на главном экране: слои почвы Казахстана (степной
   каштаново-чернозёмный профиль) с рельефной поверхностью, разрез-«окно» на одной
   грани — видно, как бур медленно идёт вниз к воде и как потом течёт струя, бурильная
   вышка, 2 машины (УАЗ), фигурки людей, которые ходят по площадке (не выходя за её
   край). Крутится мышью/пальцем (OrbitControls), в покое медленно вращается сам.
   Если WebGL недоступен — остаётся туманный CSS-фон (.hbg). */
/* собственная сборка только нужных классов Three.js + OrbitControls (Rollup + tree-shaking),
   вместо полного three.module.min.js — экономит ~140 КБ на главной (см. docs/three-bundle.md) */
import * as THREE from './vendor/three/three-bundle.min.js';
import { OrbitControls } from './vendor/three/three-bundle.min.js';

/* ---------- уровни качества ----------
   high — компьютер: тени, блики, антиалиасинг, текстуры 768, до 60 к/с
   low  — телефон/слабое устройство: без теней и бликов, текстуры 512, ~30 к/с
   off  — совсем слабое устройство или экономия трафика: 3D не грузим, остаётся CSS-фон
   Отладка: ?tier=high|low|off в адресе; ?perf показывает FPS, треугольники и уровень.
   Подробнее (и как подключить детальную модель): docs/hero3d-quality.md */
const QUALITY = {
  high: { antialias: true,  pixelRatio: 2,   shadows: true,  env: true,  tex: 768, fps: 60 },
  low:  { antialias: false, pixelRatio: 1.5, shadows: false, env: false, tex: 512, fps: 30 },
};
// Детальная модель (GLB) для каждого уровня. null = используется процедурная сцена ниже.
// Пример: { high: 'media/models/hero-high.glb', low: 'media/models/hero-low.glb' }
const MODELS = { high: null, low: null };

function detectTier() {
  const forced = new URLSearchParams(location.search).get('tier');
  if (forced === 'high' || forced === 'low' || forced === 'off') return forced;
  const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  const conn = navigator.connection;
  const weak = !!(conn && conn.saveData) || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2;
  const desktopClass = mm('(min-width: 821px) and (pointer: fine)');
  if (desktopClass) return weak ? 'low' : 'high';
  return weak ? 'off' : 'low';
}

function boot() {
  const host = document.querySelector('.hframe');
  if (!host) return;

  let gl = null;
  try {
    const test = document.createElement('canvas');
    gl = test.getContext('webgl2') || test.getContext('webgl');
  } catch (e) { gl = null; }
  if (!gl) return; // нет WebGL — остаётся CSS-градиент

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // тени и окружение для бликов (металл штанги, блеск воды) — только на компьютере:
  // на телефоне эта сцена и так на пределе (см. docs), не добавляем ей веса
  const TIER = detectTier();
  if (TIER === 'off') return; // остаётся лёгкий CSS-фон
  const Q = QUALITY[TIER];
  const showPerf = new URLSearchParams(location.search).has('perf');

  const mount = document.createElement('div');
  mount.className = 'h3d';
  mount.setAttribute('aria-hidden', 'true');
  const hbox = host.querySelector('.hbox');
  host.insertBefore(mount, hbox || null);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: Q.antialias, alpha: true, powerPreference: 'low-power' });
  } catch (e) { mount.remove(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (Q.shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(3.55, 2.85, 4.55);

  // мягкое окружение (комната Three.js, процедурная — без скачивания HDRI) даёт
  // настоящие блики на металле штанги/долота и глянец на воде вместо плоского
  // цвета; на телефоне пропускаем — лишняя нагрузка ради детали, которая там
  // всё равно мелкая
  if (Q.env) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }

  // размер canvas-текстур: рисуем в «логических» 1024×1024, а хранится меньше —
  // 768 на компьютере и 512 на телефоне (вчетверо меньше пикселей) через ctx.scale
  const TEX = Q.tex, TK = TEX / 1024;

  scene.add(new THREE.AmbientLight(0xfff2e6, 0.78));
  const sun = new THREE.DirectionalLight(0xffe6c4, 1.05);
  sun.position.set(4, 6, 3);
  if (Q.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 12;
    sun.shadow.camera.left = -1.6; sun.shadow.camera.right = 1.6;
    sun.shadow.camera.top = 2; sun.shadow.camera.bottom = -2;
    sun.shadow.bias = -0.0018;
  }
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xe31e24, 0.4);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  const group = new THREE.Group();
  // «чуть меньше», чтобы вышка/флаг/лужа не обрезались рамкой на любой ширине экрана
  group.scale.setScalar(0.84);
  scene.add(group);

  /* ---------- почва Казахстана: каштаново-чернозёмный степной профиль ---------- */
  // сверху вниз: гумусовый горизонт → переходный → лёссовый с известковыми
  // вкраплениями («белоглазка») → песчано-суглинистый → водоносный гравий → вода
  const KZ_BANDS = [
    [0, 90, '#463821'],      // гумусовый горизонт (каштановая/чернозёмная почва)
    [90, 260, '#7c6138'],    // переходный горизонт (менее гумусирован)
    [260, 460, '#c9ab72'],   // лёссовый горизонт с карбонатными вкраплениями
    [460, 660, '#b2976a'],   // песчано-суглинистый горизонт
    [660, 860, '#7c7466'],   // суглинок/глина (водоупор)
    [860, 930, '#5e6f78'],   // водоносный гравийный слой
    [930, 1024, '#2d7aa8'],  // вода
  ];

  // реальные фото-текстуры (Poly Haven, CC0) поверх цветных горизонтов — убирают
  // «нарисованный» плоский вид, сохраняя при этом узнаваемый цвет каждого слоя
  const photo = { dirt: null, pebble: null, grass: null, metal: null };
  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  function drawPhotoTile(ctx, img, x0, y0, w, h, alpha, blend) {
    if (!img) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    ctx.globalAlpha = alpha; ctx.globalCompositeOperation = blend || 'multiply';
    const tile = 340; // размер плитки повтора — крупнее не даёт мыльного растяжения
    for (let y = y0 - tile; y < y0 + h + tile; y += tile) {
      for (let x = 0; x < SZ_W(ctx); x += tile) ctx.drawImage(img, x, y, tile, tile);
    }
    ctx.restore();
  }
  function SZ_W() { return 1024; }

  function drawBands(ctx, SZ, clean) {
    KZ_BANDS.forEach(([y0, y1, col]) => { ctx.fillStyle = col; ctx.fillRect(0, y0, SZ, y1 - y0); });
    // фактура настоящего грунта/гравия поверх цвета каждого горизонта (мультиплай —
    // цвет слоя сохраняется, но появляется реальное фото-зерно вместо рисованных точек)
    KZ_BANDS.forEach(([y0, y1], i) => {
      if (i === KZ_BANDS.length - 1) return; // вода — без фактуры грунта
      const isGravel = i === KZ_BANDS.length - 2;
      drawPhotoTile(ctx, isGravel ? photo.pebble : photo.dirt, 0, y0, SZ, y1 - y0, isGravel ? 0.6 : 0.5);
    });
    // неровные, но мягкие границы слоёв (меньше «рваности», чем раньше — чище стиль)
    ctx.strokeStyle = clean ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.16)';
    ctx.lineWidth = 4;
    [90, 260, 460, 660, 860].forEach((y, i) => {
      ctx.beginPath();
      for (let x = 0; x <= SZ; x += 16) {
        const jitter = Math.sin(x * 0.02 + i) * 6 + Math.sin(x * 0.07 + i * 3) * 3;
        ctx.lineTo(x, y + jitter);
      }
      ctx.stroke();
    });
    // известковые вкрапления («белоглазка») в лёссовом горизонте
    ctx.fillStyle = 'rgba(245,238,220,.75)';
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * SZ, y = 270 + Math.random() * 170;
      ctx.beginPath(); ctx.arc(x, y, 1.4 + Math.random() * 2.2, 0, 7); ctx.fill();
    }
    // лёгкая зернистость — заметно тише, чем раньше, под более чистый стиль
    const grainCount = clean ? 500 : 900;
    for (let i = 0; i < grainCount; i++) {
      const x = Math.random() * SZ, y = Math.random() * SZ;
      const a = Math.random() * 0.1;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.6})`;
      ctx.fillRect(x, y, 1 + Math.random(), 1 + Math.random());
    }
    // мелкая рябь у кромки воды
    ctx.fillStyle = 'rgba(214,236,250,.8)';
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(80 + Math.random() * 860, 965 + Math.random() * 40, 2.6, 0, 7); ctx.fill(); }
  }

  function paintSide(ctx, SZ) {
    drawBands(ctx, SZ, false);
    // тень от скважины по центру грани
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.fillRect(SZ / 2 - 24, 0, 48, SZ);
  }
  function sideTexture() {
    const SZ = 1024;
    const c = document.createElement('canvas'); c.width = TEX; c.height = TEX;
    const ctx = c.getContext('2d'); ctx.scale(TK, TK);
    paintSide(ctx, SZ);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return { tex, repaint: () => { paintSide(ctx, SZ); tex.needsUpdate = true; } };
  }

  // грань-«окно»: аккуратная панель-разрез, показывающая, как идёт бурение
  function paintCutaway(ctx, SZ) {
    drawBands(ctx, SZ, true);
    const px0 = SZ * 0.30, px1 = SZ * 0.70;
    // приподнятая светлая панель — читается как открытый разрез/окно в грунт
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    ctx.fillRect(px0, 0, px1 - px0, SZ);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    ctx.strokeRect(px0, 2, px1 - px0, SZ - 4);
    // ось скважины (пунктир)
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath(); ctx.moveTo(SZ / 2, 0); ctx.lineTo(SZ / 2, SZ); ctx.stroke();
    // отметка уровня воды
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.moveTo(px0, 905); ctx.lineTo(px1, 905); ctx.stroke();
    ctx.setLineDash([]);
  }
  function cutawayTexture() {
    const SZ = 1024;
    const c = document.createElement('canvas'); c.width = TEX; c.height = TEX;
    const ctx = c.getContext('2d'); ctx.scale(TK, TK);
    paintCutaway(ctx, SZ);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return { tex, repaint: () => { paintCutaway(ctx, SZ); tex.needsUpdate = true; } };
  }

  function paintTop(ctx, SZ) {
    // степная трава — основной, чистый тон (под референс), без сплошной «перепаханности»
    ctx.fillStyle = '#75824a'; ctx.fillRect(0, 0, SZ, SZ);
    drawPhotoTile(ctx, photo.grass, 0, 0, SZ, SZ, 0.75);
    ctx.fillStyle = 'rgba(96,108,58,.5)'; ctx.fillRect(0, 0, SZ, SZ);
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * SZ, y = Math.random() * SZ, r = 10 + Math.random() * 30;
      const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(60,76,32,.22)'); grd.addColorStop(1, 'rgba(60,76,32,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // развороченная земля — только локально, вокруг скважины/буровой (в центре)
    const cx = SZ / 2, cy = SZ / 2, dirtR = SZ * 0.3;
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * dirtR;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, rr = 16 + Math.random() * 46;
      const grd = ctx.createRadialGradient(x, y, 0, x, y, rr);
      grd.addColorStop(0, 'rgba(90,70,40,.55)'); grd.addColorStop(1, 'rgba(90,70,40,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(110,93,51,.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * dirtR;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.beginPath(); ctx.moveTo(x - 5, y + 14); ctx.lineTo(x, y); ctx.lineTo(x + 5, y + 14); ctx.stroke();
    }
  }
  function topTexture() {
    const SZ = 1024;
    const c = document.createElement('canvas'); c.width = TEX; c.height = TEX;
    const ctx = c.getContext('2d'); ctx.scale(TK, TK);
    paintTop(ctx, SZ);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return { tex, repaint: () => { paintTop(ctx, SZ); tex.needsUpdate = true; } };
  }
  function solidTexture(hex) {
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    c.getContext('2d').fillStyle = hex; c.getContext('2d').fillRect(0, 0, 8, 8);
    return new THREE.CanvasTexture(c);
  }
  function waterTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1c5a86'; ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = 'rgba(220,245,255,.65)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 32 + i * 10 - 18 + Math.sin(x * 0.09 + i) * 6);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  }

  const sidePaint = sideTexture();
  const cutawayPaint = cutawayTexture();
  const topPaint = topTexture();
  const sideTex = sidePaint.tex, cutawayTex = cutawayPaint.tex, topTex = topPaint.tex;
  const botTex = solidTexture('#232320');
  // порядок граней BoxGeometry: +x, -x, +y, -y, +z, -z — грань +z (4) смотрит
  // на камеру и становится «окном»-разрезом, остальные — обычный грунт
  const mats = [
    new THREE.MeshStandardMaterial({ map: sideTex, roughness: .85 }),
    new THREE.MeshStandardMaterial({ map: sideTex, roughness: .85 }),
    new THREE.MeshStandardMaterial({ map: topTex, roughness: .9, bumpMap: topTex, bumpScale: 0.035 }),
    new THREE.MeshStandardMaterial({ map: botTex, roughness: 1 }),
    new THREE.MeshStandardMaterial({ map: cutawayTex, roughness: .55 }),
    new THREE.MeshStandardMaterial({ map: sideTex, roughness: .85 }),
  ];
  const blockGeo = new THREE.BoxGeometry(2, 2.6, 2, 18, 1, 18);
  // рельеф: мягкие бугры, в основном у центра площадки (где идёт работа)
  {
    const pos = blockGeo.attributes.position;
    const top = 2.6 / 2;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (Math.abs(y - top) < 0.001) {
        const x = pos.getX(i), z = pos.getZ(i);
        const bump = Math.sin(x * 2.1 + z * 1.6) * 0.025 + Math.sin(x * 4.4 - z * 3.1) * 0.015 + (Math.random() - 0.5) * 0.01;
        pos.setY(i, y + bump);
      }
    }
    blockGeo.computeVertexNormals();
  }
  const block = new THREE.Mesh(blockGeo, mats);
  group.add(block);

  // немного земляных комков — только рядом со скважиной, не по всему краю
  const clodMat = new THREE.MeshStandardMaterial({ color: 0x5a4328, roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.random() * 0.3;
    const r = 0.32 + Math.random() * 0.22;
    const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.035 + Math.random() * 0.045, 1), clodMat);
    clod.position.set(Math.cos(a) * r, 1.33 + Math.random() * 0.03, 0.15 + Math.sin(a) * r);
    clod.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    group.add(clod);
  }

  /* ---------- скважина: настоящая металлическая штанга с долотом, которая
     реально выдвигается вниз по мере бурения (не статичная труба) ---------- */
  const DRILL_TOP_Y = 1.28;     // точка входа в грунт
  const DRILL_BOTTOM_Y = -1.14; // водоносный слой
  const PIPE_Z = 1.1; // буровая стоит ПЕРЕД гранью-«окном» (блок — сплошной короб)

  // текстура штанги: стальной металл с резьбовыми муфтами через равные промежутки
  function paintRod(ctx) {
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#7c8288'); g.addColorStop(0.5, '#c4cad0'); g.addColorStop(1, '#6a7076');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 512);
    // настоящая фактура ржавого крашеного металла (Poly Haven) поверх базового тона
    if (photo.metal) {
      ctx.save();
      ctx.globalAlpha = 0.85; ctx.globalCompositeOperation = 'multiply';
      for (let y = 0; y < 512; y += 128) ctx.drawImage(photo.metal, 0, y, 64, 128);
      ctx.restore();
    }
    // муфты-соединения штанги через равные интервалы
    ctx.fillStyle = 'rgba(30,34,38,.55)';
    for (let y = 0; y < 512; y += 128) ctx.fillRect(0, y, 64, 14);
  }
  function rodTexture() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512;
    const ctx = c.getContext('2d');
    paintRod(ctx);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    return { tex, repaint: () => { paintRod(ctx); tex.needsUpdate = true; } };
  }
  const rodPaint = rodTexture();
  const rodTex = rodPaint.tex;
  // штанга — непрозрачный металл, длина меняется каждый кадр (выдвигается вниз)
  const rodMat = new THREE.MeshPhysicalMaterial({ map: rodTex, metalness: .85, roughness: .3, clearcoat: .4, clearcoatRoughness: .3 });
  const ROD_BASE_H = 1;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, ROD_BASE_H, 16), rodMat);
  rod.position.z = PIPE_Z; group.add(rod);

  // долото — узнаваемое трёхшарошечное долото: конус + 3 выступающие «шарошки»
  const bitGroup = new THREE.Group();
  bitGroup.position.set(0, DRILL_TOP_Y, PIPE_Z);
  // та же фактура металла — своя маленькая текстура, которую можно обновить фото после загрузки
  function paintBitTex(ctx) {
    ctx.fillStyle = '#8b8f93'; ctx.fillRect(0, 0, 128, 128);
    if (photo.metal) { ctx.globalAlpha = 0.85; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(photo.metal, 0, 0, 128, 128); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  const bitCanvas = document.createElement('canvas'); bitCanvas.width = 128; bitCanvas.height = 128;
  const bitCtx = bitCanvas.getContext('2d'); paintBitTex(bitCtx);
  const bitTex = new THREE.CanvasTexture(bitCanvas);
  const bitRepaint = () => { paintBitTex(bitCtx); bitTex.needsUpdate = true; };
  const bitMat = new THREE.MeshPhysicalMaterial({ map: bitTex, color: 0x8b8f93, metalness: .9, roughness: .22, clearcoat: .5, clearcoatRoughness: .25 });
  const bitDarkMat = new THREE.MeshPhysicalMaterial({ map: bitTex, color: 0x686d72, metalness: .85, roughness: .32 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.07, 0.1, 14), bitMat);
  body.position.y = 0.09; bitGroup.add(body);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.13, 10), bitDarkMat);
    cone.position.set(Math.cos(a) * 0.045, -0.02, Math.sin(a) * 0.045);
    cone.rotation.x = Math.PI * 0.92;
    cone.rotation.z = Math.cos(a) * 0.5; cone.rotation.y = a;
    bitGroup.add(cone);
  }
  group.add(bitGroup);
  const dustRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.024, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0x6b5636, transparent: true, opacity: 0.55, roughness: 1 })
  );
  dustRing.rotation.x = Math.PI / 2; dustRing.position.set(0, DRILL_TOP_Y + 0.03, PIPE_Z); group.add(dustRing);
  // точечный свет у долота — едет вместе с ним на любой глубине, чтобы
  // металл всегда читался бликом, а не терялся в тени
  const bitLight = new THREE.PointLight(0xfff6e8, 0.55, 0.55);
  bitLight.position.set(0.1, -0.02, 0.14); bitGroup.add(bitLight);

  const rig = new THREE.Group();
  rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.28), new THREE.MeshStandardMaterial({ color: 0x2b2f33 })));
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), new THREE.MeshStandardMaterial({ color: 0xe31e24 }));
  mast.position.set(0, 0.38, 0); rig.add(mast);
  rig.position.set(0, DRILL_TOP_Y + 0.08, PIPE_Z - 0.16); group.add(rig);

  /* ---------- вода: струя в трубе, которая появляется, когда бур дошёл ---------- */
  // (отдельной лужи под блоком нет: она «висела» пятном в воздухе на фоне —
  // воду показываем только внутри прозрачной трубы и в самом слое водоносного горизонта)
  const waterTex = waterTexture();
  // струя воды — ярко-голубая, растёт вверх из скважины и «бьёт», когда бур
  // дошёл до водоносного слоя
  const STREAM_H = 0.6;
  const streamMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x6fc8ec, roughness: 0.15, metalness: 0.15, transparent: true, opacity: 0, emissive: 0x1c5a86, emissiveIntensity: 0.25 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, STREAM_H, 12, 1, true), streamMat);
  stream.position.z = PIPE_Z;
  group.add(stream);

  // настоящая водная гладь поверх нарисованного синего горизонта в разрезе: даёт
  // живой блеск/рябь (окружение + анимированные блики) вместо плоского цвета —
  // ровно то «чтоб вода красиво смотрелась», о чём просили
  const waterSurfTex = waterTexture();
  waterSurfTex.repeat.set(4, 1.4);
  {
    const SZB = 1024, BLOCK_H = 2.6, BLOCK_TOP = BLOCK_H / 2; // half-height, т.к. BoxGeometry центрирована
    const [wy0, wy1] = KZ_BANDS[KZ_BANDS.length - 1]; // последний горизонт — вода
    const yTop = BLOCK_TOP - (wy0 / SZB) * BLOCK_H;
    const yBot = BLOCK_TOP - (wy1 / SZB) * BLOCK_H;
    const waterSurfMat = new THREE.MeshPhysicalMaterial({
      map: waterSurfTex, color: 0x2d7aa8, roughness: 0.1, metalness: 0,
      clearcoat: 0.9, clearcoatRoughness: 0.08, transparent: true, opacity: 0.94,
      emissive: 0x0b3350, emissiveIntensity: 0.12,
    });
    const waterSurf = new THREE.Mesh(new THREE.PlaneGeometry(2, yTop - yBot), waterSurfMat);
    waterSurf.position.set(0, (yTop + yBot) / 2, 1.004); // чуть впереди грани-«окна», без z-fighting
    group.add(waterSurf);
  }

  /* ---------- машины УАЗ (фургон «буханка»): узнаваемый боксовый силуэт ---------- */
  function uaz(color) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: .55 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: .5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: .2, metalness: .3 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.2), darkMat);
    base.position.y = 0.045; g.add(base);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.19), bodyMat);
    body.position.y = 0.18; g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.185), bodyMat);
    roof.position.y = 0.3; g.add(roof);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.185), bodyMat);
    nose.position.set(0.27, 0.17, 0); g.add(nose);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.17), glassMat);
    windshield.position.set(0.22, 0.24, 0); windshield.rotation.z = -0.35; g.add(windshield);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.14), darkMat);
    grille.position.set(0.32, 0.14, 0); g.add(grille);
    const spare = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 10, 24), darkMat);
    spare.position.set(-0.23, 0.18, 0); spare.rotation.y = Math.PI / 2; g.add(spare);

    const wheelGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.2, 20);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: .8 });
    [[0.15, 0.052, 0.1], [0.15, 0.052, -0.1], [-0.15, 0.052, 0.1], [-0.15, 0.052, -0.1]].forEach((p) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.x = Math.PI / 2; w.position.set(p[0], p[1], p[2]); g.add(w);
    });
    return g;
  }
  // держим технику и людей внутри площадки (половина грани ≈ 1, запас от края)
  const PLAT = 0.82;
  const t1 = uaz(0xe8e1cf); t1.position.set(-0.6, 1.33, 0.45); t1.rotation.y = 0.3; group.add(t1);
  const t2 = uaz(0x6f7a5c); t2.position.set(-0.28, 1.33, -0.55); t2.rotation.y = -0.6; group.add(t2);

  /* ---------- люди: ходят по площадке, не выходя за край ---------- */
  function person(color) {
    const g = new THREE.Group();
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.05, 4, 10), new THREE.MeshStandardMaterial({ color: 0x2b2f33 }));
    const legR = legL.clone();
    legL.position.set(-0.014, 0.03, 0); legR.position.set(0.014, 0.03, 0);
    g.add(legL); g.add(legR);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.09, 4, 12), new THREE.MeshStandardMaterial({ color }));
    body.position.y = 0.1; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe9c9a0 }));
    head.position.y = 0.2; g.add(head);
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }
  // люди ходят по нескольким точкам петлёй (как реально ходят по площадке —
  // туда, постоял, дальше), а не механически взад-вперёд по прямой
  const people = [
    { obj: person(0xe31e24), pts: [[-0.6, -0.45], [0.1, -0.6], [0.55, -0.15], [0.05, 0.05]], period: 15, off: 0, pause: 0.22 },
    { obj: person(0x2b2f33), pts: [[-0.5, 0.5], [-0.1, 0.65], [0.35, 0.55], [0.2, 0.15]], period: 17, off: 5.5, pause: 0.25 },
    { obj: person(0xf2efe9), pts: [[0.15, -0.55], [0.6, -0.3], [0.68, 0.15], [0.3, 0.3]], period: 13, off: 9, pause: 0.2 },
  ];
  people.forEach((p) => { group.add(p.obj); });

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xe8e3d8 }));
  flagPole.position.set(-0.7, 1.45, -0.3); group.add(flagPole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ color: 0xe31e24, side: THREE.DoubleSide }));
  flag.position.set(-0.62, 1.57, -0.3); group.add(flag);

  group.position.y = -0.3;

  // тени: блок отбрасывает/принимает, техника и люди отбрасывают — только на компьютере
  // (см. QUALITY выше); прозрачные вода/струя тени не отбрасывают, выглядит хуже
  if (Q.shadows) {
    group.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
    });
    stream.castShadow = false;
    // waterSurf (последний добавленный в группу Mesh с PlaneGeometry воды) теней не даёт
    group.children.forEach((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.transparent) o.castShadow = false; });
  }

  /* ---------- управление: тяни мышью/пальцем, чтобы крутить на 360° ---------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, -0.26, 0);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.82;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 0.55;
  mount.style.cursor = 'grab';
  let resumeTimer = null;
  controls.addEventListener('start', () => { controls.autoRotate = false; mount.style.cursor = 'grabbing'; clearTimeout(resumeTimer); });
  controls.addEventListener('end', () => {
    mount.style.cursor = 'grab';
    if (!reduceMotion) resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 2600);
  });

  function size() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  size();
  window.addEventListener('resize', size);
  if (window.ResizeObserver) new ResizeObserver(size).observe(host);

  // реальные фото-текстуры (Poly Haven, CC0) — грузятся асинхронно и добавляют
  // фактуру поверх уже готовой сцены; если сеть недоступна, сцена остаётся на
  // процедурных canvas-текстурах выше и ничего не ломается
  (function upgradeToPhotoTextures() {
    const BASE = 'media/textures/web/';
    Promise.all([
      loadImg(BASE + 'dirt_diff_512.jpg'),
      loadImg(BASE + 'ganges_river_pebbles_diff_512.jpg'),
      loadImg(BASE + 'withered_grass_diff_512.jpg'),
      loadImg(BASE + 'rusty_painted_metal_diff_512.jpg'),
    ]).then(([dirt, pebble, grass, metal]) => {
      photo.dirt = dirt; photo.pebble = pebble; photo.grass = grass; photo.metal = metal;
      // перерисовка по одной текстуре за простой — не одной длинной паузой
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 50));
      const jobs = [sidePaint.repaint, cutawayPaint.repaint, topPaint.repaint, rodPaint.repaint, bitRepaint];
      (function next() { const j = jobs.shift(); if (j) idle(() => { j(); next(); }); })();
    });
  })();

  // цикл бурения: медленно вниз → у воды держится и течёт струя → быстро наверх → заново
  const DESCEND = 9, HOLD = 3.2, RETRACT = 1.6;
  const DRILL_CYCLE = DESCEND + HOLD + RETRACT;

  // адаптивное качество: если кадры стабильно дольше нормы — сначала снижаем разрешение
  // до 1×, затем выключаем тени; дальше не трогаем (проверка каждые 60 кадров)
  const targetDt = 1000 / Q.fps;
  let acc = 0, cnt = 0, step = 0, perfEl = null;
  function adapt(dt) {
    if (dt <= 0 || dt > 250) return; // пауза (скрытая вкладка) — не считаем
    acc += dt; cnt++;
    if (showPerf && cnt % 10 === 0) showStats(1000 * cnt / acc);
    if (cnt < 60) return;
    const avg = acc / cnt; acc = 0; cnt = 0;
    if (avg > targetDt * 1.45) {
      if (step === 0 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); size(); step = 1; }
      else if (step <= 1 && Q.shadows) { renderer.shadowMap.enabled = false; sun.castShadow = false; step = 2; }
      else step = 3;
    }
  }
  function showStats(fps) {
    if (!perfEl) {
      perfEl = document.createElement('div');
      perfEl.id = 'h3dperf';
      perfEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;background:rgba(0,0,0,.7);color:#fff;font:12px/1.4 monospace;padding:6px 8px;border-radius:6px;pointer-events:none';
      document.body.appendChild(perfEl);
    }
    perfEl.textContent = TIER + ' · ' + fps.toFixed(0) + ' fps · ' + renderer.info.render.triangles + ' tri · dpr ' + renderer.getPixelRatio() + (step ? ' · step ' + step : '');
  }

  const t0 = performance.now();
  // рисуем только пока блок на экране и вкладка активна; на телефоне — не чаще ~30 к/с
  let onScreen = true, rafId = 0, lastFrame = 0;
  function wake() { if (!rafId && onScreen && !document.hidden) rafId = requestAnimationFrame(animate); }
  if (window.IntersectionObserver) {
    new IntersectionObserver((e) => { onScreen = e[e.length - 1].isIntersecting; wake(); }).observe(host);
  }
  document.addEventListener('visibilitychange', wake);
  function animate(now) {
    rafId = 0;
    if (!onScreen || document.hidden) return;
    rafId = requestAnimationFrame(animate);
    if (Q.fps < 60 && now - lastFrame < 1000 / Q.fps - 3) return;
    const dt = now - lastFrame; lastFrame = now;
    adapt(dt);
    const t = (performance.now() - t0) / 1000;
    if (!reduceMotion) {
      group.position.y = -0.3 + Math.sin(t * 0.6) * 0.035;

      // бур: вниз → держит у воды (течёт) → наверх
      const phase = t % DRILL_CYCLE;
      let bitY, flowing = 0;
      if (phase < DESCEND) {
        const k = phase / DESCEND;
        bitY = DRILL_TOP_Y + (DRILL_BOTTOM_Y - DRILL_TOP_Y) * (k * k * (3 - 2 * k)); // плавно (smoothstep)
      } else if (phase < DESCEND + HOLD) {
        bitY = DRILL_BOTTOM_Y;
        const hk = (phase - DESCEND) / HOLD;
        flowing = Math.min(1, hk * 4) * Math.min(1, (1 - hk) * 4 + 1); // плавный вход/выход струи
        flowing = Math.max(0, Math.min(1, flowing));
      } else {
        const k = (phase - DESCEND - HOLD) / RETRACT;
        bitY = DRILL_BOTTOM_Y + (DRILL_TOP_Y - DRILL_BOTTOM_Y) * (k * k);
      }
      bitGroup.position.y = bitY;
      bitGroup.rotation.y = t * 6;
      dustRing.rotation.z = t * 0.8;
      dustRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.08);
      // штанга реально выдвигается вниз вслед за долотом — от устья до текущей глубины
      const rodLen = Math.max(0.02, DRILL_TOP_Y - bitY);
      rod.scale.y = rodLen / ROD_BASE_H;
      rod.position.y = DRILL_TOP_Y - rodLen / 2;
      rodTex.repeat.y = rodLen * 3;

      // струя воды — видна и «течёт» только когда бур дошёл до водоносного слоя,
      // растёт вверх из скважины, как напорный фонтанчик
      waterTex.offset.x = (waterTex.offset.x + 0.006 * (0.3 + flowing * 3)) % 1;
      // водная гладь в разрезе — медленная самостоятельная рябь, не зависит от бурения
      waterSurfTex.offset.x = (waterSurfTex.offset.x + 0.0013) % 1;
      waterSurfTex.offset.y = Math.sin(t * 0.35) * 0.02;
      streamMat.opacity = flowing * 0.92;
      const streamScaleY = 0.18 + flowing * (0.75 + Math.sin(t * 10) * 0.05);
      stream.scale.y = streamScaleY;
      stream.position.y = DRILL_BOTTOM_Y + (STREAM_H * streamScaleY) / 2;

      // люди ходят петлёй по нескольким точкам внутри площадки — идут, на
      // секунду задерживаются у точки, идут дальше (не выходят за край)
      people.forEach((p) => {
        const n = p.pts.length;
        const segT = p.period / n;
        const walk = 1 - p.pause; // доля сегмента, которая идёт на само движение
        const loc = ((t + p.off) % p.period) / segT;
        const idx = Math.floor(loc);
        const f = loc - idx;
        const a = p.pts[idx], b = p.pts[(idx + 1) % n];
        const k = Math.max(0, Math.min(1, f / walk));
        const ek = k * k * (3 - 2 * k);
        const x = a[0] + (b[0] - a[0]) * ek, z = a[1] + (b[1] - a[1]) * ek;
        p.obj.position.set(x, 1.33, z);
        const moving = f < walk;
        if (moving) {
          p.obj.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
          const stride = Math.sin(t * 9) * 0.22;
          if (p.obj.userData.legL) { p.obj.userData.legL.rotation.x = stride; p.obj.userData.legR.rotation.x = -stride; }
        } else if (p.obj.userData.legL) {
          p.obj.userData.legL.rotation.x *= 0.85; p.obj.userData.legR.rotation.x *= 0.85; // стоит на месте
        }
      });
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate(0);

  /* ---------- детальная модель (GLB), если задана для этого уровня ----------
     Грузится после того, как лёгкая сцена уже на экране; при любой ошибке остаётся
     она же. Модель ожидается отцентрированной и вписанной в куб ~2.5 ед., без анимаций
     (см. docs/hero3d-quality.md). Загрузчик — отдельный файл, подключается лениво. */
  const modelUrl = MODELS[TIER];
  if (modelUrl) {
    import('./vendor/three/three-gltf.min.js').then(({ GLTFLoader, MeshoptDecoder }) => {
      const loader = new GLTFLoader();
      if (MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
      return loader.loadAsync(modelUrl);
    }).then((gltf) => {
      group.visible = false;
      gltf.scene.scale.setScalar(0.84);
      scene.add(gltf.scene);
    }).catch(() => { /* остаётся процедурная сцена */ });
  }
}

// сцену собираем в простое после загрузки страницы, а не во время неё
const whenIdle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
const start = () => whenIdle(boot, { timeout: 1500 });
if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
