// ============================================================
// PET-3D-SPECIES.JS (v3.16.0): Linh Thú 3D dựng bằng khối cho đủ 20 loài, khớp tranh 2D của từng loài.
// Cáo lửa vẫn là cáo, gà sét vẫn là gà sét: cùng một dáng ở Thảo Nguyên, trận đấu và Linh Thú hoang.
// Loài hoang dã mượn dáng loài gốc (WILD_SPECIES.base) và xoay màu theo hue như tranh.
// Bậc tiến hoá: Bậc 1 thêm gai/lông theo màu nhấn, Bậc 2 thêm hào quang hệ, Bậc Tối Thượng thêm vương miện.
// Trả về { obj, update(dt, moving), play(name) } giống Linh Thú Starglade, để sân đấu gọi Attack / Hit.
// ============================================================
import * as THREE from '../vendor/three/three.module.min.js';
import { toonMat, cuteEye, finishActor } from './pet-world-3d-models.js';
import { PET_SPECIES } from './pet-data.js';
import { wildSpeciesById } from './pet-wild-species.js';
import { petStageOf } from './pet-engine.js';

const ELEM_GLOW = { fire: 0xff7a2f, water: 0x3fb6ff, grass: 0x4ccf6a, thunder: 0xffd23f, light: 0xffe08a, earth: 0xd19a55, shadow: 0xa77cff };

// plan: quad (4 chân) · bird (2 chân, cánh) · fish (bơi lơ lửng) · seal · crab · shroom · bee
// c = [lông chính, bụng/mặt, màu nhấn, mắt]
export const SPECIES_LOOK = Object.freeze({
  hoa_ho:       { plan: 'quad', c: ['#f08a3a', '#fff1dc', '#ffcf4a', '#7a3b12'], ears: 'fox', tail: 'flame', snout: 0.8 },
  thuy_long:    { plan: 'quad', c: ['#5fb4ee', '#d4f0ff', '#2f7fc6', '#123e6b'], ears: 'none', horns: true, wings: 'small', tail: 'dragon', fins: true, snout: 0.7, upright: 0.25 },
  moc_mieu:     { plan: 'quad', c: ['#b8e3a8', '#f4f7e8', '#5fbf4a', '#2f5a1c'], ears: 'cat', tail: 'thin', sprout: true, snout: 0.3 },
  loi_ung:      { plan: 'bird', c: ['#ffd84a', '#fff3a8', '#2f3a8f', '#3a2a10'], beak: '#f39b2f', crest: 'bolt' },
  quang_khuyen: { plan: 'quad', c: ['#e8ad62', '#fff3df', '#c97f3a', '#4a2a10'], ears: 'dog', tail: 'curl', snout: 0.75 },
  nham_quy:     { plan: 'quad', c: ['#c9925a', '#e9c08a', '#7a4021', '#3a2010'], ears: 'none', shell: '#8a4b2a', tail: 'stub', snout: 0.4, low: true },
  phuong_tieu:  { plan: 'bird', c: ['#e8452e', '#ffb36b', '#ffd34f', '#3a1508'], beak: '#f7b733', crest: 'flame', tailFeathers: true },
  hoa_su:       { plan: 'quad', c: ['#f0a640', '#fff0d0', '#e0602a', '#4a2408'], ears: 'round', mane: true, tail: 'lion', snout: 0.55 },
  hai_tinh:     { plan: 'fish', c: ['#6fb6f0', '#eaf7ff', '#ffffff', '#123e6b'], cloud: true },
  bang_hai_cau: { plan: 'seal', c: ['#eef4fb', '#ffffff', '#8fd6ef', '#1a2a3a'], gem: true },
  ngoc_cua:     { plan: 'crab', c: ['#e8664f', '#ffd7c8', '#4fa3b8', '#1a1a1a'] },
  nam_lun:      { plan: 'shroom', c: ['#f4e2c4', '#fff4e2', '#e0483a', '#3a2010'] },
  loc_rung:     { plan: 'quad', c: ['#e8cfa0', '#fff6e6', '#6fbf73', '#3a2410'], ears: 'deer', antlers: true, spots: true, tail: 'puff', snout: 0.55, tall: true },
  ong_mat:      { plan: 'bee', c: ['#f6c443', '#fff0b0', '#3a2a1a', '#2a1a08'] },
  phong_thu:    { plan: 'quad', c: ['#a8e0c8', '#f6f0e0', '#e4f8ee', '#1f4a3a'], ears: 'fox', tail: 'squirrel', snout: 0.3, upright: 0.2 },
  van_dieu:     { plan: 'bird', c: ['#f4f8ff', '#ffffff', '#8ab8e8', '#1a2a4a'], beak: '#f6b24a', crest: 'tuft' },
  dien_thach:   { plan: 'quad', c: ['#fff0c4', '#fff8e4', '#e8c94a', '#3a2a10'], ears: 'none', quills: true, tail: 'none', snout: 0.5, low: true },
  nguyet_tho:   { plan: 'quad', c: ['#f3f0fb', '#ffffff', '#b9a6ef', '#3a2a5a'], ears: 'bunny', tail: 'puff', moon: true, snout: 0.2, upright: 0.35 },
  thach_gau:    { plan: 'quad', c: ['#9a6a44', '#d9b48a', '#7fd3e8', '#2a1608'], ears: 'round', gem: true, tail: 'stub', snout: 0.6, chunky: true },
  tinh_linh_cu: { plan: 'bird', c: ['#3d4a85', '#e2dcc8', '#ffd34f', '#2a1a08'], beak: '#f0b23a', crest: 'owl', owl: true },
});

