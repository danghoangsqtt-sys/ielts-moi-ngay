// Cảnh 3D dựng hoàn toàn bằng code (không tải mô hình): làng mái ngói, cổng, đèn lồng, ao, suối, cầu,
// đồng cỏ hoa, rừng trúc sương. Đồ tĩnh gộp vào 1 lưới màu đỉnh; cây cỏ dùng InstancedMesh có gió.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BOUNDS = { minX: -17, maxX: 17, minZ: -61, maxZ: 11.5 };
export const SPAWN = { x: 0, z: 3 };
const STREAM_Z = -41;

// Đường đất từ cổng làng đi lên phía bắc, uốn nhẹ
export const pathX = (z) => (z < -12 ? 2.2 * Math.sin((z + 12) * 0.12) : 0);
const BRIDGE_X = pathX(STREAM_Z);

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Giảm độ rực màu cho hợp phong cách Notion (pastel, dịu mắt)
const HSL = {};
export const mute = (c) => { c.getHSL(HSL); return c.setHSL(HSL.h, HSL.s * 0.72, Math.min(0.92, HSL.l + 0.03)); };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (x, z) => Math.sin(x * 0.35 + 1.3) * Math.cos(z * 0.27) * 0.5 + Math.sin(x * 0.9 + z * 0.6) * 0.25 + Math.sin(z * 1.7 - x * 0.4) * 0.12;

// Vùng: làng / đồng cỏ / rừng sương
export function zoneAt(z) {
  if (z > -12) return { id: 'village', name: 'Làng Khởi Nguyên', lv: 'Khu an toàn' };
  if (z > STREAM_Z) return { id: 'meadow', name: 'Đồng Cỏ', lv: 'A1–A2' };
  return { id: 'mistforest', name: 'Rừng Trúc Sương', lv: 'B1–B2' };
}

// Độ cao đi lại được (chỉ cây cầu cong là khác 0)
export function heightAt(x, z) {
  if (Math.abs(x - BRIDGE_X) < 1.15 && z > STREAM_Z - 2.2 && z < STREAM_Z + 2.2) {
    return 0.55 * Math.sin(Math.PI * (z - (STREAM_Z - 2.2)) / 4.4);
  }
  return 0;
}

function groundH(x, z) {
  const ex = Math.max(0, Math.abs(x) - 17.5);
  const ez = Math.max(0, -61.5 - z) + Math.max(0, z - 12);
  let h = 0.18 * (ex * ex + ez * ez) + (ex + ez > 0 ? noise(x, z) * 0.6 : noise(x, z) * 0.06);
  if (Math.abs(z - STREAM_Z) < 1.9) h -= 0.45 * (1 - Math.abs(z - STREAM_Z) / 1.9);
  return h;
}

