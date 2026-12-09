// Bản đồ chữ S Isometric 3D cho Thủ Thành Ngôn Ngữ (v1.51.0).
// Sử dụng trực tiếp tài nguyên KayKit từ Thế giới 3D (assets/w3d/world.glb)
// kết hợp bộ kiến trúc Thủ Thành dựng bằng Blender (assets/w3d/td_props.glb).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const WAYPOINTS = [
  new THREE.Vector3(-5.8, 0, -5.4),
  new THREE.Vector3(4.4, 0, -5.4),
  new THREE.Vector3(4.4, 0, -0.3),
  new THREE.Vector3(-4.4, 0, -0.3),
  new THREE.Vector3(-4.4, 0, 4.8),
  new THREE.Vector3(5.6, 0, 4.8),
];

export const SLOTS = [
  { id: 's0', x: -1.6, z: -2.85 },
  { id: 's1', x: 1.6, z: -2.85 },
  { id: 's2', x: -4.4, z: -2.85 },
  { id: 's3', x: -1.6, z: 2.25 },
  { id: 's4', x: 1.6, z: 2.25 },
  { id: 's5', x: 4.4, z: 2.25 },
  { id: 's6', x: 6.7, z: -2.85 },
  { id: 's7', x: -6.7, z: 2.25 },
];

const SEGS = [];
let totalLen = 0;
for (let i = 0; i < WAYPOINTS.length - 1; i++) {
  const a = WAYPOINTS[i];
  const b = WAYPOINTS[i + 1];
  const len = a.distanceTo(b);
  SEGS.push({ a, b, start: totalLen, len });
  totalLen += len;
}
export const TOTAL_PATH_LEN = totalLen;

export function samplePath(dist, outPos = new THREE.Vector3(), outDir = new THREE.Vector3()) {
  const d = Math.max(0, Math.min(TOTAL_PATH_LEN, dist));
  for (let i = 0; i < SEGS.length; i++) {
    const s = SEGS[i];
    if (d <= s.start + s.len || i === SEGS.length - 1) {
      const t = s.len > 0 ? Math.min(1, (d - s.start) / s.len) : 0;
      outPos.lerpVectors(s.a, s.b, t);
      outDir.subVectors(s.b, s.a).normalize();
      return { pos: outPos, dir: outDir, done: d >= TOTAL_PATH_LEN - 0.01 };
    }
  }
  return { pos: outPos.copy(WAYPOINTS[WAYPOINTS.length - 1]), dir: outDir.set(1, 0, 0), done: true };
}

// Bộ nạp & cache chung cho world.glb (KayKit) và td_props.glb (Blender)
const gltfLoader = new GLTFLoader();
let WORLD_KIT = null;
let TD_KIT = null;
let loadPromise = null;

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
    ]);
  }
  await loadPromise;
  return { world: WORLD_KIT || {}, td: TD_KIT || {} };
}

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