// Loài nuôi + loài hoang → dáng + màu
export function lookFor(speciesId) {
  if (SPECIES_LOOK[speciesId]) return { id: speciesId, look: SPECIES_LOOK[speciesId], hue: 0, elem: PET_SPECIES[speciesId]?.elem || 'light' };
  const w = wildSpeciesById(speciesId);
  if (w && SPECIES_LOOK[w.base]) return { id: w.base, look: SPECIES_LOOK[w.base], hue: w.hue || 0, elem: w.elem };
  return null;
}

const matCache = new Map();
function M(hex, glow = 0) {
  const k = `${hex}|${glow}`;
  if (!matCache.has(k)) matCache.set(k, toonMat(new THREE.Color(hex), glow ? { emissive: new THREE.Color(hex), emissiveIntensity: glow } : {}));
  return matCache.get(k);
}
const SPH = new THREE.SphereGeometry(1, 14, 11);
const CONE = new THREE.ConeGeometry(1, 1, 8);
const CYL = new THREE.CylinderGeometry(1, 0.85, 1, 8);
const OCTA = new THREE.OctahedronGeometry(1, 0);

function ball(parent, col, [x, y, z], [sx, sy, sz], glow = 0) {
  const m = new THREE.Mesh(SPH, M(col, glow));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  parent.add(m); return m;
}
function cone(parent, col, [x, y, z], r, h, [rx, ry, rz] = [0, 0, 0], glow = 0) {
  const m = new THREE.Mesh(CONE, M(col, glow));
  m.position.set(x, y, z); m.scale.set(r, h, r); m.rotation.set(rx, ry, rz);
  parent.add(m); return m;
}
function rod(parent, col, [x, y, z], r, h, [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(CYL, M(col));
  m.position.set(x, y, z); m.scale.set(r, h, r); m.rotation.set(rx, ry, rz);
  parent.add(m); return m;
}
function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function shiftHue(hex, hue) {
  if (!hue) return hex;
  const c = new THREE.Color(hex); const h = {}; c.getHSL(h);
  if (h.s < 0.12) return hex; // trắng / xám giữ nguyên như tranh
  c.setHSL((h.h + hue / 360) % 1, Math.min(0.62, h.s), Math.min(0.72, h.l));
  return '#' + c.getHexString();
}
function eyes(head, y, z, gap, r, iris) {
  for (const s of [-1, 1]) { const e = cuteEye(r, new THREE.Color(iris).getHex()); e.position.set(s * gap, y, z); e.rotation.y = s * 0.25; head.add(e); }
}
function blush(head, y, z, gap) {
  for (const s of [-1, 1]) { const b = ball(head, '#ff9fb0', [s * gap, y, z], [0.06, 0.035, 0.02]); b.userData.pwNoOutline = true; }
}

// ---------------- Các bộ phận theo kiểu ----------------
function addEars(head, kind, C, r) {
  const [main, belly, acc] = C;
  const ears = [];
  for (const s of [-1, 1]) {
    const p = pivot(head, s * r * 0.55, r * 0.75, -r * 0.05);
    if (kind === 'fox') { cone(p, main, [0, r * 0.28, 0], r * 0.28, r * 0.62, [0, 0, -s * 0.25]); cone(p, belly, [0, r * 0.24, r * 0.06], r * 0.15, r * 0.4, [0, 0, -s * 0.25]); }
    else if (kind === 'cat') { cone(p, main, [0, r * 0.2, 0], r * 0.26, r * 0.45, [0, 0, -s * 0.3]); cone(p, '#ffc0c8', [0, r * 0.17, r * 0.06], r * 0.13, r * 0.28, [0, 0, -s * 0.3]); }
    else if (kind === 'dog') { cone(p, main, [0, r * 0.2, 0], r * 0.3, r * 0.42, [0.2, 0, -s * 0.35]); cone(p, belly, [0, r * 0.17, r * 0.08], r * 0.15, r * 0.26, [0.2, 0, -s * 0.35]); }
    else if (kind === 'round') { ball(p, main, [0, r * 0.08, 0], [r * 0.26, r * 0.26, r * 0.14]); ball(p, belly, [0, r * 0.08, r * 0.06], [r * 0.14, r * 0.14, r * 0.06]); }
    else if (kind === 'bunny') { ball(p, main, [s * r * 0.1, r * 0.6, -r * 0.05], [r * 0.18, r * 0.62, r * 0.12]); ball(p, acc, [s * r * 0.1, r * 0.6, r * 0.04], [r * 0.09, r * 0.44, r * 0.05]); p.rotation.z = -s * 0.25; }
    else if (kind === 'deer') { ball(p, main, [s * r * 0.3, 0, 0], [r * 0.3, r * 0.12, r * 0.1]); p.rotation.z = -s * 0.35; }
    else continue;
    ears.push(p);
  }
  return ears;
}
function addTail(body, kind, C, len) {
  const [main, belly, acc] = C;
  const t = pivot(body, 0, len.y, -len.z);
  if (kind === 'flame') { const f = ball(t, main, [0, 0.14, -0.16], [0.15, 0.15, 0.3]); f.rotation.x = 0.7; const tip = ball(t, acc, [0, 0.3, -0.3], [0.12, 0.15, 0.12], 0.35); tip.userData.pwAnim = true; cone(t, acc, [0, 0.42, -0.34], 0.07, 0.16, [-0.3, 0, 0], 0.45); }
  else if (kind === 'curl') { ball(t, main, [0, 0.18, -0.06], [0.15, 0.15, 0.15]); ball(t, belly, [0, 0.28, 0.02], [0.1, 0.1, 0.1]); }
  else if (kind === 'thin') { rod(t, main, [0, 0.18, -0.14], 0.045, 0.42, [-0.7, 0, 0]); ball(t, acc, [0, 0.36, -0.28], [0.07, 0.07, 0.07]); }
  else if (kind === 'lion') { rod(t, main, [0, 0.12, -0.18], 0.04, 0.42, [-1.0, 0, 0]); ball(t, acc, [0, 0.27, -0.36], [0.11, 0.13, 0.11], 0.4); }
  else if (kind === 'dragon') { cone(t, main, [0, -0.02, -0.28], 0.16, 0.6, [-1.75, 0, 0]); cone(t, acc, [0, 0.07, -0.3], 0.05, 0.16, [0, 0, 0]); }
  else if (kind === 'squirrel') { ball(t, main, [0, 0.24, -0.1], [0.18, 0.3, 0.15]).rotation.x = 0.35; ball(t, acc, [0, 0.46, 0.0], [0.15, 0.15, 0.13]); }
  else if (kind === 'puff') ball(t, '#ffffff', [0, 0.04, -0.04], [0.1, 0.1, 0.1]);
  else if (kind === 'stub') ball(t, main, [0, 0, -0.04], [0.07, 0.07, 0.09]);
  return t;
}

// ---------------- 4 chân ----------------
function buildQuad(L, C, body) {
  const [main, belly, acc, iris] = C;
  const low = L.low ? 0.7 : 1, tall = L.tall ? 1.35 : 1, chunky = L.chunky ? 1.18 : 1;
  const legH = 0.24 * tall * low, by = legH + 0.2 * chunky;
  ball(body, main, [0, by, 0], [0.3 * chunky, 0.25 * chunky, 0.36 * chunky]);
  ball(body, belly, [0, by - 0.05, 0.12], [0.2 * chunky, 0.18 * chunky, 0.25 * chunky]);
  if (L.spots) for (const [x, y, z] of [[0.18, 0.1, 0.05], [-0.2, 0.12, -0.08], [0.1, 0.2, -0.18], [-0.08, 0.22, 0.06]]) { const s = ball(body, '#ffffff', [x, by + y, z], [0.045, 0.045, 0.02]); s.lookAt(x * 4, by + y * 3, z * 3); }
  const legs = [];
  for (const [x, z] of [[-0.16, 0.18], [0.16, 0.18], [-0.16, -0.18], [0.16, -0.18]]) {
    const p = pivot(body, x * chunky, legH + 0.04, z * chunky);
    rod(p, main, [0, -legH / 2, 0], 0.075 * chunky, legH);
    ball(p, belly, [0, -legH + 0.01, 0.02], [0.08 * chunky, 0.05, 0.1]);
    legs.push(p);
  }
  // Đầu to kiểu chibi
  const r = 0.33 * (L.chunky ? 1.05 : 1);
  const head = pivot(body, 0, by + 0.28 + (L.upright || 0) * 0.3, 0.3);
  ball(head, main, [0, 0, 0], [r, r * 0.92, r * 0.9]);
  ball(head, belly, [0, -r * 0.3, r * 0.5], [r * 0.6, r * 0.45, r * 0.42]);
  if (L.snout) { ball(head, belly, [0, -r * 0.22, r * 0.78], [r * 0.32, r * 0.22, r * 0.2 * (1 + L.snout)]); ball(head, '#2a1d18', [0, -r * 0.1, r * (0.92 + L.snout * 0.18)], [0.04, 0.03, 0.03]); }
  eyes(head, r * 0.08, r * 0.78, r * 0.38, 0.072, iris);
  blush(head, -r * 0.22, r * 0.8, r * 0.58);
  const ears = addEars(head, L.ears, C, r);
  if (L.horns) for (const s of [-1, 1]) cone(head, acc, [s * r * 0.35, r * 0.85, -r * 0.2], 0.05, 0.2, [-0.4, 0, -s * 0.3]);
  if (L.fins) for (let i = 0; i < 3; i++) cone(body, acc, [0, by + 0.25 - i * 0.03, 0.12 - i * 0.16], 0.06, 0.16, [-0.3, 0, 0]);
  if (L.sprout) { const sp = pivot(head, 0, r * 0.9, 0); rod(sp, '#4a8a3a', [0, 0.06, 0], 0.015, 0.12); ball(sp, acc, [-0.06, 0.14, 0], [0.07, 0.03, 0.04]).rotation.z = 0.5; ball(sp, acc, [0.06, 0.14, 0], [0.07, 0.03, 0.04]).rotation.z = -0.5; }
  if (L.mane) { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; cone(head, acc, [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.9, -r * 0.2], 0.12, 0.26, [0, 0, a - Math.PI / 2]); } }
  if (L.antlers) for (const s of [-1, 1]) { const a = pivot(head, s * r * 0.3, r * 0.85, -r * 0.1); rod(a, acc, [0, 0.12, 0], 0.025, 0.26, [0, 0, -s * 0.3]); rod(a, acc, [s * 0.06, 0.18, 0], 0.02, 0.14, [0, 0, -s * 1.1]); ball(a, acc, [s * 0.1, 0.26, 0], [0.06, 0.04, 0.03], 0.25); }
  if (L.moon) cone(head, acc, [0, r * 0.95, r * 0.25], 0.07, 0.12, [0.3, 0, 0], 0.4);
  if (L.gem) cone(head, acc, [0, r * 0.98, 0.04], 0.08, 0.2, [0, 0, 0], 0.35);
  if (L.shell) {
    const sh = ball(body, L.shell, [0, by + 0.08, -0.02], [0.4, 0.26, 0.44]);
    for (const [x, z] of [[0, 0], [0.18, 0.15], [-0.18, 0.15], [0.18, -0.17], [-0.18, -0.17], [0, 0.26], [0, -0.28]]) ball(body, acc, [x, by + 0.26 - Math.hypot(x, z) * 0.35, z], [0.1, 0.03, 0.1]);
    sh.userData.shell = true;
  }
  if (L.quills) for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2.4, ry = Math.sin(i * 1.7) * 0.8; cone(body, acc, [Math.sin(ry) * 0.25, by + 0.18 + Math.cos(a) * 0.08, -0.08 - Math.cos(ry) * 0.12 + (i % 3) * 0.05], 0.06, 0.3, [-1.2 + Math.cos(a) * 0.3, ry, 0]); cone(head, acc, [Math.sin(i) * r * 0.5, r * 0.6, -r * 0.4], 0.05, 0.24, [-1, Math.sin(i), 0]); }
  let wings = [];
  if (L.wings) for (const s of [-1, 1]) { const w = pivot(body, s * 0.22, by + 0.2, -0.05); ball(w, acc, [s * 0.16, 0.1, 0], [0.18, 0.05, 0.12]); wings.push(w); }
  const tail = addTail(body, L.tail || 'stub', C, { y: by + 0.05, z: 0.32 * chunky });
  return { head, legs, ears, tail, wings, h: by + 0.6 };
}

