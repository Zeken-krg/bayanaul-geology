/* Интерактивный 3D-блок грунта на главном экране: слои почвы Казахстана (степной
   каштаново-чернозёмный профиль) с рельефной поверхностью, разрез-«окно» на одной
   грани — видно, как бур медленно идёт вниз к воде и как потом течёт струя, бурильная
   вышка, 2 машины (УАЗ), фигурки людей, которые ходят по площадке (не выходя за её
   край). Крутится мышью/пальцем (OrbitControls), в покое медленно вращается сам.
   Если WebGL недоступен — остаётся туманный CSS-фон (.hbg). */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

(function () {
  const host = document.querySelector('.hframe');
  if (!host) return;

  let gl = null;
  try {
    const test = document.createElement('canvas');
    gl = test.getContext('webgl2') || test.getContext('webgl');
  } catch (e) { gl = null; }
  if (!gl) return; // нет WebGL — остаётся CSS-градиент

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mount = document.createElement('div');
  mount.className = 'h3d';
  mount.setAttribute('aria-hidden', 'true');
  const hbox = host.querySelector('.hbox');
  host.insertBefore(mount, hbox || null);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { mount.remove(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(3.55, 2.85, 4.55);

  scene.add(new THREE.AmbientLight(0xfff2e6, 0.78));
  const sun = new THREE.DirectionalLight(0xffe6c4, 1.05);
  sun.position.set(4, 6, 3);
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

  function drawBands(ctx, SZ, clean) {
    KZ_BANDS.forEach(([y0, y1, col]) => { ctx.fillStyle = col; ctx.fillRect(0, y0, SZ, y1 - y0); });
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

  function sideTexture() {
    const SZ = 1024;
    const c = document.createElement('canvas'); c.width = SZ; c.height = SZ;
    const ctx = c.getContext('2d');
    drawBands(ctx, SZ, false);
    // тень от скважины по центру грани
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.fillRect(SZ / 2 - 24, 0, 48, SZ);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
  }

  // грань-«окно»: аккуратная панель-разрез, показывающая, как идёт бурение
  function cutawayTexture() {
    const SZ = 1024;
    const c = document.createElement('canvas'); c.width = SZ; c.height = SZ;
    const ctx = c.getContext('2d');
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
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
  }

  function topTexture() {
    const SZ = 1024;
    const c = document.createElement('canvas'); c.width = SZ; c.height = SZ;
    const ctx = c.getContext('2d');
    // степная трава — основной, чистый тон (под референс), без сплошной «перепаханности»
    ctx.fillStyle = '#75824a'; ctx.fillRect(0, 0, SZ, SZ);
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
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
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

  const sideTex = sideTexture(), cutawayTex = cutawayTexture(), topTex = topTexture(), botTex = solidTexture('#232320');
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
    const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.035 + Math.random() * 0.045, 0), clodMat);
    clod.position.set(Math.cos(a) * r, 1.33 + Math.random() * 0.03, 0.15 + Math.sin(a) * r);
    clod.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    group.add(clod);
  }

  /* ---------- скважина: труба-обсадка + бур, который едет вниз к воде ---------- */
  const DRILL_TOP_Y = 1.28;     // точка входа в грунт
  const DRILL_BOTTOM_Y = -1.14; // водоносный слой
  // прозрачная обсадная труба — сквозь неё видно, как бур идёт вниз
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, DRILL_TOP_Y - DRILL_BOTTOM_Y, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xcfe0ea, metalness: .1, roughness: .25, transparent: true, opacity: 0.3, side: THREE.DoubleSide })
  );
  // труба и бур стоят ПЕРЕД гр. «окном»-разрезом (блок — сплошной короб, поэтому
  // всё, что должно быть видно, монтируется снаружи грани, а не в её толще)
  const PIPE_Z = 1.1;
  pipe.position.set(0, (DRILL_TOP_Y + DRILL_BOTTOM_Y) / 2, PIPE_Z); group.add(pipe);
  // сам бур — яркий, контрастный, виден сквозь прозрачную трубу на любой глубине
  const bitGroup = new THREE.Group();
  bitGroup.position.set(0, DRILL_TOP_Y, PIPE_Z);
  const bit = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.19, 16), new THREE.MeshStandardMaterial({ color: 0xf2a73a, metalness: .55, roughness: .35 }));
  bitGroup.add(bit);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.065, 16), new THREE.MeshStandardMaterial({ color: 0xe9e4d8, metalness: .6, roughness: .3 }));
  collar.position.y = 0.12; bitGroup.add(collar);
  group.add(bitGroup);
  const dustRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.024, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x6b5636, transparent: true, opacity: 0.55, roughness: 1 })
  );
  dustRing.rotation.x = Math.PI / 2; dustRing.position.set(0, DRILL_TOP_Y + 0.03, PIPE_Z); group.add(dustRing);

  const rig = new THREE.Group();
  rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.28), new THREE.MeshStandardMaterial({ color: 0x2b2f33 })));
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), new THREE.MeshStandardMaterial({ color: 0xe31e24 }));
  mast.position.set(0, 0.38, 0); rig.add(mast);
  rig.position.set(0, DRILL_TOP_Y + 0.08, PIPE_Z - 0.16); group.add(rig);

  /* ---------- вода: лужа у подножия + струя, которая появляется, когда бур дошёл ---------- */
  const waterTex = waterTexture();
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x2f8fc2, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.85 });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0, -1.3, PIPE_Z + 0.16);
  group.add(puddle);
  // струя воды — ярко-голубая, растёт вверх из скважины и «бьёт», когда бур
  // дошёл до водоносного слоя
  const STREAM_H = 0.6;
  const streamMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x6fc8ec, roughness: 0.15, metalness: 0.15, transparent: true, opacity: 0, emissive: 0x1c5a86, emissiveIntensity: 0.25 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, STREAM_H, 12, 1, true), streamMat);
  stream.position.z = PIPE_Z;
  group.add(stream);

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
    const spare = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 16), darkMat);
    spare.position.set(-0.23, 0.18, 0); spare.rotation.y = Math.PI / 2; g.add(spare);

    const wheelGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.2, 12);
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
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.05, 4, 6), new THREE.MeshStandardMaterial({ color: 0x2b2f33 }));
    const legR = legL.clone();
    legL.position.set(-0.014, 0.03, 0); legR.position.set(0.014, 0.03, 0);
    g.add(legL); g.add(legR);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.09, 4, 8), new THREE.MeshStandardMaterial({ color }));
    body.position.y = 0.1; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe9c9a0 }));
    head.position.y = 0.2; g.add(head);
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }
  // маршруты «туда-обратно» целиком внутри площадки (±PLAT), люди всегда в кадре
  const people = [
    { obj: person(0xe31e24), from: [-0.6, 1.33, -0.45], to: [0.55, 1.33, -0.1], period: 7.5, off: 0 },
    { obj: person(0x2b2f33), from: [-0.5, 1.33, 0.5], to: [0.3, 1.33, 0.7], period: 8.4, off: 2.1 },
    { obj: person(0xf2efe9), from: [0.15, 1.33, -0.6], to: [0.68, 1.33, 0.12], period: 6.6, off: 4.3 },
  ];
  people.forEach((p) => { group.add(p.obj); });

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0xe8e3d8 }));
  flagPole.position.set(-0.7, 1.45, -0.3); group.add(flagPole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ color: 0xe31e24, side: THREE.DoubleSide }));
  flag.position.set(-0.62, 1.57, -0.3); group.add(flag);

  group.position.y = -0.3;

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

  // цикл бурения: медленно вниз → у воды держится и течёт струя → быстро наверх → заново
  const DESCEND = 9, HOLD = 3.2, RETRACT = 1.6;
  const DRILL_CYCLE = DESCEND + HOLD + RETRACT;

  const t0 = performance.now();
  function animate() {
    requestAnimationFrame(animate);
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

      // струя воды — видна и «течёт» только когда бур дошёл до водоносного слоя,
      // растёт вверх из скважины, как напорный фонтанчик
      waterTex.offset.x = (waterTex.offset.x + 0.006 * (0.3 + flowing * 3)) % 1;
      streamMat.opacity = flowing * 0.92;
      const streamScaleY = 0.18 + flowing * (0.75 + Math.sin(t * 10) * 0.05);
      stream.scale.y = streamScaleY;
      stream.position.y = DRILL_BOTTOM_Y + (STREAM_H * streamScaleY) / 2;
      puddle.scale.setScalar(1 + flowing * 0.45 + Math.sin(t * 3) * 0.03 * flowing);

      // люди ходят туда-обратно внутри площадки — не выходят за край
      people.forEach((p) => {
        const [fx, fy, fz] = p.from, [tx, ty, tz] = p.to;
        const raw = (Math.sin((t + p.off) * (2 * Math.PI / p.period)) + 1) / 2;
        const k = raw * raw * (3 - 2 * raw);
        p.obj.position.set(fx + (tx - fx) * k, fy, fz + (tz - fz) * k);
        const dir = Math.cos((t + p.off) * (2 * Math.PI / p.period));
        const heading = Math.atan2(tx - fx, tz - fz) + (dir < 0 ? Math.PI : 0);
        p.obj.rotation.y = heading;
        const stride = Math.sin(t * 9) * 0.22;
        if (p.obj.userData.legL) { p.obj.userData.legL.rotation.x = stride; p.obj.userData.legR.rotation.x = -stride; }
      });
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
})();