// ---------- Bộ gộp đồ tĩnh: mỗi phần mang màu riêng, gộp thành 1 lưới ----------
class Builder {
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
const CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
const ROCK = new THREE.DodecahedronGeometry(0.5, 0);
const SPH = new THREE.IcosahedronGeometry(1, 0);

// Mái ngói cong vểnh hai đầu (mặt cắt lõm, ép dọc theo chiều sâu)
function roofGeo(w, d, h, over = 0.55) {
  const W = w + over * 2, D = d + over * 2;
  const s = new THREE.Shape();
  s.moveTo(-W / 2 - 0.15, 0.32);
  s.quadraticCurveTo(-W * 0.14, h * 0.22, 0, h);
  s.quadraticCurveTo(W * 0.14, h * 0.22, W / 2 + 0.15, 0.32);
  s.lineTo(W / 2 - 0.2, 0);
  s.quadraticCurveTo(0, h * 0.55, -W / 2 + 0.2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -D / 2);
  return g;
}

function house(b, x, z, ry, w, d, wallH, roofColor, opts = {}) {
  const P = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
  const at = (geo, col, px, py, pz, sx, sy, sz, ryy = 0) => b.add(geo, col, px, py, pz, ryy, 0, 0, sx, sy, sz, P);
  at(BOX, '#b9b2a3', 0, 0.18, 0, w + 0.7, 0.36, d + 0.7);              // nền đá
  at(BOX, '#f1e6cc', 0, 0.36 + wallH / 2, 0, w, wallH, d);             // tường vôi
  at(BOX, '#6b3b2a', 0, 0.36 + wallH - 0.12, 0, w + 0.05, 0.24, d + 0.05); // xà gỗ
  const px = w / 2, pz = d / 2;
  for (const [a, c] of [[-px, -pz], [px, -pz], [-px, pz], [px, pz], [-px / 3, pz], [px / 3, pz]]) {
    at(CYL, '#b8382c', a, 0.36 + wallH / 2, c, 0.14, wallH, 0.14);      // cột sơn đỏ
  }
  at(BOX, '#4a2a1f', 0, 0.36 + 0.75, pz + 0.01, 0.95, 1.5, 0.06);      // cửa gỗ
  for (const wx of [-px * 0.62, px * 0.62]) {                         // cửa sổ song gỗ
    at(BOX, '#6b3b2a', wx, 0.36 + wallH * 0.58, pz + 0.02, 0.8, 0.62, 0.05);
    at(BOX, '#e8d4a8', wx, 0.36 + wallH * 0.58, pz + 0.04, 0.66, 0.5, 0.03);
    for (const k of [-0.2, 0, 0.2]) at(BOX, '#6b3b2a', wx + k, 0.36 + wallH * 0.58, pz + 0.06, 0.04, 0.5, 0.02);
  }
  const rh = opts.roofH ?? Math.min(1.9, w * 0.32);
  const top = 0.36 + wallH;
  const rg = roofGeo(w, d, rh);
  rg.rotateY(Math.PI / 2);
  b.add(rg, roofColor, 0, top, 0, 0, 0, 0, 1, 1, 1, P);
  at(BOX, '#2a2f3a', 0, top + rh + 0.06, 0, 0.26, 0.2, d + 1.0);       // sống mái
  for (const e of [-1, 1]) at(CYL6, '#2a2f3a', 0, top + rh + 0.2, e * (d / 2 + 0.55), 0.08, 0.45, 0.08); // đầu đao
  if (opts.tiers) {                                                   // thêm tầng (tháp)
    for (let i = 1; i <= opts.tiers; i++) {
      const s = 1 - i * 0.24, y0 = top + rh * 0.55 + (i - 1) * (wallH * 0.62 + rh * 0.55);
      at(BOX, '#f1e6cc', 0, y0 + wallH * 0.31, 0, w * s, wallH * 0.62, d * s);
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) at(CYL, '#b8382c', a * w * s / 2, y0 + wallH * 0.31, c * d * s / 2, 0.11, wallH * 0.62, 0.11);
      const g2 = roofGeo(w * s, d * s, rh * s, 0.45); g2.rotateY(Math.PI / 2);
      b.add(g2, roofColor, 0, y0 + wallH * 0.62, 0, 0, 0, 0, 1, 1, 1, P);
      if (i === opts.tiers) at(CYL6, '#d4a52a', 0, y0 + wallH * 0.62 + rh * s + 0.35, 0, 0.07, 0.9, 0.07);
    }
  }
  return { minX: x - (Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d) / 2 - 0.35, maxX: x + (Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d) / 2 + 0.35, minZ: z - (Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d) / 2 - 0.35, maxZ: z + (Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d) / 2 + 0.35 };
}

function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const glowTex = () => canvasTex(64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
export const blobTex = () => canvasTex(64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.6, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });

