/* Объёмный блок земли на главной: первый экран и показ услуг. Загружает js/show3d.js, когда блок рядом с экраном.
   start(canvas, onTags, o) строит сцену; show(шаг, сменаУслуги) плавно ведёт её к новому состоянию. */
import * as T from '../vendor/three.module.min.js';

/* ---------- размеры блока земли ---------- */
const W = 13, D = 10, NX = 130, NZ = 100;
const HOLE = { x: W / 2, z: -.9 };            // скважина идёт по правой грани
const BOTTOM = -7.2;

/* ---------- шум ---------- */
const fr = v => v - Math.floor(v);
const hash = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .28 + noise(x * 4.3, y * 4.3) * .17;
const smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const hill = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, (z - cz) * 1.15) / r; return d < 1 ? h * Math.pow(1 - d * d, .8) : 0; };

/* ---------- поверхность: скалы сзади, озеро слева, площадка под машину ---------- */
const WATER = -.16;
function ground(x, z) {
  let h = fbm(x * .35 + 4, z * .35 + 9) * .5 - .12;
  let m = Math.max(hill(x, z, 1.2, -3.1, 2.9, 2.5), hill(x, z, 3.9, -3.7, 2.3, 1.75), hill(x, z, -1.6, -3.9, 2.2, 1.55), hill(x, z, -5.2, -4, 2.2, 1.15));
  if (m > 0) m += (noise(x * 1.5, z * 1.5) - .5) * .5 * smooth(0, .8, m) + (noise(x * 3.4, z * 3.4) - .5) * .2 * smooth(0, .8, m);
  h += m;
  const lake = Math.hypot((x + 4.1) / 2.7, (z - 1.5) / 2.2) + (noise(x * .9, z * .9) - .5) * .35;
  h = h * smooth(.8, 1.35, lake) - .62 * (1 - smooth(.55, 1.12, lake));
  const pad = smooth(4, 2.9, Math.hypot(x - 4.2, z - 1.5));
  return h * (1 - pad) + .1 * pad;
}

/* ---------- слои ---------- */
const wave = (x, z, s, a) => (fbm(x * .28 + s, z * .28 + s * 2) - .5) * a;
const LAYERS = [
  { name: 'Почва', top: ground, clay: '#8a9b55', side: '#664b37', pat: 1 },
  { name: 'Суглинок', top: (x, z) => Math.min(-.75 + wave(x, z, 3, .5), ground(x, z) - .22), clay: '#b98455', pat: 2 },
  { name: 'Песок с водой', top: (x, z) => -1.95 + wave(x, z, 11, .8), clay: '#cdb27c', pat: 3 },
  { name: 'Выветрелый гранит', top: (x, z) => -3.2 + wave(x, z, 21, .9), clay: '#9a897d', pat: 4 },
  { name: 'Гранит и рудная жила', top: (x, z) => -4.5 + wave(x, z, 31, 1), clay: '#857e79', pat: 5 },
];
const bottomOf = i => i < LAYERS.length - 1 ? LAYERS[i + 1].top : () => BOTTOM;

/* ---------- материал: порода с фактурой прямо в шейдере, без картинок ---------- */
const GLSL_TOOLS = `#include <common>
varying vec3 vW; varying vec3 vN;
uniform float uPat,uWater,uOre,uTopo,uLift;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
/* x: до центра камня, y: до края */
vec3 vor(vec2 p){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j);vec2 r=o+h2(g+o)*.8+.1-f;float d=length(r);if(d<a){b=a;a=d;id=h1(g+o+5.);}else if(d<b)b=d;}return vec3(a,b-a,id);}
float ore(vec2 q){float d=q.y+q.x*.34+5.75+(ns(q*1.7)-.5)*.6;return 1.-smoothstep(.13,.17,abs(d)+(ns(q*7.)-.5)*.1);}`;
/* uPat: 0 гладкий предмет, 1 почва, 2 суглинок, 3 песок с галькой, 4 выветрелый гранит, 5 гранит с рудной жилой */
const GLSL_COLOR = `
  vec3 an=abs(vN); bool wall=an.y<.02&&uPat>.5; vec2 q=an.x>an.z?vec2(vW.z+20.,vW.y):vec2(vW.x,vW.y);
  float o=wall&&uPat>4.5?ore(an.x>an.z?vec2(6.5-(5.-vW.z)*.72,vW.y):q):0.;
  vec3 base=max(diffuseColor.rgb,vec3(.02));
  float tone=clamp(dot(outgoingLight/base,vec3(.333)),0.,1.4);
  float ct=1.-abs(fract(vW.y*4.5)-.5)*2.; float cf=fwidth(vW.y*4.5)*2.;
  bool top=uPat>.5&&uPat<1.5&&!wall;
  if(top){float g=smoothstep(.45,.95,vW.y-uLift+(ns(vW.xz*2.4)-.5)*.7);
    vec3 gc=base*(.72+.34*ns(vW.xz*1.3)+.22*ns(vW.xz*11.)); gc=mix(gc,gc*vec3(1.25,1.08,.8),ns(vW.xz*.7+3.));
    float rk=.72+.3*ns(vW.xz*4.+vW.y*3.)+.18*ns(vW.xz*17.); vec3 v=vor(vW.xz*1.1+ns(vW.xz*2.)*.5); rk*=mix(.55,1.,smoothstep(.0,.07,v.y));
    outgoingLight=mix(gc,vec3(.43,.38,.34)*rk,g)*tone;}
  if(wall){
    float f=1.; vec3 c=base;
    if(uPat<1.5){f=.78+.4*ns(q*vec2(7.,9.))+.16*ns(q*31.);vec3 v=vor(q*6.);f*=1.+.5*(1.-smoothstep(.08,.15,v.x))*step(.72,v.z);}
    else if(uPat<2.5){f=.80+.22*ns(vec2(q.x*.6,q.y*9.+ns(q*1.4)*2.))+.16*ns(q*26.)+.1*ns(q*5.);}
    else if(uPat<3.5){vec3 v=vor(q*vec2(4.6,5.6));float R=.19+.24*v.z;float k=smoothstep(R+.03,R-.03,v.x);f=.82+.36*ns(q*42.);c=mix(c,mix(vec3(.42,.36,.30),vec3(.72,.66,.56),v.z)*1.02,k*.85);f=mix(f,1.12-.75*v.x/R*.55,k);f*=1.-.38*smoothstep(.05,.0,abs(v.x-R-.02));}
    else if(uPat<4.5){vec3 v=vor(q*vec2(2.4,3.)+ns(q*2.)*.6);f=(.74+.42*v.z)*(.86+.3*ns(q*19.))*mix(.5,1.,smoothstep(.0,.09,v.y));}
    else{vec3 v=vor(q*vec2(1.05,1.3)+ns(q*1.6)*.55);float sp=ns(q*38.);f=(.80+.26*v.z)*(.82+.36*sp)*mix(.42,1.,smoothstep(.0,.05,v.y));c=mix(c,vec3(.55,.42,.37),.35*ns(q*2.3));}
    outgoingLight=c*f*tone*1.16;
    outgoingLight*=mix(.74,1.,smoothstep(-7.4,.4,vW.y));
  }
  outgoingLight=mix(outgoingLight,vec3(.70,.24,.05)*(.7+.6*ns(q*16.))*tone,o*(.8+.2*uOre));
  if(uPat>2.5&&uPat<3.5&&wall)outgoingLight=mix(outgoingLight,mix(outgoingLight*vec3(.24,.62,.98)*1.25,vec3(.06,.33,.55)*tone,.45),uWater*.94);
  if(top)outgoingLight=mix(outgoingLight,vec3(1.),smoothstep(1.-cf*1.3-.02,1.-cf*.3,ct)*uTopo*.95);
#include <opaque_fragment>`;
function material(U, color, o = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: .92, metalness: 0, flatShading: !!o.flat }), pat = { value: o.pat || 0 };
  if (!o.pat) return m;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uPat: pat });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', GLSL_TOOLS).replace('#include <opaque_fragment>', GLSL_COLOR);
  };
  return m;
}

