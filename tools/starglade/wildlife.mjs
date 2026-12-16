// Chuyển ba linh thú Starglade (art/wildlife/spirits.wld.gz: Fox, Shell, Crown) sang assets/sg/spirits/<tên>.glb có xương + 4 hoạt ảnh.
// Chạy: node tools/starglade/wildlife.mjs <thư mục starglade-astra>
// Định dạng WLD1 (theo bộ giải mã của game): mỗi con = rig (khớp, cha, vị trí gốc, 4 clip nén delta zigzag) + hình (đỉnh dùng chung, chỉ số tương đối).
// Màu: wildTone.rgb bình phương × độ che sáng (a) → COLOR_0. Bỏ ảnh vân bút (pigment/chisel) để nhẹ.
import { readFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { writeGlb } from './glb.mjs';

const SRC = process.argv[2];
if (!SRC) { console.error('Cần đường dẫn tới thư mục starglade-astra'); process.exit(1); }
const OUT = join(process.cwd(), 'assets', 'sg', 'spirits');
mkdirSync(OUT, { recursive: true });

const NAMES = ['Fox', 'Shell', 'Crown'];
const CLIPS = ['Idle', 'Walk', 'Attack', 'Hit']; // 0, 1 lặp; 2, 3 một lần (theo game)
const FPS = 50, KEEP = 2; // lấy 1/2 số khung → 25 khung/giây

const raw = gunzipSync(readFileSync(join(SRC, 'art', 'wildlife', 'spirits.wld.gz')));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const dv = new DataView(ab);
let off = 0;
const u8 = () => dv.getUint8(off++);
const u16 = () => { const v = dv.getUint16(off, true); off += 2; return v; };
const f32 = () => { const v = dv.getFloat32(off, true); off += 4; return v; };
const bytes = (n) => { const b = new Uint8Array(ab, off, n); off += n; return b; };
const words = (n) => { const b = bytes(n * 2), w = new Uint16Array(n); for (let i = 0; i < n; i++) w[i] = b[i] | (b[n + i] << 8); return w; };
const relative = (n) => { const w = words(n); for (let i = 1; i < n; i++) w[i] += w[i - 1]; return w; };

function readRig() {
  const joints = u8(), stride = joints * 10;
  const lens = [u16(), u16(), u16(), u16()];
  const cols = u16();
  const total = lens[0] + lens[1] + lens[2] + lens[3];
  if (joints > 64 || cols > stride || total > 1024) throw new Error('Rig lạ');
  const pb = bytes(joints);
  const parents = new Int8Array(pb.buffer, pb.byteOffset, joints).slice();
  const binds = new Float32Array(joints * 3);
  for (let i = 0; i < binds.length; i++) binds[i] = f32();
  const start = new Uint32Array(stride);
  for (let i = 0; i < stride; i++) start[i] = u16() * total;
  const data = words(cols * total);
  let base = 0;
  const clips = lens.map((len) => {
    const out = new Float32Array(len * stride);
    for (let r = 0; r < stride; r++) {
      const q = r % 10 < 3 ? 1 / 256 : 1 / 16384;
      let acc = 0, d = 0;
      for (let s = 0; s < len; s++) { const e = data[start[r] + base + s]; d += (e >>> 1) ^ -(e & 1); acc += d; out[s * stride + r] = acc * q; }
    }
    base += len;
    return { data: out, frames: len };
  });
  return { joints, parents, binds, clips, stride };
}

function readGeo() {
  const t = u16(), n = u16(), tris = u16();
  const P = words(t * 3), A = bytes(t * 4), B = bytes(t * 4), S = bytes(t * 3), C = bytes(t * 2);
  const L = relative(n), U = bytes(n * 4);
  // Vị trí giữ nguyên số nguyên int16 gốc (đơn vị = 1/64 Starglade), pháp tuyến int8: KHR_mesh_quantization
  const pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4);
  const fin = new Uint8Array(n * 4), uv = new Uint16Array(n * 2), joi = new Uint8Array(n * 4), wei = new Uint8Array(n * 4);
  for (let e = 0; e < n; e++) {
    const r = L[e];
    if (r >= t) throw new Error('Đỉnh lạ');
    for (let k = 0; k < 3; k++) { pos[e * 4 + k] = (P[r + k * t] << 16) >> 16; joi[e * 4 + k] = S[r + k * t]; }
    wei[e * 4] = 255 - C[r] - C[r + t]; wei[e * 4 + 1] = C[r]; wei[e * 4 + 2] = C[r + t];
    const tone = [0, 1, 2, 3].map((k) => A[r + k * t]);
    for (let k = 0; k < 4; k++) fin[e * 4 + k] = B[r + k * t];
    const ao = Math.max(0.2, tone[3] / 255);
    for (let k = 0; k < 3; k++) col[e * 4 + k] = Math.round(((tone[k] / 255) ** 2) * ao * 255);
    col[e * 4 + 3] = 255;
    let v = ((U[e] << 24) >> 24) / 127, y = ((U[e + n] << 24) >> 24) / 127, b = 1 - Math.abs(v) - Math.abs(y);
    if (b < 0) { const o = v; v = (1 - Math.abs(y)) * (v < 0 ? -1 : 1); y = (1 - Math.abs(o)) * (y < 0 ? -1 : 1); }
    const l = Math.hypot(v, y, b) || 1;
    nor[e * 4] = Math.round(v / l * 127); nor[e * 4 + 1] = Math.round(y / l * 127); nor[e * 4 + 2] = Math.round(b / l * 127);
    const sh = fin[e * 4 + 3];
    uv[e * 2] = Math.round(((sh & 3) + U[e + n * 2] / 255) * 65535 / 4);
    uv[e * 2 + 1] = Math.round(((sh >> 2) + U[e + n * 3] / 255) * 65535 / 4);
  }
  const index = relative(tris * 3);
  return { pos, nor, col, joi, wei, index, verts: n };
}