export function buildTdMap(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // 1. Thung lũng cỏ xanh tươi đồng bộ phong cách Thế giới 3D (Notion pastel)
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 76),
    new THREE.MeshLambertMaterial({ color: 0x8bc372 }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.02;
  meadow.receiveShadow = true;
  root.add(meadow);

  // Thềm đất chiến trường nổi nhẹ có viền cỏ đậm
  const arenaGrass = new THREE.Mesh(
    new THREE.BoxGeometry(18.2, 0.24, 15.2),
    new THREE.MeshLambertMaterial({ color: 0x7cb564 }),
  );
  arenaGrass.position.y = -0.12;
  arenaGrass.receiveShadow = true;
  root.add(arenaGrass);

  // 2. Đường lát đá chữ S vát cạnh + các phiến đá rải dọc đường
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xdccaa4 });
  const curbMat = new THREE.MeshLambertMaterial({ color: 0xb7a078 });
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0xc9b793 });
  for (const s of SEGS) {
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

    // Phiến đá lát xen kẽ dọc đường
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

  // 3. Tinh thể bay trên Cổng Thành & vùng phát sáng Cổng Quái (giữ tham chiếu cho animation)
  const gateCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.2 }),
  );
  gateCrystal.position.set(6.2, 3.65, 4.8);
  root.add(gateCrystal);

  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.8),
    new THREE.MeshBasicMaterial({ color: 0xc026d3, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
  );
  portal.rotation.y = Math.PI / 2;
  portal.position.set(-6.45, 1.15, -5.4);
  root.add(portal);

  // 4. 8 ô đất xây tháp (hit collider vô hình + vòng chỉ thị + bệ đá Blender td_pad gắn sau khi tải)
  const slotMeshes = [];
  const hitGeo = new THREE.CylinderGeometry(0.98, 0.98, 0.35, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const ringGeo = new THREE.RingGeometry(0.84, 1.0, 24);
  for (const sl of SLOTS) {
    const pad = new THREE.Mesh(hitGeo, hitMat);
    pad.position.set(sl.x, 0.18, sl.z);
    pad.userData = { slotId: sl.id };
    root.add(pad);

    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sl.x, 0.12, sl.z);
    ring.userData = { slotId: sl.id };
    root.add(ring);

    slotMeshes.push({ slot: sl, pad, ring, visual: null });
  }

  // Vòng sáng tầm bắn khi chọn ô
  const rangeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.04, 48),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.22;
  rangeRing.visible = false;
  root.add(rangeRing);

  const clouds = [];

  // 5. Gắn toàn bộ mô hình 3D thật từ world.glb (KayKit) và td_props.glb (Blender)
  const decoratePromise = loadTdAssets().then(({ world, td }) => {
    // Bệ đá Blender cho 8 ô tháp
    for (const s of slotMeshes) {
      const visual = placeProp(root, td, 'td_pad', s.slot.x, 0.0, s.slot.z, 0, 1.0);
      if (visual) {
        visual.traverse((m) => { if (m.isMesh) m.userData = { slotId: s.slot.id }; });
        s.visual = visual;
      }
    }

    // Cổng Quái Blender + phế tích KayKit xung quanh
    placeProp(root, td, 'td_portal', -6.55, 0, -5.4, 0, 1.05);
    placeProp(root, world, 'ruin', -9.4, 0, -6.8, 0.5, 1.15);
    placeProp(root, world, 'rockA', -8.8, 0, -3.4, 0.8, 1.1);
    placeProp(root, world, 'rockC', -6.6, 0, -7.8, 1.2, 1.0);

    // Cổng Thành Blender + Làng Khởi Nguyên KayKit phía sau (homeA, homeB, windmill, well, flag)
    placeProp(root, td, 'td_citadel', 6.45, 0, 4.8, 0, 1.05);
    placeProp(root, world, 'homeA', 10.6, 0, 3.2, -0.7, 1.15);
    placeProp(root, world, 'homeB', 10.2, 0, 7.6, -1.1, 1.1);
    placeProp(root, world, 'windmill', 11.4, 0, -1.4, -0.5, 1.2);
    placeProp(root, world, 'well', 8.2, 0, 7.2, 0.2, 1.1);
    placeProp(root, world, 'barrel', 7.8, 0, 2.7, 0.4, 1.05);
    placeProp(root, world, 'crate', 8.4, 0, 2.4, 0.9, 1.0);
    placeProp(root, world, 'flag', 5.4, 0, 6.7, 0, 1.1);

    // Hàng rào gỗ, đá & đạo cụ chiến trường KayKit
    placeProp(root, world, 'fenceW', -1.8, 0, -6.9, 0, 1.1);
    placeProp(root, world, 'fenceW', 1.4, 0, -6.9, 0, 1.1);
    placeProp(root, world, 'fenceS', 0.2, 0, 6.5, 0, 1.1);
    placeProp(root, world, 'logs', -8.2, 0, 4.6, 0.5, 1.1);
    placeProp(root, world, 'stones', 8.6, 0, -4.6, 0.3, 1.0);

    // Rừng cây KayKit bao quanh thung lũng
    const trees = [
      ['tAl', -10.5, -9.2, 0.2, 1.25],
      ['tBl', -4.2, -9.6, 1.0, 1.25],
      ['tAm', 2.8, -9.5, 0.6, 1.2],
      ['tBl', 9.2, -8.8, 2.1, 1.3],
      ['tAm', -10.8, -0.6, 0.8, 1.2],
      ['tBs', -10.4, 5.2, 1.5, 1.15],
      ['treeA', -8.4, 7.8, 0.3, 1.25],
      ['treeB', -3.6, 8.2, 1.2, 1.2],
      ['tAs', 2.4, 8.4, 0.5, 1.15],
      ['treeA', 9.2, -5.6, 0.4, 1.2],
      ['rockB', 6.4, -7.2, 0.7, 1.15],
      ['rockD', -1.2, 7.2, 1.8, 1.0],
    ];
    for (const [k, x, z, ry, sc] of trees) placeProp(root, world, k, x, 0, z, ry, sc);

    // Đồi núi KayKit làm nền phía chân trời Bắc
    placeProp(root, world, 'mtnA', -11.5, -0.1, -15.5, 0.3, 1.8);
    placeProp(root, world, 'mtnB', 0.5, -0.1, -17.0, -0.2, 2.0);
    placeProp(root, world, 'hillsA', 12.5, -0.1, -14.5, -0.5, 1.7);
    placeProp(root, world, 'hillsB', -15.5, -0.1, -5.0, 1.1, 1.6);

    // Mây KayKit trôi nhẹ trên bầu trời
    const c1 = placeProp(root, world, 'cloud', -9, 10.5, -12, 0.2, 1.6);
    const c2 = placeProp(root, world, 'cloudS', 6, 11.2, -11, -0.3, 1.4);
    const c3 = placeProp(root, world, 'cloudS', -2, 10.8, -14, 0.5, 1.3);
    if (c1) clouds.push(c1);
    if (c2) clouds.push(c2);
    if (c3) clouds.push(c3);
  });

  return {
    root,
    slotMeshes,
    portal,
    gateCrystal,
    rangeRing,
    clouds,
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