/* ---------- геометрия слоя: верх и четыре стенки ---------- */
function slab(top, bot, NX, NZ) {
  const P = [], I = [], X = i => -W / 2 + W * i / NX, Z = j => -D / 2 + D * j / NZ;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) P.push(X(i), top(X(i), Z(j)), Z(j));
  const w = NX + 1;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const Q = [], N = [], K = [];
  const wall = (n, f, nx, nz, flip) => { const s = Q.length / 3; for (let i = 0; i <= n; i++) { const [x, z] = f(i); Q.push(x, top(x, z), z, x, bot(x, z), z); N.push(nx, 0, nz, nx, 0, nz); }
    for (let i = 0; i < n; i++) { const a = s + i * 2; flip ? K.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : K.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  wall(NX, i => [X(i), D / 2], 0, 1, false); wall(NX, i => [X(i), -D / 2], 0, -1, true);
  wall(NZ, j => [W / 2, Z(j)], 1, 0, true); wall(NZ, j => [-W / 2, Z(j)], -1, 0, false);
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); s.setIndex(K);
  return [g, s];
}
const TOPS = []; // верх и стенки слоёв одинаковы у обоих блоков на странице, считаем один раз
export function start(canvas, onTags, { fit = 1.28, still = false, onGrab } = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const U = { uWater: { value: 0 }, uOre: { value: 0 }, uTopo: { value: 0 }, uLift: { value: 0 } }, mat = (c, o) => material(U, c, o), fade = [];
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 120);
  const hemi = new T.HemisphereLight('#dfeaf2', '#8d7f6d', 1.15), sun = new T.DirectionalLight('#ffe9c9', 3.3);
  sun.position.set(-7, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -14, right: 15, top: 12, bottom: -15, near: 1, far: 48 });
  scene.add(hemi, sun);

  const solid = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  /* земля */
  const layers = LAYERS.map((L, i) => {
    const [g, s] = TOPS[i] ||= slab(L.top, bottomOf(i), NX, NZ), G = new T.Group();
    const sideM = mat(L.side || L.clay, { pat: L.pat }), topM = i ? mat(L.clay) : mat(L.clay, { pat: 1 });
    const a = new T.Mesh(g, topM), b = new T.Mesh(s, sideM); a.receiveShadow = b.receiveShadow = true; a.castShadow = b.castShadow = true;
    if (i) a.visible = false;
    if (i) fade.push(sideM); G.add(a, b); G.userData = { top: a, side: b }; scene.add(G); return G;
  });
  const surf = layers[0];

  /* озеро */
  const lakeM = mat('#3f8299'); lakeM.roughness = .35;
  const lake = new T.Mesh(new T.CircleGeometry(1, 60).rotateX(-Math.PI / 2).scale(3.1, 1, 2.75), lakeM); lake.position.set(-3.55, WATER, 1.6); lake.receiveShadow = true; surf.add(lake);

  /* сосны, камни */
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const spots = [], stones = [];
  for (let n = 0; n < 4000 && spots.length < 95; n++) {
    const x = (rnd() - .5) * (W - .7), z = (rnd() - .5) * (D - .7), h = ground(x, z);
    const slope = Math.abs(ground(x + .15, z) - ground(x - .15, z)) + Math.abs(ground(x, z + .15) - ground(x, z - .15));
    if (h < .02 || h > 1.5 || (h > .7 && rnd() > .3) || slope > .42 || Math.hypot(x - 4.2, z - 1.8) < 3.9 || (x > 1.5 && z > 1) || (x < -.2 && z > 3.4 && x > -3) || (z > 1 && rnd() > .25)) continue;
    if (spots.some(p => Math.hypot(p[0] - x, p[2] - z) < .3)) continue; spots.push([x, h, z, .55 + rnd() * .6]);
  }
  const cone = new T.BufferGeometry(); { // крона из трёх ярусов
    const p = [], nn = [], id = []; [[.3, .55, .12], [.24, .5, .42], [.16, .46, .72]].forEach(([r, h, y]) => { const c = new T.ConeGeometry(r, h, 8).translate(0, y + h / 2, 0), o = p.length / 3; p.push(...c.attributes.position.array); nn.push(...c.attributes.normal.array); id.push(...[...c.index.array].map(v => v + o)); });
    cone.setAttribute('position', new T.Float32BufferAttribute(p, 3)); cone.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); cone.setIndex(id); }
  const trees = new T.InstancedMesh(cone, mat('#38573d'), spots.length), M = new T.Matrix4(), q0 = new T.Quaternion();
  spots.forEach(([x, h, z, s], i) => trees.setMatrixAt(i, M.compose(new T.Vector3(x, h - .05, z), q0.setFromAxisAngle(new T.Vector3(0, 1, 0), i), new T.Vector3(s, s * 1.15, s))));
  trees.castShadow = trees.receiveShadow = true; surf.add(trees);
  for (let n = 0; n < 500 && stones.length < 26; n++) { const x = (rnd() - .5) * (W - 1), z = (rnd() - .5) * (D - 1), h = ground(x, z); if (h < .0 || h > .7 || Math.hypot(x - 4.2, z - 1.5) < 3.5) continue; stones.push([x, h, z, .1 + rnd() * .2]); }
  const rockM = mat('#a59b90', { flat: true });
  for (const [x, h, z, s] of stones) { const r = solid(new T.DodecahedronGeometry(s, 0), rockM); r.position.set(x, h + s * .25, z); r.scale.set(1.3, .75, 1); r.rotation.y = x * 7; surf.add(r); }

  /* юрта */
  const white = mat('#f0eadf'), red = mat('#c1171d'), black = mat('#26292c'), grey = mat('#7b8084'), glass = mat('#8fb3c0');
  const yurt = new T.Group(); { const b = solid(new T.CylinderGeometry(.5, .52, .36, 22), white); b.position.y = .18; const r = solid(new T.CylinderGeometry(.13, .57, .28, 22), white); r.position.y = .5; const t = solid(new T.CylinderGeometry(.11, .13, .06, 14), black); t.position.y = .67; const d = solid(new T.BoxGeometry(.2, .28, .06), red); d.position.set(0, .15, .5); yurt.add(b, r, t, d); }
  yurt.position.set(-1.35, ground(-1.35, 4) - .02, 4); yurt.rotation.y = .35; surf.add(yurt);

  /* ---------- буровая на шасси Урал: x вперёд = влево ---------- */
  const wheels = [], rig = new T.Group(), box = (w, h, d, x, y, z, m) => { const o = solid(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); rig.add(o); return o; };
  const cyl = (r, h, x, y, z, m, ax = 'y', n = 18, r2 = r) => { const g = new T.CylinderGeometry(r2, r, h, n); if (ax === 'z') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateZ(Math.PI / 2); const o = solid(g, m); o.position.set(x, y, z); rig.add(o); return o; };
  const prism = (pts, d, x, y, z, m) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }); g.translate(0, 0, -d / 2); const o = solid(g, m); o.position.set(x, y, z); rig.add(o); return o; };
  // начало координат: устье скважины; машина уходит в -x
  for (const s of [-1, 1]) box(4.1, .13, .07, -2.25, .58, s * .24, black);
  for (const x of [-3.75, -1.62, -.92]) { cyl(.05, .95, x, .33, 0, black, 'z', 8); for (const s of [-1, 1]) {
    cyl(.33, .24, x, .33, s * .5, black, 'z', 26); cyl(.17, .26, x, .33, s * .5, grey, 'z', 16); cyl(.07, .3, x, .33, s * .5, red, 'z', 10);
    const lugs = new T.InstancedMesh(new T.BoxGeometry(.07, .05, .25), black, 18); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; lugs.setMatrixAt(k, M.compose(new T.Vector3(Math.cos(a) * .335, Math.sin(a) * .335, 0), q0.setFromAxisAngle(new T.Vector3(0, 0, 1), a + Math.PI / 2), new T.Vector3(1, 1, 1))); } lugs.position.set(x, .33, s * .5); lugs.castShadow = true; rig.add(lugs); wheels.push(lugs); } }
  // капот, крылья, решётка, бампер
  prism([[0, 0], [1.02, 0], [1.02, .5], [.1, .42], [0, .32]], .62, -4.42, .66, 0, red);
  for (const s of [-1, 1]) { prism([[-.52, 0], [-.4, .3], [-.2, .4], [.24, .4], [.52, .06], [.45, .06], [.22, .33], [-.18, .33], [-.34, .24], [-.45, 0]], .27, -3.75, .42, s * .47, red); const l = cyl(.075, .05, -4.36, .83, s * .43, white, 'x', 16); l.position.x = -4.33; box(.1, .13, .16, -4.27, .83, s * .43, red); }
  for (let k = 0; k < 7; k++) box(.03, .27, .035, -4.44, .83, (k - 3) * .08, black);
  box(.12, .16, 1.15, -4.58, .52, 0, black);
  // кабина
  prism([[0, 0], [.95, 0], [.95, .94], [.2, .94], [.02, .5], [0, .5]], .92, -3.4, .68, 0, red);
  for (const s of [-1, 1]) { prism([[.14, .54], [.44, .54], [.44, .84], [.25, .84]], .01, -3.4, .68, s * .475, glass); prism([[.52, .54], [.84, .54], [.84, .84], [.52, .84]], .01, -3.4, .68, s * .475, glass); box(.02, .22, .1, -3.42, 1.32, s * .6, black); box(.42, .03, .2, -3, .5, s * .48, black); }
  { const w = solid(new T.BoxGeometry(.012, .4, .78), glass); w.position.set(-3.3, 1.4, 0); w.rotation.z = -.387; rig.add(w); }
  cyl(.06, .7, -2.35, 1.35, .38, black);
  // установка: рама, радиатор, двигатель, лебёдка, бак
  box(2.5, .1, .98, -1.12, .73, 0, red); box(.3, .85, .8, -2.12, 1.2, 0, black);
  for (let k = 0; k < 8; k++) box(.31, .015, .74, -2.12, .88 + k * .09, 0, grey);
  box(.75, .42, .56, -1.5, 1.0, 0, grey); cyl(.17, .6, -1.5, 1.32, 0, black, 'x'); cyl(.2, .62, -.86, 1.06, 0, black, 'z'); cyl(.27, .04, -.86, 1.06, .32, red, 'z'); cyl(.27, .04, -.86, 1.06, -.32, red, 'z');
  for (const s of [-1, 1]) { cyl(.15, .7, -2.6, .47, s * .44, grey, 'x'); box(.42, .3, .2, -.42, .94, s * .38, red); for (let k = 0; k < 4; k++) cyl(.012, .22, -.55 + k * .09, 1.18, s * .38, black, 'y', 6); }
  // мачта: две стойки, раскосы, лестница, оголовок
  const MH = 4.6, mastFrom = rig.children.length;
  for (const s of [-1, 1]) box(.09, MH, .09, -.2, .4 + MH / 2, s * .19, black);
  for (let k = 0; k < 15; k++) { box(.05, .035, .36, -.2, .62 + k * .3, 0, black); const b = box(.03, .025, .45, -.2, .77 + k * .3, 0, grey); b.rotation.x = k % 2 ? .69 : -.69; }
  box(.42, .16, .54, -.12, .4 + MH, 0, black); cyl(.17, .08, -.05, .62 + MH, 0, red, 'z', 22);
  const mast = new T.Group(); mast.position.set(-.2, 1.8, 0); for (const o of rig.children.slice(mastFrom)) { mast.add(o); o.position.x += .2; o.position.y -= 1.8; }
  rig.add(mast); const strutFrom = rig.children.length;
  for (const s of [-1, 1]) { const b = cyl(.045, 1.75, -.68, 1.55, s * .3, red, 'y', 10); b.rotation.z = -.55; cyl(.05, .52, -.12, .3, s * .42, grey, 'y', 10); cyl(.13, .05, -.12, .03, s * .42, black, 'y', 14); }
  const head = new T.Group(); { const a = solid(new T.BoxGeometry(.32, .46, .4), red); a.position.x = -.02; const b = solid(new T.CylinderGeometry(.1, .1, .3, 14), black); b.position.y = .36; const c = solid(new T.CylinderGeometry(.08, .08, .24, 14), grey); c.position.y = -.33; head.add(a, b, c); rig.add(head); }
  const struts = rig.children.slice(strutFrom).filter(o => Math.abs(o.rotation.z + .55) < .01);
  rig.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); rig.rotation.y = .62;
  const upper = solid(new T.CylinderGeometry(.05, .05, 1, 12).translate(0, -.5, 0), red); mast.add(upper, head); head.position.x = upper.position.x = .2;
  rig.position.set(HOLE.x, ground(HOLE.x, HOLE.z) + .01, HOLE.z); surf.add(rig);

  
  /* ---------- скважины на гранях блока ---------- */
  const casing = mat('#26292c'), blue = mat('#2f86b8'), steel = mat('#bcc4c8');
  const unit = new T.CylinderGeometry(1, 1, 1, 16).translate(0, -.5, 0);
  function hole(x, z) {
    const y = ground(x, z), g = new T.Group(), bore = new T.Mesh(unit, casing), rod = new T.Mesh(unit, red), bit = solid(new T.ConeGeometry(.14, .32, 10).rotateX(Math.PI), black), cap = solid(new T.CylinderGeometry(.13, .13, .32, 12), red);
    const ox = x > W / 2 - .01 ? .04 : 0, oz = ox ? 0 : .04; bore.position.set(x, y, z); rod.position.set(x + ox * 2, y, z + oz * 2); cap.position.set(x, y + .14, z); g.add(bore, rod, bit, cap); scene.add(g);
    return { y, set(d, ox1 = 1) { g.visible = d > .02; bore.scale.set(.15, Math.max(.01, d), .15); rod.scale.set(.07, Math.max(.01, d), .07); bit.position.set(x + ox, y - d, z + oz); cap.visible = !ox; } };
  }
  const hA = hole(HOLE.x, HOLE.z), hB = hole(2.2, D / 2), hC = hole(-2.9, D / 2);

  /* керн: пять образцов по слоям, поднимаются рядом со скважиной */
  const core = new T.Group(), seg = []; LAYERS.forEach((L, i) => { const m = solid(new T.CylinderGeometry(.5, .5, 1.12, 32), mat(L.clay, { pat: L.pat })); core.add(m); seg.push(m); });
  const oreBand = solid(new T.CylinderGeometry(.515, .515, .4, 32), red); core.add(oreBand); scene.add(core);

  /* обсадная труба, фильтр, уровень воды, струя */
  const pipe = new T.Mesh(unit, steel); pipe.position.set(HOLE.x + .04, hA.y + .5, HOLE.z); scene.add(pipe);
  const filt = new T.Group(); for (let k = 0; k < 9; k++) { const o = new T.Mesh(new T.TorusGeometry(.2, .03, 6, 18).rotateX(Math.PI / 2), blue); o.position.y = -k * .13; filt.add(o); } filt.position.set(HOLE.x + .04, -2.05, HOLE.z); scene.add(filt);
  const LV = 90, lvG = new T.BufferGeometry(); lvG.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((LV + 1) * 6 * 2), 3));
  { const id = []; for (let s = 0; s < 2; s++) for (let i = 0; i < LV; i++) { const a = (s * (LV + 1) + i) * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } lvG.setIndex(id); }
  const lvM = new T.MeshBasicMaterial({ color: '#1f78ad', side: T.DoubleSide, transparent: true }), level = new T.Mesh(lvG, lvM); level.frustumCulled = false; scene.add(level);
  function setLevel(cone) { const p = lvG.attributes.position; let n = 0; const dip = d => -1.5 - cone * 1.25 * Math.exp(-Math.abs(d) / 1.15);
    for (let i = 0; i <= LV; i++) { const z = -D / 2 + D * i / LV, y = dip(z - HOLE.z); p.setXYZ(n++, W / 2 + .03, y + .045, z); p.setXYZ(n++, W / 2 + .03, y - .045, z); }
    for (let i = 0; i <= LV; i++) { const x = -W / 2 + W * i / LV, y = -1.5 - cone * 1.25 * Math.exp(-(6 + Math.abs(x - W / 2)) / 1.15); p.setXYZ(n++, x, y + .045, D / 2 + .03); p.setXYZ(n++, x, y - .045, D / 2 + .03); } p.needsUpdate = true; }
  const DR = 150, drops = new T.InstancedMesh(new T.SphereGeometry(.055, 7, 6), blue, DR); drops.frustumCulled = false; scene.add(drops);
  const spout = new T.Group(); { const a = solid(new T.CylinderGeometry(.11, .11, 1.1, 14), steel); a.position.y = .55; const b = solid(new T.CylinderGeometry(.1, .1, .7, 14).rotateX(Math.PI / 2), steel); b.position.set(0, 1.02, .3); spout.add(a, b); } spout.position.set(HOLE.x - .12, hA.y, HOLE.z); scene.add(spout);

  /* дом: стены, крыша, окна; сваи до прочного слоя */
  function house(w, h, d, floors) { const g = new T.Group(), b = solid(new T.BoxGeometry(w, h, d), white); b.position.y = h / 2; g.add(b);
    const s = new T.Shape([new T.Vector2(-d / 2 - .15, 0), new T.Vector2(d / 2 + .15, 0), new T.Vector2(0, d * .42)]), rf = solid(new T.ExtrudeGeometry(s, { depth: w + .3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 - .15, h, 0), red); g.add(rf);
    for (let f = 0; f < floors; f++) { const y = h * (f + .55) / floors; for (let k = 0; k < 4; k++) { const o = solid(new T.BoxGeometry(.3, .36, .05), black); o.position.set(-w / 2 + w * (k + .5) / 4, y, d / 2); g.add(o); } for (let k = 0; k < 3; k++) { const o = solid(new T.BoxGeometry(.05, .36, .3), black); o.position.set(w / 2, y, -d / 2 + d * (k + .5) / 3); g.add(o); } }
    return g; }
  const big = house(3.6, 2.1, 3.3, 2); big.position.set(4.25, .1, 2.65); scene.add(big);
  const slabF = solid(new T.BoxGeometry(4, .22, 3.7), grey); slabF.position.set(4.35, .02, 3.02); scene.add(slabF);
  const piles = []; for (const [x, z] of [[W / 2, 1.6], [W / 2, 3], [W / 2, 4.4], [2.9, D / 2], [4.2, D / 2], [5.5, D / 2]]) { const o = new T.Mesh(unit, steel); o.position.set(x, ground(x, z) - .02, z); o.userData.h = ground(x, z) - LAYERS[3].top(x, z) + .45; piles.push(o); scene.add(o); }
  const small = house(2.2, 1.15, 1.8, 1); small.position.set(2.7, .1, 2.9); scene.add(small);
  const line = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[HOLE.x - .1, .2, HOLE.z + .4], [6, .2, .6], [5, .2, 2.2], [3.8, .2, 2.7]].map(v => new T.Vector3(...v))), 60, .06, 8), blue); scene.add(line); const lineN = line.geometry.index.count;

  /* рудное тело внутри блока и сетка скважин */
  const oreG = new T.SphereGeometry(1, 60, 36); { const p = oreG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .86 + fbm(x * 1.6 + 5, z * 1.6 + y + 5) * .4; p.setXYZ(i, x * k, y * k, z * k); } oreG.computeVertexNormals(); }
  const ore = new T.Mesh(oreG, mat('#c8372f')); ore.position.set(-.2, -4.5, .2); ore.rotation.z = -.32; scene.add(ore);
  const grid = new T.Group(), GP = []; for (const x of [-3.6, -.4, 2.8]) for (const z of [-2.4, .2, 2.8]) GP.push([x, z]);
  for (const [x, z] of GP) { const o = new T.Mesh(unit, black); o.position.set(x, 0, z); grid.add(o); } scene.add(grid);
  const flags = new T.Group(); for (const [x, z] of [[-4.8, -2.9], [-.4, 3.2], [1, 1.6], [-1.6, 1.2], [5.9, -3.2], [1.3, -2.6], [-1.7, -2.7]]) { const h = ground(x, z), p = solid(new T.CylinderGeometry(.03, .03, 1.1, 6), black); p.position.set(x, h + .55, z); const f = solid(new T.BoxGeometry(.42, .24, .03), red); f.position.set(x + .22, h + .98, z); flags.add(p, f); } surf.add(flags);

  /* геодезия: тахеометр, лучи, точки съёмки, оси */
  const ST = new T.Vector3(4.3, .1, 1.7), station = new T.Group(); { for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5, l = solid(new T.CylinderGeometry(.035, .05, 1.75, 8), black); l.position.set(Math.cos(a) * .32, .82, Math.sin(a) * .32); l.rotation.set(Math.sin(a) * -.37, 0, Math.cos(a) * .37); station.add(l); }
    const b = solid(new T.CylinderGeometry(.24, .28, .14, 18), black), c = solid(new T.BoxGeometry(.46, .52, .3), red), e = solid(new T.CylinderGeometry(.13, .13, .42, 18).rotateX(Math.PI / 2), white); b.position.y = 1.68; c.position.y = 2; e.position.y = 2.03; station.add(b, c, e); station.scale.setScalar(1.25); } station.position.copy(ST); surf.add(station);
  const marks = [[-5.7, -1.2], [-2.2, 3.4], [-.5, 1.2], [.9, -3], [3.6, -3.5], [-1.5, -3.8], [5.7, 4.3], [1.2, 4.3]], poles = new T.Group(), rays = [];
  const eye = ST.clone().add(new T.Vector3(0, 2.52, 0));
  for (const [x, z] of marks) { const h = ground(x, z), p = solid(new T.CylinderGeometry(.03, .03, 1.2, 6), black); p.position.set(x, h + .6, z); const q = solid(new T.SphereGeometry(.13, 12, 8), red); q.position.set(x, h + 1.22, z); poles.add(p, q);
    const v = new T.Vector3(x, h + 1.22, z).sub(eye), o = new T.Mesh(new T.CylinderGeometry(.018, .018, 1, 6).translate(0, .5, 0), new T.MeshBasicMaterial({ color: '#c1171d', transparent: true, depthTest: false })); o.position.copy(eye); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()); o.userData.l = v.length(); o.renderOrder = 6; rays.push(o); surf.add(o); } surf.add(poles);
  const cp = []; for (let i = 0; i < 64; i++) for (let j = 0; j < 48; j++) { const x = -W / 2 + .15 + (W - .3) * i / 63, z = -D / 2 + .15 + (D - .3) * j / 47; cp.push(x, Math.max(ground(x, z), WATER) + .05, z); }
  const cloud = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(cp, 3)), new T.PointsMaterial({ color: '#c1171d', size: .085 })); surf.add(cloud);
  const axes = new T.Group(); { const m = new T.MeshBasicMaterial({ color: '#c1171d' }), bar = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), o = new T.Mesh(new T.BoxGeometry(l, .05, .05), m); o.position.set((x1 + x2) / 2, .42, (z1 + z2) / 2); o.rotation.y = -Math.atan2(z2 - z1, x2 - x1); axes.add(o); };
    for (const x of [2.45, 4.25, 6.05]) bar(x, .4, x, 4.8); for (const z of [1, 2.65, 4.3]) bar(1.8, z, 6.4, z);
    for (const x of [2.45, 4.25, 6.05]) for (const z of [1, 2.65, 4.3]) { const o = solid(new T.CylinderGeometry(.05, .03, .62, 8), white); o.position.set(x, .32, z); axes.add(o); }
    axes.position.y = .05; } surf.add(axes);
  big.traverse(o => { if (o.isMesh) o.castShadow = true; });

  const floor = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .26 })); floor.position.y = BOTTOM - .02; floor.receiveShadow = true; scene.add(floor);

  /* ---------- состояние: числа плавно идут к цели шага ---------- */
  const ZERO = { asm: 0, mast: 0, az: .74, el: .3, r: 34, y: -1.2, car: 0, a: 0, b: 0, c: 0, core: 0, oreCore: 0, lvl: 0, cone: 0, water: 0, ore: 0, lid: 0, glass: 0, body: 0, flags: 0, house: 0, piles: 0, pipe: 0, pump: 0, home: 0, st: 0, rays: 0, cloud: 0, topo: 0, axes: 0 };
  const lim = (v, m) => Math.min(m, Math.max(-m * .7, v)), v3 = new T.Vector3();
  const cur = { ...ZERO }; let tags = [], tagAt = 0, want = {}, dAz = 0, dEl = 0, dirty = true, last = 0, clock = 0;
  const pop = (o, v) => { o.visible = v > .02; o.scale.setScalar(Math.max(.01, v)); };
  /* ---------- движение ----------
     Камера: пружина без отскока, скорость не рвётся, если нажать другой шаг на полпути.
     Предметы: лишнее уходит сразу, новое появляется по порядку: машина, мачта, бур, результат. */
  const io = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 4, back = t => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2, soft = t => t * t * (3 - 2 * t);
  const ENTER = { car: [.1, 1.5, out], mast: [1.0, 1.2, io], a: [.45, 2.2, soft], b: [.7, 1.9, soft], c: [.95, 1.7, soft], core: [.4, 1.5, io], oreCore: [1.6, .5, out], lvl: [.4, .8, out], cone: [1.3, 2.6, io], water: [.25, 1.1, io], ore: [.5, 1, io], lid: [.1, 1.4, io], glass: [.2, 1.1, io], body: [.9, 1.5, back], flags: [.4, .8, back], piles: [.4, 1.5, io], house: [1.5, .9, back], pipe: [.4, 1.7, io], pump: [.5, .6, back], home: [.4, 1.9, io], st: [.25, .8, back], rays: [.9, 1.9, soft], cloud: [1.1, 2.4, soft], topo: [.5, 1.2, io], axes: [.6, 1, back] };
  const CAM = ['az', 'el', 'r', 'y'], vel = { az: 0, el: 0, r: 0, y: 0 }, tw = {}; let T0 = 0, camAt = 0, camGoal = { ...ZERO }, stiff = 3.1;
  const seg1 = (k, at, dur, to, ease) => (tw[k] ||= []).push({ at: T0 + at, dur, to, ease });
  function plan(next, change) {
    for (const k in tw) delete tw[k]; const lead = change ? 1.15 : cur.asm > .6 ? .95 : 0, g = { ...ZERO, ...next }; g.mast = g.car; let end = lead;
    camAt = T0 + (change ? lead * .55 : 0); camGoal = g; stiff = change ? 2.9 : 3.1;
    const carIn = g.car > cur.car + .5;
    for (const k in ENTER) { if (!(k in cur)) continue; const e = ENTER[k], keep = k === 'car' || k === 'mast' || k === 'water';
      if (change && !(keep && g[k] > 0 && cur[k] > 0) && cur[k] > .001) seg1(k, 0, .42, 0, soft);
      const from = tw[k] ? 0 : cur[k]; if (Math.abs(from - g[k]) < .001) continue;
      if (g[k] < from) { seg1(k, change ? 0 : .02, k === 'lid' || k === 'glass' ? .9 : .42, g[k], io); continue; }
      const wait = carIn && 'abc'.includes(k) ? 1.55 : 0; seg1(k, lead + e[0] + wait, e[1], g[k], e[2]); end = Math.max(end, lead + e[0] + wait + e[1] * .7); }
    /* другая услуга: блок расходится на слои и собирается заново */
    if (change) { seg1('asm', .1, .95, 1, io); seg1('asm', 1.1, 1.25, 0, io); } else if (cur.asm > .001) seg1('asm', 0, 1.7, 0, io);
    return end;
  }
  function advance(dt) {
    T0 += dt; let mv = false;
    for (const k in tw) { const q = tw[k], w = q[0]; if (!w) { delete tw[k]; continue; } mv = true; if (T0 < w.at) continue; if (w.from === undefined) w.from = cur[k]; const u = Math.min(1, (T0 - w.at) / w.dur); cur[k] = w.from + (w.to - w.from) * w.ease(u); if (u >= 1) q.shift(); }
    if (T0 >= camAt) for (const k of CAM) { const d = camGoal[k] - cur[k]; if (Math.abs(d) > .0005 || Math.abs(vel[k]) > .0005) { const h = dt / 2; for (let n = 0; n < 2; n++) { vel[k] += (stiff * stiff * (camGoal[k] - cur[k]) - 2 * stiff * vel[k]) * h; cur[k] += vel[k] * h; } mv = true; } } else mv = true;
    return mv;
  }
  function jump(next) { for (const k in tw) delete tw[k]; Object.assign(cur, ZERO, next); cur.mast = cur.car; camGoal = { ...cur }; for (const k of CAM) vel[k] = 0; }

  /* пыль у устья, пока идёт бурение */
  const PF = 26, puff = new T.InstancedMesh(new T.SphereGeometry(.16, 8, 6), new T.MeshStandardMaterial({ color: '#c4ad8d', transparent: true, opacity: .55, roughness: 1 }), PF); puff.frustumCulled = false; scene.add(puff); let busy = 0;
  function dust(dt) { const on = tw.a && tw.a[0] && tw.a[0].to > cur.a && T0 > tw.a[0].at ? 1 : 0; busy += (on - busy) * Math.min(1, dt * 5); puff.visible = busy > .02; if (!puff.visible) return;
    for (let k = 0; k < PF; k++) { const t = fr(T0 * .7 + hash(k, 5)), an = hash(k, 6) * 6.28, q = t * (.35 + hash(k, 7) * .75); puff.setMatrixAt(k, M.compose(v3.set(HOLE.x - .1 + Math.cos(an) * q * .8, hA.y + .08 + t * .55 * hash(k, 8), HOLE.z + Math.sin(an) * q), q0.identity(), new T.Vector3(1, .8, 1).multiplyScalar(Math.max(.001, busy * Math.sin(t * 3.14) * (.5 + hash(k, 9)))))); } puff.instanceMatrix.needsUpdate = true; }

  function apply() {
    const c = cur; rig.visible = c.car > .01; rig.scale.setScalar(Math.max(.01, Math.min(1, c.car * 2.6)) * 1.2);
    { const off = (1 - c.car) * 3.4; rig.position.set(HOLE.x - Math.cos(.62) * off, hA.y + .01, HOLE.z + Math.sin(.62) * off); for (const w of wheels) w.rotation.z = off * 2.4; mast.rotation.z = (1 - c.mast) * 1.545; for (const q of struts) q.scale.y = .42 + .58 * c.mast; }
    layers.forEach((g, i) => { const f = Math.min(1, Math.max(0, c.asm * 1.6 - (4 - i) * .15)), e = f * f * (3 - 2 * f); if (i) g.position.y = -i * 1.15 * e + 1.7 * e; g.rotation.y = (i - 2) * .16 * e; if (i) g.userData.top.visible = c.asm > .004 || c.lid > .01 && i === 1 && c.glass < .6; }); surf.position.y = c.lid + 1.7 * Math.min(1, c.asm * 1.2) * Math.min(1, c.asm * 1.2); floor.position.y = BOTTOM - .02 - 2.9 * Math.min(1, c.asm * 1.6);
    { const hy = 1.15 + (1 - fr(c.a * 3.02)) * 2.6; head.position.y = hy - 1.8; upper.position.y = hy - 1.8; upper.scale.y = hy; }
    hA.set(c.a * 7); hB.set(c.b * 7); hC.set(c.c * 7);
    core.visible = c.core > .02; const e = c.core; core.position.set(W / 2 + .25 + e * 2.9, 0, HOLE.z - e * 1.9);
    seg.forEach((m, i) => { m.position.y = (-.6 - i * 1.25) * (1 - e) + (1.5 - i * 1.45) * e - .6; m.scale.setScalar(Math.max(.01, e)); });
    oreBand.visible = c.oreCore > .02; oreBand.position.copy(seg[4].position); oreBand.scale.set(e, Math.max(.01, c.oreCore) * e, e);
    lvM.opacity = c.lvl; level.visible = c.lvl > .02; if (level.visible) setLevel(c.cone);
    pipe.visible = c.pipe > .02; pipe.scale.set(.2, Math.max(.01, c.pipe * 2.7), .2); pop(filt, c.pipe > .7 ? (c.pipe - .7) / .3 : 0);
    pop(spout, c.pump); drops.visible = c.pump > .3; if (drops.visible) for (let k = 0; k < DR; k++) { const t = fr(clock * .85 + hash(k, 1)), s = (hash(k, 2) - .5) * .5, z = .65 + t * 1.5 * (1 + s * .4), y = 1.06 - .1 * t - 1.05 * t * t; drops.setMatrixAt(k, M.compose(v3.set(HOLE.x - .12 + s * t * .8, hA.y + Math.max(0, y), HOLE.z + z), q0.identity(), new T.Vector3(1, 1, 1).multiplyScalar(1 + hash(k, 3) * .5))); } drops.instanceMatrix.needsUpdate = true;
    pop(big, c.house); slabF.visible = c.piles > .5; for (const p of piles) { p.visible = c.piles > .02; p.scale.set(.17, Math.max(.01, p.userData.h * c.piles), .17); }
    pop(small, Math.min(1, c.home * 1.6)); line.visible = c.home > .05; line.geometry.setDrawRange(0, Math.floor(lineN * c.home / 48) * 48);
    ore.visible = grid.visible = c.body > .02; ore.scale.set(3.5 * c.body, .62 * c.body, 2.5 * c.body); for (const g of grid.children) g.scale.set(.05, 6.7 * c.body + .01, .05);
    for (const m of fade) { const o = 1 - c.glass * .93; m.opacity = o; const tr = o < .995; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } }
    layers.forEach(g => { g.userData.side.castShadow = c.glass < .5; }); 
    flags.visible = c.flags > .05; flags.position.y = (1 - c.flags) * -1.2; pop(station, c.st); poles.visible = c.st > .5; rays.forEach((o, i) => { const v = Math.min(1, Math.max(0, c.rays * (rays.length + 1) - i)); o.visible = v > .02; o.scale.y = o.userData.l * v; });
    cloud.visible = c.cloud > .01; cloud.geometry.setDrawRange(0, Math.floor(c.cloud * 64) * 48); axes.visible = c.axes > .05; axes.scale.set(1, Math.max(.01, c.axes), 1);
    U.uWater.value = c.water; U.uOre.value = c.ore; U.uLift.value = surf.position.y; U.uTopo.value = c.topo;
    const az = c.az + dAz, el = Math.min(1.35, Math.max(.05, c.el + dEl)), k = (1 + Math.min(1, c.asm * 1.3) * .16) * fit * Math.max(1, 1.12 / cam.aspect);
    v3.set(.3, c.y - .75, 0); cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(c.r * k).add(v3); cam.lookAt(v3);
  }
  /* метка с полем l привязана к слою и едет вместе с ним */
  function labels() { const w = canvas.clientWidth, h = canvas.clientHeight; onTags(tags.map(t => { v3.set(...t.p); if (t.l) v3.y += layers[t.l].position.y; else if (t.l === 0) v3.y += surf.position.y; v3.project(cam); return { x: (v3.x + 1) / 2 * w, y: (1 - v3.y) / 2 * h }; }), T0 >= tagAt); }
  function draw() { dirty = false; apply(); R.render(scene, cam); labels(); }
  /* смена размера стирает холст, поэтому рисуем сразу, без пустого кадра */
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.max(.75, Math.min(devicePixelRatio, 2) * quality)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
  new ResizeObserver(resize).observe(canvas);
  let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; dirty = true; }).observe(canvas);
  /* если устройство не успевает, сначала снижаем чёткость; не помогло — дальше только неподвижные кадры */
  let slow = 0, quality = 1; function tune(dt) { slow = dt > .026 ? slow + 1 : Math.max(0, slow - .5); if (slow > 14 && quality > .5) { quality -= .2; slow = 0; resize(); } else if (slow > 40) { still = true; tagAt = 0; jump(want); dirty = true; } }
  let open = 0, wasOpen = 0;
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!seen || document.hidden) return; let mv = false;
    if (!still) mv = advance(dt);
    if (cur.pump > .3) { if (still) clock = 3.3; else { clock += dt; mv = true; } }
    if (busy > .02 || tw.a) dust(dt);
    if (Math.abs(open - wasOpen) > .001) { wasOpen += (open - wasOpen) * Math.min(1, dt * 7); cur.asm = wasOpen; mv = true; }
    if (mv || dirty) { draw(); if (mv) tune(dt); }
  }
  let p = null; canvas.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); onGrab && onGrab(); });
  canvas.addEventListener('pointermove', e => { if (!p) return; dAz -= (e.clientX - p[0]) * .006; if (e.pointerType === 'mouse') dEl = lim(dEl + (e.clientY - p[1]) * .003, .22); p = [e.clientX, e.clientY]; dirty = true; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => p = null);
  canvas.addEventListener('keydown', e => { const s = { ArrowLeft: -.12, ArrowRight: .12 }[e.key]; if (s) { dAz += s; dirty = true; e.preventDefault(); } });
  requestAnimationFrame(frame);
  return {
    /* сразу готовая картина, без движения */
    set(step) { tags = step.tags || []; tagAt = 0; jump(want = step.s); dirty = true; },
    /* плавный переход; возвращает, через сколько секунд он закончится */
    show(step, change) { cur.az += dAz; cur.el += dEl; dAz = dEl = 0; if (still) { this.set(step); return 0; } tags = step.tags || []; dirty = true; const end = plan(want = step.s, change); tagAt = T0 + end; return end; },
    /* раздвинуть слои на долю 0…1 */
    open(v) { if (!still) open = v; },
  };
}
