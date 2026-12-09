// Quái và boss low-poly tự dựng bằng hình khối Three.js (v1.38): mặt phẳng góc cạnh kiểu xếp giấy,
// không dùng mô hình có bản quyền. Loại: rồng, thú bốn chân (sói, báo, nhân sư), rắn nhiều đầu, chim lửa, người đá.
// Cùng giao diện với makeCreature (obj, play, update, top, busy, setTint, setGear, mouth) để world3d.js dùng chung.
import * as THREE from 'three';

const DUR = { attack: 0.9, hit: 0.35, die: 1.6, spawn: 1.2, taunt: 1.4 };

// Hình góc cạnh: lệch nhẹ các đỉnh (cùng vị trí thì lệch giống nhau để không hở) rồi tính pháp tuyến phẳng
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
function facet(geo, jit = 0.12, seed = 7) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, R = seeded(seed), map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = map.get(k); if (!d) { d = [(R() - 0.5) * jit, (R() - 0.5) * jit, (R() - 0.5) * jit]; map.set(k, d); }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g.computeVertexNormals();
  return g;
}
const G = {
  ico: facet(new THREE.IcosahedronGeometry(1, 0), 0.16, 3),
  ico1: facet(new THREE.IcosahedronGeometry(1, 1), 0.1, 5),
  oct: facet(new THREE.OctahedronGeometry(1, 0), 0.05, 9),
  cone: facet(new THREE.ConeGeometry(1, 1, 4), 0.02, 11),
  cone5: facet(new THREE.ConeGeometry(1, 1, 5), 0.04, 13),
  box: facet(new THREE.BoxGeometry(1, 1, 1), 0.04, 17),
  limb: facet(new THREE.CylinderGeometry(0.7, 1, 1, 5).translate(0, -0.5, 0), 0.05, 19), // đỉnh ở gốc, kéo xuống
  seg: facet(new THREE.CylinderGeometry(0.75, 1, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), 0.05, 23), // đốt kéo về phía sau
  snout: facet(new THREE.CylinderGeometry(0.45, 1, 1, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).translate(0, 0, 0.5), 0.03, 29),
};

// Khung chung: trả về đối tượng quái với vòng lặp hoạt ảnh
function rigged(root, rig, parts, mats, pose, { height, mouthPart = null } = {}) {
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root);
  const s = height / Math.max(0.01, bb.max.y - Math.min(0, bb.min.y));
  rig.scale.setScalar(s);
  const rest = new Map(parts.map((o) => [o, { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() }]));
  let state = 'idle', st = 0, t = Math.random() * 10, once = false, cb = null, speed = 1;
  const glow = mouthPart ? new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0 })) : null;
  if (glow) mouthPart.add(glow);
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, x), 3);
  const v = new THREE.Vector3();
  return {
    obj: root, top: bb.max.y * s,
    get anim() { return state; },
    play(name, { once: o = false, then = null, speed: sp = 1 } = {}) {
      const n = { Idle: 'idle', Walk: 'walk' }[name] || name;
      if (n === state && !o) { speed = sp; return; }
      state = n; st = 0; once = o; cb = then; speed = sp;
    },
    update(dt) {
      t += dt * speed; st += dt;
      const d = DUR[state];
      if (once && d && st >= d && state !== 'die') { const c = cb; cb = null; once = false; state = 'idle'; st = 0; if (c) c(); }
      for (const [o, r] of rest) { o.position.copy(r.p); o.rotation.copy(r.r); o.scale.copy(r.s); }
      rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.setScalar(s);
      const k = d ? Math.min(1, st / d) : 0;
      const a = { state, st, t, k, pulse: Math.sin(k * Math.PI), walk: state === 'walk' };
      pose(a);
      if (glow) { const on = state === 'attack' ? a.pulse : 0; glow.material.opacity = on; glow.scale.setScalar(1 + on * 1.6); }
      if (state === 'hit') { rig.position.z -= a.pulse * 0.3; rig.rotation.x -= a.pulse * 0.1; }
      if (state === 'die') { const e = ease(st / DUR.die); rig.rotation.z = e * 1.35; rig.position.y -= e * 0.3; rig.scale.setScalar(s * (1 - e * 0.85)); }
      if (state === 'spawn') rig.scale.setScalar(s * (0.2 + 0.8 * ease(st / DUR.spawn)));
    },
    busy() { return once && state !== 'idle' && state !== 'walk'; },
    setTint(k) { for (const m of mats) m.emissive.setRGB(k * 0.9 + (m.userData.em?.r || 0), k * 0.25 + (m.userData.em?.g || 0), k * 0.2 + (m.userData.em?.b || 0)); },
    setGear() {},
    mouth() { return glow ? glow.getWorldPosition(v) : null; },
  };
}

