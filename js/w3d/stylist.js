// Làm đẹp nhân vật chính (không dùng hình có bản quyền, dựng hoàn toàn bằng code):
// - Tóc nhiều lọn mềm, thon nhọn ở ngọn, mái lệch, chỏm vểnh như tranh img/hero, lọn sau gáy bay theo bước chạy
// - Mắt kiểu anime vẽ bằng canvas, thu nhỏ mũi của mẫu KayKit
// - Dáng thon hơn: đầu nhỏ lại, chân dài hơn
// Mọi số đo tính trong không gian xương "head" của mẫu KayKit (đầu rộng ~±0,55, cằm y≈-0,08, đỉnh y≈0,95,
// mặt hướng +Z), đo ở v1.23.0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- Tóc ----------
// Lọn tóc: ống dẹt chạy theo đường cong, gốc rộng, ngọn nhọn (giống nét tóc vẽ tay)
// Bề rộng lọn nằm ôm theo da đầu: hướng ngang = tiếp tuyến × hướng từ tâm đầu ra (origin: gốc lọn trong khung đầu)
const HEAD_C = new THREE.Vector3(0, 0.45, -0.02);
function strandGeo(pts, width, thick, origin, seg = 14, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const O = new THREE.Vector3(...origin), out = new THREE.Vector3(), side = new THREE.Vector3(), tan = new THREE.Vector3();
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t);
    const taper = Math.pow(1 - t, 0.6) * (0.8 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.6)));
    const w = width * taper + 0.002, h = thick * taper + 0.002;
    curve.getTangentAt(t, tan);
    out.copy(c).add(O).sub(HEAD_C).normalize();
    side.crossVectors(tan, out).normalize();
    out.crossVectors(side, tan).normalize();
    for (let j = 0; j < rad; j++) {
      const a = (j / rad) * Math.PI * 2;
      const p = c.clone().addScaledVector(side, Math.cos(a) * w).addScaledVector(out, Math.sin(a) * h);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const a = i * rad + j, b = i * rad + ((j + 1) % rad), c = a + rad, d = b + rad;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

let toonGrad = null;
function gradTex() {
  if (toonGrad) return toonGrad;
  const d = new Uint8Array([70, 150, 215, 255]);
  toonGrad = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
  toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;
  return toonGrad;
}

// Kiểu tóc: [nhóm, gốc lọn, các điểm tiếp theo, rộng, dày]; nhóm quyết định cách bay
function hairPlan() {
  const S = [];
  // Mái: 6 lọn rủ xuống trán, lệch sang phải người xem, ngọn dừng ngang mí trên
  const bangs = [[-0.4, 0.05], [-0.28, 0.08], [-0.16, 0.11], [-0.04, 0.13], [0.08, 0.13], [0.2, 0.11], [0.32, 0.07], [0.42, 0.03]];
  bangs.forEach(([x, sw], i) => {
    const tipY = 0.47 - (i % 2) * 0.05;
    S.push(['bang', [[x * 0.7, 0.88, 0.22], [x * 0.95 + sw * 0.3, 0.8, 0.5], [x + sw * 0.8, 0.62, 0.56], [x + sw, tipY, 0.53]], 0.12, 0.035]);
  });
  // Tóc mai hai bên má
  for (const s of [-1, 1]) {
    S.push(['side', [[s * 0.42, 0.82, 0.18], [s * 0.56, 0.62, 0.3], [s * 0.58, 0.42, 0.34], [s * 0.55, 0.3, 0.33]], 0.1, 0.035]);
    S.push(['side', [[s * 0.48, 0.8, -0.02], [s * 0.6, 0.56, 0.05], [s * 0.62, 0.36, 0.08]], 0.11, 0.04]);
  }
  // Chỏm vểnh trên đỉnh (tóc dựng như tranh)
  const spikes = [[-0.28, 1.12, -0.05, -0.1], [-0.06, 1.2, 0.02, 0], [0.16, 1.16, -0.02, 0.06], [0.34, 1.08, -0.12, 0.12], [-0.4, 1.0, -0.2, -0.14], [0.05, 1.12, -0.28, 0]];
  for (const [x, y, z, lean] of spikes) S.push(['spike', [[x * 0.45, 0.86, z * 0.4], [x * 0.8 + lean * 0.2, (0.9 + y) / 2 + 0.04, z * 0.8], [x + lean, y, z]], 0.12, 0.05]);
  // Lọn sau gáy: bản to, phồng ra sau rồi hất ngọn ra ngoài, bay mạnh nhất khi chạy
  for (let i = 0; i < 9; i++) {
    const x = -0.48 + i * 0.12, sg = Math.sign(x) || 1, len = i % 2 ? 0.04 : -0.04;
    S.push(['back', [[x * 0.8, 0.84, -0.36], [x * 1.05, 0.58, -0.62], [x * 1.2, 0.3, -0.66], [x * 1.35 + sg * 0.05, 0.1 + len, -0.6], [x * 1.45 + sg * 0.12, 0.06 + len, -0.48]], 0.13, 0.045]);
  }
  // Lọn hai bên phía sau tai: che mép mũ tóc khi nhìn nghiêng
  for (const s of [-1, 1]) for (const z of [-0.12, -0.32]) {
    S.push(['side', [[s * 0.47, 0.84, z], [s * 0.62, 0.6, z - 0.04], [s * 0.65, 0.38, z - 0.02], [s * 0.62 + s * 0.08, 0.24, z + 0.04]], 0.13, 0.045]);
  }
  return S;
}

function buildHair(color) {
  const root = new THREE.Group(); root.name = 'StyledHair';
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: gradTex() });
  // Nền da đầu: mũ cầu nghiêng ra sau (trán cao, gáy thấp)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
  cap.scale.set(0.585, 0.5, 0.57); cap.position.set(0, 0.47, -0.03); cap.rotation.x = -0.42;
  root.add(cap);
  // Mái và chỏm gần như đứng yên: gộp thành 1 khối (ít lệnh vẽ cho điện thoại); lọn sau gáy và tóc mai tách riêng để bay
  const parts = [], still = [];
  hairPlan().forEach(([kind, pts, w, th], k) => {
    const rel = pts.map((p) => [p[0] - pts[0][0], p[1] - pts[0][1], p[2] - pts[0][2]]);
    const geo = strandGeo(rel, w, th * 0.6, pts[0]);
    if (kind === 'bang' || kind === 'spike') { still.push(geo.translate(...pts[0])); return; }
    const piv = new THREE.Group(); piv.position.set(...pts[0]);
    piv.add(new THREE.Mesh(geo, mat)); root.add(piv);
    parts.push({ kind, piv, ph: k * 1.7 });
  });
  if (still.length) root.add(new THREE.Mesh(mergeGeometries(still), mat));
  // chỉ mũ tóc và khối mái đổ bóng; lọn bay thì không (đỡ gấp đôi lệnh vẽ trên điện thoại)
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.parent === root; o.frustumCulled = false; } });
  return { root, parts };
}

