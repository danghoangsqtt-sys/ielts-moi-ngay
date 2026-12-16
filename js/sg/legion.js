// ============================================================
// sg/legion.js — Quân đoàn Starglade (Legion, v3.13.0)
// Gói assets/sg/legion/company.lgr.gz (tác giả Starglade: kevintngo) chứa 4 loại lính × 2 phe:
//   melee (Crest), caster (Vesper), siege (Daybreak), guardian (Citadel); phe 0 Tide (lam), 1 Ember (đỏ).
// Hoạt ảnh chạy trên GPU: tư thế từng khớp nằm trong 1 texture HalfFloat 1024×448, mỗi lính là 1 instance.
// Dùng: const lg = makeLegion(scene); await lg.ready;
//       const u = lg.spawn('melee', 1, { height: 1.6 }); group.add(u.obj);   // u.obj theo vị trí, hướng của group
//       u.strike(); u.hurt(); u.die(); u.remove();  lg.update(dt) mỗi khung hình.
// Mô hình nhìn về +Z của obj (đã xoay sẵn), giống actor KayKit.
// ============================================================
import * as THREE from 'three';

const URL_PACK = './assets/sg/legion/company.lgr.gz';
const ROWS = 448, BONES = 512, Q = 8;
export const LEGION_KINDS = ['melee', 'caster', 'siege', 'guardian'];
const KIND_IDX = { melee: 0, caster: 1, siege: 2, guardian: 3 };
// Nhịp hoạt ảnh của từng loại (giây): vung đòn, thu đòn, 1 vòng đứng, hệ số bước chạy/đi
const PACE = [
  { windup: 0.25, rest: 0.47, idle: 2.33, run: 1.5, walk: 0.84 },
  { windup: 0.3, rest: 0.58, idle: 2.81, run: 1.94, walk: 1.25 },
  { windup: 0.4, rest: 0.67, idle: 3.07, run: 0.86, walk: 0.61 },
  { windup: 0.3, rest: 0.61, idle: 2.67, run: 1.13, walk: 0.79 },
];
const BLEND = { idle: 0.14, run: 0.104, walk: 0.104, strike: 0.082, fall: 0.071 };
const MAX = 96; // tối đa mỗi dải (loại × phe)

const frac = (x) => x - Math.floor(x);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

class Reader {
  constructor(buf) { this.d = new DataView(buf); this.o = 0; }
  u8() { return this.d.getUint8(this.o++); }
  u16() { const v = this.d.getUint16(this.o, true); this.o += 2; return v; }
  u32() { const v = this.d.getUint32(this.o, true); this.o += 4; return v; }
  f32() { const v = this.d.getFloat32(this.o, true); this.o += 4; return v; }
  bytes(n) { const v = new Uint8Array(this.d.buffer, this.o, n); this.o += n; return v; }
  shorts(n) { const v = new Uint16Array(n); for (let i = 0; i < n; i++) v[i] = this.u16(); return v; }
  dictionary() { const lens = this.shorts(this.u16()); return Array.from(lens, (n) => this.bytes(n)); }
}

async function gunzip(buf) {
  if (new Uint8Array(buf, 0, 1)[0] !== 31) return buf; // máy chủ đã giải nén sẵn
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(s).arrayBuffer();
}

function readRig(r) {
  const bones = r.u8(), parts = r.u16(), vertices = r.u16(), near = r.u16() * 3, far = r.u16() * 3;
  const pb = r.bytes(bones);
  const parents = new Int8Array(pb.buffer, pb.byteOffset, bones);
  const binds = new Float32Array(bones * 3);
  for (let i = 0; i < binds.length; i++) binds[i] = r.f32();
  return { bones, vertices, near, far, parents, binds, parts: Array.from({ length: parts }, () => ({ joint: r.u8(), refs: r.shorts(5) })) };
}

// Trọng số "dáng chân" (gait) theo khớp: phần thân dưới giữ nhịp bước khi vừa chạy vừa đánh
function gaitWeight(kind, j) {
  if (kind === 1) return j === 0 || j === 4 || j === 7 || j === 40 ? 48 : j === 12 || j === 13 || j === 22 || j === 23 ? 62 : j === 31 || j === 32 || j === 37 || j === 38 ? 45 : 0;
  if (kind === 2) return (j >= 14 && j <= 31) || (j >= 39 && j <= 41) || (j >= 49 && j <= 51) ? 100 : j === 0 ? 33 : 0;
  return (j >= 10 && j <= 12) || (j >= 17 && j <= 19) ? 100 : j === 0 || j === 4 || j === 5 ? 57 : 0;
}

