// ============================================================
// PET-WORLD-ARENA.JS — Sân đấu 3D ngay trên bãi cỏ Thảo Nguyên (v1.90.0, bước 4)
// Máy quay lướt tới sau lưng Linh Thú của mình; đối thủ hoang dã đứng phía trước.
// Hiệu ứng đòn đánh vẽ bằng code (hạt sáng, đạn phép, vòng sóng, sét, cột sáng), dùng chung một bể
// đối tượng tạo sẵn nên không sinh rác mỗi lượt. Khung câu hỏi IELTS vẫn là HTML ở nửa dưới màn hình.
// ============================================================
import * as THREE from '../vendor/three/three.module.min.js';
import { makeVfx } from './sg/vfx.js';

export const ELEM_FX = {
  fire: '#ff7a3c', water: '#5fd4ff', wood: '#7ee07a', thunder: '#ffe14d', light: '#fff3a8',
};
// Bố trí sân (so với tâm C = chỗ nhân vật đứng khi gặp thú, hướng Bắc = −z)
export const ARENA_LAYOUT = Object.freeze({
  player: { x: -1.9, z: 0.6 },
  hero: { x: -3.0, z: 2.2 },
  enemy: { x: 1.3, z: -3.4 },
  cam: { x: -3.6, y: 4.8, z: 10.8 },
  look: { x: -0.1, y: 0.5, z: -1.1 },
  clearR: 4.2,
});

const ADD = THREE.AdditiveBlending;
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = () => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const ringTex = (soft) => canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, soft ? 30 : 44, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  if (!soft) {
    // vạch chia nhỏ quanh vòng dưới chân (nhìn như sân đấu)
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath(); g.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); g.lineTo(64 + Math.cos(a) * 47, 64 + Math.sin(a) * 47); g.stroke();
    }
  }
});
const boltTex = () => canvasTex(64, 256, (g, w, h) => {
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, a] of [[10, 0.45], [4, 1]]) {
    g.globalAlpha = a; g.lineWidth = lw; g.beginPath(); let px = w / 2; g.moveTo(px, 0);
    for (let y = 18; y <= h; y += 18) { px = w / 2 + Math.sin(y * 0.37) * w * 0.28 + ((y * 7919) % 13 - 6); g.lineTo(px, y); }
    g.stroke();
  }
});

// Ảnh đối thủ (tranh pixel) → vẽ lên canvas kèm bộ lọc màu của loài hoang dã (hue-rotate…)
function loadEnemyTex(src, filter, done) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || 96; c.height = img.naturalHeight || 96;
    const g = c.getContext('2d');
    if (filter && 'filter' in g) g.filter = filter; // Safari cũ không có ctx.filter → giữ màu gốc
    g.drawImage(img, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    done(t);
  };
  img.src = src;
}

