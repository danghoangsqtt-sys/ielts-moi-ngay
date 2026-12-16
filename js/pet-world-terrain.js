// ============================================================
// PET-WORLD-TERRAIN.JS — Địa hình Thảo Nguyên (v1.88.0): làng phẳng giữa các bậc thang vách đất.
// Thuần JavaScript (không three.js) để dùng chung cho phần dựng cảnh và kiểm thử Node.
// ============================================================
// Vùng phẳng đi lại được; ngoài vùng này đồng cỏ nhấp nhô dần lên thành đồi thấp tới chân trời
export const FLAT = { minX: -45, maxX: 45, minZ: -27, maxZ: 17 };
export function smooth01(t) { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); }
export function meadowNoise(x, z) {
  return 0.5 + 0.25 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.093 - 0.7)
    + 0.15 * Math.sin(x * 0.27 + z * 0.19) + 0.1 * Math.cos(x * 0.05 - z * 0.13 + 2.1);
}
// v1.88.0 (bước 2): ngoài làng là các bậc thang có vách đất, thay cho đồi thoải.
// Bậc k bắt đầu cách mép làng TERRACE_OFF[k] m, cao (k+1)·TERRACE_H m. Mép bậc lượn sóng nhẹ cho tự nhiên.
export const TERRACE_H = 2.2;
export const TERRACE_OFF = [0, 9, 20, 34];
const T_CX = (FLAT.minX + FLAT.maxX) / 2;
const T_CZ = (FLAT.minZ + FLAT.maxZ) / 2;
const T_HX = (FLAT.maxX - FLAT.minX) / 2;
const T_HZ = (FLAT.maxZ - FLAT.minZ) / 2;
// Khoảng cách có dấu tới mép bậc k (dương = ngoài mép = đứng trên bậc)
export function terraceSd(k, x, z) {
  const e = TERRACE_OFF[k];
  const rc = 6 + e * 0.5;
  const qx = Math.abs(x - T_CX) - (T_HX + e - rc);
  const qz = Math.abs(z - T_CZ) - (T_HZ + e - rc);
  const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rc;
  const wob = 1.3 * Math.sin(x * 0.21 + k * 1.7) + 0.8 * Math.cos(z * 0.17 + x * 0.05 + k * 2.3);
  return d + wob;
}
export function terraceLevel(x, z) {
  let n = 0;
  for (let k = 0; k < TERRACE_OFF.length; k++) if (terraceSd(k, x, z) > 0) n = k + 1;
  return n;
}
// Chiều cao mặt đất tại (x, z): 0 trong làng, mặt bậc thang bên ngoài
export function meadowHeight(x, z) {
  return terraceLevel(x, z) * TERRACE_H;
}
// Đường mép bậc k (đa giác kín, toạ độ thế giới x/z), dò theo tia từ tâm làng
export function terraceOutline(k, N = 240) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const dx = Math.cos(a); const dz = Math.sin(a);
    let lo = 0; let hi = 160;
    for (let it = 0; it < 22; it++) {
      const mid = (lo + hi) / 2;
      if (terraceSd(k, T_CX + dx * mid, T_CZ + dz * mid) > 0) hi = mid; else lo = mid;
    }
    pts.push([T_CX + dx * hi, T_CZ + dz * hi]);
  }
  return pts;
}

// ============================================================
// v3.15.0: MỞ RỘNG PHÍA BẮC — leo bậc thang qua 4 tầng vách đất lên cao nguyên sinh tự động
// (núi, đỉnh, sông, suối, bậc thang đá; dùng makeHighlands của Thế giới 3D với trục xoay u = −z, v = x).
// ============================================================
import { makeHighlands } from './w3d/terrain.js';

export const NORTH = Object.freeze({ minX: -42, maxX: 42, minZ: -116, maxZ: -22 });
export const TOP = TERRACE_OFF.length * TERRACE_H; // mặt bậc cao nhất (8,8 m)
const STEP_RUN = 3.36;
const STAIR_COLS = [0, -22, 22];
// Mép bậc k dọc cột x, dò về phía bắc
function edgeZ(k, x) {
  let lo = 0; let hi = 80;
  for (let it = 0; it < 24; it++) { const mid = (lo + hi) / 2; if (terraceSd(k, x, -20 - mid) > 0) hi = mid; else lo = mid; }
  return -20 - hi;
}
// Cầu thang qua vách: mỗi cột x, mỗi bậc k một đoạn từ z0 (thấp, phía nam) tới z1 = mép (cao)
export const TERRACE_STAIRS = Object.freeze(STAIR_COLS.flatMap((x) => TERRACE_OFF.map((_, k) => {
  const z1 = edgeZ(k, x);
  return Object.freeze({ x, k, z0: z1 + STEP_RUN, z1, w: 1.3, h0: k * TERRACE_H, h1: (k + 1) * TERRACE_H });
})));
export function terraceStairAt(x, z) {
  for (const s of TERRACE_STAIRS) if (Math.abs(x - s.x) < s.w && z <= s.z0 + 0.15 && z >= s.z1 - 0.35) return s;
  return null;
}

let NH = null; // cao nguyên phía bắc (theo hạt giống)
export function northHighlands(seed) {
  if (!NH || NH.seed !== seed) {
    NH = makeHighlands(seed >>> 0, { inner: 66, outer: 114, minZ: -40, maxZ: 40, sides: [1], peaksPerSide: 3, peakH: [7, 11], avoidZ: [0] });
  }
  return NH;
}
export const northHL = () => NH;
const inHL = (z) => NH && -z > NH.area.inner - 0.5;

// Độ cao chân nhân vật: làng 0, mặt bậc thang, trên cầu thang nội suy theo bậc, cao nguyên = 8,8 + địa hình
export function walkHeight(x, z) {
  const st = terraceStairAt(x, z);
  if (st) {
    const t = Math.min(1, Math.max(0, (st.z0 - z) / (st.z0 - st.z1)));
    return st.h0 + Math.round(t * 8) / 8 * (st.h1 - st.h0);
  }
  const base = meadowHeight(x, z);
  if (base >= TOP && inHL(z)) return TOP + NH.walkH(-z, x);
  return base;
}
// Đi từ (x0,z0) sang (x1,z1) được không: vách đất chỉ qua bằng cầu thang, cao nguyên theo dốc và sông
export function canWalk(x0, z0, x1, z1) {
  if (terraceStairAt(x1, z1) || terraceStairAt(x0, z0)) {
    return Math.abs(walkHeight(x1, z1) - walkHeight(x0, z0)) < 0.9;
  }
  const l0 = meadowHeight(x0, z0); const l1 = meadowHeight(x1, z1);
  if (l0 !== l1) return false; // mép vách
  if (l1 >= TOP && NH && (inHL(z1) || inHL(z0))) return NH.canStep(-z0, x0, -z1, x1);
  return true;
}
