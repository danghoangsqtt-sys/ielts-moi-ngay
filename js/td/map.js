// Bản đồ chữ S Isometric 3D cho 3D Tower Defense — Thủ Thành Ngôn Ngữ (Task 8.1).
// Tận dụng Three.js sẵn có từ vendor/three/, dựng tức thì 60 FPS trên điện thoại 390×844.
import * as THREE from 'three';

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

// Tính sẵn độ dài từng đoạn đường để quái di chuyển đều theo khoảng cách (không bị giật ở khúc cua)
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

function makeTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: 0x6d4c3d, roughness: 0.9 }),
  );
  trunk.position.y = 0.45;
  g.add(trunk);
  const c1 = new THREE.Mesh(
    new THREE.ConeGeometry(0.82, 1.35, 7),
    new THREE.MeshStandardMaterial({ color: 0x2f7d4b, roughness: 0.85 }),
  );
  c1.position.y = 1.35;
  g.add(c1);
  const c2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.58, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0x3b965b, roughness: 0.85 }),
  );
  c2.position.y = 2.05;
  g.add(c2);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

export function buildTdMap(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // 1. Nền cỏ đảo nổi + viền đất đá bên dưới
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(18.5, 0.8, 15.5),
    new THREE.MeshStandardMaterial({ color: 0x4b9352, roughness: 0.92 }),
  );
  ground.position.y = -0.4;
  ground.receiveShadow = true;
  root.add(ground);

  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(18.9, 1.1, 15.9),
    new THREE.MeshStandardMaterial({ color: 0x5d4b3c, roughness: 0.95 }),
  );
  rim.position.y = -1.15;
  root.add(rim);

  // 2. Đường đi chữ S bằng phiến đá cát nổi
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.9 });
  const borderMat = new THREE.MeshStandardMaterial({ color: 0xa9926c, roughness: 0.95 });
  for (const s of SEGS) {
    const mid = new THREE.Vector3().addVectors(s.a, s.b).multiplyScalar(0.5);
    const dx = s.b.x - s.a.x;
    const dz = s.b.z - s.a.z;
    const w = Math.abs(dx) > Math.abs(dz) ? s.len + 1.5 : 1.5;
    const d = Math.abs(dz) > Math.abs(dx) ? s.len + 1.5 : 1.5;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), pathMat);
    slab.position.set(mid.x, 0.04, mid.z);
    slab.receiveShadow = true;
    root.add(slab);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.04, d + 0.16), borderMat);
    edge.position.set(mid.x, 0.02, mid.z);
    root.add(edge);
  }

  // 3. Cổng quái xuất phát (trái trên — màu đỏ tím)
  const spawnGroup = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x3f3649, roughness: 0.8 });
  for (const dz of [-0.95, 0.95]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.0, 0.45), pillarMat);
    p.position.set(0, 1.0, dz);
    spawnGroup.add(p);
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 2.35), pillarMat);
  arch.position.set(0, 2.1, 0);
  spawnGroup.add(arch);
  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.75),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  );
  portal.rotation.y = Math.PI / 2;
  portal.position.set(0, 0.95, 0);
  spawnGroup.add(portal);
  spawnGroup.position.set(-6.35, 0, -5.4);
  root.add(spawnGroup);

  // 4. Cổng Thành cần bảo vệ (phải dưới — màu xanh hoàng kim)
  const gateGroup = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
  for (const dz of [-1.05, 1.05]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 2.4, 8), stoneMat);
    tower.position.set(0, 1.2, dz);
    gateGroup.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.9, 8), roofMat);
    roof.position.set(0, 2.85, dz);
    gateGroup.add(roof);
  }
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.7, 1.65), stoneMat);
  wall.position.set(0.15, 0.85, 0);
  gateGroup.add(wall);
  const gateCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.48, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.2 }),
  );
  gateCrystal.position.set(-0.1, 2.45, 0);
  gateGroup.add(gateCrystal);
  gateGroup.position.set(6.2, 0, 4.8);
  root.add(gateGroup);

  // 5. Cây cối & đá trang trí quanh viền bản đồ
  const treeSpots = [
    [-7.6, -6.2, 1.1], [-7.8, -1.8, 0.9], [-7.5, 5.8, 1.05],
    [7.6, -6.0, 1.0], [7.8, 0.6, 0.95], [0.5, -6.8, 0.85],
    [-2.5, 6.6, 0.9], [2.4, 6.6, 0.85],
  ];
  for (const [x, z, s] of treeSpots) root.add(makeTree(x, z, s));

  // 6. 8 ô đất xây tháp có thể chạm (raycast)
  const slotMeshes = [];
  const padGeo = new THREE.CylinderGeometry(0.82, 0.9, 0.14, 16);
  const ringGeo = new THREE.RingGeometry(0.72, 0.92, 24);
  for (const sl of SLOTS) {
    const pad = new THREE.Mesh(
      padGeo,
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }),
    );
    pad.position.set(sl.x, 0.07, sl.z);
    pad.userData = { slotId: sl.id };
    root.add(pad);

    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sl.x, 0.16, sl.z);
    ring.userData = { slotId: sl.id };
    root.add(ring);
    slotMeshes.push({ slot: sl, pad, ring });
  }

  // Vòng sáng đánh dấu ô đang chọn + hiển thị tầm bắn tháp
  const rangeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.05, 40),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.2;
  rangeRing.visible = false;
  root.add(rangeRing);

  return {
    root,
    slotMeshes,
    portal,
    gateCrystal,
    rangeRing,
    showRange(x, z, radius) {
      rangeRing.position.set(x, 0.2, z);
      rangeRing.scale.setScalar(Math.max(1, radius));
      rangeRing.visible = true;
    },
    hideRange() {
      rangeRing.visible = false;
    },
  };
}
