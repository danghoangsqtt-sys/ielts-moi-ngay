// ============================================================
// PET-WORLD-3D-MODELS.JS — Mô hình Low-Poly 3D chuẩn Blender/Unity cho Nhân vật & 3 Linh Thú (v1.79.2)
// Có khớp xương chuyển động tay chân / tai / đuôi / cánh mượt mà ở 60fps trên điện thoại dọc.
// ============================================================
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries, mergeVertices } from '../vendor/three/addons/utils/BufferGeometryUtils.js';

// v1.87.0: chất liệu hoạt hình (toon) thay cho Standard góc cạnh.
// Đổ bóng 3 nấc + viền sáng quanh mép (rim light) để nhân vật nổi khỏi nền cỏ.
// Toon rẻ hơn Standard trên điện thoại (không tính PBR). roughness/metalness cũ được bỏ qua.
let toonRamp = null;
function getToonRamp() {
  if (toonRamp) return toonRamp;
  // 3 nấc: bóng (ngả lạnh nhờ ánh sáng bán cầu) · trung gian · sáng
  const data = new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  toonRamp = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  toonRamp.minFilter = THREE.NearestFilter;
  toonRamp.magFilter = THREE.NearestFilter;
  toonRamp.generateMipmaps = false;
  toonRamp.needsUpdate = true;
  return toonRamp;
}
const RIM_COLOR = new THREE.Color(0xfff3d6);
function addRim(sh) {
  sh.uniforms.uRimColor = { value: RIM_COLOR };
  sh.fragmentShader = 'uniform vec3 uRimColor;\n' + sh.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float pwRim = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
    outgoingLight += uRimColor * smoothstep(0.55, 0.95, pwRim) * 0.32;
    #include <opaque_fragment>`,
  );
}
export function toonMat(color, opts = {}) {
  const m = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonRamp(),
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    flatShading: opts.flat ?? false,
  });
  m.onBeforeCompile = addRim;
  m.customProgramCacheKey = () => 'pw-toon-rim';
  return m;
}
const mat = toonMat;

function addShadow(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return obj;
}

// ============================================================
// v1.89.0 (bước 3): VIỀN ĐEN MẢNH · MẮT TO VẼ CANVAS · BÓNG TRÒN DƯỚI CHÂN
// ============================================================
// Viền kiểu "vỏ lộn ngược": vẽ mặt sau của khối phình ra theo pháp tuyến, màu nâu đen.
// Gộp viền của mọi khối cùng một khớp (cùng cha) thành 1 khối → mỗi khớp chỉ thêm 1 lệnh vẽ.
const OUTLINE_THICK = { value: 0.032 };
let outlineMat = null;
function getOutlineMat() {
  if (outlineMat) return outlineMat;
  outlineMat = new THREE.MeshBasicMaterial({ color: 0x2a1d18, side: THREE.BackSide });
  outlineMat.onBeforeCompile = (sh) => {
    sh.uniforms.uThick = OUTLINE_THICK;
    sh.vertexShader = 'uniform float uThick;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  transformed += normalize(normal) * uThick;',
    );
  };
  outlineMat.customProgramCacheKey = () => 'pw-outline';
  return outlineMat;
}
// Khối hình nhỏ hơn ngưỡng (mắt, tia sáng, nốt nhỏ) không cần viền
function meshRadius(m) {
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  const s = m.scale;
  return m.geometry.boundingSphere.radius * Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
}
// Hình viền: hàn đỉnh trùng nhau để pháp tuyến liền mạch (khối hộp không hở góc), đặt theo vị trí khối trong khớp
function outlineGeo(m, applyLocal) {
  let g = m.geometry.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g = mergeVertices(g, 1e-3);
  g.computeVertexNormals();
  if (applyLocal) { m.updateMatrix(); g.applyMatrix4(m.matrix); }
  return g;
}
function addOutlines(root) {
  const byParent = new Map();
  const solo = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.pwNoOutline || o.userData.pwOutline) return;
    if (meshRadius(o) < 0.07) return;
    if (o.userData.pwAnim) { solo.push(o); return; } // khối tự cử động (áo choàng, chóp đuôi) → viền đi theo chính nó
    const list = byParent.get(o.parent) || [];
    list.push(o);
    byParent.set(o.parent, list);
  });
  const mk = (geo) => {
    const om = new THREE.Mesh(geo, getOutlineMat());
    om.userData.pwOutline = true;
    om.castShadow = false; om.receiveShadow = false;
    return om;
  };
  for (const [parent, list] of byParent) {
    const geos = list.map((m) => outlineGeo(m, true));
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (merged) parent.add(mk(merged));
  }
  for (const m of solo) m.add(mk(outlineGeo(m, false)));
}