function buildSurface(rig, o, dict) {
  const { vertices, binds, near, far } = rig;
  const pos = new Float32Array(vertices * 3), nrm = new Int8Array(vertices * 3);
  const pivot = new Int16Array(vertices * 4), coat = new Uint8Array(vertices * 4);
  const index = new Uint16Array(near + far);
  let base = 0, ni = 0, fi = near;
  for (const { joint, refs } of rig.parts) {
    const P = dict[0][refs[0]], C = dict[1][refs[1]], V = dict[2][refs[2]];
    const n = V.length / 4, gw = gaitWeight(o >> 1, joint);
    for (let k = 0; k < V.length; k += 4) {
      const a = base + k / 4, pi = V[k];
      for (let t = 0; t < 3; t++) {
        const q = pi * 6 + t * 2, v = ((P[q] | (P[q + 1] << 8)) << 16 >> 16) / 64;
        pos[a * 3 + t] = v;
        pivot[a * 4 + t] = Math.round((v - binds[joint * 3 + t]) * 64);
      }
      pivot[a * 4 + 3] = 64 * o + joint;
      let x = (V[k + 1] << 24 >> 24) / 127, y = (V[k + 2] << 24 >> 24) / 127;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const e = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(e)) * (y < 0 ? -1 : 1); }
      const s = 127 / Math.sqrt(x * x + y * y + z * z);
      nrm[a * 3] = Math.round(x * s); nrm[a * 3 + 1] = Math.round(y * s); nrm[a * 3 + 2] = Math.round(z * s);
      coat[a * 4] = V[k + 3] & 15; coat[a * 4 + 1] = C[pi]; coat[a * 4 + 2] = V[k + 3] >> 4; coat[a * 4 + 3] = gw;
    }
    for (let e = 3; e <= 4; e++) {
      const T = dict[e][refs[e]];
      let w = e === 3 ? ni : fi;
      if (n <= 256) for (let i = 0; i < T.length; i++) index[w++] = base + T[i];
      else for (let i = 0; i < T.length; i += 2) index[w++] = base + (T[i] | (T[i + 1] << 8));
      if (e === 3) ni = w; else fi = w;
    }
    base += n;
  }
  if (base !== vertices || ni !== near || fi !== near + far) throw new Error('Incomplete Legion mesh');
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true));
  g.setAttribute('legionPivot', new THREE.BufferAttribute(pivot, 4));
  g.setAttribute('legionCoat', new THREE.BufferAttribute(coat, 4));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.setDrawRange(0, near); // chỉ vẽ bản chi tiết
  return g;
}

function readMotion(r) {
  const frames = r.u16(), rows = r.u16(), rot = 1 / r.u16(), move = 1 / r.u16(), light = 1 / r.u16(), extra = r.u32();
  if (rows !== ROWS || frames > BONES * Q) throw new Error('Invalid Legion motion');
  const refs = r.shorts(BONES * Q), codes = r.bytes(frames * rows), big = r.shorts(extra);
  const values = new Int16Array(codes.length);
  let bi = 0, f = 0;
  for (let i = 0; i < frames; i++) {
    let d = 0, v = 0;
    for (let j = 0; j < rows; j++, f++) {
      const c = codes[f] === 255 ? big[bi++] : codes[f];
      d += (c >>> 1) ^ -(c & 1); v += d; values[f] = v;
    }
  }
  if (bi !== extra) throw new Error('Incomplete Legion motion');
  return { refs, values, rot, move, light };
}

