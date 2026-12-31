/* Объёмный блок земли на главной: показ услуг. Загружает js/show3d.js, когда блок рядом с экраном.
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

/* ---------- поверхность: пологие холмы, речка, площадка под машину ---------- */
const WATER = -.16;
/* две речки сливаются в одну и выходят через переднюю стенку: полуширина и точки русла */
const RIVERS = [
  [.5, [-7.2, -2.6], [-5.2, -2.3], [-3.9, -.9], [-4.2, .7], [-2.9, 1.8], [-4.2, 3.4], [-4.9, 5.7]],
  [.34, [4.4, -5.7], [3, -4.2], [1, -3.7], [.7, -2.1], [-1.1, -1.6], [-1.2, .1], [-2.9, 1.2]],
];
/* расстояние до воды считаем один раз на сетке с шагом .1 и дальше берём готовое: иначе телефон долго думает */
let field; const FX = 141, FZ = 111;
function river(x, z) {
  if (!field) { field = new Float32Array(FX * FZ).fill(9); for (const [w, ...q] of RIVERS) { const p = new T.CatmullRomCurve3(q.map(([a, b]) => new T.Vector3(a, 0, b))).getSpacedPoints(48);
    for (let j = 0; j < FZ; j++) for (let i = 0; i < FX; i++) { const u = i * .1 - 7, v = j * .1 - 5.5; let d = 1e9; for (let k = 1; k < p.length; k++) { const a = p[k - 1], X = p[k].x - a.x, Z = p[k].z - a.z, t = Math.min(1, Math.max(0, ((u - a.x) * X + (v - a.z) * Z) / (X * X + Z * Z))), e = u - a.x - X * t, f = v - a.z - Z * t; d = Math.min(d, e * e + f * f); } const o = j * FX + i; field[o] = Math.min(field[o], Math.sqrt(d) - w); } } }
  const u = Math.min(FX - 1.001, Math.max(0, (x + 7) * 10)), v = Math.min(FZ - 1.001, Math.max(0, (z + 5.5) * 10)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * FX + i;
  return (field[o] * (1 - a) + field[o + 1] * a) * (1 - b) + (field[o + FX] * (1 - a) + field[o + FX + 1] * a) * b;
}
/* расстояние до кромки с неровным берегом: меньше нуля — русло */
const shore = (x, z) => river(x, z) + (noise(x * 1.3 + 7, z * 1.3) - .5) * .34 + (noise(x * 3.1, z * 3.1 + 5) - .5) * .12;
function ground(x, z) {
  let h = fbm(x * .35 + 4, z * .35 + 9) * .5 - .1;
  h += smooth(-.5, -4.8, z) * (.25 + .75 * noise(x * .38 + 2, z * .38 + 1)) * .95 + smooth(-3.6, -6.4, x) * .28;
  const d = shore(x, z);
  h = h * smooth(-.05, 1.5, d) + .03 - .62 * (1 - smooth(-.42, .26, d));
  const pad = smooth(4, 2.9, Math.hypot(x - 4.2, z - 1.5));
  return h * (1 - pad) + .1 * pad;
}
/* ближайшее сухое место: вешки и флажки не должны стоять в воде */
const dry = (x, z) => { for (let r = 0; r < 3; r += .15) for (let a = 0; a < 6.28; a += .5) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (Math.abs(X) < W / 2 - .2 && Math.abs(Z) < D / 2 - .2 && shore(X, Z) > .45) return [X, Z]; } return [x, z]; };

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

/* ---------- материал: порода с фактурой и рельефом прямо в шейдере, без картинок ---------- */
const GLSL_TOOLS = `#include <common>
varying vec3 vW; varying vec3 vN; varying float vT;
uniform float uPat,uWater,uOre,uTopo,uLift;
float gH=0.,gR=.95;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
/* x: до центра камня, y: до края, z: номер камня */
vec3 vor(vec2 p){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j);vec2 r=o+h2(g+o)*.8+.1-f;float d=length(r);if(d<a){b=a;a=d;id=h1(g+o+5.);}else if(d<b)b=d;}return vec3(a,b-a,id);}
/* расстояние до оси рудной жилы */
float ore(vec2 q){return abs(q.y+q.x*.34+5.75+(ns(q*1.7)-.5)*.6)+(ns(q*7.)-.5)*.1;}
/* галька: цвет камня и его выпуклость */
vec4 pebble(vec2 p,float share){vec3 v=vor(p);float R=(.24+.22*fract(v.z*7.))*step(v.z,share);float k=smoothstep(R,R-.07,v.x);vec3 c=mix(vec3(.30,.27,.24),vec3(.55,.47,.37),fract(v.z*13.));c=mix(c,vec3(.40,.22,.15),step(.78,fract(v.z*29.)));return vec4(c,k*(1.-.75*v.x*v.x/(R*R+.001)));}
/* скала Баянаула: розовато-серый гранит, пологие трещины-плиты, лишайник */
vec3 cliff(vec2 p,float y,float up){float n=ns(p*2.3),m=ns(p*9.+y*4.),b=fract(y*1.9+n*.8+ns(p*.7)*1.2),br=smoothstep(.25,.62,ns(p*1.6+y*1.3+21.)),j=1.-(1.-smoothstep(0.,.045,min(b,1.-b)))*br,js=smoothstep(0.,.34,b);vec3 v=vor(p*.95+vec2(n,m)*.5);float e=1.-(1.-smoothstep(0.,.03,v.y))*(1.-br)*.8;
  vec3 c=mix(vec3(.27,.215,.18),vec3(.43,.36,.31),n*.6+m*.4);c*=.86+.28*ns(p*27.+y*20.);c=mix(c,vec3(.13,.125,.095),smoothstep(.56,.75,ns(p*3.1+y*2.+9.))*.65);c=mix(c,vec3(.40,.26,.09),smoothstep(.72,.8,ns(p*6.+y*3.+3.))*.4);
  gH+=.05*j+.07*js+.03*e+.06*m+.05*n+.02*ns(p*18.+y*11.);return c*mix(.55,1.,j)*mix(.70,1.,js)*mix(.6,1.,e);}`;
