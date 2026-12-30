// Hệ thống 4 Bản đồ 3D có chủ đề & đường đi khác nhau cho Thủ Thành 3D (v1.52.0).
// Sử dụng trực tiếp tài nguyên KayKit từ Thế giới 3D (assets/w3d/world.glb)
// kết hợp bộ kiến trúc Thủ Thành dựng bằng Blender (assets/w3d/td_props.glb).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadSgNature, loadSgCity, sgScatter } from '../sg/kit.js';

export const TD_MAPS = [
  {
    id: 'meadow',
    em: '🌿',
    name: 'Làng Khởi Nguyên',
    shape: 'Đường chữ S',
    sky: 0xb9dbf2,
    fog: 0xc6e2f5,
    ground: 0x8bc372,
    arena: 0x7cb564,
    path: 0xdccaa4,
    curb: 0xb7a078,
    stone: 0xc9b793,
    hemiTop: 0xf0f7ff,
    hemiBot: 0x6b8e5a,
    sunColor: 0xfff5e0,
    sunInt: 1.3,
    waypoints: [
      [-5.8, -5.4], [4.4, -5.4], [4.4, -0.3], [-4.4, -0.3], [-4.4, 4.8], [5.6, 4.8],
    ],
    slots: [
      { id: 's0', x: -1.6, z: -2.85 }, { id: 's1', x: 1.6, z: -2.85 },
      { id: 's2', x: -4.4, z: -2.85 }, { id: 's3', x: -1.6, z: 2.25 },
      { id: 's4', x: 1.6, z: 2.25 },   { id: 's5', x: 4.4, z: 2.25 },
      { id: 's6', x: 6.7, z: -2.85 },  { id: 's7', x: -6.7, z: 2.25 },
    ],
    portalPos: [-6.55, -5.4, 0],
    citadelPos: [6.45, 4.8, 0],
    props: [
      ['ruin', -9.4, -6.8, 0.5, 1.15], ['rockA', -8.8, -3.4, 0.8, 1.1], ['rockC', -6.6, -7.8, 1.2, 1.0],
      ['homeA', 10.6, 3.2, -0.7, 1.15], ['homeB', 10.2, 7.6, -1.1, 1.1], ['windmill', 11.4, -1.4, -0.5, 1.2],
      ['well', 8.2, 7.2, 0.2, 1.1], ['barrel', 7.8, 2.7, 0.4, 1.05], ['crate', 8.4, 2.4, 0.9, 1.0],
      ['flag', 5.4, 6.7, 0, 1.1], ['fenceW', -1.8, -6.9, 0, 1.1], ['fenceW', 1.4, -6.9, 0, 1.1],
      ['fenceS', 0.2, 6.5, 0, 1.1], ['logs', -8.2, 4.6, 0.5, 1.1], ['stones', 8.6, -4.6, 0.3, 1.0],
      ['tAl', -10.5, -9.2, 0.2, 1.25], ['tBl', -4.2, -9.6, 1.0, 1.25], ['tAm', 2.8, -9.5, 0.6, 1.2],
      ['tBl', 9.2, -8.8, 2.1, 1.3], ['tAm', -10.8, -0.6, 0.8, 1.2], ['tBs', -10.4, 5.2, 1.5, 1.15],
      ['treeA', -8.4, 7.8, 0.3, 1.25], ['treeB', -3.6, 8.2, 1.2, 1.2], ['tAs', 2.4, 8.4, 0.5, 1.15],
      ['mtnA', -11.5, -15.5, 0.3, 1.8], ['mtnB', 0.5, -17.0, -0.2, 2.0], ['hillsA', 12.5, -14.5, -0.5, 1.7],
    ],
  },
  {
    id: 'canyon',
    em: '🏜️',
    name: 'Hẻm Núi Hoàng Hôn',
    shape: 'Zic-Zắc chữ M',
    sky: 0xefc59d,
    fog: 0xf2d2b3,
    ground: 0xc9a26b,
    arena: 0xbc9159,
    path: 0xe8cfa2,
    curb: 0x9c7648,
    stone: 0xd6b582,
    hemiTop: 0xfff0db,
    hemiBot: 0x8a5e3b,
    sunColor: 0xffd29d,
    sunInt: 1.4,
    waypoints: [
      [-6.0, 4.6], [-6.0, -4.8], [-1.6, -4.8], [-1.6, 4.4], [2.8, 4.4], [2.8, -4.8], [6.0, -4.8],
    ],
    slots: [
      { id: 's0', x: -3.8, z: -2.2 }, { id: 's1', x: -3.8, z: 1.8 },
      { id: 's2', x: 0.6, z: -2.2 },  { id: 's3', x: 0.6, z: 1.8 },
      { id: 's4', x: 5.2, z: -1.8 },  { id: 's5', x: 5.2, z: 2.0 },
      { id: 's6', x: -3.8, z: 5.8 },  { id: 's7', x: 0.6, z: -6.2 },
    ],
    portalPos: [-6.0, 5.5, Math.PI / 2],
    citadelPos: [6.8, -4.8, 0],
    props: [
      ['ruin', -9.2, 5.2, 0.4, 1.25], ['mine', 10.2, -5.6, -0.9, 1.2], ['tent', 9.2, 3.4, -0.6, 1.2],
      ['smith', 10.4, 0.2, -1.1, 1.15], ['rack', 8.2, 2.2, 0.4, 1.1], ['barrel', 7.8, -2.0, 0.3, 1.1],
      ['rockA', -9.4, -5.4, 0.5, 1.45], ['rockB', -8.8, 0.2, 1.2, 1.35], ['rockC', 9.6, 6.4, 0.7, 1.4],
      ['rockD', -4.2, -8.2, 1.8, 1.35], ['rockE', 4.6, 7.6, 0.2, 1.3], ['stones', -1.8, 7.0, 0.6, 1.2],
      ['hillsA', -11.0, -14.5, 0.2, 1.9], ['hillsB', 1.5, -16.0, -0.4, 2.0], ['hillsC', 12.0, -13.5, -0.8, 1.8],
      ['fenceS', -4.0, -7.0, 0, 1.15], ['fenceS', 4.2, 6.6, 0, 1.15],
    ],
  },
  {
    id: 'mist',
    em: '🌙',
    name: 'Rừng Sương Đêm',
    shape: 'Xoắn Ốc Cổ Đại',
    sky: 0x2c3e66,
    fog: 0x364973,
    ground: 0x45634d,
    arena: 0x3d5945,
    path: 0xa6b1bf,
    curb: 0x6f7b8a,
    stone: 0x8e9bab,
    hemiTop: 0x9bb8e8,
    hemiBot: 0x26382c,
    sunColor: 0xcfe2ff,
    sunInt: 1.05,
    waypoints: [
      [-6.0, -5.4], [5.4, -5.4], [5.4, 4.8], [-5.4, 4.8], [-5.4, -1.4], [1.6, -1.4], [1.6, 1.6],
    ],
    slots: [
      { id: 's0', x: -2.0, z: -3.4 }, { id: 's1', x: 2.2, z: -3.4 },
      { id: 's2', x: 3.4, z: 0.4 },   { id: 's3', x: 3.4, z: 3.0 },
      { id: 's4', x: -1.8, z: 2.2 },  { id: 's5', x: -3.4, z: 0.8 },
      { id: 's6', x: -0.6, z: 0.1 },  { id: 's7', x: 7.4, z: -1.0 },
    ],
    portalPos: [-6.75, -5.4, 0],
    citadelPos: [2.4, 1.6, Math.PI],
    props: [
      ['pagoda', 9.8, -5.4, -0.5, 1.25], ['pagoda', -9.6, 4.8, 0.8, 1.2], ['ruin', -9.4, -6.2, 0.3, 1.2],
      ['tBl', -10.5, -1.5, 0.4, 1.35], ['tAl', -4.0, -8.8, 1.1, 1.3], ['tBl', 3.5, -8.8, 2.0, 1.35],
      ['tAl', 10.2, 1.4, 0.9, 1.3], ['tBl', 9.2, 6.8, 1.7, 1.3], ['tAm', -3.0, 8.2, 0.5, 1.25],
      ['tBs', 3.2, 8.0, 1.2, 1.2], ['rockA', 7.8, -7.0, 0.6, 1.2], ['rockC', -8.0, 7.4, 1.4, 1.2],
      ['fenceS', 0.0, -7.2, 0, 1.15], ['mtnA', -10.5, -15.5, 0.2, 1.9], ['mtnB', 2.0, -16.5, -0.3, 2.0],
    ],
  },
  {
    id: 'frost',
    em: '❄️',
    name: 'Thành Cổ Băng Giá',
    shape: 'Đường Song Đôi chữ U',
    sky: 0xcfe5f5,
    fog: 0xdcecf8,
    ground: 0xdbe9f2,
    arena: 0xcfe0ec,
    path: 0xaabed1,
    curb: 0x7e96ad,
    stone: 0x94acc2,
    hemiTop: 0xffffff,
    hemiBot: 0x7a96b0,
    sunColor: 0xeef6ff,
    sunInt: 1.35,
    waypoints: [
      [-5.6, -5.6], [-5.6, 4.8], [0.0, 4.8], [0.0, -4.6], [5.6, -4.6], [5.6, 4.8],
    ],
    slots: [
      { id: 's0', x: -2.8, z: -2.4 }, { id: 's1', x: -2.8, z: 1.8 },
      { id: 's2', x: 2.8, z: -2.0 },  { id: 's3', x: 2.8, z: 2.0 },
      { id: 's4', x: -7.6, z: -0.4 }, { id: 's5', x: 7.6, z: 0.2 },
      { id: 's6', x: 0.0, z: -6.8 },  { id: 's7', x: 2.8, z: 5.8 },
    ],
    portalPos: [-5.6, -6.4, -Math.PI / 2],
    citadelPos: [5.6, 5.7, Math.PI / 2],
    props: [
      ['tower', 9.8, 5.4, -0.6, 1.25], ['wall', 9.2, 2.2, Math.PI / 2, 1.1], ['wallGate', -9.4, -5.0, Math.PI / 2, 1.1],
      ['mine', -9.8, 4.6, 0.8, 1.2], ['ruin', 9.6, -5.8, -0.5, 1.2], ['flag', 7.2, 6.2, 0, 1.15],
      ['rockB', -9.0, 1.0, 0.5, 1.35], ['rockD', 9.2, -1.8, 1.3, 1.3], ['rockE', -2.6, 7.6, 0.8, 1.25],
      ['tBl', -10.4, -9.0, 0.4, 1.25], ['tBl', 4.6, -9.2, 1.5, 1.25], ['tAs', -9.2, 8.0, 0.9, 1.15],
      ['mtnC', -10.5, -15.5, 0.2, 2.0], ['mtnA', 1.5, -17.0, -0.2, 2.0], ['mtnC', 12.0, -14.5, -0.6, 1.9],
    ],
  },
];

