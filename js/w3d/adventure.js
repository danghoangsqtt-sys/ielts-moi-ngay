// Phiêu lưu ngoài trận đấu: hòm đồ phải giải đố, nguyên liệu nhặt dọc đường, chế tạo (cầu ván, đuốc),
// cầu ván qua suối vào Vườn Đá Bí Mật, Hang Đá Cổ, bẫy chông, bẫy phi tiêu, chó rượt. Mọi mô hình dựng bằng code.
// Dữ liệu lưu ở meta.rpg.adv (trường mới có mặc định, không đổi cấu trúc cũ, không cần migration).
// Không cộng EXP, chỉ số hay vàng ở đây: phần thưởng là đá cường hoá và trang bị. Bẫy không làm thua trận, máu thấp nhất còn 1.
import * as THREE from 'three';
import { runPuzzle, pickPuzzle } from './puzzles.js';
import { BASES, BAG_MAX, ensureGear, newItem, RARITY } from './gear.js';
import { dstr, esc } from '../utils.js';
import { CROSS, GARDEN, SIGN, CAVE_IN, CHESTS, PICKS } from './advmap.js';

export const MATS = { wood: { em: '🪵', name: 'Gỗ' }, rope: { em: '🪢', name: 'Dây thừng' } };
export const RECIPES = {
  bridge: { name: 'Cầu ván', em: '🌉', need: ['wood', 'wood', 'wood', 'rope', 'rope'], desc: 'Bắc qua suối để vào Vườn Đá Bí Mật.' },
  torch: { name: 'Đuốc', em: '🔥', need: ['wood', 'rope'], desc: 'Soi đường trong Hang Đá Cổ.' },
};
export const blankAdv = () => ({ chests: {}, picks: {}, mats: { wood: 0, rope: 0 }, built: {} });
export const advOf = (r) => {
  const a = (r.adv ||= blankAdv());
  a.chests ||= {}; a.picks ||= {}; a.mats ||= { wood: 0, rope: 0 }; a.built ||= {};
  return a;
};

const CAVE = { x: 0, z: -1000, minX: -8, maxX: 8, minZ: -1008, maxZ: -992 }; // v1.39: dời xa hơn, nhường chỗ 6 vùng nối liền phía bắc
const CAVE_EXIT = { x: 0, z: -993.6 };
export const IN_CAVE = (z) => z < -900;

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const BOX = new THREE.BoxGeometry(1, 1, 1);
const box = (mat, sx, sy, sz, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(BOX, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; return m; };

function emojiTex(em) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); x.font = '92px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(em, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function chestMesh(big) {
  const g = new THREE.Group();
  const wood = lam(big ? '#6e3f9a' : '#8a5a32'), trim = lam('#e0b84a', { emissive: '#4a3400' });
  g.add(box(wood, 0.9, 0.48, 0.6, 0, 0.24, 0));
  g.add(box(trim, 0.94, 0.08, 0.64, 0, 0.06, 0));
  for (const sx of [-0.36, 0.36]) g.add(box(trim, 0.07, 0.5, 0.64, sx, 0.25, 0));
  const lid = new THREE.Group(); lid.position.set(0, 0.48, -0.3);
  lid.add(box(wood, 0.92, 0.2, 0.62, 0, 0.1, 0.31));
  lid.add(box(trim, 0.96, 0.06, 0.66, 0, 0.2, 0.31));
  lid.add(box(trim, 0.16, 0.18, 0.06, 0, 0.0, 0.63));
  g.add(lid);
  if (big) g.scale.setScalar(1.25);
  return { g, lid };
}

function dogMesh() {
  const g = new THREE.Group(), fur = lam('#9a6a3e'), dark = lam('#4a3020'), eye = lam('#111111');
  const body = box(fur, 0.42, 0.36, 0.85, 0, 0.55, 0); g.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.82, 0.48); g.add(head);
  head.add(box(fur, 0.36, 0.32, 0.36)); head.add(box(dark, 0.2, 0.16, 0.22, 0, -0.05, 0.24));
  for (const s of [-1, 1]) { head.add(box(dark, 0.09, 0.18, 0.08, s * 0.13, 0.22, -0.04)); head.add(box(eye, 0.05, 0.05, 0.02, s * 0.09, 0.06, 0.18)); }
  const legs = [];
  for (const [lx, lz] of [[-0.14, 0.3], [0.14, 0.3], [-0.14, -0.3], [0.14, -0.3]]) {
    const p = new THREE.Group(); p.position.set(lx, 0.42, lz); p.add(box(dark, 0.1, 0.42, 0.1, 0, -0.21, 0)); g.add(p); legs.push(p);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.68, -0.42); tail.add(box(fur, 0.07, 0.07, 0.32, 0, 0.06, -0.14)); g.add(tail);
  g.scale.setScalar(1.1);
  return { g, head, legs, tail };
}

