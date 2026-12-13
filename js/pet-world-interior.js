// v1.84.0: Vào trong nhà ở Thảo Nguyên — mỗi ngôi nhà có 1 phòng riêng kiểu "nhà búp bê"
// (sàn gỗ, 3 bức tường, mặt trước mở về phía camera). Phòng dựng ở một khu riêng xa làng (INTERIOR_ORIGIN),
// vào/ra bằng màn mờ. Đồ đạc dựng bằng khối low-poly, không dùng hình có bản quyền.
import * as THREE from '../vendor/three/three.module.min.js';

export const INTERIOR_ORIGIN = Object.freeze({ x: 0, z: 170 });
export const ROOM_HW = 5.2; // nửa chiều ngang phòng
export const ROOM_HD = 3.8; // nửa chiều sâu phòng

// Cửa nhà ngoài làng: tọa độ & bán kính khớp với placeKit trong pet-world-art.js
// (Kho = FARM_FIELD + (1, -7.4); Chuồng ngủ = RANCH_PEN + (-8.2, 0.4) — ghi số trực tiếp để mô-đun chạy được trong Node test)
export const HOUSES = Object.freeze([
  { id: 'home', x: -20.5, z: 9.4, r: 2.5, room: 'home', name: '🏠 Nhà của bạn' },
  { id: 'library', x: 14.5, z: -1.2, r: 2.5, room: 'library', name: '📚 Thư viện làng' },
  { id: 'inn', x: -14.8, z: 12.2, r: 2.3, room: 'inn', name: '🛏️ Nhà nghỉ' },
  { id: 'barn', x: 32, z: -3.2, r: 2.5, room: 'barn', name: '🧺 Kho nông trại' },
  { id: 'shed', x: -38.2, z: 4.6, r: 2.3, room: 'shed', name: '🐷 Chuồng ngủ heo' },
]);

// Đồ đạc có thể tương tác trong từng phòng (tọa độ tương đối tâm phòng, z âm = sát tường sau)
// act: tên hành động do pet-world.js xử lý — sleep · read · bag · cook · seeds · ranch
export const ROOMS = Object.freeze({
  home: {
    name: '🏠 Nhà của bạn', wall: 0xf3e6cf, floor: '#b98a5a', rug: 0xd9805f,
    items: [
      { kind: 'bed', x: -3.4, z: -2.2, act: 'sleep', ic: '🛏️', label: 'Ngủ', hint: 'Ngủ một giấc · đổi ngày ↔ đêm' },
      { kind: 'shelf', x: 1.2, z: -3.3, act: 'read', ic: '📖', label: 'Đọc sách', hint: 'Giá sách · trả lời 3 câu từ vựng để Linh Thú nhận EXP' },
      { kind: 'chest', x: 3.9, z: -2.6, act: 'bag', ic: '🎒', label: 'Rương', hint: 'Rương đồ · xem hạt giống & nông sản' },
      { kind: 'table', x: -0.6, z: 0.2 },
      { kind: 'plant', x: 4.3, z: 0.8 },
    ],
  },
  library: {
    name: '📚 Thư viện làng', wall: 0xe9edf3, floor: '#8c6a4a', rug: 0x4f6fb0,
    items: [
      { kind: 'shelf', x: -3.2, z: -3.3, act: 'read', ic: '📖', label: 'Đọc sách', hint: 'Kệ sách lớn · trả lời 3 câu từ vựng để Linh Thú nhận EXP' },
      { kind: 'shelf', x: 0, z: -3.3 },
      { kind: 'shelf', x: 3.2, z: -3.3, act: 'read', ic: '📖', label: 'Đọc sách', hint: 'Kệ sách lớn · trả lời 3 câu từ vựng để Linh Thú nhận EXP' },
      { kind: 'table', x: -1.6, z: 0.3 },
      { kind: 'table', x: 1.8, z: 0.3 },
      { kind: 'plant', x: -4.5, z: 1.2 },
    ],
  },
  inn: {
    name: '🛏️ Nhà nghỉ', wall: 0xf6e7e1, floor: '#a87650', rug: 0x7aa36b,
    items: [
      { kind: 'bed', x: -3.4, z: -2.2, act: 'sleep', ic: '🛏️', label: 'Ngủ', hint: 'Giường êm · đổi ngày ↔ đêm' },
      { kind: 'bed', x: 3.4, z: -2.2 },
      { kind: 'table', x: 0, z: -0.4 },
      { kind: 'plant', x: 0, z: -3.2 },
    ],
  },
  barn: {
    name: '🧺 Kho nông trại', wall: 0xead2ae, floor: '#9a7448', rug: 0xc9a227,
    items: [
      { kind: 'crates', x: -3.4, z: -2.6, act: 'seeds', ic: '🌱', label: 'Hạt giống', hint: 'Kho hạt · chọn hạt để gieo' },
      { kind: 'stove', x: 3.4, z: -2.8, act: 'cook', ic: '🍳', label: 'Nấu ăn', hint: 'Bếp lò · nấu nông sản thành đồ ăn Linh Thú' },
      { kind: 'hay', x: 0.2, z: -2.8 },
      { kind: 'table', x: 0, z: 0.6 },
    ],
  },
  shed: {
    name: '🐷 Chuồng ngủ heo', wall: 0xd9c19a, floor: '#8a6a44', rug: 0xc9a227,
    items: [
      { kind: 'hay', x: -2.6, z: -2.4, act: 'ranch', ic: '🐷', label: 'Đàn heo', hint: 'Ổ rơm · xem đàn heo trong chuồng' },
      { kind: 'hay', x: 2.4, z: -2.6 },
      { kind: 'crates', x: 4.0, z: 0.4 },
    ],
  },
});