function buildPoses(r, rigs) {
  const { refs, values, rot, move, light } = readMotion(r);
  const out = new Uint16Array(BONES * ROWS * Q), c = new Float32Array(512), half = THREE.DataUtils.toHalfFloat;
  for (let ri = 0; ri < rigs.length; ri++) {
    const { bones, binds, parents } = rigs[ri];
    const p0 = ri * 64 * Q;
    for (let row = 0; row < ROWS; row++) {
      const local = row < 304 || (row >= 336 && row < 400);
      for (let m = 0; m < bones; m++) {
        const u = m * Q, h = p0 + u, g = parents[m] * Q;
        let qx = values[refs[h] * ROWS + row] * rot, qy = values[refs[h + 1] * ROWS + row] * rot;
        let qz = values[refs[h + 2] * ROWS + row] * rot, qw = values[refs[h + 3] * ROWS + row] * rot;
        let px = values[refs[h + 4] * ROWS + row] * move, py = values[refs[h + 5] * ROWS + row] * move, pz = values[refs[h + 6] * ROWS + row] * move;
        if (g >= 0 && local) {
          const ax = c[g], ay = c[g + 1], az = c[g + 2], aw = c[g + 3];
          const ox = binds[m * 3] - binds[parents[m] * 3], oy = binds[m * 3 + 1] - binds[parents[m] * 3 + 1], oz = binds[m * 3 + 2] - binds[parents[m] * 3 + 2];
          const sx = px + ox, sy = py + oy, sz = pz + oz;
          const tx = ay * sz - az * sy + aw * sx, ty = az * sx - ax * sz + aw * sy, tz = ax * sy - ay * sx + aw * sz;
          px += c[g + 4] + 2 * (ay * tz - az * ty); py += c[g + 5] + 2 * (az * tx - ax * tz); pz += c[g + 6] + 2 * (ax * ty - ay * tx);
          const nx = aw * qx + qw * ax + ay * qz - az * qy, ny = aw * qy + qw * ay + az * qx - ax * qz, nz = aw * qz + qw * az + ax * qy - ay * qx;
          qw = aw * qw - ax * qx - ay * qy - az * qz; qx = nx; qy = ny; qz = nz;
        }
        const w = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
        c[u] = qx * w; c[u + 1] = qy * w; c[u + 2] = qz * w; c[u + 3] = qw * w;
        c[u + 4] = px; c[u + 5] = py; c[u + 6] = pz; c[u + 7] = values[refs[h + 7] * ROWS + row] * light;
        const T = row * BONES * Q + h;
        for (let e = 0; e < Q; e++) out[T + e] = half(c[u + e]);
      }
    }
  }
  const tex = new THREE.DataTexture(out, BONES * 2, ROWS, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildGrain(r) {
  const b = r.bytes(32768), n = new Uint8Array(b.length * 2);
  for (let i = 0; i < b.length; i++) { n[i * 2] = (b[i] & 15) * 17; n[i * 2 + 1] = (b[i] >> 4) * 17; }
  const t = new THREE.DataTexture(n, 128, 128);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

let packP = null;
export function loadLegion() {
  packP ||= fetch(URL_PACK).then((res) => { if (!res.ok) throw new Error('legion ' + res.status); return res.arrayBuffer(); })
    .then(gunzip).then((buf) => {
      const r = new Reader(buf);
      if (r.u32() !== 827475788) throw new Error('Unrecognized Legion pack');
      const rigs = Array.from({ length: 8 }, () => readRig(r));
      const dict = Array.from({ length: 5 }, () => r.dictionary());
      const surfaces = rigs.map((rg, o) => buildSurface(rg, o, dict));
      const poses = buildPoses(r, rigs);
      const grain = buildGrain(r);
      if (r.o !== r.d.byteLength) throw new Error('Unexpected Legion pack length');
      return { surfaces, poses, grain };
    }).catch((e) => { packP = null; throw e; });
  return packP;
}

// ---------- Shader (men tráng + khớp chạy trên GPU) ----------
const V_HEAD = `
uniform highp sampler2D legionAtlas;
attribute vec4 legionPivot;
attribute vec4 legionCoat;
attribute vec4 legionPose;
attribute vec4 legionLayer;
attribute vec4 legionTint;
varying vec4 vEnamel,vLegion;
varying vec3 vEnergy;
varying vec2 vBrush;
void legionSample(float row,out vec4 q,out vec4 p){
  vec2 st=vec2(legionPivot.w*2.+.5,row+.5)/vec2(1024.,448.);
  q=textureLod(legionAtlas,st,0.);
  p=textureLod(legionAtlas,st+vec2(1./1024.,0.),0.);
}
void legionMotion(out vec4 q,out vec4 p){
  legionSample(legionPose.x,q,p);
  vec4 r,t;
  if(legionPose.z<.9999){
    legionSample(legionPose.y,r,t);
    q=mix(dot(q,r)<0.?-r:r,q,legionPose.z);
    p=mix(t,p,legionPose.z);
  }
  float gait=legionCoat.w*.01*legionLayer.z;
  if(gait>.0001){
    legionSample(legionPose.w,r,t);
    q=mix(q,dot(q,r)<0.?-r:r,gait);
    p=mix(p,t,gait);
  }
  if(legionLayer.y>.0001){
    legionSample(legionLayer.x,r,t);
    r=mix(vec4(0.,0.,0.,1.),r,legionLayer.y);
    q=vec4(r.w*q.xyz+q.w*r.xyz+cross(r.xyz,q.xyz),r.w*q.w-dot(r.xyz,q.xyz));
    p+=t*legionLayer.y;
  }
  q*=inversesqrt(max(.001,dot(q,q)));
}
vec3 legionOffset(vec4 q,vec3 v){return 2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
const V_POSE = `
vec4 jointQ,jointP;
legionMotion(jointQ,jointP);
`;
const V_BEGIN = `
vec3 transformed=position+jointP.xyz+legionOffset(jointQ,legionPivot.xyz/64.);
`;
const V_NORMAL = `
#include <beginnormal_vertex>
objectNormal+=legionOffset(jointQ,normal);
vec3 axis=abs(normal);
vBrush=(axis.x>=max(axis.y,axis.z)?vec2(-position.z,position.y):
        axis.z>=axis.y?position.yx:vec2(position.x,-position.z))/32.;
vEnamel=vec4(legionCoat.x,legionCoat.y/127.,legionCoat.z/15.,clamp((position.y+9.)/110.,.08,1.));
vEnergy=vec3(jointP.w,legionLayer.w,objectNormal.y);
vLegion=legionTint;
`;
const F_HEAD = `uniform sampler2D legionGrain;
varying vec4 vEnamel,vLegion;
varying vec3 vEnergy;
varying vec2 vBrush;
`;
const F_PAINT = `
#include <normal_fragment_maps>
float side=vLegion.x;
float hurt=vLegion.y*.78;
float firing=clamp(vLegion.z,0.,1.);
float age=clamp(-vLegion.z-1.,0.,1.);
float heat=max(vEnergy.x,0.);
float pulse=.07*vEnergy.y+.4*firing+.32*heat;
float sight=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
float rim=pow(1.-sight,3.2);
float ao=clamp(vEnamel.y,.22,1.);
int coat=int(floor(vEnamel.x+.5));
vec3 glaze=mix(vec3(.014,.103,.524),vec3(.421,.009,.036),side);
vec3 crest=mix(vec3(.047,.257,.782),vec3(.763,.065,.052),side);
vec3 bronze=mix(vec3(.916,.589,.205),vec3(.892,.349,.138),side);
vec3 steel=mix(vec3(.078,.125,.194),vec3(.144,.072,.11),side);
vec3 moon=mix(vec3(.91,.851,.636),vec3(.965,.737,.53),side);
vec3 glow=mix(vec3(.022,.845,1.27),vec3(1.31,.255,.069),side);
vec3 strip=mix(vec3(.071,1.18,1.81),vec3(1.92,.61,.12),side);
vec3 hot=mix(vec3(.58,1.5,1.94),vec3(2.15,.97,.43),side);
vec3 base=mix(vec3(.009,.014,.038),vec3(.036,.011,.027),side);
vec3 lamp=vec3(0.);
float alloy=.31,rough=.438;
if(coat==1)base=mix(vec3(.0075,.021,.094),vec3(.091,.0048,.016),side);
if(coat==2)base=glaze;
if(coat==3)base=crest;
if(coat==4){base=bronze;alloy=.712;rough=.358;}
if(coat==5){base=mix(vec3(.30,.092,.018),vec3(.281,.051,.025),side);alloy=.728;rough=.433;}
if(coat==6){base=steel;alloy=.674;rough=.426;}
if(coat==7){base=moon;alloy=.218;rough=.378;}
if(coat==8){base=glow*.276;lamp=glow*.484;}
if(coat==9){base=strip*.36;lamp=strip*.896;}
if(coat==10){base=moon;lamp=bronze*1.25;}
if(coat==11){base=vec3(.002,.004,.011);alloy=.28;rough=.23;}
if(coat==12){base=glaze*.65;alloy=.06;rough=.56;}
if(coat==13){base=moon*.62;alloy=.11;rough=.53;}
if(coat==14){base=hot*.53;lamp=hot*1.11;}
if(coat==15){base=moon;lamp=hot*1.46;}
float lacquer=coat>0&&coat<4?1.:0.;
float gold=coat==4||coat==5?1.:0.;
float cloth=coat==12||coat==13?1.:0.;
float glass=clamp(max(lamp.x,max(lamp.y,lamp.z))*1.8,0.,1.);
float edge=vEnamel.z,zenith=vEnamel.w;
vec4 finish=texture2D(legionGrain,vBrush);
float fine=1.-smoothstep(.002,.061,max(length(dFdx(vBrush)),length(dFdy(vBrush))));
float oil=(finish.r-.5)*fine,grain=(finish.g-.5)*fine;
float marks=finish.b*fine,chasing=(finish.a-.27)*fine;
float erosion=smoothstep(.08,.91,marks+.18*edge)*(.26+.74*edge)*(1.-cloth)*(1.-glass);
float carving=chasing*(.61*gold+.26*lacquer+.33*cloth);
float tarnish=clamp(.32+.45*(1.-ao)+.36*(1.-zenith)-oil*.9,0.,1.);
float wear=gold*.12*(1.-.33*edge);
base*=.83+.21*clamp(.56+.54*vEnergy.z,0.,1.)+.095*zenith+.36*oil+grain*(.129+.271*gold)-.233*carving;
base=mix(base,base*vec3(.67,.79,.846),tarnish*.57*gold);
base=mix(base,mix(steel*.76,bronze,.71+.29*gold),erosion*.86)*ao;
base+=crest*rim*(lacquer*.085+cloth*.153);
base+=bronze*gold*(.047*rim+.079*edge)*ao;
base+=moon*(.026*edge+.294*erosion)*(gold+.33*lacquer);
base*=1.-wear;
alloy=mix(alloy,.731,erosion);
float prism=.69+.23*sight+.14*vEnergy.z+.46*chasing+.27*oil+.17*rim;
lamp*=(1.+pulse+.19*rim)*mix(1.,prism,glass)*(1.-smoothstep(.12,.55,age));
lamp+=base*(.047+.052*rim+.034*gold+.077*lacquer);
lamp+=strip*firing*(.011+rim*.073+.29*glass+.031*gold);
lamp+=glow*(.052+rim*.19)*heat;
lamp+=hot*(1.-smoothstep(.018,.14,age))*step(.001,age)*(.018+.09*rim+.176*glass);
float bruise=hurt*hurt*(.051+.31*rim+.056*edge+.058*gold+.284*glass);
lamp+=mix(vec3(.53,.85,1.),vec3(1.,.49,.24),side)*bruise;
lamp+=(base+strip*.021)*hurt*(.186+.289*rim);
lamp+=glow*(.033+.74*rim)*vLegion.w;
rough=clamp(mix(rough,.189,glass)+grain*.143-oil*.196+marks*.19+carving*.129-edge*.046+.181*wear,.149,.78);
float fail=smoothstep(.063,.411,age);
float quiet=smoothstep(.14,.716,age);
float spark=smoothstep(.318,.378,age)*(1.-smoothstep(.389,.478,age));
float grey=dot(base,vec3(.25,.62,.13));
base=mix(base,mix(base,grey*vec3(.72,.82,.96),.79)*.55,quiet);
base*=(1.-.73*fail*glass)*(1.-.19*smoothstep(.54,.907,age));
base+=quiet*vec3(.058,.093,.133)*smoothstep(.28,.81,rim)*(.49+.51*edge);
lamp*=1.-.923*fail;
lamp+=strip*glass*spark*(.079+.182*rim);
diffuseColor.rgb=base*BRIGHT;
totalEmissiveRadiance+=lamp;
metalnessFactor=mix(alloy,.339,quiet);
roughnessFactor=mix(rough,.68,quiet);
`;

function makeMaterials(pack, bright) {
  const paint = new THREE.MeshStandardMaterial();
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  paint.onBeforeCompile = (s) => {
    s.uniforms.legionAtlas = { value: pack.poses };
    s.uniforms.legionGrain = { value: pack.grain };
    s.vertexShader = V_HEAD + s.vertexShader.replace('#include <beginnormal_vertex>', V_POSE + V_NORMAL).replace('#include <begin_vertex>', V_BEGIN);
    s.fragmentShader = F_HEAD + s.fragmentShader.replace('#include <normal_fragment_maps>', F_PAINT.replace('BRIGHT', bright.toFixed(2)));
  };
  paint.customProgramCacheKey = () => 'sg-legion-' + bright;
  depth.onBeforeCompile = (s) => {
    s.uniforms.legionAtlas = { value: pack.poses };
    s.vertexShader = V_HEAD + s.vertexShader.replace('#include <begin_vertex>', V_POSE + V_BEGIN);
  };
  depth.customProgramCacheKey = () => 'sg-legion-depth';
  return { paint, depth };
}

/**
 * Quân đoàn trong 1 cảnh. bright: nhân độ sáng men (cảnh dùng đèn Lambert dịu thì để ~2.2).
 * Trả { ready, spawn(kind, side, {height}), update(dt), dispose() }.
 */
export function makeLegion(scene, { bright = 2.2, shadow = true } = {}) {
  const units = new Set();
  let bands = null;
  const M = new THREE.Matrix4(), S = new THREE.Matrix4(), W = new THREE.Vector3();
  const ready = loadLegion().then((pack) => {
    const { paint, depth } = makeMaterials(pack, bright);
    bands = pack.surfaces.map((src, o) => {
      const g = src.clone();
      const keys = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * 12), 12).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('legionPose', new THREE.InterleavedBufferAttribute(keys, 4, 0));
      g.setAttribute('legionLayer', new THREE.InterleavedBufferAttribute(keys, 4, 4));
      g.setAttribute('legionTint', new THREE.InterleavedBufferAttribute(keys, 4, 8));
      const mesh = new THREE.InstancedMesh(g, paint, MAX);
      mesh.customDepthMaterial = depth;
      mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.receiveShadow = true;
      mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name = 'sg:legion:' + LEGION_KINDS[o >> 1] + (o % 2 ? ':ember' : ':tide');
      src.computeBoundingBox();
      const bb = src.boundingBox;
      scene.add(mesh);
      return { mesh, keys, height: bb.max.y - Math.max(0, bb.min.y) };
    });
    return true;
  });
  let clock = 0;

  function spawn(kind = 'melee', side = 1, { height = 1.6 } = {}) {
    const k = KIND_IDX[kind] ?? 0;
    const obj = new THREE.Object3D();
    obj.rotation.y = -Math.PI / 2; // mô hình gốc nhìn +X
    const seed = Math.random() * 1000;
    const u = {
      obj, kind: k, side: side ? 1 : 0, height, action: 'idle', t: 0, stride: frac(seed * 0.618), phase: frac(seed * 0.37),
      motion: 0, from: 0, amount: 1, trans: 1, impact: 1, hurtK: 0, alt: false, dead: false, age: 0, highlight: 0,
      last: null, speed: 0, done: false, world: new THREE.Matrix4(),
      strike() { if (!this.dead) { this.set('strike'); this.alt = !this.alt; } },
      hurt() { if (!this.dead) { this.impact = 0; this.hurtK = 1; } },
      die() { if (!this.dead) { obj.updateWorldMatrix(true, false); this.world.copy(obj.matrixWorld); this.dead = true; this.set('fall'); } },
      remove() { units.delete(this); },
      set(a) { if (a !== this.action) { if (this.amount >= 0.5) this.from = this.motion; this.action = a; this.trans = 0; } this.t = 0; },
    };
    units.add(u);
    return u;
  }

  function rowOf(u, P) {
    switch (u.action) {
      case 'run': return 64 + 31 * frac(u.stride);
      case 'walk': return 224 + 31 * frac(u.stride);
      case 'strike': {
        const n = u.t - P.windup;
        return u.alt ? 272 + (n <= 0 ? 16 * clamp(n / P.windup, -1, 0) : 31 * clamp(n / P.rest, 0, 1))
          : 116 + (n <= 0 ? 20 * clamp(n / P.windup, -1, 0) : 43 * clamp(n / P.rest, 0, 1));
      }
      case 'fall': return 160 + 63 * clamp(u.t / 0.89, 0, 1);
      default: { const r = clock / P.idle + u.phase; return (Math.floor(r) % 3 === 2 ? 336 : 0) + 63 * frac(r); }
    }
  }

  function update(dt) {
    if (!bands) return;
    clock += dt;
    for (const b of bands) b.mesh.count = 0;
    for (const u of units) {
      const P = PACE[u.kind];
      u.t += dt;
      // Vị trí thế giới → tốc độ di chuyển → chạy/đi/đứng
      if (!u.dead) {
        let top = u.obj; while (top.parent) top = top.parent;
        if (!top.isScene) continue; // chưa gắn hoặc đã gỡ khỏi cảnh
        u.obj.updateWorldMatrix(true, false);
        u.world.copy(u.obj.matrixWorld);
      }
      W.setFromMatrixPosition(u.world);
      const moved = u.last ? Math.hypot(W.x - u.last.x, W.z - u.last.z) : 0;
      u.last ||= new THREE.Vector3(); u.last.copy(W);
      u.speed = dt > 0 ? THREE.MathUtils.lerp(u.speed, moved / dt, 1 - Math.exp(-10 * dt)) : u.speed;
      const rel = u.speed / Math.max(0.3, u.height);
      if (!u.dead) {
        if (u.action === 'strike' && u.t > P.windup + P.rest) u.set(rel > 0.15 ? 'run' : 'idle');
        else if (u.action !== 'strike') u.set(rel > 0.9 ? 'run' : rel > 0.15 ? 'walk' : 'idle');
      } else if (u.t > 1.15) { units.delete(u); continue; }
      const stepLen = u.height * (u.action === 'walk' ? P.walk : P.run) * 0.9;
      u.stride += moved / Math.max(0.05, stepLen);
      u.trans = Math.min(1, u.trans + dt / BLEND[u.action]);
      u.amount = sstep(0, 1, u.trans);
      u.motion = rowOf(u, P);
      if (u.amount >= 1) u.from = u.motion;
      u.impact = Math.min(1, u.impact + dt);
      u.hurtK = Math.max(0, u.hurtK - dt / 0.16);

      const band = bands[u.kind * 2 + u.side];
      if (!band || band.mesh.count >= MAX) continue;
      const i = band.mesh.count++;
      const a = band.keys.array, c = i * 12;
      const g = u.action === 'strike' ? u.t - P.windup : 10;
      a[c] = u.motion; a[c + 1] = u.from; a[c + 2] = u.amount; a[c + 3] = 64 + 31 * frac(u.stride);
      a[c + 4] = 304 + 31 * Math.min(1, u.impact / 0.252); a[c + 5] = u.impact < 0.252 && !u.dead ? 0.96 : 0;
      a[c + 6] = 0; a[c + 7] = 0.5 + 0.5 * Math.sin(2 * Math.PI * (clock * 1.19 + u.phase));
      a[c + 8] = u.side; a[c + 9] = u.hurtK;
      a[c + 10] = u.dead ? -1 - clamp(u.t, 0, 1) : Math.exp(-89 * g * g);
      a[c + 11] = u.highlight;
      // Ma trận: thế giới của obj × co giãn theo chiều cao; ngã xong thì lún xuống đất
      const s = u.height / band.height;
      const sink = u.dead ? 0.084 * sstep(0.772, 0.914, u.t) + 0.936 * sstep(0.875, 1.041, u.t) : 0;
      S.makeScale(s, s, s).setPosition(0, -u.height * sink / Math.max(1e-3, u.world.getMaxScaleOnAxis()), 0);
      M.multiplyMatrices(u.world, S);
      band.mesh.setMatrixAt(i, M);
    }
    for (const b of bands) {
      b.mesh.visible = b.mesh.count > 0;
      if (!b.mesh.visible) continue;
      b.keys.needsUpdate = true; b.keys.clearUpdateRanges(); b.keys.addUpdateRange(0, b.mesh.count * 12);
      b.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function dispose() {
    units.clear();
    for (const b of bands || []) { scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.dispose?.(); }
    bands = null;
  }
  return { ready, spawn, update, dispose, units };
}
