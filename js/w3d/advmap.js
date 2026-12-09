// Vị trí cố định của phần Phiêu lưu (hòm, nguyên liệu, chỗ bắc cầu, vườn bí mật, cửa hang). Dùng chung cho
// scenery.js (để cây, cỏ không mọc đè lên) và adventure.js (để đặt đồ vật).
// Vườn Đá Bí Mật: góc tây bờ bắc con suối, bị phế tích và tường đá vây kín; chỉ vào được bằng cầu ván tự ghép.
export const GARDEN = { x0: -17, x1: -13.5, z0: -46.2, z1: -42.7 };
export const CROSS = { x: -15.2, z0: -43.2, z1: -38.8 }; // chỗ bắc cầu qua suối (suối ở z -42.7..-39.3)
export const SIGN = { x: -13.0, z: -37.4 };
export const CAVE_IN = { x: -14.2, z: -50 };
export const CHESTS = [
  { id: 'm1', x: -13.5, z: -16.5 }, { id: 'm2', x: 14.2, z: -27.5 }, { id: 'f1', x: -14, z: -58.5 },
  { id: 'f2', x: 5.5, z: -47.5 }, { id: 'isle', x: -15.6, z: -45.0, big: true }, { id: 'cave', x: 0, z: -1006.2, big: true, hard: true },
  { id: 'oc1', x: -14.2, z: -79.5 }, { id: 'oc2', x: 13.6, z: -68.5 }, { id: 'dt1', x: -13.8, z: -97.5, big: true, hard: true },
];
export const PICKS = [
  { id: 'w1', mat: 'wood', x: -11, z: -23.5 }, { id: 'w2', mat: 'wood', x: -15, z: -34 }, { id: 'w3', mat: 'wood', x: -7.5, z: -50.5 },
  { id: 'w4', mat: 'wood', x: 4.5, z: -58 }, { id: 'w5', mat: 'wood', x: 9.5, z: -45.5 },
  { id: 'r1', mat: 'rope', x: 10, z: -17.5 }, { id: 'r2', mat: 'rope', x: 15, z: -36 }, { id: 'r3', mat: 'rope', x: -13, z: -55.5 }, { id: 'r4', mat: 'rope', x: -2, z: -30 },
];
// Cây, cỏ không mọc trong vườn, ở hai đầu cầu và quanh các điểm trên
export function advBlocked(x, z, r = 0) {
  if (x < GARDEN.x1 + 0.8 + r && z > GARDEN.z0 - 0.9 - r && z < GARDEN.z1 + r) return true;
  if (Math.abs(x - CROSS.x) < 1.8 + r && z > CROSS.z0 - 1 - r && z < CROSS.z1 + 1.6 + r) return true;
  const spots = [SIGN, { x: CAVE_IN.x - 1, z: CAVE_IN.z }, ...CHESTS.filter((c) => c.z > -900), ...PICKS];
  return spots.some((p) => Math.hypot(x - p.x, z - p.z) < 1.6 + r);
}