// ---------------- Chim ----------------
function buildBird(L, C, body) {
  const [main, belly, acc, iris] = C;
  ball(body, main, [0, 0.42, 0], [0.34, 0.34, 0.32]);
  ball(body, belly, [0, 0.36, 0.14], [0.24, 0.24, 0.2]);
  const head = pivot(body, 0, 0.74, 0.06);
  const r = 0.27;
  ball(head, main, [0, 0, 0], [r, r, r * 0.95]);
  if (L.owl) { ball(head, belly, [-0.1, 0, r * 0.7], [0.12, 0.13, 0.06]); ball(head, belly, [0.1, 0, r * 0.7], [0.12, 0.13, 0.06]); }
  eyes(head, 0.02, r * 0.82, L.owl ? 0.1 : 0.11, L.owl ? 0.085 : 0.065, L.owl ? '#e8a21a' : iris);
  cone(head, L.beak, [0, -0.06, r * 0.98], 0.06, 0.14, [Math.PI / 2, 0, 0]);
  blush(head, -0.06, r * 0.78, 0.17);
  if (L.crest === 'bolt') { cone(head, acc === '#2f3a8f' ? '#ffd84a' : acc, [0, r + 0.06, 0], 0.06, 0.2, [0, 0, 0.3]); cone(head, '#fff27a', [0.05, r + 0.15, 0], 0.05, 0.16, [0, 0, -0.5], 0.4); }
  else if (L.crest === 'flame') for (const [x, h, a] of [[0, 0.24, 0], [-0.06, 0.18, 0.4], [0.06, 0.18, -0.4]]) cone(head, acc, [x, r + h / 2 - 0.02, -0.02], 0.06, h, [-0.2, 0, a], 0.35);
  else if (L.crest === 'tuft') cone(head, acc, [0, r + 0.05, -0.02], 0.05, 0.14, [-0.4, 0, 0]);
  else if (L.crest === 'owl') for (const s of [-1, 1]) cone(head, main, [s * 0.16, r * 0.85, -0.02], 0.07, 0.18, [0, 0, -s * 0.35]);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = pivot(body, s * 0.3, 0.5, -0.02);
    ball(w, main, [s * 0.08, -0.06, 0], [0.09, 0.2, 0.18]);
    ball(w, acc, [s * 0.1, -0.18, -0.04], [0.07, 0.1, 0.14]);
    w.rotation.z = s * 0.2;
    wings.push(w);
  }
  const legs = [];
  for (const s of [-1, 1]) { const p = pivot(body, s * 0.12, 0.14, 0.02); rod(p, '#f0a03a', [0, -0.06, 0], 0.025, 0.14); ball(p, '#f0a03a', [0, -0.13, 0.04], [0.06, 0.025, 0.07]); legs.push(p); }
  const tail = pivot(body, 0, 0.36, -0.28);
  if (L.tailFeathers) for (const a of [-0.35, 0, 0.35]) cone(tail, acc, [a * 0.2, 0.04, -0.14], 0.07, 0.34, [-1.9, a, 0], 0.2);
  else cone(tail, main, [0, 0.02, -0.06], 0.09, 0.18, [-1.9, 0, 0]);
  return { head, legs, ears: [], tail, wings, h: 1.05, bird: true };
}