// ---------- Mắt anime ----------
function eyeTex(iris = '#2f4a9a') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  // tròng trắng
  x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(64, 70, 44, 50, 0, 0, Math.PI * 2); x.fill();
  // mống mắt lớn, đậm dần lên trên
  const g = x.createLinearGradient(0, 28, 0, 118); g.addColorStop(0, '#141a33'); g.addColorStop(0.55, iris); g.addColorStop(1, '#7fa6ff');
  x.fillStyle = g; x.beginPath(); x.ellipse(64, 74, 30, 40, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#0b0e1c'; x.beginPath(); x.ellipse(64, 72, 13, 18, 0, 0, Math.PI * 2); x.fill();
  // chấm sáng
  x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(50, 54, 10, 12, -0.4, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(76, 96, 5, 0, Math.PI * 2); x.fill();
  // mí trên dày + đuôi mắt
  x.strokeStyle = '#151824'; x.lineCap = 'round'; x.lineWidth = 11;
  x.beginPath(); x.ellipse(64, 72, 46, 50, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
  x.lineWidth = 7; x.beginPath(); x.moveTo(104, 40); x.lineTo(118, 30); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function browTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const x = c.getContext('2d'); x.strokeStyle = '#1d2233'; x.lineCap = 'round'; x.lineWidth = 9;
  x.beginPath(); x.moveTo(12, 22); x.quadraticCurveTo(60, 4, 116, 14); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildFace() {
  const g = new THREE.Group(); g.name = 'StyledFace';
  const eyeG = new THREE.PlaneGeometry(0.2, 0.22, 4, 1);
  const p = eyeG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getX(i) ** 2) * 0.9); // ôm theo má
  const eyeM = new THREE.MeshBasicMaterial({ map: eyeTex(), transparent: true, alphaTest: 0.2, polygonOffset: true, polygonOffsetFactor: -4 });
  const browM = new THREE.MeshBasicMaterial({ map: browTex(), transparent: true, alphaTest: 0.2, polygonOffset: true, polygonOffsetFactor: -4 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(eyeG, eyeM); e.position.set(s * 0.17, 0.35, 0.468); e.rotation.y = s * 0.2; e.scale.x = -s; g.add(e);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), browM); b.position.set(s * 0.17, 0.49, 0.47); b.rotation.set(0, s * 0.2, s * -0.12); b.scale.x = -s; g.add(b);
  }
  return g;
}

