// Hệ thống 4 Bản đồ 3D có chủ đề & đường đi khác nhau cho Thủ Thành 3D (v1.52.0).
// Sử dụng trực tiếp tài nguyên KayKit từ Thế giới 3D (assets/w3d/world.glb)
// kết hợp bộ kiến trúc Thủ Thành dựng bằng Blender (assets/w3d/td_props.glb).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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

  const arenaGrass = new THREE.Mesh(
    new THREE.BoxGeometry(18.6, 0.24, 15.6),
    new THREE.MeshLambertMaterial({ color: def.arena }),
  );
  arenaGrass.position.y = -0.12;
  arenaGrass.receiveShadow = true;
  root.add(arenaGrass);

  // 2. Đường lát đá + viền + phiến đá rải
  const pathMat = new THREE.MeshLambertMaterial({ color: def.path });
  const curbMat = new THREE.MeshLambertMaterial({ color: def.curb });
  const stoneMat = new THREE.MeshLambertMaterial({ color: def.stone });
  for (const s of segs) {
    const mid = new THREE.Vector3().addVectors(s.a, s.b).multiplyScalar(0.5);
    const horiz = Math.abs(s.b.x - s.a.x) > Math.abs(s.b.z - s.a.z);
    const w = horiz ? s.len + 1.55 : 1.55;
    const d = horiz ? 1.55 : s.len + 1.55;

    const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.04, d + 0.22), curbMat);
    curb.position.set(mid.x, 0.02, mid.z);
    curb.receiveShadow = true;
    root.add(curb);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), pathMat);
    slab.position.set(mid.x, 0.04, mid.z);
    slab.receiveShadow = true;
    root.add(slab);

    const steps = Math.max(2, Math.floor(s.len / 1.35));
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const px = THREE.MathUtils.lerp(s.a.x, s.b.x, t) + ((k % 2 ? 1 : -1) * 0.24);
      const pz = THREE.MathUtils.lerp(s.a.z, s.b.z, t) + ((k % 2 ? -1 : 1) * 0.18);
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.42), stoneMat);
      tile.position.set(px, 0.08, pz);
      tile.rotation.y = (k * 0.35) % 0.6;
      tile.receiveShadow = true;
      root.add(tile);
    }
  }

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
  const decoratePromise = loadTdAssets().then(({ world, td }) => {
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

    for (const [k, x, z, ry, sc] of def.props) {
      placeProp(root, world, k, x, 0, z, ry, sc);
    }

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
