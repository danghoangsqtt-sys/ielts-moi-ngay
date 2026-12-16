// Lữ khách (Pilot) Starglade: nhân vật chibi 3D có xương + 4 hoạt ảnh (Idle, Walk, Run, Attack),
// xuất từ starglade-astra bằng tools/starglade/pilots.mjs → assets/sg/pilots/<id>.glb.
// API giống nhân vật cũ: { obj, play(name, {speed, once, then}), update(dt) } để thay thế trực tiếp.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

// Lữ khách người học mở khoá bằng vàng (vàng chỉ có khi làm xong bài). Sola miễn phí.
export const PILOTS = [
  { id: 'sola', name: 'Sola', title: 'Thương thủ bình minh', price: 0 },
  { id: 'kiri', name: 'Kiri', title: 'Kiếm khách gió', price: 300 },
  { id: 'tavi', name: 'Tavi', title: 'Thợ máy tinh nghịch', price: 300 },
  { id: 'vela', name: 'Vela', title: 'Pháp sư ánh trăng', price: 450 },
  { id: 'luma', name: 'Luma', title: 'Người giữ đèn', price: 450 },
  { id: 'tarn', name: 'Tarn', title: 'Hộ vệ rừng', price: 600 },
  { id: 'brin', name: 'Brin', title: 'Thợ lặn sao', price: 600 },
  { id: 'orro', name: 'Orro', title: 'Cú đêm thông thái', price: 800 },
];
// Dân làng dùng chung bộ nhân vật (không bán)
export const NPC_PILOT = { farmer: 'ossa', nurse: 'eira', ref: 'rook' };
export const pilotById = (id) => PILOTS.find((p) => p.id === id) || PILOTS[0];

// Tên hoạt ảnh cũ → hoạt ảnh Starglade
const ALIAS = { Walking_A: 'Walk', Running_A: 'Run', Work: 'Attack', Cheer: 'Attack', Hit_A: 'Attack', Spellcast: 'Attack' };
const OUTLINE = 0x241931;
const cache = {};
export function loadPilot(id) {
  cache[id] ||= new GLTFLoader().loadAsync(`./assets/sg/pilots/${id}.glb`).then((g) => {
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const old = o.material;
      o.material = new THREE.MeshPhongMaterial({ vertexColors: !!o.geometry.attributes.color, map: old.map || null, shininess: 7, specular: 0x222222, color: new THREE.Color(1.3, 1.3, 1.3), emissive: 0x140f0c });
      if (o.material.map) o.material.map.colorSpace = THREE.SRGBColorSpace;
      o.castShadow = true;
      o.frustumCulled = false;
    });
    const box = new THREE.Box3().setFromObject(g.scene);
    return { scene: g.scene, clips: g.animations, height: box.max.y - box.min.y || 3.2 };
  }).catch((e) => { delete cache[id]; throw e; });
  return cache[id];
}

// Viền nâu tím kiểu "vỏ lộn ngược": nở theo pháp tuyến sau khi tính xương
function outlineOf(sk, w) {
  const m = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      transformed += normalize(objectNormal) * ${w.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'sg-outline-' + w;
  const o = new THREE.SkinnedMesh(sk.geometry, m);
  o.bind(sk.skeleton, sk.bindMatrix);
  o.frustumCulled = false;
  return o;
}

export async function makePilot(id, { height = 2.1, outline = true } = {}) {
  const src = await loadPilot(id);
  const model = skClone(src.scene);
  const s = height / src.height;
  model.scale.setScalar(s);
  if (outline) {
    const sks = [];
    model.traverse((o) => { if (o.isSkinnedMesh) sks.push(o); });
    for (const sk of sks) sk.parent.add(outlineOf(sk, 0.035));
  }
  const obj = new THREE.Group();
  obj.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const c of src.clips) actions[c.name] = mixer.clipAction(c);
  let cur = null;
  let curName = '';
  let onDone = null;
  mixer.addEventListener('finished', () => { const f = onDone; onDone = null; f?.(); });
  return {
    obj,
    id,
    play(name, { speed = 1, once = false, then = null } = {}) {
      const key = actions[name] ? name : ALIAS[name] || 'Idle';
      const a = actions[key];
      if (!a) return;
      a.timeScale = speed * (key === 'Attack' && name === 'Work' ? 1.35 : 1);
      if (curName === name && cur === a && !once) return;
      const loopOnce = once || (key === 'Attack' && name !== 'Work');
      a.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      a.clampWhenFinished = loopOnce;
      a.reset().play();
      if (cur && cur !== a) cur.crossFadeTo(a, 0.18, false);
      cur = a; curName = name;
      onDone = then;
    },
    update(dt) { mixer.update(dt); },
    dispose() { mixer.stopAllAction(); },
  };
}