function kit() {
  const mats = [], parts = [];
  const mat = (c, o = {}) => { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o }); if (o.emissive) m.userData.em = new THREE.Color(o.emissive); mats.push(m); return m; };
  const add = (parent, geo, m, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; parent.add(o); return o;
  };
  const grp = (parent, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); parent.add(g); parts.push(g); return g; };
  return { mats, parts, mat, add, grp };
}

// Cánh màng kiểu dơi: xương cánh tay, cẳng, 4 ngón toả ra; màng là các tấm tam giác lệch nhau để bắt sáng từng mặt
function batWing(K, parent, sd, m, mb, size = 1) {
  const W = K.grp(parent);
  const pts = [[0, 0, 0], [sd * 1.2 * size, 1.25 * size, -0.2 * size], [sd * 2.3 * size, 2.0 * size, -0.55 * size]];
  K.add(W, G.limb, mb, pts[0], [0.12, 1.75 * size, 0.12], [0, 0, sd * -0.75]);
  K.add(W, G.limb, mb, pts[1], [0.09, 1.35 * size, 0.09], [0.2, 0, sd * -1.0]);
  const wrist = pts[2];
  const tips = [[sd * 3.4, 2.35, -1.1], [sd * 3.6, 1.4, -1.6], [sd * 3.1, 0.35, -1.9], [sd * 2.1, -0.45, -1.8]].map((q) => q.map((v) => v * size));
  for (const tp of tips) {
    const dx = tp[0] - wrist[0], dy = tp[1] - wrist[1], dz = tp[2] - wrist[2], L = Math.hypot(dx, dy, dz);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * size, 0.06 * size, L, 4).translate(0, L / 2, 0), mb);
    b.position.set(...wrist); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); b.castShadow = true; W.add(b);
  }
  const root2 = [0, -0.25 * size, -1.35 * size];
  const P = [wrist, ...tips, root2];
  const pos = [];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1];
    // điểm gãy giữa hai ngón lõm vào để màng có nếp
    const mid = [(a[0] + b[0]) / 2 * 0.86 + wrist[0] * 0.14, (a[1] + b[1]) / 2 * 0.86 + wrist[1] * 0.14 - 0.12 * size, (a[2] + b[2]) / 2 + 0.12 * size];
    pos.push(...wrist, ...a, ...mid, ...wrist, ...mid, ...b);
  }
  pos.push(...wrist, ...tips[3], ...root2, ...[0, 0, 0], ...wrist, ...root2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const mem = new THREE.Mesh(g, m); mem.castShadow = true; W.add(mem);
  return W;
}