export function houseAt(x, z) {
  for (const h of HOUSES) if (Math.hypot(x - h.x, z - h.z) < h.r + 1.5) return h;
  return null;
}

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const box = (w, h, d, mat, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

function plankTex(hex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = hex; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const y = r * 32;
    g.fillStyle = `rgba(0,0,0,${0.05 + (r % 3) * 0.03})`;
    g.fillRect(0, y, 256, 32);
    g.fillStyle = 'rgba(60,35,15,0.45)';
    g.fillRect(0, y, 256, 2);
    const off = (r * 97) % 256;
    g.fillRect(off, y, 2, 32);
    g.fillRect((off + 128) % 256, y, 2, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2.2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function furniture(kind) {
  const g = new THREE.Group();
  const wood = lam(0x8b5a2b);
  const woodL = lam(0xb07a45);
  if (kind === 'bed') {
    g.add(box(1.8, 0.45, 2.6, wood, 0, 0.22, 0));
    g.add(box(1.7, 0.22, 2.4, lam(0xf8fafc), 0, 0.55, 0.05));
    g.add(box(1.72, 0.12, 1.5, lam(0x6d8fd6), 0, 0.7, 0.45));
    g.add(box(1.1, 0.2, 0.5, lam(0xffffff), 0, 0.75, -0.85));
    g.add(box(1.8, 1.0, 0.16, wood, 0, 0.6, -1.3));
  } else if (kind === 'shelf') {
    // Khung kệ rỗng (tấm sau + 2 vách + nóc) để thấy sách bên trong
    g.add(box(2.2, 2.6, 0.08, wood, 0, 1.3, -0.26));
    g.add(box(0.1, 2.6, 0.6, wood, -1.05, 1.3, 0));
    g.add(box(0.1, 2.6, 0.6, wood, 1.05, 1.3, 0));
    g.add(box(2.2, 0.1, 0.6, wood, 0, 2.6, 0));
    const colors = [0xd94f4f, 0x3f7fd9, 0xe0b040, 0x4fa36b, 0x8a5bd1, 0xe07a3f];
    for (let r = 0; r < 3; r++) {
      g.add(box(2.0, 0.06, 0.5, woodL, 0, 0.45 + r * 0.75, 0.04));
      for (let i = 0; i < 7; i++) {
        const h = 0.42 + ((i * 7 + r * 3) % 5) * 0.05;
        g.add(box(0.22, h, 0.38, lam(colors[(i + r * 2) % colors.length]), -0.8 + i * 0.27, 0.48 + r * 0.75 + h / 2, 0.06));
      }
    }
  } else if (kind === 'chest') {
    g.add(box(1.3, 0.75, 0.8, woodL, 0, 0.38, 0));
    g.add(box(1.34, 0.16, 0.84, wood, 0, 0.8, 0));
    g.add(box(0.2, 0.22, 0.06, lam(0xf2c14e), 0, 0.6, 0.42));
  } else if (kind === 'table') {
    g.add(box(1.7, 0.1, 1.1, woodL, 0, 0.78, 0));
    for (const [lx, lz] of [[-0.72, -0.44], [0.72, -0.44], [-0.72, 0.44], [0.72, 0.44]]) g.add(box(0.1, 0.76, 0.1, wood, lx, 0.38, lz));
    g.add(box(0.5, 0.06, 0.5, lam(0xf8fafc), 0.2, 0.86, 0.05));
    for (const sx of [-1.25, 1.25]) {
      g.add(box(0.55, 0.08, 0.55, woodL, sx, 0.46, 0));
      g.add(box(0.08, 0.6, 0.55, wood, sx + Math.sign(sx) * 0.24, 0.75, 0));
    }
  } else if (kind === 'plant') {
    g.add(box(0.5, 0.5, 0.5, lam(0xc2703d), 0, 0.25, 0));
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), lam(0x3f9a4a, { flatShading: true }));
    leaf.position.y = 0.95; leaf.castShadow = true;
    g.add(leaf);
  } else if (kind === 'crates') {
    g.add(box(1.0, 0.9, 1.0, woodL, -0.55, 0.45, 0));
    g.add(box(0.9, 0.8, 0.9, wood, 0.5, 0.4, 0.1));
    g.add(box(0.8, 0.7, 0.8, woodL, -0.3, 1.25, 0.05));
    g.add(box(0.5, 0.35, 0.5, lam(0xe07a3f), 0.55, 0.98, 0.1));
  } else if (kind === 'stove') {
    g.add(box(1.6, 1.0, 1.0, lam(0x6b7280), 0, 0.5, 0));
    g.add(box(1.7, 0.1, 1.1, lam(0x374151), 0, 1.05, 0));
    g.add(box(0.7, 0.4, 0.06, lam(0xf97316, { emissive: 0xf97316, emissiveIntensity: 0.6 }), 0, 0.45, 0.52));
    g.add(box(0.3, 1.6, 0.3, lam(0x4b5563), 0.5, 1.9, -0.25));
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.35, 10), lam(0x1f2937));
    pot.position.set(-0.3, 1.28, 0); pot.castShadow = true;
    g.add(pot);
  } else if (kind === 'hay') {
    const hay = lam(0xe6c35c, { flatShading: true });
    g.add(box(1.6, 0.7, 1.1, hay, 0, 0.35, 0));
    g.add(box(1.2, 0.5, 0.9, hay, 0.15, 0.95, -0.05));
  }
  return g;
}

