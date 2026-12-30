// Bộ đồ họa 2.5D & Low-Poly 3D cho Thảo Nguyên Linh Thú (Phase 27D · v1.79.1)
// - Vẽ texture 2.5D sắc nét (256×256) cho 5 loại rau củ (mầm + chín), cỏ cao nhiều lớp, hoa dại
// - Tái dùng toàn bộ kiến trúc & cây cối Low-Poly KayKit từ `assets/w3d/world.glb` (loadKit)
// - Tái dùng nhân vật chiến binh Low-Poly 3D có xương & hoạt ảnh chạy tay chân + 3 NPC làng
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { loadKit } from './w3d/scenery.js';
import { loadSgNature, loadSgCity, sgScatter, SG_UNIFORMS, SG_DENSITY } from './sg/kit.js';
import { makePilot, NPC_PILOT } from './sg/pilots.js';
import { loadActors, makeActor } from './w3d/actors.js';
import { lookOf } from './w3d/looks.js';
import {
  smooth01, meadowNoise, meadowHeight, terraceSd, terraceOutline, TERRACE_H, TERRACE_OFF,
  TOP, TERRACE_STAIRS, terraceStairAt, northHighlands, walkHeight,
} from './pet-world-terrain.js';
import { mulberry } from './w3d/terrain.js';

// v1.81.0: vị trí dùng chung giữa phần dựng cảnh và phần điều khiển (nút ngữ cảnh, biển tên)
export const PVP_GATE = Object.freeze({ x: 0, z: 12.4 });
// v1.82.0: bản đồ 3 vùng nối đường — Làng (giữa) · Nông Trại Nắng (Đông) · Trang Trại Heo + Đồi Heo Rừng (Tây)
export const FARM_FIELD = Object.freeze({ x: 31, z: 4.2, cols: 4, rows: 3, gap: 2.3 });
export const COOK_SPOT = Object.freeze({ x: 24.6, z: -1.4 });
export const RANCH_PEN = Object.freeze({ x: -30, z: 4.2, hw: 4.6, hd: 3.0 });
export const PIG_FIELD = Object.freeze({ x: -30, z: -12.5, r: 7.2 });
export const WORLD_BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -22, maxZ: 14 });
// v1.85.0: Vườn Cây Ăn Trái (Nam nông trại), Chuồng Gà (bãi cỏ trống Nam đường lớn phía Tây), Đồng Cỏ Bò (Nam chuồng heo)
export const ORCHARD_SPOTS = Object.freeze([
  { x: 27.4, z: 11.6 }, { x: 30.6, z: 11.6 }, { x: 33.8, z: 11.6 }, { x: 37.0, z: 11.6 },
]);
export const COOP = Object.freeze({ x: -21, z: 0.3, hw: 2.4, hd: 1.8 });
export const PASTURE = Object.freeze({ x: -30, z: 11.2, hw: 4.4, hd: 2.3 });
export const NORTH_FIELD = Object.freeze({ x: 31, z: -13 });
export const HAY_FIELD = Object.freeze({ x: -19.5, z: -10.8 });
export const CALF_FIELD = Object.freeze({ x: -19.5, z: -15.6 });
export function farmPlotPos(i) {
  const c = i % FARM_FIELD.cols;
  const size = FARM_FIELD.cols * FARM_FIELD.rows;
  const r = Math.floor((i % size) / FARM_FIELD.cols);
  const field = i < size ? FARM_FIELD : NORTH_FIELD;
  return {
    x: field.x + (c - (FARM_FIELD.cols - 1) / 2) * FARM_FIELD.gap,
    z: field.z + (r - (FARM_FIELD.rows - 1) / 2) * FARM_FIELD.gap,
  };
}

// Chuồng thoáng hướng Nam, mái ngói hai dốc, máng gỗ và cỏ khô ở rìa Tây.
export function buildDairy(scene) {
  const hut = new THREE.Group();
  hut.position.set(PASTURE.x - 2.3, 0, PASTURE.z - 1.1);
  const wood = new THREE.MeshLambertMaterial({ color: 0x824329 });
  const trim = new THREE.MeshLambertMaterial({ color: 0xfde6ad });
  const tile = new THREE.MeshLambertMaterial({ color: 0xbd4129 });
  const hay = new THREE.MeshLambertMaterial({ color: 0xe4b54f });
  const box = (x, y, z, w, h, d, mat, tilt = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    o.position.set(x, y, z);
    o.rotation.z = tilt;
    o.castShadow = true;
    hut.add(o);
  };
  for (const side of [-1, 1]) {
    for (const z of [-0.87, 0.87]) box(side * 1.5, 1.05, z, 0.15, 2.1, 0.15, trim);
    box(side * 0.86, 2.34, 0, 2, 0.18, 2.45, tile, -side * 0.43);
    box(side * 0.78, 2.28, 1.21, 1.75, 0.12, 0.12, trim, -side * 0.43);
  }
  box(0, 1.85, 0.93, 3.15, 0.18, 0.18, trim);
  box(0, 0.9, -0.92, 3, 1.8, 0.15, wood);
  box(-0.55, 0.3, 1.42, 1.9, 0.56, 0.7, wood);
  box(-0.55, 0.59, 1.42, 1.72, 0.13, 0.56, hay);
  scene.add(hut);
  const blades = new THREE.InstancedMesh(new THREE.ConeGeometry(0.17, 1, 4), new THREE.MeshLambertMaterial({ color: 0xa8cb46 }), 70);
  const p = new THREE.Object3D();
  for (let i = 0; i < blades.count; i++) {
    p.scale.y = 0.48 + 0.33 * Math.sin(i * 7.3);
    p.position.set((i % 10 - 4.5) * 0.34, p.scale.y / 2, (Math.floor(i / 10) - 3) * 0.32);
    p.rotation.z = Math.sin(i * 12.46) * 0.35;
    p.updateMatrix();
    blades.setMatrixAt(i, p.matrix);
  }
  blades.position.set(HAY_FIELD.x, 0, HAY_FIELD.z);
  scene.add(blades);
  return blades;
}
// v1.88.0: toán địa hình (vùng phẳng, bậc thang) tách ra pet-world-terrain.js — thuần JS, kiểm thử được trên Node
export { meadowHeight, terraceLevel, TERRACE_H } from './pet-world-terrain.js';

function makeTex(size, draw, pixel = false) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (pixel) {
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
  }
  t.needsUpdate = true;
  return t;
}

// ============================================================
// 1. VẼ ASSET 2.5D CỎ CAO (3 KHU) & HOA DẠI VEN ĐƯỜNG
// ============================================================
export function makeTallGrassTex(zoneId) {
  const palettes = {
    meadow: ['#15803d', '#16a34a', '#22c55e', '#4ade80', '#fef08a'],
    // v1.81.0: màu tự nhiên — rừng xanh rêu đậm, đỉnh núi cỏ khô vàng úa (bỏ tím & xanh ngọc chói)
    forest: ['#1f5130', '#2a6a3a', '#3a8a45', '#5aa85a', '#d9f99d'],
    storm:  ['#7a6420', '#94792b', '#b0933a', '#cdb15e', '#fff7c2'],
  };
  const pal = palettes[zoneId] || palettes.meadow;
  return makeTex(256, (g, s) => {
    g.clearRect(0, 0, s, s);
    // Vẽ 13 ngọn cỏ cong đan xen nhiều tầng đậm-nhạt có viền mềm
    const blades = [
      [26, 252, 8, 128, 44, 152, pal[0]],
      [52, 252, 34, 86, 72, 132, pal[1]],
      [82, 252, 66, 62, 102, 118, pal[2]],
      [112, 252, 104, 44, 134, 106, pal[1]],
      [142, 252, 148, 52, 168, 114, pal[2]],
      [172, 252, 188, 72, 200, 128, pal[1]],
      [204, 252, 224, 98, 226, 150, pal[0]],
      [230, 252, 246, 132, 242, 174, pal[0]],
      // Lớp sáng phía trước
      [68, 254, 54, 118, 92, 156, pal[3]],
      [126, 254, 122, 84, 150, 138, pal[3]],
      [184, 254, 198, 116, 206, 164, pal[3]],
    ];
    for (const [bx, by, tx, ty, cx, cy, col] of blades) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(bx - 16, by);
      g.quadraticCurveTo(cx - 10, cy, tx, ty);
      g.quadraticCurveTo(cx + 10, cy, bx + 16, by);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(15,23,42,0.22)';
      g.lineWidth = 3;
      g.stroke();
    }
    // Điểm xuyết đốm hoa / tia sáng nhỏ
    const dots = [[72, 116], [134, 92], [186, 124]];
    g.fillStyle = pal[4];
    for (const [dx, dy] of dots) {
      g.beginPath(); g.arc(dx, dy, 6, 0, Math.PI * 2); g.fill();
    }
  });
}