// ---------- Rồng: ngực vạm vỡ, cổ chữ S, đầu nhiều góc với sừng cong, cánh màng lớn dựng cao, đuôi gai ----------
export function makeDragon({ height = 4.4, color = '#b5473c', dark = '#7d2c2a', belly = '#e0a35f', horn = '#f1e4cc', eye = '#ffe27a' } = {}) {
  const K = kit();
  const mB = K.mat(color), mD = K.mat(dark), mBe = K.mat(belly), mH = K.mat(horn), mW = K.mat(color, { side: THREE.DoubleSide, emissive: '#2a0806' });
  const mE = new THREE.MeshBasicMaterial({ color: eye });
  const root = new THREE.Group(), rig = K.grp(root);
  const body = K.grp(rig, [0, 1.75, 0]);
  K.add(body, G.ico1, mB, [0, 0.05, 0.35], [1.0, 0.95, 1.15]);          // ngực
  K.add(body, G.ico1, mB, [0, -0.05, -0.85], [0.85, 0.8, 0.95]);        // hông
  K.add(body, G.ico, mBe, [0, -0.42, 0.3], [0.72, 0.5, 1.0]);           // bụng
  for (let i = 0; i < 7; i++) K.add(body, G.cone, mD, [0, 0.95 - Math.abs(i - 2) * 0.07, 0.9 - i * 0.36], [0.12, 0.34 - i * 0.02, 0.2], [-0.35, 0, 0]);
  // cổ chữ S: 3 đốt nghiêng lên rồi cúi về trước
  const n1 = K.grp(body, [0, 0.45, 1.05], [-0.75, 0, 0]);
  K.add(n1, G.seg, mB, [0, 0, 0], [0.42, 0.42, -0.75]);
  const n2 = K.grp(n1, [0, 0, 0.7], [-0.25, 0, 0]);
  K.add(n2, G.seg, mB, [0, 0, 0], [0.34, 0.36, -0.65]);
  for (let i = 0; i < 2; i++) K.add(n2, G.cone, mD, [0, 0.33, 0.15 + i * 0.3], [0.08, 0.22, 0.14], [-0.5, 0, 0]);
  const n3 = K.grp(n2, [0, 0, 0.6], [0.65, 0, 0]);
  K.add(n3, G.seg, mB, [0, 0, 0], [0.3, 0.3, -0.45]);
  // đầu
  const head = K.grp(n3, [0, 0.05, 0.45], [0.35, 0, 0]);
  K.add(head, G.ico, mB, [0, 0.06, 0], [0.38, 0.33, 0.42]);
  K.add(head, G.snout, mB, [0, -0.02, 0.15], [0.3, 0.24, 0.8]);
  K.add(head, G.box, mD, [0, 0.2, 0.25], [0.42, 0.1, 0.4], [0.12, 0, 0]); // gờ mày
  const jaw = K.grp(head, [0, -0.17, 0.12]);
  K.add(jaw, G.snout, mBe, [0, -0.03, 0], [0.24, 0.12, 0.74]);
  for (const sd of [-1, 1]) {
    K.add(head, G.cone, mH, [sd * 0.2, 0.3, -0.25], [0.08, 0.95, 0.08], [-1.25, 0, sd * -0.28]); // sừng lớn cong ra sau
    K.add(head, G.cone, mH, [sd * 0.3, 0.08, -0.18], [0.05, 0.45, 0.05], [-1.45, 0, sd * -0.9]);  // sừng má
    K.add(head, G.cone, mH, [sd * 0.1, -0.12, 0.88], [0.035, 0.14, 0.035], [Math.PI, 0, 0]);       // nanh
    const e = new THREE.Mesh(G.oct, mE); e.position.set(sd * 0.2, 0.15, 0.32); e.scale.set(0.06, 0.035, 0.05); head.add(e);
  }
  // chân: trước thẳng, sau gập, bàn có vuốt
  const legs = [];
  for (const [x, z, back] of [[-0.62, 0.65, 0], [0.62, 0.65, 0], [-0.68, -0.95, 1], [0.68, -0.95, 1]]) {
    const L = K.grp(body, [x, -0.25, z]);
    K.add(L, G.ico, mB, [0, -0.15, 0], back ? [0.36, 0.55, 0.5] : [0.28, 0.45, 0.32]);
    const low = K.grp(L, [0, -0.6, back ? -0.15 : 0.05], [back ? 0.35 : -0.1, 0, 0]);
    K.add(low, G.limb, mB, [0, 0, 0], [0.16, 0.85, 0.18]);
    const foot = K.grp(low, [0, -0.85, 0.1]);
    K.add(foot, G.box, mD, [0, 0, 0.1], [0.32, 0.14, 0.42]);
    for (const c of [-0.1, 0, 0.1]) K.add(foot, G.cone, mH, [c, -0.02, 0.36], [0.035, 0.16, 0.035], [Math.PI / 2, 0, 0]);
    legs.push(L);
  }
  // đuôi 6 đốt, chóp hình mũi giáo
  const tail = []; let par = body, tz = -1.55;
  for (let i = 0; i < 6; i++) {
    const g = K.grp(par, [0, i === 0 ? -0.05 : 0, tz], [i === 0 ? 0.35 : -0.08, 0, 0]);
    const r = 0.42 - i * 0.06;
    K.add(g, G.seg, mB, [0, 0, 0], [r, r * 0.9, 0.62]);
    K.add(g, G.cone, mD, [0, r * 0.85, -0.25], [0.06, 0.2, 0.12], [-0.4, 0, 0]);
    if (i === 5) K.add(g, G.oct, mD, [0, 0, -0.85], [0.3, 0.05, 0.42]);
    tail.push(g); par = g; tz = -0.6;
  }
  // cánh dựng cao, gập nhẹ ra sau như tượng
  const wings = [-1, 1].map((sd) => {
    const W = K.grp(body, [sd * 0.55, 0.6, 0.35], [0.35, sd * 0.25, 0]);
    batWing(K, W, sd, mW, mD, 1.05);
    return W;
  });
  return rigged(root, rig, K.parts, K.mats, (a) => {
    const br = Math.sin(a.t * 1.6);
    body.position.y += br * 0.05 + (a.walk ? Math.abs(Math.sin(a.t * 5)) * 0.08 : 0);
    const flap = a.state === 'taunt' ? Math.sin(a.st * 12) * 0.55 : Math.sin(a.t * (a.walk ? 4 : 1.3)) * (a.walk ? 0.25 : 0.08);
    wings.forEach((W, i) => { W.rotation.z += (i ? -1 : 1) * flap; W.rotation.y += (i ? -1 : 1) * (a.state === 'taunt' ? 0.4 * a.pulse : 0); });
    tail.forEach((g, i) => { g.rotation.y += Math.sin(a.t * 1.7 - i * 0.6) * 0.16; });
    legs.forEach((L, i) => { if (a.walk) L.rotation.x += Math.sin(a.t * 5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.4; });
    n1.rotation.x += br * 0.03; head.rotation.x += br * 0.04; jaw.rotation.x += 0.04 + Math.max(0, br) * 0.04;
    if (a.state === 'attack') { n1.rotation.x += a.pulse * 0.45; n3.rotation.x += a.pulse * 0.3; jaw.rotation.x += a.pulse * 0.75; rig.position.z += a.pulse * 0.3; }
    if (a.state === 'taunt') { n1.rotation.x -= a.pulse * 0.35; head.rotation.x -= a.pulse * 0.45; jaw.rotation.x += a.pulse * 0.6; body.rotation.x -= a.pulse * 0.15; }
  }, { height, mouthPart: jaw });
}

// ---------- Thú bốn chân: sói, báo, nhân sư ----------
export function makeQuad({ kind = 'wolf', height = 1.4, color = '#8a8f99', dark = '#5b606a', light = '#d9dde3' } = {}) {
  const K = kit();
  const mB = K.mat(color), mD = K.mat(dark), mL = K.mat(light);
  const sph = kind === 'sphinx', cat = kind === 'jaguar' || sph;
  const root = new THREE.Group(), rig = K.grp(root);
  const body = K.grp(rig, [0, 1.0, 0]);
  K.add(body, G.ico, mB, [0, 0.05, 0.35], [0.5, 0.48, 0.62]);
  K.add(body, G.ico, mB, [0, 0, -0.4], [0.42, 0.42, 0.6]);
  K.add(body, G.ico, mL, [0, -0.25, 0.2], [0.34, 0.24, 0.6]);
  if (kind === 'wolf') for (let i = 0; i < 4; i++) K.add(body, G.cone, mD, [0, 0.42, 0.55 - i * 0.22], [0.1, 0.24, 0.12], [-0.6, 0, 0]); // bờm
  if (kind === 'jaguar') for (let i = 0; i < 10; i++) K.add(body, G.oct, mD, [((i * 37) % 7 - 3) * 0.11, 0.38 - (i % 3) * 0.12, 0.6 - i * 0.12], [0.08, 0.03, 0.08]); // đốm
  const neck = K.grp(body, [0, 0.25, 0.75], [-0.5, 0, 0]);
  K.add(neck, G.seg, mB, [0, 0, 0], [0.28, 0.3, -0.4]);
  const head = K.grp(neck, [0, 0, 0.42], [0.55, 0, 0]);
  K.add(head, G.ico, sph ? mL : mB, [0, 0.05, 0], [0.3, 0.28, 0.3]);
  K.add(head, G.snout, sph ? mL : mB, [0, -0.04, 0.12], cat ? [0.2, 0.17, 0.3] : [0.18, 0.15, 0.46]);
  K.add(head, G.oct, mD, [0, 0.0, cat ? 0.42 : 0.58], [0.05, 0.04, 0.04]);
  if (sph) { // khăn trùm sọc + râu cằm
    K.add(head, G.box, mL, [0, 0.22, -0.05], [0.66, 0.2, 0.46]);
    for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) K.add(head, G.box, j % 2 ? mD : mL, [sd * 0.32, -0.05 - j * 0.15, -0.08], [0.12, 0.14, 0.32]);
    K.add(head, G.box, mD, [0, -0.32, 0.12], [0.08, 0.28, 0.08]);
  } else for (const sd of [-1, 1]) K.add(head, G.cone, mD, [sd * 0.16, 0.32, -0.05], [0.08, 0.24, 0.06], [-0.2, 0, sd * -0.25]);
  const eyeM = new THREE.MeshBasicMaterial({ color: sph ? '#6fe0ff' : '#ffd25a' });
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(G.oct, eyeM); e.position.set(sd * 0.13, 0.1, 0.24); e.scale.setScalar(0.035); head.add(e); }
  const legs = [];
  for (const [x, z] of [[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.6], [0.3, -0.6]]) {
    const L = K.grp(body, [x, -0.15, z]);
    K.add(L, G.ico, mB, [0, -0.08, 0], [0.2, 0.28, 0.22]);
    K.add(L, G.limb, mB, [0, 0, 0], [0.18, 0.44, 0.2]);
    const low = K.grp(L, [0, -0.42, 0]);
    K.add(low, G.limb, mB, [0, 0, 0], [0.13, 0.32, 0.14]);
    K.add(low, G.box, mD, [0, -0.34, 0.06], [0.2, 0.1, 0.26]);
    legs.push(L);
  }
  const tail = []; let par = body, tz = -0.9;
  for (let i = 0; i < 3; i++) { const g = K.grp(par, [0, i ? 0 : 0.15, tz], [i ? 0.25 : -0.5, 0, 0]); K.add(g, G.seg, i === 2 && kind === 'wolf' ? mL : mB, [0, 0, 0], [0.1 - i * 0.015, 0.1, 0.35]); tail.push(g); par = g; tz = -0.33; }
  return rigged(root, rig, K.parts, K.mats, (a) => {
    const br = Math.sin(a.t * 2);
    body.position.y += br * 0.02 + (a.walk ? Math.abs(Math.sin(a.t * 7)) * 0.06 : 0);
    legs.forEach((L, i) => { if (a.walk) L.rotation.x += Math.sin(a.t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55; });
    tail.forEach((g, i) => { g.rotation.y += Math.sin(a.t * 3 - i) * 0.3; });
    head.rotation.x += br * 0.04;
    if (a.state === 'attack') { body.position.z += a.pulse * 0.5; body.rotation.x += a.pulse * 0.2; neck.rotation.x += a.pulse * 0.3; }
    if (a.state === 'taunt') { body.rotation.x -= a.pulse * 0.35; legs[0].rotation.x -= a.pulse * 0.8; legs[1].rotation.x -= a.pulse * 0.8; head.rotation.x -= a.pulse * 0.4; }
  }, { height, mouthPart: head });
}