/* uPat: 1 почва и трава, 2 суглинок, 3 песок с галькой, 4 выветрелый гранит, 5 гранит с рудной жилой, 6 валун, 7 вода озера */
const GLSL_COLOR = `#include <color_fragment>
{ vec3 an=abs(vN); vec3 c=diffuseColor.rgb; bool wall=uPat<5.5&&(uPat>1.5||an.y<.02); vec2 p=vW.xz;
  vec2 q=an.y>.5?p:an.x>an.z?vec2(vW.z+20.,vW.y):vec2(vW.x,vW.y); float fine=ns(q*31.);
  if(uPat>6.5){float d=vT;c=mix(vec3(.115,.150,.095),vec3(.012,.070,.082),smoothstep(.02,.36,d));diffuseColor.a=smoothstep(-.01,.16,d)*.93;gH=.012*ns(p*vec2(5.,8.))+.006*ns(p*vec2(13.,17.));gR=.07;}
  else if(uPat>5.5)c=cliff(p*1.7+vW.y,vW.y*1.6,vN.y);
  else if(!wall){ float y=vW.y-uLift,n=ns(p*1.1),m=ns(p*5.);
    vec3 g=mix(vec3(.085,.125,.030),vec3(.20,.215,.060),n*.55+m*.45);g=mix(g,vec3(.33,.27,.115),smoothstep(.5,.85,ns(p*.62+3.))*.75);g*=.62+.42*ns(p*13.)+.36*ns(p*vec2(37.,33.));gH=.030*ns(p*15.)+.03*m;
    /* колея и утоптанная площадка у машины */
    vec2 a=p-vec2(6.5,-.9);float u=dot(a,vec2(-.814,.581)),w=abs(dot(a,vec2(.581,.814)));float tr=smoothstep(.20,.12,abs(w-.70))*smoothstep(-.2,.3,u)*smoothstep(8.6,6.,u);float mud=max(tr*.95,smoothstep(1.5,.5,length(a-vec2(-.5,.2))+m*.5)*.8)*smoothstep(.12,.5,m+tr*.45);
    vec3 dirt=mix(vec3(.15,.10,.062),vec3(.27,.195,.125),ns(p*8.))*(.75+.5*fine);g=mix(g,dirt,mud);gH-=tr*.04;gH+=tr*.03*step(.5,fract(u*7.+w*2.));
    /* берег */
    float sh=smoothstep(.07,-.09,y+(m-.5)*.16+(n-.5)*.10);g=mix(g,mix(vec3(.31,.25,.155),vec3(.20,.165,.115),smoothstep(-.10,-.17,y))*(.7+.5*fine),sh);vec4 gal=pebble(p*6.,.5*sh);g=mix(g,gal.rgb*.95,step(.01,gal.a)*sh);
    float k=smoothstep(.62,.85,(1.-vN.y)*2.2+(m-.5)*.3)*step(.05,y);if(k>.01){float h0=gH;gH=0.;vec3 rc=cliff(p,y,vN.y);gH=mix(h0,gH,k);g=mix(g,rc,k);}
    c=g; float ct=1.-abs(fract(vW.y*5.+.4)-.5)*2.,cf=fwidth(vW.y*5.)*2.;c=mix(c,vec3(1.),smoothstep(1.-cf*1.3-.02,1.-cf*.3,ct)*uTopo*.95);
  } else {
    if(uPat<1.5){float b=ns(q*3.);c=mix(vec3(.045,.030,.020),vec3(.155,.095,.055),smoothstep(.05,.95,vT+(b-.5)*.6));c*=.55+.5*ns(q*11.)+.45*fine;
      vec4 s=pebble(q*5.5,.16);c=mix(c,s.rgb*.8,step(.01,s.a));gH=.05*ns(q*11.)+.02*fine+.04*s.a;
      float rt=smoothstep(.05,.015,abs(ns(vec2(q.x*8.+ns(q*3.)*2.,q.y*1.6))-.5))*smoothstep(.75,.1,vT);c=mix(c,vec3(.27,.19,.11),rt*.7);
      c=mix(c,vec3(.10,.13,.035),smoothstep(.10,.02,vT-.09*ns(vec2(q.x*17.,1.))));}
    else if(uPat<2.5){float b=ns(vec2(q.x*.5,q.y*8.+ns(q*1.2)*2.4));c=mix(vec3(.27,.145,.066),vec3(.43,.265,.135),b*.75+.25*ns(q*4.));c*=.80+.22*fine+.16*ns(q*14.);
      vec3 v=vor(q*vec2(1.5,.8)+ns(q*2.4)*.5);float cr=smoothstep(.03,.0,v.y)*smoothstep(1.05,.2,vT)*smoothstep(.45,.65,ns(q*.9+27.));c*=1.-.55*cr;c=mix(c,vec3(.60,.52,.42),smoothstep(.83,.90,ns(q*7.5+4.))*.7);c=mix(c,vec3(.33,.12,.035),smoothstep(.68,.86,ns(q*2.1+8.))*.4);gH=.03*b+.02*ns(q*14.)-.05*cr;}
    else if(uPat<3.5){float b=ns(vec2(q.x*.6,(q.y-q.x*.16)*11.+ns(q*.9)*2.));c=mix(vec3(.40,.285,.145),vec3(.58,.45,.27),b*.7+.3*ns(q*2.));c*=.82+.36*fine;gH=.018*b+.012*fine;
      float len=smoothstep(.42,.60,ns(vec2(q.x*.42+7.,q.y*2.1))+(vT-.5)*.35);vec4 s=pebble(q*vec2(3.7,5.2),.35+.6*len),t=pebble(q*vec2(8.,10.)+3.,.16+.6*len);
      c*=1.-.28*len;c=mix(c,t.rgb*(.55+.6*t.a),smoothstep(0.,.25,t.a));gH+=.02*t.a;c=mix(c,s.rgb*(.5+.65*s.a),smoothstep(0.,.25,s.a));gH+=.075*s.a;gR=.9;}
    else if(uPat<4.5){vec3 v=vor(q*vec2(1.25,2.5)+vec2(q.y*.35,ns(q*1.1+5.)*.5)+ns(q*6.)*.10);float gap=.05+.16*(1.-vT)*ns(q*1.7+2.),e=smoothstep(gap*.55,gap,v.y);vec3 bl=mix(vec3(.24,.18,.14),vec3(.41,.345,.295),v.z*.7+.3*ns(q*3.));bl*=.72+.3*ns(q*17.)+.3*fine;bl=mix(bl,vec3(.30,.15,.07),smoothstep(.55,.8,ns(q*2.6+6.))*.45);
      c=mix(vec3(.17,.105,.06)*(.6+.8*ns(q*24.)),bl,e);gH=.10*e+.03*ns(q*9.)+.012*fine+.04*v.z*e;}
    else{vec3 v=vor(q*vec2(.42,.95)+vec2(q.y*.3,ns(q*.6+4.)*.35));float s=ns(q*26.),k=ns(q*23.+9.),e=1.-(1.-smoothstep(.0,.024,v.y))*smoothstep(.35,.6,ns(q*1.1+17.));c=mix(vec3(.25,.215,.20),vec3(.34,.29,.265),v.z*.6+.4*ns(q*2.));c=mix(c,vec3(.46,.285,.225),smoothstep(.55,.72,s)*.75);c=mix(c,vec3(.055,.05,.05),smoothstep(.27,.17,k)*.85);c=mix(c,vec3(.58,.56,.53),smoothstep(.27,.16,s)*.55);
      float qv=smoothstep(.05,.0,abs(fract(q.y*.42-q.x*.23+ns(q*.9)*.35)-.5)*2.)*smoothstep(.5,.62,ns(q*.8+31.));c=mix(c,vec3(.52,.49,.46),qv*.7);c*=mix(.55,1.,e);gH=.07*e+.03*ns(q*5.)+.010*s;
      if(an.y<.5){float d=ore(an.x>an.z?vec2(6.5-(5.-vW.z)*.72,vW.y):q),o=smoothstep(.17,.13,d);c=mix(c,c*vec3(1.05,.66,.42),smoothstep(.55,.12,d)*.8);vec3 oc=mix(vec3(.22,.075,.022),vec3(.50,.20,.045),ns(q*9.));float fl=smoothstep(.66,.78,ns(q*21.+2.));oc=mix(oc,vec3(.95,.66,.22),fl*.8);c=mix(c,oc*(.9+.35*uOre),o);gR=mix(gR,.42,o*fl);gH+=.05*o;}}
    /* на границе слоёв тень, книзу темнее */
    if(an.y<.5&&vT>0.)c*=mix(.62,1.,smoothstep(0.,.07,vT+.03*(fine-.5)))*mix(.74,1.,smoothstep(-7.4,-.6,vW.y));
    if(uPat>2.5&&uPat<3.5){c=mix(c,mix(c*vec3(.22,.55,.92),vec3(.02,.17,.33),.42),uWater*.94);gR=mix(gR,.28,uWater);}
  }
  diffuseColor.rgb=c; }`;