export function makeFlowerTex() {
  return makeTex(128, (g, s) => {
    g.clearRect(0, 0, s, s);
    // Bụi lá tròn xanh non
    g.fillStyle = '#22c55e';
    for (const [x, y, r] of [[40, 96, 24], [88, 96, 24], [64, 86, 28]]) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // 3 bông hoa nhỏ nhiều màu
    const flowers = [[38, 72, '#f472b6'], [66, 56, '#facc15'], [92, 74, '#ffffff']];
    for (const [fx, fy, col] of flowers) {
      g.fillStyle = col;
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2;
        g.beginPath();
        g.arc(fx + Math.cos(ang) * 9, fy + Math.sin(ang) * 9, 7, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#f59e0b';
      g.beginPath(); g.arc(fx, fy, 5.5, 0, Math.PI * 2); g.fill();
    }
  });
}

// ============================================================
// 2. VẼ ASSET 2.5D CHO 5 LOẠI RAU CỦ (MẦM NON & QUẢ CHÍN)
// ============================================================
export function makeCropTextures() {
  const sprout = makeTex(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = '#15803d'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(128, 232); g.quadraticCurveTo(124, 175, 128, 135); g.stroke();
    // 2 lá mầm xanh tươi
    g.fillStyle = '#4ade80'; g.strokeStyle = '#166534'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(90, 134, 42, 22, -0.45, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(166, 134, 42, 22, 0.45, 0, Math.PI * 2); g.fill(); g.stroke();
  });

  const carrot = makeTex(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    // Tán lá cà rốt xòe xanh
    g.fillStyle = '#22c55e'; g.strokeStyle = '#14532d'; g.lineWidth = 5;
    for (const [x, y, rx, ry, rot] of [[92, 86, 26, 48, -0.45], [128, 72, 26, 54, 0], [164, 86, 26, 48, 0.45]]) {
      g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // 2 củ cà rốt cam mập nhô lên từ đất
    const drawCarrot = (cx, cy, s) => {
      g.save(); g.translate(cx, cy); g.scale(s, s);
      g.fillStyle = '#f97316'; g.strokeStyle = '#9a3412'; g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-30, 0); g.quadraticCurveTo(0, -18, 30, 0);
      g.lineTo(10, 92); g.quadraticCurveTo(0, 102, -10, 92); g.closePath();
      g.fill(); g.stroke();
      g.strokeStyle = '#fed7aa'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(-12, 20); g.lineTo(8, 20); g.moveTo(-8, 44); g.lineTo(10, 44); g.stroke();
      g.restore();
    };
    drawCarrot(98, 132, 0.92);
    drawCarrot(156, 140, 0.85);
  });

  const tomato = makeTex(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    // Bụi lá xanh đậm
    g.fillStyle = '#16a34a'; g.strokeStyle = '#14532d'; g.lineWidth = 6;
    for (const [x, y, r] of [[86, 150, 52], [170, 150, 52], [128, 102, 58]]) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // 4 quả cà chua đỏ mọng có bóng sáng
    for (const [x, y, r] of [[92, 136, 28], [164, 132, 26], [128, 92, 25], [130, 178, 27]]) {
      g.fillStyle = '#ef4444'; g.strokeStyle = '#991b1b'; g.lineWidth = 5;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, Math.PI * 2); g.fill();
    }
  });

  const corn = makeTex(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    // Thân lá bắp cao
    g.fillStyle = '#22c55e'; g.strokeStyle = '#14532d'; g.lineWidth = 5;
    g.beginPath(); g.ellipse(78, 160, 24, 70, -0.35, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(178, 160, 24, 70, 0.35, 0, Math.PI * 2); g.fill(); g.stroke();
    // 2 bắp ngô vàng tươi
    for (const [cx, cy, rot] of [[108, 128, -0.14], [152, 138, 0.16]]) {
      g.save(); g.translate(cx, cy); g.rotate(rot);
      g.fillStyle = '#facc15'; g.strokeStyle = '#a16207'; g.lineWidth = 6;
      g.beginPath(); g.ellipse(0, 0, 28, 62, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fef08a';
      for (let y = -36; y <= 36; y += 18) for (let x = -12; x <= 12; x += 12) {
        g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
  });

  const berry = makeTex(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = '#10b981'; g.strokeStyle = '#065f46'; g.lineWidth = 6;
    for (const [x, y, r] of [[86, 148, 50], [170, 148, 50], [128, 106, 54]]) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    for (const [x, y] of [[94, 140], [160, 136], [128, 96], [128, 174]]) {
      g.fillStyle = '#ec4899'; g.strokeStyle = '#9d174d'; g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x - 22, y - 6); g.quadraticCurveTo(x, y - 28, x + 22, y - 6);
      g.quadraticCurveTo(x + 16, y + 22, x, y + 30); g.quadraticCurveTo(x - 16, y + 22, x - 22, y - 6);
      g.fill(); g.stroke();
      g.fillStyle = '#fef08a';
      g.fillRect(x - 7, y, 4, 4); g.fillRect(x + 4, y + 4, 4, 4); g.fillRect(x - 2, y + 12, 4, 4);
    }
  });

  const shroom = makeTex(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    const drawMush = (cx, cy, s) => {
      g.save(); g.translate(cx, cy); g.scale(s, s);
      // Thân nấm kem
      g.fillStyle = '#fef3c7'; g.strokeStyle = '#78350f'; g.lineWidth = 6;
      g.beginPath(); g.roundRect(-22, 0, 44, 72, 14); g.fill(); g.stroke();
      // Mũ nấm tím phát sáng
      g.fillStyle = '#9333ea'; g.strokeStyle = '#581c87'; g.lineWidth = 6;
      g.beginPath(); g.arc(0, 4, 58, Math.PI, 0, false); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fde047';
      for (const [dx, dy, r] of [[-24, -22, 9], [6, -34, 10], [28, -16, 8]]) {
        g.beginPath(); g.arc(dx, dy, r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    };
    drawMush(116, 152, 1.05);
    drawMush(176, 174, 0.72);
  });

  return { sprout, carrot, tomato, corn, berry, shroom };
}

// ============================================================
// 3. TẠO BỤI CỎ CAO 2.5D CHÉO NHAU (CROSSED PLANES)
// ============================================================
export function createTallGrassMesh(tex, w = 1.65, h = 1.25) {
  const mat = new THREE.MeshLambertMaterial({
    map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide,
  });
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(w, h);
  const p1 = new THREE.Mesh(geo, mat); p1.position.y = h * 0.46; p1.rotation.y = 0.35;
  const p2 = new THREE.Mesh(geo, mat); p2.position.y = h * 0.46; p2.rotation.y = -1.2;
  g.add(p1, p2);
  return g;
}

// v1.83.0 HIỆU NĂNG: gộp cỏ cao 1 bãi thành 1 khối duy nhất (1 lệnh vẽ thay vì 60).
// Gió lay & cỏ rạp theo bước chân được tính trong shader (uTime, uHero) — không xoay từng bụi trên CPU.
export function createGrassField(tex, tufts) {
  const geos = [];
  for (const t of tufts) {
    for (const yaw of [0.35, -1.2]) {
      const g = new THREE.PlaneGeometry(t.w, t.h);
      g.translate(0, t.h * 0.46, 0);
      g.rotateY(t.ry + yaw);
      g.translate(t.x, t.y ?? 0.02, t.z);
      geos.push(g);
    }
  }
  const geo = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  const uniforms = { uTime: { value: 0 }, uHero: { value: new THREE.Vector2(999, 999) } };
  const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.uniforms.uHero = uniforms.uHero;
    sh.vertexShader = 'uniform float uTime;\nuniform vec2 uHero;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float hW = clamp(uv.y, 0.0, 1.0);
      transformed.x += sin(uTime * 1.6 + position.x * 0.7 + position.z * 0.45) * 0.13 * hW;
      vec2 dH = position.xz - uHero;
      float dl = length(dH);
      float bend = (1.0 - clamp(dl / 1.7, 0.0, 1.0)) * 0.6 * hW;
      transformed.xz += (dH / max(dl, 0.001)) * bend;
      transformed.y -= bend * 0.35;`,
    );
  };
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

// v1.83.0 HIỆU NĂNG: gộp các vật đứng yên cùng chất liệu thành vài khối theo ô lưới (giữ được cắt khung nhìn).
// Trả về số mesh đã gộp. Mesh nào khác thuộc tính hình học thì để riêng.
export function batchStaticMeshes(scene, meshes, cell = 26) {
  const groups = new Map();
  for (const m of meshes) {
    if (!m || !m.parent || Array.isArray(m.material)) continue;
    m.updateMatrixWorld(true);
    const g = m.geometry;
    const sig = Object.keys(g.attributes).sort().join(',') + (g.index ? '|i' : '|n');
    const p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
    const key = `${m.material.uuid}|${sig}|${m.castShadow ? 1 : 0}|${Math.floor(p.x / cell)}|${Math.floor(p.z / cell)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  let merged = 0;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((m) => {
      const c = m.geometry.clone();
      for (const k of Object.keys(c.morphAttributes)) delete c.morphAttributes[k];
      c.applyMatrix4(m.matrixWorld);
      return c;
    });
    let geo = null;
    try { geo = mergeGeometries(geos, false); } catch { geo = null; }
    geos.forEach((g) => g.dispose());
    if (!geo) continue;
    const out = new THREE.Mesh(geo, list[0].material);
    out.castShadow = list[0].castShadow;
    out.receiveShadow = list[0].receiveShadow;
    out.matrixAutoUpdate = false;
    for (const m of list) m.parent.remove(m);
    scene.add(out);
    merged += list.length;
  }
  return merged;
}

// ============================================================
// 4. NẠP KAYKIT 3D KIẾN TRÚC + CÂY CỐI + CHIẾN BINH HERO & 3 NPC
// ============================================================
// v3.6.0: rừng, bụi hoa, lau sậy, đá Starglade quanh làng (InstancedMesh, 1 lệnh vẽ mỗi loại)
function scatterSgMeadow(scene, sg, obstacles, quality) {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const density = SG_DENSITY[quality] ?? 1;
  const items = [];
  // Rừng bao quanh, dày ở bìa thưa dần ra xa; không trồng phía Nam gần máy quay
  // Ash1/Ash4/Ash5 lá đỏ thu: chỉ điểm xuyết
  const TREES = ['Ash0', 'Ash0', 'Ash2', 'Ash2', 'Ash3', 'Fir0', 'Fir2', 'Fir3', 'Larch0', 'Larch1', 'Larch2', 'Ash0', 'Ash2', 'Ash1', 'Ash5'];
  let trees = 0;
  for (let i = 0; i < 1400 && trees < 260 * density; i++) {
    const x = (rnd() * 2 - 1) * 84;
    const z = -74 + rnd() * 92;
    if ((x > -44 && x < 44 && z > -26 && z < 16.5) || z > 17) continue;
    if (x > -44 && x < 44 && z < -22) continue; // v3.15.0: phía Bắc đi được, cây do populateNorthHighland trồng
    const edge = Math.max(Math.abs(x) - 44, -26 - z, 0);
    if (rnd() > 1.05 - edge / 55) continue;
    items.push({ name: rnd() < 0.04 ? 'Rowan' : pick(TREES), x, y: meadowHeight(x, z) - 0.1, z, ry: rnd() * 6.28, s: 0.85 + rnd() * 0.4 });
    trees++;
  }
  // Bụi hoa & dương xỉ ven bìa làng và chân bậc thang
  const SHRUB = ['Bellflower0', 'Bellflower1', 'Bellflower2', 'Bellflower3', 'Bellflower4', 'Bracken0', 'Bracken1', 'Hazel0', 'Hazel1', 'Hazel2', 'Veil0', 'Veil1'];
  const edgeRing = [];
  for (let x = -38; x <= 38; x += 2.6) edgeRing.push([x, -21.2 + rnd() * 0.8]);
  for (let z = -18; z <= 12; z += 2.8) { edgeRing.push([-39.2 + rnd() * 0.6, z]); edgeRing.push([39.2 - rnd() * 0.6, z]); }
  for (const [x, z] of edgeRing) {
    if (rnd() > 0.75 * density + 0.15) continue;
    if (z < -20 && [0, -22, 22].some((c) => Math.abs(x - c) < 2.6)) continue; // chừa chân cầu thang lên phía Bắc
    const n = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) items.push({ name: pick(SHRUB), x: x + (rnd() - 0.5) * 1.6, z: z + (rnd() - 0.5) * 1.2, ry: rnd() * 6.28, s: 0.8 + rnd() * 0.5 });
  }
  // Cụm hoa nhỏ cạnh nhà và góc làng (ngoài lối đi chính)
  for (const [cx, cz] of [[-6.8, -6.2], [6.9, -6.4], [-18.6, 13.2], [-11.6, 12.8], [12.2, 12.6], [18.8, -4.6], [-18.4, -4.2], [10.8, -16.4], [-10.6, -16.2], [20.4, 12.8]]) {
    for (let k = 0; k < 4; k++) items.push({ name: pick(['Bellflower0', 'Bellflower2', 'Bellflower4', 'Sward1', 'Sward3', 'Hazel3']), x: cx + (rnd() - 0.5) * 2.2, z: cz + (rnd() - 0.5) * 1.6, ry: rnd() * 6.28, s: 0.75 + rnd() * 0.4 });
  }
  // Lau sậy quanh hồ (-10.5, 5.2), chừa phía Đông cho cầu gỗ
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    if (Math.cos(a) > 0.7) continue;
    const r = 3.1 + rnd() * 0.5;
    items.push({ name: pick(['Reed1', 'Reed3', 'Reed6']), x: -10.5 + Math.cos(a) * r, z: 5.2 + Math.sin(a) * r * 0.62, ry: rnd() * 6.28, s: 0.8 + rnd() * 0.4 });
  }
  // Đá nhỏ, pha lê rải trên bậc thang bên ngoài
  for (let k = 0; k < 40 * density; k++) {
    const x = (rnd() * 2 - 1) * 70;
    const z = -60 + rnd() * 70;
    if ((x > -42 && x < 42 && z > -24 && z < 16) || z > 16 || (x > -44 && x < 44 && z < -22)) continue;
    items.push({ name: pick(['Gneiss1', 'Gneiss2', 'Gneiss4', 'Prism1', 'Prism2', 'Scree0', 'Scree1']), x, y: meadowHeight(x, z) - 0.15, z, ry: rnd() * 6.28, s: 0.6 + rnd() * 0.7 });
  }
  // Cỏ Starglade dày quanh bìa làng (thêm vào cỏ lá code)
  for (let k = 0; k < 160 * density; k++) {
    const side = rnd();
    const x = side < 0.5 ? (rnd() < 0.5 ? -1 : 1) * (36 + rnd() * 4) : (rnd() * 2 - 1) * 38;
    const z = side < 0.5 ? -20 + rnd() * 32 : -22 + rnd() * 3;
    items.push({ name: pick(['Sward0', 'Sward1', 'Sward2', 'Sward3', 'Sward4']), x, z, ry: rnd() * 6.28, s: 0.8 + rnd() * 0.6 });
  }
  return sgScatter(scene, sg, items, { shadow: quality === 'high' });
}