export function createArena(scene, quality = 'high') {
  const GLOW = glowTex();
  const RING = ringTex(true);
  const BASE = ringTex(false);
  const BOLT = boltTex();
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const V = new THREE.Vector3();
  // v3.11.0: lớp hiệu ứng Starglade cho chiêu Linh Thú (phù văn, gai băng, sét gấp khúc, nổ lửa, cột sáng)
  const reduced = quality === 'low' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const sg = makeVfx(scene, { max: reduced ? 180 : 600, quality: reduced ? 'low' : quality });
  sg.resize(innerHeight);
  const SG_EL = { fire: 'fire', water: 'water', wood: 'grass', thunder: 'thunder', light: 'light' };

  // --- Bể hạt sáng ---
  const NP = 56;
  const parts = Array.from({ length: NP }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: ADD, opacity: 0 }));
    s.visible = false; s.renderOrder = 5; root.add(s);
    return { s, v: new THREE.Vector3(), t: 1, life: 1, size: 0.3, grav: 0, drag: 0 };
  });
  let pi = 0;
  const particle = (p, v, color, { life = 0.5, size = 0.3, grav = -6, drag = 2 } = {}) => {
    const q = parts[pi++ % NP];
    q.s.position.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.size = size; q.grav = grav; q.drag = drag;
    q.s.material.color.set(color); q.s.visible = true;
    return q;
  };
  const live = [];
  const anim = (o, dur, fn, done) => { o.visible = true; live.push({ o, t: 0, dur, fn, done }); };

  // --- Đối tượng hiệu ứng tạo sẵn ---
  const flatRing = (tex, blend) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: blend || THREE.NormalBlending }));
    m.visible = false; m.renderOrder = 3; root.add(m); return m;
  };
  const bursts = [flatRing(RING), flatRing(RING), flatRing(RING)];
  let bi = 0;
  const heads = [0, 1].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: ADD }));
    s.visible = false; s.renderOrder = 6; root.add(s); return s;
  });
  let hi = 0;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, true).translate(0, 0.5, 0),
    new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide }));
  pillar.visible = false; pillar.renderOrder = 6; root.add(pillar);
  const bolt = new THREE.Sprite(new THREE.SpriteMaterial({ map: BOLT, transparent: true, depthWrite: false, blending: ADD }));
  bolt.visible = false; bolt.renderOrder = 6; root.add(bolt);

  // Vòng sân dưới chân 2 bên (xoay chậm)
  const baseMe = flatRing(BASE, ADD);
  const baseFoe = flatRing(BASE, ADD);

  // Đối thủ: tranh pixel đứng trong 3D + bóng tròn
  const foe = new THREE.Group();
  const foeMat = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.05 });
  const foeSpr = new THREE.Sprite(foeMat);
  foe.add(foeSpr);
  const foeShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: GLOW, color: 0x0b1a12, transparent: true, opacity: 0.4, depthWrite: false }));
  foeShadow.position.y = 0.04; foeShadow.renderOrder = 2;
  foe.add(foeShadow);
  root.add(foe);

  const st = {
    active: false, C: new THREE.Vector3(), P: new THREE.Vector3(), E: new THREE.Vector3(), H: new THREE.Vector3(),
    playerObj: null, size: 2.1, t: 0,
    lunge: { me: 0, foe: 0 }, hit: { me: 0, foe: 0 }, faint: { me: 0, foe: 0 }, shake: 0,
  };
  const at = (side) => (side === 'me' ? st.P : st.E);
  const chest = (side, out) => out.copy(at(side)).setY(side === 'me' ? 0.7 : st.size * 0.45);

  function impact(side, elem) {
    const color = ELEM_FX[elem] || '#ffffff';
    const p = chest(side, new THREE.Vector3());
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      V.set(Math.cos(a), 0.4 + Math.random() * 0.8, Math.sin(a)).normalize().multiplyScalar(2.5 + Math.random() * 3);
      particle(p, V, color, { life: 0.3 + Math.random() * 0.3, size: 0.22 + Math.random() * 0.2, grav: -8, drag: 3 });
    }
    const r = bursts[bi++ % bursts.length];
    r.position.set(p.x, 0.07, p.z); r.material.color.set(color);
    anim(r, 0.5, (k) => { r.material.opacity = 1 - k; r.scale.setScalar(0.5 + 3.2 * Math.sqrt(k)); });
    if (elem === 'thunder') {
      bolt.position.set(p.x, 3.4, p.z); bolt.material.color.set(color);
      anim(bolt, 0.32, (k) => { bolt.material.opacity = k < 0.5 ? 1 : 2 - k * 2; bolt.scale.set(1.2 + Math.random() * 0.3, 7, 1); });
    } else if (elem === 'light') {
      pillar.position.set(p.x, 0, p.z); pillar.material.color.set(color);
      anim(pillar, 0.55, (k) => { pillar.material.opacity = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8) * 0.85; pillar.scale.set(1.3 * (1 - k * 0.5), 7, 1.3 * (1 - k * 0.5)); });
    } else if (elem === 'fire' || elem === 'wood') {
      for (let i = 0; i < 9; i++) {
        V.set(p.x + (Math.random() - 0.5) * 1.1, 0.2 + Math.random() * 0.5, p.z + (Math.random() - 0.5) * 1.1);
        const q = particle(V, new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.6 + Math.random() * 1.8, (Math.random() - 0.5) * 0.5), color, { life: 0.7, size: 0.32, grav: 1.2, drag: 1 });
        q.s.position.copy(V);
      }
    } else if (elem === 'water') {
      const r2 = bursts[bi++ % bursts.length];
      r2.position.set(p.x, 0.08, p.z); r2.material.color.set('#e0f7ff');
      anim(r2, 0.7, (k) => { r2.material.opacity = 0.9 * (1 - k); r2.scale.setScalar(0.3 + 4.6 * k); });
    }
    // Chiêu Starglade theo hệ
    const e = SG_EL[elem] || 'light', foot = { x: p.x, y: 0, z: p.z };
    sg.burst(p, { elem: e, count: 22, speed: 4, size: 0.3, life: 0.5 });
    if (elem === 'fire') sg.explode(p, { elem: e, radius: 1.3 });
    else if (elem === 'water') { sg.spikes(foot, { elem: 'ice', count: 6, radius: 0.9, height: 1.1 }); sg.ring(foot, { elem: e, radius: 1.8, life: 0.7, rune: true }); }
    else if (elem === 'wood') { sg.ring(foot, { elem: e, radius: 1.6, life: 0.8, rune: true }); sg.rise(foot, { elem: e, count: 18, radius: 0.9, size: 0.3 }); }
    else if (elem === 'thunder') { sg.beam({ x: p.x + 0.3, y: 6, z: p.z }, p, { elem: e, width: 0.16, life: 0.32, zig: 0.8 }); sg.flash(p, { elem: e, size: 2.4, life: 0.2 }); }
    else { sg.pillar(foot, { elem: e, radius: 0.8, height: 6, life: 0.6 }); sg.sigil(foot, { elem: e, radius: 1.3, life: 0.8 }); }
    if (side === 'me') st.anim?.play('Hit', { once: true, then: 'Idle' });
    else st.foeModel?.play('Hit');
    st.hit[side] = 0.38;
    st.shake = reduced ? 0 : side === 'me' ? 0.3 : 0.18;
  }

  return {
    get active() { return st.active; },
    // Bắt đầu trận: trả về chỗ đứng của Linh Thú mình (P), nhân vật (H), đối thủ (E)
    begin({ center, enemyImg, enemyFilter = '', enemyElem = 'light', playerElem = 'light', playerObj = null, playerAnim = null, enemyModel = null }) {
      const L = ARENA_LAYOUT;
      st.C.copy(center).setY(0);
      st.P.set(st.C.x + L.player.x, 0, st.C.z + L.player.z);
      st.H.set(st.C.x + L.hero.x, 0, st.C.z + L.hero.z);
      st.E.set(st.C.x + L.enemy.x, 0, st.C.z + L.enemy.z);
      st.playerObj = playerObj; st.anim = playerAnim;
      st.lunge.me = st.lunge.foe = 0; st.hit.me = st.hit.foe = 0; st.faint.me = st.faint.foe = 0; st.shake = 0;
      foe.position.copy(st.E);
      foeSpr.scale.set(st.size, st.size, 1);
      foeSpr.position.y = st.size * 0.48;
      foeMat.opacity = 1;
      foeShadow.scale.set(st.size * 0.8, 1, st.size * 0.45);
      foeMat.map = null; foeMat.needsUpdate = true;
      // v3.16.0: đối thủ là Linh Thú 3D đúng loài (giống Linh Thú của mình); không có dáng 3D thì dùng tranh
      if (st.foeModel) { foe.remove(st.foeModel.obj); st.foeModel = null; }
      if (enemyModel) {
        st.foeModel = enemyModel;
        enemyModel.obj.scale.setScalar(1.9);
        // nhìn chéo giữa Linh Thú mình và máy quay để người học thấy mặt
        const lx = (st.P.x + st.C.x + ARENA_LAYOUT.cam.x) / 2, lz = (st.P.z + st.C.z + ARENA_LAYOUT.cam.z) / 2;
        enemyModel.obj.rotation.set(0, Math.atan2(lx - st.E.x, lz - st.E.z), 0);
        foe.add(enemyModel.obj);
        foeSpr.visible = false;
      } else foeSpr.visible = true;
      if (enemyImg && !enemyModel) loadEnemyTex(enemyImg, enemyFilter, (t) => { foeMat.map?.dispose(); foeMat.map = t; foeMat.needsUpdate = true; });
      baseMe.position.set(st.P.x, 0.06, st.P.z); baseMe.scale.setScalar(2.2);
      baseMe.material.color.set(ELEM_FX[playerElem] || '#7ee07a'); baseMe.material.opacity = 0.55; baseMe.visible = true;
      baseFoe.position.set(st.E.x, 0.06, st.E.z); baseFoe.scale.setScalar(2.8);
      baseFoe.material.color.set(ELEM_FX[enemyElem] || '#ffffff'); baseFoe.material.opacity = 0.55; baseFoe.visible = true;
      root.visible = true;
      st.active = true;
      // Đối thủ xuất hiện: vòng sáng loang + hạt
      impact('foe', enemyElem);
      sg.sigil({ x: st.E.x, y: 0, z: st.E.z }, { elem: SG_EL[enemyElem] || 'light', radius: 1.8, life: 1.2 });
      sg.ring({ x: st.P.x, y: 0, z: st.P.z }, { elem: SG_EL[playerElem] || 'grass', radius: 1.4, life: 1, rune: true });
      st.hit.foe = 0; st.shake = 0;
      return { P: st.P.clone(), H: st.H.clone(), E: st.E.clone() };
    },
    // 1 lượt đánh: lao tới, bắn đạn phép theo hệ, trúng thì nổ & rung
    attack(actor, elem, effect) {
      if (!st.active) return;
      const from = actor === 'player' ? 'me' : 'foe';
      const to = from === 'me' ? 'foe' : 'me';
      const color = ELEM_FX[elem] || '#ffffff';
      st.lunge[from] = 0.36;
      if (from === 'me') st.anim?.play('Attack', { once: true, then: 'Idle' });
      else st.foeModel?.play('Attack');
      const A = chest(from, new THREE.Vector3());
      const B = chest(to, new THREE.Vector3());
      const e = SG_EL[elem] || 'light';
      const origin = { x: A.x, y: 0, z: A.z };
      const target = { x: B.x, y: 0, z: B.z };
      const heavy = ['crit', 'stun', 'light'].includes(effect);
      const direct = ['pierce', 'fastcrit'].includes(effect);
      const protect = ['guard', 'shield'].includes(effect);
      sg.ring(origin, { elem: e, radius: heavy ? 1.65 : 1.1, life: 0.45, rune: !!effect });
      if (effect === 'heal') sg.rise(origin, { elem: 'grass', count: 18, radius: 0.65, life: 0.85 });
      if (protect) sg.pillar(origin, { elem: e, radius: 1, height: 2.5, life: 0.65 });
      if (heavy) sg.sigil(target, { elem: e, radius: 1.5, life: 0.72 });
      const h = heads[hi++ % heads.length];
      h.material.color.set(color); h.material.opacity = 1;
      // Gắn cả pha tụ lực vào vòng lặp để end() hủy được ngay khi rút lui.
      anim(h, 0.11, k => {
        h.position.copy(A); h.scale.setScalar(0.14 + 0.65 * k);
      }, () => {
        let tr = 0;
        if (direct) sg.beam(A, B, { elem: e, width: 0.15, life: 0.25 });
        if (heavy) A.set(B.x + 0.35, B.y + 4, B.z);
        anim(h, direct ? 0.15 : 0.3, (k, dt) => {
          h.position.lerpVectors(A, B, k);
          const arc = Math.sin(k * Math.PI);
          if (!direct && !heavy) h.position.y += arc * (effect === 'burn' ? 1.9 : effect === 'slow' ? -0.35 : 0.85);
          if (effect === 'slow') h.position.x += arc * Math.sin(k * Math.PI * 4) * 0.7;
          if ((tr += dt) > (reduced ? 0.07 : 0.025)) {
            tr = 0;
            particle(h.position, V.set(0, 0.3, 0), color, { life: 0.28, size: 0.4, grav: 0, drag: 0 });
            sg.spark(h.position, { elem: e, size: 0.35 });
          }
        }, () => {
          if (effect === 'burn') sg.rise(target, { elem: 'fire', count: 20, radius: 0.8, life: 0.7 });
          if (effect === 'slow') sg.spikes(target, { elem: 'grass', radius: 1.2, height: 2, count: 7, life: 0.65 });
          if (heavy) sg.beam(A, B, { elem: e, width: 0.24, life: 0.28, zig: 0.45 });
          impact(to, elem);
        });
      });
    },
    // Bên thua ngã xuống (đối thủ mờ dần, Linh Thú mình nghiêng)
    faint(side) { st.faint[side === 'player' ? 'me' : 'foe'] = 0.001; },
    end() {
      st.active = false;
      root.visible = false;
      for (const q of parts) { q.t = q.life; q.s.visible = false; }
      for (const fx of live) fx.o.visible = false;
      live.length = 0;
      sg.clear(); st.anim = null;
      if (st.foeModel) { foe.remove(st.foeModel.obj); st.foeModel = null; }
      if (st.playerObj) st.playerObj.rotation.z = 0;
      st.playerObj = null;
    },
    // Vị trí & hướng nhìn của máy quay trận (rung nhẹ khi trúng đòn)
    camPose(pos, look) {
      const L = ARENA_LAYOUT;
      pos.set(st.C.x + L.cam.x, L.cam.y, st.C.z + L.cam.z);
      look.set(st.C.x + L.look.x, L.look.y, st.C.z + L.look.z);
      if (st.shake > 0) {
        const s = st.shake * 0.35;
        pos.x += (Math.random() - 0.5) * s; pos.y += (Math.random() - 0.5) * s;
      }
    },
    update(dt) {
      sg.update(dt);
      if (!st.active) return;
      st.t += dt;
      st.shake = Math.max(0, st.shake - dt);
      baseMe.rotation.y += dt * 0.4;
      baseFoe.rotation.y -= dt * 0.3;
      // Lao tới rồi lùi về (nửa chu kỳ sin) + rung khi trúng đòn
      const dir = V.subVectors(st.E, st.P).setY(0).normalize();
      const off = (side) => {
        let k = 0;
        if (st.lunge[side] > 0) { st.lunge[side] = Math.max(0, st.lunge[side] - dt); k = Math.sin((1 - st.lunge[side] / 0.36) * Math.PI) * 0.9; }
        let sx = 0;
        if (st.hit[side] > 0) { st.hit[side] = Math.max(0, st.hit[side] - dt); sx = Math.sin(st.t * 55) * 0.14 * (st.hit[side] / 0.38); }
        return { k, sx };
      };
      const fo = off('foe');
      foe.position.set(st.E.x - dir.x * fo.k + fo.sx, 0, st.E.z - dir.z * fo.k);
      foeSpr.position.y = st.size * 0.48 + Math.abs(Math.sin(st.t * 2.2)) * 0.08;
      foeMat.color.setScalar(st.hit.foe > 0 ? 1.6 : 1);
      if (st.foeModel) {
        st.foeModel.update(dt, false);
        if (st.faint.foe > 0) { const f = st.faint.foe; st.foeModel.obj.scale.setScalar(1.9 * (1 - f * 0.6)); st.foeModel.obj.rotation.z = f * 1.2; }
      }
      if (st.faint.foe > 0) {
        st.faint.foe = Math.min(1, st.faint.foe + dt * 1.8);
        foeMat.opacity = 1 - st.faint.foe;
        foeSpr.scale.set(st.size * (1 - st.faint.foe * 0.4), st.size * (1 - st.faint.foe * 0.7), 1);
        baseFoe.material.opacity = 0.55 * (1 - st.faint.foe);
      }
      const me = off('me');
      if (st.playerObj) {
        st.playerObj.position.set(st.P.x + dir.x * me.k + me.sx, 0, st.P.z + dir.z * me.k);
        if (st.faint.me > 0) {
          st.faint.me = Math.min(1, st.faint.me + dt * 2);
          st.playerObj.rotation.z = st.faint.me * 1.3;
        }
      }
      // hạt & hiệu ứng có thời lượng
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
        const Lv = live[i]; Lv.t += dt;
        const k = Math.min(1, Lv.t / Lv.dur);
        Lv.fn(k, dt);
        if (k >= 1) { live.splice(i, 1); Lv.o.visible = false; Lv.done?.(); }
      }
    },
  };
}
