// Rồng Cổ Đại (boss Đền Bóng Tối): dựng hoàn toàn bằng hình khối Three.js, không dùng mô hình có bản quyền.
// Cùng giao diện với makeCreature (obj, play, update, top, busy, setTint, setGear) để world3d.js dùng như quái khác.
import * as THREE from 'three';

const DUR = { attack: 0.9, hit: 0.35, die: 1.6, spawn: 1.2, taunt: 1.4 };

export function makeDragon({ height = 4.2, color = '#b23a3a', belly = '#f0b25a', wing = '#e0736a', eye = '#ffe27a' } = {}) {
  const mats = [];
  const lam = (c, o = {}) => { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o }); mats.push(m); return m; };
  const mBody = lam(color), mBelly = lam(belly), mWing = lam(wing, { side: THREE.DoubleSide, emissive: '#8a3a34' }), mHorn = lam('#f4ead6');
  const mEye = new THREE.MeshBasicMaterial({ color: eye });
  const mesh = (g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o; };
  const ICO = new THREE.IcosahedronGeometry(1, 1), CONE = new THREE.ConeGeometry(1, 1, 6), BOXG = new THREE.BoxGeometry(1, 1, 1);

  const root = new THREE.Group();
  const rig = new THREE.Group(); root.add(rig); // co giãn toàn thân
  // thân + bụng
  const body = new THREE.Group(); body.position.set(0, 1.55, 0); rig.add(body);
  body.add(mesh(ICO, mBody, 0, 0, 0, 1.05, 0.85, 1.55));
  body.add(mesh(ICO, mBelly, 0, -0.32, 0.25, 0.78, 0.55, 1.2));
  // gai lưng
  for (let i = 0; i < 6; i++) { const s = mesh(CONE, mHorn, 0, 0.78 - Math.abs(i - 2) * 0.06, 0.9 - i * 0.42, 0.14, 0.38, 0.14); body.add(s); }
  // cổ (3 đốt) + đầu
  const neck = new THREE.Group(); neck.position.set(0, 0.35, 1.2); body.add(neck);
  const n1 = mesh(ICO, mBody, 0, 0.35, 0.2, 0.42, 0.5, 0.42); neck.add(n1);
  const neck2 = new THREE.Group(); neck2.position.set(0, 0.75, 0.35); neck.add(neck2);
  neck2.add(mesh(ICO, mBody, 0, 0.25, 0.1, 0.36, 0.45, 0.36));
  const head = new THREE.Group(); head.position.set(0, 0.7, 0.35); neck2.add(head);
  head.add(mesh(ICO, mBody, 0, 0, 0, 0.5, 0.42, 0.62));
  head.add(mesh(BOXG, mBody, 0, -0.08, 0.55, 0.52, 0.3, 0.7)); // mõm trên
  const jaw = new THREE.Group(); jaw.position.set(0, -0.22, 0.25); head.add(jaw);
  jaw.add(mesh(BOXG, mBelly, 0, -0.04, 0.32, 0.44, 0.14, 0.62));
  for (const sd of [-1, 1]) {
    head.add(mesh(CONE, mHorn, sd * 0.28, 0.38, -0.3, 0.09, 0.62, 0.09).rotateX(-0.9).rotateZ(sd * -0.25));
    head.add(mesh(ICO, mEye, sd * 0.27, 0.12, 0.32, 0.08, 0.06, 0.06));
    head.add(mesh(CONE, mHorn, sd * 0.16, -0.18, 0.82, 0.04, 0.12, 0.04).rotateX(Math.PI)); // răng nanh
  }
  // đuôi (4 đốt nối nhau để quẫy)
  const tail = [];
  let parent = body, tz = -1.35;
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); g.position.set(0, i === 0 ? -0.05 : 0, tz); parent.add(g);
    const s = 0.5 - i * 0.1;
    g.add(mesh(ICO, mBody, 0, 0, -0.35, s, s * 0.8, 0.55));
    if (i === 3) g.add(mesh(CONE, mHorn, 0, 0, -0.95, 0.22, 0.6, 0.08).rotateX(-Math.PI / 2));
    tail.push(g); parent = g; tz = -0.62;
  }
  // chân
  const legs = [];
  for (const [x, z] of [[-0.7, 0.7], [0.7, 0.7], [-0.72, -0.75], [0.72, -0.75]]) {
    const L = new THREE.Group(); L.position.set(x, -0.35, z); body.add(L);
    L.add(mesh(ICO, mBody, 0, -0.4, 0, 0.3, 0.55, 0.32));
    L.add(mesh(BOXG, mBelly, 0, -1.0, 0.12, 0.34, 0.18, 0.5));
    legs.push(L);
  }
  // cánh: tam giác màng + xương cánh
  const wings = [];
  for (const sd of [-1, 1]) {
    const W = new THREE.Group(); W.position.set(sd * 0.75, 0.55, 0.25); body.add(W);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, sd * 3.6, 1.2, -0.2, sd * 3.0, -0.1, -2.0, 0, 0, 0, sd * 3.0, -0.1, -2.0, sd * 1.1, -0.2, -1.7], 3));
    g.computeVertexNormals();
    const mem = new THREE.Mesh(g, mWing); mem.castShadow = true; W.add(mem);
    W.add(mesh(CONE, mHorn, sd * 1.8, 0.6, -0.1, 0.08, 3.8, 0.08).rotateZ(sd * -1.25));
    wings.push(W);
  }
  // vầng lửa trong miệng (hiện khi phun lửa)
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0 }));
  glow.position.set(0, -0.1, 0.85); head.add(glow);

  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root);
  const s = height / Math.max(0.01, bb.max.y - bb.min.y);
  rig.scale.setScalar(s);
  const top = (bb.max.y) * s;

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
    const k = d ? Math.min(1, st / d) : 0, pulse = Math.sin(k * Math.PI);
    const walk = state === 'walk';
    // thở, vỗ cánh chậm, quẫy đuôi
    const br = Math.sin(t * 1.6);
    body.position.y = 1.55 + br * 0.05 + (walk ? Math.abs(Math.sin(t * 5)) * 0.08 : 0);
    body.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.setScalar(s);
    const flap = state === 'taunt' ? Math.sin(st * 12) * 0.9 : Math.sin(t * (walk ? 4 : 1.4)) * (walk ? 0.35 : 0.18);
    wings[0].rotation.set(0, 0.2, -0.55 + flap); wings[1].rotation.set(0, -0.2, 0.55 - flap);
    tail.forEach((g, i) => { g.rotation.y = Math.sin(t * 1.8 - i * 0.7) * 0.22; g.rotation.x = 0.08; });
    legs.forEach((L, i) => { L.rotation.x = walk ? Math.sin(t * 5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.45 : 0; });
    neck.rotation.x = -0.15 + br * 0.04; neck2.rotation.x = -0.1; head.rotation.set(0.15 + br * 0.03, 0, 0);
    jaw.rotation.x = 0.05 + Math.max(0, br) * 0.05;
    glow.material.opacity = 0;
    if (state === 'attack') { // rướn cổ, há miệng phun lửa
      neck.rotation.x = -0.15 + pulse * 0.55; head.rotation.x = 0.15 + pulse * 0.25; jaw.rotation.x = 0.05 + pulse * 0.7;
      glow.material.opacity = pulse; glow.scale.setScalar(1 + pulse * 1.5);
      rig.position.z = pulse * 0.25;
    }
    if (state === 'taunt') { neck.rotation.x = -0.5 * pulse; head.rotation.x = -0.35 * pulse; jaw.rotation.x = 0.6 * pulse; rig.position.y = pulse * 0.25; }
    if (state === 'hit') { rig.position.z = -pulse * 0.3; rig.rotation.x = -pulse * 0.12; }
    if (state === 'die') { const e = ease(st / DUR.die); rig.rotation.z = e * 1.3; rig.position.y = -e * 0.4; rig.scale.setScalar(s * (1 - e * 0.85)); }
    if (state === 'spawn') rig.scale.setScalar(s * (0.2 + 0.8 * ease(st / DUR.spawn)));
  }
  // vị trí miệng (để vẽ lửa)
  const mouth = new THREE.Vector3();
  return {
    obj: root, play, update, top,
    get anim() { return state; },
    busy() { return once && state !== 'idle' && state !== 'walk'; },
    setTint(k) { for (const m of mats) m.emissive.setRGB(k * 0.9, k * 0.25, k * 0.2); },
    setGear() {},
    mouth() { glow.getWorldPosition(mouth); return mouth; },
  };
}
