// Dáng nhân vật 3D theo bậc, bám theo tranh 2D trong img/hero (TIERS trong balance.js).
// cls: mẫu KayKit; hide: phần ẩn (mũ, nón); parts: màu áo/tay/chân/áo choàng; glow: phần phát sáng nhẹ;
// wings: màu cánh (bậc Hiền giả trở lên); aura: màu hào quang hạt sáng quanh người.
import * as THREE from 'three';

const HAIR = '#2a3142'; // tóc đen ánh xanh như tranh 2D
export const TIER_LOOK = [
  // 0 Tân binh: hoodie xám, quần jean
  { cls: 'rogue', hide: ['Cape'], parts: { Body: '#b4b8be', Arm: '#b4b8be', Leg: '#56719c' } },
  // 1 Học việc từ vựng: áo khoác xanh than, khăn đỏ
  { cls: 'rogue', parts: { Body: '#3d4b7a', Arm: '#3d4b7a', Leg: '#56719c', Cape: '#d8382c' } },
  // 2 Cận vệ ngữ pháp: giáp da nâu, rune xanh
  { cls: 'rogue', parts: { Body: '#9a6236', Arm: '#86532e', Leg: '#634129', Cape: '#80502c' }, glow: { Body: '#3d8fe0' } },
  // 3 Kỹ sư ngôn ngữ: áo dài xanh mòng két, găng đồng
  { cls: 'rogue', parts: { Body: '#2f6870', Arm: '#a07a40', Leg: '#3c3c40', Cape: '#25525a' }, glow: { Cape: '#35b6e8' } },
  // 4 Hiệp sĩ từ điển: giáp bạc, áo choàng xanh dương
  { cls: 'knight', hide: ['Helmet'], parts: { Body: '#e4e7ec', Arm: '#e4e7ec', Leg: '#d2d6dd', Cape: '#2f52b0' }, glow: { Body: '#d9b03a' } },
  // 5 Xạ thủ cú pháp: áo choàng xanh rừng
  { cls: 'rogue_hooded', parts: { Body: '#4f8040', Arm: '#704d30', Leg: '#5c4231', Cape: '#2f6d36' } },
  // 6 Pháp sư hùng biện: áo pháp sư xanh đêm thêu vàng
  { cls: 'mage', hide: ['Hat'], parts: { Body: '#2d376c', Arm: '#a2abbd', Leg: '#2d3148', Cape: '#252e5c' }, glow: { Cape: '#d9b03a' }, aura: '#a08cff' },
  // 7 Kiếm thánh đa ngữ: giáp đen đỏ, khăn đỏ, lửa chữ
  { cls: 'knight', hide: ['Helmet'], parts: { Body: '#45302f', Arm: '#4f2c2c', Leg: '#352828', Cape: '#c0282c' }, glow: { Body: '#ff4a2a' }, aura: '#ff6a3c' },
  // 8 Đại hiền giả: giáp trắng vàng, cánh trang sách
  { cls: 'knight', hide: ['Helmet'], parts: { Body: '#fbf1d6', Arm: '#f4e6c0', Leg: '#f2e7cb', Cape: '#fbf5e6' }, glow: { Body: '#e8bf4a' }, wings: '#fff4da' },
  // 9 Đại hiền giả thức tỉnh: như trên, thêm hào quang vàng
  { cls: 'knight', hide: ['Helmet'], parts: { Body: '#fbf1d6', Arm: '#f4e6c0', Leg: '#f2e7cb', Cape: '#fbf5e6' }, glow: { Body: '#ffcf4a' }, wings: '#fff0c8', aura: '#ffd76a' },
  // 10 Thần ngôn ngữ: giáp đen vàng, áo choàng sao, cánh vàng
  { cls: 'knight', hide: ['Helmet'], parts: { Body: '#6a5632', Arm: '#7a6236', Leg: '#54452a', Cape: '#202d62' }, glow: { Body: '#ffcc55', Cape: '#6a7cff' }, wings: '#ffd76a', aura: '#ffd76a' },
];

// mọi bậc đều tóc đen (trừ bậc đội mũ trùm che tóc)
// Hiệp sĩ gốc có râu, mặt già: mượn đầu Lãng khách cho giống cậu bé trong tranh
for (const l of TIER_LOOK) { if (l.cls !== 'rogue_hooded') l.hair = HAIR; if (l.cls === 'knight') l.headFrom = 'rogue'; }

export const lookOf = (tierIdx) => TIER_LOOK[Math.max(0, Math.min(TIER_LOOK.length - 1, tierIdx | 0))];

// Cánh làm từ các "trang sách" xoè ra sau lưng; gắn vào gốc nhân vật, tự vỗ nhẹ
export function makeWings(color, height = 2.15) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.35), side: THREE.DoubleSide });
  const leaf = new THREE.PlaneGeometry(0.2, 0.95).translate(0, 0.47, 0);
  const halves = [];
  for (const side of [-1, 1]) {
    const h = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(leaf, mat);
      m.position.set(side * (0.1 + i * 0.13), -0.05 * i, 0);
      m.rotation.z = side * -(0.35 + i * 0.24);
      m.scale.y = 1 - i * 0.12;
      h.add(m);
    }
    h.position.x = side * 0.08;
    h.userData.side = side;
    g.add(h); halves.push(h);
  }
  g.position.set(0, height * 0.6, -0.26);
  g.scale.setScalar(height / 2.15);
  let t = 0;
  g.userData.update = (dt, moving) => {
    t += dt * (moving ? 5 : 2.2);
    for (const h of halves) h.rotation.y = h.userData.side * (0.35 + Math.sin(t) * (moving ? 0.22 : 0.1));
  };
  return g;
}
