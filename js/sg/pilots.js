// Lữ khách (Pilot) Starglade: nhân vật chibi 3D có xương + 4 hoạt ảnh (Idle, Walk, Run, Attack),
// xuất từ starglade-astra bằng tools/starglade/pilots.mjs → assets/sg/pilots/<id>.glb.
// API giống nhân vật cũ: { obj, play(name, {speed, once, then}), update(dt) } để thay thế trực tiếp.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { attachFaceShader } from './pilot-face.js';

// v3.18.0: Lữ khách mở khoá theo cấp bậc IELTS của người học (tier = chỉ số TIERS trong balance.js).
// Lữ khách đã mua bằng vàng ở bản cũ (meta.rpg.pilots) vẫn giữ nguyên. Sola có sẵn.
export const PILOTS = [
  { id: 'sola', name: 'Sola', title: 'Thương thủ bình minh', tier: 0 },
  { id: 'kiri', name: 'Kiri', title: 'Trinh sát bão', tier: 1 },
  { id: 'tavi', name: 'Tavi', title: 'Kỹ sư công thành', tier: 2 },
  { id: 'vela', name: 'Vela', title: 'Thợ dệt nhật thực', tier: 3 },
  { id: 'luma', name: 'Luma', title: 'Y nhẫn giả', tier: 4 },
  { id: 'tarn', name: 'Tarn', title: 'Người chạy rừng tuyết tùng', tier: 5 },
  { id: 'brin', name: 'Brin', title: 'Thợ lặn trục vớt', tier: 6 },
  { id: 'orro', name: 'Orro', title: 'Người giữ chuông', tier: 7 },
];
// Đã mở khoá: đủ bậc, hoặc đã mua ở bản cũ
export const pilotOpen = (p, rankTier = 0, owned = []) => p.id === 'sola' || (rankTier || 0) >= p.tier || owned.includes(p.id);
// Dân làng dùng chung bộ nhân vật (không bán)
export const NPC_PILOT = { farmer: 'ossa', nurse: 'eira', ref: 'rook' };
export const pilotById = (id) => PILOTS.find((p) => p.id === id) || PILOTS[0];

// Tên hoạt ảnh cũ (KayKit) → hoạt ảnh Starglade. Động tác đánh, phép, ném, ăn mừng → Attack; còn lại → Idle
const ALIAS = { Walking_A: 'Walk', Running_A: 'Run' };
const toKey = (name) => ALIAS[name] || (/Attack|Chop|Slice|Stab|Spin|Spell|Shoot|Throw|Cheer|Work|Block|Use_Item/.test(name) ? 'Attack' : 'Idle');
const OUTLINE = 0x241931;
const cache = {};
const loaded = {}; // Lữ khách đã tải xong, để tạo ngay không cần chờ
// Xương tay cầm vũ khí: xương kéo theo nhóm đỉnh dài nhất (cán thương, kiếm…) — vũ khí riêng của mỗi Lữ khách gắn liền vào tay
function weaponBone(root) {
  let sk = null;
  root.traverse((o) => { if (!sk && o.isSkinnedMesh) sk = o; });
  if (!sk) return null;
  const P = sk.geometry.attributes.position, J = sk.geometry.attributes.skinIndex, W = sk.geometry.attributes.skinWeight;
  const box = new Map();
  for (let v = 0; v < P.count; v++) {
    for (let k = 0; k < 4; k++) {
      if (W.getComponent(v, k) < 0.5) continue;
      const j = J.getComponent(v, k);
      let b = box.get(j);
      if (!b) box.set(j, (b = new THREE.Box3()));
      b.expandByPoint(new THREE.Vector3(P.getX(v), P.getY(v), P.getZ(v)));
    }
  }
  let best = -1, bi = -1;
  const sz = new THREE.Vector3();
  for (const [j, b] of box) { const m = Math.max(...b.getSize(sz).toArray()); if (m > best) { best = m; bi = j; } }
  return sk.skeleton.bones[bi]?.name || null;
}
export function loadPilot(id) {
  cache[id] ||= new GLTFLoader().loadAsync(`./assets/sg/pilots/${id}.glb`).then((g) => {
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const old = o.material;
      const isFace = !o.isSkinnedMesh && !!old?.map && (old.map.image?.width || 0) > 4;
      if (isFace) {
        old.map.flipY = true;
        old.map.needsUpdate = true;
        o.userData.isFace = true;
      }
      o.material = new THREE.MeshPhongMaterial({ vertexColors: !!o.geometry.attributes.color, map: old.map || null, shininess: 7, specular: 0x222222, color: new THREE.Color(1.3, 1.3, 1.3), emissive: 0x140f0c });
      if (o.material.map) o.material.map.colorSpace = THREE.SRGBColorSpace;
      o.castShadow = true;
      o.frustumCulled = false;
    });
    const box = new THREE.Box3().setFromObject(g.scene);
    return { scene: g.scene, clips: g.animations, height: box.max.y - box.min.y || 3.2, hand: weaponBone(g.scene) };
  }).catch((e) => { delete cache[id]; throw e; });
  cache[id].then((v) => { loaded[id] = v; }, () => {});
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

const BASE_EM = new THREE.Color(0x140f0c);
const RAR_GLOW = [null, null, '#2a6f9e', '#7b4fa0', '#d9730d'];

