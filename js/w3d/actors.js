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
// Quái xương KayKit Skeletons (CC0), chung bộ xương nên dùng được mọi hoạt ảnh
export const SKELS = {
  skel_minion: { file: 'skel_minion', name: 'Lính Xương', keep: [] },
  skel_warrior: { file: 'skel_warrior', name: 'Chiến Binh Xương', keep: [] },
  skel_rogue: { file: 'skel_rogue', name: 'Cung Thủ Xương', keep: [] },
  skel_mage: { file: 'skel_mage', name: 'Pháp Sư Xương', keep: [] },
};
const WEAPONS = new Set(['1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', '1H_Sword', '2H_Sword',
  '1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug', 'Spellbook', 'Spellbook_open', '1H_Wand', '2H_Staff',
  'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Throwable']);

const loader = new GLTFLoader();
const cache = {};
let CLIPS = null;
let CREAT = null; // sinh vật tự dựng (creatures.glb)
let MOBX = null;  // hoạt ảnh + vũ khí riêng của quái (mobanims.glb, mobarms.glb)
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

// Nạp thêm quái: gọi sau loadActors (cần CLIPS, ARMS). ids: khoá trong CLASSES/SKELS cần dùng
export async function loadMobs(ids) {
  const jobs = [];
  if (!MOBX) {
    MOBX = Promise.all([
      loader.loadAsync(BASE + 'mobanims.glb').then((g) => { for (const a of g.animations) CLIPS[a.name] = a; }),
      loader.loadAsync(BASE + 'mobarms.glb').then((g) => { g.scene.children.forEach((o) => { ARMS[o.name] = o; }); }),
    ]);
  }
  jobs.push(MOBX);
  if (!CREAT) jobs.push(loader.loadAsync(BASE + 'creatures.glb').then((g) => { CREAT = {}; g.scene.children.forEach((o) => { CREAT[o.name] = o; }); }));
  for (const id of new Set(ids)) {
    const c = CLASSES[id] || SKELS[id]; if (!c) continue;
    if (!cache[c.file]) jobs.push(loader.loadAsync(BASE + c.file + '.glb').then((g) => { cache[c.file] = g.scene; }));
  }
  await Promise.all(jobs);
}

// Bản xám của tấm màu (atlas) để tô lại từng phần áo theo bậc nhân vật, giữ được vùng sáng tối
const grayMaps = new Map();
function grayOf(map) {
  if (!map?.image) return map;
  let g = grayMaps.get(map); if (g) return g;
  const im = map.image, c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = Math.min(255, 80 + (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) * 0.8); a[i] = a[i + 1] = a[i + 2] = v; }
  x.putImageData(d, 0, 0);
  g = new THREE.CanvasTexture(c);
  for (const k of ['colorSpace', 'flipY', 'wrapS', 'wrapT', 'magFilter', 'minFilter']) g[k] = map[k];
  g.needsUpdate = true; grayMaps.set(map, g); return g;
}