export async function populateKayKitWorld(scene, obstacles, { heroClass = 'knight', heroTier = 0, makeSign, quality = 'high', seed = 1 }) {
  const result = { hero3d: null, npcs: [], clouds: [] };
  try {
    const [kit, sg, sgCity] = await Promise.all([
      loadKit(),
      loadSgNature().catch((e) => { console.warn('pet-world: chưa có cây cỏ Starglade', e); return null; }),
      loadSgCity().catch(() => null),
      loadActors(['knight', 'barbarian', 'mage', 'rogue']),
    ]);

    const mat = new THREE.MeshLambertMaterial({ map: kit.map });
    const staticKit = []; // v1.83.0: gộp lại sau khi dựng xong
    const placeKit = (key, x, z, ry = 0, s = 1, colR = 0, y = 0) => {
      const geo = kit.geos[key];
      if (!geo) return null;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      if (Array.isArray(s)) m.scale.set(s[0], s[1], s[2]);
      else m.scale.setScalar(s);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      staticKit.push(m);
      if (colR > 0) obstacles.push({ x, z, r: colR });
      return m;
    };

    // v3.11.0: công trình Starglade (city.glb, mỗi lưới cao 1); thiếu tệp thì dùng nhà KayKit
    const sgItems = [];
    const placeSg = (name, x, z, ry, h, colR, kitArgs) => {
      if (!sgCity?.[name]) { if (kitArgs) placeKit(...kitArgs); return; }
      sgItems.push({ name, x, y: 0, z, ry, h });
      if (colR > 0) obstacles.push({ x, z, r: colR });
    };

    // --- KIẾN TRÚC LÀNG THẢO NGUYÊN (STARGLADE + KAYKIT) ---
    placeSg('GlassCourt', 0, -2.4, 0, 5.2, 2.9, ['tavern', 0, -2.4, 0, 2.75, 2.9]);          // 🏥 Trạm Linh Thú trung tâm
    placeSg('Hothouse', -20.5, 9.4, 0.5, 4.2, 2.5, ['homeA', -20.5, 9.4, 0.5, 2.6, 2.5]);   // 🏠 Nhà của bạn
    placeSg('Tenement', 14.5, -1.2, -0.45, 6.4, 2.5, ['homeG', 14.5, -1.2, -0.45, 2.6, 2.5]); // 📚 Thư viện làng
    placeSg('GlassCourt', -14.8, 12.2, 0.7, 3.9, 2.3, ['homeBl', -14.8, 12.2, 0.7, 2.4, 2.3]); // 🛏️ Nhà nghỉ
    placeSg('Horologe', 15.6, 9.6, -0.5, 4.6, 2.2, ['windmill', 15.6, 9.6, -0.5, 2.3, 2.2]);   // Quả cầu thiên văn bìa làng
    // Đèn Tide quanh quảng trường, đèn treo dọc đường chính
    for (const [lx, lz] of [[-4.2, 8.6], [4.2, 8.6], [-3.6, 0.6], [3.6, 0.6], [8.6, 4.6], [-8.6, 9.2]]) placeSg('TideLamp', lx, lz, 0, 2.6, 0.35);
    for (const [lx, lz] of [[2.2, -8.5], [-2.2, -12.5]]) placeSg('Watch', lx, lz, 0, 2.2, 0.3);
    // --- NÔNG TRẠI NẮNG (Đông): bàn bếp, kho, cối xay gió, xe rùa ---
    placeKit('market', COOK_SPOT.x, COOK_SPOT.z, 0.2, 2.1, 1.8); // 🍳 Bàn Chế Biến
    placeKit('crate', COOK_SPOT.x - 1.9, COOK_SPOT.z + 0.5, 0.4, 3.2, 0.6);
    placeKit('sack', COOK_SPOT.x - 1.3, COOK_SPOT.z + 1.2, 0.1, 3.8, 0);
    placeKit('barrel', COOK_SPOT.x + 1.9, COOK_SPOT.z + 0.6, 0.2, 3.4, 0.5);
    placeKit('wheel', FARM_FIELD.x - 7.6, FARM_FIELD.z + 5.4, -0.5, 3.0, 0.5);
    placeKit('windmill', FARM_FIELD.x + 7.6, FARM_FIELD.z - 5.6, -0.5, 2.8, 2.6);
    placeSg('Hearth', FARM_FIELD.x + 1.0, FARM_FIELD.z - 7.4, -0.15, 5.6, 2.5, ['homeG', FARM_FIELD.x + 1.0, FARM_FIELD.z - 7.4, -0.15, 2.6, 2.5]); // 🧺 Nhà kho nông trại
    // --- TRANG TRẠI HEO (Tây): chuồng gỗ, máng ăn, chuồng ngủ ---
    placeSg('Hothouse', RANCH_PEN.x - 8.2, RANCH_PEN.z + 0.4, 1.2, 3.8, 2.3, ['homeBl', RANCH_PEN.x - 8.2, RANCH_PEN.z + 0.4, 1.2, 2.4, 2.3]); // 🐷 Chuồng ngủ của heo
    placeKit('barrel', RANCH_PEN.x + 2.8, RANCH_PEN.z + 1.8, 0, 3.0, 0);    // Máng nước
    placeKit('sack', RANCH_PEN.x + 3.6, RANCH_PEN.z + 1.2, 0.4, 3.4, 0);
    placeKit('logs', RANCH_PEN.x - 6.4, RANCH_PEN.z - 3.6, 0.3, 2.8, 1.0);
    placeKit('watermill', -13.6, 4.8, 0.4, 2.2, 2.2);   // Cối xay nước cạnh hồ
    placeSg('Seasons', -4.8, 3.2, 0.2, 2.8, 1.0, ['well', -4.8, 3.2, 0.2, 2.2, 1.0]); // Quả cầu bốn mùa giữa làng
    placeKit('bucket', -3.7, 3.7, 0, 3.2, 0);
    placeSg('Needle', 15.4, -15.4, -0.4, 7.5, 2.0, ['pagoda', 15.4, -15.4, -0.4, 2.3, 2.2]); // Tháp kim Rừng Sương Mù
    // v1.81.0: Cổng Đấu đặt ở cuối trục Bắc–Nam (khu phía Nam), thẳng hàng với đường chính
    placeKit('wallGate', PVP_GATE.x, PVP_GATE.z, 0, 2.3, 0); // ⚔️ Cổng Đấu Trường PvP
    placeKit('stage', PVP_GATE.x, PVP_GATE.z + 2.4, 0, 2.3, 2.0); // Khán đài
    placeSg('EmberLamp', PVP_GATE.x - 2.7, PVP_GATE.z + 0.2, 0, 3.0, 0, ['flag', PVP_GATE.x - 2.7, PVP_GATE.z + 0.2, 0, 4.6, 0]);
    placeSg('EmberLamp', PVP_GATE.x + 2.7, PVP_GATE.z + 0.2, 0, 3.0, 0, ['flag', PVP_GATE.x + 2.7, PVP_GATE.z + 0.2, 0, 4.6, 0]);
    if (sgItems.length) sgScatter(scene, sgCity, sgItems, { shadow: quality !== 'low' });
    try { result.north = populateNorthHighland(scene, obstacles, { sg, sgCity, quality, seed }); } catch (e) { console.warn('pet-world: cao nguyên phía bắc lỗi', e); }
    placeKit('logs', -12.2, 9.6, 0.3, 2.8, 1.0);        // Củi cạnh nhà nghỉ Tây Nam

    // --- HÀNG RÀO GỖ (mỗi khúc dài ~2.1 m). fenceW nằm dọc trục Z → xoay PI/2 để chạy ngang Đông–Tây ---
    // gate: { side: 'n'|'s'|'w'|'e', at, w } chừa lối vào; solid: hàng rào chặn người đi (chuồng heo)
    const fenceRect = (cx, cz, hw, hd, gate = null, solid = false) => {
      const step = 2.1;
      const runs = [
        ['n', cz - hd, -hw, hw, true], ['s', cz + hd, -hw, hw, true],
        ['w', cx - hw, -hd, hd, false], ['e', cx + hw, -hd, hd, false],
      ];
      for (const [side, fixed, from, to, horiz] of runs) {
        const n = Math.max(1, Math.round((to - from) / step));
        for (let k = 0; k < n; k++) {
          const t = from + (k + 0.5) * ((to - from) / n);
          if (gate && gate.side === side && Math.abs(t - gate.at) < gate.w / 2) continue;
          const fx = horiz ? cx + t : fixed;
          const fz = horiz ? fixed : cz + t;
          placeKit('fenceW', fx, fz, horiz ? Math.PI / 2 : 0, 2.0, solid ? 0.6 : 0);
        }
      }
    };
    // Nông trại: rào thấp chỉ để trang trí (không chặn), chừa lối vào phía Tây nơi đường lớn tới
    fenceRect(FARM_FIELD.x, FARM_FIELD.z, FARM_FIELD.gap * 2 + 1.4, FARM_FIELD.gap * 1.5 + 1.2, { side: 'w', at: 0.6, w: 3.6 });
    // Chuồng heo: rào chắn thật, cổng phía Bắc nối với đường lớn
    fenceRect(RANCH_PEN.x, RANCH_PEN.z, RANCH_PEN.hw, RANCH_PEN.hd, { side: 'n', at: 0, w: 2.6 }, true);
    // v1.85.0: chuồng gà (cổng phía Bắc ra đường lớn) & đồng cỏ bò (cổng phía Đông)
    fenceRect(COOP.x, COOP.z, COOP.hw, COOP.hd, { side: 'n', at: 0, w: 2.2 }, true);
    fenceRect(PASTURE.x, PASTURE.z, PASTURE.hw, PASTURE.hd, { side: 'e', at: 0, w: 2.4 }, true);
    placeKit('barrel', PASTURE.x - 3.4, PASTURE.z - 1.4, 0, 3.0, 0);   // máng nước bò
    placeKit('sack', COOP.x + 1.7, COOP.z + 1.0, 0.3, 3.0, 0);         // bao thóc

    // --- CẦU GỖ + HOA SÚNG + CÂY THỦY SINH TRÊN HỒ NƯỚC (-10.5, 5.2) ---
    placeKit('bridge', -7.6, 5.2, Math.PI / 2, 1.55, 0, 0.05);
    placeKit('lilyA', -11.6, 4.3, 0.4, 2.8, 0, 0.14);
    placeKit('lilyB', -9.4, 6.2, 1.2, 2.6, 0, 0.14);
    placeKit('lilyA', -10.8, 5.5, 2.1, 2.2, 0, 0.14);
    placeKit('plantA', -12.8, 6.4, 0.3, 2.5, 0, 0.1);
    placeKit('plantC', -8.8, 3.6, -0.5, 2.4, 0, 0.1);

    // --- ĐỒI NÚI & ĐÁ LOW-POLY BAO QUANH THUNG LŨNG (PHONG CÁCH NINTENDO 3D / UNITY) ---
    for (const [hx, hz, key, ry, sc] of [
      [-18.5, -22.5, 'mtnA', 0.2, 3.6], [0, -24.5, 'mtnB', 0.0, 4.1], [18.5, -22.5, 'mtnC', -0.3, 3.6],
      [-40.5, -10.0, 'hillsA', 1.4, 3.4], [-47, 2.0, 'hillsB', 1.6, 4.2],
      [21.5, -10.0, 'hillsC', -1.4, 3.4], [47, 2.0, 'hillsA', -1.6, 4.2],
      [-38, -24, 'mtnC', 0.4, 3.8], [38, -24, 'mtnA', -0.2, 3.8],
      [-12.0, -21.8, 'hillsB', 0.1, 2.9], [12.0, -21.8, 'hillsC', -0.1, 2.9],
      [-16.4, -5.5, 'rockA', 0.5, 1.5], [16.8, -9.8, 'rockB', -0.4, 2.8],
      [-6.6, -18.5, 'rockC', 0.9, 2.6], [6.8, -18.5, 'rockD', -0.8, 2.6],
      [-15.2, 7.6, 'rockE', 0.2, 2.3],
    ]) {
      if (Math.abs(hx) < 44 && hz < -20) continue; // v3.15.0: phía Bắc là lối lên cao nguyên
      if (sg && key.startsWith('rock')) {
        sgScatter(scene, sg, [{ name: { rockA: 'Gneiss0', rockB: 'Gneiss3', rockC: 'Prism0', rockD: 'Gneiss5', rockE: 'Shard1' }[key], x: hx, z: hz, ry, s: sc / 2.6 }], { shadow: quality !== 'low' });
        continue;
      }
      placeKit(key, hx, hz, ry, sc, 0);
    }

    // --- MÂY 3D TRÔI NHẸ Ở CHÂN TRỜI ---
    // v1.87.0: máy quay giờ cao hơn mây → mây đặt xa phía Bắc, sau các bậc thang, để không che làng
    for (const [cx, cy, cz, key, sc, spd] of [
      [-40, 15, -66, 'cloud', 6.0, 0.38],
      [-8, 17, -78, 'cloudS', 5.4, 0.28],
      [22, 14, -62, 'cloudS', 5.0, 0.32],
      [50, 16, -74, 'cloud', 5.8, 0.24],
      [-62, 13, -58, 'cloudS', 4.8, 0.3],
      [8, 18, -90, 'cloud', 6.4, 0.26],
    ]) {
      const cl = placeKit(key, cx, cz, 0, sc, 0, cy);
      if (cl) {
        cl.castShadow = false;
        result.clouds.push({ mesh: cl, spd });
      }
    }

    // --- CÂY CỐI LOW-POLY KAYKIT 3D ---
    const treeList = [
      [-15.5, 1.2, 'treeB', 3.1], [-15.2, 11.2, 'tBs', 2.8], [-5.2, 11.8, 'treeA', 2.9],
      [16.2, -5.2, 'tAm', 2.7], [-17.6, -7.0, 'tBm', 2.7],
      [-16.2, -13.5, 'tBs', 2.9], [16.2, -14.2, 'tAs', 2.9], [-9.2, -18.2, 'treeA', 3.1],
      [9.4, -18.2, 'treeB', 3.1], [-3.8, -10.8, 'tAs', 2.4], [4.2, -11.2, 'tBs', 2.4],
      [-15.4, -18.6, 'stump', 2.6],
      // Hàng cây ven đường sang 2 vùng mới
      [-24.5, -5.7, 'tAs', 2.3], [-36.5, -5.6, 'treeB', 3.0], [-38.0, 9.6, 'tBm', 2.8],
      [38.6, -9.6, 'treeA', 3.0],
    ];
    // v3.6.0: cây Starglade (Ash, Fir, Larch, Rowan) thay cây KayKit; thiếu gói thì dùng lại KayKit
    const SG_OF = { treeA: 'Ash0', treeB: 'Fir0', tAm: 'Ash3', tBm: 'Larch0', tAs: 'Ash2', tBs: 'Larch2', stump: 'Fallen0' };
    if (sg) {
      sgScatter(scene, sg, treeList.map(([tx, tz, key, sc]) => ({ name: SG_OF[key], x: tx, z: tz, ry: tx * 0.7 + tz * 0.5, s: 0.55 + sc * 0.15 })), { shadow: quality !== 'low' });
      for (const [tx, tz, key] of treeList) obstacles.push({ x: tx, z: tz, r: key === 'stump' ? 0.8 : 1.05 });
    } else {
      for (const [tx, tz, key, sc] of treeList) {
        placeKit(key, tx, tz, (tx * 0.7 + tz * 0.5), sc, key === 'stump' ? 0.6 : 1.05);
      }
    }

    // --- v1.81.0: RỪNG THƯA BAO QUANH ĐỒNG CỎ TỚI CHÂN TRỜI (InstancedMesh: 1 lệnh vẽ mỗi loại cây) ---
    // Cây mọc trên đồi bên ngoài làng, thưa dần về phía xa; không trồng phía Nam gần camera để khỏi che nhân vật.
    const ringKeys = sg ? [] : ['treeA', 'treeB', 'tAm', 'tBm', 'tAs', 'tBs'].filter((k) => kit.geos[k]);
    if (sg) scatterSgMeadow(scene, sg, obstacles, quality);
    if (ringKeys.length) {
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      const buckets = Object.fromEntries(ringKeys.map((k) => [k, []]));
      for (let i = 0; i < 900 && Object.values(buckets).reduce((a, b) => a + b.length, 0) < 230; i++) {
        const x = (rnd() * 2 - 1) * 82;
        const z = -72 + rnd() * 90; // -72 → 18
        const insideVillage = x > -44 && x < 44 && z > -26 && z < 16.5;
        if (insideVillage || z > 17) continue;
        // Mật độ cao ở bìa đồng cỏ, thưa ra ở xa
        const edge = Math.max(Math.abs(x) - 44, -26 - z, 0);
        if (rnd() > 1.05 - edge / 55) continue;
        buckets[ringKeys[Math.floor(rnd() * ringKeys.length)]].push({ x, z, s: 2.4 + rnd() * 1.4, ry: rnd() * 6.28 });
      }
      const dummy = new THREE.Object3D();
      for (const [key, list] of Object.entries(buckets)) {
        if (!list.length) continue;
        const inst = new THREE.InstancedMesh(kit.geos[key], mat, list.length);
        list.forEach((t, i) => {
          dummy.position.set(t.x, meadowHeight(t.x, t.z) - 0.1, t.z);
          dummy.rotation.set(0, t.ry, 0);
          dummy.scale.setScalar(t.s);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.receiveShadow = true;
        scene.add(inst);
      }
    }

    // --- HOA DẠI 2.5D DỌC LỐI ĐI ---
    const flowerTex = makeFlowerTex();
    const flowerSpots = [
      [-3.2, 1.2], [3.1, 1.0], [-3.4, 7.6], [3.2, 7.8], [-6.8, 2.4],
      [6.4, 7.6], [-6.2, -4.4], [6.4, -4.2], [-2.8, -11.5], [2.9, -11.8],
    ];
    const flowers = createGrassField(flowerTex, flowerSpots.map(([fx, fz], i) => ({ x: fx, z: fz, y: 0, w: 1.15, h: 0.85, ry: i * 1.7 })));
    scene.add(flowers.mesh);
    result.grassFields = sg ? [flowers, { uniforms: SG_UNIFORMS }] : [flowers];

    // --- NHÂN VẬT CHÍNH CHIẾN BINH LOW-POLY 3D (CHẠY TAY CHÂN MƯỢT MÀ) ---
    const hero3d = makeActor(heroClass, { height: 2.15, look: lookOf(heroTier) });
    hero3d.obj.position.set(0, 0, 5.2);
    hero3d.play('Idle');
    scene.add(hero3d.obj);
    result.hero3d = hero3d;

    // --- 3 NPC LOW-POLY 3D ĐỨNG TƯƠNG TÁC TRONG LÀNG ---
    const npcSpecs = [
      { id: 'farmer', name: '👨‍🌾 Bác Ba Nông Dân', cls: 'barbarian', x: COOK_SPOT.x - 2.6, z: COOK_SPOT.z + 2.6, ry: -0.6, action: 'farm', bg: '#fefce8', bd: '#eab308', fg: '#854d0e' },
      { id: 'nurse',  name: '🧙‍♀️ Cô Y Tá Linh Thú', cls: 'mage',      x: -2.0, z: 0.9, ry: 0.35, action: 'heal', bg: '#fff1f2', bd: '#fb7185', fg: '#9f1239' },
      { id: 'ref',    name: '⚔️ Trọng Tài PvP',      cls: 'rogue',     x: PVP_GATE.x + 2.9, z: PVP_GATE.z - 1.4, ry: -0.5, action: 'pvp',  bg: '#eff6ff', bd: '#3b82f6', fg: '#1e40af' },
    ];
    for (const n of npcSpecs) {
      const act = await makePilot(NPC_PILOT[n.id], { height: 1.95 }).catch(() => makeActor(n.cls, { height: 1.95 }));
      act.obj.position.set(n.x, 0, n.z);
      act.obj.rotation.y = n.ry;
      act.play('Idle');
      scene.add(act.obj);
      obstacles.push({ x: n.x, z: n.z, r: 0.75 });
      if (makeSign) {
        const tag = makeSign(n.name, n.bg, n.bd, n.fg);
        tag.position.set(n.x, 2.6, n.z);
        scene.add(tag);
      }
      result.npcs.push({ ...n, act });
    }

    // v1.83.0 HIỆU NĂNG: nhà, cây, đá, rào… đứng yên → gộp theo ô 26 m (mây vẫn trôi nên giữ riêng)
    const moving = new Set(result.clouds.map((c) => c.mesh));
    result.batched = batchStaticMeshes(scene, staticKit.filter((m) => !moving.has(m)));
  } catch (err) {
    console.warn('pet-world-art: dùng bản dựng cơ bản', err);
  }
  return result;
}

// ============================================================
// 5. PHONG CÁCH STARGLADE 2.5D: CỎ HỮU CƠ, ĐƯỜNG LÁT ĐÁ, VÒNG CỔ NGỮ & TINH THỂ PHÁT SÁNG (v1.80.0)
// ============================================================
export function makeOrganicGrassTex(mode = 'day') {
  const isSg = mode === 'starglade';
  const t = makeTex(256, (g, s) => {
    g.fillStyle = isSg ? '#122a2e' : '#5ca84f';
    g.fillRect(0, 0, s, s);
    // Mảng rêu & cỏ loang hữu cơ dịu mắt (không kẻ caro gắt)
    const blobs = isSg
      ? ['#0e2226', '#163538', '#1b3e3f', '#192a38']
      : ['#529b46', '#65b456', '#4d9242', '#70bd5d'];
    let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 42; i++) {
      g.fillStyle = blobs[i % blobs.length];
      g.globalAlpha = 0.45;
      g.beginPath();
      g.arc(rnd() * s, rnd() * s, 12 + rnd() * 24, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // Ngọn cỏ li ti & đốm hoa phát sáng
    for (let i = 0; i < 65; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      g.fillStyle = isSg ? '#1f4f52' : '#3f7f35';
      g.fillRect(x, y, 2, 6);
      g.fillRect(x + 3, y + 1, 2, 5);
    }
    for (let i = 0; i < (isSg ? 12 : 5); i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      g.fillStyle = isSg ? (i % 3 === 0 ? '#5ceeff' : '#7dd3fc') : (i % 2 === 0 ? '#fef08a' : '#f9fafb');
      g.globalAlpha = isSg ? 0.65 : 0.35;
      g.beginPath(); g.arc(x, y, isSg ? 2.6 : 2.1, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 9);
  return t;
}

// v1.81.0: Mặt đất đồng cỏ rộng 260 m (trước là tấm 54×58 m lơ lửng giữa trời).
// Làng phẳng, ngoài làng nhấp nhô thành đồi; màu loang mảng lớn bằng màu đỉnh để cỏ không phẳng một màu.
export function createMeadowGround(mode = 'day') {
  const SIZE = 260;
  const SEG = 52; // v1.87.0: nền phẳng nên ít đỉnh hơn (chỉ để loang màu);
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // v1.87.0: nền phẳng; phần ngoài làng do các bậc thang (createTerraces) phủ lên
    // Mảng sáng/tối lớn + ngả vàng nhẹ ở đồi xa (giống nắng chiều trên đồng cỏ)
    const n = meadowNoise(x * 1.7 + 11, z * 1.7 - 5);
    const far = smooth01((Math.hypot(x, z + 3) - 20) / 60);
    const b = 0.86 + n * 0.2;
    col[i * 3] = b * (1 + far * 0.1);
    col[i * 3 + 1] = b * (1 - far * 0.02);
    col[i * 3 + 2] = b * (1 - far * 0.16);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const tex = makeOrganicGrassTex(mode);
  tex.repeat.set(SIZE / 6, SIZE / 6);
  const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, mat, retexture(m) { const t = makeOrganicGrassTex(m); t.repeat.set(SIZE / 6, SIZE / 6); mat.map = t; mat.needsUpdate = true; } };
}

// Mảng đất mép mềm (thay tấm vuông màu đặc dưới bụi cỏ hoang)
export function makeSoftPatchTex(hex) {
  return makeTex(128, (g, s) => {
    g.clearRect(0, 0, s, s);
    const gr = g.createRadialGradient(s / 2, s / 2, s * 0.18, s / 2, s / 2, s / 2);
    gr.addColorStop(0, hex);
    gr.addColorStop(0.7, hex);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  });
}

export function makeStonePathTex(mode = 'day') {
  const isSg = mode === 'starglade';
  const t = makeTex(256, (g, s) => {
    g.fillStyle = isSg ? '#1d2d3a' : '#cbb692';
    g.fillRect(0, 0, s, s);
    // Viên đá lát xen kẽ kiểu lane cổ Starglade
    const bricks = isSg
      ? ['#263949', '#2e4456', '#213342', '#334b5e']
      : ['#d8c5a3', '#cdb791', '#e0cfa9', '#c2ab84'];
    const rows = 4;
    const cols = 4;
    const rh = s / rows;
    const cw = s / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        g.fillStyle = bricks[(r * 3 + c + 4) % bricks.length];
        g.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        g.strokeStyle = isSg ? 'rgba(9,18,26,0.55)' : 'rgba(92,70,45,0.22)';
        g.lineWidth = 2;
        g.strokeRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
    // 2 rãnh sáng dẫn hướng dọc hai mép đường
    g.fillStyle = isSg ? '#5ceeff' : '#fef3c7';
    g.globalAlpha = isSg ? 0.85 : 0.72;
    g.fillRect(0, 8, s, 4);
    g.fillRect(0, s - 12, s, 4);
    g.globalAlpha = 1;
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

export function makeAncientCircleTex(mode = 'day') {
  const isSg = mode === 'starglade';
  return makeTex(256, (g, s) => {
    g.clearRect(0, 0, s, s);
    const cx = s / 2;
    const cy = s / 2;
    // Nền đá tròn đồng tâm
    g.fillStyle = isSg ? '#233646' : '#d6c4a4';
    g.beginPath(); g.arc(cx, cy, 118, 0, Math.PI * 2); g.fill();
    g.strokeStyle = isSg ? '#4c6b82' : '#a8916b';
    g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cy, 112, 0, Math.PI * 2); g.stroke();
    // 12 tia đá hướng tâm
    g.strokeStyle = isSg ? 'rgba(92,238,255,0.45)' : 'rgba(255,251,235,0.55)';
    g.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      g.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
      g.stroke();
    }
    // Vòng cổ ngữ phát sáng giữa quảng trường
    g.strokeStyle = isSg ? '#5ceeff' : '#f59e0b';
    g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();
    g.fillStyle = isSg ? 'rgba(92,238,255,0.22)' : 'rgba(250,204,21,0.18)';
    g.beginPath(); g.arc(cx, cy, 42, 0, Math.PI * 2); g.fill();
  });
}

export function populateStargladeDecor(scene, obstacles) {
  // 1. Vòng đá cổ ngữ quảng trường trung tâm (nơi nhân vật đứng xuất phát)
  const circleMat = new THREE.MeshBasicMaterial({
    map: makeAncientCircleTex('day'), transparent: true, depthWrite: false,
  });
  const circleMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), circleMat);
  circleMesh.rotation.x = -Math.PI / 2;
  circleMesh.position.set(0, 0.045, 4.8);
  scene.add(circleMesh);

  // 2. Cụm tinh thể lục giác phát sáng dọc rìa rừng & Đỉnh Bão Tố (kiểu Starglade)
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.15,
    flatShading: true,
  });
  const glowTex = makeTex(64, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(165,243,252,0.85)');
    gr.addColorStop(0.5, 'rgba(56,189,248,0.28)');
    gr.addColorStop(1, 'rgba(56,189,248,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  });
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.45,
  });

  // v1.81.0: chỉ giữ tinh thể ở vùng hoang phía Bắc (bỏ các cụm giữa làng cho gọn)
  const crystalSpots = [
    [-15.8, -12.0, 1.2], [15.5, -12.8, 1.15], [-4.6, -17.4, 1.3], [4.8, -17.4, 1.3],
  ];
  const crystalGeos = [
    new THREE.ConeGeometry(0.32, 1.45, 6),
    new THREE.ConeGeometry(0.22, 0.98, 6),
    new THREE.ConeGeometry(0.18, 0.72, 6),
  ];
  for (const [cx, cz, sc] of crystalSpots) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const main = new THREE.Mesh(crystalGeos[0], crystalMat);
    main.position.y = 0.7 * sc; main.scale.setScalar(sc); main.castShadow = true;
    const sub1 = new THREE.Mesh(crystalGeos[1], crystalMat);
    sub1.position.set(0.32 * sc, 0.44 * sc, 0.14 * sc); sub1.rotation.z = -0.32; sub1.scale.setScalar(sc);
    const sub2 = new THREE.Mesh(crystalGeos[2], crystalMat);
    sub2.position.set(-0.28 * sc, 0.34 * sc, -0.12 * sc); sub2.rotation.z = 0.28; sub2.scale.setScalar(sc);
    const halo = new THREE.Sprite(glowMat);
    halo.position.y = 1.0 * sc; halo.scale.set(2.4 * sc, 2.4 * sc, 1);
    cg.add(main, sub1, sub2, halo);
    scene.add(cg);
    obstacles.push({ x: cx, z: cz, r: 0.7 * sc });
  }

  // 3. Đom đóm / hạt ánh sáng bay lơ lửng tạo chiều sâu không gian 2.5D
  const fireflies = [];
  for (let i = 0; i < 22; i++) {
    const sp = new THREE.Sprite(glowMat);
    const fx = (Math.sin(i * 7.3) * 14.5);
    const fz = (Math.cos(i * 4.1) * 14.0) - 2.5;
    const fy = 0.9 + (i % 5) * 0.45;
    sp.position.set(fx, fy, fz);
    sp.scale.set(0.45, 0.45, 1);
    sp.visible = false; // đom đóm chỉ hiện ở chế độ Starglade (ban ngày trông như đốm bẩn)
    scene.add(sp);
    fireflies.push({ sp, bx: fx, by: fy, bz: fz, phase: i * 1.37 });
  }

  return {
    fireflies,
    setMode(mode) {
      const isSg = mode === 'starglade';
      circleMat.map = makeAncientCircleTex(mode);
      circleMat.needsUpdate = true;
      crystalMat.emissiveIntensity = isSg ? 0.95 : 0.32;
      glowMat.opacity = isSg ? 0.85 : 0.38;
      for (const f of fireflies) f.sp.visible = isSg;
    },
  };
}

// ============================================================
// 6. THẢO NGUYÊN 3D BƯỚC 2 (v1.87.0): BẬC THANG VÁCH ĐẤT · ĐƯỜNG ĐẤT VẼ LÊN NỀN · CỎ LÁ THẬT
// ============================================================

// Vách đất sọc tầng: viền cỏ rủ ở mép trên, các lớp đất nâu đậm nhạt, chân vách tối (bóng đọng)
function makeCliffTex() {
  const t = makeTex(256, (g, s) => {
    const bands = ['#b98a5a', '#a87a4c', '#c29466', '#9c6f45', '#b4855a', '#a3764b'];
    let y = 0;
    let i = 0;
    while (y < s) {
      const h = 20 + ((i * 37) % 23);
      g.fillStyle = bands[i % bands.length];
      g.fillRect(0, y, s, h + 1);
      g.fillStyle = 'rgba(70,45,25,0.18)';
      g.fillRect(0, y + h - 3, s, 3);
      y += h; i++;
    }
    let seed = 91;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    // Vết nứt dọc & sỏi nhỏ
    g.strokeStyle = 'rgba(70,45,25,0.25)'; g.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      const x = rnd() * s; const y0 = 40 + rnd() * 150;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd() - 0.5) * 10, y0 + 18 + rnd() * 30); g.stroke();
    }
    for (let k = 0; k < 40; k++) {
      g.fillStyle = k % 2 ? 'rgba(235,215,180,0.45)' : 'rgba(90,60,35,0.35)';
      g.beginPath(); g.ellipse(rnd() * s, 50 + rnd() * 190, 2 + rnd() * 4, 1.5 + rnd() * 2, 0, 0, Math.PI * 2); g.fill();
    }
    // Chân vách tối dần
    const gr = g.createLinearGradient(0, s * 0.72, 0, s);
    gr.addColorStop(0, 'rgba(40,30,20,0)');
    gr.addColorStop(1, 'rgba(40,30,20,0.45)');
    g.fillStyle = gr; g.fillRect(0, s * 0.72, s, s * 0.28);
    // Viền cỏ trên mép (v = 1 ở mép trên vách → hàng ảnh trên cùng)
    g.fillStyle = '#4f9a3f';
    g.fillRect(0, 0, s, 22);
    for (let x = 0; x < s; x += 6) {
      const d = 22 + rnd() * 16;
      g.beginPath(); g.moveTo(x - 2, 20); g.lineTo(x + 3, d); g.lineTo(x + 8, 20); g.fill();
    }
    g.fillStyle = '#6cb556';
    g.fillRect(0, 0, s, 7);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// Bậc thang quanh làng: mỗi bậc là 1 khối đùn (mặt cỏ + vách đất), 2 lệnh vẽ mỗi bậc.
export function createTerraces(mode = 'day') {
  const group = new THREE.Group();
  const OUT = 130;
  const cliffTex = makeCliffTex();
  // Toạ độ UV vách của ExtrudeGeometry: u = mét theo phương ngang, v = 1 − độ cao đùn → đổi về 0 (chân) … 1 (mép)
  cliffTex.repeat.set(1 / 4, -1 / TERRACE_H);
  cliffTex.offset.set(0, 1 / TERRACE_H);
  const cliffMat = new THREE.MeshLambertMaterial({ map: cliffTex });
  const topMats = [];
  const makeTopTex = (m) => { const t = makeOrganicGrassTex(m); t.repeat.set(1 / 6, 1 / 6); return t; };
  const topTex = makeTopTex(mode);
  // Bậc xa hơi sáng & ngả vàng (không khí xa)
  const tint = [0xffffff, 0xf4f8e8, 0xeef2dc, 0xe8ecd4];
  for (let k = 0; k < TERRACE_OFF.length; k++) {
    const outline = terraceOutline(k);
    // Hình phẳng (x, −z) để sau khi xoay −90° quanh X, trục đùn +z thành +y và y hình thành −z… nên đảo dấu z
    const shape = new THREE.Shape();
    shape.moveTo(-OUT, -OUT); shape.lineTo(OUT, -OUT); shape.lineTo(OUT, OUT); shape.lineTo(-OUT, OUT); shape.lineTo(-OUT, -OUT);
    const hole = new THREE.Path();
    outline.forEach(([x, z], i) => { if (i === 0) hole.moveTo(x, -z); else hole.lineTo(x, -z); });
    hole.closePath();
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: TERRACE_H, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, k * TERRACE_H, 0);
    const topMat = new THREE.MeshLambertMaterial({ map: topTex, color: tint[k] });
    topMats.push(topMat);
    const mesh = new THREE.Mesh(geo, [topMat, cliffMat]);
    mesh.receiveShadow = true;
    mesh.castShadow = k === 0; // chỉ bậc đầu đổ bóng xuống làng; bậc xa đã có sương che
    group.add(mesh);
  }

  // Cầu thang gỗ ở 3 lối ra (Bắc · Đông · Tây) lên bậc đầu tiên: chỉ để trang trí, nằm ngoài vùng đi lại
  const woodMat = new THREE.MeshLambertMaterial({ color: 0xb07a45 });
  const stepGeos = [];
  const STEPS = 8;
  const addStairs = (x0, z0, dx, dz) => {
    // Dò mép bậc đầu theo hướng (dx, dz)
    let lo = 0; let hi = 40;
    for (let it = 0; it < 20; it++) {
      const mid = (lo + hi) / 2;
      if (terraceSd(0, x0 + dx * mid, z0 + dz * mid) > 0) hi = mid; else lo = mid;
    }
    const ex = x0 + dx * hi; const ez = z0 + dz * hi;
    const ry = Math.atan2(dx, dz);
    for (let i = 0; i < STEPS; i++) {
      const h = TERRACE_H * (i + 1) / STEPS;
      const g = new THREE.BoxGeometry(2.6, h, 0.42);
      g.translate(0, h / 2, -(STEPS - i) * 0.42 + 0.21);
      g.rotateY(ry);
      g.translate(ex, 0, ez);
      stepGeos.push(g);
    }
    // 2 trụ lan can
    for (const side of [-1, 1]) {
      const p = new THREE.CylinderGeometry(0.09, 0.09, 1.0, 6);
      p.translate(side * 1.4, TERRACE_H + 0.5, 0.1);
      p.rotateY(ry);
      p.translate(ex, 0, ez);
      stepGeos.push(p);
    }
  };
  // v3.15.0: lối Bắc là cầu thang đá thật (populateNorthHighland)
  addStairs(40, 4.8, 1, 0);
  addStairs(-40, -3.2, -1, 0);
  const stairs = new THREE.Mesh(mergeGeometries(stepGeos.map((g) => g.toNonIndexed()), false), woodMat);
  stepGeos.forEach((g) => g.dispose());
  stairs.castShadow = true; stairs.receiveShadow = true;
  group.add(stairs);

  return {
    group,
    retexture(m) {
      const t = makeTopTex(m);
      for (const tm of topMats) { tm.map = t; tm.needsUpdate = true; }
      cliffMat.color.setHex(m === 'starglade' ? 0x5d6f80 : 0xffffff);
      woodMat.color.setHex(m === 'starglade' ? 0x5a4a3a : 0xb07a45);
    },
  };
}

