// Cảnh 3D: nhà, cây, đá, cầu, đồi núi là mô hình KayKit (CC0, Kay Lousberg) đóng gói bằng Blender
// (tools/blender/build_world_glb.py -> assets/w3d/world.glb). Mặt đất, nước, đèn lồng, cỏ, hạt vẫn tạo bằng code.
// Đồ tĩnh gộp vào 1 lưới (1 lần vẽ); cây dùng InstancedMesh có gió.
import * as THREE from 'three';
import { advBlocked } from './advmap.js';
import { makeHighlands } from './terrain.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadSgNature, loadSgCity, sgMaterials, sgHeight, sgScatter, SG_UNIFORMS } from '../sg/kit.js';

export const BOUNDS = { minX: -17, maxX: 17, minZ: -463, maxZ: 11.5 }; // v1.39: nối liền 6 vùng phía bắc (realms.js)
export const SPAWN = { x: 0, z: 3 };
const STREAM_Z = -41;
// v1.37 (Chặng 2): tường Thành Cổ ở z −62, cổng Đền Bóng Tối ở z −89, đấu trường Rồng ở giữa đền
export const CASTLE_Z = -62, TEMPLE_Z = -89;
export const ARENA = { x: 0, z: -105, r: 7.5 };

// Đường đất từ cổng làng đi lên phía bắc, uốn nhẹ
export const pathX = (z) => (z < -12 ? 2.2 * Math.sin((z + 12) * 0.12) : 0);
const BRIDGE_X = pathX(STREAM_Z);

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Giảm độ rực màu cho hợp phong cách Notion (pastel, dịu mắt)
const HSL = {};
// v1.21: bớt giảm màu (0,72 -> 0,9) để cảnh rõ tương phản hơn
export const mute = (c) => { c.getHSL(HSL); return c.setHSL(HSL.h, HSL.s * 0.9, Math.min(0.9, HSL.l)); };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (x, z) => Math.sin(x * 0.35 + 1.3) * Math.cos(z * 0.27) * 0.5 + Math.sin(x * 0.9 + z * 0.6) * 0.25 + Math.sin(z * 1.7 - x * 0.4) * 0.12;

// v3.13.0: cao nguyên sinh tự động hai bên đường chính (đặt khi buildWorld)
let HL = null;
export const highlands = () => HL;
export const HL_AREA = { inner: 18.2, outer: 46, minZ: -111, maxZ: 8 };
const inWing = (x, z) => HL && Math.abs(x) > 17.6 && z > HL_AREA.minZ - 6 && z < HL_AREA.maxZ + 6;

// Vùng: làng / đồng cỏ / rừng sương / thành cổ / đền bóng tối; có x thì tách cao nguyên, đỉnh núi
export function zoneAt(z, x) {
  const b = zoneBase(z);
  if (x == null || !HL || Math.abs(x) < 19 || z < HL_AREA.minZ || z > HL_AREA.maxZ) return b;
  const pk = HL.peakAt(x, z);
  if (pk) return { id: `${b.id}:${pk.name}`, name: `⛰️ ${pk.name}`, lv: `${b.name} · ${b.lv}` };
  return { id: `${b.id}:hl${x < 0 ? 'w' : 'e'}`, name: `${b.name} · Cao nguyên ${x < 0 ? 'Tây' : 'Đông'}`, lv: b.lv };
}
function zoneBase(z) {
  if (z > -12) return { id: 'village', name: 'Làng Khởi Nguyên', lv: 'Khu an toàn' };
  if (z > STREAM_Z) return { id: 'meadow', name: 'Đồng Cỏ', lv: 'A1–A2' };
  if (z > CASTLE_Z) return { id: 'mistforest', name: 'Rừng Trúc Sương', lv: 'B1–B2' };
  if (z > TEMPLE_Z) return { id: 'oldcastle', name: 'Thành Cổ', lv: 'B2–C1' };
  return { id: 'darktemple', name: 'Đền Bóng Tối', lv: 'C1–C2' };
}

// Độ cao đi lại được (chỉ cây cầu cong là khác 0)
export function heightAt(x, z) {
  if (Math.abs(x - BRIDGE_X) < 1.15 && z > STREAM_Z - 2.2 && z < STREAM_Z + 2.2) {
    return 0.55 * Math.sin(Math.PI * (z - (STREAM_Z - 2.2)) / 4.4);
  }
  if (inWing(x, z)) return Math.max(0, HL.walkH(x, z) * sstep(17.6, 18.6, Math.abs(x)));
  return 0;
}
// Đi từ (x0,z0) sang (x1,z1) được không (dốc, sông ở cao nguyên)
export function canStep(x0, z0, x1, z1) {
  if (!inWing(x1, z1)) return true;
  return HL.canStep(x0, z0, x1, z1);
}

function groundH(x, z) {
  if (inWing(x, z)) {
    const t = sstep(HL_AREA.maxZ + 6, HL_AREA.maxZ, z) * sstep(HL_AREA.minZ - 6, HL_AREA.minZ, z);
    const hl = HL.h(x, z) * sstep(17.6, 18.6, Math.abs(x));
    return t >= 1 ? hl : hl * t + groundOld(x, z) * (1 - t);
  }
  return groundOld(x, z);
}
function groundOld(x, z) {
  const ex = Math.max(0, Math.abs(x) - 17.5);
  const ez = Math.max(0, z - 12); // phía bắc mở sang Sa Mạc, không còn đồi chắn
  let h = 0.18 * (ex * ex + ez * ez) + (ex + ez > 0 ? noise(x, z) * 0.6 : noise(x, z) * 0.06);
  if (Math.abs(z - STREAM_Z) < 1.9) h -= 0.45 * (1 - Math.abs(z - STREAM_Z) / 1.9);
  return h;
}

// ---------- Bộ gộp đồ tĩnh: mỗi phần mang màu riêng, gộp thành 1 lưới ----------
export class Builder {
  constructor() { this.parts = []; this.m = new THREE.Matrix4(); }
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, parent = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    if (parent) m.premultiply(parent);
    g.applyMatrix4(m);
    const c = mute(new THREE.Color(color));
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    return g;
  }
  mesh() {
    const geo = mergeGeometries(this.parts, false);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    mesh.matrixAutoUpdate = false;
    return mesh;
  }
}

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);

export function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const glowTex = () => canvasTex(64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
export const blobTex = () => canvasTex(64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.6, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });

// Vật liệu có gió: dịch đỉnh theo sin thời gian + vị trí cây (InstancedMesh)
export const U = { time: { value: 0 }, hero: { value: new THREE.Vector3(0, -99, 0) } }; // hero: cỏ rạp theo bước chân (v1.39)
export function swayMat(amp, tip, extra = {}) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, ...extra });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uAmp = { value: amp }; sh.uniforms.uHero = U.hero;
    sh.vertexShader = 'uniform float uTime;\nuniform float uAmp;\nuniform vec3 uHero;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(0.0);
      #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz;
      #endif
      float wv = sin(uTime * 1.7 + ip.x * 0.5 + ip.z * 0.37) + 0.4 * sin(uTime * 3.1 + ip.z * 0.8);
      float kk = ${tip ? 'max(position.y, 0.0)' : '1.0'};
      transformed.x += wv * uAmp * kk;
      transformed.z += wv * uAmp * 0.4 * kk;
      #ifdef USE_INSTANCING
        // nhân vật đi qua: cỏ, hoa, bụi rạp ra hai bên rồi bật lại
        vec2 dh = ip.xz - uHero.xz; float dd = length(dh);
        float push = (1.0 - smoothstep(0.25, 1.35, dd)) * min(uAmp * 2.2, 0.7) * kk;
        vec3 ld = transpose(mat3(instanceMatrix)) * vec3(dh.x, 0.0, dh.y); // đổi hướng sang toạ độ của từng bụi (bụi có xoay)
        transformed.xz += normalize(ld.xz + vec2(0.001)) * push;
        transformed.y -= push * 0.35;
      #endif`);
  };
  m.customProgramCacheKey = () => (tip ? 'sway-tip' : 'sway-all');
  return m;
}