// Bóng tròn mềm dưới chân (bám đất cả khi không có bóng đổ thật, ví dụ dưới mái nhà)
let blobTex = null;
function getBlobTex() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(20,30,25,0.55)');
  gr.addColorStop(0.6, 'rgba(20,30,25,0.28)');
  gr.addColorStop(1, 'rgba(20,30,25,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function addBlobShadow(root, r) {
  const m = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: getBlobTex(), transparent: true, depthWrite: false }));
  m.scale.set(r * 2, 1, r * 2);
  m.position.y = 0.035;
  m.renderOrder = 2; // trên lớp đường đất (renderOrder 1)
  m.userData.pwNoOutline = true;
  root.add(m);
}

// Mắt to bóng kiểu hoạt hình: cầu dẹt, mặt trước vẽ canvas (tròng màu + 2 đốm sáng). Không nhận ánh sáng nên luôn trong.
const eyeTexCache = new Map();
function getEyeTex(irisHex) {
  if (eyeTexCache.has(irisHex)) return eyeTexCache.get(irisHex);
  const W = 256; const H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#16121f';
  g.fillRect(0, 0, W, H);
  // Mặt trước của cầu nằm ở u = 0.25 → x = 64
  const cx = 64; const cy = 66;
  const iris = '#' + new THREE.Color(irisHex).getHexString();
  const gr = g.createRadialGradient(cx, cy + 14, 4, cx, cy, 30);
  gr.addColorStop(0, iris);
  gr.addColorStop(0.75, '#241b33');
  gr.addColorStop(1, '#16121f');
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(cx, cy, 26, 34, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(cx - 9, cy - 16, 9, 11, -0.3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx + 9, cy + 15, 4.5, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  eyeTexCache.set(irisHex, t);
  return t;
}
const eyeGeo = new THREE.SphereGeometry(1, 16, 12);
export function cuteEye(r, irisHex = 0x5b3a29) {
  const m = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ map: getEyeTex(irisHex) }));
  m.scale.set(r, r * 1.22, r * 0.62);
  m.userData.pwNoOutline = true;
  return m;
}

// Hoàn thiện nhân vật / linh thú: bóng đổ thật + viền + bóng tròn
export function finishActor(root, blobR) {
  addShadow(root);
  addOutlines(root);
  if (blobR) addBlobShadow(root, blobR);
}