// Tô tóc: lấy màu tấm atlas ở đỉnh đầu làm "màu tóc", đỉnh nào cùng màu thì nhân màu tóc mới (màu đỉnh)
const pixCache = new Map();
function pixels(map) {
  let p = pixCache.get(map); if (p) return p;
  const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  p = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data, flipY: map.flipY };
  pixCache.set(map, p); return p;
}
function dyeHair(mesh, color) {
  const map = mesh.material.map; if (!map?.image) return;
  const g = mesh.geometry = mesh.geometry.clone(); // không đụng hình học dùng chung với NPC
  const pos = g.attributes.position, uv = g.attributes.uv; if (!uv) return;
  const P = pixels(map);
  const at = (i) => {
    const u = ((uv.getX(i) % 1) + 1) % 1, v = ((uv.getY(i) % 1) + 1) % 1;
    const px = Math.min(P.w - 1, Math.floor(u * P.w)), py = Math.min(P.h - 1, Math.floor((P.flipY ? 1 - v : v) * P.h));
    const k = (py * P.w + px) * 4; return [P.d[k], P.d[k + 1], P.d[k + 2]];
  };
  let top = 0; for (let i = 1; i < pos.count; i++) if (pos.getY(i) > pos.getY(top)) top = i;
  const hair = at(top), tgt = new THREE.Color(color);
  // nhân với ~màu đích / màu tóc cũ để ra đúng màu đích
  const mul = [tgt.r * 255 / Math.max(30, hair[0]), tgt.g * 255 / Math.max(30, hair[1]), tgt.b * 255 / Math.max(30, hair[2])];
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = at(i), same = Math.abs(c[0] - hair[0]) + Math.abs(c[1] - hair[1]) + Math.abs(c[2] - hair[2]) < 70;
    col.set(same ? mul : [1, 1, 1], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh.material.vertexColors = true;
}

// Tạo 1 nhân vật: { obj, play(name, opts), update(dt), setTint(k) }
// tint: nhân màu (yêu tinh xanh, ogre xám), ghost: trong suốt + phát sáng nhẹ
// look: { hide: [phần ẩn], parts: { Body: màu, Arm, Leg, Cape, ... }, glow: { phần: màu phát sáng } } (dáng theo bậc)
export function makeActor(classId, { height = 2.1, keep, tint = null, ghost = false, glow = null, look = null } = {}) {
  const cls = CLASSES[classId] || SKELS[classId] || CLASSES.knight;
  const obj = skClone(cache[cls.file]);
  const show = new Set(keep || cls.keep);
  const mats = [];
  const G = new THREE.Color(glow || '#000000');
  obj.traverse((o) => {
    if (WEAPONS.has(o.name)) o.visible = show.has(o.name);
    if (o.isMesh) {
      o.frustumCulled = false; // xương làm lệch khung bao, tránh nhấp nháy
      o.castShadow = true;
      const old = o.material;
      if (look?.hide?.some((h) => o.name.includes(h))) o.visible = false;
      const part = look && !o.name.includes('Head') && Object.keys(look.parts || {}).find((k) => o.name.includes(k));
      const em = look && Object.keys(look.glow || {}).find((k) => o.name.includes(k));
      o.material = new THREE.MeshLambertMaterial({ map: part ? grayOf(old.map) : old.map, color: part ? look.parts[part] : tint || '#ffffff', transparent: ghost, opacity: ghost ? 0.62 : 1 });
      o.material.userData.em = em ? new THREE.Color(look.glow[em]).multiplyScalar(look.shine || 0.4) : null;
      if (o.material.userData.em) { o.material.emissive.copy(o.material.userData.em); if (part) o.material.emissiveMap = o.material.map; } // phát sáng theo vân giáp, không phủ phẳng
      if (look?.hair && o.name.endsWith('_Head')) dyeHair(o, look.hair);
      mats.push(o.material);
    }
  });
  // Ghép đầu từ mẫu khác (cùng bộ xương KayKit): Hiệp sĩ mang mặt cậu bé như tranh 2D
  const srcFile = look?.headFrom && CLASSES[look.headFrom]?.file;
  if (srcFile && cache[srcFile]) {
    let own = null, src = null;
    obj.traverse((o) => { if (o.isSkinnedMesh && o.name.endsWith('_Head')) own = o; });
    cache[srcFile].traverse((o) => { if (o.isSkinnedMesh && o.name.endsWith('_Head')) src = o; });
    if (own && src) {
      const bones = src.skeleton.bones.map((b) => obj.getObjectByName(b.name));
      if (bones.every(Boolean)) {
        const h = new THREE.SkinnedMesh(src.geometry, new THREE.MeshLambertMaterial({ map: src.material.map }));
        h.name = src.name; h.frustumCulled = false; h.castShadow = true;
        own.parent.add(h);
        h.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses.map((m) => m.clone())), src.bindMatrix.clone());
        own.visible = false; mats.push(h.material);
        if (look.hair) dyeHair(h, look.hair);
      }
    }
  }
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
        o.frustumCulled = false; o.castShadow = true;
        o.material = new THREE.MeshLambertMaterial({ map: o.material.map, color: '#ffffff', emissive: glow || '#000000', emissiveIntensity: glow ? 0.35 + Math.min(plus, 10) * 0.03 : 0 });
      });
      bone.add(m); attached.push(m);
    };
    put(r, slotR, rarR, plusR);
    put(l, slotL, rarL, 0);
  }

  return {
    obj: root, cls, setGear,
    // vị trí tay cầm vũ khí trong thế giới (cho hiệu ứng lấp lánh của đồ hiếm)
    hand(out, side = 'r') { const b = side === 'r' ? slotR : slotL; return b ? b.getWorldPosition(out) : root.getWorldPosition(out).setY(1.2); },
    play,
    get anim() { return curName; },
    busy() { return cur && cur.loop === THREE.LoopOnce && cur.isRunning(); },
    update(dt) { mixer.update(dt); },
    setTint(k) {
      const p = look?.glow ? 0.7 + 0.3 * Math.sin(performance.now() / 420) : 1; // giáp phát sáng nhịp nhàng
      for (const m of mats) { const b = m.userData.em || G, q = m.userData.em ? p : 1; m.emissive.setRGB(b.r * q + k * 0.9, b.g * q + k * 0.25, b.b * q + k * 0.2); }
    },
  };
}