export function getTdMapDef(mapId) {
  return TD_MAPS.find((m) => m.id === mapId) || TD_MAPS[0];
}

// Bộ nạp & cache chung cho world.glb (KayKit) và td_props.glb (Blender)
const gltfLoader = new GLTFLoader();
let WORLD_KIT = null;
let TD_KIT = null;
let loadPromise = null;
let SG_COURT = null; // v3.8.0: công trình Starglade (Pylon, Relay, Core của phe Tide xanh, Ember đỏ)

function indexGlb(scene) {
  const map = {};
  scene.children.forEach((o) => {
    o.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    map[o.name] = o;
  });
  return map;
}

export async function loadTdAssets() {
  if (WORLD_KIT && TD_KIT) return { world: WORLD_KIT, td: TD_KIT };
  if (!loadPromise) {
    loadPromise = Promise.all([
      gltfLoader.loadAsync('./assets/w3d/world.glb').then((g) => { WORLD_KIT = indexGlb(g.scene); }).catch(() => { WORLD_KIT = {}; }),
      gltfLoader.loadAsync('./assets/w3d/td_props.glb').then((g) => { TD_KIT = indexGlb(g.scene); }).catch(() => { TD_KIT = {}; }),
      gltfLoader.loadAsync('./assets/sg/court.glb').then((g) => {
        SG_COURT = {};
        g.scene.traverse((m) => {
          if (!m.isMesh) return;
          m.castShadow = m.receiveShadow = true;
          m.material.roughness = 0.55; m.material.metalness = 0.12;
          m.material.emissive = new THREE.Color(0x1a1622);
          SG_COURT[m.name] = m;
        });
      }).catch(() => { SG_COURT = {}; }),
    ]);
  }
  await loadPromise;
  return { world: WORLD_KIT || {}, td: TD_KIT || {} };
}