// ============================================================
// 1. NHÂN VẬT CHÍNH 3D CHIBI TRAINER (KHỚP TAY CHÂN + ÁO CHOÀNG THEO BẬC)
// ============================================================
export function createChibiHero3D({ tier = 0, gender = 'male', profile = 'warrior' } = {}) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Bảng màu theo hướng luyện & Bậc IELTS
  const tunicColors = { warrior: 0xef4444, scholar: 0x3b82f6, speed: 0x10b981, tank: 0xf59e0b };
  const tunicHex = tunicColors[profile] || 0xef4444;
  const trimHex = tier >= 7 ? 0xfacc15 : tier >= 4 ? 0x38bdf8 : 0xffffff;

  const mSkin  = mat(0xffd6b3, { roughness: 0.7, flat: false });
  const mHair  = mat(gender === 'female' ? 0x5c3317 : 0x1e293b);
  const mTunic = mat(tunicHex);
  const mTrim  = mat(trimHex, { metalness: 0.25, roughness: 0.35 });
  const mPants = mat(0x1e3a5f);
  const mShoe  = mat(0x3f2718);
  const mPack  = mat(0x92400e);
  const mEye   = mat(0x111827, { roughness: 0.2, flat: false });
  const mWhite = mat(0xffffff, { roughness: 0.2, flat: false });

  // Thân áo
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.56, 8), mTunic);
  torso.position.y = 0.72;
  bodyPivot.add(torso);

  // Thắt lưng + huy hiệu Bậc
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.11, 8), mTrim);
  belt.position.y = 0.54;
  bodyPivot.add(belt);

  // Khăn quàng cổ
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 6, 10), mTrim);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.99;
  bodyPivot.add(scarf);

  // Ba lô thám hiểm sau lưng
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.22), mPack);
  pack.position.set(0, 0.76, -0.28);
  bodyPivot.add(pack);
  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.24), mTrim);
  packFlap.position.set(0, 0.93, -0.28);
  bodyPivot.add(packFlap);

  // Áo choàng cho Bậc >= 4
  let cape = null;
  if (tier >= 4) {
    cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.05), mat(tier >= 7 ? 0xdc2626 : 0x2563eb));
    cape.position.set(0, 0.68, -0.38);
    cape.rotation.x = 0.22;
    cape.userData.pwAnim = true;
    bodyPivot.add(cape);
  }

  // Đầu chibi + mũ huấn luyện viên
  const head = new THREE.Group();
  head.position.y = 1.32;
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mSkin);
  head.add(skull);

  // Tóc sau & hai bên
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.37, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), mHair);
  hairBack.rotation.x = -0.35;
  hairBack.position.set(0, 0.04, -0.04);
  head.add(hairBack);

  // Mũ lưỡi trai Pokémon Trainer
  const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), mTunic);
  capCrown.position.y = 0.08;
  head.add(capCrown);
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.30), mTrim);
  capVisor.position.set(0, 0.11, 0.32);
  capVisor.rotation.x = 0.14;
  head.add(capVisor);
  const capBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 8), mWhite);
  capBadge.rotation.x = Math.PI / 2;
  capBadge.position.set(0, 0.22, 0.35);
  head.add(capBadge);

  // Đôi mắt to biểu cảm
  for (const sx of [-0.13, 0.13]) {
    const eye = cuteEye(0.075, 0x3b4a6b);
    eye.position.set(sx, -0.02, 0.325);
    head.add(eye);
  }

  // Khớp Tay trái / phải
  const makeArm = (sx) => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.36, 0.94, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.38, 7), mTunic);
    arm.position.y = -0.17;
    piv.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), mSkin);
    hand.position.y = -0.37;
    piv.add(hand);
    bodyPivot.add(piv);
    return piv;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Khớp Chân trái / phải
  const makeLeg = (sx) => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.15, 0.44, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.34, 7), mPants);
    leg.position.y = -0.16;
    piv.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.28), mShoe);
    shoe.position.set(0, -0.36, 0.05);
    piv.add(shoe);
    bodyPivot.add(piv);
    return piv;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  finishActor(root, 0.5);
  root.scale.setScalar(1.08);

  let phase = 0;
  let mode = 'Idle';
  return {
    obj: root,
    play(name) { mode = name; },
    update(dt) {
      // v1.82.0: 'Work' = vung tay cuốc đất / tưới nước tại chỗ
      if (mode === 'Work') {
        phase += dt * 11;
        const swing = Math.sin(phase);
        armR.rotation.x = -1.1 + swing * 0.9;
        armL.rotation.x = -0.8 + swing * 0.7;
        legL.rotation.x *= 0.8;
        legR.rotation.x *= 0.8;
        bodyPivot.position.y = Math.max(0, swing) * 0.05;
        head.rotation.z = 0;
        return;
      }
      const running = mode === 'Running_A' || mode === 'Walking_A';
      const spd = mode === 'Running_A' ? 12.5 : mode === 'Walking_A' ? 8.5 : 2.6;
      phase += dt * spd;
      if (running) {
        const amp = mode === 'Running_A' ? 0.85 : 0.48;
        legL.rotation.x = Math.sin(phase) * amp;
        legR.rotation.x = -Math.sin(phase) * amp;
        armL.rotation.x = -Math.sin(phase) * amp * 0.9;
        armR.rotation.x = Math.sin(phase) * amp * 0.9;
        bodyPivot.position.y = Math.abs(Math.sin(phase)) * 0.11;
        head.rotation.z = Math.sin(phase) * 0.06;
        if (cape) cape.rotation.x = 0.35 + Math.abs(Math.sin(phase)) * 0.25;
      } else {
        legL.rotation.x *= 0.82;
        legR.rotation.x *= 0.82;
        armL.rotation.x *= 0.82;
        armR.rotation.x *= 0.82;
        bodyPivot.position.y = Math.sin(phase) * 0.03;
        head.rotation.z = Math.sin(phase * 0.6) * 0.04;
        if (cape) cape.rotation.x = 0.18 + Math.sin(phase) * 0.05;
      }
    },
  };
}

