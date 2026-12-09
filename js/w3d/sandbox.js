// Sandbox của Thế giới 3D: chặt cây, đập đá, đào pha lê, hái lá thuốc để lấy nguyên liệu;
// vật phẩm dùng được (chạy nhanh, đá phát sáng, vòng phép, thuốc hồi máu, bùa đá). Mọi hình đều tự vẽ bằng code.
// Nguyên liệu và vật phẩm không phải EXP, vàng hay chỉ số: chúng chỉ giúp chơi vui hơn, không thay việc học.
import * as THREE from 'three';
import { canvasTex, pathX, ARENA } from './scenery.js';
import { REALM_Z, WORLD_MIN_Z, realmAt, realmPath, ARENA_R } from './realms.js';

// Nguyên liệu mới (gỗ, dây thừng có sẵn trong adventure.js). en: tên tiếng Anh đọc to khi nhặt.
export const SB_MATS = {
  stone: { em: '🪨', name: 'Đá', en: 'stone' },
  crystal: { em: '🔷', name: 'Pha lê', en: 'crystal' },
  herb: { em: '🌿', name: 'Lá thuốc', en: 'herb' },
};
const NODES = {
  tree: { mat: 'wood', n: 2, hits: 3, em: '🪓', verb: 'CHẶT', en: 'wood', vi: 'gỗ' },
  rock: { mat: 'stone', n: 2, hits: 3, em: '⛏️', verb: 'ĐẬP', en: 'stone', vi: 'đá' },
  crystal: { mat: 'crystal', n: 1, hits: 4, em: '⛏️', verb: 'ĐÀO', en: 'crystal', vi: 'pha lê' },
  bush: { mat: 'herb', n: 2, hits: 1, em: '🌿', verb: 'HÁI', en: 'herb', vi: 'lá thuốc' },
};
const RESPAWN = 4 * 60 * 1000;

// Vật phẩm dùng được: chế từ nguyên liệu (kèm một câu hỏi từ vựng) hoặc mua ở Thương nhân
export const CONSUMABLES = {
  speed: { em: '💨', name: 'Thuốc chạy nhanh', en: 'speed potion', desc: 'Chạy nhanh gấp 1,6 lần trong 60 giây.', dur: 60, need: { herb: 2, crystal: 1 }, price: 60 },
  glow: { em: '🔆', name: 'Đá phát sáng', en: 'glow stone', desc: 'Toả sáng quanh bạn 3 phút: soi đường trong hang tối và ban đêm.', dur: 180, need: { crystal: 1, stone: 1 }, price: 50 },
  circle: { em: '🔯', name: 'Cuộn vòng phép', en: 'magic circle', desc: 'Vòng phép xoay dưới chân 2 phút: đòn đánh mạnh hơn 10%.', dur: 120, need: { crystal: 2, herb: 1 }, price: 90 },
  heal: { em: '🧪', name: 'Thuốc hồi máu', en: 'healing potion', desc: 'Hồi ngay 50% máu, dùng được cả trong trận.', dur: 0, need: { herb: 3 }, price: 40 },
  shield: { em: '🪬', name: 'Bùa đá', en: 'stone charm', desc: 'Giảm 30% sát thương nhận vào trong 2 phút.', dur: 120, need: { stone: 3, wood: 1 }, price: 70 },
};

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sbOf = (r) => { r.sb ||= {}; r.sb.cut ||= {}; r.sb.blocks ||= []; r.bag ||= {}; return r.sb; };
export const bagOf = (r) => { r.bag ||= {}; return r.bag; };

// Tỉ lệ loại tài nguyên theo vùng: [cây, đá, pha lê, bụi]
const MIX = {
  meadow: [0.45, 0.25, 0, 0.3], mist: [0.5, 0.2, 0.1, 0.2], castle: [0.2, 0.5, 0.2, 0.1], temple: [0, 0.4, 0.5, 0.1],
  desert: [0, 0.6, 0.2, 0.2], jungle: [0.5, 0.15, 0, 0.35], fjord: [0.2, 0.4, 0.4, 0], marble: [0.25, 0.5, 0, 0.25],
  fireland: [0.1, 0.5, 0.4, 0], skypalace: [0, 0.2, 0.5, 0.3],
};
const zoneMix = (z) => { const r = realmAt(z); if (r) return MIX[r]; return z > -41 ? MIX.meadow : z > -62 ? MIX.mist : z > -89 ? MIX.castle : MIX.temple; };
const walkX = (z) => { const r = realmAt(z); return r ? realmPath(z - REALM_Z[r]) : pathX(z); };