// Đường đất mép mềm vẽ lên 1 tấm nền chung (thay 8 khối hộp lát đá: 1 lệnh vẽ, ngã tư liền mạch, hết tranh mặt).
const PATH_AREA = { minX: -48, maxX: 48, minZ: -30, maxZ: 20 };
export function createPathOverlay(segments, mode = 'day') {
  const W = 1024; const H = 512;
  const sx = W / (PATH_AREA.maxX - PATH_AREA.minX);
  const sz = H / (PATH_AREA.maxZ - PATH_AREA.minZ);
  const draw = (m) => {
    const isSg = m === 'starglade';
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const rect = (s, grow) => {
      const x = (s.x - s.w / 2 - grow - PATH_AREA.minX) * sx;
      const y = (s.z - s.d / 2 - grow - PATH_AREA.minZ) * sz;
      const w = (s.w + grow * 2) * sx;
      const h = (s.d + grow * 2) * sz;
      return [x, y, w, h, Math.min(w, h) * 0.45];
    };
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    let seed = 5;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const edge = isSg ? 'rgba(40,62,78,0.55)' : 'rgba(150,118,70,0.55)';
    const core = isSg ? '#2a4152' : '#d9bd8a';
    const light = isSg ? 'rgba(92,238,255,0.08)' : 'rgba(245,228,190,0.55)';
    // 1) Viền đất ẩm loang ra cỏ, mép răng cưa tự nhiên
    g.fillStyle = edge;
    for (const s of segments) {
      rr(...rect(s, 0.35));
      const [x, y, w, h] = rect(s, 0.3);
      const per = Math.ceil((w + h) * 2 / 9);
      for (let i = 0; i < per; i++) {
        const t = rnd();
        const side = Math.floor(rnd() * 4);
        const px = side < 2 ? x + t * w : (side === 2 ? x : x + w);
        const py = side >= 2 ? y + t * h : (side === 0 ? y : y + h);
        g.beginPath(); g.arc(px, py, 3 + rnd() * 6, 0, Math.PI * 2); g.fill();
      }
    }
    // 2) Lòng đường (vẽ sau mọi viền nên chỗ giao nhau liền mạch)
    g.fillStyle = core;
    for (const s of segments) rr(...rect(s, 0));
    // 3) Vệt sáng giữa đường, mảng loang, sỏi
    for (const s of segments) {
      const [x, y, w, h] = rect(s, -0.5);
      if (w <= 0 || h <= 0) continue;
      g.fillStyle = light;
      rr(x, y, w, h, Math.min(w, h) * 0.45);
      const n = Math.ceil(w * h / 260);
      for (let i = 0; i < n; i++) {
        const px = x + rnd() * w; const py = y + rnd() * h;
        g.fillStyle = isSg ? 'rgba(15,30,40,0.35)' : (i % 3 ? 'rgba(160,125,80,0.28)' : 'rgba(255,245,220,0.5)');
        g.beginPath(); g.ellipse(px, py, 2 + rnd() * 9, 1.5 + rnd() * 5, rnd() * 3, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < n / 4; i++) {
        const px = x + rnd() * w; const py = y + rnd() * h; const r = 1.2 + rnd() * 1.8;
        g.fillStyle = isSg ? 'rgba(92,238,255,0.35)' : 'rgba(120,100,80,0.55)';
        g.beginPath(); g.ellipse(px, py + 1, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = isSg ? 'rgba(150,240,255,0.4)' : 'rgba(250,240,220,0.9)';
        g.beginPath(); g.ellipse(px - 0.5, py, r * 0.8, r * 0.55, 0, 0, Math.PI * 2); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const mat = new THREE.MeshLambertMaterial({
    map: draw(mode), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  const geo = new THREE.PlaneGeometry(PATH_AREA.maxX - PATH_AREA.minX, PATH_AREA.maxZ - PATH_AREA.minZ);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((PATH_AREA.minX + PATH_AREA.maxX) / 2, 0.02, (PATH_AREA.minZ + PATH_AREA.maxZ) / 2);
  mesh.renderOrder = 1; // luôn vẽ trên mảng đất mép mềm & vòng đá quảng trường (thứ tự cố định, không nhấp nháy)
  mesh.receiveShadow = true;
  return {
    mesh,
    retexture(m) { mat.map?.dispose(); mat.map = draw(m); mat.needsUpdate = true; },
  };
}

// Cỏ cao dạng lá thật: 1 bụi = 9 lá thon, gốc sẫm ngọn sáng; cả bãi là 1 InstancedMesh (1 lệnh vẽ).
// Gió lay & rạp theo bước chân tính trong shader theo toạ độ thế giới (giống createGrassField).
const BLADE_PAL = {
  meadow: [0x1d6b33, 0x7fd46a],
  forest: [0x1a4a2c, 0x6fb860],
  storm: [0x6a5620, 0xe2c873],
};
let bladeGeoCache = null;
function makeTuftGeometry() {
  if (bladeGeoCache) return bladeGeoCache;
  const pos = []; const nor = []; const hgt = [];
  let seed = 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const BL = 9;
  for (let j = 0; j < BL; j++) {
    const a = (j / BL) * Math.PI * 2 + rnd() * 0.5;
    const r = 0.08 + rnd() * 0.3;
    const bx = Math.cos(a) * r; const bz = Math.sin(a) * r;
    const h = 0.75 + rnd() * 0.55;
    const w = 0.09 + rnd() * 0.05; // nửa bề rộng gốc
    const lean = 0.18 + rnd() * 0.22;
    const ox = Math.cos(a) * lean; const oz = Math.sin(a) * lean;
    // Mặt lá vuông góc với hướng nghiêng
    const px = -Math.sin(a); const pz = Math.cos(a);
    const P = (t, side, ww) => [bx + ox * t * t + px * ww * side, h * t, bz + oz * t * t + pz * ww * side];
    const v0 = P(0, -1, w); const v1 = P(0, 1, w);
    const v2 = P(0.55, -1, w * 0.7); const v3 = P(0.55, 1, w * 0.7);
    const v4 = P(1, 0, 0);
    const tris = [[v0, v1, v3], [v0, v3, v2], [v2, v3, v4]];
    const hs = new Map([[v0, 0], [v1, 0], [v2, 0.55], [v3, 0.55], [v4, 1]]);
    for (const [A, B, C] of tris) {
      // 2 mặt (cùng pháp tuyến hướng lên → sáng đều như mặt cỏ, không mặt nào đen)
      for (const tri of [[A, B, C], [A, C, B]]) {
        for (const v of tri) { pos.push(...v); nor.push(0, 1, 0); hgt.push(hs.get(v)); }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aH', new THREE.Float32BufferAttribute(hgt, 1));
  geo.computeBoundingSphere();
  bladeGeoCache = geo;
  return geo;
}
export function createBladeField(zoneId, tufts) {
  const geo = makeTuftGeometry();
  const [baseHex, tipHex] = BLADE_PAL[zoneId] || BLADE_PAL.meadow;
  const uniforms = {
    uTime: { value: 0 },
    uHero: { value: new THREE.Vector2(999, 999) },
    uBase: { value: new THREE.Color(baseHex) },
    uTip: { value: new THREE.Color(tipHex) },
    // v1.90.0: sân đấu — cỏ trong bán kính z quanh (x, y) rạp sát đất (z = 0: tắt)
    uClear: { value: new THREE.Vector3(0, 0, 0) },
  };
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'uniform float uTime;\nuniform vec2 uHero;\nuniform vec3 uBase;\nuniform vec3 uTip;\nuniform vec3 uClear;\nattribute float aH;\nvarying vec3 vBlade;\n'
      + sh.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelMatrix * mvPosition;
        float hW = aH * aH;
        mvPosition.x += sin(uTime * 1.6 + mvPosition.x * 0.7 + mvPosition.z * 0.45) * 0.12 * hW;
        mvPosition.z += cos(uTime * 1.3 + mvPosition.x * 0.5) * 0.05 * hW;
        vec2 dH = mvPosition.xz - uHero;
        float dl = length(dH);
        float bend = (1.0 - clamp(dl / 1.7, 0.0, 1.0)) * 0.7 * hW;
        mvPosition.xz += (dH / max(dl, 0.001)) * bend;
        mvPosition.y -= bend * 0.4;
        if (uClear.z > 0.0) {
          float cl = 1.0 - smoothstep(uClear.z * 0.7, uClear.z, length(mvPosition.xz - uClear.xy));
          mvPosition.y = mix(mvPosition.y, 0.03 + mvPosition.y * 0.12, cl);
        }
        vBlade = mix(uBase, uTip, smoothstep(0.0, 1.0, aH)); // instanceColor đã nhân sẵn qua vColor
        mvPosition = viewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    sh.fragmentShader = 'varying vec3 vBlade;\n' + sh.fragmentShader.replace(
      'vec4 diffuseColor = vec4( diffuse, opacity );',
      'vec4 diffuseColor = vec4( diffuse * vBlade, opacity );',
    );
  };
  mat.customProgramCacheKey = () => 'pw-blade';
  const mesh = new THREE.InstancedMesh(geo, mat, tufts.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  tufts.forEach((t, i) => {
    dummy.position.set(t.x, t.y ?? 0.02, t.z);
    dummy.rotation.set(0, t.ry || 0, 0);
    dummy.scale.set(t.s, t.s * (0.9 + ((i * 7) % 5) * 0.06), t.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const v = 0.88 + ((i * 13) % 9) * 0.03;
    mesh.setColorAt(i, col.setRGB(v, v, v * 0.97));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return {
    mesh,
    uniforms,
    // Ban đêm Starglade: cỏ tối & ngả lam cho khớp nền (màu ngày giữ nguyên)
    setMode(m) {
      const night = m === 'starglade';
      uniforms.uBase.value.setHex(baseHex);
      uniforms.uTip.value.setHex(tipHex);
      if (night) {
        uniforms.uBase.value.multiplyScalar(0.32).lerp(new THREE.Color(0x0e2a33), 0.4);
        uniforms.uTip.value.multiplyScalar(0.36).lerp(new THREE.Color(0x2f6f7a), 0.35);
      }
    },
  };
}

// ============================================================
// v3.15.0: Cao nguyên phía bắc Thảo Nguyên (cầu thang đá qua 4 tầng vách, núi, sông, suối, đỉnh)
// Toạ độ cao nguyên trong makeHighlands là (u, v) = (−z, x).
// ============================================================
export function populateNorthHighland(scene, obstacles, { sg = null, sgCity = null, quality = 'high', seed = 1 } = {}) {
  const NH = northHighlands(seed);
  const hi = quality !== 'low';
  const W = (u, v) => [v, -u]; // (u,v) → (x,z)
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const group = new THREE.Group(); group.name = 'north-highland';
  scene.add(group);

  // 1. Cầu thang đá qua vách đất (thay cầu thang gỗ trang trí phía bắc)
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0xc9bea8 });
  const geos = [];
  for (const s of TERRACE_STAIRS) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const h = s.h0 + (s.h1 - s.h0) * (i + 1) / n;
      const g = new THREE.BoxGeometry(s.w * 2, h - s.h0 + 0.02, (s.z0 - s.z1) / n + 0.02);
      g.translate(s.x, s.h0 + (h - s.h0) / 2, s.z0 - (s.z0 - s.z1) * (i + 0.5) / n);
      geos.push(g.toNonIndexed());
    }
    for (const sd of [-1, 1]) { const p = new THREE.CylinderGeometry(0.1, 0.1, 1.1, 6); p.translate(s.x + sd * (s.w + 0.1), s.h1 + 0.55, s.z1 + 0.15); geos.push(p.toNonIndexed()); }
  }

  // 2. Mặt đất cao nguyên (đặt trên mặt bậc cao nhất)
  const X0 = -46, X1 = 46, Z0 = -121, Z1 = -64.5;
  const gg = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, X1 - X0, Math.round(Z1 - Z0)).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const pos = gg.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const cG1 = new THREE.Color('#7cbc55'), cG2 = new THREE.Color('#68a84a'), cRock = new THREE.Color('#8f8f86'), cSnow = new THREE.Color('#f4f7fb'), cSand = new THREE.Color('#dccb9c'), cStair = new THREE.Color('#b9ad97');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), u = -z, v = x;
    const y = NH.h(u, v);
    pos.setY(i, TOP + y + 0.03);
    const n = meadowNoise(x * 1.3, z * 1.3);
    c.copy(n > 0.5 ? cG1 : cG2).lerp(cRock, sst(4, 7, y)).lerp(cSnow, sst(8.6, 10, y));
    const rv = NH.rivers[0];
    c.lerp(cSand, sst(rv.half + 1.6, rv.half + 0.4, Math.abs(u - rv.at(v))) * NH.wing(u, v));
    if (NH.onStair(u, v)) c.lerp(cStair, 0.8);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = true; group.add(ground);

  // 3. Sông (chảy ngang theo x) và suối từ sườn đỉnh
  const rmat = new THREE.MeshLambertMaterial({ color: '#5fb6d8', transparent: true, opacity: 0.86, depthWrite: false });
  const bmat = new THREE.MeshLambertMaterial({ color: '#8fd6ef', transparent: true, opacity: 0.8, depthWrite: false });
  const ribbon = (pts, mat) => { // pts: [x, y, z, halfWidth, dirX, dirZ] — bề rộng vuông góc hướng chảy
    const v = [], idx = [];
    pts.forEach(([x, y, z, w, dx, dz], i) => { const L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L; v.push(x - px * w, y, z - pz * w, x + px * w, y, z + pz * w); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; group.add(m);
  };
  const rv = NH.rivers[0], rp = [];
  for (let x = -40; x <= 40; x += 1) { const u = rv.at(x); rp.push([x, TOP + NH.riverY(u) * NH.wing(u, x) + 0.05, -u, rv.half + 0.5, 1, -(rv.at(x + 0.5) - rv.at(x - 0.5))]); }
  ribbon(rp, rmat);
  for (const p of NH.peaks) {
    const su = p.x - 2.5, sv = p.z + 3.5, ev = p.z + 9, eu = rv.at(ev), bp = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30, u = su + (eu - su) * t, v = sv + (ev - sv) * t + Math.sin(t * 9) * 0.6;
      const [x, z] = W(u, v);
      bp.push([x, TOP + NH.rawH(u, v) + 0.14, z, 0.35 + t * 0.4, (ev - sv), -(eu - su)]);
    }
    ribbon(bp, bmat);
  }

  // 4. Bậc thang đá lên đỉnh + đèn treo, bãi đá kê chân qua sông
  const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), 700);
  let ns = 0; const d = new THREE.Object3D(), cc = new THREE.Color();
  const addBox = (x, y, z, sx, sy, sz, ry, hex) => { if (ns >= 700) return; d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.set(sx, sy, sz); d.updateMatrix(); steps.setMatrixAt(ns, d.matrix); steps.setColorAt(ns, cc.set(hex)); ns++; };
  const city = [];
  for (const s of NH.stairs) {
    const [ax, az] = W(s.ax, s.az), [bx, bz] = W(s.bx, s.bz);
    const yaw = Math.atan2(bx - ax, bz - az), n = Math.ceil(s.len / 0.55);
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = s.ax + (s.bx - s.ax) * t, v = s.az + (s.bz - s.az) * t, [x, z] = W(u, v), y = s.hAt(t);
      const low = Math.min(NH.rawH(u, v), y) - 0.6;
      addBox(x, TOP + (y + low) / 2, z, s.w * 2, y - low, 0.62, yaw, i & 1 ? '#c2b7a2' : '#b3a891');
      if (i % 9 === 4) for (const sd of [-1, 1]) city.push({ name: 'Watch', x: x + Math.cos(yaw) * (s.w + 0.45) * sd, y: TOP + y, z: z - Math.sin(yaw) * (s.w + 0.45) * sd, ry: 0, h: 1.9 });
    }
  }
  for (const cr of NH.crossings) {
    if (cr.kind === 'bridge') continue;
    const [x, z] = W(cr.x, cr.z);
    for (let k = -2; k <= 2; k++) addBox(x + (k & 1) * 0.25, TOP + NH.riverY(cr.x) - 0.05, z - k * 0.85, 0.75, 0.4, 0.75, k, '#9c968a');
  }
  steps.count = ns; steps.instanceMatrix.needsUpdate = true; if (steps.instanceColor) steps.instanceColor.needsUpdate = true;
  steps.computeBoundingSphere(); steps.castShadow = hi; steps.receiveShadow = true; group.add(steps);

  // 5. Đỉnh núi: quả cầu bốn mùa + đèn; đèn Tide ở đầu mỗi cầu thang vách
  for (const p of NH.peaks) {
    const [x, z] = W(p.x, p.z), y = TOP + NH.walkH(p.x, p.z);
    city.push({ name: 'Seasons', x: x + 0.6, y, z: z + 0.9, ry: 0, h: 2.4 }, { name: 'TideLamp', x: x - 1.1, y, z: z - 0.4, ry: 0, h: 2.2 });
    obstacles.push({ x: x + 0.6, z: z + 0.9, r: 0.7 });
  }
  for (const s of TERRACE_STAIRS) city.push({ name: 'TideLamp', x: s.x + 1.9, y: s.h1, z: s.z1 - 0.5, ry: 0, h: 2.0 });
  if (sgCity) sgScatter(scene, sgCity, city, { shadow: false });

  // 6. Cây, đá trên cao nguyên và trên mặt các bậc vách phía bắc
  if (sg) {
    const R = mulberry(seed ^ 0x77);
    const TREES = ['Ash0', 'Ash2', 'Fir1', 'Fir3', 'Larch0', 'Larch2'], ROCKS = ['Gneiss0', 'Gneiss2', 'Gneiss4', 'Scree0', 'Shard1', 'Spall'];
    const trees = [], rocks = [];
    const freeAt = (x, z) => {
      if (terraceStairAt(x, z) || TERRACE_STAIRS.some((s) => Math.abs(x - s.x) < 3 && z < s.z0 + 2 && z > s.z1 - 2)) return false;
      if (-z < NH.area.inner) return true;
      const u = -z, v = x;
      return !NH.water(u, v) && !NH.onStair(u, v) && Math.abs(NH.rivers[0].at(v) - u) > 3 && !NH.peaks.some((p) => Math.hypot(u - p.x, v - p.z) < 3.4) && !NH.stairs.some((s) => { const L = Math.hypot(s.bx - s.ax, s.bz - s.az); return Math.abs((u - s.ax) * (s.bz - s.az) - (v - s.az) * (s.bx - s.ax)) / L < 2.4 && (u - s.ax) * (s.bx - s.ax) + (v - s.az) * (s.bz - s.az) > -2 && (u - s.bx) * (s.ax - s.bx) + (v - s.bz) * (s.az - s.bz) > -2; });
    };
    for (let i = 0; i < (hi ? 520 : 240); i++) {
      const x = -41 + R() * 82, z = -28 - R() * 88;
      if (!freeAt(x, z)) continue;
      const y = walkHeight(x, z);
      if (y - TOP > 8.5 || NH.fbm(x * 0.09 + 5, z * 0.09) < 0.42) continue;
      trees.push({ name: TREES[Math.floor(R() * TREES.length)], x, y: y - 0.1, z, ry: R() * 6.28, s: 0.8 + R() * 0.45 });
      obstacles.push({ x, z, r: 0.55 });
    }
    for (let i = 0; i < (hi ? 110 : 50); i++) {
      const x = -41 + R() * 82, z = -66 - R() * 50;
      if (!freeAt(x, z)) continue;
      const y = walkHeight(x, z);
      if (y - TOP < 2.5) continue;
      const s = 0.7 + R() * 1.5;
      rocks.push({ name: ROCKS[Math.floor(R() * ROCKS.length)], x, y: y - 0.15, z, ry: R() * 6.28, s });
      if (s > 1.5) obstacles.push({ x, z, r: 0.42 * s });
    }
    sgScatter(scene, sg, trees, { shadow: hi });
    sgScatter(scene, sg, rocks, { shadow: hi });
  }
  const stairMesh = new THREE.Mesh(mergeGeometries(geos, false), stoneMat);
  geos.forEach((g) => g.dispose());
  stairMesh.castShadow = hi; stairMesh.receiveShadow = true; group.add(stairMesh);
  return { group, highland: NH };
}
