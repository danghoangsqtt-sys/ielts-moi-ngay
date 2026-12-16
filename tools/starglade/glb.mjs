// Ghi tệp .glb tối giản (glTF 2.0) từ danh sách lưới tĩnh hoặc có xương. Chỉ dùng trong bộ chuyển đổi Starglade (chạy bằng Node).
// mesh: { name, attrs: { POSITION: {array, type:'VEC3', ctype, normalized}, ... }, index?: Uint16Array|Uint32Array,
//         skin?: { joints: [{name, parent, t:[3], r:[4], s:[3]}], inverseBind: Float32Array } }
import { writeFileSync } from 'node:fs';

const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const ctypeOf = (a) => (a instanceof Float32Array ? 5126 : a instanceof Uint16Array ? 5123 : a instanceof Int16Array ? 5122
  : a instanceof Uint8Array ? 5121 : a instanceof Int8Array ? 5120 : a instanceof Uint32Array ? 5125 : 0);
const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export function writeGlb(file, meshes, { generator = 'ielts-moi-ngay/tools/starglade', extras = {}, animations = [] } = {}) {
  const json = { asset: { version: '2.0', generator }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [], extras };
  const chunks = [];
  let off = 0;
  const view = (arr, target) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    const pad = (4 - (off % 4)) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); off += pad; }
    chunks.push(bytes);
    json.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    off += bytes.byteLength;
    return json.bufferViews.length - 1;
  };
  const accessor = (arr, type, { normalized = false, target = 34962, minmax = false } = {}) => {
    const n = N[type];
    const acc = { bufferView: view(arr, target), componentType: ctypeOf(arr), count: arr.length / n, type };
    if (normalized) acc.normalized = true;
    if (minmax) {
      const mn = Array(n).fill(Infinity), mx = Array(n).fill(-Infinity);
      for (let i = 0; i < arr.length; i++) { const k = i % n; if (arr[i] < mn[k]) mn[k] = arr[i]; if (arr[i] > mx[k]) mx[k] = arr[i]; }
      acc.min = mn; acc.max = mx;
    }
    json.accessors.push(acc);
    return json.accessors.length - 1;
  };
  const mat = (name, opts) => {
    json.materials ||= [];
    let i = json.materials.findIndex((m) => m.name === name);
    if (i < 0) { json.materials.push({ name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: opts.metal ?? 0, roughnessFactor: opts.rough ?? 0.8 }, doubleSided: !!opts.doubleSided }); i = json.materials.length - 1; }
    return i;
  };
  for (const m of meshes) {
    const attributes = {};
    for (const [k, a] of Object.entries(m.attrs)) attributes[k] = accessor(a.array, a.type, { normalized: a.normalized, minmax: k === 'POSITION' });
    const prim = { attributes, mode: 4 };
    if (m.index) prim.indices = accessor(m.index, 'SCALAR', { target: 34963 });
    if (m.material) prim.material = mat(m.material.name, m.material);
    json.meshes.push({ name: m.name, primitives: [prim], ...(m.extras ? { extras: m.extras } : {}) });
    const meshIdx = json.meshes.length - 1;
    if (m.skin) {
      const base = json.nodes.length;
      m.skin.joints.forEach((j) => json.nodes.push({ name: j.name, translation: j.t, rotation: j.r, scale: j.s }));
      m.skin.joints.forEach((j, i) => { if (j.parent >= 0) (json.nodes[base + j.parent].children ||= []).push(base + i); });
      json.skins ||= [];
      json.skins.push({ joints: m.skin.joints.map((_, i) => base + i), inverseBindMatrices: accessor(m.skin.inverseBind, 'MAT4', { target: 0 }) });
      const root = { name: m.name, children: m.skin.joints.map((j, i) => (j.parent < 0 ? base + i : -1)).filter((x) => x >= 0) };
      json.nodes.push(root);
      json.nodes.push({ name: m.name + '_mesh', mesh: meshIdx, skin: json.skins.length - 1 });
      root.children.push(json.nodes.length - 1);
      json.scenes[0].nodes.push(json.nodes.length - 2);
      m._jointBase = base;
    } else {
      json.nodes.push({ name: m.name, mesh: meshIdx, ...(m.extras ? { extras: m.extras } : {}) });
      json.scenes[0].nodes.push(json.nodes.length - 1);
    }
  }
  for (const an of animations) {
    // an: { name, mesh (index into meshes), channels: [{ joint, path:'rotation'|'translation'|'scale', times:Float32Array, values:Float32Array }] }
    const base = meshes[an.mesh]._jointBase;
    const out = { name: an.name, samplers: [], channels: [] };
    for (const c of an.channels) {
      const input = accessor(c.times, 'SCALAR', { target: 0, minmax: true });
      const output = accessor(c.values, c.path === 'rotation' ? 'VEC4' : 'VEC3', { target: 0 });
      out.samplers.push({ input, output, interpolation: 'LINEAR' });
      out.channels.push({ sampler: out.samplers.length - 1, target: { node: base + c.joint, path: c.path } });
    }
    (json.animations ||= []).push(out);
  }
  json.bufferViews.forEach((v) => { if (v.target === 0) delete v.target; });
  json.buffers.push({ byteLength: off });
  let js = Buffer.from(JSON.stringify(json));
  if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - (js.length % 4), 0x20)]);
  let bin = Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength)));
  if (bin.length % 4) bin = Buffer.concat([bin, Buffer.alloc(4 - (bin.length % 4))]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  const out = Buffer.concat([head, jh, js, bh, bin]);
  writeFileSync(file, out);
  return out.length;
}

export { CT };