// ---------------- Cá voi mây ----------------
function buildFish(L, C, body) {
  const [main, belly, acc, iris] = C;
  const float = pivot(body, 0, 0.45, 0);
  ball(float, main, [0, 0, 0], [0.36, 0.32, 0.5]);
  ball(float, belly, [0, -0.13, 0.12], [0.28, 0.18, 0.38]);
  const head = pivot(float, 0, 0.02, 0.28);
  eyes(head, 0.05, 0.17, 0.17, 0.07, iris);
  blush(head, -0.06, 0.17, 0.24);
  if (L.cloud) for (const [x, y, s] of [[0, 0.38, 0.13], [-0.1, 0.33, 0.1], [0.1, 0.33, 0.1], [0, 0.31, 0.1]]) ball(float, '#ffffff', [x, y, 0.08], [s, s * 0.85, s]);
  const wings = [];
  for (const s of [-1, 1]) { const f = pivot(float, s * 0.3, -0.12, 0.12); ball(f, main, [s * 0.12, 0, 0], [0.16, 0.04, 0.09]); wings.push(f); }
  const tail = pivot(float, 0, 0.02, -0.46);
  rod(tail, main, [0, 0, -0.06], 0.09, 0.16, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) ball(tail, main, [s * 0.14, 0.04, -0.16], [0.17, 0.04, 0.09]).rotation.y = s * 0.4;
  return { head, legs: [], ears: [], tail, wings, h: 1.0, float, swim: true };
}