// ---------- Sinh vật dựng bằng Blender: hoạt ảnh bằng code trên các nút cánh/càng/chân ----------
const DUR = { attack: 0.55, hit: 0.42, die: 0.9, spawn: 0.7, taunt: 0.9 };
export function makeCreature(kind, { height = 1, tint = null } = {}) {
  const tc = tint ? new THREE.Color(tint) : null;
  const src = CREAT?.[kind]; if (!src) return null;
  const obj = src.clone(true);
  const mats = [];
  const parts = {};
  obj.traverse((o) => {
    parts[o.name] = o;
    if (o.isMesh) { o.material = new THREE.MeshLambertMaterial({ color: tc ? o.material.color.clone().lerp(tc, 0.7) : o.material.color.clone() }); o.castShadow = true; mats.push(o.material); }
  });
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj);
  const s = height / Math.max(0.01, bb.max.y - bb.min.y);
  obj.scale.setScalar(s);
  const root = new THREE.Group(); root.add(obj);
  const P = (n) => parts[`${kind}_${n}`];
  const legs = Object.keys(parts).filter((n) => n.startsWith(`${kind}_leg`)).map((n) => parts[n]);
  const body = P('body');
  const rest = new Map([...Object.values(parts)].map((o) => [o, { p: o.position.clone(), r: o.rotation.clone() }]));
  let state = 'idle', st = 0, t = Math.random() * 10, once = false, cb = null, speed = 1;
  function play(name, { once: o = false, then = null, speed: sp = 1 } = {}) {
    const n = { Idle: 'idle', Walk: 'walk' }[name] || name;
    if (n === state && !o) { speed = sp; return; }
    state = n; st = 0; once = o; cb = then; speed = sp;
  }
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, x), 3);
  function update(dt) {
    t += dt * speed; st += dt;
    const d = DUR[state];
    if (once && d && st >= d && state !== 'die') { const c = cb; cb = null; once = false; state = 'idle'; st = 0; if (c) c(); }
    for (const [o, r] of rest) { o.position.copy(r.p); o.rotation.copy(r.r); }
    obj.scale.setScalar(s); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0);
    const k = d ? Math.min(1, st / d) : 0, pulse = Math.sin(k * Math.PI);
    const walk = state === 'walk';
    if (kind === 'slime') {
      const hop = walk ? Math.abs(Math.sin(t * 7)) : 0;
      let sy = 1 + Math.sin(t * 4) * 0.06 - (walk ? (1 - hop) * 0.18 : 0), sx = 1 / Math.sqrt(sy);
      if (state === 'attack') { sy = 1 + pulse * 0.35; sx = 1 - pulse * 0.15; body.position.z += pulse * 0.45; }
      if (state === 'hit') { sy = 1 - pulse * 0.4; sx = 1 + pulse * 0.3; }
      body.scale.set(sx, sy, sx); body.position.y += hop * 0.28;
    } else if (kind === 'bat') {
      const f = Math.sin(t * (state === 'attack' ? 22 : 13));
      P('wingL').rotation.z = -f * 0.75; P('wingR').rotation.z = f * 0.75;
      const bob = Math.sin(t * 3) * 0.08;
      for (const n of ['body', 'wingL', 'wingR']) P(n).position.y += bob;
      if (state === 'attack') obj.position.z += pulse * 0.6 , obj.position.y -= pulse * 0.25;
    } else if (kind === 'crab') {
      const snap = state === 'attack' ? Math.sin(st * 26) * 0.5 : Math.sin(t * 2.2) * 0.12;
      P('clawL').rotation.x = -0.2 + snap; P('clawR').rotation.x = -0.2 - snap * 0.8;
      legs.forEach((l, i) => { l.rotation.z += Math.sin(t * (walk ? 14 : 3) + i * 1.7) * (walk ? 0.22 : 0.04) * (i < 3 ? 1 : -1); });
      if (state === 'attack') obj.position.z += pulse * 0.35;
    } else if (kind === 'spider') {
      legs.forEach((l, i) => {
        const ph = t * (walk ? 11 : 2.5) + (i % 2) * Math.PI + (i >= 4 ? Math.PI / 2 : 0);
        l.rotation.y += Math.sin(ph) * (walk ? 0.28 : 0.05);
        l.rotation.z += Math.max(0, Math.cos(ph)) * (walk ? 0.18 : 0.02) * (i < 4 ? -1 : 1);
      });
      body.position.y += Math.sin(t * 2) * 0.02;
      if (state === 'attack') { [0, 4].forEach((i) => { legs[i] && (legs[i].rotation.x -= pulse * 0.9); }); obj.position.z += pulse * 0.4; }
    }
    if (state === 'hit') { obj.position.z -= pulse * 0.15; obj.rotation.x = -pulse * 0.2; }
    if (state === 'taunt') obj.position.y += Math.abs(Math.sin(st * 10)) * 0.25;
    if (state === 'die') { const e = ease(st / DUR.die); obj.rotation.z = e * 1.4; obj.scale.setScalar(s * (1 - e * 0.92)); }
    if (state === 'spawn') obj.scale.setScalar(s * (0.2 + 0.8 * ease(st / DUR.spawn)));
  }
  return {
    obj: root, play, update, top: bb.max.y * s,
    get anim() { return state; },
    busy() { return once && state !== 'idle' && state !== 'walk'; },
    setTint(k) { for (const m of mats) m.emissive.setRGB(k * 0.9, k * 0.25, k * 0.2); },
    setGear() {},
  };
}