export class Inst {
  constructor(geo, mat, max) { this.mesh = new THREE.InstancedMesh(geo, mat, max); this.n = 0; this.mesh.count = 0; this.d = new THREE.Object3D(); this.c = new THREE.Color(); }
  add(x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    this.d.position.set(x, y, z); this.d.rotation.set(rx, ry, rz); this.d.scale.set(sx, sy, sz); this.d.updateMatrix();
    this.mesh.setMatrixAt(this.n, this.d.matrix);
    this.mesh.setColorAt(this.n, mute(this.c.set(color)));
    this.n++; this.mesh.count = this.n;
  }
  done() { this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.mesh.computeBoundingSphere(); return this.mesh; }
}

// ---------- Bộ mô hình KayKit: tải 1 lần, lấy hình theo tên ngắn ----------
let KIT = null;
export async function loadKit() {
  if (KIT) return KIT;
  const gltf = await new GLTFLoader().loadAsync('./assets/w3d/world.glb');
  const geos = {};
  let map = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const key = (o.parent && o.parent !== gltf.scene && o.parent.name) ? o.parent.name : o.name;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    (geos[key] ||= []).push(g);
    map ||= o.material.map;
  });
  for (const k of Object.keys(geos)) geos[k] = geos[k].length > 1 ? mergeGeometries(geos[k], false) : geos[k][0];
  if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
  KIT = { geos, map };
  return KIT;
}

// Chia cảnh theo khối 16 đơn vị dọc trục z (viền ngoài tách riêng) để bỏ qua khối ngoài màn hình
const chunkOf = (x, z) => (Math.abs(x) > 19 || z > 15 || z < -63 ? `e${Math.sign(x)}:${Math.floor(z / 24)}` : `c${Math.floor(z / 16)}`);

// Đồ tĩnh: nướng biến đổi vào hình rồi gộp tất cả thành 1 lưới, 1 vật liệu, 1 lần vẽ
class Statics {
  constructor(kit) { this.kit = kit; this.parts = {}; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.e = new THREE.Euler(); }
  add(key, x, y, z, ry = 0, s = 1) {
    const src = this.kit.geos[key];
    if (!src) { console.warn('w3d: thiếu mô hình', key); return new THREE.Box3(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y, z)); }
    const [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s];
    this.m.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(0, ry, 0)), this.s.set(sx, sy, sz));
    const g = src.clone().applyMatrix4(this.m);
    (this.parts[chunkOf(x, z)] ||= []).push(g);
    g.computeBoundingBox();
    return g.boundingBox;
  }
  mesh() {
    const grp = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ map: this.kit.map });
    for (const list of Object.values(this.parts)) {
      const geo = mergeGeometries(list, false);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      grp.add(mesh);
    }
    return grp;
  }
}

// Cây: mỗi loại 1 InstancedMesh, lá lay theo gió (ngọn lay nhiều hơn gốc)
class Trees {
  constructor(kit, keys, hi) {
    this.kit = kit; this.mat = swayMat(0.035, true, { map: kit.map, color: '#ffffff', flatShading: false });
    this.list = {}; this.keys = keys; this.d = new THREE.Object3D();
    this.max = hi ? 220 : 120;
  }
  add(key, x, y, z, ry, s) {
    const id = `${key}|${chunkOf(x, z)}`;
    let I = this.list[id];
    if (!I) {
      I = this.list[id] = new THREE.InstancedMesh(this.kit.geos[key], this.mat, this.max);
      I.count = 0;
    }
    if (I.count >= this.max) return;
    this.d.position.set(x, y, z); this.d.rotation.set(0, ry, 0); this.d.scale.setScalar(s); this.d.updateMatrix();
    I.setMatrixAt(I.count++, this.d.matrix);
  }
  meshes() {
    return Object.values(this.list).map((I) => { I.instanceMatrix.needsUpdate = true; I.computeBoundingSphere(); return I; });
  }
}

// v3.6.0: cây Starglade theo vùng (Làng/Đồng Cỏ: Ash xanh · Rừng Sương: Fir, Larch · Thành Cổ: Ash lá thu · Đền Bóng Tối: gỗ đổ, Ash tím)
const SG_TREE = {
  village: ['Ash0', 'Ash2', 'Ash0', 'Ash3'],
  meadow: ['Ash0', 'Ash2', 'Larch0', 'Ash3'],
  forest: ['Fir0', 'Fir2', 'Fir3', 'Larch1', 'Larch2', 'Fir4'],
  castle: ['Ash5', 'Ash1', 'Larch3', 'Fallen0'],
  temple: ['Ash4', 'Fallen1', 'Fallen0', 'Deepwillow'],
};
class SgTrees extends Trees {
  constructor(geos, hi) { super({ geos, map: null }, [], hi); this.mat = sgMaterials().soft; }
  addSg(key, x, y, z, ry, s, R) {
    const zone = z > -12 ? 'village' : z > -42 ? 'meadow' : z > CASTLE_Z ? 'forest' : z > TEMPLE_Z ? 'castle' : 'temple';
    const list = key === 'stump' ? ['Fallen0', 'Fallen1'] : SG_TREE[zone];
    const name = list[Math.floor(R() * list.length)];
    if (!this.kit.geos[name]) return;
    const big = !['treeA', 'treeB', 'stump'].includes(key);
    this.add(name, x, y, z, ry, sgHeight(name) * (big ? 1.05 : 0.8) * s);
  }
}