// ---------------- Hải cẩu ----------------
function buildSeal(L, C, body) {
  const [main, belly, acc, iris] = C;
  ball(body, main, [0, 0.26, -0.08], [0.3, 0.25, 0.44]);
  ball(body, belly, [0, 0.2, 0.06], [0.22, 0.16, 0.3]);
  const head = pivot(body, 0, 0.56, 0.24);
  const r = 0.28;
  ball(head, main, [0, 0, 0], [r, r * 0.92, r * 0.95]);
  ball(head, belly, [0, -0.08, r * 0.72], [0.13, 0.09, 0.08]);
  ball(head, '#2a1d18', [0, -0.03, r * 0.9], [0.035, 0.025, 0.02]);
  eyes(head, 0.04, r * 0.8, 0.11, 0.065, iris);
  blush(head, -0.07, r * 0.75, 0.17);
  if (L.gem) cone(head, acc, [0, r * 0.98, 0], 0.07, 0.18, [0, 0, 0], 0.4);
  const wings = [];
  for (const s of [-1, 1]) { const f = pivot(body, s * 0.25, 0.14, 0.12); ball(f, main, [s * 0.1, -0.06, 0.03], [0.14, 0.04, 0.09]); wings.push(f); }
  const tail = pivot(body, 0, 0.12, -0.48);
  for (const s of [-1, 1]) ball(tail, main, [s * 0.1, 0, -0.06], [0.12, 0.04, 0.1]).rotation.y = s * 0.5;
  return { head, legs: [], ears: [], tail, wings, h: 0.85 };
}