// ============================================================
// 2. LINH THÚ 3D #1: QUANG KHUYỂN (SHIBA INU 3D — HỆ QUANG)
// ============================================================
export function createShibaPet3D() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mFur   = mat(0xf59e0b);
  const mCream = mat(0xfef3c7);
  const mRed   = mat(0xef4444);
  const mGold  = mat(0xfacc15, { metalness: 0.35, roughness: 0.3, emissive: 0xca8a04, emissiveIntensity: 0.2 });
  const mDark  = mat(0x1f2937, { flat: false, roughness: 0.25 });

  // Thân bầu bĩnh + bụng kem
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.84), mFur);
  torso.position.set(0, 0.46, 0);
  body.add(torso);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.20, 0.72), mCream);
  belly.position.set(0, 0.32, 0.02);
  body.add(belly);

  // Khăn quàng đỏ + ngôi sao vàng
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.12, 8), mRed);
  scarf.position.set(0, 0.64, 0.30);
  scarf.rotation.x = 0.35;
  body.add(scarf);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mGold);
  star.position.set(0, 0.56, 0.48);
  body.add(star);

  // Đầu Shiba + mõm kem + 2 tai nhọn
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0.38);
  body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mFur));
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.24), mCream);
  snout.position.set(0, -0.07, 0.26);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), mDark);
  nose.position.set(0, -0.02, 0.38);
  head.add(nose);
  for (const sx of [-0.14, 0.14]) {
    const eye = cuteEye(0.072, 0x6b3a1f);
    eye.position.set(sx, 0.05, 0.27);
    head.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), mFur);
    ear.position.set(sx * 1.45, 0.30, 0.02);
    ear.rotation.z = -sx * 1.1;
    head.add(ear);
  }

  // Đuôi cuộn vẫy liên tục
  const tail = new THREE.Group();
  tail.position.set(0, 0.62, -0.42);
  body.add(tail);
  const tailMesh = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.075, 6, 8, Math.PI * 1.45), mFur);
  tailMesh.rotation.y = Math.PI / 2;
  tailMesh.position.set(0, 0.12, -0.06);
  tail.add(tailMesh);

  // 4 chân chạy
  const legs = [];
  for (const [lx, lz] of [[-0.18, 0.26], [0.18, 0.26], [-0.18, -0.26], [0.18, -0.26]]) {
    const lp = new THREE.Group();
    lp.position.set(lx, 0.30, lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.30, 6), mFur);
    leg.position.y = -0.14;
    lp.add(leg);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), mCream);
    paw.position.set(0, -0.27, 0.03);
    lp.add(paw);
    body.add(lp);
    legs.push(lp);
  }

  finishActor(root, 0.48);
  let t = 0;
  return {
    obj: root,
    update(dt, moving = false) {
      t += dt * (moving ? 14 : 4.2);
      tail.rotation.y = Math.sin(t * 1.4) * 0.45;
      head.rotation.z = Math.sin(t * 0.5) * 0.08;
      if (moving) {
        body.position.y = Math.abs(Math.sin(t)) * 0.14;
        legs[0].rotation.x = Math.sin(t) * 0.7;
        legs[3].rotation.x = Math.sin(t) * 0.7;
        legs[1].rotation.x = -Math.sin(t) * 0.7;
        legs[2].rotation.x = -Math.sin(t) * 0.7;
      } else {
        body.position.y = Math.sin(t) * 0.03;
        legs.forEach((l) => { l.rotation.x *= 0.82; });
      }
    },
  };
}