export async function buildWorld(scene, quality = 'high', seed = 20261208) {
  HL = makeHighlands(seed >>> 0, { ...HL_AREA, peaksPerSide: 3, peakH: [9, 14.5], avoidZ: [STREAM_Z, CASTLE_Z, TEMPLE_Z, 0] });
  const [kit, sg, sgCity] = await Promise.all([loadKit(), loadSgNature().catch(() => null), loadSgCity().catch(() => null)]);
  const R = rng(20261208);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const colliders = { circles: [], boxes: [] };
  const hi = quality !== 'low';

  // ---------- Mặt đất ----------
  const W = 100, D = 138;
  const gg = new THREE.PlaneGeometry(W, D, 100, 138).rotateX(-Math.PI / 2).translate(0, 0, -48); // z 21 → −117, nối với đất của Sa Mạc
  const pos = gg.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), cA = new THREE.Color('#86c25c'), cB = new THREE.Color('#6eae4c'), cF = new THREE.Color('#4c7f45'), cF2 = new THREE.Color('#3f6d3d');
  const cPath = new THREE.Color('#cdb88d'), cSand = new THREE.Color('#dccb9c'), cHill = new THREE.Color('#5e9a4a');
  const cC1 = new THREE.Color('#a8926f'), cC2 = new THREE.Color('#94805f'), cT1 = new THREE.Color('#544a62'), cT2 = new THREE.Color('#463d53');
  const cDes = new THREE.Color('#e6c88d');
  const cFlag = new THREE.Color('#8d8576'), cTFlag = new THREE.Color('#6c6278'), cArena = new THREE.Color('#5d5268');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundH(x, z));
    const n = noise(x * 1.7, z * 1.3) * 0.5 + 0.5;
    c.copy(cA).lerp(cB, n);
    const f = sstep(-38, -46, z);
    c.lerp(n > 0.5 ? cF : cF2, f);
    c.lerp(n > 0.5 ? cC1 : cC2, sstep(CASTLE_Z + 1.5, CASTLE_Z - 2, z)); // đất khô hoàng hôn
    c.lerp(n > 0.5 ? cT1 : cT2, sstep(TEMPLE_Z + 1.5, TEMPLE_Z - 2, z));  // đá tím sẫm
    c.lerp(cDes, sstep(-109, -117, z) * 0.5); // pha sang cát của Sa Mạc (vùng nối tiếp phía bắc)
    if (Math.abs(x) > 17.5 || z > 12) c.lerp(z < CASTLE_Z ? (z < TEMPLE_Z ? cT2 : cC2) : cHill, 0.5);
    if (Math.abs(x) < 9.7 && z > -9.7 && z < 9.7) c.set('#6f6658');
    const dp = Math.abs(x - pathX(z));
    if (z < -9 && dp < 1.5) c.lerp(z < TEMPLE_Z ? cTFlag : z < CASTLE_Z ? cFlag : cPath, sstep(1.5, 0.7, dp) * 0.92);
    const da = Math.hypot(x - ARENA.x, z - ARENA.z);
    if (da < ARENA.r + 0.6) c.lerp(cArena, sstep(ARENA.r + 0.6, ARENA.r - 0.4, da) * (0.8 + ((Math.floor(da * 1.2) & 1) * 0.2)));
    const ds = Math.abs(z - STREAM_Z);
    if (ds < 2.6) c.lerp(cSand, sstep(2.6, 1.7, ds));
    // Cao nguyên: cỏ → đá theo độ cao, tuyết trên đỉnh, cát ven sông, đá lát bậc thang
    if (inWing(x, z)) {
      const y = pos.getY(i), dark = z < CASTLE_Z;
      c.set(dark ? (z < TEMPLE_Z ? '#5d5470' : '#8d8a6a') : n > 0.5 ? '#7cbc55' : '#68a84a');
      if (z < -42 && z > CASTLE_Z) c.lerp(cF, 0.55);
      c.lerp(new THREE.Color(n > 0.5 ? '#8f8f86' : '#7d7d76'), sstep(4.5, 7.5, y));
      c.lerp(new THREE.Color('#f4f7fb'), sstep(10.2, 11.6, y));
      const rv = HL.rivers.find((r) => r.side === Math.sign(x));
      if (rv) c.lerp(cSand, sstep(rv.half + 1.6, rv.half + 0.4, Math.abs(x - rv.at(z))) * HL.wing(x, z));
      if (HL.onStair(x, z)) c.lerp(new THREE.Color('#b9ad97'), 0.8);
    }
    mute(c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.matrixAutoUpdate = false; ground.userData.noCast = true;
  scene.add(ground);

  // Sân làng: đá xếp so le, bóng chân công trình và la bàn chỉ về cổng Bắc.
  // Vẽ một lần lên mặt sân, không thêm vật cản hoặc vòng cập nhật mỗi khung.
  const paving = canvasTex(hi ? 1024 : 512, (ctx, size) => {
    const k = size / 19;
    ctx.setTransform(k, 0, 0, k, size / 2, size / 2);
    ctx.fillStyle = '#958673';
    ctx.fillRect(-9.5, -9.5, 19, 19);
    for (let row = 0; row < 19; row++) for (let col = 0; col < 19; col++) {
      const x = col - 9.5 + (row % 2 ? 0.5 : 0), z = row - 9.5;
      const l = Math.round(63 + R() * 10);
      const hue = 30 + Math.round(R() * 12);
      const left = col === 0 ? -9.5 : x;
      const w = x + 1 - left - 0.025;
      ctx.fillStyle = Math.abs(x + 0.5) < 1.35 || Math.abs(z + 0.5) < 1.35
        ? 'hsl(' + hue + ' 38% ' + (l + 9) + '%)' : 'hsl(' + hue + ' 22% ' + l + '%)';
      ctx.beginPath(); ctx.roundRect(left, z, w, 0.978, 0.075); ctx.fill();
      ctx.fillStyle = '#fff5d443';
      ctx.fillRect(left + 0.09, z + 0.025, w - 0.18, 0.04);
    }
    for (const [x, z, radius] of [[-6.6, -4.2, 4.1], [6.9, -4.8, 4], [-6.8, 6.4, 3], [6.2, 4, 3.4], [4.4, -1.5, 2.5], [2.6, 2.8, 2.1]]) {
      const shadow = ctx.createRadialGradient(x, z, 0, x, z, radius);
      shadow.addColorStop(0, '#231d16cc'); shadow.addColorStop(1, '#231d1600');
      ctx.fillStyle = shadow;
      ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
    }
    ctx.lineWidth = 0.06; ctx.strokeStyle = '#97692f';
    ctx.strokeRect(-9.1, -9.1, 18.2, 18.2);
    for (const r of [1.9, 1.72, 1.58]) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      if (r === 1.72) { ctx.fillStyle = '#416668'; ctx.fill(); ctx.strokeStyle = '#e4c482'; }
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const length = i === 0 ? 1.86 : i % 2 ? 0.96 : 1.45;
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? '#ffe4a7' : '#bd8a4b';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(side * 0.22, -0.46); ctx.lineTo(0, -length); ctx.fill();
      }
      ctx.rotate(Math.PI / 4);
    }
  });
  const square = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.MeshLambertMaterial({ map: paving }));
  square.rotation.x = -Math.PI / 2;
  square.position.y = 0.07;
  square.userData.noCast = true;
  square.receiveShadow = true;
  scene.add(square);
  const tiles = new Inst(new THREE.BoxGeometry(0.95, 0.08, 0.95), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 4);
  for (let iz = -13; iz <= -10; iz++) tiles.add(0, 0.03, iz, 1.6, 1, 1, '#cfc6b2');
  scene.add(tiles.done()); tiles.mesh && (tiles.mesh.userData.noCast = true);

  // ---------- Mô hình KayKit (CC0, đóng gói bằng Blender: assets/w3d/world.glb) ----------
  const st = new Statics(kit);
  const box = (x0, z0, x1, z1) => colliders.boxes.push({ minX: x0, minZ: z0, maxX: x1, maxZ: z1 });
  // đặt 1 mô hình tĩnh; col: 'box' | 'circle' | số (bán kính) | null
  const put = (key, x, z, ry = 0, s = 1, col = null, y = 0, pad = 0.2) => {
    const bb = st.add(key, x, y, z, ry, s);
    if (col === 'box') box(bb.min.x - pad, bb.min.z - pad, bb.max.x + pad, bb.max.z + pad);
    else if (col === 'circle') colliders.circles.push({ x, z, r: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.42 });
    else if (typeof col === 'number') colliders.circles.push({ x, z, r: col });
    return bb;
  };
  const H = Math.PI / 2;
  // v3.11.0: công trình Starglade (city.glb, mỗi lưới cao 1) thay nhà KayKit; va chạm tròn theo bề ngang thật
  const sgCityItems = [];
  const sgPut = (name, x, z, ry, h, fallback) => {
    const g = sgCity?.[name];
    if (!g) { fallback?.(); return; }
    g.computeBoundingBox();
    const b = g.boundingBox;
    sgCityItems.push({ name, x, y: 0, z, h, ry });
    colliders.circles.push({ x, z, r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * h * 0.42 });
  };

  // Làng: nhà trưởng làng (tây), nhà buôn (đông), tháp canh, nhà dân ngoài tường
  sgPut('GlassCourt', -6.6, -4.2, H, 4.6, () => put('tavern', -6.6, -4.2, H, 3.9, 'box'));
  sgPut('Hothouse', 6.9, -4.8, -H, 4.3, () => put('homeB', 6.9, -4.8, -H, 3.6, 'box'));
  sgPut('Needle', -6.8, 6.4, H, 8.5, () => put('tower', -6.8, 6.4, H, 2.9, 'box'));
  sgPut('Tenement', -14.5, -8.6, 0.3, 7.2, () => put('homeA', -14.5, -8.6, 0.3, 3.8, 'box'));
  sgPut('Hearth', 14.2, 2.2, -0.25, 6.8, () => put('homeG', 14.2, 2.2, -0.25, 3.8, 'box'));
  sgPut('GlassCourt', -15.2, 6.5, 0.6, 4.2, () => put('homeBl', -15.2, 6.5, 0.6, 3.4, 'box'));
  sgPut('Hothouse', 14.8, -9.5, -0.5, 4.0, () => put('homeA', 14.8, -9.5, -0.5, 3.4, 'box'));
  // Góc sân: đèn Tide; vườn kính và đàn ống ngoài tường
  for (const [x, z] of [[-8.4, -8.4], [8.4, -8.4], [-8.4, 8.6], [8.6, 8.6]]) sgPut('TideLamp', x, z, 0, 3.4);
  sgPut('SummerGarden', -16.5, -1.2, 0.8, 4.2);
  sgPut('ReedOrgan', 16.6, -3.6, -0.9, 3.6);
  // Lò rèn + giá vũ khí
  const sx = 6.2, sz = 5.6;
  put('smith', sx, sz, -H, 3.3, 'box');
  put('rack', sx - 2.4, sz + 1.2, 0, 4, 0.4);
  put('barrel', sx - 2.3, sz - 1.4, 0, 4.5, 0.45);
  // Sạp hàng thương nhân
  const mx = 4.4, mz = -1.5;
  put('market', mx, mz, 0, 2.3, 'box', 0, 0);
  put('crate', mx - 2.6, mz + 0.8, 0.4, 4.2, 0.5); put('sack', mx - 2.0, mz + 1.5, 0, 5);
  // Giếng giữa sân
  sgPut('Seasons', 2.6, 2.8, 0.3, 3.4, () => put('well', 2.6, 2.8, 0.3, 2.7, 1.0));
  put('bucket', 3.9, 3.6, 0, 4);
  // Tường đá quanh sân + cổng (chừa lối đông, tây, nam)
  const wallRun = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0) - H;
    const n = Math.max(1, Math.round(len / 2.8)), seg = len / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      st.add('wall', x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, ang, [seg / 2, 1.35, 1.35]);
    }
    box(Math.min(x0, x1) - 0.4, Math.min(z0, z1) - 0.4, Math.max(x0, x1) + 0.4, Math.max(z0, z1) + 0.4);
  };
  const gz = -10.2;
  st.add('wallGate', 0, 0, gz, 0, 2.6);
  for (const a of [-2.15, 2.15]) colliders.circles.push({ x: a, z: gz, r: 0.6 });
  wallRun(-10, gz, -2.6, gz); wallRun(2.6, gz, 10, gz);
  wallRun(-10, gz, -10, -1.6); wallRun(-10, 1.6, -10, 10);
  wallRun(10, gz, 10, -1.6); wallRun(10, 1.6, 10, 10);
  wallRun(-10, 10, -2.2, 10); wallRun(2.2, 10, 10, 10);
  // Cờ hai bên cổng, đồ lặt vặt góc sân
  for (const a of [-3.3, 3.3]) put('flag', a, gz + 0.9, H, 6);
  const lampSpots = [[-8.6, -8.6], [8.6, -8.6], [-8.6, 8.6], [8.6, 8.6]];
  put('crateL', -8.4, 1.6, H, 4, 0.5); put('barrel', -8.6, 2.8, 0, 4.5, 0.45);

  // Suối: cầu đá vòm + cối xay nước
  st.add('bridge', BRIDGE_X, 0, STREAM_Z, 0, [5.4, 2.4, 2.4]);
  colliders.boxes.push({ minX: -18.4, maxX: BRIDGE_X - 1.05, minZ: STREAM_Z - 1.7, maxZ: STREAM_Z + 1.7 });
  colliders.boxes.push({ minX: BRIDGE_X + 1.05, maxX: 18.4, minZ: STREAM_Z - 1.7, maxZ: STREAM_Z + 1.7 });
  put('watermill', -9.5, STREAM_Z + 3.4, 0.2, 3.2, 'box');

  // Đồng cỏ: cối xay gió, xưởng gỗ, lều, sân khấu
  put('windmill', 12.5, -21, -0.4, 3.4, 'box');
  put('lumber', -12.5, -27, 0.5, 3.2, 'box');
  put('logs', -9.6, -25, 0.3, 3.2, 0.9);
  put('tent', 9.5, -31, 0.4, 3.6, 'circle'); put('tent', 12.2, -33.4, -0.3, 3.2, 'circle');
  put('stage', -10.5, -17.5, 0.2, 3.2, null);
  put('wheel', 10.8, -24.5, 0.8, 4, 0.6);
  put('stones', -6.5, -33, 0.4, 3.5, 0.8);

  // Ao sen góc đông nam: đá viền + sen
  const pond = { x: 13.2, z: 8.4, r: 2.6 };
  const ROCKS = ['rockA', 'rockB', 'rockC', 'rockD', 'rockE'];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; st.add(pick(ROCKS), pond.x + Math.cos(a) * (pond.r + 0.25), 0, pond.z + Math.sin(a) * (pond.r + 0.25), R() * 6, 3 + R() * 1.5); }
  for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = R() * 1.9; st.add(pick(['lilyA', 'lilyB']), pond.x + Math.cos(a) * d, 0.06, pond.z + Math.sin(a) * d, R() * 6, 4 + R() * 2); }
  colliders.circles.push({ x: pond.x, z: pond.z, r: pond.r + 0.4 });
  for (let i = 0; i < 14; i++) { const x = (R() - 0.5) * 30, z = STREAM_Z + (R() < 0.5 ? -1.6 : 1.6); if (Math.abs(x - BRIDGE_X) > 2) st.add(pick(['plantA', 'plantC']), x, -0.05, z, R() * 6, 4 + R() * 2); }

  // Rừng sương: tháp chùa (đích khám phá), mỏ đá, phế tích
  put('pagoda', -9.5, -55.5, 0.4, 2.7, 'box');
  put('mine', 10.5, -52.5, -0.5, 3.0, 'box');
  put('ruin', -11.5, -46.5, 0.6, 3.0, 'box');
  put('stones', 8, -55.5, 0, 3.2, 0.8);

  // ---------- Chặng 2 · Thành Cổ (z −62 → −89): tường thành có cổng, tháp canh, phế tích, cờ ----------
  const cgx = pathX(CASTLE_Z);
  st.add('wallGate', cgx, 0, CASTLE_Z, 0, 2.8);
  for (const a of [-2.3, 2.3]) colliders.circles.push({ x: cgx + a, z: CASTLE_Z, r: 0.65 });
  wallRun(-17.5, CASTLE_Z, cgx - 2.8, CASTLE_Z); wallRun(cgx + 2.8, CASTLE_Z, 17.5, CASTLE_Z);
  put('tower', -15.2, CASTLE_Z - 1.8, 0, 3.4, 'box'); put('tower', 15.2, CASTLE_Z - 1.8, Math.PI, 3.4, 'box');
  for (const a of [-3.6, 3.6]) put('flag', cgx + a, CASTLE_Z - 0.9, H, 6.5);
  put('tower', -10.8, -76.5, 0.3, 3.9, 'box');
  put('ruin', 10.6, -73.5, -0.4, 3.4, 'box');
  put('ruin', -11.4, -85.2, 0.9, 3.1, 'box');
  put('tower', 11.2, -84.8, -0.6, 3.2, 'box');
  put('smith', 13.4, -78.6, -H, 2.8, 'box'); // xưởng rèn bỏ hoang trong thành
  put('rack', 9.6, -79.8, 0.2, 4, 0.4);
  for (const [x, z, r] of [[-6.5, -68.5, 0.3], [6.2, -82.5, -0.4], [-5.8, -80.6, 1.2]]) st.add('wall', x, 0, z, r, [1.6, 1.1, 1.3]);
  for (const [x, z, r] of [[-6.5, -68.5, 0.3], [6.2, -82.5, -0.4], [-5.8, -80.6, 1.2]]) colliders.circles.push({ x, z, r: 1.3 });
  put('barrel', -8.2, -70.2, 0, 4.4, 0.45); put('crate', 7.9, -70.8, 0.5, 4, 0.5); put('crateL', -4.6, -86.4, 0.2, 3.8, 0.5);
  put('stones', 4.6, -75.5, 0.7, 3.4, 0.8); put('stones', -14.6, -70.5, 0.2, 3, 0.8);
  for (const [x, z] of [[-3.2, -66.5], [3.8, -66.5], [-3.1, -78], [3.9, -78]]) put('flag', pathX(z) + x, z, H, 5.2);

  // ---------- Chặng 2 · Đền Bóng Tối (z −89 → −117): cổng đá, hàng cột, lư lửa, đấu trường Rồng ----------
  const dark = new Builder();
  const tgx = pathX(TEMPLE_Z);
  const STONE = '#5f566b', STONE2 = '#4e4659', RED = '#7e3346';
  // cổng đền: hai cột đá + hai xà ngang (kiểu cổng đền phương Đông, tự dựng)
  for (const a of [-2.6, 2.6]) { dark.add(CYL6, STONE, tgx + a, 2.4, TEMPLE_Z, 0, 0, 0, 0.42, 4.8, 0.42); dark.add(BOX, STONE2, tgx + a, 0.25, TEMPLE_Z, 0, 0, 0, 1.2, 0.5, 1.2); colliders.circles.push({ x: tgx + a, z: TEMPLE_Z, r: 0.6 }); }
  dark.add(BOX, RED, tgx, 4.95, TEMPLE_Z, 0, 0, 0, 7.4, 0.42, 0.7); dark.add(BOX, STONE, tgx, 4.25, TEMPLE_Z, 0, 0, 0, 6.2, 0.26, 0.42);
  wallRun(-17.5, TEMPLE_Z, tgx - 3.4, TEMPLE_Z); wallRun(tgx + 3.4, TEMPLE_Z, 17.5, TEMPLE_Z);
  const braziers = [];
  const brazier = (x, z) => { dark.add(CYL6, STONE2, x, 0.45, z, 0, 0, 0, 0.36, 0.9, 0.36); dark.add(CYL6, '#3b3445', x, 1.0, z, 0, 0, 0, 0.55, 0.22, 0.55); braziers.push([x, 1.35, z]); colliders.circles.push({ x, z, r: 0.55 }); };
  // hàng cột dọc lối vào
  for (let z = TEMPLE_Z - 3.5; z > ARENA.z + ARENA.r + 1.5; z -= 3.6) for (const sd of [-1, 1]) {
    const x = pathX(z) + sd * 3.1;
    dark.add(CYL6, STONE, x, 1.6, z, 0, 0, 0, 0.32, 3.2, 0.32); dark.add(BOX, STONE2, x, 3.25, z, 0, 0, 0, 0.8, 0.22, 0.8);
    colliders.circles.push({ x, z, r: 0.45 });
  }
  brazier(tgx - 4.2, TEMPLE_Z - 1.4); brazier(tgx + 4.2, TEMPLE_Z - 1.4);
  // đấu trường: vòng cột gãy + lư lửa, chừa lối vào phía nam
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12; if (Math.abs(Math.sin(a) - 1) < 0.05) continue;
    const x = ARENA.x + Math.cos(a) * (ARENA.r + 0.9), z = ARENA.z + Math.sin(a) * (ARENA.r + 0.9);
    if (z > ARENA.z + ARENA.r * 0.8 && Math.abs(x - ARENA.x) < 3) continue; // lối vào
    const h = i % 3 === 1 ? 1.6 : 3.4;
    dark.add(CYL6, i % 2 ? STONE : STONE2, x, h / 2, z, a, 0, 0, 0.42, h, 0.42);
    colliders.circles.push({ x, z, r: 0.55 });
  }
  for (const a of [0.6, 2.55, 3.75, 5.65]) brazier(ARENA.x + Math.cos(a) * (ARENA.r - 0.6), ARENA.z + Math.sin(a) * (ARENA.r - 0.6));
  // bệ thờ sau đấu trường
  dark.add(BOX, STONE2, 0, 0.35, -114.2, 0, 0, 0, 7, 0.7, 3); dark.add(BOX, STONE, 0, 0.95, -114.6, 0, 0, 0, 5, 0.5, 2.2);
  dark.add(BOX, RED, 0, 2.2, -115.2, 0, 0, 0, 3.4, 2.0, 0.5);
  box(-3.6, -115.8, 3.6, -112.6);
  // tượng đá hai bên
  for (const sd of [-1, 1]) { dark.add(BOX, STONE2, sd * 12.5, 0.4, -97, 0, 0, 0, 1.6, 0.8, 1.6); dark.add(CYL6, STONE, sd * 12.5, 2.0, -97, 0, 0, 0, 0.55, 2.6, 0.55); dark.add(BOX, RED, sd * 12.5, 3.55, -97, 0.6, 0, 0, 0.9, 0.9, 0.9); colliders.circles.push({ x: sd * 12.5, z: -97, r: 1.1 }); }
  scene.add(dark.mesh());

  // Đá rải rác
  for (let i = 0; i < 80; i++) {
    const z = -115 + R() * 125, x = (R() * 2 - 1) * 17;
    if (Math.abs(x - pathX(z)) < 2.2 || (Math.abs(x) < 10.5 && z > -11) || Math.abs(z - STREAM_Z) < 2.5) continue;
    if (Math.abs(z - CASTLE_Z) < 2 || Math.abs(z - TEMPLE_Z) < 2 || Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 2.5 || z < -111) continue;
    if (z < TEMPLE_Z && Math.abs(x - pathX(z)) < 4.4) continue;
    const s = 3 + R() * 4;
    st.add(pick(ROCKS), x, 0, z, R() * 6, s);
    if (s > 5) colliders.circles.push({ x, z, r: 0.08 * s });
  }

  // Viền đồi núi ngoài biên (tạo khung cảnh, không đi tới được); v3.13.0 lùi ra sau cao nguyên
  for (let z = -116; z < 22; z += 8.5) for (const side of [-1, 1]) {
    const wing = z > HL_AREA.minZ - 4 && z < HL_AREA.maxZ + 4;
    const x = side * (wing ? 51 + R() * 4 : 23 + R() * 3);
    st.add(z < -42 ? pick(['mtnA', 'mtnB', 'mtnC']) : pick(['hillsA', 'hillsB', 'hillsC', 'mtnC']), x, wing ? groundH(x, z) - 1 : -0.3, z + R() * 2, R() * 6, (4.2 + R() * 1.6) * (wing ? 1.8 : 1));
  }
  for (let x = -24; x <= 24; x += 9) { st.add(pick(['hillsA', 'hillsB', 'hillsC']), x + R() * 2, -0.3, 19 + R() * 2, R() * 6, 4 + R()); }

  scene.add(st.mesh());

  // ---------- Cây (InstancedMesh có gió) ----------
  const trees = sg ? new SgTrees(sg, hi) : new Trees(kit, ['treeA', 'treeB', 'tAs', 'tAm', 'tBs', 'tBm', 'tAl', 'tBl', 'stump'], hi);
  const blobs = new Inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, color: '#ffffff' }), 320);
  const GREEN = ['#6fae4f', '#5c9a44', '#86c15f', '#79b356'];
  const DARK = ['#3f7a46', '#356b3d', '#4b8a50'];
  const clear = (x, z, r = 1.2) => {
    if (Math.abs(x - pathX(z)) < 1.9 + r * 0.5 && z < -9) return false;
    if (Math.abs(x) < 10.8 && z > -11 && z < 10.8) return false;
    if (Math.abs(z - STREAM_Z) < 2.4) return false;
    if (Math.abs(z - CASTLE_Z) < 2.4 || Math.abs(z - TEMPLE_Z) < 2.4) return false;
    if (Math.hypot(x - pond.x, z - pond.z) < pond.r + 1) return false;
    if (advBlocked(x, z, r)) return false; // kênh, hòm, nguyên liệu (Phiêu lưu)
    for (const bx of colliders.boxes) if (x > bx.minX - r && x < bx.maxX + r && z > bx.minZ - r && z < bx.maxZ + r) return false;
    return true;
  };
  const tree = (x, z, key, s = 1) => {
    const g = Math.max(0, groundH(x, z));
    const big = !['treeA', 'treeB', 'stump'].includes(key);
    if (sg) trees.addSg(key, x, g - 0.05, z, R() * 6, s * (0.85 + R() * 0.35), R);
    else trees.add(key, x, g - 0.05, z, R() * 6, s * (big ? 2.8 : 3.2) * (0.85 + R() * 0.35));
    blobs.add(x, 0.03, z, big ? 4.6 * s : 2.2 * s, 1, big ? 4.6 * s : 2.2 * s, '#ffffff');
    colliders.circles.push({ x, z, r: big ? 1.5 * s : 0.42 * s });
  };
  // Cây trong và quanh làng
  [[-12.5, -3.5, 'treeB'], [-12.8, 1.4, 'treeA'], [12.4, -6.4, 'treeB'], [-4.6, 13, 'treeA'], [5.5, 13.2, 'treeB'], [16.6, -3.2, 'tBs'], [-16.8, -1.5, 'tAs'], [16.3, 12.6, 'tBs'], [10.6, 12.4, 'treeB'], [-12.2, 11.6, 'tAs'], [-16.2, -13.4, 'tBs'], [16.2, -14, 'treeA']].forEach(([x, z, k]) => tree(x, z, k));
  [[-5.5, STREAM_Z + 3.6, 'treeB'], [6.5, STREAM_Z + 3.4, 'tBs'], [-11, STREAM_Z - 3.8, 'tAs'], [11.5, STREAM_Z - 3.9, 'treeB']].forEach(([x, z, k]) => tree(x, z, k));
  // Đồng cỏ: cây thưa, cụm cây ở rìa
  for (let i = 0; i < 80; i++) {
    const z = -14 - R() * 24, x = (R() * 2 - 1) * 18;
    if (!clear(x, z, 1.8) || (Math.abs(x) < 12 && R() < 0.75)) continue;
    tree(x, z, Math.abs(x) > 14 ? pick(['tBs', 'tBm']) : pick(['treeB', 'treeB', 'treeA']));
  }
  // Rừng sương: thông dày ở mép, thưa ở giữa
  for (let i = 0; i < 150; i++) {
    const z = -44 - R() * 18, x = (R() * 2 - 1) * 18.5;
    if (!clear(x, z, 1.6) || (Math.abs(x - pathX(z)) < 6 && R() < 0.8)) continue;
    tree(x, z, Math.abs(x) > 13 && R() < 0.5 ? pick(['tAm', 'tAs']) : pick(['treeA', 'treeA', 'treeB', 'stump']));
  }
  // Thành Cổ: cây thưa, gốc cụt; Đền Bóng Tối: vài cây khô ở rìa
  for (let i = 0; i < 70; i++) {
    const z = CASTLE_Z - 2.5 - R() * 24, x = (R() * 2 - 1) * 18;
    if (!clear(x, z, 1.6) || Math.abs(x) < 9 || R() < 0.35) continue;
    tree(x, z, pick(['stump', 'tAs', 'treeB', 'stump']));
  }
  for (let i = 0; i < 50; i++) {
    const z = TEMPLE_Z - 2.5 - R() * 22, x = (R() * 2 - 1) * 18;
    if (!clear(x, z, 1.6) || Math.abs(x) < 13 || Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 3) continue;
    tree(x, z, pick(['stump', 'stump', 'tAs']));
  }
  // Cỏ và hoa (lá cỏ nhỏ dựng bằng code, chỉ là lớp phủ mặt đất)
  const grass = new Inst(new THREE.ConeGeometry(0.07, 0.42, 3).translate(0, 0.21, 0), swayMat(0.3, true), hi ? 1800 : 600);
  const flowers = new Inst(new THREE.IcosahedronGeometry(0.1, 0), swayMat(0.05, false), hi ? 420 : 140);
  for (let i = 0; i < grass.mesh.instanceMatrix.count; i++) {
    const z = -62 + R() * 76, x = (R() * 2 - 1) * 18;
    if (Math.abs(x) < 10.3 && z > -10.3 && z < 10.3) continue;
    if (Math.abs(x - pathX(z)) < 1.2 && z < -9) continue;
    if (Math.abs(z - STREAM_Z) < 2 || advBlocked(x, z)) continue;
    const s = 0.7 + R() * 0.8;
    grass.add(x, 0, z, s, s * (z < -42 ? 1.4 : 1), s, z < -42 ? pick(DARK) : pick(GREEN), R() * 6);
  }
  const FL = ['#ffffff', '#ffe066', '#ff9ec4', '#c9a3ff', '#ffb36b'];
  for (let i = 0; i < flowers.mesh.instanceMatrix.count; i++) {
    const z = -40 + R() * 52, x = (R() * 2 - 1) * 17;
    if ((Math.abs(x) < 10.3 && z > -10.3 && z < 10.3) || (Math.abs(x - pathX(z)) < 1.3 && z < -9) || Math.abs(z - STREAM_Z) < 2) continue;
    flowers.add(x, 0.28, z, 1, 0.8, 1, pick(FL));
  }
  // ---------- v3.13.0: Cao nguyên hai bên (sinh theo hạt giống người học) ----------
  {
    const A = HL_AREA, wingTree = (z) => (z > -12 ? ['treeB', 'tBs', 'tBm'] : z > STREAM_Z ? ['tBs', 'tBm', 'treeB'] : z > CASTLE_Z ? ['tAm', 'tAs', 'treeA'] : z > TEMPLE_Z ? ['stump', 'tAs', 'treeB'] : ['stump', 'stump', 'tAs']);
    const free = (x, z, r) => !HL.water(x, z) && !HL.onStair(x, z) && !HL.peaks.some((p) => Math.hypot(x - p.x, z - p.z) < 3.4)
      && !HL.crossings.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r) && Math.abs(HL.rivers.find((v) => v.side === Math.sign(x)).at(z) - x) > 2.6 + r;
    // Cây: dày ở sườn thấp, thưa dần, không mọc trên tuyết
    const nT = hi ? 300 : 140;
    for (let i = 0; i < nT * 3 && nT > 0; i++) {
      const side = R() < 0.5 ? -1 : 1, x = side * (A.inner + 1.2 + R() * (A.outer - A.inner - 1)), z = A.minZ + 2 + R() * (A.maxZ - A.minZ - 4);
      const y = groundH(x, z);
      if (y > 9.5 || !free(x, z, 1.2) || HL.fbm(x * 0.09 + 3, z * 0.09) < 0.42) continue;
      tree(x, z, pick(wingTree(z)), 0.9 + R() * 0.3);
    }
    // Đá trên sườn cao
    if (sg) {
      const rocks = [];
      for (let i = 0; i < (hi ? 90 : 40); i++) {
        const side = R() < 0.5 ? -1 : 1, x = side * (A.inner + 2 + R() * (A.outer - A.inner - 2)), z = A.minZ + 2 + R() * (A.maxZ - A.minZ - 4);
        const y = groundH(x, z);
        if (y < 3 || !free(x, z, 0.8)) continue;
        const sc = 0.8 + R() * 1.6;
        rocks.push({ name: pick(['Gneiss0', 'Gneiss2', 'Gneiss4', 'Scree0', 'Shard1', 'Spall']), x, y: y - 0.15, z, ry: R() * 6, s: sc });
        if (sc > 1.6) colliders.circles.push({ x, z, r: 0.45 * sc });
      }
      sgScatter(scene, sg, rocks, { shadow: hi });
    }
    // Sông: dải nước uốn theo lòng sông
    const rmat = new THREE.MeshLambertMaterial({ color: '#5fb6d8', transparent: true, opacity: 0.86, depthWrite: false });
    const bmat = new THREE.MeshLambertMaterial({ color: '#8fd6ef', transparent: true, opacity: 0.8, depthWrite: false });
    for (const rv of HL.rivers) {
      const pts = [], z0 = A.minZ + 1, z1 = A.maxZ - 1;
      for (let z = z0; z <= z1; z += 1) pts.push(z);
      const g = new THREE.BufferGeometry(), v = [], uv = [], idx = [];
      pts.forEach((z, i) => {
        const x = rv.at(z), y = HL.riverY(z) * HL.wing(x, z) + 0.02, w = rv.half + 0.5;
        v.push(x - w, y, z, x + w, y, z); uv.push(0, z * 0.12, 1, z * 0.12);
        if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      });
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, rmat); m.renderOrder = 1; m.userData.noCast = true; scene.add(m);
    }
    // Suối: từ sườn mỗi đỉnh chảy xuống sông (chỉ là hình, không chặn đường)
    for (const p of HL.peaks) {
      const rv = HL.rivers.find((r) => r.side === p.side);
      const sx = p.x - p.side * 2.5, sz = p.z + 3.5, ez = p.z + 9, ex = rv.at(ez);
      const v = [], idx = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30, x = sx + (ex - sx) * t + Math.sin(t * 9) * 0.6, z = sz + (ez - sz) * t, y = HL.rawH(x, z) + 0.12, w = 0.35 + t * 0.4;
        v.push(x - w, y, z, x + w, y, z);
        if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, bmat); m.renderOrder = 1; scene.add(m);
    }
    // Bậc thang đá lên đỉnh, cầu đá, bãi đá kê chân
    const stepGeo = new THREE.BoxGeometry(1, 1, 1);
    const steps = new Inst(stepGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), 900);
    const lampItems = [];
    for (const s of HL.stairs) {
      const yaw = Math.atan2(s.bx - s.ax, s.bz - s.az), n = Math.ceil(s.len / 0.55);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t, y = s.hAt(t);
        const low = Math.min(HL.rawH(x, z), y) - 0.6;
        steps.add(x, (y + low) / 2, z, s.w * 2, y - low, 0.62, i & 1 ? '#c2b7a2' : '#b3a891', yaw);
        if (i % 9 === 4) for (const sd of [-1, 1]) lampItems.push({ name: 'Watch', x: x + Math.cos(yaw) * (s.w + 0.45) * sd, y, z: z - Math.sin(yaw) * (s.w + 0.45) * sd, ry: 0, h: 1.9 });
      }
    }
    for (const c of HL.crossings) {
      if (c.kind === 'bridge') continue; // bậc thang đã đi qua sông
      for (let k = -2; k <= 2; k++) steps.add(c.x + k * 0.85, HL.riverY(c.z) - 0.05, c.z + (k & 1) * 0.25, 0.75, 0.4, 0.75, '#9c968a', k);
    }
    scene.add(steps.done());
    // Đỉnh núi: đài ngắm cảnh (quả cầu bốn mùa + đèn)
    for (const p of HL.peaks) {
      const y = HL.walkH(p.x, p.z);
      if (sgCity) {
        sgCityItems.push({ name: 'Seasons', x: p.x + p.side * 0.9, y, z: p.z - 0.6, ry: 0, h: 2.4 });
        sgCityItems.push({ name: p.z < CASTLE_Z ? 'EmberLamp' : 'TideLamp', x: p.x - p.side * 0.6, y, z: p.z + 1.2, ry: 0, h: 2.2 });
      }
      colliders.circles.push({ x: p.x + p.side * 0.9, z: p.z - 0.6, r: 0.7 });
    }
    if (sgCity) sgCityItems.push(...lampItems);
    // Quái trên cao nguyên: 2 chỗ mỗi bên mỗi vùng
    const ZR = { meadow: [-14, STREAM_Z + 2], mistforest: [STREAM_Z - 2, CASTLE_Z + 2], oldcastle: [CASTLE_Z - 2, TEMPLE_Z + 2], darktemple: [TEMPLE_Z - 2, A.minZ + 3] };
    for (const [zid, [za, zb]] of Object.entries(ZR)) for (const side of [-1, 1]) {
      let got = 0;
      for (let k = 0; k < 60 && got < 2; k++) {
        const z = zb + R() * (za - zb), x = side * (A.inner + 3 + R() * 14);
        if (!free(x, z, 1) || groundH(x, z) > 6) continue;
        PLACES[zid].push([x, z]); got++;
      }
    }
  }
  for (const m of trees.meshes()) scene.add(m);
  // Đèn dọc đường lên phía bắc (đổi màu theo vùng), cổng vòm ở đầu Rừng Sương và Thành Cổ
  if (sgCity) {
    let side = 1;
    for (let z = -14; z > -100; z -= 7) {
      side = -side;
      const x = pathX(z) + side * 2.3;
      if (Math.abs(z - STREAM_Z) < 3 || Math.abs(z - CASTLE_Z) < 3 || Math.abs(z - TEMPLE_Z) < 3 || advBlocked(x, z, 0.4)) continue;
      sgPut(z < TEMPLE_Z ? 'EmberLamp' : z < -42 ? 'Watch' : 'TideLamp', x, z, 0, z < -42 && z > TEMPLE_Z ? 2.4 : 3.2);
    }
    for (const z of [-41.5]) { sgPut('Waygate', pathX(z), z, 0, 4.4); colliders.circles.pop(); for (const sx2 of [-1, 1]) colliders.circles.push({ x: pathX(z) + sx2 * 2.1, z, r: 0.5 }); }
    for (const m of sgScatter(scene, sgCity, sgCityItems, { shadow: hi })) m.userData.sgCity = true;
  }
  for (const I of [grass, flowers, blobs]) { const im = I.done(); im.userData.noCast = true; scene.add(im); }

  // ---------- Nước (suối, ao) có gợn chạy ----------
  const ripple = canvasTex(128, (x, s) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
    x.strokeStyle = 'rgba(120,170,200,.35)'; x.lineWidth = 2;
    for (let i = 0; i < 9; i++) { x.beginPath(); const y = (i / 9) * s + 6; x.moveTo(0, y); for (let k = 0; k <= s; k += 8) x.lineTo(k, y + Math.sin(k * 0.15 + i) * 3); x.stroke(); }
  });
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(10, 1);
  const waterMat = new THREE.MeshLambertMaterial({ color: '#5fb6d8', map: ripple, transparent: true, opacity: 0.86 });
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(70, 3.6).rotateX(-Math.PI / 2), waterMat);
  stream.position.set(0, -0.12, STREAM_Z); stream.userData.noCast = true; scene.add(stream);
  const ripple2 = ripple.clone(); ripple2.repeat.set(2, 2); ripple2.needsUpdate = true;
  const pondMesh = new THREE.Mesh(new THREE.CircleGeometry(pond.r, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#5fb6d8', map: ripple2, transparent: true, opacity: 0.9 }));
  pondMesh.position.set(pond.x, 0.04, pond.z); pondMesh.userData.noCast = true; scene.add(pondMesh);

  // ---------- Đèn lồng đỏ + quầng sáng ----------
  const lanterns = new Inst(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ff4a2a', emissiveIntensity: 0.5 }), 40);
  const glowPts = [];
  const hang = (x, y, z) => { lanterns.add(x, y, z, 1, 1.3, 1, '#e0402e'); glowPts.push(x, y, z); };
  // treo dưới mái hiên và hai bên cổng
  [[-3.9, 2.6, -6.6], [-3.9, 2.6, -1.8], [4.6, 2.4, -6.8], [4.6, 2.4, -2.9], [-3.2, 2.9, gz + 0.5], [3.2, 2.9, gz + 0.5], [-4.9, 2.4, 6.4], [sx - 2.2, 2.3, sz + 1.9], [mx + 2.3, 1.95, mz + 1.6], [-9.5 + 2.2, 2.2, -55.5 + 2.2]].forEach(([x, y, z]) => hang(x, y, z));
  lampSpots.forEach(([x, z]) => { hang(x, 1.75, z); colliders.circles.push({ x, z, r: 0.25 }); });
  glowPts.push(sx + 0.9, 1.0, sz - 0.6); // lửa lò rèn
  for (const [x, y, z] of braziers) glowPts.push(x, y, z, x, y + 0.35, z);
  // đuốc trên tường Thành Cổ
  for (const x of [-12, -6.5, 6.5, 12]) { lanterns.add(x, 2.35, CASTLE_Z + 0.75, 0.8, 1.1, 0.8, '#e0402e'); glowPts.push(x, 2.35, CASTLE_Z + 0.75); }
  // dây đèn lồng dọc lối đi
  for (let z = -14; z > -38; z -= 6) for (const s2 of [-1, 1]) { const x = pathX(z) + s2 * 2.0; lanterns.add(x, 1.5, z, 0.8, 1.1, 0.8, '#e0402e'); glowPts.push(x, 1.5, z); colliders.circles.push({ x, z, r: 0.2 }); }
  scene.add(lanterns.done());
  // cột treo đèn dọc lối (nối thêm vào lưới riêng nhỏ)
  const poles = new Builder();
  for (const [x, z] of lampSpots) { poles.add(CYL6, '#6b3b2a', x, 0.95, z, 0, 0, 0, 0.07, 1.9, 0.07); poles.add(BOX, '#6b3b2a', x, 1.9, z, 0, 0, 0, 0.3, 0.05, 0.05); }
  for (let z = -14; z > -38; z -= 6) for (const s2 of [-1, 1]) { const x = pathX(z) + s2 * 2.0; poles.add(CYL6, '#6b3b2a', x, 0.95, z, 0, 0, 0, 0.06, 1.9, 0.06); poles.add(BOX, '#6b3b2a', x - s2 * 0.15, 1.85, z, 0, 0, 0, 0.35, 0.05, 0.05); }
  scene.add(poles.mesh());
  const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPts, 3));
  const glowMat = new THREE.PointsMaterial({ size: 2.2, map: glowTex(), color: '#ffb35c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 });
  const glows = new THREE.Points(gGeo, glowMat); scene.add(glows);

  // ---------- Hạt: cánh hoa rơi, đom đóm, sương rừng ----------
  const NP = hi ? 150 : 50;
  const petalTex = canvasTex(32, (x) => { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(16, 16, 9, 5, 0.6, 0, Math.PI * 2); x.fill(); });
  const pp = new Float32Array(NP * 3), pv = [];
  for (let i = 0; i < NP; i++) { pp[i * 3] = (R() - 0.5) * 22; pp[i * 3 + 1] = R() * 8; pp[i * 3 + 2] = (R() - 0.5) * 26; pv.push({ s: 0.4 + R() * 0.5, ph: R() * 6.28 }); }
  const petGeo = new THREE.BufferGeometry(); petGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const petals = new THREE.Points(petGeo, new THREE.PointsMaterial({ size: 0.2, map: petalTex, color: '#ffc4d6', transparent: true, depthWrite: false, alphaTest: 0.1 }));
  petals.frustumCulled = false; scene.add(petals);

  const NF = hi ? 70 : 24;
  const fp = new Float32Array(NF * 3), fv = [];
  for (let i = 0; i < NF; i++) { const z = -14 - R() * 46; fp[i * 3] = (R() - 0.5) * 30; fp[i * 3 + 1] = 0.4 + R() * 1.8; fp[i * 3 + 2] = z; fv.push({ x: fp[i * 3], y: fp[i * 3 + 1], z, ph: R() * 6.28 }); }
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ size: 0.55, map: glowTex(), color: '#fff08a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  scene.add(fireflies);

  const mistTex = canvasTex(128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
  const mist = new Inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0.38, color: '#eef6f2' }), 14);
  const mistSeed = [];
  for (let i = 0; i < 14; i++) { const m = { x: (R() - 0.5) * 32, z: -44 - R() * 18, s: 6 + R() * 6, v: 0.2 + R() * 0.3 }; mistSeed.push(m); mist.add(m.x, 0.9 + R() * 0.6, m.z, m.s, 1, m.s * 0.6, '#ffffff'); }
  { const mm = mist.done(); mm.userData.noCast = true; scene.add(mm); }
  const dummy = new THREE.Object3D();

  // Tàn lửa tím bay lên ở Đền Bóng Tối
  const NE = hi ? 90 : 30;
  const ep = new Float32Array(NE * 3), ev = [];
  for (let i = 0; i < NE; i++) { const b = braziers[i % braziers.length]; ev.push({ b, ph: R() * 6.28, sp: 0.5 + R() * 0.8, t: R() }); ep[i * 3] = b[0]; ep[i * 3 + 1] = b[1]; ep[i * 3 + 2] = b[2]; }
  const emGeo = new THREE.BufferGeometry(); emGeo.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(emGeo, new THREE.PointsMaterial({ size: 0.32, map: glowTex(), color: '#c58cff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
  embers.frustumCulled = false; embers.visible = false; scene.add(embers);

  return {
    colliders,
    lanterns: lanterns.mesh,
    update(dt, t, hero, night) {
      U.time.value = t;
      SG_UNIFORMS.uTime.value = t;
      SG_UNIFORMS.uHero.value.set(U.hero.value.x, U.hero.value.z);
      ripple.offset.x = (ripple.offset.x + dt * 0.03) % 1;
      ripple2.offset.y = (ripple2.offset.y + dt * 0.02) % 1;
      // cánh hoa quanh nhân vật
      const p = petGeo.attributes.position;
      for (let i = 0; i < NP; i++) {
        const v = pv[i];
        let x = p.getX(i) + (0.35 + Math.sin(t * 0.8 + v.ph) * 0.35) * dt, y = p.getY(i) - v.s * dt, z = p.getZ(i) + Math.cos(t * 0.6 + v.ph) * 0.2 * dt;
        if (y < 0 || Math.abs(x - hero.x) > 12 || Math.abs(z - hero.z) > 14) { x = hero.x + (R() - 0.5) * 22; y = 4 + R() * 5; z = hero.z + (R() - 0.5) * 24; }
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
      petals.material.opacity = 1 - sstep(-30, -44, hero.z) * 0.85;
      // đom đóm (tối và trong rừng)
      const ffOn = Math.max(night, sstep(-40, -48, hero.z) * 0.55);
      fireflies.material.opacity = ffOn;
      if (ffOn > 0.02) {
        const f = ffGeo.attributes.position;
        for (let i = 0; i < NF; i++) { const v = fv[i]; f.setXYZ(i, v.x + Math.sin(t * 0.5 + v.ph) * 1.2, v.y + Math.sin(t * 1.3 + v.ph * 2) * 0.35, v.z + Math.cos(t * 0.4 + v.ph) * 1.2); }
        f.needsUpdate = true;
      }
      glowMat.opacity = 0.32 + night * 0.68;
      lanterns.mesh.material.emissiveIntensity = 0.45 + night * 1.4;
      // sương trôi
      for (let i = 0; i < mistSeed.length; i++) {
        const m = mistSeed[i]; m.x += m.v * dt; if (m.x > 20) m.x = -20;
        dummy.position.set(m.x, 0.9 + Math.sin(t * 0.3 + i) * 0.2, m.z); dummy.scale.set(m.s, 1, m.s * 0.6); dummy.updateMatrix();
        mist.mesh.setMatrixAt(i, dummy.matrix);
      }
      mist.mesh.instanceMatrix.needsUpdate = true;
      embers.visible = hero.z < TEMPLE_Z + 14;
      if (embers.visible) {
        const e = emGeo.attributes.position;
        for (let i = 0; i < NE; i++) { const v = ev[i]; v.t += dt * v.sp * 0.5; if (v.t > 1) v.t = 0; e.setXYZ(i, v.b[0] + Math.sin(t * 2 + v.ph) * 0.35 * v.t, v.b[1] + v.t * 2.4, v.b[2] + Math.cos(t * 1.7 + v.ph) * 0.35 * v.t); }
        e.needsUpdate = true;
      }
    },
  };
}

// Va chạm: đẩy nhân vật ra khỏi hình tròn và hộp, kẹp trong biên bản đồ
export function collide(p, r, col) {
  for (const c of col.circles) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
    if (d < m && d > 1e-4) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; }
  }
  for (const b of col.boxes) {
    if (p.x > b.minX - r && p.x < b.maxX + r && p.z > b.minZ - r && p.z < b.maxZ + r) {
      const l = p.x - (b.minX - r), rr = b.maxX + r - p.x, t = p.z - (b.minZ - r), bb = b.maxZ + r - p.z;
      const m = Math.min(l, rr, t, bb);
      if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r;
    }
  }
  const B = col.bounds || BOUNDS; // khu riêng (Hang Đá Cổ) có biên của nó
  const wide = !col.bounds && HL && p.z > HL_AREA.minZ && p.z < HL_AREA.maxZ;
  const mx = wide ? HL_AREA.outer - 1.5 : B.maxX;
  p.x = Math.max(-mx, Math.min(mx, p.x));
  if (!col.bounds && HL && Math.abs(p.x) > B.maxX) p.z = Math.max(HL_AREA.minZ + 0.3, Math.min(HL_AREA.maxZ - 0.3, p.z));
  p.z = Math.max(B.minZ, Math.min(B.maxZ, p.z));
}

export const PLACES = {
  npcs: [
    { id: 'elder', x: -3.0, z: -4.2 },
    { id: 'merchant', x: 4.4, z: 0.8 },
    { id: 'blacksmith', x: 5.0, z: 4.3 },
  ],
  meadow: [[-6, -19], [6.5, -23], [-8, -29], [7, -33], [-3.5, -36.5]],
  mistforest: [[-5.5, -47], [6, -49.5], [-3, -54], [7, -57.5], [1.5, -59.5]],
  oldcastle: [[-5, -67], [6.5, -71.5], [-6.5, -75.5], [5.5, -79], [-3, -83.5], [7.5, -86]],
  darktemple: [[-7.5, -93.5], [8, -95], [-9, -101], [9.5, -102.5]],
  boss: [ARENA.x, ARENA.z - 1.5],
};