// Vật liệu có gió: dịch đỉnh theo sin thời gian + vị trí cây (InstancedMesh)
export const U = { time: { value: 0 } };
function swayMat(amp, tip, extra = {}) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, ...extra });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uAmp = { value: amp };
    sh.vertexShader = 'uniform float uTime;\nuniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(0.0);
      #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz;
      #endif
      float wv = sin(uTime * 1.7 + ip.x * 0.5 + ip.z * 0.37) + 0.4 * sin(uTime * 3.1 + ip.z * 0.8);
      float kk = ${tip ? 'max(position.y, 0.0)' : '1.0'};
      transformed.x += wv * uAmp * kk;
      transformed.z += wv * uAmp * 0.4 * kk;`);
  };
  m.customProgramCacheKey = () => (tip ? 'sway-tip' : 'sway-all');
  return m;
}

class Inst {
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

export function buildWorld(scene, quality = 'high') {
  const R = rng(20261208);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const colliders = { circles: [], boxes: [] };
  const hi = quality !== 'low';

  // ---------- Mặt đất ----------
  const W = 64, D = 92;
  const gg = new THREE.PlaneGeometry(W, D, 64, 92).rotateX(-Math.PI / 2).translate(0, 0, -25);
  const pos = gg.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), cA = new THREE.Color('#86c25c'), cB = new THREE.Color('#6eae4c'), cF = new THREE.Color('#4c7f45'), cF2 = new THREE.Color('#3f6d3d');
  const cPath = new THREE.Color('#cdb88d'), cSand = new THREE.Color('#dccb9c'), cHill = new THREE.Color('#5e9a4a');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundH(x, z));
    const n = noise(x * 1.7, z * 1.3) * 0.5 + 0.5;
    c.copy(cA).lerp(cB, n);
    const f = sstep(-38, -46, z);
    c.lerp(n > 0.5 ? cF : cF2, f);
    if (Math.abs(x) > 17.5 || z < -61.5 || z > 12) c.lerp(cHill, 0.5);
    if (Math.abs(x) < 9.7 && z > -9.7 && z < 9.7) c.set('#6f6658');
    const dp = Math.abs(x - pathX(z));
    if (z < -9 && dp < 1.5) c.lerp(cPath, sstep(1.5, 0.7, dp) * 0.92);
    const ds = Math.abs(z - STREAM_Z);
    if (ds < 2.6) c.lerp(cSand, sstep(2.6, 1.7, ds));
    mute(c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.matrixAutoUpdate = false;
  scene.add(ground);

  // ---------- Sân đá giữa làng ----------
  const tiles = new Inst(new THREE.BoxGeometry(0.95, 0.08, 0.95), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 420);
  for (let ix = -9; ix <= 9; ix++) for (let iz = -9; iz <= 9; iz++) {
    const g = 0.6 + R() * 0.12 + ((ix + iz) & 1) * 0.03;
    tiles.add(ix, 0.03 + R() * 0.015, iz, 1, 1, 1, new THREE.Color(g, g * 0.94, g * 0.84).getStyle());
  }
  for (let iz = -13; iz <= -10; iz++) tiles.add(0, 0.03, iz, 1.6, 1, 1, '#cfc6b2');
  scene.add(tiles.done());

  // ---------- Đồ tĩnh (gộp 1 lưới) ----------
  const b = new Builder();
  const box = (x0, z0, x1, z1) => colliders.boxes.push({ minX: x0, minZ: z0, maxX: x1, maxZ: z1 });
  colliders.boxes.push(house(b, -6.6, -4.2, Math.PI / 2, 6.2, 4.2, 2.6, '#3d4a63'));   // nhà chính (tây)
  colliders.boxes.push(house(b, 6.8, -4.6, -Math.PI / 2, 5.2, 3.8, 2.4, '#2f6b66'));   // nhà buôn (đông)
  colliders.boxes.push(house(b, -6.8, 6.4, Math.PI / 2, 3.6, 3.6, 2.4, '#3d4a63', { tiers: 2, roofH: 1.2 })); // tháp
  colliders.boxes.push(house(b, -14.5, -9, 0.3, 4.6, 3.4, 2.3, '#2f6b66'));
  colliders.boxes.push(house(b, 14.2, 2, -0.25, 4.4, 3.4, 2.3, '#3d4a63'));

  // Lò rèn: lán mở + đe + bếp lửa
  const sx = 6.2, sz = 5.6;
  for (const [a, c2] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) b.add(CYL, '#6b3b2a', sx + a, 1.3, sz + c2, 0, 0, 0, 0.13, 2.6, 0.13);
  { const rg = roofGeo(3.2, 2.6, 0.9, 0.35); rg.rotateY(Math.PI / 2); b.add(rg, '#5a4636', sx, 2.6, sz); }
  b.add(BOX, '#8c3b2b', sx - 0.6, 0.45, sz - 0.4, 0, 0, 0, 1.2, 0.9, 1.0);
  b.add(BOX, '#3a3f47', sx + 0.7, 0.35, sz + 0.2, 0, 0, 0, 0.7, 0.7, 0.45);
  b.add(BOX, '#4b525c', sx + 0.7, 0.78, sz + 0.2, 0, 0, 0, 1.0, 0.18, 0.5);
  box(sx - 1.7, sz - 1.4, sx + 1.7, sz + 1.4);

  // Sạp hàng thương nhân
  const mx = 4.4, mz = -1.2;
  b.add(BOX, '#7a4a2e', mx, 0.5, mz, 0, 0, 0, 1.8, 0.9, 0.8);
  b.add(BOX, '#e8c46a', mx - 0.45, 1.0, mz, 0, 0, 0, 0.3, 0.1, 0.3);
  b.add(BOX, '#d1495b', mx + 0.4, 1.02, mz, 0, 0, 0, 0.35, 0.14, 0.35);
  for (const a of [-0.85, 0.85]) b.add(CYL6, '#6b3b2a', mx + a, 1.1, mz - 0.35, 0, 0, 0, 0.05, 2.2, 0.05);
  b.add(BOX, '#c0392b', mx, 2.2, mz - 0.05, 0, -0.35, 0, 2.1, 0.06, 1.2);
  box(mx - 1, mz - 0.5, mx + 1, mz + 0.5);

  // Giếng giữa sân
  b.add(CYL, '#9c9488', 2.6, 0.4, 2.8, 0, 0, 0, 0.75, 0.8, 0.75);
  b.add(CYL, '#3b6e8f', 2.6, 0.81, 2.8, 0, 0, 0, 0.55, 0.02, 0.55);
  for (const a of [-0.65, 0.65]) b.add(BOX, '#6b3b2a', 2.6 + a, 1.25, 2.8, 0, 0, 0, 0.1, 1.7, 0.1);
  { const rg = roofGeo(1.4, 1.1, 0.5, 0.2); rg.rotateY(Math.PI / 2); b.add(rg, '#3d4a63', 2.6, 2.05, 2.8); }
  colliders.circles.push({ x: 2.6, z: 2.8, r: 1.0 });

  // Cổng làng (bài phường)
  const gz = -10.6;
  for (const a of [-1.9, 1.9]) { b.add(CYL, '#b8382c', a, 1.85, gz, 0, 0, 0, 0.22, 3.7, 0.22); b.add(BOX, '#8d8577', a, 0.2, gz, 0, 0, 0, 0.7, 0.4, 0.7); colliders.circles.push({ x: a, z: gz, r: 0.45 }); }
  b.add(BOX, '#b8382c', 0, 3.25, gz, 0, 0, 0, 4.9, 0.3, 0.36);
  b.add(BOX, '#b8382c', 0, 2.62, gz, 0, 0, 0, 4.2, 0.2, 0.28);
  b.add(BOX, '#20263a', 0, 2.93, gz + 0.05, 0, 0, 0, 1.1, 0.42, 0.3);
  b.add(BOX, '#e2b33c', 0, 2.93, gz + 0.21, 0, 0, 0, 0.85, 0.24, 0.02);
  { const rg = roofGeo(4.8, 0.7, 0.7, 0.35); rg.rotateY(Math.PI / 2); b.add(rg, '#2f6b66', 0, 3.4, gz); }

  // Tường thấp quanh sân (chừa lối)
  const wall = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
    b.add(BOX, '#ddd5c5', (x0 + x1) / 2, 0.45, (z0 + z1) / 2, -ang, 0, 0, len, 0.9, 0.36);
    b.add(BOX, '#3d4a63', (x0 + x1) / 2, 0.95, (z0 + z1) / 2, -ang, 0, 0, len + 0.1, 0.14, 0.55);
    box(Math.min(x0, x1) - 0.25, Math.min(z0, z1) - 0.25, Math.max(x0, x1) + 0.25, Math.max(z0, z1) + 0.25);
  };
  wall(-10, -10, -2.6, -10); wall(2.6, -10, 10, -10);
  wall(-10, -10, -10, -1.5); wall(-10, 1.5, -10, 10);
  wall(10, -10, 10, -1.5); wall(10, 1.5, 10, 10);
  wall(-10, 10, -2, 10); wall(2, 10, 10, 10);

  // Đèn đá
  const stoneLantern = (x, z) => {
    b.add(BOX, '#a39b8d', x, 0.15, z, 0, 0, 0, 0.55, 0.3, 0.55);
    b.add(BOX, '#b2aa9b', x, 0.6, z, 0, 0, 0, 0.22, 0.7, 0.22);
    b.add(BOX, '#f6d48a', x, 1.1, z, 0, 0, 0, 0.36, 0.32, 0.36);
    b.add(CYL6, '#8f877a', x, 1.36, z, 0.5, 0, 0, 0.42, 0.16, 0.42);
    colliders.circles.push({ x, z, r: 0.4 });
  };
  const lampSpots = [[-8.6, -8.6], [8.6, -8.6], [-8.6, 8.6], [8.6, 8.6]];
  lampSpots.forEach(([x, z]) => stoneLantern(x, z));

  // Suối + cầu cong đỏ
  const bz0 = STREAM_Z - 2.3;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, z = bz0 + t * 4.6, y = 0.55 * Math.sin(Math.PI * t);
    b.add(BOX, i % 2 ? '#9a6a45' : '#8a5c3b', BRIDGE_X, y + 0.02, z, 0, Math.cos(Math.PI * t) * 0.35, 0, 2.2, 0.1, 0.4);
  }
  for (const side of [-1.12, 1.12]) {
    for (let i = 0; i <= 6; i++) { const t = i / 6, z = bz0 + t * 4.6, y = 0.55 * Math.sin(Math.PI * t); b.add(BOX, '#b8382c', BRIDGE_X + side, y + 0.35, z, 0, 0, 0, 0.1, 0.7, 0.1); }
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, z = bz0 + t * 4.6, y = 0.55 * Math.sin(Math.PI * t); b.add(BOX, '#b8382c', BRIDGE_X + side, y + 0.68, z, 0, Math.cos(Math.PI * t) * 0.35, 0, 0.08, 0.08, 0.8); }
  }
  // Suối chặn đường trừ chỗ cầu
  colliders.boxes.push({ minX: -40, maxX: BRIDGE_X - 1.0, minZ: STREAM_Z - 1.7, maxZ: STREAM_Z + 1.7 });
  colliders.boxes.push({ minX: BRIDGE_X + 1.0, maxX: 40, minZ: STREAM_Z - 1.7, maxZ: STREAM_Z + 1.7 });

  // Ao sen góc đông nam
  const pond = { x: 13.2, z: 8.4, r: 2.6 };
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.add(ROCK, '#9a948a', pond.x + Math.cos(a) * (pond.r + 0.2), 0.08, pond.z + Math.sin(a) * (pond.r + 0.2), R() * 3, R(), R(), 0.7 + R() * 0.4, 0.45, 0.7 + R() * 0.4); }
  colliders.circles.push({ x: pond.x, z: pond.z, r: pond.r + 0.4 });

  // Đá rải rác
  for (let i = 0; i < 46; i++) {
    const z = -60 + R() * 70, x = (R() * 2 - 1) * 17;
    if (Math.abs(x - pathX(z)) < 2.2 || (Math.abs(x) < 10.5 && z > -11) || Math.abs(z - STREAM_Z) < 2.5) continue;
    const s = 0.5 + R() * 1.1;
    b.add(ROCK, z < -42 ? '#7d8580' : '#a7a196', x, 0.15 * s, z, R() * 3, R(), R(), s, s * 0.7, s);
    if (s > 0.9) colliders.circles.push({ x, z, r: 0.45 * s });
  }
  // Đền nhỏ trong rừng (đích khám phá)
  colliders.boxes.push(house(b, -9.5, -55.5, 0.5, 4, 3.2, 2.2, '#5b3a5e', { tiers: 1, roofH: 1.1 }));
  stoneLantern(-6.8, -53); stoneLantern(-12, -52.6);
  // Cổng torii giữa rừng
  for (const a of [-1.6, 1.6]) { b.add(CYL, '#c0392b', pathX(-50) + a, 1.6, -50, 0, 0, 0, 0.2, 3.2, 0.2); colliders.circles.push({ x: pathX(-50) + a, z: -50, r: 0.4 }); }
  b.add(BOX, '#c0392b', pathX(-50), 3.05, -50, 0, 0, 0, 4.4, 0.26, 0.34);
  b.add(BOX, '#1f1f24', pathX(-50), 3.25, -50, 0, 0, 0, 4.9, 0.16, 0.42);
  b.add(BOX, '#c0392b', pathX(-50), 2.5, -50, 0, 0, 0, 3.6, 0.18, 0.24);

  scene.add(b.mesh());

  // ---------- Cây cỏ có gió ----------
  const trunks = new Inst(new THREE.CylinderGeometry(0.11, 0.2, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), 220);
  const crowns = new Inst(SPH, swayMat(0.06, false), 900);
  const strands = new Inst(new THREE.ConeGeometry(0.3, 1.7, 5).rotateX(Math.PI).translate(0, -0.85, 0), swayMat(0.22, false), 400);
  const pines = new Inst(new THREE.ConeGeometry(1, 1.5, 7).translate(0, 0.75, 0), swayMat(0.04, true), 300);
  const stems = new Inst(new THREE.CylinderGeometry(0.06, 0.075, 1, 5).translate(0, 0.5, 0), swayMat(0.3, true), 380);
  const leaves = new Inst(new THREE.IcosahedronGeometry(0.5, 0), swayMat(0.3, false), 380);
  const grass = new Inst(new THREE.ConeGeometry(0.07, 0.42, 3).translate(0, 0.21, 0), swayMat(0.3, true), hi ? 2200 : 700);
  const flowers = new Inst(new THREE.IcosahedronGeometry(0.1, 0), swayMat(0.05, false), hi ? 520 : 180);
  const blobs = new Inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, color: '#ffffff' }), 260);
  const PINK = ['#f7b6c8', '#f29bb5', '#fbd0dc', '#f4a7bf'];
  const GREEN = ['#6fae4f', '#5c9a44', '#86c15f', '#79b356'];
  const DARK = ['#3f7a46', '#356b3d', '#4b8a50'];

  const clear = (x, z, r = 1.2) => {
    if (Math.abs(x - pathX(z)) < 1.9 + r * 0.5 && z < -9) return false;
    if (Math.abs(x) < 10.8 && z > -11 && z < 10.8) return false;
    if (Math.abs(z - STREAM_Z) < 2.4) return false;
    if (Math.hypot(x - pond.x, z - pond.z) < pond.r + 1) return false;
    for (const bx of colliders.boxes) if (x > bx.minX - r && x < bx.maxX + r && z > bx.minZ - r && z < bx.maxZ + r) return false;
    return true;
  };
  const shadow = (x, z, s) => blobs.add(x, 0.03, z, s, 1, s, '#ffffff');
  const tree = (x, z, kind) => {
    const s = 0.85 + R() * 0.45;
    const ground = Math.max(0, groundH(x, z));
    if (kind === 'cherry' || kind === 'round') {
      trunks.add(x, ground, z, s, 2.1 * s, s, '#6b4a33', R() * 6, (R() - 0.5) * 0.15, (R() - 0.5) * 0.15);
      const pal = kind === 'cherry' ? PINK : GREEN;
      const k = 5 + Math.floor(R() * 3);
      for (let i = 0; i < k; i++) {
        const a = R() * Math.PI * 2, d = R() * 0.9 * s;
        const r = (0.75 + R() * 0.45) * s;
        crowns.add(x + Math.cos(a) * d, ground + 2.3 * s + R() * 0.8 * s, z + Math.sin(a) * d, r, r * 0.85, r, pick(pal), R() * 6);
      }
      shadow(x, z, 3.2 * s);
    } else if (kind === 'willow') {
      trunks.add(x, ground, z, s * 1.2, 2.6 * s, s * 1.2, '#5e4330', R() * 6);
      crowns.add(x, ground + 2.9 * s, z, 1.3 * s, 0.7 * s, 1.3 * s, '#8fbf55');
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + R() * 0.3, d = (0.9 + R() * 0.5) * s; strands.add(x + Math.cos(a) * d, ground + 3.05 * s, z + Math.sin(a) * d, 1, 0.8 + R() * 0.5, 1, R() > 0.5 ? '#a3cf62' : '#8cbf4f'); }
      shadow(x, z, 3.4 * s);
    } else if (kind === 'pine') {
      trunks.add(x, ground, z, s, 1.2 * s, s, '#5a3d2b');
      for (let i = 0; i < 3; i++) pines.add(x, ground + (1.0 + i * 0.85) * s, z, (1.35 - i * 0.32) * s, 1.3 * s, (1.35 - i * 0.32) * s, pick(DARK), R() * 6);
      shadow(x, z, 2.8 * s);
    } else if (kind === 'bamboo') {
      const k = 6 + Math.floor(R() * 5);
      for (let i = 0; i < k; i++) {
        const bx = x + (R() - 0.5) * 1.6, bz = z + (R() - 0.5) * 1.6, h = 4 + R() * 3;
        stems.add(bx, ground, bz, 1, h, 1, R() > 0.4 ? '#7fae4a' : '#9cc25c');
        for (let j = 0; j < 3; j++) leaves.add(bx + (R() - 0.5) * 0.6, ground + h * (0.7 + j * 0.12), bz + (R() - 0.5) * 0.6, 1 + R() * 0.6, 0.3, 1 + R() * 0.6, pick(['#6fa346', '#88b951', '#5e9440']), R() * 6);
      }
      shadow(x, z, 2.6);
    }
    colliders.circles.push({ x, z, r: kind === 'bamboo' ? 0.8 : 0.42 * s });
  };

  // Cây trang trí trong và quanh làng
  [[-12.5, -4, 'cherry'], [-12.8, 4.5, 'cherry'], [12.4, -8, 'cherry'], [-4.6, 13, 'cherry'], [5.5, 13.2, 'round'], [16, -3, 'round'], [-16.2, 1, 'round'], [16.3, 8.8, 'willow'], [10.6, 11.6, 'willow'], [-12.2, 10.6, 'bamboo'], [-15.8, -12.6, 'bamboo'], [15.6, -12.8, 'pine']].forEach(([x, z, k]) => tree(x, z, k));
  // Cây hai bờ suối
  [[-5.5, STREAM_Z + 3.4, 'willow'], [6.5, STREAM_Z + 3.2, 'willow'], [-11, STREAM_Z - 3.6, 'willow'], [11.5, STREAM_Z - 3.8, 'cherry']].forEach(([x, z, k]) => tree(x, z, k));
  // Đồng cỏ: cây thưa
  for (let i = 0; i < 70 && trunks.n < 120; i++) {
    const z = -14 - R() * 24, x = (R() * 2 - 1) * 18;
    if (!clear(x, z, 1.8) || (Math.abs(x) < 12 && R() < 0.75)) continue;
    tree(x, z, R() < 0.35 ? 'cherry' : 'round');
  }
  // Rừng: thông và trúc dày ở mép, thưa ở giữa
  for (let i = 0; i < 160; i++) {
    const z = -44 - R() * 18, x = (R() * 2 - 1) * 18.5;
    if (!clear(x, z, 1.6) || (Math.abs(x - pathX(z)) < 6 && R() < 0.8)) continue;
    tree(x, z, R() < 0.5 ? 'bamboo' : 'pine');
  }
  // Viền đồi phía xa
  for (let z = -64; z < 16; z += 2.6) for (const side of [-1, 1]) {
    const x = side * (19 + R() * 4.5);
    tree(x, z + R() * 1.5, z < -42 ? (R() < 0.5 ? 'pine' : 'bamboo') : (R() < 0.3 ? 'cherry' : 'round'));
  }
  // Cỏ và hoa
  for (let i = 0; i < grass.mesh.instanceMatrix.count; i++) {
    const z = -62 + R() * 76, x = (R() * 2 - 1) * 18;
    if (Math.abs(x) < 10.3 && z > -10.3 && z < 10.3) continue;
    if (Math.abs(x - pathX(z)) < 1.2 && z < -9) continue;
    if (Math.abs(z - STREAM_Z) < 2) continue;
    const s = 0.7 + R() * 0.8;
    grass.add(x, 0, z, s, s * (z < -42 ? 1.4 : 1), s, z < -42 ? pick(DARK) : pick(GREEN), R() * 6);
  }
  const FL = ['#ffffff', '#ffe066', '#ff9ec4', '#c9a3ff', '#ffb36b'];
  for (let i = 0; i < flowers.mesh.instanceMatrix.count; i++) {
    const z = -40 + R() * 52, x = (R() * 2 - 1) * 17;
    if ((Math.abs(x) < 10.3 && z > -10.3 && z < 10.3) || (Math.abs(x - pathX(z)) < 1.3 && z < -9) || Math.abs(z - STREAM_Z) < 2) continue;
    flowers.add(x, 0.28, z, 1, 0.8, 1, pick(FL));
  }
  // Lá sen trên ao
  for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = R() * 1.8; leaves.add(pond.x + Math.cos(a) * d, -0.02, pond.z + Math.sin(a) * d, 0.9, 0.06, 0.9, '#4f9a4a'); }
  for (const I of [trunks, crowns, strands, pines, stems, leaves, grass, flowers, blobs]) scene.add(I.done());

  // ---------- Nước (suối, ao) có gợn chạy ----------
  const ripple = canvasTex(128, (x, s) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
    x.strokeStyle = 'rgba(120,170,200,.35)'; x.lineWidth = 2;
    for (let i = 0; i < 9; i++) { x.beginPath(); const y = (i / 9) * s + 6; x.moveTo(0, y); for (let k = 0; k <= s; k += 8) x.lineTo(k, y + Math.sin(k * 0.15 + i) * 3); x.stroke(); }
  });
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(10, 1);
  const waterMat = new THREE.MeshLambertMaterial({ color: '#5fb6d8', map: ripple, transparent: true, opacity: 0.86 });
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(70, 3.6).rotateX(-Math.PI / 2), waterMat);
  stream.position.set(0, -0.12, STREAM_Z); scene.add(stream);
  const ripple2 = ripple.clone(); ripple2.repeat.set(2, 2); ripple2.needsUpdate = true;
  const pondMesh = new THREE.Mesh(new THREE.CircleGeometry(pond.r, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#5fb6d8', map: ripple2, transparent: true, opacity: 0.9 }));
  pondMesh.position.set(pond.x, 0.04, pond.z); scene.add(pondMesh);

  // ---------- Đèn lồng đỏ + quầng sáng ----------
  const lanterns = new Inst(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ff4a2a', emissiveIntensity: 0.5 }), 40);
  const glowPts = [];
  const hang = (x, y, z) => { lanterns.add(x, y, z, 1, 1.3, 1, '#e0402e'); glowPts.push(x, y, z); };
  // treo dưới mái hiên và hai bên cổng
  [[-4.0, 2.7, -6.6], [-4.0, 2.7, -1.8], [4.5, 2.5, -6.4], [4.5, 2.5, -2.8], [-1.9, 2.2, -10.2], [1.9, 2.2, -10.2], [-4.9, 2.4, 6.4], [sx - 1.5, 2.3, sz + 1.3], [mx + 0.85, 1.95, mz - 0.5], [-9.5 + 2.4, 2.2, -55.5 + 1.2]].forEach(([x, y, z]) => hang(x, y, z));
  lampSpots.forEach(([x, z]) => glowPts.push(x, 1.1, z));
  glowPts.push(sx - 0.6, 1.0, sz - 0.4); // lửa lò rèn
  // dây đèn lồng dọc lối đi
  for (let z = -14; z > -38; z -= 6) for (const s2 of [-1, 1]) { const x = pathX(z) + s2 * 2.0; lanterns.add(x, 1.5, z, 0.8, 1.1, 0.8, '#e0402e'); glowPts.push(x, 1.5, z); colliders.circles.push({ x, z, r: 0.2 }); }
  scene.add(lanterns.done());
  // cột treo đèn dọc lối (nối thêm vào lưới riêng nhỏ)
  const poles = new Builder();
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
  const mist = new Inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0.55, color: '#eef6f2' }), 14);
  const mistSeed = [];
  for (let i = 0; i < 14; i++) { const m = { x: (R() - 0.5) * 32, z: -44 - R() * 18, s: 6 + R() * 6, v: 0.2 + R() * 0.3 }; mistSeed.push(m); mist.add(m.x, 0.9 + R() * 0.6, m.z, m.s, 1, m.s * 0.6, '#ffffff'); }
  scene.add(mist.done());
  const dummy = new THREE.Object3D();

  return {
    colliders,
    lanterns: lanterns.mesh,
    update(dt, t, hero, night) {
      U.time.value = t;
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
  p.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, p.x));
  p.z = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, p.z));
}

export const PLACES = {
  npcs: [
    { id: 'elder', x: -3.0, z: -4.2 },
    { id: 'merchant', x: 4.4, z: 0.8 },
    { id: 'blacksmith', x: 5.0, z: 4.3 },
  ],
  meadow: [[-6, -19], [6.5, -23], [-8, -29], [7, -33], [-3.5, -36.5]],
  mistforest: [[-5.5, -47], [6, -49.5], [-3, -54], [7, -57.5], [1.5, -59.5]],
};