// ---------- Rắn nhiều đầu (Xà Vương): thân cuộn, ba cổ dựng, mang bành ----------
export function makeSerpent({ height = 4, heads = 3, color = '#3f8f86', dark = '#25524e', light = '#e6c46a', hood = '#7a3fa0' } = {}) {
  const K = kit();
  const mB = K.mat(color), mD = K.mat(dark), mL = K.mat(light), mH = K.mat(hood, { side: THREE.DoubleSide });
  const root = new THREE.Group(), rig = K.grp(root);
  const coil = K.grp(rig);
  for (let i = 0; i < 16; i++) { const a = i * 0.62, r = 1.25 - i * 0.03; K.add(coil, G.ico, i % 2 ? mB : mD, [Math.cos(a) * r, 0.32 + i * 0.03, Math.sin(a) * r], [0.42 - i * 0.008, 0.36, 0.42]); }
  const trunk = K.grp(rig, [0, 0.5, 0.2]);
  for (let i = 0; i < 4; i++) K.add(trunk, G.ico, i % 2 ? mB : mD, [0, 0.35 + i * 0.45, 0.25 - i * 0.05], [0.42, 0.34, 0.4]);
  K.add(trunk, G.ico, mL, [0, 1.0, 0.5], [0.25, 0.8, 0.12]);
  const necks = [];
  for (let h = 0; h < heads; h++) {
    const off = heads === 1 ? 0 : (h / (heads - 1) - 0.5) * 2;
    const nk = K.grp(trunk, [off * 0.25, 1.95, 0.1], [0, 0, -off * 0.45]);
    K.add(nk, G.limb, mB, [0, 0.95, 0], [0.2, 0.95, 0.22]);
    K.add(nk, G.oct, mH, [0, 0.75, -0.05], [0.55, 0.55, 0.08]); // mang bành
    const hd = K.grp(nk, [0, 1.05, 0.08], [0.25, 0, 0]);
    K.add(hd, G.ico, mB, [0, 0, 0], [0.22, 0.17, 0.26]);
    K.add(hd, G.snout, mB, [0, -0.02, 0.1], [0.16, 0.1, 0.32]);
    K.add(hd, G.cone, mL, [0, 0.2, -0.05], [0.05, 0.25, 0.05], [-0.6, 0, 0]);
    const eyeM = new THREE.MeshBasicMaterial({ color: '#ffef7a' });
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(G.oct, eyeM); e.position.set(sd * 0.11, 0.07, 0.16); e.scale.setScalar(0.03); hd.add(e); }
    necks.push([nk, hd]);
  }
  return rigged(root, rig, K.parts, K.mats, (a) => {
    necks.forEach(([nk, hd], i) => { nk.rotation.z += Math.sin(a.t * 1.4 + i * 2) * 0.12; nk.rotation.x += Math.sin(a.t * 1.1 + i) * 0.08; hd.rotation.y += Math.sin(a.t * 2 + i) * 0.2; });
    coil.rotation.y = Math.sin(a.t * 0.6) * 0.08;
    trunk.rotation.x += Math.sin(a.t * 1.2) * 0.04;
    if (a.state === 'attack') necks.forEach(([nk]) => { nk.rotation.x += a.pulse * 0.9; });
    if (a.state === 'taunt') { trunk.position.y += a.pulse * 0.3; necks.forEach(([nk], i) => { nk.rotation.z += (i - 1) * a.pulse * 0.4; }); }
  }, { height, mouthPart: necks[Math.floor(heads / 2)][1] });
}

