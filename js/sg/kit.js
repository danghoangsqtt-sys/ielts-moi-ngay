// Thư viện cây cỏ, đá, công trình nhỏ phong cách Starglade (chuyển từ starglade-astra bằng tools/starglade/arbor.mjs).
// Mỗi lưới cao 1 đơn vị, gốc y = 0, màu nằm ở màu đỉnh; thuộc tính _finish.y (0–15) là độ mềm thân để lá rung theo gió.
// Dùng chung cho 3 thế giới: Thảo Nguyên Linh Thú, Thế giới 3D, Thủ Thành 3D.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// 1 m trong app = 17 đơn vị Starglade: cỡ trung vị gốc (assets/sg/arbor.json → scale) chia 17 ra chiều cao thật
export const SG_UNIT = 17;
// Chiều cao thật (m) gợi ý cho từng loại, theo cỡ trung vị bên Starglade
export const SG_HEIGHT = {
  Sward: 0.55, Bellflower: 0.85, Bracken: 1.05, Hazel: 1.35, Reed: 1.05, Pool: 0.55, Veil: 2.4,
  Gneiss: 2.7, Prism: 2.1, Scree: 2.1, Shard: 4.4, Kerb: 0.9, Rustle: 0.9, Spall: 0.9,
  Ash: 5.2, Fir: 6.8, Larch: 5.4, Rowan: 9.5, Deepwillow: 9.0, Fallen: 1.8,
  TideLamp: 3.6, EmberLamp: 3.6, Milepost: 3.4, Sentry: 5.2, Watch: 2.7, Seasons: 4.2,
};
export const sgHeight = (name) => SG_HEIGHT[name] ?? SG_HEIGHT[name.replace(/\d+$/, '')] ?? 1;

// Đồng hồ gió + vùng dọn cỏ (khi đấu: x, z, bán kính) dùng chung cho mọi vật liệu mềm
export const SG_UNIFORMS = { uTime: { value: 0 }, uClear: { value: new THREE.Vector3(0, 0, 0) }, uHero: { value: new THREE.Vector2(0, 0) } };

const packs = {};
async function loadPack(name) {
  if (packs[name]) return packs[name];
  packs[name] = (async () => {
    const gltf = await new GLTFLoader().loadAsync(`./assets/sg/${name}.glb`);
    const geos = {};
    gltf.scene.traverse((o) => { if (o.isMesh) { o.geometry.name = o.name; geos[o.name] = o.geometry; } });
    return geos;
  })();
  return packs[name];
}

// Vật liệu mềm (cây, cỏ, hoa): Lambert màu đỉnh, 2 mặt, lá rung theo gió, rạp quanh nhân vật, ẩn trong vùng dọn
function windify(m, key) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SG_UNIFORMS);
    sh.vertexShader = 'attribute vec4 _finish;\nuniform float uTime;\nuniform vec3 uClear;\nuniform vec2 uHero;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec4 sgStage = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        sgStage = instanceMatrix * sgStage;
      #endif
      vec3 sgSite = (modelMatrix * sgStage).xyz;
      float sgStem = _finish.y * (1.0 / 15.0);
      float sgBreeze = sin(uTime * 1.47 + sgSite.x * 0.2 - sgSite.z * 0.32) + 0.5 * sin(uTime * 2.43 + sgSite.y * 0.44 + sgSite.x * 0.25);
      float sgLeaf = sin(uTime * 4.2 + sgSite.x * 0.9 - sgSite.z * 0.45 + sgSite.y * 0.56);
      vec3 sgMove = sgStem * vec3(0.05 * sgBreeze + 0.025 * sgLeaf, 0.012 * sgLeaf, -0.036 * sgBreeze);
      vec2 sgD = sgSite.xz - uHero;
      float sgW = 1.0 - smoothstep(0.3, 1.4, length(sgD));
      sgMove.xz += normalize(sgD + 0.0001) * 0.3 * sgW * sgStem;
      sgMove.y -= 0.25 * sgW * sgStem;
      #ifdef USE_INSTANCING
        mat3 sgB = mat3(instanceMatrix);
        transformed += vec3(dot(sgMove, sgB[0]), dot(sgMove, sgB[1]), dot(sgMove, sgB[2])) /
          max(vec3(0.0001), vec3(dot(sgB[0], sgB[0]), dot(sgB[1], sgB[1]), dot(sgB[2], sgB[2])));
      #else
        transformed += sgMove;
      #endif
      if (uClear.z > 0.0 && length(sgSite.xz - uClear.xy) < uClear.z) transformed *= 0.0;`,
    );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
let SOFT = null;
let HARD = null;
export function sgMaterials() {
  // Màu đỉnh Starglade trầm (game gốc có ánh sáng môi trường riêng) → nhân sáng để hợp ánh nắng của app
  SOFT ||= windify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.75, 1.8, 1.6) }), 'sg-soft');
  HARD ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15, color: new THREE.Color(1.6, 1.6, 1.6) });
  return { soft: SOFT, hard: HARD };
}
const SOFT_GROUPS = /^(Sward|Bellflower|Bracken|Hazel|Reed|Pool|Veil|Ash|Fir|Larch|Rowan|Deepwillow|Fallen)/;

export async function loadSgNature() { return loadPack('nature'); }
export async function loadSgCity() { return loadPack('city'); }

// Mật độ theo mức chất lượng: 'low' | 'mid' | 'high'
export const SG_DENSITY = { low: 0.35, mid: 0.7, high: 1 };

/**
 * Rải nhiều bản của các lưới bằng InstancedMesh (1 lệnh vẽ mỗi loại).
 * items: [{ name, x, y, z, h?, ry?, s? }] — h là chiều cao thật (m), mặc định theo SG_HEIGHT; s nhân thêm.
 * Trả về danh sách mesh đã thêm vào scene.
 */
export function sgScatter(scene, geos, items, { shadow = false, density = 1 } = {}) {
  const { soft, hard } = sgMaterials();
  const by = {};
  let k = 0;
  for (const it of items) {
    if (!geos[it.name]) continue;
    if (density < 1 && ((k++ * 0.618034) % 1) > density) continue;
    (by[it.name] ||= []).push(it);
  }
  const out = [];
  const d = new THREE.Object3D();
  for (const [name, list] of Object.entries(by)) {
    const inst = new THREE.InstancedMesh(geos[name], SOFT_GROUPS.test(name) ? soft : hard, list.length);
    list.forEach((t, i) => {
      const h = (t.h ?? sgHeight(name)) * (t.s ?? 1);
      d.position.set(t.x, t.y ?? 0, t.z);
      d.rotation.set(0, t.ry ?? 0, 0);
      d.scale.setScalar(h);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = shadow && !/^(Sward|Bellflower|Pool|Scree|Kerb|Rustle|Spall)/.test(name);
    inst.receiveShadow = true;
    inst.name = 'sg:' + name;
    scene.add(inst);
    out.push(inst);
  }
  return out;
}

// Một bản đơn lẻ (đèn, cột mốc…): trả về Mesh để đặt tay
export function sgPiece(geos, name, h = sgHeight(name)) {
  const { soft, hard } = sgMaterials();
  if (!geos[name]) return null;
  const m = new THREE.Mesh(geos[name], SOFT_GROUPS.test(name) ? soft : hard);
  m.scale.setScalar(h);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
