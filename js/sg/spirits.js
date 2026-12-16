// Linh thú Starglade (Fox, Shell, Crown): xuất từ art/wildlife/spirits.wld.gz bằng tools/starglade/wildlife.mjs → assets/sg/spirits/<tên>.glb.
// 4 hoạt ảnh: Idle, Walk (lặp), Attack, Hit (một lần). Mặt hướng +Z như các mô hình Linh Thú cũ.
// makeSpirit trả ngay { obj, update(dt, moving), play(name) }: lưới hiện khi tải xong, lỗi tải thì để mô hình dự phòng.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

export const SPIRITS = ['fox', 'shell', 'crown'];
// Màu hệ của từng linh thú (lấy từ game gốc) để làm ánh sáng nhẹ
const GLOW = { fox: 0x0bdbff, shell: 0xff2549, crown: 0xff8817 };
// Loài cũ → linh thú (giữ nguyên id loài, chỉ đổi dáng 3D)
const BY_ELEM = { fire: 'fox', water: 'fox', light: 'fox', thunder: 'crown', shadow: 'crown', grass: 'shell', earth: 'shell' };
export const spiritOfElem = (elem) => BY_ELEM[elem] || 'fox';

const cache = {};
export function loadSpirit(id) {
  cache[id] ||= new GLTFLoader().loadAsync(`./assets/sg/spirits/${id}.glb`).then((g) => {
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.material = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 18, specular: 0x333333, color: new THREE.Color(1.25, 1.25, 1.25), emissive: new THREE.Color(GLOW[id] || 0).multiplyScalar(0.06) });
      o.castShadow = true;
      o.frustumCulled = false;
    });
    const box = new THREE.Box3().setFromObject(g.scene);
    return { scene: g.scene, clips: g.animations, height: box.max.y - box.min.y || 1 };
  }).catch((e) => { delete cache[id]; throw e; });
  return cache[id];
}

export function makeSpirit(id, { height = 1.1, fallback = null } = {}) {
  const obj = new THREE.Group();
  if (fallback?.obj) obj.add(fallback.obj);
  let mixer = null;
  const actions = {};
  let cur = null;
  let curName = '';
  const api = {
    obj,
    id,
    ready: false,
    play(name, { once = false } = {}) {
      const a = actions[name] || actions.Idle;
      if (!a || (cur === a && !once)) return;
      const one = once || name === 'Attack' || name === 'Hit';
      a.setLoop(one ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      a.clampWhenFinished = false;
      a.reset().play();
      if (cur && cur !== a) cur.crossFadeTo(a, 0.14, false);
      cur = a; curName = name;
    },
    update(dt, moving = false) {
      if (!mixer) { fallback?.update?.(dt, moving); return; }
      const oneShot = (curName === 'Attack' || curName === 'Hit') && cur?.isRunning();
      if (!oneShot) api.play(moving ? 'Walk' : 'Idle');
      mixer.update(dt);
    },
  };
  loadSpirit(id).then((src) => {
    const model = skClone(src.scene);
    model.scale.setScalar(height / src.height);
    model.rotation.y = -Math.PI / 2; // lưới gốc nhìn theo +X
    if (fallback?.obj) obj.remove(fallback.obj);
    obj.add(model);
    mixer = new THREE.AnimationMixer(model);
    for (const c of src.clips) actions[c.name] = mixer.clipAction(c);
    mixer.addEventListener('finished', () => api.play('Idle'));
    api.ready = true;
    api.play('Idle');
  }).catch(() => {});
  return api;
}