// ---------- Chim lớn: phượng hoàng lửa, hạc mây (bay lơ lửng) ----------
export function makeBird({ height = 3.4, color = '#ff7a2a', dark = '#c2371f', light = '#ffd36b', beak = '#ffe9a8' } = {}) {
  const K = kit();
  const mB = K.mat(color, { emissive: '#3a0e00' }), mD = K.mat(dark), mL = K.mat(light, { emissive: '#2a1a00' }), mK = K.mat(beak);
  const mW = K.mat(color, { side: THREE.DoubleSide, emissive: '#3a0e00' });
  const root = new THREE.Group(), rig = K.grp(root);
  const body = K.grp(rig, [0, 1.6, 0], [0.35, 0, 0]);
  K.add(body, G.ico, mB, [0, 0, 0], [0.55, 0.6, 0.9]);
  K.add(body, G.ico, mL, [0, -0.15, 0.35], [0.4, 0.42, 0.5]);
  const neck = K.grp(body, [0, 0.35, 0.65], [-0.9, 0, 0]);
  K.add(neck, G.seg, mB, [0, 0, 0], [0.2, 0.22, -0.65]);
  const head = K.grp(neck, [0, 0, 0.62], [0.9, 0, 0]);
  K.add(head, G.ico, mB, [0, 0, 0], [0.24, 0.22, 0.28]);
  K.add(head, G.cone, mK, [0, -0.03, 0.38], [0.08, 0.42, 0.08], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) K.add(head, G.cone, i % 2 ? mL : mD, [0, 0.2, -0.1 - i * 0.08], [0.05, 0.45 - i * 0.06, 0.05], [-1.0 - i * 0.18, 0, 0]); // mào
  const eyeM = new THREE.MeshBasicMaterial({ color: '#fff7c2' });
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(G.oct, eyeM); e.position.set(sd * 0.14, 0.05, 0.15); e.scale.setScalar(0.035); head.add(e); }
  const wings = [-1, 1].map((sd) => {
    const W = K.grp(body, [sd * 0.45, 0.25, 0.1]);
    for (let i = 0; i < 6; i++) { // lông cánh xoè, dài dần ra ngoài
      const L = 0.9 + i * 0.32;
      K.add(W, G.cone, i % 2 ? mW : mL, [sd * (0.25 + i * 0.32), 0.05 + i * 0.05, -0.15 - i * 0.12], [0.34, L, 0.06], [Math.PI / 2 - 0.2, 0, sd * (-1.25 + i * 0.07)]);
    }
    return W;
  });
  const tail = K.grp(body, [0, -0.05, -0.8], [0.4, 0, 0]);
  for (let i = 0; i < 5; i++) K.add(tail, G.cone, i % 2 ? mL : mD, [(i - 2) * 0.12, 0, -0.6], [0.08, 1.4 + (i === 2 ? 0.6 : 0), 0.03], [-Math.PI / 2, 0, (i - 2) * 0.18]);
  const legs = [-1, 1].map((sd) => { const L = K.grp(body, [sd * 0.2, -0.5, 0]); K.add(L, G.limb, mK, [0, 0, 0], [0.05, 0.6, 0.05]); return L; });
  return rigged(root, rig, K.parts, K.mats, (a) => {
    const f = Math.sin(a.t * (a.state === 'attack' ? 10 : 4.2));
    wings[0].rotation.z += f * 0.55 + 0.25; wings[1].rotation.z -= f * 0.55 + 0.25;
    body.position.y += Math.sin(a.t * 2) * 0.12;
    tail.rotation.y += Math.sin(a.t * 1.5) * 0.15;
    legs.forEach((L) => { L.rotation.x += 0.4; });
    if (a.state === 'attack') { body.position.z += a.pulse * 0.6; neck.rotation.x += a.pulse * 0.5; }
    if (a.state === 'taunt') { body.rotation.x -= a.pulse * 0.4; wings[0].rotation.z += a.pulse * 0.5; wings[1].rotation.z -= a.pulse * 0.5; }
  }, { height, mouthPart: head });
}