export function makeSandbox(ctx) {
  const { scene, colliders } = ctx;
  const hi = ctx.quality !== 'low';
  const R = rng(4242);
  // ---------- Tài nguyên rải dọc đại thế giới ----------
  const nodes = [];
  const freeAt = (x, z) => {
    if (Math.abs(x - walkX(z)) < 2.4) return false;
    if (z > -13 && Math.abs(x) < 11.5) return false; // làng
    if (Math.abs(z + 41) < 3) return false; // suối
    if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 2.5) return false;
    for (const oz of Object.values(REALM_Z)) { if (Math.hypot(x, z - (oz + ARENA_R.z)) < ARENA_R.r + 2.5 || Math.hypot(x, z - (oz + 8)) < 6.5) return false; }
    for (const c of colliders.circles) if (Math.hypot(x - c.x, z - c.z) < c.r + 1.1) return false;
    for (const b of colliders.boxes) if (x > b.minX - 1 && x < b.maxX + 1 && z > b.minZ - 1 && z < b.maxZ + 1) return false;
    return true;
  };
  for (let z = 8; z > WORLD_MIN_Z + 4; z -= 2.6) {
    const x = (R() * 2 - 1) * 15, zz = z + (R() - 0.5) * 2;
    if (!freeAt(x, zz)) continue;
    const mix = zoneMix(zz); let u = R(), k = 0;
    while (k < 3 && u > mix[k]) { u -= mix[k]; k++; }
    nodes.push({ id: `n${nodes.length}`, kind: ['tree', 'rock', 'crystal', 'bush'][k], x, z: zz, s: 0.85 + R() * 0.4, ry: R() * 6.28, hp: 0, wob: 0, cutAt: 0 });
  }
  // Mỗi loại là vài InstancedMesh dùng chung chỉ số (thân + tán…)
  const lam = (o) => new THREE.MeshLambertMaterial({ flatShading: true, ...o });
  const PARTS = {
    tree: [[new THREE.CylinderGeometry(0.16, 0.22, 1.4, 6).translate(0, 0.7, 0), lam({ color: '#7a5436' })], [new THREE.IcosahedronGeometry(0.95, 0).translate(0, 1.9, 0), lam({ color: '#ffffff' })], [new THREE.IcosahedronGeometry(0.65, 0).translate(0.35, 2.55, 0.1), lam({ color: '#ffffff' })]],
    rock: [[new THREE.DodecahedronGeometry(0.6, 0).scale(1, 0.75, 1).translate(0, 0.35, 0), lam({ color: '#ffffff' })], [new THREE.DodecahedronGeometry(0.32, 0).translate(0.5, 0.2, 0.2), lam({ color: '#ffffff' })]],
    crystal: [[new THREE.OctahedronGeometry(0.32, 0).scale(1, 2.2, 1).translate(0, 0.65, 0), lam({ color: '#ffffff', emissive: '#2a6a9a', emissiveIntensity: 0.6 })], [new THREE.OctahedronGeometry(0.2, 0).scale(1, 2, 1).rotateZ(0.5).translate(0.3, 0.35, 0.1), lam({ color: '#ffffff', emissive: '#2a6a9a', emissiveIntensity: 0.6 })], [new THREE.DodecahedronGeometry(0.35, 0).scale(1, 0.4, 1).translate(0, 0.08, 0), lam({ color: '#6d6a72' })]],
    bush: [[new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.75, 1).translate(0, 0.35, 0), lam({ color: '#ffffff' })], [new THREE.IcosahedronGeometry(0.09, 0).translate(0.3, 0.6, 0.2), lam({ color: '#e0475a' })]],
  };
  const TINT = {
    tree: (z) => (realmAt(z) === 'fjord' ? '#e9f2f6' : realmAt(z) === 'skypalace' ? '#ffc3d8' : z < -41 && z > -62 ? '#3f7a46' : '#62a84a'),
    rock: (z) => ({ desert: '#d8b67e', fireland: '#5a4038', marble: '#e8e4dc', fjord: '#a9b7c4' }[realmAt(z)] || (z < -89 ? '#6a6276' : '#9a968c')),
    crystal: (z) => ({ fireland: '#ff8a4a', skypalace: '#ffd6f0', fjord: '#bdf0ff' }[realmAt(z)] || '#7fd8ff'),
    bush: (z) => ({ desert: '#a7a15a', skypalace: '#f7c6dc' }[realmAt(z)] || '#4f9a3e'),
  };
  const inst = {};
  const D = new THREE.Object3D(), C = new THREE.Color();
  for (const [kind, parts] of Object.entries(PARTS)) {
    const list = nodes.filter((n) => n.kind === kind);
    inst[kind] = parts.map(([g, m], pi) => {
      const im = new THREE.InstancedMesh(g, m, Math.max(1, list.length)); im.castShadow = hi && kind !== 'bush'; im.receiveShadow = true;
      list.forEach((n, i) => {
        n.i = i;
        const plain = (kind === 'tree' && pi === 0) || (kind === 'crystal' && pi === 2) || (kind === 'bush' && pi === 1);
        im.setColorAt(i, C.set(plain ? '#ffffff' : TINT[kind](n.z)).offsetHSL(0, 0, (R() - 0.5) * 0.06));
      });
      im.count = list.length; scene.add(im); return im;
    });
  }
  const place = (n, extra = 0) => {
    const alive = !n.cutAt && !n.gone, s = alive ? n.s : 0.0001;
    D.position.set(n.x + Math.sin(n.wob * 40) * 0.06 * n.wob, 0, n.z); D.rotation.set(0, n.ry, Math.sin(n.wob * 30) * 0.05 * n.wob + extra); D.scale.set(s, s, s); D.updateMatrix();
    for (const im of inst[n.kind]) { im.setMatrixAt(n.i, D.matrix); im.instanceMatrix.needsUpdate = true; }
  };
  // va chạm: cây, đá, pha lê chắn đường (bụi thì đi xuyên được)
  for (const n of nodes) if (n.kind !== 'bush') { n.col = { x: n.x, z: n.z, r: n.kind === 'tree' ? 0.35 : 0.5 * n.s }; colliders.circles.push(n.col); }
  const setCut = (n, at) => {
    n.cutAt = at; n.hp = 0;
    if (n.col) { const i = colliders.circles.indexOf(n.col); if (at && i >= 0) colliders.circles.splice(i, 1); if (!at && i < 0) colliders.circles.push(n.col); }
    place(n);
  };
  { const cut = sbOf(ctx.rpg()).cut, now = Date.now(); for (const n of nodes) { const at = cut[n.id]; if (at && now - at < RESPAWN) n.cutAt = at; } }
  nodes.forEach((n) => setCut(n, n.cutAt));
  for (const k in inst) for (const im of inst[k]) { if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); }
  // ---------- Hiệu ứng vật phẩm ----------
  const buffs = {}; // id → giây còn lại
  const glowL = new THREE.PointLight('#ffd98a', 0, 11, 1.6); scene.add(glowL); // tạo sẵn (cường độ 0) để không phải dựng lại shader
  const glowOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: '#fff2c0' })); glowOrb.visible = false; scene.add(glowOrb);
  const ringTex = canvasTex(256, (x, s) => {
    x.translate(s / 2, s / 2); x.strokeStyle = '#d7b4ff'; x.lineWidth = 6; x.shadowColor = '#b48cff'; x.shadowBlur = 12;
    x.beginPath(); x.arc(0, 0, s * 0.44, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, s * 0.34, 0, 7); x.stroke();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, b = a + (Math.PI * 2) / 3; x.beginPath(); x.moveTo(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34); x.lineTo(Math.cos(b) * s * 0.34, Math.sin(b) * s * 0.34); x.stroke(); }
    x.font = `bold ${s * 0.07}px serif`; x.fillStyle = '#f0e2ff';
    for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * Math.PI * 2); x.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'[i], -s * 0.02, -s * 0.37); x.restore(); }
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  ring.visible = false; ring.renderOrder = 3; scene.add(ring);
  const trail = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(m); return m; });
  let trailI = 0, trailT = 0;

  const save = (fn) => ctx.saveRpg((r) => fn(r));
  const api = {
    nodes, buffs,
    // ---- khai thác
    near(r = 1.9) {
      const P = ctx.P(); let best = null, bd = r;
      for (const n of nodes) { if (n.cutAt || n.gone) continue; const d = Math.hypot(n.x - P.x, n.z - P.z) - (n.kind === 'tree' ? 0.2 : 0.4); if (d < bd) { bd = d; best = n; } }
      return best;
    },
    label: (n) => [NODES[n.kind].em, NODES[n.kind].verb],
    // vùng phía bắc dựng muộn: bỏ các tài nguyên lỡ nằm đè lên nhà, cây, cột của vùng đó
    prune(col) {
      for (const n of nodes) {
        if (n.gone) continue;
        const hit = col.circles.some((c) => Math.hypot(n.x - c.x, n.z - c.z) < c.r + 0.9) || col.boxes.some((b) => n.x > b.minX - 0.9 && n.x < b.maxX + 0.9 && n.z > b.minZ - 0.9 && n.z < b.maxZ + 0.9);
        if (!hit) continue;
        n.gone = true; if (n.col) { const i = colliders.circles.indexOf(n.col); if (i >= 0) colliders.circles.splice(i, 1); n.col = null; }
        place(n);
      }
    },
    async hit(n) {
      if (n.cutAt || n.busy) return;
      const N = NODES[n.kind];
      n.busy = true; n.hp++; n.wob = 1;
      ctx.face(n.x, n.z); ctx.heroAct(n.kind === 'bush' ? 'Interact' : '1H_Melee_Attack_Chop', 1.4);
      ctx.later(() => { ctx.sparks(n.x, n.kind === 'tree' ? 1.1 : 0.5, n.z, n.kind === 'tree' ? '#c8945a' : n.kind === 'bush' ? '#7fc45a' : n.kind === 'crystal' ? '#bff0ff' : '#cfcac0'); ctx.sfx.hit(); }, 220);
      if (n.hp < N.hits) { ctx.later(() => { n.busy = false; }, 280); return; }
      ctx.later(async () => {
        setCut(n, Date.now()); n.busy = false;
        ctx.puff(n.x, n.z, 1.2);
        await save((r) => { const sb = sbOf(r), A = ctx.advOf(r); sb.cut[n.id] = n.cutAt; A.mats[N.mat] = (A.mats[N.mat] || 0) + N.n; for (const k in sb.cut) if (Date.now() - sb.cut[k] > RESPAWN) delete sb.cut[k]; });
        const have = ctx.advOf(ctx.rpg()).mats[N.mat];
        ctx.dmgPop(`+${N.n} ${ctx.matEm(N.mat)}`, n.x, 1.6, n.z, 'heal');
        ctx.feed(`<span class="s">[Khai thác]</span> +${N.n} ${ctx.matEm(N.mat)} <b>${N.en}</b> (${N.vi}) · có ${have}`);
        ctx.speak(N.en); ctx.sfx.ok();
      }, 300);
    },
    // ---- vật phẩm
    on: (id) => (buffs[id] || 0) > 0,
    async use(id) {
      const it = CONSUMABLES[id], r0 = ctx.rpg();
      if (!it || !(bagOf(r0)[id] > 0)) return false;
      const P = ctx.P();
      if (id === 'heal' && P.hp >= P.maxHp) return 'Máu đang đầy.';
      await save((r) => { const b = bagOf(r); b[id] = Math.max(0, (b[id] || 0) - 1); });
      if (id === 'heal') { const h = Math.ceil(P.maxHp * 0.5); P.hp = Math.min(P.maxHp, P.hp + h); ctx.dmgPop(`+${h}`, P.x, 2, P.z, 'heal'); ctx.rise(P.x, P.z, '#7dffb0'); }
      else { buffs[id] = it.dur; ctx.rise(P.x, P.z, id === 'speed' ? '#bff4ff' : id === 'glow' ? '#ffe08a' : id === 'circle' ? '#c9a8ff' : '#c8c2b4'); }
      ctx.sfx.ok(); ctx.speak(it.en);
      return true;
    },
    // Chế: kiểm tra đủ nguyên liệu → ctx.quiz() (1 câu từ vựng) → trừ nguyên liệu, +1 vật phẩm
    async craft(id) {
      const it = CONSUMABLES[id], A = ctx.advOf(ctx.rpg());
      const miss = Object.entries(it.need).filter(([m, q]) => (A.mats[m] || 0) < q);
      if (miss.length) return `Còn thiếu ${miss.map(([m, q]) => `${q - (A.mats[m] || 0)} ${ctx.matEm(m)}`).join(', ')}.`;
      const ok = await ctx.quiz(`${it.em} Chế ${it.name}`);
      if (ok === null) return 'Đã thôi chế. Nguyên liệu vẫn còn nguyên.';
      if (!ok) return 'Câu trả lời chưa đúng nên lò chưa bén lửa. Nguyên liệu vẫn còn nguyên, thử lại nhé.';
      await save((r) => { const A2 = ctx.advOf(r); for (const [m, q] of Object.entries(it.need)) A2.mats[m] = Math.max(0, (A2.mats[m] || 0) - q); const b = bagOf(r); b[id] = (b[id] || 0) + 1; });
      return '';
    },
    hud() { return Object.entries(buffs).filter(([, s]) => s > 0).map(([id, s]) => `<span class="w3d-buff" title="${CONSUMABLES[id].name}">${CONSUMABLES[id].em}<small>${Math.ceil(s)}</small></span>`).join(''); },
    mapDots() { return nodes.filter((n) => !n.cutAt && !n.gone && n.kind !== 'bush').map((n) => ({ x: n.x, z: n.z, c: n.kind === 'tree' ? '#3f7a3a' : n.kind === 'crystal' ? '#4fb6e8' : '#8a8780', r: 0.7 })); },
    update(dt, t) {
      const P = ctx.P(), now = Date.now();
      // hồi tài nguyên
      for (const n of nodes) {
        if (n.cutAt && !n.gone && now - n.cutAt > RESPAWN) setCut(n, 0);
        if (n.wob > 0) { n.wob = Math.max(0, n.wob - dt * 2.5); place(n); }
      }
      for (const id in buffs) if (buffs[id] > 0) buffs[id] = Math.max(0, buffs[id] - dt);
      // đá phát sáng: quả cầu bay quanh vai, ánh sáng ấm
      const g = api.on('glow');
      glowL.intensity += ((g ? (ctx.dark() ? 5 : 2.2) : 0) - glowL.intensity) * Math.min(1, dt * 4);
      glowOrb.visible = g;
      if (g) { glowOrb.position.set(P.x + Math.cos(t * 2) * 0.7, 2.1 + Math.sin(t * 3) * 0.15, P.z + Math.sin(t * 2) * 0.7); glowL.position.copy(glowOrb.position); }
      // vòng phép dưới chân
      ring.visible = api.on('circle');
      if (ring.visible) { ring.position.set(P.x, 0.06, P.z); ring.rotation.y = t * 0.8; ring.material.opacity = 0.75 + Math.sin(t * 4) * 0.2; }
      // vệt gió khi chạy nhanh
      trailT -= dt;
      if (api.on('speed') && Math.hypot(P.vx, P.vz) > 1 && trailT <= 0) { trailT = 0.06; const m = trail[trailI++ % trail.length]; m.position.set(P.x, 0.08, P.z); m.material.opacity = 0.55; m.scale.setScalar(1); }
      for (const m of trail) if (m.material.opacity > 0) { m.material.opacity = Math.max(0, m.material.opacity - dt * 1.4); m.scale.multiplyScalar(1 + dt * 1.5); }
    },
  };
  return api;
}