// ---------------- Cua ----------------
function buildCrab(L, C, body) {
  const [main, belly, acc, iris] = C;
  ball(body, main, [0, 0.3, 0], [0.38, 0.2, 0.3]);
  ball(body, acc, [0, 0.42, -0.02], [0.34, 0.22, 0.28]); // vỏ ốc ngọc
  for (const [x, z] of [[0.15, 0.1], [-0.15, 0.1], [0, -0.12]]) ball(body, '#7fd0dc', [x, 0.58, z], [0.07, 0.03, 0.07]);
  const head = pivot(body, 0, 0.36, 0.22);
  for (const s of [-1, 1]) { rod(head, main, [s * 0.1, 0.12, 0], 0.025, 0.2); const e = cuteEye(0.065, new THREE.Color(iris).getHex()); e.position.set(s * 0.1, 0.26, 0.03); head.add(e); }
  blush(head, 0.0, 0.08, 0.2);
  const wings = [];
  for (const s of [-1, 1]) {
    const c = pivot(body, s * 0.32, 0.3, 0.18);
    rod(c, main, [s * 0.08, 0, 0.04], 0.05, 0.18, [0, 0, s * 1.2]);
    ball(c, main, [s * 0.18, 0.06, 0.12], [0.14, 0.11, 0.12]);
    cone(c, main, [s * 0.22, 0.12, 0.22], 0.05, 0.14, [1.3, 0, 0]);
    wings.push(c);
  }
  const legs = [];
  for (const s of [-1, 1]) for (const z of [0.05, -0.08, -0.2]) { const p = pivot(body, s * 0.3, 0.24, z); rod(p, main, [s * 0.08, -0.1, 0], 0.025, 0.22, [0, 0, s * 0.7]); legs.push(p); }
  return { head, legs, ears: [], tail: null, wings, h: 0.75, crab: true };
}