// Thu nhỏ mũi: kéo các đỉnh nhô ra giữa mặt về mặt phẳng má
function softenNose(mesh) {
  if (!mesh.userData.ownGeo) { mesh.geometry = mesh.geometry.clone(); mesh.userData.ownGeo = true; }
  const pos = mesh.geometry.attributes.position;
  const sk = mesh.skeleton, hi = sk.bones.findIndex((b) => b.name === 'head');
  const M = new THREE.Matrix4().multiplyMatrices(sk.boneInverses[hi], mesh.bindMatrix), Mi = M.clone().invert();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(M);
    if (Math.abs(v.x) < 0.17 && v.y > 0.06 && v.y < 0.33 && v.z > 0.4) {
      v.z = 0.41 + (v.z - 0.41) * 0.12; v.x *= 0.65;
      v.applyMatrix4(Mi); pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
}

// ---------- Gắn vào nhân vật ----------
const SHAPE = { head: 0.9, leg: 1.1 };
export function styleHero(actor, { hair = '#262d40', hood = false } = {}) {
  let headMesh = null, headBone = null;
  const bones = {};
  actor.obj.traverse((o) => {
    if (o.isSkinnedMesh && o.visible && /_Head(_Hooded)?$/.test(o.name)) headMesh = o;
    if (o.isBone) bones[o.name] = o;
  });
  headBone = bones.head;
  if (!headMesh || !headBone) return { update() {} };
  softenNose(headMesh);
  headMesh.material.userData.em = new THREE.Color('#4a3a33'); // da sáng, hồng hào hơn (setTint giữ màu nền này)
  headMesh.material.emissive?.copy(headMesh.material.userData.em);
  headBone.add(buildFace());
  const hairSet = hood ? null : buildHair(hair);
  if (hairSet) headBone.add(hairSet.root);

  // Chân dài hơn: nâng cả thân lên đúng phần chân dài thêm để bàn chân vẫn chạm đất
  const legs = ['upperlegl', 'upperlegr', 'upperleg.l', 'upperleg.r'].map((n) => bones[n]).filter(Boolean);
  const inner = actor.obj.children[0];
  actor.obj.updateMatrixWorld(true);
  const hip = legs[0] && actor.obj.worldToLocal(legs[0].getWorldPosition(new THREE.Vector3()));
  const foot = (bones.footl || bones['foot.l']) && actor.obj.worldToLocal((bones.footl || bones['foot.l']).getWorldPosition(new THREE.Vector3()));
  if (hip && foot) inner.position.y += (SHAPE.leg - 1) * (hip.y - foot.y) * 1.05;

  let t = 0, lift = 0;
  return {
    update(dt, speed = 0) {
      // đặt lại tỉ lệ sau khi hoạt ảnh đã chạy (hoạt ảnh có thể ghi đè scale)
      headBone.scale.setScalar(SHAPE.head);
      for (const l of legs) l.scale.set(1, SHAPE.leg, 1);
      if (!hairSet) return;
      t += dt; lift += ((Math.min(speed, 6) / 6) - lift) * Math.min(1, dt * 4);
      for (const p of hairSet.parts) {
        const w = Math.sin(t * (2.2 + lift * 4) + p.ph);
        if (p.kind === 'back') { p.piv.rotation.x = -lift * 0.55 - 0.04 + w * (0.05 + lift * 0.1); p.piv.rotation.z = w * 0.04; }
        else if (p.kind === 'side') { p.piv.rotation.x = -lift * 0.3 + w * 0.04; p.piv.rotation.z = w * 0.05; }
      }
    },
  };
}