// ============================================================
// 3. LINH THÚ 3D #2: HỎA HỒ (CÁO LỬA 3D — HỆ HỎA)
// ============================================================
export function createFireFoxPet3D() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mCoat  = mat(0xf97316);
  const mFlame = mat(0xfef08a, { emissive: 0xf97316, emissiveIntensity: 0.55 });
  const mRuby  = mat(0xdc2626, { emissive: 0x991b1b, emissiveIntensity: 0.25 });
  const mDark  = mat(0x1f2937, { flat: false, roughness: 0.2 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 8), mCoat);
  torso.scale.set(0.85, 0.78, 1.32);
  torso.position.set(0, 0.45, 0);
  body.add(torso);

  // Bờm lửa cổ
  const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mFlame);
  mane.position.set(0, 0.60, 0.28);
  body.add(mane);

  // Đầu cáo tinh anh + tai dài viền đỏ
  const head = new THREE.Group();
  head.position.set(0, 0.84, 0.36);
  body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8), mCoat));
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 6), mCoat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.05, 0.30);
  head.add(snout);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), mFlame);
  crest.position.set(0, 0.30, 0.10);
  crest.rotation.x = -0.35;
  head.add(crest);
  for (const sx of [-0.13, 0.13]) {
    const eye = cuteEye(0.068, 0xb45309);
    eye.position.set(sx, 0.04, 0.24);
    head.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), mRuby);
    ear.position.set(sx * 1.5, 0.32, -0.02);
    ear.rotation.z = -sx * 1.5;
    head.add(ear);
  }

  // Đuôi lửa lớn rực sáng
  const tail = new THREE.Group();
  tail.position.set(0, 0.56, -0.42);
  body.add(tail);
  const tBase = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 7), mRuby);
  tBase.rotation.x = -0.95;
  tBase.position.set(0, 0.20, -0.22);
  tail.add(tBase);
  const tTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mFlame);
  tTip.userData.pwAnim = true;
  tTip.position.set(0, 0.42, -0.44);
  tail.add(tTip);

  const legs = [];
  for (const [lx, lz] of [[-0.17, 0.24], [0.17, 0.24], [-0.17, -0.24], [0.17, -0.24]]) {
    const lp = new THREE.Group();
    lp.position.set(lx, 0.28, lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.28, 6), mRuby);
    leg.position.y = -0.14;
    lp.add(leg);
    body.add(lp);
    legs.push(lp);
  }

  finishActor(root, 0.48);
  let t = 1.2;
  return {
    obj: root,
    update(dt, moving = false) {
      t += dt * (moving ? 14.5 : 4.6);
      tail.rotation.y = Math.sin(t * 1.2) * 0.4;
      tail.rotation.x = Math.cos(t * 0.9) * 0.14;
      const sc = 1 + Math.sin(t * 2.2) * 0.08;
      tTip.scale.setScalar(sc);
      if (moving) {
        body.position.y = Math.abs(Math.sin(t)) * 0.16;
        legs[0].rotation.x = Math.sin(t) * 0.75;
        legs[3].rotation.x = Math.sin(t) * 0.75;
        legs[1].rotation.x = -Math.sin(t) * 0.75;
        legs[2].rotation.x = -Math.sin(t) * 0.75;
      } else {
        body.position.y = Math.sin(t) * 0.04;
        legs.forEach((l) => { l.rotation.x *= 0.82; });
      }
    },
  };
}

// ============================================================
// 4. LINH THÚ 3D #3: THỦY LONG (RỒNG NƯỚC 3D — HỆ THỦY)
// ============================================================
export function createWaterDragonPet3D() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mAqua  = mat(0x0ea5e9);
  const mBelly = mat(0xe0f2fe);
  const mFin   = mat(0x2dd4bf, { emissive: 0x0d9488, emissiveIntensity: 0.25 });
  const mHorn  = mat(0xfde047);
  const mDark  = mat(0x0f172a, { flat: false, roughness: 0.2 });

  // Thân rồng chibi đứng + bụng trắng xanh
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mAqua);
  torso.scale.set(0.92, 1.15, 0.95);
  torso.position.set(0, 0.50, 0);
  body.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.29, 8, 8), mBelly);
  belly.scale.set(0.85, 1.05, 0.65);
  belly.position.set(0, 0.46, 0.18);
  body.add(belly);

  // Đầu rồng + 2 sừng nhỏ dễ thương
  const head = new THREE.Group();
  head.position.set(0, 1.02, 0.14);
  body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.31, 10, 8), mAqua));
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.22), mAqua);
  snout.position.set(0, -0.06, 0.26);
  head.add(snout);
  for (const sx of [-0.13, 0.13]) {
    const eye = cuteEye(0.072, 0x0e7490);
    eye.position.set(sx, 0.04, 0.26);
    head.add(eye);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 5), mHorn);
    horn.position.set(sx * 1.15, 0.30, -0.02);
    horn.rotation.z = -sx * 0.9;
    head.add(horn);
  }

  // Đôi cánh vỗ nhịp nhàng
  const makeWing = (sx) => {
    const wp = new THREE.Group();
    wp.position.set(sx * 0.28, 0.68, -0.14);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.05), mFin);
    w.position.set(sx * 0.22, 0.04, -0.06);
    w.rotation.z = sx * 0.22;
    wp.add(w);
    body.add(wp);
    return wp;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);

  // Đuôi rồng có vây thủy tinh
  const tail = new THREE.Group();
  tail.position.set(0, 0.34, -0.28);
  body.add(tail);
  const tBody = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.64, 6), mAqua);
  tBody.rotation.x = -1.25;
  tBody.position.set(0, 0.06, -0.28);
  tail.add(tBody);
  const tFin = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mFin);
  tFin.scale.set(0.35, 1.1, 1.0);
  tFin.position.set(0, 0.18, -0.58);
  tail.add(tFin);

  // 2 chân ngắn
  for (const sx of [-0.16, 0.16]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.24), mAqua);
    foot.position.set(sx, 0.08, 0.06);
    body.add(foot);
  }

  finishActor(root, 0.5);
  let t = 2.4;
  return {
    obj: root,
    update(dt, moving = false) {
      t += dt * (moving ? 11 : 5.2);
      const flap = Math.sin(t * 1.8) * (moving ? 0.65 : 0.35);
      wingL.rotation.y = flap;
      wingR.rotation.y = -flap;
      tail.rotation.y = Math.sin(t) * 0.35;
      body.position.y = 0.08 + Math.sin(t * 1.4) * (moving ? 0.14 : 0.07);
    },
  };
}

