// Hiệu ứng đòn đánh và tuyệt kỹ cho Thế giới 3D. Tất cả vẽ bằng code (không dùng hình có bản quyền),
// dùng chung một bể đối tượng để không tạo rác mỗi đòn đánh (điện thoại yếu vẫn mượt).
import * as THREE from 'three';
import { makeVfx } from '../sg/vfx.js';

const ADD = THREE.AdditiveBlending;

function canvasTex(draw, w = 128, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// vệt chém trắng (tô màu bằng material.color)
const arcTex = () => canvasTex((x) => {
  x.lineCap = 'round';
  x.strokeStyle = 'rgba(255,255,255,1)'; x.lineWidth = 12; x.shadowColor = '#fff'; x.shadowBlur = 16;
  x.beginPath(); x.arc(64, 64, 46, -2.5, 0.5); x.stroke();
  x.lineWidth = 4; x.globalAlpha = 0.7; x.beginPath(); x.arc(64, 64, 34, -2.2, 0.25); x.stroke();
});
// vòng sóng trên mặt đất
const ringTex = () => canvasTex((x) => {
  const g = x.createRadialGradient(64, 64, 30, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
// tia sét: đường gãy khúc dọc canvas
const boltTex = () => canvasTex((x, w, h) => {
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 10;
  for (const [lw, a] of [[9, 0.5], [4, 1]]) {
    x.globalAlpha = a; x.lineWidth = lw; x.beginPath(); let px = w / 2; x.moveTo(px, 0);
    for (let y = 16; y <= h; y += 16) { px = w / 2 + Math.sin(y * 0.37) * w * 0.28 + ((y * 7919) % 13 - 6); x.lineTo(px, y); }
    x.stroke();
  }
}, 64, 256);

export function makeFx(scene, GLOW, { phone = false } = {}) {
  const ARC = arcTex(), RING = ringTex(), BOLT = boltTex();
  const live = [];

  // Bể hạt sáng
  const NP = phone ? 70 : 140;
  const parts = Array.from({ length: NP }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: ADD, opacity: 0 }));
    s.visible = false; s.renderOrder = 5; scene.add(s);
    return { s, v: new THREE.Vector3(), t: 1, life: 1, size: 0.3, grav: 0, drag: 0 };
  });
  let pi = 0;
  const particle = (p, v, color, { life = 0.5, size = 0.3, grav = -6, drag = 2 } = {}) => {
    const q = parts[pi++ % NP];
    q.s.position.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.size = size; q.grav = grav; q.drag = drag;
    q.s.material.color.set(color); q.s.visible = true;
    return q;
  };

  // Hiệu ứng có hình (vệt chém, vòng sóng, cột sáng, tia sét): tạo sẵn vài cái mỗi loại.
  // Vòng sóng hoà màu thường (không cộng sáng) để giữ đúng màu trên nền cỏ.
  const mk = (kind, n) => Array.from({ length: n }, () => {
    let o;
    if (kind === 'arc') o = new THREE.Sprite(new THREE.SpriteMaterial({ map: ARC, transparent: true, depthWrite: false, blending: ADD }));
    else if (kind === 'ring') { o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: RING, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.rotation.x = -Math.PI / 2; }
    else if (kind === 'pillar') o = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide }));
    else if (kind === 'head') o = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: ADD }));
    else o = new THREE.Sprite(new THREE.SpriteMaterial({ map: BOLT, transparent: true, depthWrite: false, blending: ADD }));
    o.visible = false; o.renderOrder = 6; o.frustumCulled = false; scene.add(o);
    return o;
  });
  const pools = { arc: mk('arc', 4), ring: mk('ring', 5), pillar: mk('pillar', 2), bolt: mk('bolt', 3), head: mk('head', 4) };
  const idx = { arc: 0, ring: 0, pillar: 0, bolt: 0, head: 0 };
  const take = (k) => pools[k][idx[k]++ % pools[k].length];
  const anim = (o, dur, fn, done) => { o.visible = true; live.push({ o, t: 0, dur, fn, done }); };

  const V = new THREE.Vector3();
  // v3.11.0: lớp hiệu ứng Starglade (js/sg/vfx.js) chồng lên từng hiệu ứng cũ: phù văn, cột sáng, sét gấp khúc, hạt dày hơn
  const sg = makeVfx(scene, { quality: phone ? 'low' : 'high', max: phone ? 420 : 900 });
  sg.resize(innerHeight);
  const api = {
    sg,
    // tia lửa toé ra quanh điểm p
    sparks(p, color, n = 14, speed = 6, size = 0.28) {
      sg.burst(p, { elem: color, count: Math.round(n * 0.8), speed: speed * 0.8, size: size * 1.2, life: 0.5 });
      n = phone ? Math.ceil(n * 0.6) : n;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, up = 0.3 + Math.random() * 0.9;
        V.set(Math.cos(a), up, Math.sin(a)).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
        particle(p, V, color, { life: 0.35 + Math.random() * 0.35, size: size * (0.6 + Math.random() * 0.8), grav: -9, drag: 3 });
      }
    },
    // hạt bay lên chậm (lửa, phép, ánh sáng)
    rise(p, color, n = 10, r = 0.6, size = 0.4) {
      sg.rise(p, { elem: color, count: n, radius: r, size: size * 0.8 });
      n = phone ? Math.ceil(n * 0.6) : n;
      for (let i = 0; i < n; i++) {
        V.set(p.x + (Math.random() - 0.5) * r * 2, p.y + Math.random() * 0.4, p.z + (Math.random() - 0.5) * r * 2);
        const q = particle(V, new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 0.6), color, { life: 0.6 + Math.random() * 0.5, size, grav: 1.5, drag: 1 });
        q.s.position.copy(V);
      }
    },
    // vệt chém cong
    slash(p, color, { size = 2.6, spin = 1.4, rot = -0.6, dur = 0.28, yaw = null } = {}) {
      if (yaw != null) sg.slash(p, yaw, { elem: color, radius: size * 0.6, life: dur });
      sg.burst(p, { elem: color, count: 8, speed: 3, size: 0.26, life: 0.3, up: 0.5 });
      const o = take('arc'); o.position.copy(p); o.material.color.set(color);
      anim(o, dur, (k) => { o.material.opacity = 1 - k * k; o.material.rotation = rot + k * spin; o.scale.setScalar(size * (0.85 + k * 0.45)); });
    },
    // vòng sóng loang trên mặt đất
    ring(p, color, { size = 4, dur = 0.5, y = 0.08 } = {}) {
      sg.ring({ x: p.x, y: 0, z: p.z }, { elem: color, radius: size * 0.55, life: dur * 1.4, rune: size >= 3 });
      const o = take('ring'); o.position.set(p.x, y, p.z); o.material.color.set(color);
      anim(o, dur, (k) => { o.material.opacity = 1 - k; o.scale.setScalar(0.4 + size * Math.sqrt(k)); });
    },
    // cột sáng từ trời xuống
    pillar(p, color, { h = 9, w = 1.2, dur = 0.55 } = {}) {
      sg.pillar({ x: p.x, y: 0, z: p.z }, { elem: color, radius: w * 0.55, height: h, life: dur });
      const o = take('pillar'); o.position.set(p.x, 0, p.z); o.material.color.set(color);
      anim(o, dur, (k) => { o.material.opacity = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8) * 0.9; o.scale.set(w * (1 - k * 0.6), h, w * (1 - k * 0.6)); });
    },
    // tia sét đánh xuống điểm p
    lightning(p, color, { h = 7, dur = 0.35 } = {}) {
      sg.beam({ x: p.x + (Math.random() - 0.5), y: p.y + h, z: p.z }, p, { elem: color, width: 0.14, life: dur, zig: 0.9 });
      sg.flash({ x: p.x, y: p.y + 0.4, z: p.z }, { elem: color, size: 2.2, life: 0.22 });
      const o = take('bolt'); o.position.set(p.x, p.y + h / 2, p.z); o.material.color.set(color);
      anim(o, dur, (k) => { o.material.opacity = k < 0.5 ? 1 : 2 - k * 2; o.scale.set(1.4 + Math.random() * 0.3, h, 1); o.material.rotation = (Math.random() - 0.5) * 0.15; });
    },
    // quả cầu bay từ a tới b (phép, mũi tên, bút lửa), để lại đuôi hạt; xong thì gọi onHit
    bolt(a, b, color, { dur = 0.32, size = 0.7, arc = 1.2, trail = true, onHit = null } = {}) {
      const o = take('head'); o.material.color.set(color); o.material.opacity = 1; o.scale.setScalar(size);
      const A = a.clone(), B = b.clone(); let tr = 0;
      anim(o, dur, (k, dt) => {
        o.position.lerpVectors(A, B, k); o.position.y += Math.sin(k * Math.PI) * arc;
        if (trail && (tr += dt) > 0.02) { tr = 0; particle(o.position, V.set(0, 0.4, 0), color, { life: 0.3, size: size * 0.6, grav: 0, drag: 0 }); sg.spark(o.position, { elem: color, size: size * 0.5 }); }
      }, () => { sg.burst(B, { elem: color, count: 12, speed: 3.5, size: 0.32, life: 0.4 }); onHit?.(); });
    },
    // chữ cái bay quanh (tuyệt kỹ Đọc): hạt xoáy quanh điểm p
    swirl(p, color, n = 12, r = 1.2) {
      sg.sigil({ x: p.x, y: 0, z: p.z }, { elem: color, radius: r * 1.2, life: 0.8 });
      for (let i = 0; i < (phone ? 8 : n); i++) {
        const a = (i / n) * Math.PI * 2;
        V.set(p.x + Math.cos(a) * r, p.y + (i % 3) * 0.3, p.z + Math.sin(a) * r);
        const q = particle(V, new THREE.Vector3(-Math.cos(a) * r * 2.6, 0.5, -Math.sin(a) * r * 2.6), color, { life: 0.4, size: 0.35, grav: 0, drag: 0 });
        q.s.position.copy(V);
      }
    },
    update(dt) {
      sg.update(dt);
      for (const q of parts) {
        if (q.t >= q.life) continue;
        q.t += dt;
        const k = Math.min(1, q.t / q.life);
        q.v.y += q.grav * dt; q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt));
        q.s.position.addScaledVector(q.v, dt);
        q.s.material.opacity = 1 - k;
        q.s.scale.setScalar(q.size * (1 - k * 0.5));
        if (k >= 1) q.s.visible = false;
      }
      for (let i = live.length - 1; i >= 0; i--) {
        const L = live[i]; L.t += dt;
        const k = Math.min(1, L.t / L.dur);
        L.fn(k, dt);
        if (k >= 1) { live.splice(i, 1); L.o.visible = false; L.done?.(); }
      }
    },
  };
  return api;
}

// Tuyệt kỹ theo kỹ năng IELTS: tích đủ 3 câu đúng thì câu đúng tiếp theo tung tuyệt kỹ
export const SKILL_FX = {
  read: { name: 'Trảm Ngữ Nghĩa', em: '📖', color: '#ffd76a', anim: '2H_Melee_Attack_Spin' },
  listen: { name: 'Sóng Âm Thanh', em: '🎧', color: '#5fd4ff', anim: 'Spellcast_Long' },
  write: { name: 'Bút Lửa', em: '✍️', color: '#ff7a3c', anim: 'Spellcast_Shoot' },
  speak: { name: 'Lôi Ngôn', em: '🗣️', color: '#b48cff', anim: 'Spellcast_Raise' },
};
export const SKILL_MAX = 3;
export const SKILL_MUL = 1.8;

// Màu đòn đánh thường theo độ hiếm vũ khí (Thường, Tốt, Hiếm, Sử thi, Huyền thoại)
export const HIT_COLOR = ['#fff3c8', '#b8f0c0', '#8fd0ff', '#d6a8ff', '#ffb050'];