export function makeAdventure(ctx) {
  const { scene, fx, GLOW, P } = ctx;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ents = [];
  const today = () => dstr();
  const adv = () => advOf(ctx.rpg());

  // ---------- Cầu ván qua suối + Vườn Đá Bí Mật ----------
  const col = ctx.colliders;
  const rock0 = lam('#6d6a70'), ROCK0 = new THREE.DodecahedronGeometry(1, 0);
  const wall = (x0, x1, z0, z1, n) => { col.boxes.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 }); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, o = new THREE.Mesh(ROCK0, rock0); o.position.set(x0 + (x1 - x0) * (x1 - x0 > z1 - z0 ? k : 0.5), 0.55, z0 + (z1 - z0) * (x1 - x0 > z1 - z0 ? 0.5 : k)); o.scale.set(0.75, 0.9 + (i % 2) * 0.3, 0.75); o.rotation.set(i, i * 2, 0); o.castShadow = true; scene.add(o); } };
  wall(-17.6, GARDEN.x1, GARDEN.z0 - 0.7, GARDEN.z0, 5);             // tường đá phía nam vườn
  wall(GARDEN.x1, GARDEN.x1 + 0.7, -44.3, GARDEN.z1, 2);            // nối với phế tích phía đông
  // hoa trong vườn cho có không khí "bí mật"
  const petal = ['#ff9ec4', '#ffe066', '#c9a3ff', '#ffffff'];
  for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), lam(petal[i % 4])); f.position.set(GARDEN.x0 + 0.4 + ((i * 7) % 11) / 11 * (GARDEN.x1 - GARDEN.x0 - 0.8), 0.28, GARDEN.z0 + 0.3 + ((i * 5) % 9) / 9 * (GARDEN.z1 - GARDEN.z0 - 0.6)); scene.add(f); }
  // Tìm đúng đoạn nước chắn lối cầu ván, kể cả khi chiều rộng bản đồ thay đổi.
  const crossingZ = (CROSS.z0 + CROSS.z1) / 2;
  const stream = col.boxes.find(b => b.minX < CROSS.x && b.maxX > CROSS.x
    && b.minZ >= CROSS.z0 && b.maxZ <= CROSS.z1 && b.minZ < crossingZ && b.maxZ > crossingZ);
  const streamSplit = [{ ...stream, maxX: CROSS.x - 1.0 }, { ...stream, minX: CROSS.x + 1.0 }];
  const bridge = new THREE.Group(); bridge.visible = false; scene.add(bridge);
  const plank = lam('#a8784a'), ropeM = lam('#d8c08a');
  const nP = 13;
  for (let i = 0; i < nP; i++) { const z = CROSS.z0 + (i + 0.5) * (CROSS.z1 - CROSS.z0) / nP; const p = box(plank, 2.1, 0.07, 0.28, CROSS.x + (i % 2 ? 0.04 : -0.04), 0.06 + Math.sin(Math.PI * (i + 0.5) / nP) * 0.12, z); bridge.add(p); }
  for (const s of [-1, 1]) { for (const z of [CROSS.z0, (CROSS.z0 + CROSS.z1) / 2, CROSS.z1]) bridge.add(box(plank, 0.1, 0.7, 0.1, CROSS.x + s * 1.0, 0.35, z)); bridge.add(box(ropeM, 0.04, 0.04, CROSS.z1 - CROSS.z0, CROSS.x + s * 1.0, 0.62, (CROSS.z0 + CROSS.z1) / 2)); }
  const setBridge = (on, anim = false) => {
    if (on === bridge.visible && !anim) return;
    bridge.visible = on;
    for (const b of [stream, ...streamSplit]) { const i = col.boxes.indexOf(b); if (i >= 0) col.boxes.splice(i, 1); }
    col.boxes.push(...(on ? streamSplit : [stream]));
    if (anim) bridge.children.forEach((c, i) => { c.visible = false; ctx.later(() => { c.visible = true; fx.sparks(c.position.clone().setY(0.3), '#ffe0a8', 4, 3); ctx.sfx.tap(); }, 90 * i); });
  };
  // biển chỉ dẫn ở bờ suối
  const sign = new THREE.Group(); sign.position.set(SIGN.x, 0, SIGN.z);
  sign.add(box(plank, 0.1, 1.1, 0.1, 0, 0.55, 0)); sign.add(box(lam('#c79a62'), 0.8, 0.42, 0.06, 0, 1.05, 0));
  const signIcon = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('🔨'), transparent: true, depthWrite: false })); signIcon.scale.setScalar(0.6); signIcon.position.set(0, 1.75, 0); sign.add(signIcon);
  scene.add(sign); col.circles.push({ x: sign.position.x, z: sign.position.z, r: 0.25 });
  ents.push({ kind: 'craft', x: sign.position.x, z: sign.position.z, mesh: sign, recipe: 'bridge' });

  // ---------- Hang Đá Cổ: cửa hang trong rừng + lòng hang ở xa ----------
  const rock = lam('#5d5a62'), rockD = lam('#3e3b42'), black = new THREE.MeshBasicMaterial({ color: '#050405' });
  const ROCK = new THREE.DodecahedronGeometry(1, 0);
  const rk = (m, x, y, z, s, sy = s) => { const o = new THREE.Mesh(ROCK, m); o.position.set(x, y, z); o.scale.set(s, sy, s); o.rotation.set(x * 1.7, z * 0.9, 0); o.castShadow = true; return o; };
  const caveIn = new THREE.Group(); caveIn.position.set(CAVE_IN.x - 1.4, 0, CAVE_IN.z);
  caveIn.add(rk(rock, 0, 0.9, -1.3, 1.1, 1.3), rk(rock, 0, 0.9, 1.3, 1.1, 1.3), rk(rockD, -0.3, 2.1, 0, 1.5, 0.8), rk(rock, -1.2, 0.8, 0, 1.3));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18), black); hole.rotation.y = Math.PI / 2; hole.position.set(0.15, 0.85, 0); hole.scale.y = 1.25; caveIn.add(hole);
  scene.add(caveIn); col.circles.push({ x: caveIn.position.x - 0.5, z: CAVE_IN.z, r: 1.3 });
  ents.push({ kind: 'cave', x: CAVE_IN.x, z: CAVE_IN.z, mesh: caveIn });

  const caveG = new THREE.Group(); caveG.position.set(CAVE.x, 0, CAVE.z); scene.add(caveG);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 28).rotateX(-Math.PI / 2), lam('#3b3631')); floor.receiveShadow = true; floor.position.y = 0.01; caveG.add(floor);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; caveG.add(rk(i % 3 ? rock : rockD, Math.cos(a) * 10, 0.8, Math.sin(a) * 9.2, 1.5 + (i % 4) * 0.3, 1.8 + (i % 3) * 0.5)); }
  const caveCol = { circles: [], boxes: [], bounds: { minX: CAVE.minX, maxX: CAVE.maxX, minZ: CAVE.minZ, maxZ: CAVE.maxZ } };
  // cột đá giữa hang
  for (const [x, z, s] of [[-4.5, -3, 1], [4.2, 1.5, 0.9], [-3, 4, 0.8], [5, -4.5, 1.1]]) { caveG.add(rk(rockD, x, 0.9, z, s, 1.6)); caveCol.circles.push({ x: CAVE.x + x, z: CAVE.z + z, r: s }); }
  // đuốc trên tường + tinh thể phát sáng
  const flames = [];
  for (const [x, z] of [[-6.5, -5.5], [6.5, -5.5], [-6.5, 5.5], [6.5, 5.5], [0, -7.2]]) {
    caveG.add(box(plank, 0.12, 1.2, 0.12, x, 0.6, z));
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffa040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(x, 1.35, z); f.scale.setScalar(1.2); caveG.add(f); flames.push(f);
  }
  const crystal = lam('#7fd8ff', { emissive: '#2a7aa8' });
  for (const [x, z] of [[-7, 0], [7, -1], [-2, 7], [3, -7]]) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), crystal); c.position.set(x, 0.4, z); c.scale.y = 1.8; caveG.add(c); }
  const portal = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#9fe0ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  portal.scale.set(2.2, 2.6, 1); portal.position.set(CAVE_EXIT.x, 1.1, CAVE_EXIT.z); scene.add(portal);
  ents.push({ kind: 'exit', x: CAVE_EXIT.x, z: CAVE_EXIT.z, mesh: portal });
  caveG.visible = false; portal.visible = false;

  // ---------- Hòm đồ ----------
  for (const c of CHESTS) {
    const { g, lid } = chestMesh(c.big);
    g.position.set(c.x, 0, c.z); g.rotation.y = c.x > 0 ? -0.35 : 0.35; // hơi quay về phía giữa đường
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c.big ? '#d6a8ff' : '#ffe08a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }));
    glow.scale.setScalar(c.big ? 2.4 : 1.8); glow.position.y = 0.5; g.add(glow);
    scene.add(g);
    const e = { kind: 'chest', ...c, mesh: g, lid, glow, openK: 0, cool: 0 };
    if (!IN_CAVE(c.z)) col.circles.push({ x: c.x, z: c.z, r: 0.6 }); else caveCol.circles.push({ x: c.x, z: c.z, r: 0.7 });
    ents.push(e);
  }

  // ---------- Nguyên liệu nhặt được ----------
  const picks = PICKS.map((p) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(MATS[p.mat].em), transparent: true, depthWrite: false }));
    s.scale.setScalar(0.75); s.position.set(p.x, 0.6, p.z); scene.add(s);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fff2c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    g.scale.setScalar(1.3); g.position.set(p.x, 0.45, p.z); scene.add(g);
    return { ...p, s, g, busy: false };
  });

  // ---------- Bẫy chông (giẫm lên thì chông trồi lên sau một nhịp) ----------
  const plateM = lam('#7d7466'), spikeM = lam('#c9c9d2');
  const CONE = new THREE.ConeGeometry(0.07, 0.45, 5).translate(0, 0.22, 0);
  const trapSpots = [[0.3, -27], [0, -45.5], [0.4, -52.2], [-0.3, -57.2]].map(([o, z]) => [ctx.pathX(z) + o, z]).concat([[-2, -999], [2.5, -1001.5], [0, -1003.5], [-3.2, -996.5], [3.5, -997]]);
  const traps = trapSpots.map(([x, z]) => {
    const plate = box(plateM, 0.95, 0.04, 0.95, x, 0.025, z); plate.castShadow = false; scene.add(plate);
    const sp = new THREE.Group(); sp.position.set(x, -0.5, z);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(CONE, spikeM); c.position.set(((i % 3) - 1) * 0.28, 0, (Math.floor(i / 3) - 1) * 0.28); sp.add(c); }
    sp.visible = false; scene.add(sp);
    return { x, z, sp, st: 'idle', t: 0 };
  });

  // ---------- Chó rượt ----------
  const dog = dogMesh(); dog.g.visible = false; scene.add(dog.g);
  const D = { st: 'none', x: 0, z: 0, yaw: 0, t: 0, next: 50 + Math.random() * 50, run: 0 };
  // ---------- Bẫy phi tiêu ----------
  const T = { next: 25 + Math.random() * 25, st: 'none', t: 0, side: 1, dodged: false, aim: null, btn: null };

  let inCave = false;
  const dbg = { kind: null }; // gỡ lỗi: ép dạng câu đố khi kiểm thử
  const busy = () => ctx.busy() || D.st === 'puzzle';

  // Mở bảng câu đố, chặn di chuyển trong lúc giải
  async function puzzle(title, hard = false) {
    ctx.setDialog({ kind: 'puzzle' });
    const cards = await ctx.getCards().catch(() => []);
    const kind = dbg.kind || pickPuzzle({ relax: ctx.relax(), cards });
    return runPuzzle(kind, { open: (h) => ctx.openSheet(h, 'puzzle'), sheet: ctx.sheet, later: ctx.later, sfx: ctx.sfx, title, hard }, cards);
  }

  function sync() {
    const a = adv(), d = today();
    for (const p of picks) { const got = a.picks[p.id] === d; p.s.visible = p.g.visible = !got; }
    for (const e of ents) if (e.kind === 'chest') { const done = a.chests[e.id] === d; e.glow.visible = !done; e.openK = done ? 1 : 0; e.lid.rotation.x = -1.7 * e.openK; }
    setBridge(!!a.built.bridge);
  }
  sync();

  async function openChest(e) {
    const a = adv();
    if (a.chests[e.id] === today()) return ctx.feed('<span class="s">[Hòm đồ]</span> Hòm này đã mở hôm nay. Mai quay lại nhé.');
    if (e.cool > 0) return ctx.feed(`<span class="s">[Hòm đồ]</span> Ổ khoá còn kẹt, thử lại sau ${Math.ceil(e.cool)} giây.`);
    const res = await puzzle(e.big ? 'Hòm báu: giải đố để mở' : 'Hòm đồ: giải đố để mở', !!e.hard);
    if (res !== true) { if (res === false) e.cool = 20; ctx.closeSheet(); return; }
    let got = null, full = false, stones = e.big ? 3 : 1 + (Math.random() < 0.4 ? 1 : 0);
    await ctx.saveRpg((r) => {
      const A = advOf(r); A.chests[e.id] = today();
      const g = ensureGear(r); g.stones = (g.stones || 0) + stones;
      if (e.big || Math.random() < 0.4) {
        const keys = Object.keys(BASES), base = keys[Math.floor(Math.random() * keys.length)];
        const rar = e.big ? 2 + (Math.random() < 0.35 ? 1 : 0) + (Math.random() < 0.08 ? 1 : 0) : Math.random() < 0.3 ? 1 : 0;
        if (g.items.length < BAG_MAX) got = newItem(g, base, Math.min(4, rar), 0); else { full = true; g.stones += 2; stones += 2; }
      }
    });
    e.glow.visible = false; e.opening = true; ctx.sfx.win();
    fx.rise(V(e.x, 0.6, e.z), e.big ? '#e0c0ff' : '#ffe9a8', 14, 0.5); fx.ring(V(e.x, 0, e.z), '#ffe08a', { size: 3 });
    const it = got && BASES[got.base];
    ctx.openSheet(`<div class="w3d-res"><div class="w3d-em">${e.big ? '💜' : '📦'}</div><div><div class="t">Mở hòm thành công!</div><div class="m">+${stones} 💠 Đá cường hoá${it ? ` · ${it.em} <b style="color:${RARITY[got.rar].color}">${esc(it.name)}</b> (${RARITY[got.rar].name})` : ''}${full ? ' · túi đầy nên đổi đồ thành đá' : ''}</div></div></div>
      <div class="w3d-row"><button class="w3d-btn pri" id="advOk">Tiếp tục</button></div>`, 'battle');
    ctx.sheet.querySelector('#advOk').onclick = () => ctx.closeSheet();
    ctx.onGear?.();
    ctx.onChest?.(e);
  }

  function craftSheet(id, onDone) {
    const R = RECIPES[id], a = adv();
    if (a.built[id]) { ctx.feed(`<span class="s">[Chế tạo]</span> ${R.em} ${R.name} đã có rồi.`); return onDone?.(); }
    ctx.setDialog({ kind: 'craft' });
    const slots = R.need.map(() => null);
    const draw = (msg = '') => {
      const used = (m) => slots.filter((s) => s === m).length;
      const full = slots.every(Boolean);
      ctx.openSheet(`<div class="w3d-pz"><div class="t">🔨 Chế tạo ${R.em} ${R.name}</div><div class="k">${R.desc} Chạm nguyên liệu để lắp vào từng ô.</div>
        <div class="w3d-craft">${R.need.map((m, i) => `<button data-s="${i}" class="${slots[i] ? 'on' : ''}">${MATS[m].em}</button>`).join('')}</div>
        <div class="w3d-mats">${Object.entries(MATS).map(([k, m]) => `<button data-m="${k}" ${a.mats[k] - used(k) <= 0 ? 'disabled' : ''}>${m.em} ${m.name} <b>×${Math.max(0, (a.mats[k] || 0) - used(k))}</b></button>`).join('')}</div>
        <div class="k">${msg || 'Nguyên liệu nằm rải rác ở Đồng Cỏ và Rừng Trúc Sương, mỗi ngày mọc lại.'}</div>
        <div class="w3d-row"><button class="w3d-btn" id="cfClose">Để sau</button><button class="w3d-btn pri" id="cfGo" ${full ? '' : 'disabled'}>Ghép lại</button></div></div>`, 'puzzle');
      ctx.sheet.querySelector('#cfClose').onclick = () => { ctx.closeSheet(); };
      ctx.sheet.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { slots[+b.dataset.s] = null; draw(); }; });
      ctx.sheet.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => {
        const m = b.dataset.m, i = slots.findIndex((s, k) => !s && R.need[k] === m);
        if (i < 0) { ctx.sfx.bad(); return draw(`Các ô còn trống không cần ${MATS[m].name}.`); }
        slots[i] = m; ctx.sfx.tap(); draw();
      }; });
      ctx.sheet.querySelector('#cfGo').onclick = async () => {
        await ctx.saveRpg((r) => { const A = advOf(r); for (const m of R.need) A.mats[m] = Math.max(0, (A.mats[m] || 0) - 1); A.built[id] = true; });
        ctx.closeSheet(); ctx.sfx.win();
        ctx.feed(`<span class="s">[Chế tạo]</span> Đã ghép xong ${R.em} ${R.name}!`);
        if (id === 'bridge') { setBridge(true, true); fx.rise(V(CROSS.x, 0.2, (CROSS.z0 + CROSS.z1) / 2), '#ffe0a8', 16, 1.2); }
        else fx.rise(V(P.x, 1, P.z), '#ffb060', 12, 0.4);
        onDone?.();
      };
    };
    draw();
  }

  function enterCave() {
    if (!adv().built.torch) return craftSheet('torch', () => { if (adv().built.torch) enterCave(); });
    ctx.feed('<span class="s">[Hang Đá Cổ]</span> Bạn thắp đuốc và bước vào hang…');
    ctx.fade(() => { ctx.teleport(CAVE_EXIT.x, CAVE_EXIT.z - 1.5); });
  }
  const leaveCave = () => ctx.fade(() => ctx.teleport(CAVE_IN.x + 1.2, CAVE_IN.z));

  function interact(e) {
    if (busy()) return;
    if (e.kind === 'chest') return openChest(e);
    if (e.kind === 'craft') return craftSheet(e.recipe);
    if (e.kind === 'cave') return enterCave();
    if (e.kind === 'exit') return leaveCave();
  }

  const hurt = (frac, why) => ctx.hurt(frac, why);

  function updateTraps(dt) {
    for (const t of traps) {
      const d = Math.hypot(P.x - t.x, P.z - t.z);
      if (t.st === 'idle') { if (d < 0.55 && !busy()) { t.st = 'arm'; t.t = 0.38; ctx.tone(1400, 900, 60, 'square', 0.05); } }
      else if (t.st === 'arm') { t.t -= dt; if (t.t <= 0) { t.st = 'up'; t.t = 0.9; t.sp.visible = true; ctx.tone(300, 120, 120, 'sawtooth', 0.06); if (d < 0.8) { hurt(0.08, 'Giẫm phải bẫy chông!'); fx.sparks(V(t.x, 0.3, t.z), '#e0e0ff', 10, 4); } else ctx.feed('<span class="s">[Bẫy]</span> Suýt nữa! Chông trồi lên ngay sau lưng.'); } }
      else if (t.st === 'up') { t.t -= dt; if (t.t <= 0) { t.st = 'cool'; t.t = 4; } }
      else if (t.st === 'cool') { t.t -= dt; if (t.t <= 0) t.st = 'idle'; }
      const want = t.st === 'up' ? 0 : -0.5;
      t.sp.position.y += (want - t.sp.position.y) * Math.min(1, dt * (t.st === 'up' ? 30 : 6));
      if (t.st !== 'up' && t.sp.position.y < -0.48) t.sp.visible = false;
    }
  }

  function dartBtn(show) {
    if (show && !T.btn) {
      T.btn = document.createElement('button'); T.btn.className = 'w3d-dodge'; T.btn.innerHTML = '🤸 NÉ!<small>Phi tiêu bay tới</small>';
      T.btn.onclick = () => { if (T.st !== 'warn') return; T.dodged = true; ctx.heroAct('Dodge_Forward', 1.3); const s = -T.side; P.vz -= 5; P.vx += s * 1.5; dartBtn(false); };
      ctx.root.appendChild(T.btn);
    } else if (!show && T.btn) { T.btn.remove(); T.btn = null; }
  }
  function updateDarts(dt, zone) {
    if (T.st === 'none') {
      if (inCave || zone === 'village' || busy() || D.st !== 'none') return;
      T.next -= dt;
      if (T.next > 0) return;
      T.st = 'warn'; T.t = ctx.relax() ? 1.9 : 1.35; T.side = Math.random() < 0.5 ? -1 : 1; T.dodged = false;
      ctx.dmgPop('❗', P.x, ctx.heroH + 0.4, P.z, 'warn'); ctx.tone(900, 1300, 90, 'square', 0.06);
      ctx.feed('<span class="s">[Bẫy]</span> Có tiếng lách cách trong bụi rậm…');
      dartBtn(true);
    } else if (T.st === 'warn') {
      T.t -= dt;
      if (busy()) { T.st = 'none'; T.next = 30; dartBtn(false); return; }
      if (T.t <= 0 || T.dodged) {
        T.st = 'fly'; dartBtn(false);
        const aim = V(P.x, 1.0, P.z);
        for (let i = 0; i < 3; i++) ctx.later(() => fx.bolt(V(aim.x + T.side * 9, 1.0, aim.z + (i - 1) * 0.5), V(aim.x - T.side * 3, 1.0, aim.z + (i - 1) * 0.5), '#d8b070', { dur: 0.42, arc: 0.05, size: 0.35, trail: true }), i * 70);
        ctx.later(() => {
          const away = Math.hypot(P.x - aim.x, P.z - aim.z) > 1.2;
          if (T.dodged || away) ctx.feed('<span class="s">[Bẫy]</span> Né đẹp! Phi tiêu bay vụt qua.');
          else { hurt(0.06, 'Trúng phi tiêu!'); fx.sparks(V(P.x, 1.1, P.z), '#ff7a5a', 8, 4); }
          T.st = 'none'; T.next = (ctx.relax() ? 60 : 35) + Math.random() * 40;
        }, 220);
      }
    }
  }

  function updateDog(dt, t, zone) {
    if (D.st === 'none') {
      dog.g.visible = false;
      if (inCave || zone === 'village' || busy()) return;
      D.next -= dt; if (D.next > 0) return;
      const a = Math.random() * Math.PI * 2;
      D.x = Math.max(-16, Math.min(16, P.x + Math.cos(a) * 12)); D.z = Math.max(-60, Math.min(-13, P.z + Math.sin(a) * 12));
      D.st = 'chase'; D.t = 0; dog.g.visible = true;
      ctx.feed('<span class="s">[Nguy hiểm]</span> 🐕 Chó dữ lao tới! Chạy về làng, hoặc để nó đuổi kịp rồi giải đố cho nó hiền lại.');
      bark();
    }
    let sp = 0, tx = P.x, tz = P.z;
    if (D.st === 'chase') {
      D.t += dt;
      if (P.z > -11 || inCave) { D.st = 'leave'; D.t = 0; ctx.feed('<span class="s">[Làng]</span> Con chó không dám vào làng, nó bỏ đi rồi.'); }
      else if (busy()) sp = 0;
      else {
        sp = D.t < 0.6 ? 0 : 5.1;
        if ((D.bark = (D.bark || 0) - dt) <= 0) { D.bark = 1.6; bark(); }
        if (Math.hypot(P.x - D.x, P.z - D.z) < 1.25) caught();
      }
    } else if (D.st === 'calm' || D.st === 'leave') {
      D.t += dt; sp = D.t < 1.2 ? 0 : 4; tx = D.x + (D.x - P.x); tz = D.z + (D.z - P.z);
      if (D.t > 5) { D.st = 'none'; D.next = (ctx.relax() ? 150 : 90) + Math.random() * 80; }
    }
    if (sp > 0) {
      const dx = tx - D.x, dz = tz - D.z, d = Math.hypot(dx, dz) || 1;
      D.x += (dx / d) * sp * dt; D.z += (dz / d) * sp * dt;
      D.x = Math.max(-17, Math.min(17, D.x)); D.z = Math.max(-61, Math.min(11, D.z));
      D.yaw = Math.atan2(dx, dz);
    } else if (D.st === 'chase' || D.st === 'puzzle') D.yaw = Math.atan2(P.x - D.x, P.z - D.z);
    D.run += dt * (sp > 0 ? sp * 3.2 : 0);
    dog.g.position.set(D.x, Math.abs(Math.sin(D.run)) * (sp > 0 ? 0.08 : 0), D.z); dog.g.rotation.y = D.yaw;
    dog.legs.forEach((l, i) => { l.rotation.x = sp > 0 ? Math.sin(D.run + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.7 : 0; });
    dog.tail.rotation.y = Math.sin(t * (D.st === 'calm' ? 18 : 6)) * (D.st === 'calm' ? 0.7 : 0.25);
    dog.head.rotation.x = D.st === 'calm' && D.t < 1.2 ? -0.3 : 0;
  }
  function bark() { ctx.tone(520, 300, 90, 'square', 0.07); ctx.tone(480, 260, 110, 'square', 0.06, 0.14); }
  async function caught() {
    D.st = 'puzzle'; P.vx = P.vz = 0;
    ctx.shake(0.3); bark();
    const res = await puzzle('Chó dữ chặn đường! Giải đố để làm nó hiền');
    ctx.closeSheet();
    if (res === true) { D.st = 'calm'; D.t = 0; fx.rise(V(D.x, 0.9, D.z), '#ff8fb0', 10, 0.4); ctx.feed('<span class="s">[Chó]</span> 🐕 Nó hiền hẳn, vẫy đuôi rồi chạy đi chơi.'); }
    else { D.st = 'leave'; D.t = 0.6; hurt(0.1, 'Bị chó đớp một cái!'); }
  }

  return {
    get inCave() { return inCave; },
    colliders: () => (IN_CAVE(P.z) ? caveCol : null), // theo vị trí ngay lúc này (vừa dịch chuyển vào hang)
    zone: () => (inCave ? { id: 'cave', name: 'Hang Đá Cổ', lv: 'Bí ẩn' } : null),
    near(maxD) {
      let best = null, bd = maxD;
      for (const e of ents) { if (IN_CAVE(e.z) !== inCave) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } }
      return best;
    },
    label(e) { return { chest: ['📦', 'MỞ'], craft: ['🔨', 'GHÉP'], cave: ['🕳️', 'VÀO'], exit: ['🚪', 'RA'] }[e.kind]; },
    targets: () => ents.filter((e) => IN_CAVE(e.z) === inCave).map((e) => e.mesh),
    entOf: (obj) => ents.find((e) => { let o = obj; while (o) { if (o === e.mesh) return true; o = o.parent; } return false; }),
    interact,
    sync,
    mapDots() {
      const a = adv(), d = today();
      const out = ents.filter((e) => e.kind === 'chest' && a.chests[e.id] !== d && IN_CAVE(e.z) === inCave).map((e) => ({ x: e.x, z: e.z, c: e.big ? '#b58cf0' : '#eab308', sq: true }));
      if (!inCave) out.push({ x: CAVE_IN.x, z: CAVE_IN.z, c: '#2b2b2b', sq: true }, { x: sign.position.x, z: sign.position.z, c: '#a8784a', sq: true });
      for (const p of picks) if (p.s.visible && !inCave) out.push({ x: p.x, z: p.z, c: '#ffffff', r: 2 });
      if (bridge.visible && !inCave) out.push({ x: CROSS.x, z: -41, c: '#a8784a', sq: true });
      if (D.st !== 'none' && !inCave) out.push({ x: D.x, z: D.z, c: '#7a4a2a', r: 3.4 });
      return out;
    },
    water: [],
    bridgeOn: () => bridge.visible,
    light() {
      if (!inCave) return false;
      ctx.dim('#151210', 0.55);
      return true;
    },
    update(dt, t) {
      const was = inCave; inCave = IN_CAVE(P.z);
      if (was !== inCave) { caveG.visible = portal.visible = inCave; ctx.relight(); }
      const zone = inCave ? 'cave' : (P.z > -12 ? 'village' : 'out');
      // nhặt nguyên liệu khi đi ngang qua
      for (const p of picks) {
        if (!p.s.visible || p.busy) continue;
        p.s.position.y = 0.6 + Math.sin(t * 3 + p.x) * 0.1; p.s.material.rotation = Math.sin(t * 2 + p.z) * 0.15;
        if (Math.hypot(P.x - p.x, P.z - p.z) < 1.1) {
          p.busy = true; p.s.visible = p.g.visible = false;
          fx.rise(V(p.x, 0.4, p.z), '#fff2c0', 6, 0.3); ctx.sfx.ok();
          ctx.saveRpg((r) => { const A = advOf(r); if (A.picks[p.id] === today()) return; A.picks[p.id] = today(); A.mats[p.mat] = (A.mats[p.mat] || 0) + 1; })
            .then(() => { p.busy = false; const n = adv().mats[p.mat]; ctx.feed(`<span class="s">[Nhặt]</span> +1 ${MATS[p.mat].em} ${MATS[p.mat].name} (có ${n})`); });
        }
      }
      for (const e of ents) {
        if (e.kind !== 'chest') continue;
        if (e.cool > 0) e.cool -= dt;
        if (e.opening) { e.openK = Math.min(1, e.openK + dt * 2.5); e.lid.rotation.x = -1.7 * e.openK * (2 - e.openK); if (e.openK >= 1) e.opening = false; }
        if (e.glow.visible) e.glow.material.opacity = 0.45 + Math.sin(t * 3 + e.x) * 0.2;
      }
      signIcon.position.y = 1.75 + Math.sin(t * 2.5) * 0.08;
      if (inCave) { flames.forEach((f, i) => { f.scale.setScalar(1.1 + Math.sin(t * 13 + i * 2) * 0.12 + Math.sin(t * 7.3 + i) * 0.08); }); portal.material.opacity = 0.7 + Math.sin(t * 2) * 0.2; }
      updateTraps(dt);
      updateDarts(dt, zone);
      updateDog(dt, t, zone);
    },
    // gỡ lỗi
    debug: { dbg, D, T, traps, ents, picks, forceDog: () => { D.next = 0; }, forceDarts: () => { T.next = 0; } },
  };
}
