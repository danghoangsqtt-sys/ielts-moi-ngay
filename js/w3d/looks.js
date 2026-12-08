// Dáng nhân vật 3D theo bậc: luôn là Hiệp sĩ KayKit full giáp sắt (đội mũ giáp),
// giáp đổi màu và hiệu ứng theo bậc (TIERS trong balance.js).
// parts: màu từng phần giáp (Helmet, Body, Arm, Leg, Cape); glow: phần phát sáng và màu;
// shine: độ sáng của glow (mặc định 0.4); wings: màu cánh; aura: màu hào quang hạt sáng quanh người.
import * as THREE from 'three';

export const TIER_LOOK = [
  // 0 Tân binh: giáp sắt mộc, áo choàng vải thô
  { parts: { Helmet: '#7c7f86', Body: '#7c7f86', Arm: '#6f6a62', Leg: '#5e5a54', Cape: '#7a6a58' } },
  // 1 Học việc từ vựng: thép sáng, áo choàng đỏ
  { parts: { Helmet: '#d4d9e1', Body: '#d4d9e1', Arm: '#c4cad3', Leg: '#3d4b7a', Cape: '#c8352c' } },
  // 2 Cận vệ ngữ pháp: giáp đồng thau, rune xanh mờ
  { parts: { Helmet: '#b8834a', Body: '#b8834a', Arm: '#a8763f', Leg: '#8a6034', Cape: '#5a3a24' }, glow: { Helmet: '#3d8fe0' }, shine: 0.3 },
  // 3 Kỹ sư ngôn ngữ: thép xanh mòng két, rune xanh sáng
  { parts: { Helmet: '#5f9aa3', Body: '#4f8890', Arm: '#b08a4a', Leg: '#3e5458', Cape: '#25525a' }, glow: { Body: '#35b6e8', Cape: '#35b6e8' } },
  // 4 Hiệp sĩ từ điển: giáp bạc viền vàng, áo choàng xanh hoàng gia
  { parts: { Helmet: '#e8ebf0', Body: '#e4e7ec', Arm: '#e4e7ec', Leg: '#d2d6dd', Cape: '#2f52b0' }, glow: { Helmet: '#d9b03a', Body: '#d9b03a' } },
  // 5 Xạ thủ cú pháp: giáp ngọc lục bảo
  { parts: { Helmet: '#3f9a62', Body: '#3a8a58', Arm: '#4a7a3a', Leg: '#2f5a3a', Cape: '#1f5a30' }, glow: { Body: '#6aff9a' }, aura: '#7dffb0' },
  // 6 Pháp sư hùng biện: giáp lam ngọc, hào quang tím
  { parts: { Helmet: '#4a5ab8', Body: '#3a4aa0', Arm: '#a2abbd', Leg: '#2d3168', Cape: '#252e5c' }, glow: { Helmet: '#a08cff', Body: '#a08cff', Cape: '#d9b03a' }, aura: '#a08cff' },
  // 7 Kiếm thánh đa ngữ: giáp đen đỏ, lửa đỏ
  { parts: { Helmet: '#3a2626', Body: '#2e2222', Arm: '#4f2c2c', Leg: '#2a2020', Cape: '#c0282c' }, glow: { Helmet: '#ff3a1a', Arm: '#ff3a1a' }, shine: 0.5, aura: '#ff6a3c' },
  // 8 Đại hiền giả: giáp trắng vàng, cánh trang sách
  { parts: { Helmet: '#ffffff', Body: '#ffffff', Arm: '#f6ecd0', Leg: '#f4f0e6', Cape: '#fbf5e6' }, glow: { Helmet: '#fff0b0', Arm: '#e8bf4a' }, wings: '#fff4da' },
  // 9 Đại hiền giả thức tỉnh: như trên, phát sáng mạnh hơn, hào quang vàng
  { parts: { Helmet: '#ffffff', Body: '#ffffff', Arm: '#f6e2a8', Leg: '#f4f0e6', Cape: '#fbf5e6' }, glow: { Helmet: '#fff0b0', Body: '#fff6d8', Arm: '#ffcf4a' }, shine: 0.55, wings: '#fff0c8', aura: '#ffd76a' },
  // 10 Thần ngôn ngữ: giáp đen vàng, áo choàng sao, cánh vàng
  { parts: { Helmet: '#d8a93a', Body: '#1e1c22', Arm: '#d8a93a', Leg: '#1e1c22', Cape: '#202d62' }, glow: { Helmet: '#ffcc55', Arm: '#ffcc55', Cape: '#6a7cff' }, shine: 0.6, wings: '#ffd76a', aura: '#ffd76a' },
];
for (const l of TIER_LOOK) l.cls = 'knight';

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
