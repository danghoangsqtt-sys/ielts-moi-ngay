// Chuyển công trình Starglade (art/arcana/court.arc.gz: Pylon, Relay, Core của hai phe Tide, Ember) sang assets/sg/court.glb.
// Chạy: node tools/starglade/arcana.mjs <thư mục starglade-astra>
// Chỉ lấy dáng nguyên vẹn (khung 0): hoạt ảnh vỡ 234 khung không dùng. Mỗi lưới cao 1 đơn vị, gốc ở chân, tâm ở giữa.
// Màu lấy từ ảnh "enamel" (webp) của từng phe, giữ nguyên ảnh gốc.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { MeshoptDecoder as D } from 'meshoptimizer';
import { writeGlb } from './glb.mjs';

const SRC = process.argv[2];
if (!SRC) { console.error('Cần đường dẫn tới thư mục starglade-astra'); process.exit(1); }
await D.ready;

const buf = gunzipSync(readFileSync(join(SRC, 'art', 'arcana', 'court.arc.gz')));
const n = 4 + buf.readUInt32LE(0);
const h = JSON.parse(buf.subarray(4, n).toString('utf8'));
if (h.version !== 1 && h.version !== 2) throw new Error('Arcana lạ: version ' + h.version);
const v2 = h.version === 2;
const part = ([o, len]) => new Uint8Array(buf.buffer, buf.byteOffset + n + o, len);
const dec = (bytes, count, size, src, tri = false, oct = false) => {
  const out = new Uint8Array(bytes);
  D.decodeGltfBuffer(out, count, size, part(src), tri ? 'TRIANGLES' : 'ATTRIBUTES', oct ? 'OCTAHEDRAL' : 'NONE');
  return out.buffer;
};

// Ảnh enamel (màu) của từng phe: maps[0] = Tide, maps[1] = Ember
const images = h.maps.map(([enamel]) => ({ mime: 'image/webp', bytes: part(enamel).slice() }));

const meshes = [];
for (const f of h.forms) {
  const c = f.count;
  const p16 = new Int16Array(dec(c * 8, c, 8, f.blocks[0]));
  const n8 = new Int8Array(dec(c * 4, c, 4, f.blocks[1], false, v2));
  const uv16 = new Uint16Array(dec(c * 4, c, 4, f.blocks[2]));
  const idx = new Uint16Array(dec(f.indices * 2, f.indices, 2, f.tri, true));
  const ps = v2 ? 32767 / 4095 : 1;
  const us = 65535 / (v2 ? 4095 : 16383);
  const pos = new Float32Array(c * 3), nor = new Float32Array(c * 3), uv = new Float32Array(c * 2);
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < c; i++) {
    for (let r = 0; r < 3; r++) pos[i * 3 + r] = Math.round(p16[i * 4 + r] * ps) / 32767;
    minY = Math.min(minY, pos[i * 3 + 1]); maxY = Math.max(maxY, pos[i * 3 + 1]);
    let l = 0;
    for (let r = 0; r < 3; r++) { const v = Math.max(-1, n8[i * 4 + r] / 127); nor[i * 3 + r] = v; l += v * v; }
    l = Math.sqrt(l) || 1;
    for (let r = 0; r < 3; r++) nor[i * 3 + r] /= l;
    uv[i * 2] = Math.min(65535, Math.round(uv16[i * 2] * us)) / 65535;
    uv[i * 2 + 1] = Math.min(65535, Math.round(uv16[i * 2 + 1] * us)) / 65535;
  }
  // Đưa chân xuống y = 0, cao 1 đơn vị (app nhân theo chiều cao thật)
  const H = maxY - minY || 1;
  for (let i = 0; i < c; i++) {
    pos[i * 3] /= H; pos[i * 3 + 2] /= H;
    pos[i * 3 + 1] = (pos[i * 3 + 1] - minY) / H;
  }
  // Lượng tử hoá (KHR_mesh_quantization): vị trí int16, pháp tuyến int8, uv uint16, đều chuẩn hoá. Khung 4 ô để căn lề 4 byte.
  const qp = new Int16Array(c * 4), qn = new Int8Array(c * 4), qu = new Uint16Array(c * 2);
  for (let i = 0; i < c; i++) {
    for (let r = 0; r < 3; r++) { qp[i * 4 + r] = Math.round(Math.max(-1, Math.min(1, pos[i * 3 + r])) * 32767); qn[i * 4 + r] = Math.round(nor[i * 3 + r] * 127); }
    qu[i * 2] = Math.round(uv[i * 2] * 65535); qu[i * 2 + 1] = Math.round(uv[i * 2 + 1] * 65535);
  }
  const ember = f.name.startsWith('ember');
  meshes.push({
    name: f.name,
    attrs: {
      POSITION: { array: qp, type: 'VEC3', normalized: true, comps: 4 },
      NORMAL: { array: qn, type: 'VEC3', normalized: true, comps: 4 },
      TEXCOORD_0: { array: qu, type: 'VEC2', normalized: true },
    },
    index: idx,
    material: { name: ember ? 'sg-ember' : 'sg-tide', rough: 0.62, metal: 0.18, texture: ember ? 1 : 0 },
    extras: { verts: c, tris: f.indices / 3, srcHeight: H },
  });
  console.log(f.name.padEnd(12), c, 'đỉnh', f.indices / 3, 'tam giác');
}
const kb = writeGlb(join(process.cwd(), 'assets', 'sg', 'court.glb'), meshes, { extras: { source: 'Starglade arcana court' }, images, extensionsUsed: ['KHR_mesh_quantization'] });
console.log('court.glb', Math.round(kb / 1024), 'KB');