// Công trình Starglade cao `height` mét, chân ở y = 0. null nếu chưa tải được (dùng mô hình cũ)
export function cloneSgCourt(name, height = 2) {
  const src = SG_COURT?.[name];
  if (!src) return null;
  const o = new THREE.Mesh(src.geometry, src.material);
  o.castShadow = o.receiveShadow = true;
  o.scale.setScalar(height);
  o.name = name;
  return o;
}
export const hasSgCourt = () => !!SG_COURT?.tideCore;

export function cloneTdProp(name, scale = 1) {
  const src = TD_KIT?.[name] || WORLD_KIT?.[name];
  if (!src) return null;
  const o = src.clone(true);
  o.scale.setScalar(scale);
  return o;
}

function placeProp(parent, kit, name, x, y, z, ry = 0, scale = 1) {
  const src = kit?.[name];
  if (!src) return null;
  const o = src.clone(true);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.scale.setScalar(scale);
  parent.add(o);
  return o;
}

// v3.10.0: bối cảnh Starglade cho từng bản đồ (cây theo chủ đề, công trình thay đạo cụ KayKit)
const SG_THEME = {
  meadow: { trees: ['Ash0', 'Ash2', 'Ash3', 'Larch0', 'Fir0'], shrubs: ['Hazel0', 'Hazel2', 'Bracken0', 'Bracken1'], flowers: ['Bellflower0', 'Bellflower1', 'Bellflower2', 'Bellflower3', 'Bellflower4', 'Sward0', 'Sward2'], rocks: ['Gneiss0', 'Gneiss2', 'Scree0'] },
  canyon: { trees: ['Larch1', 'Larch3', 'Ash5', 'Fallen0'], shrubs: ['Bracken3', 'Hazel4'], flowers: ['Sward1', 'Sward3', 'Bellflower4', 'Rustle0'], rocks: ['Gneiss1', 'Gneiss3', 'Shard0', 'Scree1', 'Spall0'] },
  mist: { trees: ['Fir0', 'Fir1', 'Fir2', 'Fir3', 'Deepwillow'], shrubs: ['Veil0', 'Veil1', 'Bracken1'], flowers: ['Reed1', 'Reed3', 'Sward4', 'Bellflower2'], rocks: ['Gneiss4', 'Prism0', 'Scree0'] },
  frost: { trees: ['Fir4', 'Fir2', 'Larch2'], shrubs: ['Veil3', 'Hazel1'], flowers: ['Sward0', 'Rustle1', 'Kerb0'], rocks: ['Prism1', 'Prism2', 'Shard1', 'Shard2', 'Gneiss5'] },
};
// Đạo cụ KayKit → công trình Starglade [tên, cao (m)]
const SG_PROP = {
  homeA: ['GlassCourt', 4.4], homeB: ['Hothouse', 4.4], windmill: ['Horologe', 5.2], well: ['Seasons', 3.2], tower: ['Needle', 7.5],
  pagoda: ['Tenement', 6.2], smith: ['Hearth', 5.4], mine: ['Quarry', 3.4], tent: ['Exchange', 3.2], flag: ['TideLamp', 3.4],
  ruin: ['Waygate', 4.2], wallGate: ['WestVault', 4.6], wall: ['TideRampart', 2.2], logs: ['Fallen0', 1.6],
  rockA: ['Gneiss0', 1.8], rockB: ['Gneiss2', 1.6], rockC: ['Gneiss4', 1.5], rockD: ['Scree0', 1.4], rockE: ['Shard0', 2.2], stones: ['Spall1', 0.9],
  treeA: ['Ash0', 5], treeB: ['Fir0', 6], tAs: ['Ash2', 4.6], tAm: ['Ash3', 5.2], tAl: ['Ash0', 6.2], tBs: ['Larch2', 4.6], tBm: ['Larch0', 5.4], tBl: ['Fir3', 6.8],
};