// ============================================================
// 5. TRỨNG LINH THÚ 3D (KHI PET ĐANG Ở LV.1–2)
// ============================================================
export function createEggPet3D(elem = 'fire') {
  const root = new THREE.Group();
  const eggGroup = new THREE.Group();
  root.add(eggGroup);

  const auraColors = { fire: 0xf97316, water: 0x38bdf8, grass: 0x22c55e, light: 0xfacc15, dark: 0xa855f7 };
  const spotColor = auraColors[elem] || 0xf59e0b;

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mat(0xfef3c7, { flat: false, roughness: 0.45 }));
  shell.scale.set(0.88, 1.18, 0.88);
  shell.position.y = 0.42;
  eggGroup.add(shell);

  const mSpot = mat(spotColor, { emissive: spotColor, emissiveIntensity: 0.25 });
  for (const [sx, sy, sz, r] of [[-0.18, 0.50, 0.22, 0.09], [0.20, 0.38, 0.18, 0.10], [0.05, 0.62, -0.22, 0.09], [-0.15, 0.28, -0.20, 0.08]]) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 7), mSpot);
    sp.position.set(sx, sy, sz);
    eggGroup.add(sp);
  }

  finishActor(root, 0.36);
  let t = 0;
  return {
    obj: root,
    update(dt, moving = false) {
      t += dt * (moving ? 10 : 3.5);
      eggGroup.rotation.z = Math.sin(t * 1.5) * (moving ? 0.22 : 0.12);
      eggGroup.position.y = Math.abs(Math.sin(t * 1.5)) * (moving ? 0.18 : 0.05);
    },
  };
}

// Bộ chọn mô hình 3D tự động theo loài & cấp độ Linh Thú
export function createPetModel3D(pet, info) {
  if (!pet) return null;
  if ((pet.lv || 1) < 3) return createEggPet3D(info?.elem || 'fire');
  const id = pet.speciesId || '';
  if (id === 'quang_khuyen' || info?.elem === 'light') return createShibaPet3D();
  if (id === 'hoa_ho' || id === 'chim_lua' || info?.elem === 'fire') return createFireFoxPet3D();
  if (id === 'thuy_long' || info?.elem === 'water') return createWaterDragonPet3D();
  return null;
}