// ---------------- Nấm lùn ----------------
function buildShroom(L, C, body) {
  const [main, belly, acc, iris] = C;
  ball(body, main, [0, 0.32, 0], [0.26, 0.28, 0.24]);
  const head = pivot(body, 0, 0.36, 0.0);
  eyes(head, 0.04, 0.22, 0.09, 0.06, iris);
  blush(head, -0.04, 0.22, 0.15);
  const cap = pivot(body, 0, 0.6, 0);
  const capM = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M(acc));
  capM.scale.set(0.46, 0.34, 0.44); cap.add(capM);
  ball(cap, '#f8e8d0', [0, 0.02, 0], [0.42, 0.06, 0.4]);
  for (const [x, z, s] of [[0.2, 0.15, 0.06], [-0.22, 0.08, 0.07], [0.05, -0.25, 0.07], [-0.08, 0.28, 0.05], [0.26, -0.12, 0.05], [0, 0.0, 0.06]]) { const d = ball(cap, '#ffffff', [x, 0.22 + (0.3 - Math.hypot(x, z)) * 0.35, z], [s, s * 0.45, s]); d.lookAt(x * 3, 1, z * 3); }
  const legs = [];
  for (const s of [-1, 1]) { const p = pivot(body, s * 0.1, 0.08, 0.02); ball(p, belly, [0, -0.02, 0.03], [0.08, 0.06, 0.1]); legs.push(p); }
  const wings = [];
  for (const s of [-1, 1]) { const a = pivot(body, s * 0.24, 0.34, 0.02); ball(a, main, [s * 0.05, -0.06, 0], [0.05, 0.1, 0.05]); wings.push(a); }
  return { head, legs, ears: [cap], tail: null, wings, h: 0.95 };
}

// ---------------- Ong mật ----------------
function buildBee(L, C, body) {
  const [main, belly, acc, iris] = C;
  const float = pivot(body, 0, 0.5, 0);
  ball(float, main, [0, 0, -0.04], [0.32, 0.3, 0.36]);
  for (const z of [-0.08, -0.24]) ball(float, acc, [0, 0, z], [0.31 - Math.abs(z) * 0.3, 0.29 - Math.abs(z) * 0.3, 0.05]);
  cone(float, acc, [0, -0.02, -0.4], 0.05, 0.12, [-Math.PI / 2, 0, 0]);
  const head = pivot(float, 0, 0.12, 0.26);
  ball(head, main, [0, 0, 0], [0.24, 0.23, 0.22]);
  eyes(head, 0.02, 0.19, 0.09, 0.06, iris);
  blush(head, -0.06, 0.19, 0.14);
  for (const s of [-1, 1]) { rod(head, acc, [s * 0.08, 0.26, 0.02], 0.012, 0.16, [0.3, 0, -s * 0.3]); ball(head, acc, [s * 0.11, 0.34, 0.05], [0.035, 0.035, 0.035]); }
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.65, depthWrite: false });
  const wings = [];
  for (const s of [-1, 1]) { const w = pivot(float, s * 0.12, 0.22, -0.02); const m = new THREE.Mesh(SPH, wingMat); m.scale.set(0.22, 0.02, 0.13); m.position.set(s * 0.2, 0.04, 0); m.userData.pwNoOutline = true; w.add(m); wings.push(w); }
  return { head, legs: [], ears: [], tail: null, wings, h: 1.0, float, buzz: true };
}

const BUILD = { quad: buildQuad, bird: buildBird, fish: buildFish, seal: buildSeal, crab: buildCrab, shroom: buildShroom, bee: buildBee };