// Một lớp màu cho cả sân, thay các hộp đường chồng lên nhau ở khúc cua.
// Vẽ theo tọa độ thế giới để đường, bóng chân tháp và vị trí chạm luôn khớp.
function courtTexture(def) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = (navigator.deviceMemory || 4) <= 2 ? 512 : 1024;
  const g = canvas.getContext('2d');
  const scale = canvas.width / 24;
  g.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  const rgb = n => '#' + n.toString(16).padStart(6, '0');
  let seed = 91276 + def.id.length;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function wash(x, z, r, color) {
    const fade = g.createRadialGradient(x, z, 0, x, z, r);
    fade.addColorStop(0, color);
    fade.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = fade;
    g.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  g.fillStyle = rgb(def.ground);
  g.fillRect(-12, -12, 24, 24);
  g.fillStyle = rgb(def.arena);
  g.beginPath(); g.roundRect(-9.4, -8, 18.8, 16, 2.6); g.fill();
  for (let i = 0; i < 95; i++) {
    wash(rnd() * 22 - 11, rnd() * 20 - 10, 0.45 + rnd() * 2.9, i % 2 ? '#25322b3a' : '#fff6b82e');
  }
  const road = new Path2D();
  road.moveTo(...def.waypoints[0]);
  for (const p of def.waypoints.slice(1)) road.lineTo(...p);
  g.lineJoin = g.lineCap = 'round';
  for (const [w, color] of [[2.15, '#39271c24'], [1.93, rgb(def.curb)], [1.68, rgb(def.path)]]) {
    g.strokeStyle = color; g.lineWidth = w; g.stroke(road);
  }
  // Dấu chân và mũi tên nhỏ chỉ hướng quái tiến vào.
  for (let i = 1; i < def.waypoints.length; i++) {
    const [x, z] = def.waypoints[i - 1], [xx, zz] = def.waypoints[i];
    const len = Math.hypot(xx - x, zz - z);
    g.save(); g.translate(x, z); g.rotate(Math.atan2(zz - z, xx - x));
    g.fillStyle = rgb(def.stone);
    for (let d = 0.5; d < len; d += 0.5 + rnd()) {
      g.beginPath(); g.ellipse(d, (rnd() - 0.5) * 1.1, 0.12 + rnd() * 0.19, 0.12, rnd() - 0.5, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = '#33271f66'; g.lineWidth = 0.08;
    for (let d = len / 2; d < len / 2 + 0.45; d += 0.28) {
      g.beginPath(); g.moveTo(d - 0.2, -0.23); g.lineTo(d, 0); g.lineTo(d - 0.2, 0.23); g.stroke();
    }
    g.restore();
  }
  for (let i = 0; i < 4600; i++) {
    g.fillStyle = i % 2 ? '#17271227' : '#fff8e434';
    g.fillRect(rnd() * 23 - 11.5, rnd() * 22 - 11, 0.025 + rnd() * 0.12, 0.045);
  }
  for (const { x, z } of def.slots) wash(x, z, 1.45, '#161c11e0');
  for (const [x, z] of [def.portalPos, def.citadelPos]) wash(x, z, 2.15, '#241912c8');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildTdMap(scene, mapId = 'meadow') {
  const def = getTdMapDef(mapId);
  const root = new THREE.Group();
  scene.add(root);

  // Xây dựng đoạn đường đi riêng cho bản đồ này
  const waypoints = def.waypoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const len = a.distanceTo(b);
    segs.push({ a, b, start: totalLen, len });
    totalLen += len;
  }

  function samplePath(dist, outPos = new THREE.Vector3(), outDir = new THREE.Vector3()) {
    const d = Math.max(0, Math.min(totalLen, dist));
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (d <= s.start + s.len || i === segs.length - 1) {
        const t = s.len > 0 ? Math.min(1, (d - s.start) / s.len) : 0;
        outPos.lerpVectors(s.a, s.b, t);
        outDir.subVectors(s.b, s.a).normalize();
        return { pos: outPos, dir: outDir, done: d >= totalLen - 0.01 };
      }
    }
    return { pos: outPos.copy(waypoints[waypoints.length - 1]), dir: outDir.set(1, 0, 0), done: true };
  }

  // 1. Nền đất theo chủ đề bản đồ
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(78, 78),
    new THREE.MeshLambertMaterial({ color: def.ground }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.02;
  meadow.receiveShadow = true;
  root.add(meadow);

  const turf = courtTexture(def);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshLambertMaterial({ map: turf }));
  court.rotation.x = -Math.PI / 2;
  court.receiveShadow = true;
  root.add(court);

  // 3. Tinh thể bay trên Cổng Thành & màng phát sáng Cổng Quái
  const [cx, cz, cry] = def.citadelPos;
  const gateCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.2 }),
  );
  gateCrystal.position.set(cx, 3.65, cz);
  root.add(gateCrystal);

  const [px, pz, pry] = def.portalPos;
  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.8),
    new THREE.MeshBasicMaterial({ color: 0xc026d3, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
  );
  portal.rotation.y = Math.PI / 2 + pry;
  portal.position.set(px, 1.15, pz);
  root.add(portal);

  // 4. 8 ô xây tháp
  const slotMeshes = [];
  const hitGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.5, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const ringGeo = new THREE.RingGeometry(0.84, 1.0, 24);
  for (const sl of def.slots) {
    const pad = new THREE.Mesh(hitGeo, hitMat);
    pad.position.set(sl.x, 0.25, sl.z);
    pad.userData = { slotId: sl.id };
    root.add(pad);

    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sl.x, 0.12, sl.z);
    ring.userData = { slotId: sl.id };
    root.add(ring);

    slotMeshes.push({ slot: sl, pad, ring, visual: null });
  }

  const rangeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.04, 48),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.22;
  rangeRing.visible = false;
  root.add(rangeRing);

  const clouds = [];

  // 5. Nạp mô hình Blender & KayKit theo đúng chủ đề bản đồ
  // Cây cỏ, đá, đèn Starglade quanh sân đấu: tránh đường đi, ô tháp, Thành chính, Cổng Quái
  let SG_N = null, SG_C = null;
  const segDist = (x, z) => {
    let best = Infinity;
    for (const sg of segs) {
      const ax = sg.a.x, az = sg.a.z, bx = sg.b.x - ax, bz = sg.b.z - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
      best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t));
    }
    return best;
  };
  function decorateSg(items) {
    const th = SG_THEME[def.id] || SG_THEME.meadow;
    let seed = 1234567 + def.id.length * 999;
    const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = (a) => a[Math.floor(R() * a.length)];
    const [cx2, cz2] = def.citadelPos, [px2, pz2] = def.portalPos;
    const free = (x, z, r) => segDist(x, z) > 1.15 + r && def.slots.every((sl) => Math.hypot(sl.x - x, sl.z - z) > 1.3 + r)
      && Math.hypot(x - cx2, z - cz2) > 2.4 + r && Math.hypot(x - px2, z - pz2) > 2 + r
      && items.every((it) => Math.hypot(it.x - x, it.z - z) > 1.4 + r);
    // Rừng bao quanh ngoài sân (vòng elip), dày ở xa
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2, rr = 1 + R() * 0.7;
      const x = Math.cos(a) * 11.5 * rr, z = Math.sin(a) * 9.6 * rr - 1;
      if (!free(x, z, 1)) continue;
      // phía gần camera (z dương) chỉ để bụi thấp, không che sân
      if (z > 4.5) { if (z > 7.5) items.push({ name: pick(th.shrubs), x, y: 0, z, h: 0.9 + R() * 0.4, ry: R() * 6 }); continue; }
      items.push({ name: pick(th.trees), x, y: 0, z, h: (4.2 + R() * 2.4) * (z < -4 ? 1.15 : 0.9), ry: R() * 6 });
    }
    // Bụi cây ở mép sân, hoa cỏ trong sân
    for (let i = 0; i < 46; i++) {
      const x = (R() * 2 - 1) * 10.5, z = (R() * 2 - 1) * 8.6;
      if (!free(x, z, 0.3)) continue;
      const edge = Math.abs(x) > 8.6 || Math.abs(z) > 6.8;
      items.push({ name: edge ? pick(th.shrubs) : pick(th.flowers), x, y: 0, z, h: edge ? 1.1 + R() * 0.5 : 0.45 + R() * 0.35, ry: R() * 6 });
    }
    for (let i = 0; i < 8; i++) {
      const x = (R() * 2 - 1) * 10, z = (R() * 2 - 1) * 8.2;
      if (!free(x, z, 0.6)) continue;
      items.push({ name: pick(th.rocks), x, y: 0, z, h: 0.8 + R() * 0.8, ry: R() * 6 });
    }
    // Đèn Tide dọc đường đi, xen đèn Ember gần Cổng Quái
    let acc = 0;
    for (const sg of segs) {
      for (let d = 1.2; d < sg.len; d += 2.6) {
        acc++;
        const t = d / sg.len;
        const x0 = sg.a.x + (sg.b.x - sg.a.x) * t, z0 = sg.a.z + (sg.b.z - sg.a.z) * t;
        const nx = -(sg.b.z - sg.a.z) / sg.len, nz = (sg.b.x - sg.a.x) / sg.len;
        const side = acc % 4 === 1 ? 1 : -1;
        const x = x0 + nx * 1.05 * side, z = z0 + nz * 1.05 * side;
        if (def.slots.some((sl) => Math.hypot(sl.x - x, sl.z - z) < 1.2)) continue;
        if (acc % 2 === 0) continue; // thưa đèn
        items.push({ name: sg.start < 5 ? 'EmberLamp' : 'TideLamp', x, y: 0, z, h: 1.25, ry: Math.atan2(nx, nz) });
      }
    }
    const nat = items.filter((it) => SG_N[it.name]), city = items.filter((it) => SG_C?.[it.name]);
    for (const m of sgScatter(root, SG_N, nat, { shadow: true })) m.userData.sg = true;
    if (SG_C) for (const m of sgScatter(root, SG_C, city, { shadow: true })) m.userData.sg = true;
  }

  const decoratePromise = Promise.all([loadSgNature().catch(() => null), loadSgCity().catch(() => null)]).then(([n, c]) => { SG_N = n; SG_C = c; return loadTdAssets(); }).then(({ world, td }) => {
    for (const s of slotMeshes) {
      const visual = placeProp(root, td, 'td_pad', s.slot.x, 0.0, s.slot.z, 0, 1.0);
      if (visual) {
        visual.traverse((m) => { if (m.isMesh) m.userData = { slotId: s.slot.id }; });
        s.visual = visual;
      }
    }
    placeProp(root, td, 'td_portal', px, 0, pz, pry, 1.05);
    // Thành chính: Lõi Tide của Starglade; hai trụ Ember canh Cổng Quái. Thiếu tệp thì dùng thành cũ.
    const core = cloneSgCourt('tideCore', 3.4);
    if (core) {
      core.position.set(cx, 0, cz); core.rotation.y = cry;
      root.add(core);
      gateCrystal.visible = false;
      const ax = Math.cos(Math.PI / 2 + pry), az = -Math.sin(Math.PI / 2 + pry);
      for (const k of [-1, 1]) {
        const py = cloneSgCourt('emberPylon', 2.3);
        py.position.set(px + ax * 1.25 * k, 0, pz + az * 1.25 * k); py.rotation.y = pry + Math.PI / 2;
        root.add(py);
      }
    } else placeProp(root, td, 'td_citadel', cx, 0, cz, cry, 1.05);

    const sgItems = [];
    for (const [k, x, z, ry, sc] of def.props) {
      const sg = (SG_N || SG_C) && SG_PROP[k];
      if (sg && (SG_N?.[sg[0]] || SG_C?.[sg[0]])) {
        const tree = /^(t[AB]|tree)/.test(k);
        if (tree && z > 4.5) sgItems.push({ name: (SG_THEME[def.id] || SG_THEME.meadow).shrubs[0], x, y: 0, z, h: 1.1, ry }); // gần camera: bụi thấp
        else sgItems.push({ name: sg[0], x, y: 0, z, h: sg[1] * (sc || 1) / 1.1, ry });
        continue;
      }
      placeProp(root, world, k, x, 0, z, ry, sc);
    }
    if (SG_N) decorateSg(sgItems);

    const c1 = placeProp(root, world, 'cloud', -9, 10.5, -12, 0.2, 1.6);
    const c2 = placeProp(root, world, 'cloudS', 6, 11.2, -11, -0.3, 1.4);
    const c3 = placeProp(root, world, 'cloudS', -2, 10.8, -14, 0.5, 1.3);
    if (c1) clouds.push(c1);
    if (c2) clouds.push(c2);
    if (c3) clouds.push(c3);
  });

  return {
    def,
    root,
    slots: def.slots,
    slotMeshes,
    portal,
    gateCrystal,
    rangeRing,
    clouds,
    totalLen,
    samplePath,
    ready: decoratePromise,
    dispose() { turf.dispose(); court.geometry.dispose(); court.material.dispose(); },
    showRange(x, z, radius) {
      rangeRing.position.set(x, 0.22, z);
      rangeRing.scale.setScalar(Math.max(1, radius));
      rangeRing.visible = true;
    },
    hideRange() {
      rangeRing.visible = false;
    },
  };
}
