// Nhân vật 3D có xương + hoạt ảnh: KayKit Adventurers (CC0, Kay Lousberg), đóng gói bằng Blender
// (tools/blender/build_chars_glb.py). Mỗi nhân vật 1 tệp lưới, hoạt ảnh dùng chung trong anims.glb vì cùng bộ xương.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const BASE = './assets/w3d/';
// Lớp nhân vật: tệp, vũ khí cầm tay (tên nút trong mô hình), kiểu ra đòn
export const CLASSES = {
  knight: { file: 'knight', name: 'Hiệp sĩ', keep: ['1H_Sword', 'Round_Shield'], style: 'melee' },
  barbarian: { file: 'barbarian', name: 'Chiến binh', keep: ['1H_Axe', 'Barbarian_Round_Shield'], style: 'melee' },
  mage: { file: 'mage', name: 'Pháp sư', keep: ['2H_Staff'], style: 'magic' },
  rogue: { file: 'rogue', name: 'Lãng khách', keep: ['Knife', 'Knife_Offhand'], style: 'melee' },
  rogue_hooded: { file: 'rogue_hooded', name: 'Thích khách', keep: ['Knife', 'Knife_Offhand'], style: 'melee' },
};
const WEAPONS = new Set(['1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', '1H_Sword', '2H_Sword',
  '1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug', 'Spellbook', 'Spellbook_open', '1H_Wand', '2H_Staff',
  'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Throwable']);

const loader = new GLTFLoader();
const cache = {};
let CLIPS = null;
let ARMS = null; // vũ khí/khiên rời (weapons.glb), gắn vào xương tay

export async function loadActors(classIds) {
  const jobs = [];
  if (!ARMS) jobs.push(loader.loadAsync(BASE + 'weapons.glb').then((g) => { ARMS = {}; g.scene.children.forEach((o) => { ARMS[o.name] = o; }); }));
  if (!CLIPS) jobs.push(loader.loadAsync(BASE + 'anims.glb').then((g) => { CLIPS = Object.fromEntries(g.animations.map((a) => [a.name, a])); }));
  for (const id of new Set(classIds)) {
    const f = CLASSES[id].file;
    if (!cache[f]) jobs.push(loader.loadAsync(BASE + f + '.glb').then((g) => { cache[f] = g.scene; }));
  }
  await Promise.all(jobs);
}

// Tạo 1 nhân vật: { obj, play(name, opts), update(dt), setTint(k) }
export function makeActor(classId, { height = 2.1, keep } = {}) {
  const cls = CLASSES[classId] || CLASSES.knight;
  const obj = skClone(cache[cls.file]);
  const show = new Set(keep || cls.keep);
  const mats = [];
  obj.traverse((o) => {
    if (WEAPONS.has(o.name)) o.visible = show.has(o.name);
    if (o.isMesh) {
      o.frustumCulled = false; // xương làm lệch khung bao, tránh nhấp nháy
      const old = o.material;
      o.material = new THREE.MeshLambertMaterial({ map: old.map, color: '#ffffff' });
      mats.push(o.material);
    }
  });
  // chuẩn hoá chiều cao
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj, true);
  const s = height / Math.max(0.01, bb.max.y - bb.min.y);
  const root = new THREE.Group();
  obj.scale.setScalar(s);
  root.add(obj);

  const mixer = new THREE.AnimationMixer(obj);
  let cur = null, curName = '', onceCb = null;
  mixer.addEventListener('finished', (e) => {
    if (e.action !== cur) return;
    const cb = onceCb; onceCb = null;
    if (cb) cb();
  });
  function play(name, { once = false, fade = 0.15, speed = 1, hold = false, then = null } = {}) {
    const clip = CLIPS?.[name]; if (!clip) return;
    if (name === curName && !once) { cur.timeScale = speed; return; }
    const a = mixer.clipAction(clip);
    a.reset(); a.timeScale = speed;
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once && hold;
    a.setEffectiveWeight(1).play();
    if (cur && cur !== a) cur.crossFadeTo(a, fade, false);
    cur = a; curName = name; onceCb = then;
  }
  // Trang bị: ẩn vũ khí có sẵn trong mô hình, gắn món đang mặc vào xương handslot (r: tay phải, l: tay trái)
  // GLTFLoader bỏ dấu chấm trong tên nút: handslot.r -> handslotr
  const slotR = obj.getObjectByName('handslotr') || obj.getObjectByName('handslot.r'), slotL = obj.getObjectByName('handslotl') || obj.getObjectByName('handslot.l');
  let attached = [];
  const RAR_GLOW = [null, null, '#2a6f9e', '#7b4fa0', '#d9730d'];
  function setGear({ r = null, l = null, rarR = 0, rarL = 0, plusR = 0 } = {}) {
    if (!ARMS) return;
    obj.traverse((o) => { if (WEAPONS.has(o.name)) o.visible = false; });
    for (const a of attached) a.parent?.remove(a);
    attached = [];
    const put = (model, bone, rar, plus) => {
      if (!model || !bone || !ARMS[model]) return;
      const m = ARMS[model].clone(true);
      m.position.set(0, 0, 0); m.quaternion.identity();
      const glow = RAR_GLOW[rar] || (plus >= 7 ? '#2a6f9e' : null);
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.frustumCulled = false;
        o.material = new THREE.MeshLambertMaterial({ map: o.material.map, color: '#ffffff', emissive: glow || '#000000', emissiveIntensity: glow ? 0.35 + Math.min(plus, 10) * 0.03 : 0 });
      });
      bone.add(m); attached.push(m);
    };
    put(r, slotR, rarR, plusR);
    put(l, slotL, rarL, 0);
  }

  return {
    obj: root, cls, setGear,
    play,
    get anim() { return curName; },
    busy() { return cur && cur.loop === THREE.LoopOnce && cur.isRunning(); },
    update(dt) { mixer.update(dt); },
    setTint(k) { for (const m of mats) m.emissive.setRGB(k * 0.9, k * 0.25, k * 0.2); },
  };
}