const GLSL_BUMP = `#include <normal_fragment_maps>
{ vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float dt=dot(a,r1);vec2 g=vec2(dFdx(gH),dFdy(gH));vec3 m=abs(dt)*normal-sign(dt)*(g.x*r1+g.y*r2);if(dot(m,m)>0.)normal=normalize(mix(normal,normalize(m),clamp(.013/max(length(a),length(b)),.3,.85))); }`;
function material(U, color, o = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: o.rough ?? .8, metalness: o.metal || 0 }), pat = { value: o.pat || 0 };
  if (!o.pat) return m;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uPat: pat });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; varying vec3 vW; varying vec3 vN; varying float vT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
 vec4 wp=vec4(position,1.); vec3 wn=normal;
#ifdef USE_INSTANCING
 wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
#endif
 vW=(modelMatrix*wp).xyz; vN=normalize(mat3(modelMatrix)*wn); vT=aT;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', GLSL_TOOLS).replace('#include <color_fragment>', GLSL_COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', GLSL_BUMP);
  };
  return m;
}

/* ---------- готовые модели: Урал, дома, юрта, сосны, камни ----------
   Файлы сделаны скриптами Blender: положение, нормаль, цвет, затенение, шероховатость, металл. */
const unzip = async u => {
  const res = await fetch(new URL(u, import.meta.url)); if (!res.ok) throw new Error(u + ': ' + res.status);
  const b = await res.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
};
function parse(b) {
  const n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), out = {}; let at = 4 + n;
  for (const { g, v, i, s } of list) {
    const d = new Int16Array(b, at, v * 3), P = new Int16Array(v * 4); for (let a = 0; a < 3; a++) for (let k = 0, sum = 0; k < v; k++) P[k * 4 + a] = sum = (sum + d[a * v + k]) << 16 >> 16;
    const o = at + v * 6, weave = (A, off, C) => { const src = new A(b, off, v * 3), t = new A(v * 4); for (let k = 0; k < v; k++) for (let a = 0; a < 3; a++) t[k * 4 + a] = src[a * v + k]; return new T.BufferAttribute(t, 4, true); };
    const ix = o + v * 9, z = new DataView(b, ix, i * 2), I = new Uint16Array(i); for (let k = 0, sum = 0; k < i; k++) { const q = z.getUint16(k * 2, true); sum += (q >>> 1) ^ -(q & 1); I[k] = sum; }
    const G = out[g] = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 4, true)); G.setAttribute('normal', weave(Int8Array, o)); G.setAttribute('color', weave(Uint8Array, o + v * 3)); G.setAttribute('aM', weave(Uint8Array, o + v * 6)); G.setIndex(new T.BufferAttribute(I, 1));
    G.userData.s = s; G.boundingSphere = new T.Sphere(new T.Vector3(), 1.8); at = ix + i * 2; at += -(at - 4 - n) & 3;
  }
  return out;
}
let models; const loadModels = () => models ||= Promise.all(['../media/3d/ural.bin?v=114e8dac', '../media/3d/predmety.bin?v=bae28472'].map(unzip)).then(l => Object.assign({}, ...l.map(parse)));
/* краска, металл, стекло: всё записано в вершинах; vary делает деревья чуть разными */
function painted(vary) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM; varying vec3 vM;').replace('#include <color_vertex>', `vColor=vec4(pow(color.rgb,vec3(2.2)),1.); vM=aM;${vary ? '\n#ifdef USE_INSTANCING\n float rr=fract(instanceMatrix[3].x*7.31+instanceMatrix[3].z*3.7); vColor.rgb*=mix(vec3(.72,.80,.78),vec3(1.30,1.18,.86),rr);\n#endif' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vM.x; reflectedLight.indirectSpecular*=vM.x; reflectedLight.directDiffuse*=mix(1.,vM.x,.35); reflectedLight.directSpecular*=vM.x;');
  };
  return m;
}
/* небо и земля вокруг: их отражают краска, стёкла, металл и вода */
function surroundings(R) {
  const S = new T.Scene(), g = new T.SphereGeometry(10, 32, 24), p = g.attributes.position, c = [], a = new T.Color(), top = new T.Color('#6f9cc9'), mid = new T.Color('#e6edf0'), low = new T.Color('#8b7c66'), dark = new T.Color('#4c4438');
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; y > 0 ? a.copy(mid).lerp(top, Math.min(1, y * 1.5)) : a.copy(low).lerp(dark, Math.min(1, -y * 2)); c.push(a.r, a.g, a.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); S.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const sun = new T.Mesh(new T.SphereGeometry(.9, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(14, 12, 9) })); sun.position.set(-4, 7.4, 5.1); S.add(sun);
  const cloud = new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.2, 2.2) }); for (const [x, y, z, w] of [[6, 5, 4, 3], [-7, 3.5, -3, 4], [2, 6, -6, 4]]) { const o = new T.Mesh(new T.SphereGeometry(1, 12, 8), cloud); o.position.set(x, y, z); o.scale.set(w, .7, w * .6); S.add(o); }
  const gen = new T.PMREMGenerator(R), t = gen.fromScene(S, .02).texture; gen.dispose(); return t;
}