/**
 * Tạo một Lữ khách. API giống makeActor của Thế giới 3D (js/w3d/actors.js):
 * obj, cls, play(name, {once, speed, hold, then}), anim, busy(), update(dt), setTint(k), setGear(g), hand(out)
 */
export async function makePilot(id, opts = {}) {
  loaded[id] = await loadPilot(id);
  return makePilotNow(id, opts);
}
/** Tạo ngay nếu Lữ khách đã tải xong (loadPilot), chưa thì trả null */
export function makePilotNow(id, { height = 2.1, outline = true } = {}) {
  const src = loaded[id];
  if (!src) return null;
  const model = skClone(src.scene);
  model.scale.setScalar(height / src.height);
  const mats = [];
  const sks = [];
  let faceCtrl = null;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); // mỗi bản một vật liệu để nháy đỏ khi bị đánh không lây sang bản khác
    if (o.userData.isFace && !faceCtrl) faceCtrl = attachFaceShader(o.material, id);
    mats.push(o.material);
    if (o.isSkinnedMesh) sks.push(o);
  });
  if (outline) for (const sk of sks) sk.parent.add(outlineOf(sk, 0.035));
  const handBone = src.hand ? model.getObjectByName(src.hand) : null;
  const obj = new THREE.Group();
  obj.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const c of src.clips) actions[c.name] = mixer.clipAction(c);
  let cur = null;
  let curName = '';
  let onDone = null;
  let glow = null;
  let baseExpr = 'calm';
  let exprOpts = {};
  let customExpr = false;
  let blinkClock = (id.charCodeAt(0) % 7) * 0.41;
  let hurtTimer = 0;

  function syncFace() {
    if (!faceCtrl) return;
    if (hurtTimer > 0) { faceCtrl.setPose('wince', exprOpts); return; }
    // Tự chớp mắt nhẹ mỗi ~3.6 giây khi không khoá biểu cảm nhắm mắt
    const cycle = 3.6;
    const rem = blinkClock % cycle;
    const closedEyes = baseExpr === 'blink' || baseExpr === 'rest' || baseExpr === 'wince';
    if (!closedEyes && rem > cycle - 0.16) {
      const eye = (rem > cycle - 0.045 || rem < cycle - 0.125) ? 2 : 3;
      faceCtrl.setPose(baseExpr, { ...exprOpts, eye });
      return;
    }
    faceCtrl.setPose(baseExpr, exprOpts);
  }
  function setExpression(expr = 'calm', opts = {}) {
    baseExpr = expr;
    exprOpts = opts || {};
    customExpr = true;
    syncFace();
  }
  mixer.addEventListener('finished', (e) => { if (e.action !== cur) return; const f = onDone; onDone = null; if (!customExpr) { baseExpr = 'calm'; syncFace(); } f?.(); });
  function play(name, { speed = 1, once = false, hold = false, then = null, fade = 0.18 } = {}) {
    const key = actions[name] ? name : toKey(name);
    const a = actions[key];
    if (!a) return;
    const loopOnce = once || (key === 'Attack' && name !== 'Work');
    if (curName === name && cur === a && !loopOnce) { a.timeScale = speed; return; }
    a.timeScale = speed * (name === 'Work' ? 1.35 : key === 'Attack' ? 1.25 : 1);
    a.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = loopOnce && hold;
    a.reset().setEffectiveWeight(1).play();
    if (cur && cur !== a) cur.crossFadeTo(a, fade, false);
    cur = a; curName = name;
    onDone = loopOnce ? then : null;
    if (!customExpr) {
      baseExpr = key === 'Attack' ? (/Cheer/.test(name) ? 'proud' : 'grit') : (key === 'Run' || key === 'Walk') ? 'watch' : 'calm';
      syncFace();
    }
  }
  return {
    obj,
    id,
    cls: { id: 'pilot', pilot: id },
    play,
    setExpression,
    get anim() { return curName; },
    busy() { return !!(cur && cur.loop === THREE.LoopOnce && cur.isRunning()); },
    update(dt) {
      mixer.update(dt);
      if (faceCtrl) {
        blinkClock += dt;
        if (hurtTimer > 0) hurtTimer = Math.max(0, hurtTimer - dt);
        syncFace();
      }
    },
    // k: 0..1 nháy đỏ khi bị đánh; vũ khí hiếm cho ánh sáng nhẹ
    setTint(k = 0) {
      if (k > 0.35 && faceCtrl) hurtTimer = 0.28;
      for (const m of mats) {
        const b = glow || BASE_EM;
        m.emissive.setRGB(b.r * 0.35 + BASE_EM.r + k * 0.9, b.g * 0.35 + BASE_EM.g + k * 0.25, b.b * 0.35 + BASE_EM.b + k * 0.2);
      }
    },
    // Lữ khách cầm vũ khí riêng; trang bị vẫn tính chỉ số, độ hiếm hiện bằng ánh sáng
    setGear({ rarR = 0, plusR = 0 } = {}) {
      const c = RAR_GLOW[rarR] || (plusR >= 7 ? '#2a6f9e' : null);
      glow = c ? new THREE.Color(c) : null;
      this.setTint(0);
    },
    hand(out) { return handBone ? handBone.getWorldPosition(out) : obj.getWorldPosition(out).setY(height * 0.55); },
    dispose() { mixer.stopAllAction(); },
  };
}