// ---------- Người đá / người băng: khối đá xếp, tinh thể trên vai ----------
export function makeGolem({ height = 3.8, color = '#9fc6dc', dark = '#5c8aa8', crystal = '#d8f4ff' } = {}) {
  const K = kit();
  const mB = K.mat(color), mD = K.mat(dark), mC = K.mat(crystal, { emissive: '#1d4a66' });
  const root = new THREE.Group(), rig = K.grp(root);
  const body = K.grp(rig, [0, 1.7, 0]);
  K.add(body, G.ico, mB, [0, 0.2, 0], [0.95, 0.85, 0.7]);
  K.add(body, G.ico, mD, [0, -0.55, 0], [0.62, 0.45, 0.52]);
  for (const [x, y, z, s] of [[-0.6, 0.75, -0.1, 0.5], [0.55, 0.8, 0, 0.55], [0.15, 0.95, -0.35, 0.4]]) K.add(body, G.oct, mC, [x, y, z], [0.14 * s * 2, 0.5 * s * 2, 0.14 * s * 2], [0.2, 0, x * 0.4]);
  const head = K.grp(body, [0, 0.9, 0.25]);
  K.add(head, G.ico, mB, [0, 0.1, 0], [0.34, 0.3, 0.32]);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#7fe8ff' });
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(G.box, eyeM); e.position.set(sd * 0.12, 0.12, 0.28); e.scale.set(0.1, 0.04, 0.03); head.add(e); }
  const arms = [-1, 1].map((sd) => {
    const A = K.grp(body, [sd * 1.0, 0.35, 0]);
    K.add(A, G.ico, mD, [0, 0, 0], [0.36, 0.34, 0.36]);
    K.add(A, G.ico, mB, [sd * 0.1, -0.6, 0.05], [0.3, 0.45, 0.3]);
    K.add(A, G.ico, mD, [sd * 0.12, -1.25, 0.12], [0.42, 0.38, 0.42]); // nắm tay
    return A;
  });
  const legs = [-1, 1].map((sd) => { const L = K.grp(body, [sd * 0.38, -0.8, 0]); K.add(L, G.ico, mB, [0, -0.35, 0], [0.32, 0.45, 0.34]); K.add(L, G.box, mD, [0, -0.85, 0.08], [0.42, 0.22, 0.55]); return L; });
  return rigged(root, rig, K.parts, K.mats, (a) => {
    body.position.y += Math.sin(a.t * 1.4) * 0.03 + (a.walk ? Math.abs(Math.sin(a.t * 3)) * 0.1 : 0);
    if (a.walk) { legs[0].rotation.x += Math.sin(a.t * 3) * 0.4; legs[1].rotation.x -= Math.sin(a.t * 3) * 0.4; arms[0].rotation.x -= Math.sin(a.t * 3) * 0.3; arms[1].rotation.x += Math.sin(a.t * 3) * 0.3; }
    if (a.state === 'attack') { arms[0].rotation.x -= a.pulse * 1.6; arms[1].rotation.x -= a.pulse * 1.6; body.rotation.x += a.pulse * 0.25; }
    if (a.state === 'taunt') { arms[0].rotation.z -= a.pulse * 1.2; arms[1].rotation.z += a.pulse * 1.2; head.rotation.x -= a.pulse * 0.3; }
  }, { height });
}

export function makeBeast(def) {
  const o = { height: def.h, ...(def.colors || {}) };
  if (def.build === 'dragon') return makeDragon(o);
  if (def.build === 'serpent') return makeSerpent(o);
  if (def.build === 'bird') return makeBird(o);
  if (def.build === 'golem') return makeGolem(o);
  return makeQuad({ ...o, kind: def.build.split(':')[1] || 'wolf' });
}