/* ---------- геометрия слоя: верх и четыре стенки ---------- */
function slab(top, bot, NX, NZ) {
  const P = [], I = [], X = i => -W / 2 + W * i / NX, Z = j => -D / 2 + D * j / NZ;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) P.push(X(i), top(X(i), Z(j)), Z(j));
  const w = NX + 1;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const Q = [], N = [], K = [], D01 = [];
  const wall = (n, f, nx, nz, flip) => { const s = Q.length / 3; for (let i = 0; i <= n; i++) { const [x, z] = f(i); Q.push(x, top(x, z), z, x, bot(x, z), z); N.push(nx, 0, nz, nx, 0, nz); D01.push(0, 1); }
    for (let i = 0; i < n; i++) { const a = s + i * 2; flip ? K.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : K.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  wall(NX, i => [X(i), D / 2], 0, 1, false); wall(NX, i => [X(i), -D / 2], 0, -1, true);
  wall(NZ, j => [W / 2, Z(j)], 1, 0, true); wall(NZ, j => [-W / 2, Z(j)], -1, 0, false);
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); s.setAttribute('aT', new T.Float32BufferAttribute(D01, 1)); s.setIndex(K);
  return [g, s];
}
const TOPS = []; // верх и стенки слоёв считаем один раз
export async function start(canvas, onTags, { fit = 1.28, still = false, onGrab } = {}) {
  const A = await loadModels();
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const U = { uWater: { value: 0 }, uOre: { value: 0 }, uTopo: { value: 0 }, uLift: { value: 0 } }, mat = (c, o) => material(U, c, o), fade = [];
  R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 120); cam.zoom = 1.04; /* то же число стоит в css у картинки-заготовки (.v3 img) */
  const hemi = new T.HemisphereLight('#dfeaf2', '#8d7f6d', .5), sun = new T.DirectionalLight('#ffe6c4', 3.5);
  sun.position.set(-7, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -14, right: 15, top: 12, bottom: -15, near: 1, far: 48 });
  scene.add(hemi, sun); scene.environment = surroundings(R); scene.environmentIntensity = .75;
  /* модель из файла */
  const paint = painted(), model = (g, k = 1) => { const o = new T.Mesh(A[g], paint); o.scale.setScalar(A[g].userData.s * k); o.castShadow = o.receiveShadow = true; const w = new T.Group(); w.add(o); return w; };

  const solid = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  /* земля */
  const layers = LAYERS.map((L, i) => {
    const [g, s] = TOPS[i] ||= slab(L.top, bottomOf(i), NX, NZ), G = new T.Group();
    const sideM = mat(L.side || L.clay, { pat: L.pat }), topM = mat(L.clay, { pat: L.pat });
    const a = new T.Mesh(g, topM), b = new T.Mesh(s, sideM); a.receiveShadow = b.receiveShadow = true; a.castShadow = b.castShadow = true;
    if (i) a.visible = false;
    if (i) fade.push(sideM); G.add(a, b); G.userData = { top: a, side: b }; scene.add(G); return G;
  });
  const surf = layers[0];

  /* вода: зеркало на весь блок, земля закрывает его везде, кроме русла; на срезе видна толща воды */
  { const nx = 130, nz = 100, w = nx + 1, P = [], T1 = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -W / 2 + W * i / nx, z = -D / 2 + D * j / nz; P.push(x, WATER, z); T1.push(WATER - ground(x, z)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; if (Math.max(T1[a], T1[a + 1], T1[a + w], T1[a + w + 1]) > 0) I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const edge = (n, f) => { for (let i = 0; i < n; i++) { const [x, z] = f(i), [X, Z] = f(i + 1), g = ground(x, z), G = ground(X, Z); if (g >= WATER && G >= WATER) continue; const k = P.length / 3; P.push(x, WATER, z, X, WATER, Z, x, Math.min(g, WATER), z, X, Math.min(G, WATER), Z); T1.push(.3, .3, .3, .3); I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } };
    edge(nx, i => [-W / 2 + W * i / nx, D / 2 + .004]); edge(nx, i => [W / 2 - W * i / nx, -D / 2 - .004]); edge(nz, i => [-W / 2 - .004, -D / 2 + D * i / nz]); edge(nz, i => [W / 2 + .004, D / 2 - D * i / nz]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(T1, 1)); g.setIndex(I); g.computeVertexNormals();
    const m = mat('#3f8299', { pat: 7 }); m.transparent = true; const o = new T.Mesh(g, m); o.receiveShadow = true; surf.add(o); }

  /* сосны, валуны, трава */
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), UP = new T.Vector3(0, 1, 0);
  const spots = [], leafy = [], bushes = [], stones = [], M = new T.Matrix4(), q0 = new T.Quaternion();
  /* лес растёт пятнами: сосны выше по склону, берёзы на опушке и у воды, кусты вдоль берега */
  const free = (x, z) => Math.hypot(x - 4.2, z - 1.8) > 3.9 && !(x > 1.5 && z > 1) && Math.hypot(x + 1.35, z - 4) > 1.05;
  for (let n = 0; n < 9000 && spots.length + leafy.length < 210; n++) {
    const x = (rnd() - .5) * (W - .6), z = (rnd() - .5) * (D - .6), d = shore(x, z), wood = noise(x * .5 + 11, z * .5 + 3) + smooth(1, -4, z) * .35;
    if (d < .3 || !free(x, z) || wood < .63 + rnd() * .22 || (z > .8 && rnd() > .3)) continue;
    /* не заслонять речку: за деревом, если смотреть от зрителя, не должно быть воды */
    let hides = false; for (let k = .4; k < 2.6; k += .3) hides ||= shore(x - k * .67, z - k * .74) < 0; if (hides && z > -3 && rnd() > .1) continue;
    const birch = noise(x * .8 + 30, z * .8) + smooth(1.8, .3, d) * .35 + (rnd() - .5) * .3 > .68, s = birch ? .5 + rnd() * .35 : .5 + rnd() * .7, gap = birch ? .36 : .29;
    if (spots.some(p => Math.hypot(p[0] - x, p[2] - z) < gap) || leafy.some(p => Math.hypot(p[0] - x, p[2] - z) < gap)) continue; (birch ? leafy : spots).push([x, ground(x, z), z, s]);
  }
  for (let n = 0; n < 4000 && bushes.length < 70; n++) { const x = (rnd() - .5) * (W - .4), z = (rnd() - .5) * (D - .4), d = shore(x, z); if (d < .16 || d > .75 || !free(x, z) || noise(x * 1.1, z * 1.1 + 40) < .45) continue; bushes.push([x, ground(x, z), z, .5 + rnd() * .6]); }
  const many = (g, m, list, put) => { const k = A[g] ? A[g].userData.s : 1, o = new T.InstancedMesh(A[g] || g, m, list.length); list.forEach((v, i) => { const [x, y, z, sx, sy, sz, a] = put(v, i); o.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q0.setFromAxisAngle(UP, a), new T.Vector3(sx * k, sy * k, sz * k))); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; surf.add(o); return o; };
  const needles = painted(true); ['pineA', 'pineB'].forEach((g, e) => many(g, needles, spots.filter((_, i) => i % 2 === e), ([x, h, z, s], i) => [x, h - .04, z, s, s * 1.12, s, i * 2.4]));
  /* лиственное дерево и куст: ствол и облака мелких листьев */
  function leaves(clumps, trunk, tone) {
    const P = [], N = [], C = [], K = [], v = new T.Vector3(), t = new T.Vector3(), b = new T.Vector3();
    if (trunk) for (let k = 0; k < 9; k++) { const y0 = trunk * k / 9, y1 = trunk * (k + 1) / 9, r0 = .034 * (1 - k / 11), r1 = .034 * (1 - (k + 1) / 11), q = k % 3 === 1 ? .42 : .86; for (let a = 0; a < 6; a++) { const A0 = a * 1.0472, A1 = A0 + 1.0472, e = [[A0, y0, r0], [A1, y1, r1], [A1, y0, r0], [A0, y0, r0], [A0, y1, r1], [A1, y1, r1]]; for (const [an, y, R] of e) { P.push(Math.cos(an) * R, y, Math.sin(an) * R); N.push(Math.cos(an), 0, Math.sin(an)); C.push(q, q * .97, q * .9, 1); K.push(.9, .8, 0); } } }
    for (const [cx, cy, cz, R, cnt] of clumps) for (let k = 0; k < cnt; k++) {
      const u = rnd() * 2 - 1, an = rnd() * 6.283, r = Math.pow(rnd(), .4), q = Math.sqrt(1 - u * u); v.set(q * Math.cos(an), u, q * Math.sin(an)); const px = cx + v.x * R * r, py = cy + v.y * R * r * .85, pz = cz + v.z * R * r;
      t.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize(); b.crossVectors(t, v).normalize(); const sz = .045 + rnd() * .04, f = rnd(), ao = .45 + .55 * r * (.6 + .4 * (u * .5 + .5));
      for (const [i, j] of [[-1, 0], [1, 0], [0, 1.5]]) { P.push(px + (t.x * i + b.x * j) * sz, py + (t.y * i + b.y * j) * sz, pz + (t.z * i + b.z * j) * sz); N.push(v.x * .8, v.y * .8 + .35, v.z * .8); C.push(tone[0] + f * .10, tone[1] + f * .09, tone[2] + f * .03, 1); K.push(ao, .75, 0); } }
    const g = new T.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C], ['aM', K]]) g.setAttribute(n, new T.Float32BufferAttribute(a, n === 'color' ? 4 : 3)); return g;
  }
  const leafM = painted(true); leafM.side = T.DoubleSide;
  const birchA = leaves([[0, 1.42, 0, .2, 70], [.12, 1.18, .05, .27, 120], [-.13, 1.08, -.06, .27, 120], [.05, .9, -.15, .28, 120], [-.04, .82, .16, .27, 110], [.19, .78, -.02, .22, 80], [-.2, .74, .03, .2, 70]], 1.35, [.43, .58, .20]);
  const birchB = leaves([[.03, 1.6, 0, .17, 60], [-.05, 1.38, .06, .23, 100], [.1, 1.2, -.05, .25, 110], [-.12, 1.02, -.04, .26, 110], [.08, .86, .12, .25, 100], [0, .68, -.1, .2, 70]], 1.5, [.50, .62, .22]);
  const bush = leaves([[0, .14, 0, .19, 80], [.15, .1, .06, .14, 50], [-.13, .11, -.07, .15, 50]], 0, [.38, .50, .20]);
  [birchA, birchB].forEach((g, e) => many(g, leafM, leafy.filter((_, i) => i % 2 === e), ([x, h, z, s], i) => [x, h - .03, z, s, s, s, i * 2.4]));
  many(bush, leafM, bushes, ([x, h, z, s], i) => [x, h - .02, z, s, s, s, i * 1.7]);
  for (let n = 0; n < 1500 && stones.length < 60; n++) { const x = (rnd() - .5) * (W - 1), z = (rnd() - .5) * (D - 1), h = ground(x, z); const d = shore(x, z); if (h < -.3 || Math.hypot(x - 4.2, z - 1.5) < 3.5 || (d > .5 && rnd() > .08)) continue; stones.push([x, h, z, .04 + rnd() * rnd() * .15]); }
  const rockM = mat('#a59b90', { pat: 6 }); ['rockA', 'rockB'].forEach((g, e) => many(g, rockM, stones.filter((_, i) => i % 2 === e), ([x, h, z, s], i) => [x, h + s * .2, z, s, s * .95, s, x * 7]));
  { /* пучки травы */ const v = [], c = [], n = []; for (let k = 0; k < 5; k++) { const a = k * 1.257, b = a + 1.5, X = Math.cos(a), Z = Math.sin(a), l = .7 + (k % 3) * .2; v.push(Math.cos(b) * .13, 0, Math.sin(b) * .13, -Math.cos(b) * .13, 0, -Math.sin(b) * .13, X * .5, l, Z * .5); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); c.push(.13, .16, .045, .13, .16, .045, .36, .34, .13); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const list = []; for (let k = 0; k < 9000 && list.length < 2200; k++) { const x = (rnd() - .5) * (W - .1), z = (rnd() - .5) * (D - .1), h = ground(x, z), e = noise(x * .9 + 3, z * .9); if (h < 0 || e < .42) continue; const dx = x - HOLE.x, dz = z - HOLE.z, u = -dx * .814 + dz * .581, w = Math.abs(dx * .581 + dz * .814); if (u > -.3 && u < 7 && w < .95) continue; list.push([x, h, z, .06 + rnd() * .09]); }
    const o = many(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }), list, ([x, h, z, s], i) => [x, h - .01, z, s, s, s, i]); o.castShadow = false; }

  const white = mat('#e6e1d6'), red = mat('#b3161b', { rough: .42 }), black = mat('#26292c', { rough: .6 }), grey = mat('#7b8084', { rough: .7 });
  const yurt = model('yurt', 1.1); yurt.position.set(-1.35, ground(-1.35, 4) - .02, 4); yurt.rotation.y = .35; surf.add(yurt);

  /* ---------- буровая УРБ на шасси Урал: начало координат в устье скважины, машина уходит в -x ---------- */
  const rig = new T.Group(), wheels = [], body = model('body'), jack = model('jack'), mast = model('mast'), head = model('head'), KU = .585;
  rig.add(body, jack, mast); mast.position.set(-.33 * KU, 3.3 * KU, 0); const HX = .33 * KU, HY = 3.3 * KU;
  for (const x of [-6.4, -2.85, -1.45]) for (const s of [-1, 1]) { const w = model('wheel'); w.position.set(x * KU, .62 * KU, s * KU); w.rotation.y = s > 0 ? Math.PI : 0; w.userData.s = -s; rig.add(w); wheels.push(w); }
  const chrome = mat('#d5d8da', { rough: .18, metal: 1 }), ochre = mat('#c79a3c', { rough: .5 }), iron = mat('#8d9296', { rough: .4, metal: .8 });
  const upper = solid(new T.CylinderGeometry(.042, .042, 1, 14).translate(0, -.5, 0), iron); mast.add(upper, head); head.position.x = upper.position.x = HX;
  /* два гидроцилиндра поднимают мачту: корпус на раме, шток тянется к мачте */
  const rams = [-1, 1].map(s => { const g = new T.Group(), a = solid(new T.CylinderGeometry(.05, .05, .95, 14).translate(0, .475, 0), ochre), b = solid(new T.CylinderGeometry(.028, .028, 1, 12).translate(0, .5, 0), chrome); g.add(a, b); g.position.set(-1.1 * KU, 1.55 * KU, s * .31 * KU); rig.add(g); return { g, b }; });
  const aim = new T.Vector3(); function lift() { const a = mast.rotation.z, x = .28 * KU, y = 1.2 * KU; for (const { g, b } of rams) { aim.set(mast.position.x + x * Math.cos(a) - y * Math.sin(a) - g.position.x, HY + x * Math.sin(a) + y * Math.cos(a) - g.position.y, 0); const l = aim.length(); g.quaternion.setFromUnitVectors(UP, aim.divideScalar(l)); b.scale.y = l; } }
  rig.rotation.y = .62; rig.position.set(HOLE.x, ground(HOLE.x, HOLE.z) + .01, HOLE.z); surf.add(rig);

  /* ---------- скважины на гранях блока ---------- */
  const casing = mat('#33383c', { rough: .45, metal: .6 }), blue = mat('#2f86b8', { rough: .4 }), steel = mat('#bcc4c8', { rough: .3, metal: .7 });
  const unit = new T.CylinderGeometry(1, 1, 1, 16).translate(0, -.5, 0);
  function hole(x, z) {
    const y = ground(x, z), g = new T.Group(), bore = new T.Mesh(unit, casing), rod = new T.Mesh(unit, red), bit = solid(new T.ConeGeometry(.14, .32, 10).rotateX(Math.PI), black), cap = solid(new T.CylinderGeometry(.13, .13, .32, 12), red);
    const ox = x > W / 2 - .01 ? .04 : 0, oz = ox ? 0 : .04; bore.position.set(x, y, z); rod.position.set(x + ox * 2, y, z + oz * 2); cap.position.set(x, y + .14, z); g.add(bore, rod, bit, cap); scene.add(g);
    return { y, set(d, ox1 = 1) { g.visible = d > .02; bore.scale.set(.15, Math.max(.01, d), .15); rod.scale.set(.07, Math.max(.01, d), .07); bit.position.set(x + ox, y - d, z + oz); cap.visible = !ox; } };
  }
  const hA = hole(HOLE.x, HOLE.z), hB = hole(2.2, D / 2), hC = hole(-2.9, D / 2);

  /* керн: пять образцов по слоям, поднимаются рядом со скважиной */
  const core = new T.Group(), seg = []; LAYERS.forEach((L, i) => { const m = solid(new T.CylinderGeometry(.5, .5, 1.12, 32), mat(L.clay, { pat: L.pat })); core.add(m); m.geometry.setAttribute('aT', new T.Float32BufferAttribute(m.geometry.attributes.uv.array.filter((_, k) => k % 2).map(v => .95 - v * .8), 1)); seg.push(m); });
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

  /* дом и сваи до прочного слоя */
  const big = model('house'); big.position.set(4.25, .1, 2.75); scene.add(big);
  const slabF = solid(new T.BoxGeometry(4, .22, 3.7), grey); slabF.position.set(4.35, .02, 3.02); scene.add(slabF);
  const piles = []; for (const [x, z] of [[W / 2, 1.6], [W / 2, 3], [W / 2, 4.4], [2.9, D / 2], [4.2, D / 2], [5.5, D / 2]]) { const o = new T.Mesh(unit, steel); o.position.set(x, ground(x, z) - .02, z); o.userData.h = ground(x, z) - LAYERS[3].top(x, z) + .45; piles.push(o); scene.add(o); }
  const small = model('small'); small.position.set(2.7, .1, 2.9); scene.add(small);
  const line = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[HOLE.x - .1, .2, HOLE.z + .4], [6, .2, .6], [5, .2, 2.2], [3.8, .2, 2.7]].map(v => new T.Vector3(...v))), 60, .06, 8), blue); scene.add(line); const lineN = line.geometry.index.count;

  /* рудное тело внутри блока и сетка скважин */
  const oreG = new T.SphereGeometry(1, 60, 36); { const p = oreG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .86 + fbm(x * 1.6 + 5, z * 1.6 + y + 5) * .4; p.setXYZ(i, x * k, y * k, z * k); } oreG.computeVertexNormals(); }
  const ore = new T.Mesh(oreG, mat('#a94f1c', { rough: .55 })); ore.position.set(-.2, -4.5, .2); ore.rotation.z = -.32; scene.add(ore);
  const grid = new T.Group(), GP = []; for (const x of [-3.6, -.4, 2.8]) for (const z of [-2.4, .2, 2.8]) GP.push([x, z]);
  for (const [x, z] of GP) { const o = new T.Mesh(unit, black); o.position.set(x, 0, z); grid.add(o); } scene.add(grid);
  const flags = new T.Group(); for (const [x, z] of [[-4.8, -2.9], [-.4, 3.2], [1, 1.6], [-1.6, 1.2], [5.9, -3.2], [1.3, -2.6], [-1.7, -2.7]].map(p => dry(...p))) { const h = ground(x, z), p = solid(new T.CylinderGeometry(.03, .03, 1.1, 6), black); p.position.set(x, h + .55, z); const f = solid(new T.BoxGeometry(.42, .24, .03), red); f.position.set(x + .22, h + .98, z); flags.add(p, f); } surf.add(flags);

  /* геодезия: тахеометр, лучи, точки съёмки, оси */
  const ST = new T.Vector3(4.3, .1, 1.7), station = model('station', 1.25); station.position.copy(ST); surf.add(station);
  const marks = [[-5.7, -1.2], [-2.2, 3.4], [-.5, 1.2], [.9, -3], [3.6, -3.5], [-1.5, -3.8], [5.7, 4.3], [1.2, 4.3]].map(p => dry(...p)), poles = new T.Group(), rays = [];
  const eye = ST.clone().add(new T.Vector3(0, 2.52, 0));
  for (const [x, z] of marks) { const h = ground(x, z), p = solid(new T.CylinderGeometry(.03, .03, 1.2, 6), black); p.position.set(x, h + .6, z); const q = solid(new T.SphereGeometry(.13, 12, 8), red); q.position.set(x, h + 1.22, z); poles.add(p, q);
    const v = new T.Vector3(x, h + 1.22, z).sub(eye), o = new T.Mesh(new T.CylinderGeometry(.018, .018, 1, 6).translate(0, .5, 0), new T.MeshBasicMaterial({ color: '#c1171d', transparent: true, depthTest: false })); o.position.copy(eye); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()); o.userData.l = v.length(); o.renderOrder = 6; rays.push(o); surf.add(o); } surf.add(poles);
  const cp = []; for (let i = 0; i < 64; i++) for (let j = 0; j < 48; j++) { const x = -W / 2 + .15 + (W - .3) * i / 63, z = -D / 2 + .15 + (D - .3) * j / 47; cp.push(x, Math.max(ground(x, z), WATER) + .05, z); }
  const cloud = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(cp, 3)), new T.PointsMaterial({ color: '#c1171d', size: .085 })); surf.add(cloud);
  const axes = new T.Group(); { const m = new T.MeshBasicMaterial({ color: '#c1171d' }), bar = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), o = new T.Mesh(new T.BoxGeometry(l, .05, .05), m); o.position.set((x1 + x2) / 2, .42, (z1 + z2) / 2); o.rotation.y = -Math.atan2(z2 - z1, x2 - x1); axes.add(o); };
    for (const x of [2.45, 4.25, 6.05]) bar(x, .4, x, 4.8); for (const z of [1, 2.65, 4.3]) bar(1.8, z, 6.4, z);
    for (const x of [2.45, 4.25, 6.05]) for (const z of [1, 2.65, 4.3]) { const o = solid(new T.CylinderGeometry(.05, .03, .62, 8), white); o.position.set(x, .32, z); axes.add(o); }
    axes.position.y = .05; } surf.add(axes);

  const floor = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .26 })); floor.position.y = BOTTOM - .02; floor.receiveShadow = true; scene.add(floor);

  /* ---------- состояние: числа плавно идут к цели шага ---------- */
  const ZERO = { mast: 0, az: .74, el: .3, r: 34, y: -1.2, car: 0, a: 0, b: 0, c: 0, core: 0, oreCore: 0, lvl: 0, cone: 0, water: 0, ore: 0, lid: 0, glass: 0, body: 0, flags: 0, house: 0, piles: 0, pipe: 0, pump: 0, home: 0, st: 0, rays: 0, cloud: 0, topo: 0, axes: 0 };
  const lim = (v, m) => Math.min(m, Math.max(-m * .7, v)), v3 = new T.Vector3();
  const cur = { ...ZERO }; let shade = true, tags = [], tagAt = 0, want = {}, dAz = 0, dEl = 0, dirty = true, last = 0, clock = 0;
  const pop = (o, v) => { o.visible = v > .02; o.scale.setScalar(Math.max(.01, v)); };
  /* ---------- движение ----------
     Камера: пружина без отскока, скорость не рвётся, если нажать другой шаг на полпути.
     Предметы: лишнее уходит сразу, новое появляется по порядку: машина, мачта, бур, результат. */
  const io = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 4, back = t => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2, soft = t => t * t * (3 - 2 * t);
  const ENTER = { car: [.1, 1.5, out], mast: [1.0, 1.2, io], a: [.45, 2.2, soft], b: [.7, 1.9, soft], c: [.95, 1.7, soft], core: [.4, 1.5, io], oreCore: [1.6, .5, out], lvl: [.4, .8, out], cone: [1.3, 2.6, io], water: [.25, 1.1, io], ore: [.5, 1, io], lid: [.1, 1.4, io], glass: [.2, 1.1, io], body: [.9, 1.5, back], flags: [.4, .8, back], piles: [.4, 1.5, io], house: [1.5, .9, back], pipe: [.4, 1.7, io], pump: [.5, .6, back], home: [.4, 1.9, io], st: [.25, .8, back], rays: [.9, 1.9, soft], cloud: [1.1, 2.4, soft], topo: [.5, 1.2, io], axes: [.6, 1, back] };
  const CAM = ['az', 'el', 'r', 'y'], vel = { az: 0, el: 0, r: 0, y: 0 }, tw = {}; let T0 = 0, camGoal = { ...ZERO }, turn = 0, turnTo = 0, turnV = 0; const STIFF = 3.1, SPIN = 2.7, FULL = Math.PI * 2;
  const seg1 = (k, at, dur, to, ease) => (tw[k] ||= []).push({ at: T0 + at, dur, to, ease });
  function plan(next, change) {
    for (const k in tw) delete tw[k]; const lead = change ? .5 : 0, g = { ...ZERO, ...next }; g.mast = g.car; let end = change ? 1.6 : 0;
    camGoal = g;
    const carIn = g.car > cur.car + .5;
    for (const k in ENTER) { if (!(k in cur)) continue; const e = ENTER[k], keep = k === 'car' || k === 'mast' || k === 'water';
      if (change && !(keep && g[k] > 0 && cur[k] > 0) && cur[k] > .001) seg1(k, 0, .42, 0, soft);
      const from = tw[k] ? 0 : cur[k]; if (Math.abs(from - g[k]) < .001) continue;
      if (g[k] < from) { seg1(k, change ? 0 : .02, k === 'lid' || k === 'glass' ? .9 : .42, g[k], io); continue; }
      const wait = carIn && 'abc'.includes(k) ? 1.55 : 0; seg1(k, lead + e[0] + wait, e[1], g[k], e[2]); end = Math.max(end, lead + e[0] + wait + e[1] * .7); }
    /* другая услуга: блок делает полный оборот, вниз по списку в одну сторону, вверх в другую;
       нажали ещё раз на полпути — оборот продолжается с той же скорости */
    if (change) turnTo = change > 0 ? Math.ceil((turn + Math.PI) / FULL) * FULL : Math.floor((turn - Math.PI) / FULL) * FULL;
    return end;
  }
  function advance(dt) {
    T0 += dt; let mv = false;
    for (const k in tw) { const q = tw[k], w = q[0]; if (!w) { delete tw[k]; continue; } mv = shade = true; if (T0 < w.at) continue; if (w.from === undefined) w.from = cur[k]; const u = Math.min(1, (T0 - w.at) / w.dur); cur[k] = w.from + (w.to - w.from) * w.ease(u); if (u >= 1) q.shift(); }
    const h = dt / 2, pull = STIFF * STIFF;
    for (const k of CAM) if (Math.abs(camGoal[k] - cur[k]) > .0005 || Math.abs(vel[k]) > .0005) { for (let n = 0; n < 2; n++) { vel[k] += (pull * (camGoal[k] - cur[k]) - 2 * STIFF * vel[k]) * h; cur[k] += vel[k] * h; } mv = true; }
    if (turnTo !== turn) { for (let n = 0; n < 2; n++) { turnV += (SPIN * SPIN * (turnTo - turn) - 2 * SPIN * turnV) * h; turn += turnV * h; } if (Math.abs(turnTo - turn) < .0005 && Math.abs(turnV) < .0005) turn = turnTo = turnV = 0; mv = true; }
    return mv;
  }
  function jump(next) { shade = true; for (const k in tw) delete tw[k]; Object.assign(cur, ZERO, next); cur.mast = cur.car; camGoal = { ...cur }; turn = turnTo = turnV = 0; for (const k of CAM) vel[k] = 0; }

  /* пыль у устья, пока идёт бурение */
  const PF = 26, puff = new T.InstancedMesh(new T.SphereGeometry(.16, 8, 6), new T.MeshStandardMaterial({ color: '#c4ad8d', transparent: true, opacity: .55, roughness: 1 }), PF); puff.frustumCulled = false; scene.add(puff); let busy = 0;
  function dust(dt) { const on = tw.a && tw.a[0] && tw.a[0].to > cur.a && T0 > tw.a[0].at ? 1 : 0; busy += (on - busy) * Math.min(1, dt * 5); puff.visible = busy > .02; if (!puff.visible) return;
    for (let k = 0; k < PF; k++) { const t = fr(T0 * .7 + hash(k, 5)), an = hash(k, 6) * 6.28, q = t * (.35 + hash(k, 7) * .75); puff.setMatrixAt(k, M.compose(v3.set(HOLE.x - .1 + Math.cos(an) * q * .8, hA.y + .08 + t * .55 * hash(k, 8), HOLE.z + Math.sin(an) * q), q0.identity(), new T.Vector3(1, .8, 1).multiplyScalar(Math.max(.001, busy * Math.sin(t * 3.14) * (.5 + hash(k, 9)))))); } puff.instanceMatrix.needsUpdate = true; }

  function apply() {
    const c = cur; rig.visible = c.car > .01; rig.scale.setScalar(Math.max(.01, Math.min(1, c.car * 2.6)) * 1.2);
    { const off = (1 - c.car) * 3.4; rig.position.set(HOLE.x - Math.cos(.62) * off, hA.y + .01, HOLE.z + Math.sin(.62) * off); for (const w of wheels) w.rotation.z = off * 2.3 * w.userData.s; mast.rotation.z = (1 - c.mast) * Math.PI / 2; jack.position.y = (1 - c.mast) * .32; lift(); }
    layers[1].userData.top.visible = c.lid > .01 && c.glass < .6; surf.position.y = c.lid;
    { const hy = 1.15 + (1 - fr(c.a * 3.02)) * 2.6; head.position.y = hy - HY; upper.position.y = hy - HY - .25; upper.scale.y = Math.max(.01, hy - .25); }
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
    const far = Math.abs(Math.sin(turn / 2)), az = c.az + dAz + turn, el = Math.min(1.35, Math.max(.05, c.el + dEl + far * .1)), k = (1 + far * .1) * fit * Math.max(1, 1.12 / cam.aspect);
    v3.set(.3, c.y - .75, 0); cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(c.r * k).add(v3); cam.lookAt(v3);
  }
  function labels() { const w = canvas.clientWidth, h = canvas.clientHeight; cam.updateMatrixWorld(); onTags(tags.map(t => { const p = v3.set(...t.p).project(cam); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h }; }), T0 >= tagAt); }
  /* тени пересчитываем, только когда двигались предметы, а не камера */
  function draw() { dirty = false; apply(); if (shade) R.shadowMap.needsUpdate = true; shade = false; R.render(scene, cam); labels(); }
  /* смена размера стирает холст, поэтому рисуем сразу, без пустого кадра */
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.max(.75, Math.min(Math.max(devicePixelRatio, 1.5), 2) * quality)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
  new ResizeObserver(resize).observe(canvas);
  let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; dirty = true; }).observe(canvas);
  /* если устройство не успевает, сначала снижаем чёткость; не помогло — дальше только неподвижные кадры */
  let slow = 0, quality = 1; function tune(dt) { slow = dt > .026 ? slow + 1 : Math.max(0, slow - .5); if (slow > 14 && quality > .5) { quality -= .2; slow = 0; resize(); } else if (slow > 40) { still = true; tagAt = 0; jump(want); dirty = true; } }
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!seen || document.hidden) return; let mv = false;
    if (!still) mv = advance(dt);
    if (cur.pump > .3) { if (still) clock = 3.3; else { clock += dt; mv = shade = true; } }
    if (busy > .02 || tw.a) dust(dt);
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
    /* плавный переход; change: 0 — шаг той же услуги, 1 или -1 — другая услуга, ниже или выше по списку; возвращает, через сколько секунд он закончится */
    show(step, change) { cur.az += dAz; cur.el += dEl; dAz = dEl = 0; if (still) { this.set(step); return 0; } tags = step.tags || []; dirty = true; const end = plan(want = step.s, change); tagAt = T0 + end; return end; },
  };
}