// ============================================================
// v1.82.0: HEO LOW-POLY (heo rừng ngoài đồng & heo nuôi trong chuồng) — tự dựng bằng khối cơ bản
// ============================================================
export function createPig3D(color = 0xf3a5b6, { spots = false } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mSkin = mat(color);
  const mDark = mat(new THREE.Color(color).multiplyScalar(0.72).getHex());
  const mEye = mat(0x1f2937, { flat: false, roughness: 0.3 });
  const mHoof = mat(0x5b4636);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), mSkin);
  torso.scale.set(0.95, 0.82, 1.25);
  torso.position.y = 0.55;
  body.add(torso);
  if (spots) {
    for (const [x, y, z, r] of [[0.32, 0.72, 0.1, 0.16], [-0.28, 0.66, -0.3, 0.13], [0.05, 0.9, -0.2, 0.12]]) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5), mat(0x5b4636));
      sp.scale.set(1, 0.35, 1);
      sp.position.set(x, y, z);
      body.add(sp);
    }
  }
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.6);
  body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), mSkin);
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 10), mDark);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.05, 0.32);
  head.add(snout);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), mEye);
    nostril.position.set(sx * 0.06, -0.05, 0.4);
    head.add(nostril);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), mEye);
    eye.position.set(sx * 0.15, 0.09, 0.26);
    head.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), mDark);
    ear.position.set(sx * 0.2, 0.3, 0.02);
    ear.rotation.set(0.5, 0, sx * -0.35);
    head.add(ear);
  }
  const legs = [];
  for (const [x, z] of [[-0.24, 0.34], [0.24, 0.34], [-0.24, -0.34], [0.24, -0.34]]) {
    const piv = new THREE.Group();
    piv.position.set(x, 0.32, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.3, 6), mSkin);
    leg.position.y = -0.15;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.07, 6), mHoof);
    hoof.position.y = -0.3;
    piv.add(leg, hoof);
    body.add(piv);
    legs.push(piv);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 4, 8, Math.PI * 1.5), mSkin);
  tail.position.set(0, 0.68, -0.62);
  body.add(tail);
  addShadow(root);

  let phase = Math.random() * 6;
  return {
    obj: root,
    update(dt, speed = 0) {
      const moving = speed > 0.2;
      phase += dt * (moving ? 6 + speed * 2.2 : 2);
      const amp = moving ? Math.min(0.7, 0.25 + speed * 0.1) : 0;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * amp; });
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.06 : 0;
      head.rotation.x = moving ? Math.sin(phase * 0.5) * 0.08 : 0.12 + Math.sin(phase * 0.7) * 0.12; // đứng yên thì cúi ủi đất
      tail.rotation.z = Math.sin(phase * 2.2) * 0.5;
    },
  };
}

// ============================================================
// v1.85.0: GÀ & BÒ LOW-POLY cho chuồng gà / đồng cỏ (cùng giao diện { obj, update(dt, speed) } như heo)
// ============================================================
export function createChicken3D({ color = 0xfdfbf5, chick = false } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mBody = mat(chick ? 0xfde047 : color);
  const mRed = mat(0xdc2626);
  const mBeak = mat(0xf59e0b);
  const mEye = mat(0x111827, { flat: false, roughness: 0.3 });
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), mBody);
  torso.scale.set(0.9, 0.85, 1.15);
  torso.position.y = 0.42;
  body.add(torso);
  const tailF = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 5), mBody);
  tailF.position.set(0, 0.56, -0.3); tailF.rotation.x = -0.9;
  body.add(tailF);
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.22);
  body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mBody));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), mBeak);
  beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.02, 0.17);
  head.add(beak);
  if (!chick) {
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.16), mRed);
    comb.position.set(0, 0.15, 0.02);
    head.add(comb);
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), mRed);
    wattle.position.set(0, -0.1, 0.13);
    head.add(wattle);
  }
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 5, 4), mEye);
    eye.position.set(sx * 0.09, 0.04, 0.12);
    head.add(eye);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mBody);
    wing.scale.set(0.35, 0.7, 1.0); wing.position.set(sx * 0.24, 0.44, -0.02);
    body.add(wing);
  }
  const legs = [];
  for (const sx of [-0.09, 0.09]) {
    const piv = new THREE.Group();
    piv.position.set(sx, 0.2, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4), mBeak);
    leg.position.y = -0.1;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.12), mBeak);
    foot.position.set(0, -0.2, 0.03);
    piv.add(leg, foot);
    body.add(piv);
    legs.push(piv);
  }
  if (chick) root.scale.setScalar(0.7);
  addShadow(root);
  let phase = Math.random() * 6;
  let peck = 0;
  return {
    obj: root,
    update(dt, speed = 0) {
      const moving = speed > 0.2;
      phase += dt * (moving ? 12 : 3);
      legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(phase + i * Math.PI) * 0.6 : 0; });
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.05 : 0;
      // Đứng yên thì thỉnh thoảng cúi mổ thóc
      peck = moving ? 0 : (Math.sin(phase * 0.9) > 0.6 ? 1 : 0);
      head.rotation.x += ((peck ? 0.9 : 0) - head.rotation.x) * Math.min(1, dt * 12);
      head.position.z = 0.22 + head.rotation.x * 0.08;
    },
  };
}