// Dựng phòng tại INTERIOR_ORIGIN. Trả về { group, obstacles, spots, bounds, entry, exit, dispose }
export function buildRoom(scene, roomId) {
  const def = ROOMS[roomId] || ROOMS.home;
  const O = INTERIOR_ORIGIN;
  const group = new THREE.Group();
  group.position.set(O.x, 0, O.z);

  // Nền ngoài phòng (để phòng không lơ lửng giữa trời) + sàn gỗ + thảm
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), lam(0x3c6e3a));
  yard.rotation.x = -Math.PI / 2; yard.position.y = -0.02; yard.receiveShadow = true;
  group.add(yard);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_HW * 2 + 0.6, 0.2, ROOM_HD * 2 + 0.6), new THREE.MeshLambertMaterial({ map: plankTex(def.floor) }));
  floor.position.y = 0.0; floor.receiveShadow = true;
  group.add(floor);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 2.8), lam(def.rug));
  rug.position.set(0, 0.115, 0.4); rug.receiveShadow = true;
  group.add(rug);

  // 3 bức tường + chân tường gỗ + cửa sổ phát sáng nhẹ
  const wallMat = lam(def.wall);
  const trim = lam(0x8b5a2b);
  const H = 3.2;
  group.add(box(ROOM_HW * 2 + 0.6, H, 0.3, wallMat, 0, H / 2, -ROOM_HD - 0.15));
  group.add(box(0.3, H, ROOM_HD * 2 + 0.6, wallMat, -ROOM_HW - 0.15, H / 2, 0));
  group.add(box(0.3, H, ROOM_HD * 2 + 0.6, wallMat, ROOM_HW + 0.15, H / 2, 0));
  group.add(box(ROOM_HW * 2 + 0.6, 0.3, 0.34, trim, 0, 0.25, -ROOM_HD - 0.12));
  group.add(box(0.34, 0.3, ROOM_HD * 2 + 0.6, trim, -ROOM_HW - 0.12, 0.25, 0));
  group.add(box(0.34, 0.3, ROOM_HD * 2 + 0.6, trim, ROOM_HW + 0.12, 0.25, 0));
  group.add(box(ROOM_HW * 2 + 0.8, 0.22, 0.4, trim, 0, H + 0.1, -ROOM_HD - 0.15));
  const glass = lam(0xbfe3ff, { emissive: 0x9fd3ff, emissiveIntensity: 0.45 });
  for (const wx of [-2.4, 2.4]) {
    group.add(box(1.4, 1.1, 0.06, glass, wx, 2.0, -ROOM_HD + 0.02));
    group.add(box(1.6, 0.12, 0.14, trim, wx, 1.4, -ROOM_HD + 0.04));
  }
  // Thảm chùi chân ở cửa ra (mép trước, giữa phòng)
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.8), lam(0x9a3b2f));
  mat.position.set(0, 0.12, ROOM_HD - 0.2);
  group.add(mat);

  const obstacles = [];
  const spots = [];
  for (const it of def.items) {
    const f = furniture(it.kind);
    f.position.set(it.x, 0.1, it.z);
    group.add(f);
    const r = { bed: 1.25, shelf: 1.0, chest: 0.7, table: 1.0, plant: 0.45, crates: 0.9, stove: 0.9, hay: 0.85 }[it.kind] || 0.8;
    obstacles.push({ x: O.x + it.x, z: O.z + it.z, r });
    if (it.act) spots.push({ ...it, x: O.x + it.x, z: O.z + it.z, r: r + 1.1 });
  }
  // Ánh đèn ấm trong phòng
  const lamp = new THREE.PointLight(0xffd9a0, 1.4, 14, 1.6);
  lamp.position.set(0, 2.9, -0.5);
  group.add(lamp);

  scene.add(group);
  return {
    def,
    group,
    obstacles,
    spots,
    bounds: { minX: O.x - ROOM_HW + 0.45, maxX: O.x + ROOM_HW - 0.45, minZ: O.z - ROOM_HD + 0.45, maxZ: O.z + ROOM_HD + 0.2 },
    entry: { x: O.x, z: O.z + ROOM_HD - 0.9 },
    exit: { x: O.x, z: O.z + ROOM_HD - 0.2, r: 1.2 },
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
    },
  };
}
