// Cao nguyên sinh tự động hai bên đường chính Thế giới 3D (v3.13.0)
// Mỗi người học có hạt giống riêng (rpg.worldSeed) nên núi, sông, bậc thang khác nhau nhưng cố định giữa các lần chơi.
// Dùng chung cho Thảo Nguyên (pet-world) qua makeHighlands với vùng khác.
//   h(x, z)        độ cao mặt đất (đã khoét lòng sông, đã đắp bậc thang)
//   walkH(x, z)    độ cao chân nhân vật (trên bậc thang, trên cầu đá)
//   water(x, z)    có phải nước sâu không (không đi qua được)
//   canStep(a, b)  đi từ a sang b được không (dốc quá thì không, trừ khi đang trên bậc thang)
//   peaks, rivers, stairs, crossings  để dựng hình và đặt đồ

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mulberry = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Nhiễu giá trị 2D có hạt giống + fbm
function valueNoise(seed) {
  const R = mulberry(seed), P = new Uint8Array(512), V = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; V[i] = R(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const f = (t) => t * t * (3 - 2 * t);
  const n = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const a = V[P[(xi & 255) + P[zi & 255]]], b = V[P[((xi + 1) & 255) + P[zi & 255]]];
    const c = V[P[(xi & 255) + P[(zi + 1) & 255]]], d = V[P[((xi + 1) & 255) + P[(zi + 1) & 255]]];
    const u = f(xf), v = f(zf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, z, oct = 4) => { let s = 0, amp = 0.5, fr = 1, norm = 0; for (let o = 0; o < oct; o++) { s += n(x * fr, z * fr) * amp; norm += amp; amp *= 0.5; fr *= 2.03; } return s / norm; };
}

const PEAK_NAMES = ['Đỉnh Mây Trắng', 'Đỉnh Gió Bấc', 'Đỉnh Ánh Sao', 'Đỉnh Sương Mai', 'Đỉnh Chim Ưng', 'Đỉnh Tuyết Bạc', 'Đỉnh Bình Minh', 'Đỉnh Hoàng Hôn'];

/**
 * @param {number} seed
 * @param {{inner:number, outer:number, minZ:number, maxZ:number, peaksPerSide?:number, peakH?:[number,number], avoidZ?:number[], sides?:number[]}} area
 */
export function makeHighlands(seed, area) {
  const { inner, outer, minZ, maxZ, peaksPerSide = 2, peakH = [9, 14], avoidZ = [], sides = [-1, 1] } = area;
  const R = mulberry(seed ^ 0x5a17);
  const fbm = valueNoise(seed);
  const span = maxZ - minZ;

  // Đỉnh núi: chia đều theo chiều dài, tránh các dải z cấm (suối, tường thành)
  const peaks = [];
  const names = PEAK_NAMES.slice();
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  for (const side of sides) for (let i = 0; i < peaksPerSide; i++) {
    let z = minZ + span * ((i + 0.5) / peaksPerSide) + (R() - 0.5) * span * 0.18 / peaksPerSide;
    for (let k = 0; k < 6 && avoidZ.some((a) => Math.abs(a - z) < 9); k++) z += 6;
    z = Math.min(maxZ - 10, Math.max(minZ + 10, z));
    const x = side * (inner + (outer - inner) * (0.62 + R() * 0.16));
    peaks.push({ side, x, z, h: peakH[0] + R() * (peakH[1] - peakH[0]), r: 6.5 + R() * 2.5, name: names[peaks.length % names.length] });
  }

  // Sông: chảy dọc theo cao nguyên, uốn khúc, nằm giữa đường chính và chân núi
  const rivers = sides.map((side) => {
    const base = inner + (outer - inner) * (0.22 + R() * 0.08), amp = 1.6 + R() * 1.6, f = 0.05 + R() * 0.04, ph = R() * 6;
    return { side, at: (z) => side * (base + amp * Math.sin(z * f + ph) + (fbm(z * 0.05, side * 7) - 0.5) * 2), half: 1.5 };
  });
  const riverOf = (side) => rivers.find((r) => r.side === side);

  // Bậc thang: từ mép đường chính đi chéo lên đỉnh, có cầu đá chỗ vượt sông
  const stairs = peaks.map((p) => {
    const z0 = p.z + (R() < 0.5 ? -1 : 1) * (3 + R() * 3);
    const ax = p.side * (inner + 0.6), bx = p.x - p.side * 1.6;
    return { peak: p, ax, az: z0, bx, bz: p.z, w: 1.15 };
  });

  const ww = (x, z) => sstep(inner, inner + 3.5, Math.abs(x)) * sstep(minZ - 0.5, minZ + 5, z) * sstep(maxZ + 0.5, maxZ - 5, z);

  // Độ cao thô (chưa tính bậc thang)
  const rawH = (x, z) => {
    const w = ww(x, z);
    if (w <= 0) return 0;
    const ax = Math.abs(x);
    let h = (0.6 + fbm(x * 0.07, z * 0.07) * 3.4 + (ax - inner) * 0.1) * w;
    for (const p of peaks) {
      if (Math.sign(x) !== p.side) continue;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > p.r * 2.4) continue;
      const k = Math.exp(-(d * d) / (p.r * p.r));
      const ridge = 1 - Math.abs(fbm(x * 0.18 + 9, z * 0.18) * 2 - 1);
      h += p.h * k * (0.82 + 0.3 * ridge);
      if (d < 2.4) h = Math.max(h, p.h * 0.97); // đỉnh bằng để đứng ngắm cảnh
    }
    h += 0.3 * Math.max(0, ax - outer) ** 2; // vách núi ngoài biên
    // khoét lòng sông
    const rv = riverOf(Math.sign(x) || 1);
    if (rv) {
      const dr = Math.abs(x - rv.at(z));
      const bed = 0.05 + 0.25 * w;
      h = h + (bed - h) * sstep(rv.half + 3.2, rv.half - 0.2, dr) * w;
    }
    return h;
  };

  // Độ cao bậc thang tại tham số t ∈ [0,1] (lượng tử hoá thành bậc 0,32)
  const STEP = 0.32;
  for (const s of stairs) {
    const n = 40, hs = [];
    for (let i = 0; i <= n; i++) { const t = i / n; hs.push(rawH(s.ax + (s.bx - s.ax) * t, s.az + (s.bz - s.az) * t)); }
    for (let i = 1; i <= n; i++) hs[i] = Math.max(hs[i], hs[i - 1]); // chỉ đi lên
    s.top = hs[n];
    s.len = Math.hypot(s.bx - s.ax, s.bz - s.az);
    s.hAt = (t) => { const f = Math.min(n, Math.max(0, t * n)), i = Math.floor(f), j = Math.min(n, i + 1); const v = hs[i] + (hs[j] - hs[i]) * (f - i); return Math.round(v / STEP) * STEP; };
  }
  // Toạ độ trên bậc thang: { s, t, d } nếu (x,z) nằm trong dải bậc thang
  const onStair = (x, z) => {
    for (const s of stairs) {
      const vx = s.bx - s.ax, vz = s.bz - s.az, L2 = vx * vx + vz * vz;
      const t = ((x - s.ax) * vx + (z - s.az) * vz) / L2;
      if (t < -0.02 || t > 1.02) continue;
      const d = Math.abs((x - s.ax) * vz - (z - s.az) * vx) / Math.sqrt(L2);
      if (d < s.w) return { s, t: Math.min(1, Math.max(0, t)), d };
    }
    return null;
  };

  // Chỗ vượt sông: cầu đá ở bậc thang + 2 bãi đá kê chân mỗi sông
  const crossings = [];
  for (const s of stairs) {
    const rv = riverOf(s.peak.side);
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t;
      if (Math.abs(x - rv.at(z)) < 0.3) { crossings.push({ x, z, r: 2.4, kind: 'bridge', y: s.hAt(t) }); break; }
    }
  }
  for (const rv of rivers) for (let k = 0; k < 2; k++) {
    let z = minZ + span * (0.3 + k * 0.4) + (R() - 0.5) * 8;
    while (avoidZ.some((a) => Math.abs(a - z) < 4)) z += 4;
    crossings.push({ x: rv.at(z), z, r: 2.2, kind: 'stones', y: 0.3 });
  }
  const crossingAt = (x, z) => crossings.find((c) => Math.abs(z - c.z) < 0.95 && Math.abs(x - c.x) < c.r);

  const h = (x, z) => {
    const st = onStair(x, z);
    const raw = rawH(x, z);
    if (!st) return raw;
    const k = sstep(st.s.w, st.s.w * 0.55, st.d);
    return raw + (st.s.hAt(st.t) - 0.04 - raw) * k;
  };
  const water = (x, z) => {
    if (ww(x, z) <= 0.05) return false;
    const rv = riverOf(Math.sign(x) || 1);
    if (!rv || Math.abs(x - rv.at(z)) > rv.half) return false;
    if (onStair(x, z) || crossingAt(x, z)) return false;
    return true;
  };
  const riverY = (z) => 0.05 + 0.25 + 0.28; // mặt nước (lòng sông + 0,28)
  const walkH = (x, z) => {
    const st = onStair(x, z);
    if (st && st.d < st.s.w * 0.8) return st.s.hAt(st.t);
    const c = crossingAt(x, z);
    if (c) return Math.max(rawH(x, z), c.kind === 'bridge' ? c.y : riverY(z) + 0.05);
    return h(x, z);
  };
  const canStep = (x0, z0, x1, z1) => {
    if (water(x1, z1)) return false;
    if (onStair(x1, z1)) return true;
    const d = Math.hypot(x1 - x0, z1 - z0);
    if (d < 1e-5) return true;
    const rise = walkH(x1, z1) - walkH(x0, z0);
    return rise / d < 1.05; // dốc lên quá thì không leo được (đi xuống thì được)
  };
  const peakAt = (x, z) => peaks.find((p) => Math.hypot(x - p.x, z - p.z) < 3.2) || null;

  return { seed, area, peaks, rivers, stairs, crossings, h, rawH, walkH, water, canStep, onStair, peakAt, riverY, wing: ww, fbm };
}