// Linh Thú 3D theo loài. stage: 'baby' | 'evo1' | 'evo2' | 'evo3' (hoặc truyền lv)
export function makeSpecies3D(speciesId, { lv = 5, stage = null, height = 1.1 } = {}) {
  const L0 = lookFor(speciesId);
  if (!L0) return null;
  const { look: L, hue, elem } = L0;
  const st = stage || petStageOf(lv).key;
  const evo = { baby: 0, evo1: 1, evo2: 2, evo3: 3 }[st] ?? 0;
  const C = L.c.map((h, i) => (i === 3 ? h : shiftHue(h, hue)));
  const L2 = { ...L, beak: L.beak && shiftHue(L.beak, hue), shell: L.shell && shiftHue(L.shell, hue) };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const rig = BUILD[L.plan](L2, C, body);
  const glow = ELEM_GLOW[elem] || 0xffffff;

  // Bậc tiến hoá: gai / lông nhấn → hào quang hệ → vương miện
  if (evo >= 1) {
    const back = pivot(body, 0, rig.h * 0.55, -0.06);
    for (let i = 0; i < 3; i++) cone(back, C[2], [0, 0.04 - i * 0.03, 0.1 - i * 0.14], 0.05, 0.16 - i * 0.02, [-0.5, 0, 0], 0.25);
    if (rig.bird) for (const w of rig.wings) ball(w, C[2], [w.position.x > 0 ? 0.14 : -0.14, -0.22, -0.06], [0.05, 0.12, 0.1]);
  }
  const orbs = [];
  if (evo >= 2) {
    const om = new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(OCTA, om); o.scale.setScalar(0.06); o.userData.pwNoOutline = true; root.add(o); orbs.push(o); }
  }
  if (evo >= 3) {
    const crown = pivot(rig.head, 0, 0.34, -0.02);
    rod(crown, '#ffd34f', [0, 0, 0], 0.13, 0.06);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; cone(crown, '#ffd34f', [Math.cos(a) * 0.11, 0.07, Math.sin(a) * 0.11], 0.035, 0.1, [0, 0, 0], 0.3); }
    ball(crown, C[2], [0, 0.04, 0.12], [0.035, 0.035, 0.02], 0.5);
  }

  finishActor(root, rig.swim || rig.buzz ? 0.3 : 0.42);
  // Đưa về chiều cao mong muốn, lớn dần theo bậc như tranh
  const sz = height / Math.max(0.7, rig.h) * (1 + evo * 0.12);
  body.scale.setScalar(sz);

  let t = Math.random() * 6;
  let act = '', actT = 0;
  const actDur = { Attack: 0.42, Hit: 0.36 };
  const api = {
    obj: root,
    speciesId, elem, ready: true,
    play(name) { if (name === 'Attack' || name === 'Hit') { act = name; actT = 0; } },
    update(dt, moving = false) {
      t += dt * (moving ? 12 : 3.6);
      const s = Math.sin(t);
      // Chân đi, thân nhún
      if (moving) {
        rig.legs.forEach((l, i) => { l.rotation.x = Math.sin(t + (i % 2 ? Math.PI : 0) + (i > 1 && !rig.crab ? Math.PI : 0)) * 0.7; });
        body.position.y = Math.abs(s) * 0.06;
        body.scale.y = sz;
      } else {
        rig.legs.forEach((l) => { l.rotation.x *= 0.85; });
        body.position.y = (rig.bird ? Math.abs(s) * 0.02 : 0);
        body.scale.y = sz * (1 + Math.sin(t * 0.9) * 0.02);
      }
      // Cánh / vây / càng
      rig.wings.forEach((w, i) => {
        const sd = i ? -1 : 1;
        if (rig.buzz) w.rotation.z = sd * Math.sin(t * 9) * 0.6;
        else if (rig.bird) w.rotation.z = sd * (0.2 + (moving ? Math.abs(Math.sin(t * 1.6)) * 0.9 : Math.max(0, Math.sin(t * 0.7)) * 0.25));
        else if (rig.crab) w.rotation.y = sd * Math.sin(t * 1.3) * 0.25;
        else w.rotation.z = sd * Math.sin(t * (moving ? 1.2 : 0.6)) * 0.35;
      });
      if (rig.float) { rig.float.userData.y0 ??= rig.float.position.y; rig.float.position.y = rig.float.userData.y0 + Math.sin(t * 0.5) * 0.05; }
      if (rig.tail) rig.tail.rotation.y = Math.sin(t * (moving ? 0.9 : 0.55)) * 0.45;
      rig.ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 0.8 + i) * 0.06; });
      rig.head.rotation.y = Math.sin(t * 0.25) * 0.15;
      // Hào quang xoay quanh
      orbs.forEach((o, i) => { const a = t * 0.35 + (i / orbs.length) * Math.PI * 2; o.position.set(Math.cos(a) * 0.55 * sz, (0.45 + Math.sin(t * 0.6 + i) * 0.15) * sz, Math.sin(a) * 0.55 * sz); o.rotation.y += dt * 3; });
      // Đòn đánh: nhún lùi rồi lao tới; trúng đòn: giật lùi + rung
      body.position.z = 0; body.rotation.x = 0; body.position.x = 0;
      if (act) {
        actT += dt;
        const k = Math.min(1, actT / actDur[act]);
        if (act === 'Attack') { body.position.z = (k < 0.35 ? -k * 0.4 : Math.sin(((k - 0.35) / 0.65) * Math.PI) * 0.45) * sz; body.rotation.x = Math.sin(k * Math.PI) * 0.25; rig.head.rotation.x = -Math.sin(k * Math.PI) * 0.3; }
        else { body.position.z = -Math.sin(k * Math.PI) * 0.22 * sz; body.position.x = Math.sin(actT * 60) * 0.05 * (1 - k); body.rotation.x = -Math.sin(k * Math.PI) * 0.2; }
        if (k >= 1) { act = ''; rig.head.rotation.x = 0; }
      }
    },
  };
  return api;
}
