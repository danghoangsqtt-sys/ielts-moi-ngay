// Chuyển thư viện cây cỏ, đá, công trình nhỏ của Starglade (art/arbor/district.bin.gz) sang .glb cho three.js.
// Chạy: node tools/starglade/arbor.mjs <thư mục starglade-astra>
// Ra: assets/sg/nature.glb (cỏ, hoa, cây, đá), assets/sg/city.glb (đèn, cột mốc, nhà nhỏ, máy bay), assets/sg/arbor.json (thông số)
// Mỗi lưới cao 1 đơn vị, gốc ở y = 0: app tự nhân theo chiều cao thật (mét).
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { MeshoptDecoder as D } from 'meshoptimizer';
import { writeGlb } from './glb.mjs';

const SRC = process.argv[2];
if (!SRC) { console.error('Cần đường dẫn tới thư mục starglade-astra'); process.exit(1); }
const OUT = join(process.cwd(), 'assets', 'sg');
mkdirSync(OUT, { recursive: true });
await D.ready;

const readBin = (name) => {
  const b = gunzipSync(readFileSync(join(SRC, 'art', 'arbor', name)));
  const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const n = new DataView(ab).getUint32(0, true);
  return { header: JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), ab, start: 4 + n };
};

// Bố trí gốc: lấy cỡ trung vị của từng loại để biết tỉ lệ tương đối giữa các loại
const plots = readBin('plots.bin.gz');
const pv = new DataView(plots.ab);
const medScale = {};
{
  let a = plots.start;
  for (const [k, n] of Object.entries(plots.header.place)) {
    const s = [];
    for (let i = 0; i < n; i++, a += 14) s.push(pv.getUint16(a + 6, true) * 0.0625);
    s.sort((x, y) => x - y);
    medScale[k] = +(s[s.length >> 1] || 0).toFixed(2);
  }
}

const { header, ab, start } = readBin('district.bin.gz');
let a = start;
const take = (k) => { const t = new Uint8Array(ab, a, k); a += k; return t; };
const SKIP = new Set(['EmberSpring', 'TideSpring']); // nền đài phun 28 nghìn tam giác, quá nặng cho điện thoại
const packs = { nature: [], city: [] };
const info = {};
for (const [name, h] of Object.entries(header)) {
  const f = new Uint8Array(h.n * 16); D.decodeVertexBuffer(f, h.n, 16, take(h.v));
  const near = new Uint16Array(h.n1); D.decodeIndexBuffer(new Uint8Array(near.buffer), h.n1, 2, take(h.i));
  const far = new Uint16Array(h.n2); D.decodeIndexBuffer(new Uint8Array(far.buffer), h.n2, 2, take(h.l));
  if (SKIP.has(name)) continue;
  const p = new Int16Array(f.buffer), s8 = new Int8Array(f.buffer);
  const pos = new Float32Array(h.n * 3), nor = new Float32Array(h.n * 3), col = new Uint16Array(h.n * 4), fin = new Uint8Array(h.n * 4);
  for (let e = 0, o = 0; e < h.n; e++, o += 16) {
    let len = 0;
    for (let r = 0; r < 3; r++) {
      pos[e * 3 + r] = p[e * 8 + r] * h.u;
      const nv = s8[o + 6 + r] * 2 / 255; nor[e * 3 + r] = nv; len += nv * nv;
      col[e * 4 + r] = Math.round(((f[o + 9 + r] * 2) / 254) ** 2 * 65535);
    }
    len = Math.sqrt(len) || 1;
    for (let r = 0; r < 3; r++) nor[e * 3 + r] /= len;
    col[e * 4 + 3] = 65535;
    fin[e * 4] = f[o + 12]; fin[e * 4 + 1] = f[o + 13] & 15; fin[e * 4 + 2] = f[o + 13] >> 4; fin[e * 4 + 3] = 0;
  }
  const soft = ['tree', 'lawn', 'sylvan', 'mineral'].includes(h.group);
  const mesh = {
    name,
    attrs: {
      POSITION: { array: pos, type: 'VEC3' },
      NORMAL: { array: nor, type: 'VEC3' },
      COLOR_0: { array: col, type: 'VEC4', normalized: true },
      _FINISH: { array: fin, type: 'VEC4' }, // x: loại bề mặt, y: độ mềm thân 0–15 (gió), z: phụ
    },
    index: near,
    material: soft ? { name: 'sg-soft', rough: 0.84, metal: 0.02, doubleSided: true } : { name: 'sg-hard', rough: 0.56, metal: 0.23 },
    extras: { group: h.group, farIndexCount: h.n2 },
  };
  (h.group === 'city' || h.group === 'air' ? packs.city : packs.nature).push(mesh);
  info[name] = { group: h.group, verts: h.n, tris: h.n1 / 3, scale: medScale[name] ?? null };
}
if (a !== ab.byteLength) throw new Error('Đọc thiếu district.bin');
const sizes = {};
for (const [k, list] of Object.entries(packs)) sizes[k] = writeGlb(join(OUT, `${k}.glb`), list, { extras: { source: 'Starglade arbor' } });
writeFileSync(join(OUT, 'arbor.json'), JSON.stringify({ sizes, pieces: info }, null, 1));
console.log('nature.glb', (sizes.nature / 1024).toFixed(0), 'KB ·', packs.nature.length, 'lưới');
console.log('city.glb', (sizes.city / 1024).toFixed(0), 'KB ·', packs.city.length, 'lưới');