if (String.fromCharCode(...bytes(4)) !== 'WLD1') throw new Error('Không phải WLD1');
const models = NAMES.map(() => ({ rig: readRig(), geo: readGeo() }));
off += 65536 + 32768 + 65536; // ảnh pigment, chisel 256×256 (không dùng)
if (off !== ab.byteLength) throw new Error(`Đọc lệch: ${off} / ${ab.byteLength}`);

models.forEach(({ rig, geo }, mi) => {
  const name = NAMES[mi];
  const { joints, parents, binds, clips, stride } = rig;
  const jl = [];
  for (let j = 0; j < joints; j++) {
    const p = parents[j];
    const t = [binds[j * 3] * 64, binds[j * 3 + 1] * 64, binds[j * 3 + 2] * 64];
    if (p >= 0) for (let k = 0; k < 3; k++) t[k] -= binds[p * 3 + k] * 64;
    jl.push({ name: `${name}_${j}`, parent: p, t, r: [0, 0, 0, 1], s: [1, 1, 1] });
  }
  const inv = new Float32Array(joints * 16);
  for (let j = 0; j < joints; j++) {
    inv.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -binds[j * 3] * 64, -binds[j * 3 + 1] * 64, -binds[j * 3 + 2] * 64, 1], j * 16);
  }
  let minY = Infinity, maxY = -Infinity;
  for (let i = 1; i < geo.pos.length; i += 4) { minY = Math.min(minY, geo.pos[i]); maxY = Math.max(maxY, geo.pos[i]); }
  const animations = clips.map((c, ci) => {
    const frames = [];
    for (let f = 0; f < c.frames; f += KEEP) frames.push(f);
    if (frames[frames.length - 1] !== c.frames - 1) frames.push(c.frames - 1);
    const times = new Float32Array(frames.map((f) => f / FPS));
    const channels = [];
    for (let j = 0; j < joints; j++) {
      const T = new Float32Array(frames.length * 3), R = new Float32Array(frames.length * 4), Sc = new Float32Array(frames.length * 3);
      let prev = null;
      frames.forEach((f, k) => {
        const o = f * stride + j * 10;
        for (let a = 0; a < 3; a++) T[k * 3 + a] = c.data[o + a] * 64;
        let q = [c.data[o + 3], c.data[o + 4], c.data[o + 5], c.data[o + 6]];
        const l = Math.hypot(...q) || 1; q = q.map((x) => x / l);
        if (prev && prev[0] * q[0] + prev[1] * q[1] + prev[2] * q[2] + prev[3] * q[3] < 0) q = q.map((x) => -x); // giữ cùng bán cầu để nội suy mượt
        R.set(q, k * 4); prev = q;
        for (let a = 0; a < 3; a++) Sc[k * 3 + a] = c.data[o + 7 + a];
      });
      channels.push({ joint: j, path: 'translation', times, values: T }, { joint: j, path: 'rotation', times, values: R }, { joint: j, path: 'scale', times, values: Sc });
    }
    return { name: CLIPS[ci], mesh: 0, channels };
  });
  const mesh = {
    name,
    attrs: {
      POSITION: { array: geo.pos, type: 'VEC3', comps: 4 },
      NORMAL: { array: geo.nor, type: 'VEC3', normalized: true, comps: 4 },
      COLOR_0: { array: geo.col, type: 'VEC4', normalized: true },
      JOINTS_0: { array: geo.joi, type: 'VEC4' },
      WEIGHTS_0: { array: geo.wei, type: 'VEC4', normalized: true },
    },
    index: geo.index,
    material: { name: 'sg-spirit', rough: 0.55, metal: 0.1 },
    skin: { joints: jl, inverseBind: inv },
    extras: { height: maxY - minY },
  };
  const kb = Math.round(writeGlb(join(OUT, `${name.toLowerCase()}.glb`), [mesh], { extras: { source: 'Starglade wildlife' }, animations, extensionsUsed: ['KHR_mesh_quantization'] }) / 1024);
  console.log(name.padEnd(6), joints, 'khớp', geo.verts, 'đỉnh', geo.index.length / 3, 'tam giác', 'cao', (maxY - minY).toFixed(2), clips.map((c) => c.frames).join('/'), 'khung', kb, 'KB');
});