export function createCow3D({ calf = false } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mWhite = mat(0xf8fafc);
  const mBlack = mat(0x1f2937);
  const mPink = mat(0xf4b6c2);
  const mHorn = mat(0xe7dcc4);
  const mEye = mat(0x111827, { flat: false, roughness: 0.3 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.62, 1.35), mWhite);
  torso.position.y = 0.92;
  body.add(torso);
  for (const [x, y, z, w, h, d] of [[0.41, 0.98, 0.15, 0.02, 0.34, 0.46], [-0.41, 0.9, -0.3, 0.02, 0.3, 0.4], [0.1, 1.24, -0.35, 0.44, 0.02, 0.36]]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mBlack);
    sp.position.set(x, y, z);
    body.add(sp);
  }
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.78);
  body.add(head);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.42), mWhite));
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.16), mPink);
  muzzle.position.set(0, -0.12, 0.26);
  head.add(muzzle);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), mEye);
    eye.position.set(sx * 0.14, 0.06, 0.21);
    head.add(eye);
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.12), mWhite);
    ear.position.set(sx * 0.3, 0.1, -0.02);
    head.add(ear);
    if (!calf) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), mHorn);
      horn.position.set(sx * 0.18, 0.28, -0.04);
      horn.rotation.z = sx * -0.5;
      head.add(horn);
    }
  }
  const udder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 5), mPink);
  udder.scale.set(1, 0.6, 1); udder.position.set(0, 0.58, -0.3);
  if (!calf) body.add(udder);
  const legs = [];
  for (const [x, z] of [[-0.28, 0.5], [0.28, 0.5], [-0.28, -0.5], [0.28, -0.5]]) {
    const piv = new THREE.Group();
    piv.position.set(x, 0.64, z);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.16), mWhite);
    leg.position.y = -0.29;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.08, 0.17), mBlack);
    hoof.position.y = -0.6;
    piv.add(leg, hoof);
    body.add(piv);
    legs.push(piv);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 4), mWhite);
  tail.position.set(0, 0.9, -0.72);
  body.add(tail);
  if (calf) root.scale.setScalar(0.65);
  addShadow(root);
  let phase = Math.random() * 6;
  return {
    obj: root,
    update(dt, speed = 0) {
      const moving = speed > 0.15;
      phase += dt * (moving ? 5 : 1.4);
      legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.4 : 0; });
      head.rotation.x = moving ? 0 : 0.45 + Math.sin(phase) * 0.1; // đứng yên thì cúi gặm cỏ
      tail.rotation.z = Math.sin(phase * 2) * 0.35;
    },
  };
}

// v1.85.0: Cây ăn trái low-poly theo giai đoạn (0 cây giống · 1 cây non · 2 trưởng thành) + quả khi tới mùa
export function createFruitTree3D(fruit = 'apple') {
  const root = new THREE.Group();
  const mTrunk = mat(0x8b5a2b);
  const mLeaf = mat(fruit === 'mango' ? 0x2f7d3b : fruit === 'orange' ? 0x3f8f45 : 0x4c9a3f);
  const mFruit = mat({ apple: 0xdc2626, orange: 0xf97316, mango: 0xfacc15 }[fruit] || 0xdc2626);
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.16, 10), mat(0x7a4f2e));
  mound.position.y = 0.08;
  mound.receiveShadow = true;
  root.add(mound);
  const tree = new THREE.Group();
  root.add(tree);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 6), mTrunk);
  trunk.position.y = 0.8; trunk.castShadow = true;
  tree.add(trunk);
  const crowns = [];
  for (const [x, y, z, r] of [[0, 2.0, 0, 0.95], [0.55, 1.7, 0.15, 0.62], [-0.5, 1.75, -0.1, 0.66], [0.05, 2.5, -0.1, 0.6]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mLeaf);
    c.position.set(x, y, z); c.castShadow = true;
    tree.add(c); crowns.push(c);
  }
  const fruits = new THREE.Group();
  tree.add(fruits);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 5), mFruit);
    f.position.set(Math.cos(a) * 0.85, 1.55 + (i % 3) * 0.32, Math.sin(a) * 0.85);
    fruits.add(f);
  }
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.02, 12), new THREE.MeshLambertMaterial({ color: 0x3b6e8f, transparent: true, opacity: 0.45 }));
  water.position.y = 0.17;
  root.add(water);
  let t = Math.random() * 6;
  return {
    obj: root,
    set({ stage = 0, fruiting = false, watered = false } = {}) {
      tree.scale.setScalar([0.32, 0.62, 1][stage] ?? 1);
      fruits.visible = !!fruiting;
      water.visible = !!watered;
    },
    update(dt) {
      t += dt;
      tree.rotation.z = Math.sin(t * 0.9) * 0.015;
    },
  };
}
