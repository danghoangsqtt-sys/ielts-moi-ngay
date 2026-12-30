// Thế giới Phiêu lưu 3D (Phase 9): nhân vật pixel 2D đi trong thế giới 3D nhìn từ trên cao (kiểu HD-2D).
// Chức năng phụ của app: mở từ tab Trò chơi, phủ toàn màn hình, nút "Về app" quay lại.
// Đánh quái = trả lời câu hỏi Đọc, Nghe, Viết, Nói. Thắng trận cộng rất ít EXP + chỉ số đúng kỹ năng đã dùng; thua mất máu và một ít EXP.
// 100% chạy trên máy: three.js tải từ vendor/, cảnh dựng bằng code, lưu vào IndexedDB như thế giới 2D.
import * as THREE from 'three';
import { makeWeather } from './sg/weather.js';
import { buildWorld, collide, heightAt, canStep, zoneAt, PLACES, SPAWN, glowTex, blobTex, pathX, CASTLE_Z, TEMPLE_Z, ARENA, U } from './w3d/scenery.js';
import { makeAmbient } from './w3d/ambient.js';
import { makeBeast } from './w3d/beasts.js';
import { MAPS, mapOf, NEW_MOBS, NEW_MOB3D, BOSS_OVERRIDE, REALM_MOBS, realmAt, buildRealm, realmTheme, makePortal, MAP_NPC, MAPQ_NEED, mapqReward, mqOf, ARENA_R, REALM_Z, realmPath } from './w3d/realms.js';
import { STORY, storyOf, curChapter, storyHit, rewardText } from './w3d/story.js';
import { createJoystick } from './w3d/input.js';
import { TALKERS, lineOf } from './w3d/npcs.js';
import { packTestBank } from './reading.js';
import { loadActors, loadMobs, makeActor, makeCreature, CLASSES } from './w3d/actors.js';
import { SLOTS, RARITY, BASES, BAG_MAX, MAX_PLUS, ensureGear, newItem, itemOf, itemName, itemStats, gearTotals, equip, unequip, isEquipped, upgradeCost, salvageValue, rollMob, rollDrops } from './w3d/gear.js';
import { RPG_MOBS, RPG_ZONES, RPG_DAILY_FULL_BATTLES, RPG_SHOP } from './rpg-data.js';
import { drawMobArt, drawNpc, evoStageOf, mobPreviewURL } from './rpg-art.js';
import { getRpg, saveRpg, catchProb } from './rpg-store.js';
import { lookOf, makeWings } from './w3d/looks.js';
import { makePilot, makePilotNow, loadPilot, PILOTS, pilotOpen, pilotById } from './sg/pilots.js';
import { makeFx, SKILL_FX, SKILL_MAX, SKILL_MUL, HIT_COLOR } from './w3d/fx.js';
import { kitOf, skillIconStyle, basicOf } from './w3d/pilot-skills.js';
import { makeAdventure, advOf, MATS, RECIPES } from './w3d/adventure.js';
import { makeSandbox, SB_MATS, CONSUMABLES, bagOf } from './w3d/sandbox.js';
import { runPuzzle, PUZZLES } from './w3d/puzzles.js';
import { AUTHOR, aboutHtml } from './about.js';
Object.assign(MATS, SB_MATS); MATS.wood.en ||= 'wood'; MATS.rope.en ||= 'rope';
import { TIERS, SKILLS, STATS, tierImg, tierTitle, HERO_PROFILES } from './balance.js';
import { esc, dstr, shuffle, norm } from './utils.js';
import { getMeta, setMeta } from './db.js';
import { speak, speakDialog, SR, recognize, stopSpeech } from './speech.js';
import { dialogLines } from './reading.js';
import { weightedPick, queueInfo } from './srs.js';
import { deckExtras, preferFresh, markAsked } from './game-quiz.js';
import { gameLoader } from './game-loader.js';

const HERO_H = 2.5;
const WALK = 4.6;           // m/s khi đẩy cần hết cỡ
const REACH_NPC = 2.4;
const CAM_OFF = new THREE.Vector3(0, 17.5, 14.6); // nghiêng khoảng 50°
// Đánh quái bằng 4 kỹ năng IELTS; đúng kỹ năng nào thì thắng trận cộng EXP + chỉ số kỹ năng đó (rất ít, để cày mỗi ngày)
const MODES = {
  read: { name: 'Đọc', em: '📖', sk: 'rea' },
  listen: { name: 'Nghe', em: '🎧', sk: 'lis' },
  write: { name: 'Viết', em: '✍️', sk: 'wri' },
  speak: { name: 'Nói', em: '🗣️', sk: 'spe' },
};
const skOf = (m) => (MODES[m] || { sk: 'voc' }).sk;
// Độ khó bài đọc/nghe (lv 1–5 trong data/tests.json) theo vùng của quái
const PASS_LV = { A1: [1, 2], A2: [1, 2], B1: [2, 3], B2: [3, 4], C1: [4, 5], C2: [5, 5] };
// v3.16.1: biểu tượng nút Đánh (hai thanh kiếm bắt chéo, vẽ SVG cho sắc nét)
const ATK_SVG = `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><defs><linearGradient id="w3dBlade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe3ff"/></linearGradient></defs><g stroke="#3a1206" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M8 6 L12 6 L33 27 L29 31 L8 10 Z" fill="url(#w3dBlade)"/><path d="M40 6 L36 6 L15 27 L19 31 L40 10 Z" fill="url(#w3dBlade)"/><path d="M26 30 L33 23 L36 26 L29 33 Z M22 30 L15 23 L12 26 L19 33 Z" fill="#ffd34f"/><path d="M33 31 L39 37 M15 31 L9 37" stroke-width="4.2"/><path d="M33 31 L39 37 M15 31 L9 37" stroke="#8a4a1c" stroke-width="2.2"/><circle cx="40.5" cy="38.5" r="3" fill="#ffd34f"/><circle cx="7.5" cy="38.5" r="3" fill="#ffd34f"/></g></svg>`;
const DEF_SET = { quality: 'high', shake: true, sound: true, clock: 'real', cls: 'knight', relax: false };
// NPC trong làng dùng mô hình nào
const NPC_CLS = { elder: 'mage', merchant: 'rogue_hooded', blacksmith: 'barbarian' };
// v3.11.0: NPC là Lữ khách Starglade (tránh trùng Lữ khách người học đang dùng)
const NPC_PILOT = { elder: 'orro', merchant: 'tavi', blacksmith: 'tarn', guard: 'rook', lan: 'eira', farmer: 'ossa', bard: 'luma', ranger: 'kiri' };
const SPARE_PILOT = ['brin', 'vela', 'sola'];
const NPC_KEEP = { elder: ['2H_Staff'], merchant: [], blacksmith: ['2H_Axe'] };
// Đòn đánh theo kỹ năng: chém, phép, xoáy...
const ATK_ANIM = { read: '1H_Melee_Attack_Chop', vocab: '1H_Melee_Attack_Chop', listen: 'Spellcast_Shoot', write: '1H_Melee_Attack_Slice_Diagonal', colloc: '1H_Melee_Attack_Slice_Diagonal', speak: 'Spellcast_Raise' };

// Quái 3D: mô hình từng loài (id giữ như thế giới 2D để Linh thú, nhiệm vụ, sổ quái dùng chung).
// cr = sinh vật tự dựng (creatures.glb); cls = nhân vật có xương (KayKit Adventurers/Skeletons); an = tên hoạt ảnh
const SKA = { idle: 'Idle_Combat', walk: 'Walking_D_Skeletons', attack: '1H_Melee_Attack_Slice_Horizontal', hit: 'Hit_B', die: 'Death_C_Skeletons', spawn: 'Skeletons_Awaken_Standing', taunt: 'Taunt' };
const HUA = { idle: 'Idle', walk: 'Walking_A', attack: '1H_Melee_Attack_Stab', hit: 'Hit_A', die: 'Death_A', spawn: 'Cheer', taunt: 'Cheer' };
const MOB3D = {
  slime: { cr: 'slime', h: 0.7 },
  bat: { cr: 'bat', h: 1.05 },
  'kd-crab': { cr: 'crab', h: 0.95 },
  'kd-spider': { cr: 'spider', h: 1.15 },
  goblin: { cls: 'rogue', h: 1.45, tint: '#a9d48a', r: 'dagger', an: HUA },
  skeleton: { cls: 'skel_warrior', h: 2.05, r: 'Skeleton_Axe', l: 'Skeleton_Shield_Large_B', an: SKA },
  'kd-ghost': { cls: 'skel_mage', h: 2.0, r: 'Skeleton_Staff', tint: '#bfe6ff', ghost: true, glow: '#1d3d5c', float: 0.35, an: { ...SKA, walk: 'Idle_Combat', attack: 'Spellcasting' } },
  'kd-ogre': { cls: 'barbarian', h: 3.1, tint: '#b5c39a', r: 'axe_2handed', an: { ...HUA, attack: '2H_Melee_Attack_Spin' } },
  'w-bones': { cls: 'skel_minion', h: 1.8, r: 'Skeleton_Blade', an: SKA },
  'w-archer': { cls: 'skel_rogue', h: 1.95, r: 'Skeleton_Crossbow', an: { ...SKA, attack: '1H_Ranged_Shoot' } },
  // v1.37 Chặng 2
  'dark-knight': { cls: 'knight', h: 2.25, tint: '#7d6f9c', r: 'sword_2handed', an: { ...HUA, attack: '2H_Melee_Attack_Chop' } },
  'w-guard': { cls: 'skel_warrior', h: 2.2, tint: '#d9b98f', r: 'Skeleton_Blade', l: 'Skeleton_Shield_Small_A', an: SKA },
  'w-warlock': { cls: 'skel_mage', h: 2.1, r: 'Skeleton_Staff', tint: '#d7b8ff', glow: '#3a1d5c', float: 0.25, an: { ...SKA, walk: 'Idle_Combat', attack: 'Spellcasting' } },
};
Object.assign(MOB3D, NEW_MOB3D(HUA, SKA)); // v1.38: quái và boss của 10 map
// Quái chỉ có ở thế giới 3D (không thu phục làm Linh thú)
const EXTRA_MOBS = {
  'w-bones': { id: 'w-bones', name: 'Lính Xương', en: 'Bone Soldier', hp: 66, atk: 11, exp: 12, gold: 18, lv: 'A2', noCatch: true, em: '💀' },
  'w-archer': { id: 'w-archer', name: 'Cung Thủ Xương', en: 'Bone Archer', hp: 92, atk: 15, exp: 17, gold: 27, lv: 'B1', noCatch: true, em: '🏹' },
  'w-guard': { id: 'w-guard', name: 'Vệ Binh Thành Cổ', en: 'Castle Guard', hp: 118, atk: 18, exp: 21, gold: 38, lv: 'B2', noCatch: true, em: '🛡️' },
  'w-warlock': { id: 'w-warlock', name: 'Pháp Sư Lửa Tím', en: 'Violet Warlock', hp: 138, atk: 21, exp: 26, gold: 48, lv: 'C1', noCatch: true, em: '🕯️' },
};
const specOf = (id) => (BOSS_OVERRIDE[id] ? { ...RPG_MOBS[id], ...BOSS_OVERRIDE[id] } : RPG_MOBS[id] || EXTRA_MOBS[id] || NEW_MOBS[id]);
const EXTRA_SPOTS = { meadow: [[0.5, -26, 'w-bones'], [-10, -33, 'w-bones']], mistforest: [[-8.5, -51, 'w-archer'], [4.2, -52.2, 'w-archer']],
  oldcastle: [[-9.5, -72, 'w-guard'], [9, -76.5, 'w-guard'], [0.8, -70, 'w-archer']], darktemple: [[-6, -98, 'w-warlock'], [6.5, -99.5, 'w-warlock']] };
// Boss của 10 map: mỗi đòn tối đa 20% máu (cần ít nhất 5 câu đúng), dưới 50% máu thì nổi giận (đòn mạnh hơn), hồi sinh sau 3 phút
const BOSS_CAP = 0.2, BOSS_RESPAWN = 180000;
const BOSS_IDS = new Set(MAPS.map((m) => m.boss));
const isBoss = (id) => BOSS_IDS.has(id);
// chỗ đứng của boss trên đường chính (map 4 dùng đấu trường)
const BOSS_SPOT = { meadow: [-1, -32.5], mistforest: [-1.5, -50.5], oldcastle: [0.5, -78] };
const BOSS_FIRE = { 'boss-naga': '#b46cff', 'boss-frost': '#9fdcff', 'boss-phoenix': '#ff7a2a', 'boss-dragon': '#ff8a3d', 'boss-sphinx': '#ffd36b', 'boss-jaguar': '#ffe08a' };
// Cách đánh theo vũ khí: cận chiến áp sát, tầm xa đứng xa và né, phép thuật đứng giữa và hồi máu
const STYLE = {
  melee: { em: '⚔️', name: 'Cận chiến', reach: 2.6, dmg: 1.15, desc: 'Áp sát rồi chém: sát thương +15%, nhưng chịu trọn đòn phản công khi trả lời sai.' },
  ranged: { em: '🏹', name: 'Tầm xa', reach: 6, dmg: 1, dodge: 0.3, desc: 'Đứng cách quái 6 m để bắn: 30% né được đòn phản công khi trả lời sai.' },
  magic: { em: '🔮', name: 'Phép thuật', reach: 4.5, dmg: 0.95, heal: 0.06, desc: 'Đứng cách 4,5 m để niệm phép: mỗi câu đúng hồi 6% máu.' },
};
const styleOfBase = (b) => (b?.ranged ? 'ranged' : b?.magic ? 'magic' : 'melee');
const MOB_CLS = [...new Set(Object.values(MOB3D).map((d) => d.cls).filter(Boolean))];

let active = null;
let mounting = false;
export function stopWorld3d() { if (active) { active.destroy(); active = null; } }

function ensureCss() {
  if (document.getElementById('w3dCss')) return;
  const l = document.createElement('link');
  l.id = 'w3dCss'; l.rel = 'stylesheet'; l.href = './world3d.css';
  document.head.appendChild(l);
}

// Cắt ảnh nhân vật theo viền trong suốt để chân nhân vật chạm đất
async function heroArt(n) {
  const img = new Image();
  img.src = `./img/hero/hero-${String(n).padStart(2, '0')}.webp`;
  await img.decode();
  const s = document.createElement('canvas'); s.width = img.width; s.height = img.height;
  const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, s.width, s.height).data;
  let x0 = s.width, y0 = s.height, x1 = 0, y1 = 0;
  for (let y = 0; y < s.height; y += 2) for (let xx = 0; xx < s.width; xx += 2) {
    if (d[(y * s.width + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0) { x0 = 0; y0 = 0; x1 = s.width - 1; y1 = s.height - 1; }
  const w = x1 - x0 + 4, h = y1 - y0 + 4;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(s, x0 - 2, y0 - 2, w, h, 0, 0, w, h);
  return { canvas: c, aspect: w / h, src: img.src };
}

// Bảng màu theo giờ: đêm, bình minh, ngày, hoàng hôn
const PAL = {
  // v1.21: giảm ánh sáng trời (hi), tăng nắng (di) để mặt sáng/tối rõ hơn; có bóng đổ thật
  night: { sky: '#4a5f9c', gnd: '#161c2a', hi: 0.95, dir: '#9fb2ff', di: 1.0, fog: '#26304e', n: 1 },
  dawn: { sky: '#ffd2a8', gnd: '#4f4a34', hi: 1.1, dir: '#ffae72', di: 2.6, fog: '#efc6a6', n: 0.25 },
  day: { sky: '#cfe5ff', gnd: '#46552f', hi: 0.95, dir: '#fff2d6', di: 3.7, fog: '#d9e8ee', n: 0 },
  dusk: { sky: '#ffb98c', gnd: '#46393a', hi: 1.0, dir: '#ff9358', di: 2.4, fog: '#e2ae8e', n: 0.45 },
};
const KEYS = [[0, 'night'], [5, 'night'], [6.5, 'dawn'], [8, 'day'], [16.5, 'day'], [18, 'dusk'], [19.5, 'night'], [24, 'night']];
function palAt(h) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [h0, a] = KEYS[i], [h1, b] = KEYS[i + 1];
    if (h >= h0 && h <= h1) { const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0); return { a: PAL[a], b: PAL[b], t }; }
  }
  return { a: PAL.day, b: PAL.day, t: 0 };
}

export async function mountWorld3d(el, host) {
  if (mounting || (active && document.body.contains(active.root))) { el.innerHTML = '<p class="muted small">Đang ở Thế giới 3D…</p>'; return; }
  stopWorld3d();
  mounting = true;
  try { await mountInner(el, host); } finally { mounting = false; }
}

async function mountInner(el, host) {
  const test = document.createElement('canvas');
  if (!test.getContext('webgl2')) { host.fail('Máy này chưa hỗ trợ WebGL2 nên chưa mở được Thế giới 3D.'); return; }
  ensureCss();
  el.innerHTML = '<p class="muted small">Đang ở Thế giới 3D…</p>';
  // Hẹn giờ và micro của trận: rời 3D thì huỷ hết, không chạy tiếp
  let dead = false; let mic = null; const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  const listen = async () => { mic = recognize(); try { return await mic.done; } finally { mic = null; } };

  const heroMeta = (await host.getHero?.()) || { name: 'Lin', gender: 'male', profile: 'warrior' };
  const defCls = HERO_PROFILES[heroMeta.profile]?.cls3d || DEF_SET.cls;
  const S = { ...DEF_SET, cls: defCls, ...(await getMeta('w3d', {})) };
  let rpg = await getRpg();
  if (!rpg.gear) rpg = await saveRpg((r) => { ensureGear(r); });
  // v3.13.0: hạt giống cao nguyên riêng của người học (trường mới, không đụng dữ liệu cũ)
  if (!rpg.worldSeed) rpg = await saveRpg((r) => { r.worldSeed ||= 1 + Math.floor(Math.random() * 2147483000); });
  const GT = () => gearTotals(rpg.gear);
  let wall = await host.getWallet();
  let cards = await host.getCards();
  // v1.94.0: từ bổ sung theo trình độ (kho Từ điển offline, không ghi SRS) + trí nhớ câu vừa hỏi chung mọi trò
  let extras = [];
  deckExtras(cards).then((g) => { extras = g.extras || []; }).catch(() => {});
  const pickFresh = (list, tag) => { const c = weightedPick(preferFresh(list, (x) => tag + x.front), 1)[0]; if (c) markAsked(tag + c.front); return c; };
  const rank = () => host.getRank() || { tier: 0, st: {} };
  const tierIdx = Math.min(TIERS.length - 1, rank().tier || 0);
  const tier = TIERS[tierIdx];
  const LOOK = lookOf(tierIdx); // dáng 3D theo bậc, giống tranh 2D

  // ---------- Khung DOM ----------
  const root = document.createElement('div');
  root.className = 'w3d';
  root.innerHTML = `
    <canvas class="w3d-cv" aria-label="Thế giới phiêu lưu 3D"></canvas><div class="w3d-vig"></div>
    <div class="w3d-touch"></div>
    <div class="w3d-tags"></div>
    <div class="w3d-hurt"></div>
    <div class="w3d-load"><div class="w3d-spin"></div><div>Đang dựng thế giới…</div><div class="w3d-by">Trò chơi của ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}</div></div>
    <div class="w3d-top">
      <div class="w3d-me w3d-glass">
        <div class="w3d-ava"><span class="clip"><img alt="" src="${tierImg(tierIdx, heroMeta.gender)}" onerror="this.onerror=null;this.src='${tierImg(tierIdx, 'male')}'"></span><span class="rk">Bậc ${tierIdx}</span></div>
        <div class="w3d-bars"><div class="nm">${esc(heroMeta.name || tierTitle(tierIdx, heroMeta.gender))} <small>Band ${tier.band}</small></div>
          <div class="bar hp"><i id="wHp"></i></div><div class="bar xp" title="Tiến độ chỉ số lên bậc"><i id="wXp"></i></div></div>
      </div>
      <div class="w3d-money"><span class="pill w3d-glass">🪙 <b id="wGold">0</b></span><span class="pill w3d-glass">🔮 <b id="wOrbs">0</b></span></div>
    </div>
    <div class="w3d-side">
      <button class="w3d-back w3d-glass" id="wBack">← Về app</button>
      <div class="w3d-buffs" id="wBuffs"></div>
    </div>
    <div class="w3d-map" id="wMap"><canvas width="168" height="168"></canvas><div class="zone" id="wZone"></div><span class="w3d-map-ic">🗺️</span></div>
    <div class="w3d-track w3d-glass" id="wTrack"></div>
    <div class="w3d-feed" id="wFeed"></div>
    <div class="w3d-joy"><i></i></div>
    <div class="w3d-hint" id="wHint">Chạm và kéo ở nửa trái màn hình để đi · chạm vào quái để đánh</div>
    <div class="w3d-skills">
      <button class="w3d-sk s1" data-mode="read">📖<small>Đọc</small></button>
      <button class="w3d-sk s2" data-mode="listen">🎧<small>Nghe</small></button>
      <button class="w3d-sk s3" data-mode="write">✍️<small>Viết</small></button>
      ${SR ? '<button class="w3d-sk s4" data-mode="speak">🗣️<small>Nói</small></button>' : ''}
      <button class="w3d-atk" id="wAtk" aria-label="Đánh"><span class="w3d-atk-ic" id="wAtkEm">${ATK_SVG}</span><small id="wAtkTx">ĐÁNH</small></button>
    </div>
    <nav class="w3d-menu">
      <button data-menu="hero">🧑<small>Nhân vật</small></button>
      <button data-menu="bag">🎒<small>Túi</small></button>
      <button data-menu="pets">🐾<small>Linh thú</small></button>
      <button data-menu="set">⚙️<small>Cài đặt</small></button>
    </nav>
    <div class="w3d-sheet" id="wSheet"></div>
    <div class="w3d-qp" id="wQp"></div>`;
  document.body.appendChild(root);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  const $ = (s) => root.querySelector(s);
  const cv = $('.w3d-cv'), tagsEl = $('.w3d-tags'), sheet = $('#wSheet'), qp = $('#wQp');

  // ---------- Renderer, cảnh, camera, ánh sáng ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', stencil: false });
  } catch (e) {
    root.remove(); document.body.style.overflow = prevOverflow;
    host.fail('Không mở được đồ hoạ 3D trên máy này.');
    return;
  }
  // Điện thoại (màn nhỏ): giảm độ phân giải tối đa, bóng nhẹ hơn, ẩn vật ở xa sớm hơn (tablet giữ chất lượng tốt)
  const PHONE = Math.min(window.innerWidth, window.innerHeight) < 600;
  const FAR = PHONE ? 24 : 30;
  let pr = Math.min(window.devicePixelRatio || 1, S.quality === 'low' ? 1 : PHONE ? 1.4 : 1.6);
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e6eae4', 28, 58);
  scene.background = new THREE.Color('#e6eae4');
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 120);
  camera.position.copy(CAM_OFF); camera.lookAt(0, 0, 0);
  const camQ = camera.quaternion.clone();
  const hemi = new THREE.HemisphereLight('#d8ecff', '#7c8c58', 1.75);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.6);
  sun.position.set(-6, 10, 4);
  // đèn hắt phía sau, xanh lạnh: tách viền nhân vật khỏi nền
  const rim = new THREE.DirectionalLight('#a9c8ff', 0.55);
  rim.position.set(6, 6, -10);
  scene.add(hemi, sun, rim, sun.target);
  // Bóng đổ thật (tắt ở chất lượng thấp): bản đồ bóng đi theo camera
  // Bóng: chỉ ở chất lượng Cao. Điện thoại chỉ nhân vật và quái đổ bóng (nhà, cây không), bản đồ bóng 1024 px
  let SHADOW = S.quality !== 'low';
  const SUN_OFF = new THREE.Vector3(-12, 22, 8);
  if (SHADOW) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    sun.castShadow = true;
    const ms = PHONE ? 1024 : 2048, half = PHONE ? 14 : 17;
    sun.shadow.mapSize.set(ms, ms);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 2, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  }

  const npcPilot = (k) => (NPC_PILOT[k] === (rpg.pilot || 'sola') ? SPARE_PILOT.find((p) => p !== rpg.pilot) : NPC_PILOT[k]);
  let world;
  try {
    [world] = await Promise.all([buildWorld(scene, S.quality, rpg.worldSeed), loadPilot(rpg.pilot || 'sola').catch(() => null), ...Object.keys(NPC_PILOT).map((k) => loadPilot(npcPilot(k)).catch(() => null)), loadActors([LOOK.cls, 'rogue', ...Object.values(NPC_CLS), ...TALKERS.map((t) => t.cls), ...MOB_CLS.filter((c) => CLASSES[c])]).then(() => loadMobs(MOB_CLS))]);
  } catch (e) {
    console.warn('w3d: không tải được mô hình', e);
    renderer.dispose(); root.remove(); document.body.style.overflow = prevOverflow;
    host.fail('Chưa tải được mô hình 3D. Lần đầu mở cần có mạng, thử lại nhé.');
    return;
  }
  if (!root.isConnected) { renderer.dispose(); return; } // đã rời đi trong lúc tải
  if (SHADOW) scene.traverse((o) => { if (!o.isMesh) return; o.receiveShadow = true; if (!o.userData.noCast && !PHONE) o.castShadow = true; });
  // máy yếu: khung hình vẫn chậm sau khi đã hạ độ phân giải thì tắt bóng
  let slowT = 0;
  function dropShadows() {
    if (!SHADOW) return;
    SHADOW = false; sun.castShadow = false; renderer.shadowMap.enabled = false;
    scene.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
    feed('<span class="s">[Hệ thống]</span> Máy hơi chậm nên đã tắt bóng đổ cho mượt hơn.');
  }

  // ---------- Hoạ tiết dùng chung ----------
  const GLOW = glowTex(), BLOB = blobTex();
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blobMat = new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false });
  const mkBlob = (s) => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.set(s, 1, s * 0.75); m.renderOrder = 1; scene.add(m); return m; };
  const billboard = (tex, w, h, footFrac = 0) => {
    const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - footFrac * h, 0);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.06, depthWrite: true });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; scene.add(m); return m;
  };

  // ---------- Nhân vật ----------
  const art = { src: `./img/hero/hero-${String(tier.img).padStart(2, '0')}.webp` };
  // v3.6.0: Lữ khách Starglade (meta.rpg.pilot) thay Hiệp sĩ KayKit; giữ cánh bậc 8, hào quang bậc 5. Lỗi tải thì dùng Hiệp sĩ.
  const mkHero = async () => (await makePilot(rpg.pilot || 'sola', { height: 2.15 }).catch(() => null)) || makeActor(LOOK.cls, { height: 2.15, look: LOOK });
  const hero = await mkHero();
  const dollHero = await mkHero();
  scene.add(hero.obj); hero.play('Idle');
  const wings = LOOK.wings ? makeWings(LOOK.wings) : null;
  if (wings) hero.obj.add(wings);
  const gearModels = () => { const g = rpg.gear, w = itemOf(g, g.eq.weapon), o = itemOf(g, g.eq.off); return { r: w ? BASES[w.base].model : null, l: o ? BASES[o.base].model : null, rarR: w?.rar || 0, rarL: o?.rar || 0, plusR: w?.plus || 0 }; };
  hero.setGear(gearModels());
  // Nhân vật 3D trong túi đồ: bản sao của hero trong cảnh nhỏ riêng, vẽ bằng chính renderer vào render target rồi chép sang <canvas> 2D.
  // Mặc gì cầm gì thấy ngay; vuốt để xoay, chạm để vung vũ khí.
  const doll = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(28, 0.75, 0.1, 30), actor: null, rt: null, buf: null, img: null, cv: null, ctx: null, yaw: 0.45, spinV: 0, skip: 0 };
  doll.scene.add(new THREE.HemisphereLight('#ffffff', '#b9a98c', 1.9));
  { const d = new THREE.DirectionalLight('#fff4e0', 2.2); d.position.set(2.5, 4, 3.5); doll.scene.add(d); const r = new THREE.DirectionalLight('#bcd4ff', 0.9); r.position.set(-3, 2, -2); doll.scene.add(r); }
  doll.cam.position.set(0, 1.2, 5.4); doll.cam.lookAt(0, 1.02, 0);
  function dollMount(cv) {
    if (!doll.actor) {
      doll.actor = dollHero;
      if (LOOK.wings) doll.actor.obj.add(makeWings(LOOK.wings));
      doll.scene.add(doll.actor.obj); doll.actor.play('Idle');
      doll.actor.obj.traverse((o) => { o.castShadow = false; });
    }
    doll.actor.setGear(gearModels());
    const W = cv.width, H = cv.height;
    if (!doll.rt || doll.rt.width !== W || doll.rt.height !== H) {
      doll.rt?.dispose();
      doll.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); doll.rt.texture.colorSpace = THREE.SRGBColorSpace;
      doll.buf = new Uint8Array(W * H * 4);
    }
    doll.cv = cv; doll.ctx = cv.getContext('2d'); doll.img = doll.ctx.createImageData(W, H);
    let px = null;
    cv.addEventListener('pointerdown', (e) => { px = e.clientX; cv.setPointerCapture(e.pointerId); doll.moved = 0; });
    cv.addEventListener('pointermove', (e) => { if (px == null) return; const d = e.clientX - px; px = e.clientX; doll.yaw += d * 0.018; doll.spinV = d * 0.6; doll.moved += Math.abs(d); });
    cv.addEventListener('pointerup', () => {
      px = null;
      if (doll.moved < 6 && !doll.actor.busy()) { const w = itemOf(rpg.gear, rpg.gear.eq.weapon), wb = BASES[w?.base]; doll.actor.play(wb?.ranged || wb?.magic ? 'Spellcast_Shoot' : w ? '1H_Melee_Attack_Chop' : 'Cheer', { once: true, then: () => doll.actor.play('Idle') }); sfx.tap(); }
    });
  }
  function dollFrame(dt) {
    if (!doll.cv) return;
    if (!doll.cv.isConnected) { doll.cv = null; return; }
    if ((doll.skip = (doll.skip + 1) % 2)) return; // 2 khung vẽ 1 lần là đủ mượt
    dt *= 2;
    doll.actor.update(dt);
    doll.spinV *= Math.exp(-4 * dt); doll.yaw += doll.spinV * dt * 0.02 + dt * 0.12;
    doll.actor.obj.rotation.y = doll.yaw;
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    renderer.setRenderTarget(doll.rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(doll.scene, doll.cam);
    renderer.readRenderTargetPixels(doll.rt, 0, 0, doll.rt.width, doll.rt.height, doll.buf);
    renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
    const W = doll.rt.width, H = doll.rt.height, row = W * 4, out = doll.img.data;
    for (let y = 0; y < H; y++) out.set(doll.buf.subarray((H - 1 - y) * row, (H - y) * row), y * row); // WebGL lật dọc
    doll.ctx.putImageData(doll.img, 0, 0);
  }
  function gearChanged() { hero.setGear(gearModels()); if (doll.actor) doll.actor.setGear(gearModels()); const mh = 100 + tierIdx * 10 + GT().hp; P.hp = Math.min(mh, P.hp + Math.max(0, mh - P.maxHp)); P.maxHp = mh; hud(); }
  let heroYaw = 0;
  const heroShadow = mkBlob(1.5);
  const maxHp = 100 + tierIdx * 10 + GT().hp;
  const P = { x: SPAWN.x, z: SPAWN.z, vx: 0, vz: 0, dir: 1, walkT: 0, hp: maxHp, maxHp, lunge: 0, knock: 0, flash: 0, dust: 0 };
  let auraPts = null;
  if (LOOK.aura) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(36).fill(0), 3));
    auraPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, map: GLOW, color: LOOK.aura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    auraPts.frustumCulled = false; scene.add(auraPts);
  }

  // ---------- Sprite vẽ bằng code (quái, NPC) ----------
  function canvasSprite(cw, ch, w, h, foot) {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = billboard(tex, w, h, foot);
    return { c, ctx: c.getContext('2d'), tex, mesh };
  }
  const mobs = [];
  const proxyGeo = new THREE.CylinderGeometry(0.8, 0.8, 1, 8).translate(0, 0.5, 0);
  const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function makeMobView(id) {
    const d = MOB3D[id] || MOB3D.slime;
    const v = d.build ? makeBeast(d) : d.cr ? makeCreature(d.cr, { height: d.h, tint: d.tint }) : makeActor(d.cls, { height: d.h, keep: [], tint: d.tint, ghost: d.ghost, glow: d.glow });
    if (!d.cr && !d.build) v.setGear({ r: d.r || null, l: d.l || null });
    v.def = d; v.an = d.an || {};
    v.act = (name, o) => v.play(v.an[name] || name, o);
    scene.add(v.obj); v.act('idle');
    return v;
  }
  const mkMob = (id, x, z, zoneId) => {
    const spec = specOf(id); if (!spec) return;
    const big = 1;
    const view = makeMobView(id);
    const hit = new THREE.Mesh(proxyGeo, proxyMat); scene.add(hit);
    const sp = { mesh: hit };
    const tag = document.createElement('div'); tag.className = 'w3d-tag mob';
    tag.innerHTML = `<b>${esc(spec.name)}</b> · ${spec.lv}<span class="hpm"><i></i></span>`;
    tagsEl.appendChild(tag);
    const mob = { id, spec, zoneId, home: { x, z }, x, z, dir: 1, alive: true, respawnAt: 0, sp, view, yaw: Math.random() * 6, moving: false, mvx: 0, mvz: 1, tag, shadow: mkBlob(Math.min(2.4, 0.9 + view.def.h * 0.35)), next: 0, tx: x, tz: z, wait: Math.random() * 2, flash: 0, lunge: 0, cool: 0, big, base: big };
    rerollMob(mob); mobs.push(mob);
  };
  function rerollMob(m) {
    Object.assign(m, rollMob(m.spec));
    m.big = m.base * (m.elite ? 1.22 : 1);
    m.view.obj.scale.setScalar(m.big);
    m.sp.mesh.scale.set(m.big * (m.view.def.w || 1), (m.view.def.h + 0.3) * m.big, m.big * (m.view.def.w || 1));
    m.tagH = (m.view.top || m.view.def.h) * m.big + (m.view.def.float || 0);
    m.tag.classList.toggle('elite', !!m.elite); m.tag.classList.toggle('boss', !!m.spec.boss);
    m.tag.innerHTML = `<b>${m.elite ? '★ ' : ''}${esc(m.spec.name)}</b> · Lv ${m.lv}${m.elite ? ' · Tinh anh' : m.spec.boss ? ' · Boss' : ''}<span class="hpm"><i></i></span>`;
  }
  const zoneMobs = (zid) => (RPG_ZONES[zid]?.mobs || []).map((m) => m.id);
  for (const zid of ['meadow', 'mistforest', 'oldcastle', 'darktemple']) {
    const ids = zoneMobs(zid).filter((id) => !isBoss(id));
    PLACES[zid].forEach(([x, z], i) => ids.length && mkMob(ids[i % ids.length], x, z, zid));
    for (const [x, z, id] of EXTRA_SPOTS[zid] || []) mkMob(id, x, z, zid);
    const [bx, bz] = zid === 'darktemple' ? PLACES.boss : BOSS_SPOT[zid];
    mkMob(mapOf(zid).boss, bx, bz, zid);
  }
  for (const m of mobs) if (isBoss(m.id)) { m.roam = 1.2; m.yaw = 0; }
  // Vùng đất xa (map 5–10): chỉ dựng khi đi qua Cổng Thời Không lần đầu
  const realms = {};
  let curRealm = null;
  const npcData = Object.fromEntries((RPG_ZONES.village?.npcs || []).map((n) => [n.id, n]));
  const npcs = PLACES.npcs.map((p) => {
    const d = npcData[p.id] || { id: p.id, name: p.id, role: 'quest' };
    const pil = makePilotNow(npcPilot(p.id), { height: 1.95 });
    const act = pil || makeActor(NPC_CLS[p.id] || 'mage', { height: 2.05, keep: NPC_KEEP[p.id] });
    const smithIdle = pil ? 'Work' : 'Use_Item';
    act.obj.position.set(p.x, 0, p.z); act.obj.rotation.y = 0; scene.add(act.obj); act.play(p.id === 'blacksmith' ? smithIdle : 'Idle', { speed: p.id === 'blacksmith' ? 0.6 : 1 });
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 8).translate(0, 1.2, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hit.position.set(p.x, 0, p.z); scene.add(hit);
    return { ...p, data: d, act, sp: { mesh: hit }, shadow: mkBlob(1.1), yaw: 0, idle: p.id === 'blacksmith' ? [smithIdle, 0.6] : ['Idle', 1] };
  });
  // Dân làng (js/w3d/npcs.js): đi dạo, mỗi ngày nói một câu tiếng Anh
  const npcIcon = { elder: '📜', merchant: '🛒', blacksmith: '⚒️' };
  for (const t of TALKERS) {
    const line = lineOf(t);
    const pil = makePilotNow(npcPilot(t.id), { height: 1.9 });
    const act = pil || makeActor(t.cls, { height: 2.0, keep: t.keep });
    act.obj.position.set(t.x, 0, t.z); scene.add(act.obj);
    const idle = pil ? ['Idle', 1] : [t.idle || 'Idle', t.idleSpeed || 1];
    act.play(idle[0], { speed: idle[1] });
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 8).translate(0, 1.2, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hit.position.set(t.x, 0, t.z); scene.add(hit);
    npcs.push({ id: t.id, x: t.x, z: t.z, data: { id: t.id, name: t.name, role: 'talk', en: line.en, vi: line.vi }, talker: t, act, sp: { mesh: hit }, shadow: mkBlob(1.1), yaw: Math.random() * 6, idle,
      path: t.path || null, pi: 0, wait: 1 + Math.random() * 3, moving: false });
    npcIcon[t.id] = t.em;
  }
  // Dấu trên đầu NPC: ! vàng có nhiệm vụ mới, ? xám đang làm, ? vàng đã xong cần báo cáo
  const mkMarkTex = (ch, col) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 96;
    const x = c.getContext('2d'); x.font = '900 80px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#3a2a00'; x.strokeText(ch, 32, 50); x.fillStyle = col; x.fillText(ch, 32, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const MARK = { avail: mkMarkTex('!', '#ffd23a'), prog: mkMarkTex('?', '#c9ccd2'), ready: mkMarkTex('?', '#ffd23a') };
  const mkMark = () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: MARK.avail, transparent: true, depthWrite: false })); sp.scale.set(0.8, 1.2, 1); sp.visible = false; sp.renderOrder = 3; scene.add(sp); return sp; };
  const tagNpc = (n) => {
    n.tag = document.createElement('div'); n.tag.className = 'w3d-tag npc';
    n.tag.innerHTML = `${n.em || npcIcon[n.id] || '💬'} <b>${esc(n.data.name)}</b>`;
    tagsEl.appendChild(n.tag); n.mark = mkMark();
  };
  for (const n of npcs) tagNpc(n);
  // Quầy hàng của Thương nhân và Lò rèn của Thợ rèn: dựng 3D cho mỗi nơi một đặc trưng (v1.43). Mọi hình tự vẽ bằng code.
  {
    const box = (g, w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); return b; };
    const wood = new THREE.MeshLambertMaterial({ color: '#8a5a32', flatShading: true });
    const woodD = new THREE.MeshLambertMaterial({ color: '#6e4524', flatShading: true });
    // --- Quầy Thương nhân (sau lưng NPC, hướng mái ra lối đi) ---
    {
      const g = new THREE.Group(); g.position.set(5.9, 0, 0.8); scene.add(g);
      for (const [x, z] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]]) box(g, 0.1, 1.5, 0.1, woodD, x, 0.75, z);
      box(g, 1.8, 0.1, 0.85, wood, 0, 0.78, 0);
      box(g, 1.8, 0.48, 0.06, woodD, 0, 0.46, 0.4);
      const red = new THREE.MeshLambertMaterial({ color: '#d6473f', flatShading: true }), cream = new THREE.MeshLambertMaterial({ color: '#f4e9d2', flatShading: true });
      const roof = new THREE.Group(); roof.position.set(0, 1.56, 0.1); roof.rotation.x = -0.34; g.add(roof);
      for (let i = 0; i < 6; i++) box(roof, 0.33, 0.06, 1.1, i % 2 ? cream : red, -0.83 + i * 0.33, 0, 0);
      for (const [c, x] of [['#cc3333', -0.6], ['#3399cc', -0.2], ['#ee33aa', 0.2], ['#44aa55', 0.6]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 7), new THREE.MeshLambertMaterial({ color: c })); p.position.set(x, 0.95, -0.08); g.add(p); }
      box(g, 0.46, 0.34, 0.46, new THREE.MeshLambertMaterial({ color: '#b98a4e', flatShading: true }), 0.52, 1.0, 0.18, 0.5);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = S.quality !== 'low'; o.receiveShadow = true; } });
      world.colliders.circles.push({ x: 5.9, z: 0.8, r: 0.78 });
    }
    // --- Lò rèn Thợ rèn ---
    {
      const g = new THREE.Group(); g.position.set(6.4, 0, 4.3); scene.add(g);
      const stone = new THREE.MeshLambertMaterial({ color: '#6b6560', flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: '#45403c', flatShading: true });
      box(g, 1.0, 1.0, 0.9, stone, 0.2, 0.5, 0.25);
      box(g, 0.5, 0.42, 0.4, dark, 0.1, 0.55, 0.6);
      const ember = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshBasicMaterial({ color: '#ff7a1a' })); ember.position.set(0.1, 0.55, 0.82); g.add(ember);
      box(g, 0.34, 0.95, 0.34, stone, 0.2, 1.4, 0.05);
      box(g, 0.5, 0.18, 0.3, dark, -0.75, 0.62, -0.35);
      box(g, 0.22, 0.46, 0.22, new THREE.MeshLambertMaterial({ color: '#55504b', flatShading: true }), -0.75, 0.31, -0.35);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.5, 10), woodD); barrel.position.set(-0.78, 0.25, 0.5); g.add(barrel);
      const water = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3b7fa0' })); water.position.set(-0.78, 0.5, 0.5); g.add(water);
      if (S.quality !== 'low') { const fl = new THREE.PointLight('#ff8a3a', 1.1, 4.5, 1.9); fl.position.set(0.1, 0.75, 0.9); g.add(fl); }
      g.traverse((o) => { if (o.isMesh && o !== ember) { o.castShadow = S.quality !== 'low'; o.receiveShadow = true; } });
      world.colliders.circles.push({ x: 6.6, z: 4.55, r: 0.72 }, { x: 5.65, z: 3.95, r: 0.4 });
    }
  }
  const hitCyl = new THREE.CylinderGeometry(0.7, 0.7, 2.4, 8).translate(0, 1.2, 0), hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function addNpc(n) {
    const hit = new THREE.Mesh(hitCyl, hitMat); hit.position.set(n.x, 0, n.z); scene.add(hit);
    Object.assign(n, { sp: { mesh: hit }, shadow: mkBlob(n.fixed ? 1.6 : 1.1), yaw: 0, idle: ['Idle', 1] });
    n.act.obj.position.set(n.x, 0, n.z); scene.add(n.act.obj);
    tagNpc(n); npcs.push(n); return n;
  }
  // Cổng Thời Không: ở làng và ở mỗi vùng đất xa, mở danh sách 10 map (map k mở khi đạt Bậc k-1)
  const addPortal = (x, z, where) => addNpc({ id: `portal-${where}`, x, z, fixed: true, em: '🌀', act: makePortal(),
    data: { id: 'portal', name: 'Cổng Thời Không', role: 'portal', en: 'Step through and choose a land.', vi: 'Bước qua cổng và chọn vùng đất muốn đến.' } });
  // NPC giao nhiệm vụ của từng map
  const addMapNpc = (mapId, x, z) => {
    const N = MAP_NPC[mapId], act = makeActor(N.cls, { height: 2.05, keep: [], tint: N.tint });
    act.play('Idle');
    return addNpc({ id: `mq-${mapId}`, x, z, em: N.em, act, data: { id: `mq-${mapId}`, name: N.name, role: 'mapq', map: mapId } });
  };
  addPortal(4.6, -14, 'village');
  for (const m of MAPS) if (m.entry) addMapNpc(m.id, ...MAP_NPC[m.id].pos);
  function realmOf(id) {
    if (realms[id]) return realms[id];
    const R = buildRealm(scene, id, S.quality); realms[id] = R;
    world.colliders.circles.push(...R.colliders.circles); world.colliders.boxes.push(...R.colliders.boxes);
    R.group.traverse((o) => { if (!o.isMesh) return; o.receiveShadow = SHADOW; o.castShadow = SHADOW && !PHONE && !o.userData.noCast; });
    R.spots.forEach(([x, z], i) => mkMob(REALM_MOBS[id][i % 3], x, z, id));
    mkMob(mapOf(id).boss, R.boss[0], R.boss[1], id);
    for (const m of mobs) if (m.zoneId === id && isBoss(m.id)) { m.roam = 1.2; m.yaw = 0; }
    addPortal(R.portal[0], R.portal[1], id);
    addMapNpc(id, R.npc[0], R.npc[1]);
    return R;
  }
  function markOfNpc(n) {
    if (n.data.role === 'mapq') { const q = mqOf(rpg, n.data.map); return q.step >= 2 ? '' : !q.acc ? 'avail' : q.prog >= MAPQ_NEED[q.step] ? 'ready' : 'prog'; }
    if (n.id === 'elder') { const c = curChapter(rpg), st = storyOf(rpg); return !c ? '' : st.prog >= c.need ? 'ready' : rpg.story?.seen === st.ch ? 'prog' : 'avail'; }
    return '';
  }
  function updateMarks() { for (const n of npcs) { const k = markOfNpc(n); n.markK = k; if (k && n.mark.material.map !== MARK[k]) { n.mark.material.map = MARK[k]; n.mark.material.needsUpdate = true; } } }
  let pet = null;
  const makePet = () => {
    if (pet) { scene.remove(pet.sp.mesh, pet.shadow); pet = null; }
    if (!rpg.activePet || !RPG_MOBS[rpg.activePet]) return;
    const sp = canvasSprite(256, 256, 1.4, 1.4, 0.17);
    pet = { id: rpg.activePet, sp, shadow: mkBlob(0.8), x: P.x - 1.2, z: P.z + 0.6, evo: evoStageOf(rpg.pets?.[rpg.activePet]?.lv || 1), next: 0 };
  };
  makePet();

  // Hiệu ứng: vệt chém, bụi bước chân
  const fx = makeFx(scene, GLOW, { phone: PHONE });
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const dusts = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#e6dbc3', transparent: true, depthWrite: false, opacity: 0 })); s.userData.t = 1; scene.add(s); return s; });
  let dustI = 0;
  // Hiệu ứng môi trường: tia nắng, dấu chân trên cát/tuyết, lá bay khi lội cỏ (js/w3d/ambient.js)
  const amb = makeAmbient(scene, { phone: PHONE });
  const SURF = { desert: 'sand', fjord: 'snow', jungle: 'grass', marble: 'grass', fireland: 'dirt', skypalace: 'stone' };
  const surfaceAt = (x, z) => {
    if (adv.inCave) return 'stone';
    const r = realmAt(z); if (r) return Math.abs(x - realmPath(z - REALM_Z[r])) < 1.3 && r !== 'desert' && r !== 'fjord' ? 'dirt' : SURF[r];
    if (z > -12) return 'stone';
    if (Math.abs(z + 41) < 2.6) return 'sand';
    if (Math.abs(x - pathX(z)) < 1.3) return 'dirt';
    return z > CASTLE_Z ? 'grass' : z > TEMPLE_Z ? 'dirt' : 'stone';
  };
  const puff = (x, z, s = 0.6) => { const d = dusts[dustI++ % dusts.length]; d.position.set(x, 0.15, z); d.userData.t = 0; d.userData.s = s; };

  // ---------- Âm thanh tạo bằng WebAudio ----------
  let ac = null;
  const tone = (f0, f1, ms, type = 'sine', vol = 0.12, delay = 0) => {
    if (!S.sound) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)();
      const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + ms / 1000);
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + ms / 1000);
      o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + ms / 1000 + 0.02);
    } catch { /* không có âm thanh cũng được */ }
  };
  const sfx = {
    hit: () => { tone(320, 90, 160, 'square', 0.08); tone(900, 300, 90, 'triangle', 0.05); },
    ok: () => { tone(660, 990, 140, 'sine', 0.1); },
    bad: () => { tone(220, 110, 260, 'sawtooth', 0.07); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 160, 'triangle', 0.09, i * 0.09)); },
    tap: () => tone(500, 600, 60, 'sine', 0.05),
    ult: () => { tone(200, 900, 380, 'sawtooth', 0.06); [784, 988, 1319].forEach((f, i) => tone(f, f, 140, 'triangle', 0.08, 0.12 + i * 0.07)); },
  };

  // ---------- HUD ----------
  const feedLines = [];
  const drawFeed = () => { $('#wFeed').innerHTML = feedLines.map((l) => `<div>${l.html}</div>`).join(''); };
  const feed = (html) => { feedLines.push({ html, t: performance.now() }); if (feedLines.length > 2) feedLines.shift(); drawFeed(); };
  const ageFeed = (now) => { let cut = 0; while (cut < feedLines.length && now - feedLines[cut].t > 6000) cut++; if (cut) { feedLines.splice(0, cut); drawFeed(); } };
  let dueN = 0;
  const statPct = () => { const st = rank().st || {}; return STATS.reduce((a, k) => a + Math.min(100, st[k] || 0), 0) / STATS.length; };
  const today = () => (rpg.battlesToday?.date === dstr() ? rpg.battlesToday.count : 0);
  function hud() {
    $('#wHp').style.width = `${Math.max(0, (P.hp / P.maxHp) * 100)}%`;
    $('#wXp').style.width = `${statPct()}%`;
    $('#wGold').textContent = (wall.gold || 0).toLocaleString('vi-VN');
    $('#wOrbs').textContent = rpg.orbs || 0;
    const n = today();
    $('#wTrack').innerHTML = `<span title="Trận có thưởng hôm nay">⚔️ <b>${Math.min(n, RPG_DAILY_FULL_BATTLES)}/${RPG_DAILY_FULL_BATTLES}</b></span><span title="Thẻ cần ôn">🗂️ <b>${dueN}</b></span><span title="Linh thú">🐾 <b>${Object.keys(rpg.pets || {}).length}/10</b></span>${storyChip()}`;
  }
  // Cốt truyện: chương đang làm (Trưởng làng giao), hiện ở thanh theo dõi
  function storyChip() {
    const c = curChapter(rpg), st = storyOf(rpg);
    if (!c) return '<span title="Cốt truyện">📜 <b>Xong</b></span>';
    return `<span title="Chương ${st.ch + 1}: ${esc(c.title)} · ${esc(c.goal)}" class="${st.prog >= c.need ? 'rdy' : ''}">📜 <b>${Math.min(st.prog, c.need)}/${c.need}</b></span>`;
  }
  async function storyEvent(ev, data) {
    let hit = false;
    rpg = await saveRpg((r) => { hit = storyHit(r, ev, data); });
    if (!hit) return;
    const c = curChapter(rpg), st = storyOf(rpg);
    feed(`<span class="s">[Cốt truyện]</span> ${c.em} ${esc(c.title)}: ${Math.min(st.prog, c.need)}/${c.need}${st.prog >= c.need ? ' · Về gặp Trưởng làng nhận thưởng!' : ''}`);
    hud();
  }
  queueInfo().then((q) => { dueN = q.due.length + q.fresh.length; hud(); }).catch(() => {});
  hud();
  feed(`<span class="s">[Làng]</span> Chào ${esc(tier.name)}! Đi qua cổng phía bắc để săn quái.`);

  // Minimap
  const mm = $('.w3d-map canvas'), mx = mm.getContext('2d');
  function drawMap() {
    const s = 168, k = 3.2, cx = s / 2, cy = s / 2;
    mx.clearRect(0, 0, s, s);
    mx.save(); mx.beginPath(); mx.arc(cx, cy, s / 2, 0, Math.PI * 2); mx.clip();
    const X = (x) => cx + (x - P.x) * k, Z = (z) => cy + (z - P.z) * k;
    mx.fillStyle = P.z < -41 ? '#3d6b40' : '#5d9a48'; mx.fillRect(0, 0, s, s);
    mx.fillStyle = '#4f8a43'; mx.fillRect(0, Z(-41) - 400, s, 400 + 0);
    mx.fillStyle = '#a08a68'; mx.fillRect(0, Z(TEMPLE_Z), s, Z(CASTLE_Z) - Z(TEMPLE_Z));
    mx.fillStyle = '#4d4459'; mx.fillRect(0, Z(TEMPLE_Z) - 400, s, 400);
    mx.fillStyle = '#6b5f50'; mx.fillRect(0, Z(CASTLE_Z) - 2, s, 4); mx.fillRect(0, Z(TEMPLE_Z) - 2, s, 4);
    mx.fillStyle = '#5d5268'; mx.beginPath(); mx.arc(X(ARENA.x), Z(ARENA.z), ARENA.r * k, 0, 7); mx.fill();
    mx.fillStyle = '#d9cfb8'; mx.fillRect(X(-9.5), Z(-9.5), 19 * k, 19 * k);
    mx.strokeStyle = '#d6c29a'; mx.lineWidth = 1.6 * k; mx.beginPath();
    for (let z = -10; z > -112; z -= 2) { const x = pathX(z); z === -10 ? mx.moveTo(X(x), Z(z)) : mx.lineTo(X(x), Z(z)); }
    mx.stroke();
    mx.fillStyle = '#5fb6d8'; mx.fillRect(0, Z(-42.8), s, 3.6 * k);
    for (const w of adv.water) mx.fillRect(X(w.x0), Z(w.z0), (w.x1 - w.x0) * k, (w.z1 - w.z0) * k);
    if (adv.inCave) { mx.fillStyle = '#2a2622'; mx.fillRect(0, 0, s, s); mx.fillStyle = '#4a443d'; mx.beginPath(); mx.arc(X(0), Z(-1000), 9 * k, 0, 7); mx.fill(); }
    // 6 vùng nối liền phía bắc: nền, lối đi, đấu trường boss
    for (const R of Object.values(realms)) {
      const th = realmTheme(R.id), z0 = Z(R.oz + 12), z1 = Z(R.oz - 46);
      if (z1 > s || z0 < 0) continue;
      mx.fillStyle = th.edge; mx.fillRect(0, z1, s, z0 - z1);
      mx.fillStyle = th.g1; mx.fillRect(X(-17), z1, 34 * k, z0 - z1);
      mx.fillStyle = th.arena; mx.beginPath(); mx.arc(X(0), Z(R.oz + ARENA_R.z), ARENA_R.r * k, 0, 7); mx.fill();
      mx.strokeStyle = th.path; mx.lineWidth = 1.6 * k; mx.beginPath();
      for (let z = 12; z >= -46; z -= 2) { const x = realmPath(z); z === 12 ? mx.moveTo(X(x), Z(R.oz + z)) : mx.lineTo(X(x), Z(R.oz + z)); }
      mx.stroke();
    }
    for (const d of adv.mapDots()) { mx.fillStyle = d.c; if (d.sq) mx.fillRect(X(d.x) - 3, Z(d.z) - 3, 6, 6); else { mx.beginPath(); mx.arc(X(d.x), Z(d.z), d.r || 2.5, 0, 7); mx.fill(); } }
    for (const n of npcs) { mx.fillStyle = '#fde047'; mx.beginPath(); mx.arc(X(n.x), Z(n.z), 3.2, 0, 7); mx.fill(); }
    for (const m of mobs) if (m.alive) { mx.fillStyle = m.spec.boss ? '#f97316' : '#ef4444'; mx.beginPath(); mx.arc(X(m.x), Z(m.z), m.spec.boss ? 4.4 : 3.2, 0, 7); mx.fill(); }
    mx.restore();
    mx.fillStyle = '#fff'; mx.strokeStyle = '#111'; mx.lineWidth = 2; mx.beginPath(); mx.arc(cx, cy, 5, 0, 7); mx.fill(); mx.stroke();
  }
  $('#wMap').addEventListener('click', () => { if (battle || dialog) return; sfx.tap(); openWorldMap(); });

  // ---------- Điều khiển ----------
  let auto = null;           // tự đi tới mục tiêu
  let battle = null;         // trận đang diễn ra
  let dialog = null;         // bảng NPC / menu
  let nextMode = 'read';
  const joyEl = $('.w3d-joy');
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const joy = createJoystick($('.w3d-touch'), joyEl, joyEl.querySelector('i'), {
    inZone: (x, y) => x < window.innerWidth * 0.6 && y > window.innerHeight * 0.38,
    onTap: (x, y) => {
      if (battle || dialog) return;
      const r = cv.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const targets = [...mobs.filter((m) => m.alive).map((m) => m.sp.mesh), ...npcs.map((n) => n.sp.mesh), ...adv.targets()];
      const hit = ray.intersectObjects(targets, true)[0];
      if (!hit) return;
      const m = mobs.find((q) => q.sp.mesh === hit.object);
      const n = npcs.find((q) => q.sp.mesh === hit.object);
      const a = !m && !n && adv.entOf(hit.object);
      if (!m && !n && !a) return;
      auto = m ? { kind: 'mob', ent: m } : n ? { kind: 'npc', ent: n } : { kind: 'adv', ent: a };
      sfx.tap();
    },
  });
  root.querySelectorAll('.w3d-sk').forEach((b) => b.addEventListener('click', () => {
    if (S.relax && b.classList.contains('pk')) {
      if (battle?.kit && !battle.done) return castManual(+b.dataset.i);
      const m = nearest('mob', 9);
      if (m) { auto = { kind: 'mob', ent: m, then: +b.dataset.i }; return; }
    }
    nextMode = b.dataset.mode;
    if (!battle) heroAct(b.dataset.mode === 'listen' || b.dataset.mode === 'speak' ? 'Spellcast_Raise' : 'Block', 1.4);
    root.querySelectorAll('.w3d-sk').forEach((x) => x.classList.toggle('sel', x === b));
    const m = nearest('mob', 9);
    const x = S.relax && b.classList.contains('pk') ? kitOf(rpg.pilot || 'sola').kit[+b.dataset.i] : null;
    if (m) auto = { kind: 'mob', ent: m };
    else if (x) feed(`<span class="s">[Chiêu ${x.key}]</span> ${x.em} <b>${esc(x.name)}</b> (${esc(x.en)}): ${esc(x.desc)} Vào trận, mỗi câu trả lời đúng sẽ tự tung một chiêu.`);
    else feed(`<span class="s">[Kỹ năng]</span> Đã chọn ${MODES[nextMode].em} ${MODES[nextMode].name}. Lại gần quái để ra đòn.`);
  }));
  root.querySelector('.w3d-sk[data-mode="read"]').classList.add('sel');
  // v3.17.0: Chơi giải trí thì cụm nút kỹ năng hiện bộ chiêu Q W E R của Lữ khách
  function fieldSkills() {
    const kit = S.relax ? kitOf(rpg.pilot || 'sola') : null;
    root.querySelectorAll('.w3d-sk').forEach((b, i) => {
      const x = kit?.kit[i];
      b.dataset.i = i; b.classList.toggle('pk', !!x);
      if (x) { b.style.setProperty('--c', kit.color); b.title = `${x.name} (${x.en})`; b.innerHTML = `<span class="ic" style="${skillIconStyle(kit.id, i)}"></span><small>${x.key}</small>`; }
      else { const v = MODES[b.dataset.mode]; b.title = ''; b.innerHTML = `${v.em}<small>${v.name}</small>`; }
    });
  }
  fieldSkills();
  let atkIc = 'atk'; // biểu tượng đang hiện trên nút Đánh
  $('#wAtk').addEventListener('click', () => {
    if (battle?.kit && !battle.done) return basicAttack();
    const ae = adv.near(2.2);
    if (ae) return adv.interact(ae);
    if (!nearest('npc', REACH_NPC + 0.4) && nearToy()) return openToys();
    const rn = !nearest('npc', REACH_NPC + 0.4) && sb.near();
    if (rn) return sb.hit(rn);
    const n = nearest('npc', REACH_NPC + 0.4);
    if (n) return openNpc(n);
    const m = nearest('mob', 10);
    if (m) auto = { kind: 'mob', ent: m, then: S.relax ? 'atk' : null };
    else feed('<span class="s">[Gợi ý]</span> Quanh đây không có quái. Đi qua cổng phía bắc nhé.');
  });
  $('#wBack').addEventListener('click', () => host.goBack());
  root.querySelectorAll('[data-menu]').forEach((b) => b.addEventListener('click', () => openMenu(b.dataset.menu)));

  function nearest(kind, maxD) {
    let best = null, bd = maxD;
    const list = kind === 'mob' ? mobs.filter((m) => m.alive && m.cool <= 0) : npcs;
    for (const e of list) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  // ---------- Bảng dưới (trận đánh, NPC, menu) ----------
  const openSheet = (html, cls = '') => { sheet.className = `w3d-sheet open ${cls}`; sheet.innerHTML = html; root.classList.add('sheet-on'); joy.reset(); };
  const closeSheet = () => { stopSpeech(); sheet.className = 'w3d-sheet'; sheet.innerHTML = ''; root.classList.remove('sheet-on'); closeQp(); dialog = null; battle = null; };
  // v3.20.0: Chơi giải trí đánh ngay trên bản đồ; câu hỏi nằm trong khung nhỏ phía trên, không che quái, nút Đánh và chiêu vẫn bấm được
  const openQp = (html) => { qp.innerHTML = html; qp.classList.add('open'); root.classList.add('qp-on'); };
  const closeQp = () => { qp.classList.remove('open'); qp.innerHTML = ''; root.classList.remove('qp-on'); };
  sheet.addEventListener('click', (e) => { const s = e.target.closest('[data-say]'); if (!s) return; if (s.dataset.dialog) speakDialog(dialogLines({ text: s.dataset.say, speakers: null })); else speak(s.dataset.say, undefined, s.dataset.voice || undefined); });

  // ---------- Phiêu lưu: hòm đồ, câu đố, chế tạo, hang, bẫy, chó rượt (js/w3d/adventure.js) ----------
  const fadeEl = document.createElement('div'); fadeEl.className = 'w3d-fade'; root.appendChild(fadeEl);
  const adv = makeAdventure({
    scene, fx, GLOW, P, pathX, colliders: world.colliders, root, sheet, heroH: HERO_H,
    rpg: () => rpg,
    saveRpg: async (fn) => { rpg = await saveRpg(fn); hud(); return rpg; },
    getCards: () => host.getCards(),
    relax: () => !!S.relax,
    busy: () => !!(battle || dialog),
    setDialog: (d) => { dialog = d; auto = null; },
    openSheet: (h, c) => openSheet(h, c), closeSheet: () => closeSheet(),
    later, sfx, tone, feed: (h) => feed(h), shake: (a) => shake(a), dmgPop: (...a) => dmgPop(...a), heroAct: (n, sp) => heroAct(n, sp),
    hurt(frac, why) {
      const n = Math.max(1, Math.round(P.maxHp * frac));
      P.hp = Math.max(1, P.hp - n); P.flash = 1; shake(0.35);
      root.classList.add('hurt'); later(() => root.classList.remove('hurt'), 260);
      dmgPop(`-${n}`, P.x, HERO_H * 0.9, P.z, 'me'); heroAct('Hit_A', 1.1); sfx.bad();
      feed(`<span class="s">[Bẫy]</span> ${why} −${n} ❤️`); hud();
    },
    teleport(x, z) { P.x = x; P.z = z; P.vx = P.vz = 0; auto = null; snapCam = true; },
    fade(fn) { fadeEl.classList.add('on'); later(() => { fn(); later(() => fadeEl.classList.remove('on'), 120); }, 380); },
    dim(color, k) { scene.fog.color.set(color); scene.background.set(color); scene.fog.near = 7; scene.fog.far = 30; hemi.intensity *= k; sun.intensity *= k * 0.6; },
    relight() { lightT = 0; },
    onGear: () => gearChanged(),
    onChest: () => storyEvent('chest'),
  });

  // ---------- Sandbox: khai thác, xây khối, vật phẩm (js/w3d/sandbox.js) ----------
  const sb = makeSandbox({
    scene, colliders: world.colliders, quality: S.quality,
    rpg: () => rpg, P: () => P, yaw: () => heroYaw, advOf,
    saveRpg: async (fn) => { rpg = await saveRpg(fn); hud(); return rpg; },
    later, sfx, feed: (h) => feed(h), speak: (w) => speak(w), dmgPop: (...a) => dmgPop(...a), heroAct: (n, sp) => heroAct(n, sp), puff: (x, z, k) => puff(x, z, k),
    sparks: (x, y, z, c) => fx.sparks(V3(x, y, z), c, 10, 4), rise: (x, z, c) => fx.rise(V3(x, 0.3, z), c, 12, 0.7),
    face(x, z) { heroYaw = Math.atan2(x - P.x, z - P.z); },
    matEm: (m) => MATS[m]?.em || '📦',
    inCave: () => adv.inCave, dark: () => adv.inCave || night > 0.45,
    blocked(x, z) {
      if (npcs.some((n) => Math.hypot(n.x - x, n.z - z) < 2)) return true;
      if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 1) return true;
      for (const oz of Object.values(REALM_Z)) if (Math.hypot(x, z - (oz + ARENA_R.z)) < ARENA_R.r + 1) return true;
      return false;
    },
    // một câu hỏi từ vựng nhanh khi chế đồ (chưa đủ 4 thẻ thì cho qua)
    quiz(title) {
      return new Promise((done) => {
        if (cards.length < 4) return done(true);
        const q = buildQ('vocab'); if (!q) return done(true);
        const prev = dialog; dialog = { kind: 'quiz' };
        openSheet(`<div class="w3d-brow"><span>${esc(title)}</span></div><div class="w3d-q">${q.head}</div>
          <div class="w3d-opts">${q.opts.map((o, k) => `<button data-k="${k}">${q.label(o)}</button>`).join('')}</div>
          <div class="w3d-msg">Trả lời đúng để nhóm lò. Sai thì không mất nguyên liệu.</div>
          <div class="w3d-row"><button class="w3d-btn" id="qzNo">Thôi</button></div>`);
        $('#qzNo').onclick = () => { dialog = prev; done(null); };
        sheet.querySelectorAll('[data-k]').forEach((btn) => { btn.onclick = () => {
          const ok = q.opts[+btn.dataset.k] === q.c;
          speak(q.c.front);
          if (ok) sfx.ok(); else { sfx.bad(); host.onWrongCard(q.c); }
          dialog = prev; done(ok);
        }; });
      });
    },
  });

  // Bàn đố vui ở làng: Đẩy đá chữ, Rút gỗ, Lắp ghép câu. Thắng lần đầu mỗi ngày mỗi trò: +2 nguyên liệu (không EXP, không vàng)
  const TOY = { x: -3.6, z: 1.6 };
  {
    const g = new THREE.Group(); g.position.set(TOY.x, 0, TOY.z);
    const wood = new THREE.MeshLambertMaterial({ color: '#b07c46', flatShading: true });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1), wood); top.position.y = 0.75; g.add(top);
    for (const [x, z] of [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 0.1), wood); l.position.set(x, 0.37, z); g.add(l); }
    const toys = [['#e5484d', -0.45, 0.86, 0], ['#3e9bd6', -0.2, 0.86, 0.1], ['#f2b630', -0.32, 1.0, 0.05]];
    for (const [c, x, y, z] of toys) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.14), new THREE.MeshLambertMaterial({ color: c })); b.position.set(x, y, z); g.add(b); }
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.1), wood); st.position.set(0.4, 0.84 + i * 0.07, 0); st.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(st); }
    g.traverse((o) => { o.castShadow = S.quality !== 'low'; });
    scene.add(g); world.colliders.circles.push({ x: TOY.x, z: TOY.z, r: 0.8 });
  }
  // Biển gỗ ghi tên tác giả ở cổng nam của làng
  {
    const tex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
      x.fillStyle = '#b07c46'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#9c6a3a'; for (const y of [62, 126, 190]) x.fillRect(0, y, 512, 4);
      x.strokeStyle = '#6e4626'; x.lineWidth = 14; x.strokeRect(7, 7, 498, 242);
      x.fillStyle = '#fff4dc'; x.textAlign = 'center'; x.font = 'bold 40px sans-serif'; x.fillText('Làng Khởi Nguyên', 256, 72);
      x.font = '26px sans-serif'; x.fillText('Thế giới học tiếng Anh của', 256, 122); x.font = 'bold 34px sans-serif'; x.fillText(AUTHOR.name, 256, 168);
      x.font = 'bold 28px sans-serif'; x.fillStyle = '#ffd98a'; x.fillText(AUTHOR.org, 256, 214);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
    const g = new THREE.Group(); g.position.set(-2.6, 0, 9.2); g.scale.setScalar(1.5);
    const wood = new THREE.MeshLambertMaterial({ color: '#7a5436', flatShading: true });
    for (const x of [-0.95, 0.95]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), wood); p.position.set(x, 0.95, 0); g.add(p); }
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.08), [wood, wood, wood, wood, new THREE.MeshLambertMaterial({ map: tex }), wood]);
    board.position.y = 1.45; g.add(board);
    g.traverse((o) => { o.castShadow = S.quality !== 'low'; });
    scene.add(g); world.colliders.circles.push({ x: -4.05, z: 9.2, r: 0.3 }, { x: -1.15, z: 9.2, r: 0.3 });
  }
  const nearToy = () => Math.hypot(P.x - TOY.x, P.z - TOY.z) < 2;
  function openToys(msg = '') {
    dialog = { kind: 'toy' };
    const won = rpg.toys?.date === dstr() ? rpg.toys.won || {} : {};
    openSheet(`<div class="w3d-say"><b>🎲 Bàn đố vui</b><div class="vi">Chơi như đồ chơi thật mà vẫn học từ. Thắng lần đầu mỗi ngày mỗi trò được +2 nguyên liệu.</div></div>
      ${msg ? `<div class="w3d-msg">${msg}</div>` : ''}
      <div class="w3d-list">${['sokoban', 'jenga', 'lego', 'crossword', 'fishing'].map((k) => `<button class="w3d-item" data-toy="${k}"><span>${PUZZLES[k].em}</span><span class="g"><b>${PUZZLES[k].name}</b><small>${{ sokoban: 'Đẩy tảng đá chữ tiếng Anh vào ô ghi nghĩa tiếng Việt.', jenga: 'Rút thanh gỗ đúng nghĩa mà tháp không đổ.', lego: 'Lắp các viên gạch chữ thành câu tiếng Anh đúng.', crossword: 'Điền hai từ tiếng Anh giao nhau theo nghĩa tiếng Việt.', fishing: 'Đọc nghĩa rồi câu đúng con cá mang từ tiếng Anh.' }[k]}</small></span><span class="p">${won[k] ? '✓ hôm nay' : '🎁'}</span></button>`).join('')}</div>
      <div class="w3d-row"><button class="w3d-btn" id="dClose">Đóng</button></div>`);
    sheet.querySelectorAll('[data-toy]').forEach((b2) => b2.addEventListener('click', async () => {
      const k = b2.dataset.toy;
      cards = await host.getCards();
      const ok = await runPuzzle(k, { open: (h) => openSheet(h, 'puzzle'), sheet, later, sfx, say: (w) => speak(w) }, cards);
      if (dead) return;
      let note = ok ? '✨ Giỏi lắm!' : ok === false ? 'Chưa được, thử lại nhé.' : '';
      if (ok && !(rpg.toys?.date === dstr() && rpg.toys.won?.[k])) {
        const pick = ['wood', 'stone', 'herb', 'crystal'][Math.floor(Math.random() * 4)];
        rpg = await saveRpg((r) => { if (r.toys?.date !== dstr()) r.toys = { date: dstr(), won: {} }; r.toys.won[k] = true; const A = advOf(r); A.mats[pick] = (A.mats[pick] || 0) + 2; });
        note += ` Thưởng hôm nay: +2 ${MATS[pick].em} ${MATS[pick].name} (${MATS[pick].en}).`;
        speak(MATS[pick].en); hud();
      }
      openToys(note);
    }));
    $('#dClose').onclick = closeSheet;
  }

  // Câu hỏi theo dạng
  const display = (c, side) => esc(side === 'front' ? c.front : c.back);
  // Ngân hàng bài đọc/nghe (data/tests.json, tự soạn, đã có trong bộ nhớ đệm offline)
  let bank = null;
  async function loadBank() {
    if (bank) return bank;
    try { bank = await (await fetch('./data/tests.json')).json(); } catch { bank = { reading: [], listening: [] }; }
    try { const pk = await packTestBank(); bank = { ...bank, reading: [...(bank.reading || []), ...pk.reading], listening: [...(bank.listening || []), ...pk.listening] }; } catch { /* gói chưa tải được: chỉ dùng tests.json */ }
    return bank;
  }
  // Đọc/Nghe: một đoạn dùng cho vài lượt liên tiếp, hết câu hỏi thì sang đoạn mới cùng độ khó vùng
  function passQ(mode) {
    const b = battle; if (!b) return null;
    const list = bank?.[mode === 'read' ? 'reading' : 'listening'] || [];
    if (!list.length) return null;
    b.pass ||= {};
    let st = b.pass[mode];
    if (!st || !st.left.length) {
      const [lo, hi] = PASS_LV[b.spec.lv] || [1, 2];
      let pool = list.filter((p) => p.lv >= lo && p.lv <= hi && p !== st?.p);
      if (pool.length < 5) pool = list.filter((p) => p.lv >= lo - 1 && p.lv <= hi + 1 && p !== st?.p);
      if (!pool.length) pool = list;
      pool = preferFresh(pool, (p) => 'p:' + p.title);
      const p = pool[Math.floor(Math.random() * pool.length)];
      markAsked('p:' + p.title);
      st = b.pass[mode] = { p, left: shuffle(p.questions.map((_, i) => i)), fresh: true };
    }
    const it = st.p.questions[st.left.shift()];
    const fresh = st.fresh; st.fresh = false;
    if (mode === 'listen' && fresh) later(() => (st.p.speakers ? speakDialog(dialogLines(st.p)) : speak(st.p.say || st.p.text)), 300);
    const top = mode === 'read'
      ? `<div class="k">📖 Đọc đoạn văn · ${esc(st.p.title)}</div><div class="w3d-pass">${esc(st.p.text)}</div>`
      : `<div class="k">🎧 Nghe đoạn hội thoại · ${esc(st.p.title)}</div><div class="w"><button class="say lg"${st.p.speakers ? ` data-dialog="1" data-say="${esc(st.p.text)}"` : ` data-say="${esc(st.p.say || st.p.text)}"`}>🔊 ${fresh ? 'Nghe' : 'Nghe lại'}</button></div>`;
    // Điền từ (sentence/form completion): gõ đáp án
    if (!Array.isArray(it.options)) {
      const ans0 = String([].concat(it.answer)[0]);
      return { mode, kind: 'gap', ans: ans0, alt: [].concat(it.answer).map(String), head: `${top}<div class="w sm">${esc(it.q)}</div>`,
        reveal: `Đáp án: <b>${esc(ans0)}</b>${it.explain ? ` · ${esc(it.explain)}` : ''}` };
    }
    const order = shuffle(it.options.map((_, i) => i));
    const head = mode === 'read'
      ? `<div class="k">📖 Đọc đoạn văn · ${esc(st.p.title)}</div><div class="w3d-pass">${esc(st.p.text)}</div><div class="w sm">${esc(it.q)}</div>`
      : `<div class="k">🎧 Nghe đoạn hội thoại · ${esc(st.p.title)}</div><div class="w"><button class="say lg"${st.p.speakers ? ` data-dialog="1" data-say="${esc(st.p.text)}"` : ` data-say="${esc(st.p.say || st.p.text)}"`}>🔊 ${fresh ? 'Nghe' : 'Nghe lại'}</button></div><div class="w sm">${esc(it.q)}</div>`;
    return { mode, kind: 'mcq', opts: order.map((i) => it.options[i]), right: order.indexOf(it.answer), head, label: (o) => esc(o),
      reveal: `Đáp án: <b>${esc(it.options[it.answer])}</b>${it.explain ? ` · ${esc(it.explain)}` : ''}` };
  }
  // Nói: đọc to một câu ví dụ (ưu tiên câu của từ đang học), máy nghe và so từng từ
  const wc = (t) => t.split(/\s+/).length;
  function speakQ() {
    const cand = cards.filter((c) => c.example && wc(c.example) >= 4 && wc(c.example) <= 14);
    let c = null, target = '';
    if (cand.length) { c = pickFresh(cand, 's:'); target = c.example; }
    else {
      const sents = (bank?.reading || []).flatMap((p) => p.text.split(/(?<=[.!?])\s+/)).filter((t) => wc(t) >= 5 && wc(t) <= 14);
      if (!sents.length) return null;
      target = sents[Math.floor(Math.random() * sents.length)];
    }
    return { mode: 'speak', kind: 'speak', c, target,
      head: `<div class="k">🗣️ Đọc to câu này</div><div class="w sm">${esc(target)} <button class="say" data-say="${esc(target)}">🔊</button></div>${c ? `<div class="k">Từ khoá: <b>${esc(c.front)}</b> = ${esc(c.back)}</div>` : ''}`,
      reveal: `Câu mẫu: <b>${esc(target)}</b>` };
  }
  // Viết: gõ đúng từ/cụm từ (điền vào câu ví dụ, hoặc dịch từ nghĩa tiếng Việt), có gợi ý chữ cái đầu
  function writeQ() {
    if (!cards.length) return null;
    const c = pickFresh(cards, 'w:');
    const hint = c.front.split(' ').map((w) => w[0] + '·'.repeat(Math.max(0, w.length - 1))).join(' ');
    const ex = c.example || '';
    const re = new RegExp(c.front.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const head = ex && re.test(ex)
      ? `<div class="k">✍️ Gõ từ còn thiếu trong câu</div><div class="w sm">${esc(ex.replace(re, '_____'))}</div><div class="k">${esc(c.back)} · gợi ý: <b>${esc(hint)}</b></div>`
      : `<div class="k">✍️ Viết bằng tiếng Anh</div><div class="w">${esc(c.back)}</div><div class="k">Gợi ý: <b>${esc(hint)}</b></div>`;
    return { mode: 'write', kind: 'write', c, head, reveal: `Đáp án: <b>${esc(c.front)}</b> = ${esc(c.back)}` };
  }
  function buildQ(mode) {
    // Chế độ thư giãn: chỉ câu hỏi từ vựng chọn nhanh một chạm, không đoạn văn dài, không gõ, không nói
    if (S.relax && cards.length >= 4) mode = 'vocab';
    if (mode === 'read' || mode === 'listen') { const q = passQ(mode); if (q) return q; mode = mode === 'read' ? 'vocab' : 'listenWord'; }
    if (mode === 'speak') { const q = speakQ(); if (q) return q; mode = 'vocab'; }
    if (mode === 'write') { const q = writeQ(); if (q) return q; mode = 'vocab'; }
    // thẻ của người học + từ bổ sung (≈1/3 khi đã có kho, nhiều hơn khi kho còn ít)
    const pool = cards.length >= 4 ? [...cards, ...extras.slice(0, Math.max(20, Math.round(cards.length / 2)))] : [...cards, ...extras];
    const coll = pool.filter((c) => c.type === 'colloc');
    if (mode === 'colloc' && coll.length < 4) mode = 'vocab';
    const src = mode === 'colloc' ? coll : pool;
    if (src.length < 4) return passQ('read') || passQ('listen');
    const c = pickFresh(src, 'v:');
    const seen = new Set([norm(c.front)]);
    const others = shuffle(src.filter((x) => x.id !== c.id)).filter((x) => { const k = norm(x.front); if (seen.has(k) || norm(x.back) === norm(c.back)) return false; seen.add(k); return true; }).slice(0, 3);
    const opts = shuffle([c, ...others]);
    if (mode === 'vocab') {
      const dir = Math.random() < 0.5 ? 'en2vi' : 'vi2en';
      return { mode, c, opts, kind: dir, head: dir === 'en2vi' ? `<div class="k">Nghĩa tiếng Việt của</div><div class="w">${esc(c.front)} <button class="say" data-say="${esc(c.front)}">🔊</button></div>` : `<div class="k">Từ tiếng Anh nào nghĩa là</div><div class="w">${esc(c.back)}</div>`, label: (o) => (dir === 'en2vi' ? display(o, 'back') : display(o, 'front')) };
    }
    if (mode === 'listenWord') {
      later(() => speak(c.front), 250);
      return { mode: 'listen', c, opts, kind: 'listen', head: `<div class="k">Nghe và chọn từ đúng</div><div class="w"><button class="say lg" data-say="${esc(c.front)}">🔊 Nghe lại</button></div>`, label: (o) => display(o, 'front') };
    }
    if (mode === 'colloc') {
      const ex = c.example || '';
      const re = new RegExp(c.front.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      if (ex && re.test(ex)) return { mode, c, opts, kind: 'cloze', head: `<div class="k">Điền cụm từ vào chỗ trống</div><div class="w sm">${esc(ex.replace(re, '_____'))}</div><div class="k">${esc(c.back)}</div>`, label: (o) => display(o, 'front') };
      return { mode, c, opts, kind: 'vi2en', head: `<div class="k">Cụm từ nào nghĩa là</div><div class="w">${esc(c.back)}</div>`, label: (o) => display(o, 'front') };
    }
    const sp = pickFresh(pool.filter((x) => x.front.split(' ').length <= 4), 'r:') || c;
    return { mode: 'speak', c: sp, opts: [], kind: 'speak', head: `<div class="k">Đọc to từ này</div><div class="w">${esc(sp.front)} <button class="say" data-say="${esc(sp.front)}">🔊</button></div><div class="k">${esc(sp.back)}${sp.ipa ? ` · /${esc(sp.ipa)}/` : ''}</div>` };
  }

  const styleNow = () => styleOfBase(BASES[itemOf(rpg.gear, rpg.gear.eq.weapon)?.base]);
  async function startBattle(m) {
    auto = null;
    cards = await host.getCards();
    await loadBank();
    if (cards.length < 4 && !bank.reading?.length) { feed('<span class="s">[Hệ thống]</span> Cần ít nhất 4 thẻ từ vựng để đánh quái. Học thêm bài nhé!'); return; }
    if (cards.length < 1 && (nextMode === 'write' || nextMode === 'speak')) nextMode = 'read';
    m.tx = m.x; m.tz = m.z;
    rpg = await saveRpg((r) => { if (!r.seen.includes(m.spec.id)) r.seen.push(m.spec.id); });
    m.view.act('taunt', { once: true });
    const trainee = await host.getCompanion?.();
    battle = { m, trainee, spec: m.spec, hp: m.hp, maxHp: m.hp, combo: 0, sp: 0, mode: nextMode, q: null, ans: null, msg: '', correct: {}, catching: false, done: null, timer: 0, style: styleNow(),
      // v3.17.0: Chơi giải trí dùng bộ chiêu Q/W/E/R của Lữ khách Starglade
      kit: S.relax ? kitOf(rpg.pilot || 'sola') : null, cdAt: {} };
    battle.q = buildQ(battle.mode);
    renderBattle();
  }

  function renderBattle() {
    const b = battle; if (!b) return;
    const s = b.spec;
    if (b.done) {
      const head = b.done === 'caught' ? `🔮 Thu phục ${esc(s.name)}!` : b.done === 'win' ? `⚔️ Hạ gục ${esc(s.name)}!` : '💫 Hết máu, về làng hồi phục';
      (b.kit ? openQp : openSheet)(`<div class="w3d-res">${s.noCatch ? `<div class="w3d-em">${s.em || '👾'}</div>` : `<img src="${mobPreviewURL(s.id, evoStageOf(1))}" alt="" width="72" height="72">`}<div><div class="t">${head}</div><div class="m">${b.msg}</div></div></div>
        <div class="w3d-row">${b.done === 'caught' ? '<button class="w3d-btn" id="bPet">🐾 Cho đi theo</button>' : ''}<button class="w3d-btn pri" id="bOk">Tiếp tục khám phá</button></div>`, 'battle');
      $('#bOk').onclick = closeSheet;
      $('#bPet')?.addEventListener('click', async () => { rpg = await saveRpg((r) => { r.activePet = s.id; }); makePet(); closeSheet(); });
      return;
    }
    if (b.kit) return renderRelax(b);
    const q = b.q;
    const hpPct = Math.max(0, (b.hp / b.maxHp) * 100);
    const prob = s.noCatch ? 0 : Math.round(catchProb({ ...s, hp: b.maxHp }, b.hp) * 100);
    const chips = Object.entries(MODES).filter(([k]) => k !== 'speak' || SR).map(([k, v]) => `<button class="w3c ${b.mode === k ? 'on' : ''}" data-m="${k}" ${b.ans != null ? 'disabled' : ''}>${v.em} ${v.name}</button>`).join('');
    let body;
    const isRight = (o, k) => (q.right != null ? k === q.right : o === q.c);
    if (q.kind === 'speak') {
      body = `<div class="w3d-row"><button class="w3d-btn pri lg" id="bMic" ${b.ans != null ? 'disabled' : ''}>🎙️ Bấm rồi đọc to</button></div>`;
    } else if (q.kind === 'write' || q.kind === 'gap') {
      body = `<form class="w3d-write" id="bW"><input id="bIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Gõ đáp án tiếng Anh" value="${esc(b.typed || '')}" ${b.ans != null ? 'disabled' : ''}><button class="w3d-btn pri" ${b.ans != null ? 'disabled' : ''}>Ra đòn</button></form>`;
    } else {
      body = `<div class="w3d-opts">${q.opts.map((o, k) => { const cls = b.ans == null ? '' : isRight(o, k) ? 'ok' : k === b.ans ? 'no' : ''; return `<button class="${cls}" data-k="${k}" ${b.ans != null ? 'disabled' : ''}>${q.label(o)}</button>`; }).join('')}</div>`;
    }
    openSheet(`<div class="w3d-brow"><span>${STYLE[b.style].em} <b>${b.m.elite ? '★ ' : ''}${esc(s.name)}</b> · Lv ${b.m.lv}${b.m.elite ? ' · Tinh anh' : ''}</span><span class="w3d-hpbar"><i style="width:${hpPct}%"></i></span>${b.combo >= 2 ? `<span class="combo">Combo x${b.combo} 🔥</span>` : ''}${`<span class="w3d-sp ${b.sp >= SKILL_MAX ? 'full' : ''}" title="Tuyệt kỹ: ${SKILL_MAX} câu đúng thì câu đúng tiếp theo tung ${esc((SKILL_FX[b.mode] || SKILL_FX.read).name)}">${'◆'.repeat(b.sp)}${'◇'.repeat(SKILL_MAX - b.sp)}${b.sp >= SKILL_MAX ? ` ${b.kit ? b.kit.kit[3].em : (SKILL_FX[b.mode] || SKILL_FX.read).em} Sẵn sàng` : ''}</span>`}</div>
      ${b.kit ? `<div class="w3d-chips"><span class="w3c on">🎮 Mỗi câu đúng, ${esc(b.kit.name)} tung một chiêu</span></div>` : S.relax ? '<div class="w3d-chips"><span class="w3c on">🎮 Chơi giải trí: câu hỏi nhanh</span></div>' : `<div class="w3d-chips">${chips}</div>`}
      <div class="w3d-q">${q.head}</div>
      ${body}
      <div class="w3d-msg">${b.msg || (b.kit ? `Trả lời đúng là ${esc(b.kit.name)} tự tung một chiêu Starglade. Đủ ${SKILL_MAX} câu đúng liền thì câu đúng tiếp theo tung tuyệt kỹ ${esc(b.kit.kit[3].name)}.` : '') || `Đúng thì chém, sai thì ${esc(s.name)} phản đòn và bạn mất máu. Hết máu là thua, mất một ít EXP. Thắng trận cộng EXP và chỉ số ${SKILLS[skOf(b.mode)].em} ${SKILLS[skOf(b.mode)].name}.`}</div>
      <div class="w3d-row">
        <button class="w3d-btn" id="bRun">Chạy</button>
        <button class="w3d-btn ${hpPct <= 45 && rpg.orbs > 0 ? 'pri' : ''}" id="bCatch" ${!rpg.orbs || b.catching || s.noCatch ? 'disabled' : ''}>${s.noCatch ? '🔮 Không thu phục được' : `🔮 Linh Cầu (${rpg.orbs || 0}) · ${prob}%`}</button>
        ${b.ans != null ? '<button class="w3d-btn pri" id="bNext">Tiếp →</button>' : ''}
      </div>
      <div class="w3d-row w3d-bitems">
        <button class="w3d-btn" id="bStone" ${(advOf(rpg).mats.stone || 0) < 1 || (b.thrown || 0) >= 3 || b.hp <= 1 ? 'disabled' : ''} title="Ném đá: 10% máu quái, không bao giờ hạ gục, tối đa 3 lần mỗi trận">🪨 Ném đá (${advOf(rpg).mats.stone || 0})</button>
        <button class="w3d-btn" id="bHeal" ${(bagOf(rpg).heal || 0) < 1 || P.hp >= P.maxHp ? 'disabled' : ''}>🧪 Hồi máu (${bagOf(rpg).heal || 0})</button>
      </div>`, 'battle');
    sheet.querySelectorAll('[data-k]').forEach((btn) => { btn.onclick = () => answer(isRight(q.opts[+btn.dataset.k], +btn.dataset.k), +btn.dataset.k); });
    sheet.querySelectorAll('[data-m]').forEach((btn) => { btn.onclick = () => { b.mode = btn.dataset.m; nextMode = b.mode; b.q = buildQ(b.mode); b.msg = ''; b.typed = ''; renderBattle(); }; });
    const wf = $('#bW');
    if (wf) {
      if (b.ans == null) later(() => $('#bIn')?.focus(), 60);
      wf.onsubmit = (e) => {
        e.preventDefault();
        const v = $('#bIn').value; if (!v.trim()) return;
        b.typed = v;
        answer((q.alt || String(q.ans ?? q.c.front).split('/')).some((a) => typedOk(v, a)), 0);
      };
    }
    $('#bRun').onclick = () => { b.m.cool = 3; closeSheet(); feed(`<span class="s">[Trận]</span> Bạn rút lui khỏi ${esc(s.name)}.`); };
    $('#bNext')?.addEventListener('click', nextTurn);
    $('#bCatch')?.addEventListener('click', throwOrb);
    $('#bStone')?.addEventListener('click', throwStone);
    $('#bHeal')?.addEventListener('click', async () => { if (await sb.use('heal') === true) { b.msg = '🧪 Uống thuốc hồi máu.'; hud(); renderBattle(); } });
    $('#bMic')?.addEventListener('click', async () => {
      const btn = $('#bMic'); btn.disabled = true; btn.textContent = '👂 Đang nghe…';
      try {
        const r = await listen();
        if (dead) return;
        const target = norm(q.target || q.c.front);
        const alts = (r.alts || []).map(norm);
        // câu: đủ 70% số từ là đạt; từ lẻ: phải nghe ra đúng từ
        const ok = q.target ? alts.some((a) => wordHit(target, a) >= 0.7) : alts.some((a) => a === target || a.includes(target));
        b.heard = r.alts?.[0] || '';
        answer(ok, ok ? 0 : 1);
      } catch { btn.disabled = false; btn.textContent = '🎙️ Thử lại'; }
    });
  }

  function renderRelax(b) {
    const q = b.q, s = b.spec;
    const isRight = (o, k) => (q.right != null ? k === q.right : o === q.c);
    const prob = s.noCatch ? 0 : Math.round(catchProb({ ...s, hp: b.maxHp }, b.hp) * 100);
    openQp(`<div class="w3d-brow"><span><b>${b.m.elite ? '★ ' : ''}${esc(s.name)}</b> · Lv ${b.m.lv}</span><span class="w3d-hpbar"><i style="width:${Math.max(0, (b.hp / b.maxHp) * 100)}%"></i></span><span class="w3d-sp ${b.sp >= SKILL_MAX ? 'full' : ''}">${'◆'.repeat(b.sp)}${'◇'.repeat(SKILL_MAX - b.sp)}</span></div>
      <div class="w3d-q">${q.head}</div>
      <div class="w3d-opts">${q.opts.map((o, k) => { const cls = b.ans == null ? '' : isRight(o, k) ? 'ok' : k === b.ans ? 'no' : ''; return `<button class="${cls}" data-k="${k}" ${b.ans != null ? 'disabled' : ''}>${q.label(o)}</button>`; }).join('')}</div>
      <div class="w3d-msg">${b.msg || `⚔️ Bấm ĐÁNH và chiêu Q W E để đánh. Quái còn 30% máu thì phải trả lời đúng mới hạ được; mỗi câu đúng ${esc(b.kit.name)} tung một chiêu, đủ ◆◆◆ thì tung tuyệt kỹ R.`}</div>
      <div class="w3d-row"><button class="w3d-btn" id="bRun">Chạy</button>${s.noCatch ? '' : `<button class="w3d-btn" id="bCatch" ${!rpg.orbs || b.catching ? 'disabled' : ''}>🔮 ${rpg.orbs || 0} · ${prob}%</button>`}${b.ans != null ? '<button class="w3d-btn pri" id="bNext">Tiếp →</button>' : ''}</div>`);
    qp.querySelectorAll('[data-k]').forEach((btn) => { btn.onclick = () => answer(isRight(q.opts[+btn.dataset.k], +btn.dataset.k), +btn.dataset.k); });
    $('#bRun').onclick = () => { b.m.cool = 3; closeSheet(); feed(`<span class="s">[Trận]</span> Bạn rút lui khỏi ${esc(s.name)}.`); };
    $('#bNext')?.addEventListener('click', nextTurn);
    $('#bCatch')?.addEventListener('click', throwOrb);
  }
  const qpHp = () => { const i = qp.querySelector('.w3d-hpbar i'); if (i && battle) i.style.width = `${Math.max(0, (battle.hp / battle.maxHp) * 100)}%`; };

  // ---------- v3.20.0: đánh thường và chiêu bấm tay của Lữ khách (Chơi giải trí) ----------
  // Đánh thường và chiêu Q W E chỉ làm quái còn tối thiểu 30% máu; muốn hạ gục (và có thưởng) phải trả lời đúng.
  const FLOOR = 0.3;
  function hurtMob(dmg, finisher) {
    const b = battle; if (!b || b.done) return 0;
    const floor = finisher ? 0 : Math.ceil(b.maxHp * FLOOR);
    const d = Math.max(0, Math.min(dmg, b.hp - floor));
    b.hp -= d;
    if (!finisher && d < dmg && !b.floorTold) { b.floorTold = true; b.msg = `💡 ${esc(b.spec.name)} còn ${Math.round(FLOOR * 100)}% máu: trả lời đúng câu hỏi để ${esc(b.kit.name)} tung chiêu kết liễu!`; renderBattle(); }
    return d;
  }
  function basicAttack() {
    const b = battle; if (!b?.kit || b.done || b.catching) return;
    const now = performance.now(), ba = basicOf(b.kit.id);
    if ((b.atkAt || 0) > now) return;
    b.atkAt = now + 1000 / (ba.as * 1.6); // nhịp đánh theo attackSpeed của Starglade
    const m = b.m, c = b.kit.color, T = GT();
    const from = V3(P.x, HERO_H * 0.6, P.z), tgt = V3(m.x, m.tagH * 0.5, m.z), foot = V3(m.x, 0, m.z), yaw = Math.atan2(m.x - P.x, m.z - P.z);
    const crit = b.critNext || Math.random() < T.crit; b.critNext = false;
    const raw = Math.min(Math.ceil(b.maxHp * 0.1), Math.round((6 + tierIdx + T.atk * 0.45) * STYLE[b.style].dmg * (crit ? 1.6 : 1)));
    const w = Math.round(ba.windup * 1000);
    heroAct('1H_Melee_Attack_Chop', 1.4); P.lunge = ba.reach < 3 ? 1 : 0.4; sfx.tap();
    if (ba.kind === 'lance') later(() => { fx.sg.beam(from.clone(), tgt.clone(), { elem: c, width: 0.1, life: 0.14 }); fx.sparks(tgt, c, 10, 5); }, w);
    else if (ba.kind === 'slash') later(() => { fx.sg.slash(V3(m.x, m.tagH * 0.5, m.z), yaw + (b.basicN % 2 ? 0.6 : -0.6), { elem: c, radius: 1.2, life: 0.22 }); fx.sparks(tgt, c, 8, 4); }, w);
    else if (ba.kind === 'smash') later(() => { fx.ring(foot, c, { size: 2.4 }); fx.sparks(tgt, c, 10, 5); shake(0.18); }, w);
    else fx.bolt(from, tgt, c, { dur: 0.22, arc: ba.kind === 'shot' ? 0.9 : 0.15, size: ba.kind === 'orb' ? 0.7 : 0.45, onHit: () => { fx.sparks(tgt, c, 8, 4); if (ba.kind === 'shot') fx.ring(foot, c, { size: 2 }); } });
    const hitAt = ba.kind === 'lance' || ba.kind === 'slash' || ba.kind === 'smash' ? w : w + 200;
    later(() => {
      if (!battle || battle !== b || b.done) return;
      const d = hurtMob(raw, false);
      m.flash = 1; dmgPop(d ? (crit ? `⚡${d}` : `-${d}`) : '30%', m.x, m.tagH + 0.2, m.z, crit ? 'crit' : ''); if (d) m.view.act('hit', { once: true });
      qpHp();
    }, hitAt);
    b.basicN = (b.basicN || 0) + 1;
  }
  function castManual(i) {
    const b = battle; if (!b?.kit || b.done || b.catching) return;
    const x = b.kit.kit[i]; if (!x) return;
    const now = performance.now();
    if (x.key === 'R') {
      if (b.sp < SKILL_MAX) { b.msg = `${x.em} Tuyệt kỹ ${esc(x.name)} cần ◆◆◆: trả lời đúng ${SKILL_MAX - b.sp} câu nữa.`; renderBattle(); return; }
      b.sp = 0;
    } else {
      if ((b.cdAt[x.key] || 0) > now) return;
      b.cdAt[x.key] = now + x.cd * 1000;
    }
    const T = GT(), st = STYLE[b.style];
    const mul = { bolt: 0.6, zone: 0.5, land: 0.5, vault: 0.35, shield: 0.2, heal: 0 }[x.kind];
    const ult = x.key === 'R';
    const raw = ult ? Math.min(Math.ceil(b.maxHp * (isBoss(b.spec.id) ? BOSS_CAP : 0.4)), Math.round((15 + tierIdx * 2 + T.atk) * SKILL_MUL * st.dmg)) : Math.min(Math.ceil(b.maxHp * 0.2), Math.round((12 + tierIdx * 2 + T.atk) * (mul ?? 0.5) * st.dmg));
    const { hitAt, note } = skillFx(x);
    later(() => {
      if (!battle || battle !== b || b.done) return;
      const d = raw ? hurtMob(raw, ult) : 0;
      if (raw) { b.m.flash = 1; dmgPop(`${x.em}${d}`, b.m.x, b.m.tagH + 0.2, b.m.z, ult ? 'ult' : 'crit'); if (d && b.hp > 0) b.m.view.act('hit', { once: true }); }
      if (!b.floorTold || ult) { b.msg = `${x.em} ${x.key} · <b>${esc(x.name)}</b>${d ? ` −${d}` : ''}${note ? ` · ${note}` : ''}`; renderBattle(); } else qpHp();
      if (b.hp <= 0) { clearTimeout(b.timer); later(() => finish(false), 300); }
    }, hitAt);
  }
  // Quái đánh trả theo nhịp khi đang giao chiến trên bản đồ (nhẹ hơn đòn phản công khi trả lời sai)
  function mobStrike() {
    const b = battle; if (!b?.kit || b.done || b.catching) return;
    const m = b.m;
    if (b.stun) { b.stun = false; dmgPop('💫', m.x, m.tagH + 0.4, m.z); return; }
    const raw = Math.max(1, Math.round((m.atk - GT().def) * 0.5 * (b.weak ? 0.6 : 1))); b.weak = false;
    m.lunge = 1; m.view.act('attack', { once: true, speed: 1.2 });
    later(() => fx.sg.slash(V3(P.x, HERO_H * 0.55, P.z), Math.atan2(P.x - m.x, P.z - m.z) + Math.PI, { elem: '#ff6a4a', radius: 1.2, life: 0.24 }), 150);
    if (b.dodgeNext) { b.dodgeNext = false; later(() => dmgPop('Né!', P.x, HERO_H * 0.9, P.z, 'heal'), 160); return; }
    if (b.shield) { b.shield = false; const rf = hurtMob(Math.ceil(raw * 2), false); later(() => { dmgPop('Chặn!', P.x, HERO_H * 0.9, P.z, 'heal'); if (rf) dmgPop(`🛡️${rf}`, m.x, m.tagH + 0.2, m.z); qpHp(); }, 160); return; }
    P.hp = Math.max(0, P.hp - raw); P.flash = 1;
    later(() => { heroAct('Hit_A', 1.1); dmgPop(`-${raw}`, P.x, HERO_H * 0.9, P.z, 'me'); }, 160);
    hud();
    if (P.hp <= 0) later(lose, 500);
  }
  let fieldT = 0;
  function fieldTick(dt) {
    const b = battle;
    if (b?.kit && !b.done) {
      b.strikeT = (b.strikeT ?? 3.5) - dt;
      if (b.strikeT <= 0) { b.strikeT = 3.2 + Math.random() * 1.2; mobStrike(); }
      if (Math.hypot(b.m.x - P.x, b.m.z - P.z) > 11) { b.m.cool = 3; closeSheet(); feed('<span class="s">[Trận]</span> Bạn đã chạy ra xa, rời trận.'); }
    }
    fieldT -= dt; if (fieldT > 0) return; fieldT = 0.15;
    if (!S.relax) return;
    const now = performance.now();
    root.querySelectorAll('.w3d-sk.pk').forEach((btn) => {
      const x = kitOf(rpg.pilot || 'sola').kit[+btn.dataset.i]; if (!x) return;
      const left = x.key === 'R' ? 0 : Math.max(0, ((b?.cdAt?.[x.key] || 0) - now) / 1000);
      btn.style.setProperty('--cd', left > 0 ? `${(left / x.cd) * 360}deg` : '0deg');
      btn.dataset.cd = left > 0 ? Math.ceil(left) : '';
      btn.classList.toggle('ready', x.key === 'R' ? (b?.sp || 0) >= SKILL_MAX : !left);
    });
  }

  // So câu nói với câu mẫu: tỉ lệ từ của câu mẫu xuất hiện trong câu máy nghe được
  function wordHit(target, heard) {
    const tw = target.split(' ').filter(Boolean), hw = heard.split(' ');
    if (!tw.length) return 0;
    const pool = [...hw]; let hit = 0;
    for (const w of tw) { const i = pool.indexOf(w); if (i >= 0) { hit++; pool.splice(i, 1); } }
    return hit / tw.length;
  }
  // Gõ đúng; từ dài từ 6 chữ được sai 1 chữ cái
  function typedOk(v, ans) {
    const a = norm(v), t = norm(ans);
    if (a === t) return true;
    if (t.length < 6 || Math.abs(a.length - t.length) > 1) return false;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= t.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= t.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === t[j - 1] ? 0 : 1));
    return d[a.length][t.length] <= 1;
  }

  function nextTurn() {
    const b = battle; if (!b || b.done) return;
    clearTimeout(b.timer);
    b.ans = null; b.msg = ''; b.typed = ''; b.q = buildQ(b.mode);
    renderBattle();
  }

  const dmgPop = (txt, x, y, z, cls = '') => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const r = cv.getBoundingClientRect();
    const d = document.createElement('div'); d.className = `w3d-dmg ${cls}`; d.textContent = txt;
    d.style.left = `${(v.x * 0.5 + 0.5) * r.width}px`; d.style.top = `${(-v.y * 0.5 + 0.5) * r.height}px`;
    root.appendChild(d); later(() => d.remove(), 950);
  };
  let trauma = 0, freeze = 0;
  const shake = (a) => { if (S.shake) trauma = Math.min(1, trauma + a); };

  // Hiệu ứng một đòn đúng: trả về số ms đến lúc trúng (để số sát thương và cú giật của quái khớp với hiệu ứng)
  function hitFx(mode, ult, crit, wb, rar, m) {
    const col = HIT_COLOR[rar] || HIT_COLOR[0];
    const tgt = V3(m.x, m.tagH * 0.5, m.z), foot = V3(m.x, 0, m.z);
    const from = V3(P.x, HERO_H * 0.55, P.z);
    if (ult) {
      const c = SKILL_FX[mode].color;
      sfx.ult();
      if (mode === 'read') { // chữ xoáy lại rồi hai vệt chém chéo
        fx.swirl(tgt, c, 14, 1.5);
        later(() => { fx.slash(tgt, c, { size: 4.2, spin: 2.4, dur: 0.42, yaw: hero.obj.rotation.y }); fx.slash(tgt, '#ffffff', { size: 3.2, spin: -2, rot: 0.9, dur: 0.36 }); fx.ring(foot, c, { size: 6 }); fx.sparks(tgt, c, 26, 8); }, 230);
        return 260;
      }
      if (mode === 'listen') { // sóng âm loang từ người chơi, quả cầu âm thanh bay tới
        for (let i = 0; i < 3; i++) later(() => fx.ring(V3(P.x, 0, P.z), c, { size: 7, dur: 0.6 }), i * 120);
        fx.bolt(from, tgt, c, { dur: 0.36, arc: 0.4, size: 1.1, onHit: () => { fx.sparks(tgt, c, 22, 7); fx.ring(foot, c, { size: 4.5 }); } });
        return 370;
      }
      if (mode === 'write') { // bút lửa bay vòng cao rồi nổ
        fx.bolt(from, tgt, c, { dur: 0.42, arc: 2, size: 1.2, onHit: () => { fx.sparks(tgt, '#ffd27a', 28, 8); fx.rise(V3(m.x, 0.2, m.z), c, 18, 0.9, 0.6); fx.ring(foot, c, { size: 5 }); } });
        return 430;
      }
      fx.pillar(foot, c, { dur: 0.6 }); // Nói: cột sáng rồi sét đánh xuống
      later(() => { fx.lightning(foot, '#ffffff'); fx.lightning(V3(m.x + 0.35, 0, m.z - 0.2), c); fx.sparks(tgt, c, 26, 9); fx.ring(foot, c, { size: 6 }); shake(0.35); }, 200);
      return 220;
    }
    if (wb?.magic || wb?.ranged || mode === 'listen') {
      const c = wb?.ranged ? col : wb?.magic ? '#a8c8ff' : '#8fe0ff', fast = wb?.ranged && mode !== 'listen';
      fx.bolt(from, tgt, c, { dur: fast ? 0.18 : 0.28, arc: fast ? 0.15 : 0.8, size: fast ? 0.45 : 0.65, onHit: () => { fx.sparks(tgt, c, crit ? 18 : 10, crit ? 7 : 5); if (crit) fx.ring(foot, c, { size: 3.5 }); } });
      return fast ? 190 : 290;
    }
    if (mode === 'speak') { later(() => { fx.lightning(foot, '#d8c8ff', { h: 5 }); fx.sparks(tgt, '#d8c8ff', crit ? 16 : 10, 6); if (crit) fx.ring(foot, '#b48cff', { size: 3.5 }); }, 200); return 210; }
    later(() => { fx.slash(V3(m.x, tgt.y, m.z + 0.2), col, { size: crit ? 3.3 : 2.5, yaw: hero.obj.rotation.y }); fx.sparks(tgt, col, crit ? 18 : 10, crit ? 7 : 5); if (crit) fx.ring(foot, col, { size: 3.5 }); }, 120);
    return 130;
  }
  // ---------- v3.17.0: chiêu Lữ khách Starglade (Chơi giải trí) ----------
  // Hiệu ứng và tác dụng phụ của một chiêu Lữ khách, theo thông số effect của Starglade (x.p).
  // Sát thương tính ở nơi gọi (answer() hoặc castManual()).
  function skillFx(x) {
    const b = battle, m = b.m, c = b.kit.color, p = x.p || {};
    const from = V3(P.x, HERO_H * 0.6, P.z), tgt = V3(m.x, m.tagH * 0.5, m.z), foot = V3(m.x, 0, m.z);
    const yaw = Math.atan2(m.x - P.x, m.z - P.z);
    const at = (o = 0) => ({ x: m.x, y: o, z: m.z }), me = (o = 0) => ({ x: P.x, y: o, z: P.z });
    let hitAt = 250, note = '';
    if (x.key === 'R') { sfx.ult(); freeze = 0.12; skillBanner({ em: x.em, name: x.name, color: c }); } else sfx.hit();
    switch (x.kind) {
      case 'bolt': { // đạn thẳng; fan = xoè nhiều đạn, pierce = xuyên, ret = bay về, blast = nổ khi trúng
        heroAct('Spellcast_Shoot', 1.4);
        const n = p.fan || 1;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 0.55, t2 = V3(m.x + Math.cos(yaw) * off, m.tagH * 0.5, m.z - Math.sin(yaw) * off);
          later(() => fx.bolt(from.clone(), t2, c, { dur: 0.22, arc: p.bounce ? 0.9 : 0.12, size: (p.width || 1.2) * 0.65, onHit: () => {
            fx.sparks(t2, c, 12, 6);
            if (p.blast) fx.sg.explode(at(0.4), { elem: c, radius: 1.4 });
            else fx.ring(foot, c, { size: 2.6 });
          } }), i * 70);
        }
        if (p.pierce) later(() => fx.sg.beam(from.clone(), V3(m.x + (m.x - P.x) * 0.6, m.tagH * 0.5, m.z + (m.z - P.z) * 0.6), { elem: c, width: 0.12, life: 0.18 }), 160);
        if (p.ret) later(() => fx.bolt(tgt.clone(), V3(P.x, HERO_H * 0.6, P.z), c, { dur: 0.3, arc: 0.6, size: 0.6 }), 320);
        b.weak = true; note = 'quái chậm lại'; break;
      }
      case 'zone': { // vòng phép nổ sau delay; draw = kéo quái vào giữa, root = giữ chân, bell = chuông rơi
        heroAct('Spellcast_Raise', 1.3);
        const r = p.radius || 2.5, d = Math.round((p.delay ?? 0.45) * 1000);
        fx.sg.sigil(at(), { elem: c, radius: r * 0.75, life: d / 1000 + 0.3 });
        if (p.draw) fx.sg.aura({ position: new THREE.Vector3(m.x, 0, m.z) }, { elem: c, radius: r * 0.5, life: d / 1000 + 0.4, rate: 26 });
        if (p.bell) later(() => fx.bolt(V3(m.x, m.tagH + 5, m.z), V3(m.x, m.tagH * 0.6, m.z), '#ffd27a', { dur: 0.25, arc: 0, size: 1.3 }), Math.max(0, d - 260));
        later(() => {
          fx.sg.ring(at(), { elem: c, radius: r, life: 0.55, rune: true }); fx.sg.burst(tgt, { elem: c, count: 22, speed: 5 }); shake(0.25);
          if (p.root) fx.sg.spikes(at(), { elem: c, count: 7, radius: r * 0.5, height: 0.9 });
        }, d);
        hitAt = d + 20; b.weak = true; note = p.root ? 'quái bị giữ chân, chậm lại' : p.draw ? 'quái bị kéo vào, chậm lại' : 'quái chậm lại'; break;
      }
      case 'heal': {
        heroAct('Spellcast_Raise', 1.2);
        fx.sg.sigil(me(), { elem: '#7dffb0', radius: (p.radius || 3) * 0.6, life: 1 });
        const hv = Math.min(P.maxHp - P.hp, Math.ceil(P.maxHp * 0.25));
        P.hp += hv;
        later(() => { fx.sg.rise(me(0.2), { elem: '#7dffb0', count: 18 }); if (hv) dmgPop(`+${hv}`, P.x, HERO_H * 0.9, P.z, 'heal'); }, 300);
        hitAt = 320; note = hv ? `hồi ${hv} ❤️` : 'máu đã đầy'; break;
      }
      case 'shield':
        heroAct('Block', 1.3);
        fx.sg.shield(hero.obj, { elem: c, radius: 1.2, life: 2.4 });
        fx.ring(V3(P.x, 0, P.z), c, { size: 3 });
        b.shield = true; note = 'khiên chặn đòn kế tiếp, vỡ thì nổ trả'; break;
      case 'vault': // lướt: né đòn kế tiếp, đòn sau chí mạng
        heroAct('Dodge_Forward', 1.4); P.lunge = 1;
        fx.ring(V3(P.x, 0, P.z), c, { size: 3.2 });
        for (let i = 0; i < 6; i++) later(() => fx.sparks(V3(P.x, 0.6, P.z), c, 4, 3), i * 40);
        later(() => fx.sg.slash(V3(m.x, m.tagH * 0.5, m.z), yaw, { elem: c, radius: 1.5, life: 0.3 }), 160);
        b.dodgeNext = true; b.critNext = true; note = 'né đòn kế tiếp, đòn sau chí mạng'; break;
      case 'land': // nhảy tới, đáp xuống nổ: quái choáng một nhịp
        heroAct('Jump_Full_Short', 1.3); P.lunge = 1; P.hop = p.air || 0.34;
        later(() => { fx.sg.ring(at(), { elem: c, radius: p.radius || 2.2, life: 0.5 }); fx.sg.burst(tgt, { elem: c, count: 18, speed: 5 }); shake(0.3); }, Math.round((p.air || 0.34) * 1000));
        hitAt = Math.round((p.air || 0.34) * 1000) + 20; b.stun = true; note = 'quái choáng một nhịp'; break;
      case 'beam': { // tia lớn nhiều nhịp; spiral = xoắn
        heroAct('Spellcast_Long', 1.1);
        const n = p.ticks || 5, w = (p.width || 3) * 0.14;
        for (let i = 0; i < n; i++) later(() => {
          const t2 = p.spiral ? V3(m.x + Math.cos(i * 1.3) * 0.5, m.tagH * 0.5 + Math.sin(i * 1.3) * 0.4, m.z) : tgt.clone();
          fx.sg.beam(from.clone(), t2, { elem: c, width: w, life: 0.2 }); fx.sg.burst(tgt, { elem: c, count: 8, speed: 5 }); shake(0.15);
        }, 160 + i * 130);
        later(() => fx.sg.pillar(at(), { elem: c, radius: 1, height: 6, life: 0.6 }), 160 + n * 130);
        hitAt = 180 + n * 130; break;
      }
      case 'barrage': { // ba quả pháo sáng nổ dọc đường tới quái
        heroAct('Spellcast_Shoot', 1.2);
        const n = p.ticks || 3;
        for (let i = 0; i < n; i++) {
          const k = (i + 1) / n, pt = V3(P.x + (m.x - P.x) * k, 0.5, P.z + (m.z - P.z) * k);
          later(() => fx.bolt(V3(P.x, HERO_H, P.z), pt, c, { dur: 0.35, arc: 2.2, size: 0.7, onHit: () => { fx.sg.explode({ x: pt.x, y: 0.4, z: pt.z }, { elem: c, radius: p.radius || 2.4 }); shake(0.25); } }), i * 160);
        }
        hitAt = 160 * n + 360; b.weak = true; note = 'quái chậm lại'; break;
      }
      case 'circle': { // đập vòng quanh mình: quái choáng; rings = nhiều vòng sóng âm
        heroAct('2H_Melee_Attack_Spin', 1.2);
        const r = p.radius || 5;
        fx.sg.sigil(me(), { elem: c, radius: r * 0.6, life: 0.7 });
        for (let i = 0; i < (p.rings || 1); i++) later(() => { fx.sg.ring(me(), { elem: c, radius: r * (0.6 + i * 0.25), life: 0.6, rune: i === 0 }); shake(0.5); }, 480 + i * 140);
        later(() => { fx.sg.explode(at(0.4), { elem: c, radius: 2.6 }); fx.ring(foot, c, { size: 6, dur: 0.6 }); }, 520);
        hitAt = 540; b.stun = true; note = 'quái choáng, bỏ lượt phản công'; break;
      }
      case 'leap': // nhảy bổ từ trên cao, sóng chấn động khi đáp
        heroAct('Jump_Full_Short', 1.2); P.lunge = 1; P.hop = p.air || 0.46;
        later(() => { fx.sg.ring(at(), { elem: c, radius: p.radius || 4, life: 0.6, rune: true }); fx.sg.spikes(at(), { elem: c, count: 8, radius: 1.4 }); fx.sparks(tgt, c, 26, 8); shake(0.6); }, Math.round((p.air || 0.46) * 1000));
        hitAt = Math.round((p.air || 0.46) * 1000) + 20; b.stun = true; note = 'quái choáng, bỏ lượt phản công'; break;
      case 'bloom': { // đàn én giấy: hồi nhiều máu và đánh quái
        heroAct('Spellcast_Raise', 1.1);
        const hv = Math.min(P.maxHp - P.hp, Math.ceil(P.maxHp * 0.35));
        P.hp += hv;
        fx.sg.ring(me(), { elem: '#7dffb0', radius: (p.radius || 6) * 0.5, life: 0.8, rune: true });
        for (let i = 0; i < (p.birds || 6); i++) later(() => fx.bolt(V3(P.x + (Math.random() - 0.5) * 2, HERO_H, P.z + (Math.random() - 0.5) * 2), tgt.clone(), c, { dur: 0.35, arc: 1.4, size: 0.55, onHit: () => fx.sparks(tgt, '#ffffff', 6, 4) }), 120 + i * 80);
        later(() => { fx.sg.rise(me(0.2), { elem: '#7dffb0', count: 24 }); if (hv) dmgPop(`+${hv}`, P.x, HERO_H * 0.9, P.z, 'heal'); }, 300);
        hitAt = 700; note = hv ? `hồi ${hv} ❤️` : 'máu đã đầy'; break;
      }
    }
    return { hitAt, note };
  }

  function skillBanner(k) {
    const d = document.createElement('div'); d.className = 'w3d-ult'; d.style.setProperty('--c', k.color);
    d.innerHTML = `<b>${k.em} ${esc(k.name)}</b><span>Tuyệt kỹ</span>`;
    root.appendChild(d); later(() => d.remove(), 1300);
  }
  // Đồ Sử thi trở lên hoặc cường hoá từ +7: tay cầm lấp lánh; bùa hộ mệnh là viên ngọc bay quanh người
  const charmGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000' }));
  const charmGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  charmGlow.scale.setScalar(0.7); charmGem.add(charmGlow); charmGem.visible = false; scene.add(charmGem);
  let gearT = 0, sparkT = 0;
  const HP = new THREE.Vector3();
  function gearFx(dt) {
    gearT += dt;
    const g = rpg.gear, w = itemOf(g, g.eq.weapon), ch = itemOf(g, g.eq.charm);
    const cc = ch && BASES[ch.base].color;
    charmGem.visible = !!cc && !heroDead;
    if (charmGem.visible) {
      if (charmGem.userData.c !== cc) { charmGem.userData.c = cc; charmGem.material.color.set(cc); charmGem.material.emissive.set(cc).multiplyScalar(0.45); charmGlow.material.color.set(cc); }
      const a = gearT * 1.8;
      charmGem.position.set(P.x + Math.cos(a) * 0.85, heightAt(P.x, P.z) + 1.9 + Math.sin(gearT * 3) * 0.12, P.z + Math.sin(a) * 0.85);
      charmGem.rotation.y = gearT * 3;
    }
    if (w && (w.rar >= 3 || w.plus >= 7) && (sparkT -= dt) <= 0) {
      sparkT = PHONE ? 0.16 : 0.09;
      hero.hand(HP);
      fx.rise(HP, w.rar >= 4 ? '#ffb050' : w.rar >= 3 ? '#d6a8ff' : '#8fd0ff', 1, 0.15, 0.22);
    }
  }

  async function answer(ok, k) {
    const b = battle; if (!b || b.ans != null || b.done || b.hp <= 0) return;
    stopSpeech();
    b.ans = k;
    const q = b.q, s = b.spec, m = b.m;
    if (q.c && q.kind !== 'listen' && q.kind !== 'speak' && q.kind !== 'mcq') speak(q.c.front);
    const shown = q.c && q.kind !== 'speak' ? `<b>${esc(q.c.front)}</b> = ${esc(q.c.back)}` : q.reveal;
    if (ok) {
      b.combo++;
      const sk = skOf(q.mode);
      b.correct[sk] = (b.correct[sk] || 0) + 1;
      const T = GT();
      const crit = b.critNext || b.combo >= 3 || Math.random() < T.crit; b.critNext = false;
      // Tuyệt kỹ: đủ SKILL_MAX câu đúng thì câu đúng này tung chiêu (vẫn tối đa 40% máu quái mỗi đòn)
      const uk = SKILL_FX[q.mode] ? q.mode : SKILL_FX[b.mode] ? b.mode : 'read';
      const ult = b.sp >= SKILL_MAX;
      b.sp = ult ? 0 : b.sp + 1;
      // mỗi đòn tối đa 40% máu quái: luôn cần ít nhất 3 câu đúng để hạ một con
      const ST = STYLE[b.style];
      const dmg = Math.min(Math.ceil(b.maxHp * (isBoss(s.id) ? BOSS_CAP : 0.4)), Math.round((15 + tierIdx * 2 + T.atk + Math.min(b.combo, 5) * 3) * (crit ? 1.5 : 1) * (ult ? SKILL_MUL : 1) * ST.dmg * (sb.on('circle') ? 1.1 : 1)));
      b.hp = Math.max(0, b.hp - dmg);
      // Phép thuật: mỗi câu đúng hồi một ít máu
      const heal = ST.heal && P.hp < P.maxHp ? Math.min(P.maxHp - P.hp, Math.ceil(P.maxHp * ST.heal)) : 0;
      if (heal) { P.hp += heal; later(() => { dmgPop(`+${heal}`, P.x, HERO_H * 0.9, P.z, 'heal'); fx.rise(V3(P.x, 0.3, P.z), '#7dffb0', 10, 0.6); }, 200); }
      P.lunge = 1; freeze = ult ? 0.12 : 0.07; shake(ult ? 0.6 : crit ? 0.45 : 0.25);
      const wpn = itemOf(rpg.gear, rpg.gear.eq.weapon), wb = BASES[wpn?.base];
      // v3.19.0: Chơi giải trí: mỗi câu đúng tự tung một chiêu ngẫu nhiên của Lữ khách (Q/W/E), đủ ◆ thì tung chiêu R
      const sx = b.kit ? (ult ? b.kit.kit[3] : b.kit.kit[Math.floor(Math.random() * 3)]) : null;
      const sr = sx ? skillFx(sx) : null;
      const hitAt = sr ? sr.hitAt : hitFx(uk, ult, crit, wb, wpn?.rar || 0, m);
      if (!sr) heroAct(ult ? SKILL_FX[uk].anim : crit ? '2H_Melee_Attack_Spin' : wb?.magic && q.mode !== 'speak' ? 'Spellcast_Shoot' : wb?.ranged ? 'Spellcast_Shoot' : ATK_ANIM[q.mode], 1.25);
      later(() => { m.flash = 1; dmgPop(sx ? `${sx.em}${dmg}` : ult ? `${SKILL_FX[uk].em}${dmg}` : crit ? `⚡${dmg}` : `-${dmg}`, m.x, m.tagH + 0.2, m.z, ult ? 'ult' : crit ? 'crit' : ''); }, hitAt);
      if (ult && !sx) skillBanner(SKILL_FX[uk]);
      if (b.hp > 0) later(() => m.view.act('hit', { once: true }), 180 + hitAt);
      sfx.hit(); sfx.ok();
      b.msg = `${sx ? `${sx.em} ${sx.key} · ${esc(sx.name)}${ult ? ' (tuyệt kỹ)' : ''}${crit && !ult ? ' ⚡ chí mạng' : ''}${sr.note ? ` · ${sr.note}` : ''}! ` : ult ? `${SKILL_FX[uk].em} Tuyệt kỹ ${SKILL_FX[uk].name}! ` : crit ? '⚡ Chí mạng! ' : '✔ Chính xác! '}${shown} · ${SKILLS[sk].em} ${SKILLS[sk].name}${heal ? ` · 🔮 hồi ${heal} ❤️` : ''}`;
      // Linh thú hỗ trợ: cứ 3 câu đúng liên tiếp thì Linh thú đánh thêm một đòn nhỏ (theo cấp Linh thú)
      if (pet && b.hp > 0 && b.combo % 3 === 0) {
        const plv = rpg.pets?.[pet.id]?.lv || 1, pd = Math.min(Math.ceil(b.maxHp * 0.12), 4 + plv * 2);
        b.hp = Math.max(0, b.hp - pd);
        later(() => {
          fx.bolt(V3(pet.x, 0.8, pet.z), V3(m.x, m.tagH * 0.45, m.z), RPG_MOBS[pet.id]?.color || '#c9a8ff', { dur: 0.3, arc: 1.2, size: 0.55, onHit: () => fx.sparks(V3(m.x, m.tagH * 0.45, m.z), '#ffffff', 8, 4) });
          later(() => dmgPop(`🐾${pd}`, m.x + 0.5, m.tagH + 0.6, m.z, 'pet'), 300);
        }, hitAt + 250);
        b.msg += ` · 🐾 ${esc(RPG_MOBS[pet.id]?.name || 'Linh thú')} đánh thêm ${pd}`;
      }
      // Boss nổi giận khi còn dưới 50% máu: đòn phản công mạnh hơn 30%
      if (isBoss(s.id) && !b.enraged && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
        b.enraged = true;
        const fc = BOSS_FIRE[s.id] || '#ff6a3d';
        later(() => { m.view.act('taunt', { once: true }); shake(0.5); sfx.ult(); fx.ring(V3(m.x, 0, m.z), fc, { size: 8, dur: 0.8 }); skillBanner({ em: '🔥', name: `${s.name} nổi giận!`, color: fc }); }, hitAt + 500);
        b.msg += ' · 🔥 Boss nổi giận: trả lời sai sẽ đau hơn!';
      }
      if (b.hp <= 0) { renderBattle(); later(() => finish(false), 450); return; }
      b.timer = later(nextTurn, q.kind === 'mcq' || q.kind === 'gap' ? 1600 : 1150);
    } else {
      b.combo = 0;
      if (b.stun) { // chiêu R làm quái choáng: bỏ lượt phản công
        b.stun = false; sfx.bad(); if (q.c) host.onWrongCard(q.c);
        b.msg = `✘ ${q.c && q.kind !== 'speak' ? 'Đáp án: ' : ''}${shown} · 💫 ${esc(s.name)} đang choáng, không phản đòn được.`;
        b.timer = later(nextTurn, 3000); hud(); renderBattle(); return;
      }
      // Tầm xa: đứng xa nên có thể né đòn phản công; chiêu lướt (E) né chắc chắn
      const dodge = (b.dodgeNext ? !(b.dodgeNext = false) : false) || (STYLE[b.style].dodge && Math.random() < STYLE[b.style].dodge);
      const blocked = !dodge && b.shield ? !(b.shield = false) : false;
      const raw = Math.max(1, Math.round((Math.round(m.atk * (b.enraged ? 1.3 : 1)) - GT().def) * (sb.on('shield') ? 0.7 : 1)));
      const hurt = dodge || blocked ? 0 : b.weak ? Math.max(1, Math.round(raw * 0.6)) : raw;
      const slowed = b.weak && !dodge && !blocked; b.weak = false;
      let reflect = 0;
      if (blocked) { reflect = Math.max(0, Math.min(b.hp - 1, Math.ceil(raw * 0.5))); b.hp -= reflect; later(() => { fx.sg.burst(V3(P.x, HERO_H * 0.6, P.z), { elem: b.kit?.color || '#8fd0ff', count: 26, speed: 6 }); if (reflect) dmgPop(`🛡️${reflect}`, m.x, m.tagH + 0.2, m.z); }, 200); }
      const fc = BOSS_FIRE[s.id];
      if (fc) { // boss phun lửa / phép từ miệng
        const mo = m.view.mouth?.(); if (mo) later(() => fx.bolt(mo.clone(), V3(P.x, HERO_H * 0.6, P.z), fc, { dur: 0.35, arc: 0.2, size: 1.1, onHit: () => { fx.sparks(V3(P.x, 1.2, P.z), fc, 18, 6); fx.ring(V3(P.x, 0, P.z), fc, { size: 3 }); } }), 350);
      }
      // v3.11.0: chiêu phản công của quái/boss có hiệu ứng Starglade (sát thương giữ nguyên)
      {
        const boss = isBoss(s.id), ec = fc || (boss ? '#b48cff' : '#ff6a4a');
        const yawToHero = Math.atan2(P.x - m.x, P.z - m.z);
        if (boss) {
          fx.sg.sigil({ x: m.x, y: 0, z: m.z }, { elem: ec, radius: 2.2, life: 0.8 });
          later(() => {
            fx.sg.ring({ x: m.x, y: 0, z: m.z }, { elem: ec, radius: 5, life: 0.6, rune: true });
            fx.sg.beam(V3(m.x, m.tagH * 0.6, m.z), V3(P.x, HERO_H * 0.6, P.z), { elem: ec, width: 0.2, life: 0.3, zig: 0.7 });
            if (b.enraged) fx.sg.pillar({ x: P.x, y: 0, z: P.z }, { elem: '#ff3b3b', radius: 0.8, height: 6, life: 0.5 });
          }, 300);
        } else {
          later(() => fx.sg.slash(V3(P.x, HERO_H * 0.55, P.z), yawToHero + Math.PI, { elem: ec, radius: 1.3, life: 0.26 }), 150);
        }
        if (b.enraged && !b.enragedFx) { b.enragedFx = true; fx.sg.aura({ position: new THREE.Vector3(m.x, 0, m.z) }, { elem: '#ff3b3b', radius: 1.4, life: 40, rate: 18 }); }
      }
      P.hp = Math.max(0, P.hp - hurt);
      m.lunge = 1; P.flash = 1; shake(0.4); m.view.act('attack', { once: true, speed: 1.2 });
      if (dodge || blocked) { later(() => { heroAct(blocked ? 'Block' : 'Dodge_Backward', 1.2); dmgPop(blocked ? 'Chặn!' : 'Né!', P.x, HERO_H * 0.9, P.z, 'heal'); }, 140); P.flash = 0; }
      else {
        later(() => heroAct('Hit_A', 1.1), 140);
        root.classList.add('hurt'); later(() => root.classList.remove('hurt'), 260);
        dmgPop(`-${hurt}`, P.x, HERO_H * 0.9, P.z, 'me');
        later(() => fx.sparks(V3(P.x, 1.2, P.z), '#ff5a4a', 10, 5), 160);
      }
      sfx.bad();
      if (q.c) host.onWrongCard(q.c);
      b.msg = `✘ ${q.c && q.kind !== 'speak' ? 'Đáp án: ' : ''}${shown}${b.typed ? ` · bạn gõ: “${esc(b.typed)}”` : ''}${b.heard ? ` · máy nghe: “${esc(b.heard)}”` : ''}${q.c ? '. Thẻ này đã về Ôn tập.' : ''} · ${dodge ? '💨 Né được đòn phản công!' : blocked ? `🛡️ Khiên chặn trọn đòn${reflect ? `, nổ trả ${reflect}` : ''}!` : `−${hurt} ❤️${slowed ? ' (quái đang chậm, đòn yếu đi)' : ''}`}`;
      b.heard = '';
      if (P.hp <= 0) { renderBattle(); later(lose, 700); return; }
      b.timer = later(nextTurn, q.kind === 'write' ? 2600 : 3400);
    }
    hud();
    renderBattle();
  }

  // Ném đá: chỉ làm quái mất 10% máu, không bao giờ hạ gục, không cho thưởng (thắng vẫn phải trả lời đúng)
  async function throwStone() {
    const b = battle; if (!b || b.done || b.hp <= 1 || (b.thrown || 0) >= 3) return;
    if ((advOf(rpg).mats.stone || 0) < 1) return;
    b.thrown = (b.thrown || 0) + 1;
    rpg = await saveRpg((r) => { const A = advOf(r); A.mats.stone = Math.max(0, (A.mats.stone || 0) - 1); });
    const m = b.m, d = Math.min(b.hp - 1, Math.ceil(b.maxHp * 0.1));
    heroAct('Throw', 1.3);
    fx.bolt(V3(P.x, HERO_H * 0.8, P.z), V3(m.x, m.tagH * 0.5, m.z), '#b8b2a6', { dur: 0.45, arc: 1.6, size: 0.5, onHit: () => { fx.sparks(V3(m.x, m.tagH * 0.5, m.z), '#cfcac0', 10, 4); m.view.act('hit', { once: true }); shake(0.15); } });
    b.hp -= d;
    later(() => dmgPop(`🪨${d}`, m.x, m.tagH + 0.3, m.z), 420);
    b.msg = `🪨 Ném trúng, ${esc(specOf(m.id).name)} mất ${d} máu. Muốn hạ gục vẫn phải trả lời đúng!`;
    sfx.hit(); renderBattle();
  }

  async function throwOrb() {
    const b = battle; if (!b || b.catching || !rpg.orbs || b.spec.noCatch) return;
    clearTimeout(b.timer);
    b.catching = true;
    rpg = await saveRpg((r) => { r.orbs = Math.max(0, (r.orbs || 0) - 1); });
    hud();
    b.msg = '🔮 Linh Cầu bay ra, rung lắc…'; renderBattle();
    shake(0.15);
    { const m = b.m, tgt = V3(m.x, m.tagH * 0.5, m.z); fx.bolt(V3(P.x, HERO_H * 0.6, P.z), tgt, '#c9a8ff', { dur: 0.45, arc: 1.6, size: 0.8, onHit: () => { fx.ring(V3(m.x, 0, m.z), '#c9a8ff', { size: 3 }); fx.swirl(tgt, '#e2d0ff', 10, 1); } }); }
    await new Promise((r) => later(r, 700));
    if (Math.random() <= catchProb({ ...b.spec, hp: b.maxHp }, b.hp)) return finish(true);
    b.catching = false; b.ans = null; b.q = buildQ(b.mode);
    b.msg = `💨 ${esc(b.spec.name)} bật thoát! Đánh thêm cho yếu máu rồi ném tiếp.`;
    renderBattle();
  }

  async function finish(caught) {
    const b = battle; if (!b || b.done || b.finishing) return;
    b.finishing = true;
    const s = b.spec, m = b.m;
    m.alive = false; m.respawnAt = performance.now() + (isBoss(s.id) ? BOSS_RESPAWN : 20000); m.hideAt = performance.now() + 1700;
    m.view.act('die', { once: true, hold: true });
    for (let i = 0; i < 5; i++) puff(m.x + (Math.random() - 0.5), m.z + (Math.random() - 0.5), 1.2);
    fx.ring(V3(m.x, 0, m.z), caught ? '#c9a8ff' : '#ffe08a', { size: 5, dur: 0.7 }); fx.rise(V3(m.x, 0.3, m.z), caught ? '#c9a8ff' : '#ffe9a8', 16, 0.8);
    const d = dstr();
    const prev = rpg.battlesToday?.date === d ? rpg.battlesToday.count : 0;
    const dim = prev < RPG_DAILY_FULL_BATTLES ? 1 : prev < RPG_DAILY_FULL_BATTLES * 2 ? 0.5 : 0;
    // EXP rất ít để cày mỗi ngày: 1 (Tinh anh 2, Boss 3) + 1 cho mỗi 3 câu đúng; chỉ số tăng theo EXP (award)
    const nOk = Object.values(b.correct).reduce((a, n) => a + n, 0);
    const exp = nOk ? Math.round(((s.boss ? 3 : m.elite ? 2 : 1) + Math.floor(nOk / 3)) * dim) : 0;
    const gold = Math.round(s.gold * (caught ? 1.15 : 1) * dim * (m.goldMul || 1));
    const drop = rollDrops(s, m, dim);
    let gotItem = null, bagFull = false;
    let evolved = '', bossBonus = false;
    rpg = await saveRpg((r) => {
      r.battlesToday = { date: d, count: prev + 1 };
      const g = ensureGear(r); g.stones = (g.stones || 0) + drop.stones;
      if (drop.item) { if (g.items.length < BAG_MAX) gotItem = newItem(g, drop.item.base, drop.item.rar, 0); else { bagFull = true; g.stones += 2; } }
      r.defeated[s.id] = (r.defeated[s.id] || 0) + 1;
      r.bossDay = r.bossDay || {};
      if (isBoss(s.id) && dim && r.bossDay[s.id] !== d) { r.bossDay[s.id] = d; r.orbs = (r.orbs || 0) + 2; g.stones += 3; bossBonus = true; }
      r.zoneKills[m.zoneId] = (r.zoneKills[m.zoneId] || 0) + 1;
      if (caught) {
        const p = r.pets[s.id]; const lv = p ? p.lv + 1 : 1;
        if (p && evoStageOf(lv) > evoStageOf(p.lv)) evolved = s.evoNames[evoStageOf(lv) - 1];
        r.pets[s.id] = p ? { ...p, lv, count: (p.count || 1) + 1 } : { id: s.id, lv: 1, count: 1, caughtAt: d };
        if (!r.activePet) r.activePet = s.id;
      } else if (r.activePet && r.pets[r.activePet]) {
        const ap = r.pets[r.activePet]; ap.wins = (ap.wins || 0) + 1;
        if (ap.wins % 2 === 0) { const o = evoStageOf(ap.lv || 1); ap.lv = (ap.lv || 1) + 1; if (evoStageOf(ap.lv) > o) evolved = RPG_MOBS[r.activePet].evoNames[evoStageOf(ap.lv) - 1]; }
      }
    });
    const petLine = await host.trainCompanion?.(b.trainee, nOk, dim);
    // Chia EXP theo kỹ năng đã trả lời đúng trong trận
    const parts = Object.entries(b.correct).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
    const tot = parts.reduce((a, [, n]) => a + n, 0);
    const gained = [];
    if (!tot || !exp) {
      await host.rewardBattle({ sk: 'voc', exp: 0, gold, logKind: 'games' });
    } else {
      // chia theo số câu đúng mỗi kỹ năng, phần dư cho kỹ năng trả lời đúng nhiều nhất
      const share = parts.map(([, n]) => Math.floor((exp * n) / tot));
      let left = exp - share.reduce((a, v) => a + v, 0);
      for (let i = 0; left > 0; i = (i + 1) % parts.length, left--) share[i]++;
      for (let i = 0; i < parts.length; i++) {
        const sk = parts[i][0];
        await host.rewardBattle({ sk, exp: share[i], gold: i === 0 ? gold : 0, logKind: i === 0 ? 'games' : null });
        if (share[i] > 0) gained.push(`${SKILLS[sk].em} ${SKILLS[sk].name} +${share[i]}`);
      }
    }
    wall = await host.getWallet();
    sfx.win(); shake(0.3); heroAct('Cheer', 1, true);
    b.done = caught ? 'caught' : 'win'; stopSpeech();
    b.msg = exp || gold ? `+${exp} EXP${gained.length ? ` (${gained.join(' · ')})` : ''} · +${gold} 🪙` : 'Hôm nay đã săn nhiều trận, trận này không thêm thưởng. Thẻ vẫn được tính ôn.';
    if (petLine) b.msg += '<br>🐾 ' + esc(petLine);
    if (drop.stones) b.msg += ` · +${drop.stones} 💠 Đá cường hoá`;
    if (gotItem) b.msg += ` · 🎁 <b style="color:${RARITY[gotItem.rar].color}">${esc(itemName(gotItem))} (${RARITY[gotItem.rar].name})</b>`;
    if (bagFull) b.msg += ' · Túi đầy, món rơi được đổi thành 2 💠';
    if (evolved) b.msg += ` · ✨ Linh thú tiến hoá thành ${esc(evolved)}!`;
    if (bossBonus) b.msg += ` · ${s.em || '👑'} Thưởng hạ boss hôm nay: +2 🔮 +3 💠`;
    if (isBoss(s.id)) host.celebrate({ em: s.em || '👑', title: `${caught ? 'THU PHỤC' : 'HẠ'} ${s.name.toUpperCase()}!`, head: mapOf(m.zoneId)?.name || s.name, sub: 'Boss sẽ quay lại sau 3 phút.' });
    feed(`<span class="s">[Trận]</span> Hạ ${esc(s.name)} · ${b.msg}`);
    if (evolved) host.celebrate({ em: '✨', title: 'TIẾN HOÁ LINH THÚ!', head: evolved, sub: 'Linh thú đồng hành đã đổi hình dáng mới!' });
    if (caught) makePet();
    await storyEvent('kill', { zone: m.zoneId, mob: s.id });
    await mapqEvent(m.zoneId, s.id);
    if (caught) await storyEvent('catch');
    hud();
    renderBattle();
  }

  // Nhiệm vụ của map: bước 1 hạ quái thường trong map, bước 2 hạ boss của map
  async function mapqEvent(zid, id) {
    const mp = mapOf(zid); if (!mp) return;
    let hit = null;
    rpg = await saveRpg((r) => {
      const q = mqOf(r, mp.id); if (!q.acc || q.step >= 2) return;
      const need = MAPQ_NEED[q.step];
      if (q.prog >= need || (q.step === 0 ? isBoss(id) : id !== mp.boss)) return;
      r.mq = { ...(r.mq || {}), [mp.id]: { ...q, prog: q.prog + 1 } }; hit = { prog: q.prog + 1, need };
    });
    if (!hit) return;
    feed(`<span class="s">[Nhiệm vụ]</span> ${MAP_NPC[mp.id].em} ${esc(MAP_NPC[mp.id].name)}: ${hit.prog}/${hit.need}${hit.prog >= hit.need ? ' · Quay lại báo cáo (dấu ? vàng)' : ''}`);
    updateMarks();
  }
  async function lose() {
    const b = battle; if (!b || b.done) return;
    b.done = 'lose'; stopSpeech();
    const sk = skOf(b.mode);
    const loss = 1 + Math.floor((b.m.lv || 1) / 6) + (b.spec.boss ? 1 : 0);
    let lost = 0;
    try { lost = (await host.loseBattle?.({ sk, exp: loss }))?.expLost || 0; } catch { lost = 0; }
    b.msg = `${lost ? `Mất ${lost} EXP ${SKILLS[sk].em} ${SKILLS[sk].name}. ` : ''}Bạn tỉnh lại ở Làng Khởi Nguyên với 40% máu, máu tự hồi khi không đánh nhau. Câu sai đã vào Ôn tập.`;
    feed(`<span class="s">[Trận]</span> Thua ${esc(b.spec.name)}${lost ? ` · −${lost} EXP ${SKILLS[sk].name}` : ''}`);
    hero.play('Idle');
    P.hp = Math.max(1, Math.round(P.maxHp * 0.4)); P.x = SPAWN.x; P.z = SPAWN.z; snapCam = true;
    hud(); renderBattle();
  }

  // ---------- NPC ----------
  // Dân làng: chọn đúng nghĩa câu hôm nay (hoặc nói lại câu) -> +5 vàng, +1 EXP Nghe, mỗi người 1 lần/ngày
  const talkDone = (id) => rpg.npcDay?.date === dstr() && (rpg.npcDay.done || []).includes(id);
  function talkTo(n, say) {
    const d = n.data;
    const others = shuffle(TALKERS.filter((t) => t.id !== n.id).map((t) => lineOf(t).vi)).slice(0, 2);
    const opts = shuffle([d.vi, ...others]);
    const done = talkDone(n.id);
    const head = `<div class="w3d-say"><b>${esc(d.name)}</b><div class="en">${esc(d.en)} <button class="say" data-say="${esc(d.en)}">🔊</button></div></div>`;
    openSheet(`${head}
      <div class="w3d-q"><div class="k">${done ? 'Hôm nay bạn đã nhận quà của người này. Vẫn có thể luyện lại:' : 'Câu này nghĩa là gì? Đúng thì nhận 5 🪙 và 1 EXP 🎧 Nghe.'}</div></div>
      <div class="w3d-opts one">${opts.map((o, k) => `<button data-t="${k}">${esc(o)}</button>`).join('')}</div>
      <div class="w3d-msg" id="tMsg"></div>
      <div class="w3d-row"><button class="w3d-btn" id="dClose">Tạm biệt</button>${SR ? '<button class="w3d-btn" id="tMic">🎙️ Nói lại câu</button>' : ''}</div>`);
    const win = async (how) => {
      if (talkDone(n.id)) { $('#tMsg').innerHTML = `✔ ${how}. Hôm nay đã nhận quà rồi.`; return; }
      rpg = await saveRpg((r) => { if (r.npcDay?.date !== dstr()) r.npcDay = { date: dstr(), done: [] }; r.npcDay.done.push(n.id); });
      await host.rewardBattle({ sk: 'lis', exp: 1, gold: 5, logKind: null });
      wall = await host.getWallet(); hud(); sfx.win();
      n.act.play('Cheer', { once: true, then: () => n.act.play(n.idle[0], { speed: n.idle[1] }) });
      $('#tMsg').innerHTML = `✔ ${how}. +5 🪙 · +1 EXP 🎧 Nghe`;
      storyEvent('talk');
      feed(`<span class="s">[Làng]</span> ${esc(d.name)}: “${esc(d.en)}” · +5 🪙`);
    };
    sheet.querySelectorAll('[data-t]').forEach((btn) => { btn.onclick = () => {
      const ok = opts[+btn.dataset.t] === d.vi;
      sheet.querySelectorAll('[data-t]').forEach((x) => { x.disabled = true; if (opts[+x.dataset.t] === d.vi) x.classList.add('ok'); });
      if (ok) { sfx.ok(); win('Chính xác'); } else { btn.classList.add('no'); sfx.bad(); $('#tMsg').innerHTML = `✘ Nghĩa đúng: <b>${esc(d.vi)}</b>. Mai nói chuyện lại nhé.`; }
    }; });
    $('#tMic')?.addEventListener('click', async () => {
      const btn = $('#tMic'); btn.disabled = true; btn.textContent = '👂 Đang nghe…';
      try {
        const r = await listen();
        if (dead) return;
        const hit = Math.max(0, ...(r.alts || []).map((a) => wordHit(norm(d.en), norm(a))));
        if (hit >= 0.7) win('Nói rõ ràng'); else { $('#tMsg').innerHTML = `Máy nghe được: “${esc(r.alts?.[0] || '')}”. Thử lại chậm hơn nhé.`; btn.disabled = false; btn.textContent = '🎙️ Thử lại'; }
      } catch { btn.disabled = false; btn.textContent = '🎙️ Thử lại'; }
    });
  }
  // Cổng Thời Không: danh sách 10 map, map k mở khi đạt Bậc k-1
  const hereId = () => curRealm || zoneAt(P.z).id;
  function travel(id) {
    const mp = id === 'village' ? null : mapOf(id);
    closeSheet();
    fx.ring(V3(P.x, 0, P.z), '#8f7bff', { size: 4, dur: 0.6 }); sfx.ult();
    if (!mp) { P.x = SPAWN.x; P.z = SPAWN.z; }
    else if (mp.entry) { [P.x, P.z] = mp.entry; }
    else { const R = realmOf(id); [P.x, P.z] = R.spawn; }
    P.vx = 0; P.vz = 0; snapCam = true; auto = null;
    later(() => { fx.ring(V3(P.x, 0, P.z), '#8f7bff', { size: 5, dur: 0.7 }); fx.rise(V3(P.x, 0.3, P.z), '#c9b8ff', 16, 0.9); }, 60);
    feed(`<span class="s">[Cổng]</span> ${mp ? `${mp.em} Đến ${esc(mp.name)} · ${esc(mp.culture)}` : '🏠 Về Làng Khởi Nguyên'}`);
  }
  function openPortal() {
    const here = hereId();
    const rows = MAPS.map((m) => {
      const lock = tierIdx < m.tier, on = here === m.id;
      return `<button class="w3d-item" data-go="${m.id}" ${lock || on ? 'disabled' : ''}><span>${m.em}</span><span class="g"><b>${m.n}. ${esc(m.name)}</b><small>${esc(m.culture)} · ${m.lv} · Boss: ${esc(specOf(m.boss).name)}</small></span><span class="p">${on ? 'Đang ở' : lock ? `🔒 Bậc ${m.tier}` : 'Đi'}</span></button>`;
    }).join('');
    openSheet(`<div class="w3d-say"><b>🌀 Cổng Thời Không</b><div class="en">Step through and choose a land. <button class="say" data-say="Step through and choose a land.">🔊</button></div><div class="vi">Mỗi bậc nhân vật mở thêm một vùng đất, mỗi vùng một nền văn hoá và một boss riêng. Bạn đang ở Bậc ${tierIdx} (${esc(tier.name)}).</div></div>
      <div class="w3d-list">${rows}</div><div class="w3d-row"><button class="w3d-btn" id="dClose">Đóng</button>${here !== 'village' ? '<button class="w3d-btn pri" id="dHome">🏠 Về làng</button>' : ''}</div>`);
    sheet.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => travel(b.dataset.go)));
    $('#dHome')?.addEventListener('click', () => travel('village'));
    $('#dClose').onclick = closeSheet;
  }
  // Bản đồ thế giới: bấm minimap mở ra toàn cảnh + danh sách vùng (gần đi bộ, xa qua cổng), chạm để dịch chuyển
  function teleportZone(zc) {
    closeSheet();
    const go = () => {
      P.x = pathX(zc); P.z = zc; P.vx = 0; P.vz = 0; snapCam = true; auto = null;
      fx.ring(V3(P.x, 0, P.z), '#6fd3ff', { size: 4, dur: 0.6 }); sfx.ult();
      later(() => fx.rise(V3(P.x, 0.3, P.z), '#bfeaff', 14, 0.8), 60);
      feed(`<span class="s">[Bản đồ]</span> 🧭 Dịch chuyển tới ${esc(zoneAt(zc).name)}.`);
    };
    if (curRealm) { travel('village'); later(go, 140); } else go();
  }
  function drawWorldMap(cv) {
    if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, zBot = 16, zTop = -104;
    const Z = (z) => H * (zBot - z) / (zBot - zTop), X = (x) => W / 2 + x * 2.0;
    g.clearRect(0, 0, W, H);
    for (const [c, a, b] of [['#7cbf5a', 16, -12], ['#5ea64a', -12, CASTLE_Z + 21], ['#4f937a', CASTLE_Z + 21, CASTLE_Z], ['#b49a6a', CASTLE_Z, TEMPLE_Z], ['#5a4f68', TEMPLE_Z, -104]]) { g.fillStyle = c; g.fillRect(0, Z(a), W, Z(b) - Z(a)); }
    g.fillStyle = '#5fb6d8'; g.fillRect(0, Z(-40) - 2, W, 4); // suối + cầu
    g.strokeStyle = 'rgba(255,246,214,.85)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
    for (let z = 14; z >= -103; z -= 2) { const x = X(pathX(z)); z === 14 ? g.moveTo(x, Z(z)) : g.lineTo(x, Z(z)); } g.stroke();
    g.fillStyle = '#e7dcc0'; g.fillRect(X(-9.5), Z(-0.5), 19 * 2, Z(-9.5) - Z(-0.5)); // quảng trường làng
    for (const n of npcs) { if (n.z < zTop || n.z > zBot) continue; g.fillStyle = '#fde047'; g.beginPath(); g.arc(X(n.x), Z(n.z), 3, 0, 7); g.fill(); }
    for (const m of mobs) if (m.alive && m.z >= zTop && m.z <= zBot) { g.fillStyle = m.spec.boss ? '#f97316' : '#ef4444'; g.beginPath(); g.arc(X(m.x), Z(m.z), m.spec.boss ? 4.4 : 2.6, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.font = 'bold 13px system-ui, sans-serif'; g.fillStyle = 'rgba(20,18,16,.82)';
    for (const [t, z] of [['🏠 Làng', 2], ['Đồng Cỏ · A1–A2', -26], ['Rừng Trúc · B1–B2', -51], ['Thành Cổ · B2–C1', -75], ['Đền Bóng Tối · C1–C2', -98]]) g.fillText(t, W / 2, Z(z));
    if (!curRealm) { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(X(P.x), Z(P.z), 5, 0, 7); g.fill(); g.stroke(); }
  }
  function openWorldMap() {
    if (battle) return;
    dialog = { kind: 'worldmap' };
    const hz = curRealm ? null : zoneAt(P.z).id, here = hereId();
    const near = [['village', '🏠', 'Làng Khởi Nguyên', 'Khu an toàn', SPAWN.z], ['meadow', '🌾', 'Đồng Cỏ', 'A1–A2', -26],
      ['mistforest', '🎍', 'Rừng Trúc Sương', 'B1–B2', -51], ['oldcastle', '🏯', 'Thành Cổ', 'B2–C1', -75], ['darktemple', '🕯️', 'Đền Bóng Tối', 'C1–C2', -98]];
    const nearRows = near.map(([id, em, nm, lv, zc]) => `<button class="w3d-item" data-tp="${zc}" ${hz === id ? 'disabled' : ''}><span>${em}</span><span class="g"><b>${esc(nm)}</b><small>${lv}</small></span><span class="p">${hz === id ? 'Đang ở' : 'Đi'}</span></button>`).join('');
    const farRows = MAPS.map((m) => { const lock = tierIdx < m.tier, on = here === m.id; return `<button class="w3d-item" data-go="${m.id}" ${lock || on ? 'disabled' : ''}><span>${m.em}</span><span class="g"><b>${m.n}. ${esc(m.name)}</b><small>${esc(m.culture)} · ${m.lv}</small></span><span class="p">${on ? 'Đang ở' : lock ? `🔒 Bậc ${m.tier}` : 'Đi'}</span></button>`; }).join('');
    openSheet(`<div class="w3d-say"><b>🗺️ Bản đồ thế giới</b><div class="vi">Toàn cảnh vùng đất nối liền phía bắc làng. Chạm một vùng để dịch chuyển tới đó.</div></div>
      <canvas class="w3d-worldmap" width="300" height="360"></canvas>
      <div class="w3d-maptab">🚶 Vùng gần · đi bộ nối liền</div><div class="w3d-list">${nearRows}</div>
      <div class="w3d-maptab">🌀 Vùng xa · qua Cổng Thời Không</div><div class="w3d-list">${farRows}</div>
      <div class="w3d-row"><button class="w3d-btn" id="dClose">Đóng</button></div>`);
    drawWorldMap(sheet.querySelector('.w3d-worldmap'));
    sheet.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => teleportZone(+b.dataset.tp)));
    sheet.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => travel(b.dataset.go)));
    $('#dClose').onclick = closeSheet;
  }
  // NPC nhiệm vụ của map: nhận (!), làm (? xám), báo cáo (? vàng); thưởng chỉ khi đã hạ đủ quái
  function openMapQ(n) {
    const mp = mapOf(n.data.map), N = MAP_NPC[mp.id], q = mqOf(rpg, mp.id), boss = specOf(mp.boss);
    const head = (l) => `<div class="w3d-say"><b>${N.em} ${esc(N.name)}</b><div class="en">${esc(l.en)} <button class="say" data-say="${esc(l.en)}" data-voice="npc:${esc(mp.id)}">🔊</button></div><div class="vi">${esc(l.vi)}</div></div>`;
    if (q.step >= 2) {
      openSheet(`${head({ en: 'Thank you, hero. This land is peaceful again.', vi: 'Cảm ơn anh hùng. Vùng đất này đã yên bình trở lại.' })}<div class="w3d-story rdy"><div class="k">✔ Đã xong 2 nhiệm vụ của ${mp.em} ${esc(mp.name)}</div></div><div class="w3d-row"><button class="w3d-btn" id="dClose">Tạm biệt</button></div>`);
      $('#dClose').onclick = closeSheet; return;
    }
    const need = MAPQ_NEED[q.step], ln = N.q[q.step], w = mapqReward(mp.n, q.step);
    const goal = q.step === 0 ? `Hạ ${need} quái thường ở ${mp.name}` : `Hạ boss ${boss.name}`;
    const ready = q.acc && q.prog >= need;
    openSheet(`${head(ln)}<div class="w3d-story ${ready ? 'rdy' : ''}"><div class="k">${ready ? '❓' : q.acc ? '⏳' : '❗'} Nhiệm vụ ${q.step + 1}/2 · ${mp.em} <b>${esc(mp.name)}</b> · ${esc(mp.culture)}</div>
      <div class="g">🎯 ${esc(goal)}${q.acc ? ` · <b>${Math.min(q.prog, need)}/${need}</b><span class="w3d-hpbar xp"><i style="width:${Math.min(100, (q.prog / need) * 100)}%"></i></span>` : ''}</div>
      <div class="g">🎁 ${rewardText(w)}</div>${tierIdx < mp.tier ? `<div class="g">⚠️ Vùng này dành cho Bậc ${mp.tier} trở lên, quái sẽ rất mạnh.</div>` : ''}</div>
      <div class="w3d-row"><button class="w3d-btn" id="dClose">Để sau</button>${!q.acc ? '<button class="w3d-btn pri" id="dAcc">❗ Nhận nhiệm vụ</button>' : ready ? '<button class="w3d-btn pri" id="dDone">🎁 Báo cáo và nhận thưởng</button>' : ''}</div>`);
    speak(ln.en, undefined, { key: 'npc:' + mp.id });
    $('#dClose').onclick = closeSheet;
    $('#dAcc')?.addEventListener('click', async () => {
      rpg = await saveRpg((r) => { r.mq = { ...(r.mq || {}), [mp.id]: { ...mqOf(r, mp.id), acc: true, prog: 0 } }; });
      sfx.ok(); feed(`<span class="s">[Nhiệm vụ]</span> ${N.em} ${esc(N.name)}: ${esc(goal)}`); updateMarks(); openMapQ(n);
    });
    $('#dDone')?.addEventListener('click', async () => {
      let ok = false;
      rpg = await saveRpg((r) => {
        const q2 = mqOf(r, mp.id); if (!q2.acc || q2.prog < MAPQ_NEED[q2.step]) return;
        ok = true; r.mq = { ...(r.mq || {}), [mp.id]: { step: q2.step + 1, acc: false, prog: 0 } };
        if (w.orbs) r.orbs = (r.orbs || 0) + w.orbs;
        if (w.stones) ensureGear(r).stones += w.stones;
      });
      if (!ok) return;
      if (w.gold) await host.rewardBattle({ sk: 'voc', exp: 0, gold: w.gold, logKind: null });
      wall = await host.getWallet(); sfx.win(); hud();
      n.act.play('Cheer', { once: true, then: () => n.act.play(n.idle[0], { speed: n.idle[1] }) });
      feed(`<span class="s">[Nhiệm vụ]</span> Xong: ${esc(goal)} · ${rewardText(w)}`);
      if (q.step === 1) host.celebrate({ em: mp.em, title: `GIẢI CỨU ${mp.name.toUpperCase()}!`, head: boss.name, sub: 'Bạn đã xong cả 2 nhiệm vụ của vùng đất này.' });
      updateMarks(); openMapQ(n);
    });
  }
  // Nhận thưởng chương: chỉ khi tiến độ đã đủ (người học đã làm xong việc của chương)
  async function claimStory(n) {
    const c = curChapter(rpg), st = storyOf(rpg);
    if (!c || st.prog < c.need) return;
    const w = c.reward;
    rpg = await saveRpg((r) => {
      const s2 = storyOf(r); if (STORY[s2.ch]?.id !== c.id || s2.prog < c.need) return;
      r.story = { ch: s2.ch + 1, prog: 0, done: [...s2.done, c.id] };
      if (w.orbs) r.orbs = (r.orbs || 0) + w.orbs;
      if (w.stones) ensureGear(r).stones += w.stones;
    });
    if (w.gold) await host.rewardBattle({ sk: 'voc', exp: 0, gold: w.gold, logKind: null });
    wall = await host.getWallet(); sfx.win(); hud();
    n.act.play('Cheer', { once: true, then: () => n.act.play(n.idle[0], { speed: n.idle[1] }) });
    feed(`<span class="s">[Cốt truyện]</span> Xong ${c.em} ${esc(c.title)} · ${rewardText(w)}`);
    const nx = curChapter(rpg);
    updateMarks();
    if (!nx) host.celebrate({ em: '🐍', title: 'HOÀN THÀNH CỐT TRUYỆN!', head: 'Người Giữ Lời', sub: 'Bạn đã đi hết 9 chương của Thế giới 3D.' });
    openNpc(n);
  }
  async function openNpc(n) {
    auto = null;
    n.act.play('Interact', { once: true, then: () => n.act.play(n.idle[0], { speed: n.idle[1] }) });
    const d = n.data;
    dialog = { kind: 'npc', n };
    if (d.role === 'portal') { openPortal(); return; }
    if (d.role === 'mapq') { openMapQ(n); return; }
    const say = `<div class="w3d-say"><b>${esc(d.name)}</b><div class="en">${esc(d.en || '')} <button class="say" data-say="${esc(d.en || '')}">🔊</button></div><div class="vi">${esc(d.vi || '')}</div></div>`;
    if (d.role === 'shop') {
      const items = SHOP3D.map((it) => `<button class="w3d-item" data-buy="${it.id}" ${(wall.gold || 0) < it.price ? 'disabled' : ''}><span>${it.em}</span><span class="g"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></span><span class="p">${it.price} 🪙</span></button>`).join('');
      openSheet(`<div class="w3d-shophdr">🛒 Cửa hàng Thương nhân</div>${say}<div class="w3d-list">${items}</div><div class="w3d-row"><button class="w3d-btn" id="dClose">Đóng</button></div>`);
      sheet.querySelectorAll('[data-buy]').forEach((btn) => btn.addEventListener('click', async () => {
        const it = SHOP3D.find((x) => x.id === btn.dataset.buy);
        if (!(await host.spendGold(it.price))) return feed('<span class="s">[Cửa hàng]</span> Chưa đủ vàng.');
        if (it.orbs) rpg = await saveRpg((r) => { r.orbs = (r.orbs || 0) + it.orbs; });
        if (it.heal) P.hp = P.maxHp;
        if (it.stones) rpg = await saveRpg((r) => { ensureGear(r).stones += it.stones; });
        if (it.bag) rpg = await saveRpg((r) => { const bg = bagOf(r); bg[it.bag] = (bg[it.bag] || 0) + 1; });
        wall = await host.getWallet(); sfx.ok(); hud();
        feed(`<span class="s">[Cửa hàng]</span> Đã mua ${esc(it.name)}.`);
        openNpc(n);
      }));
    } else if (d.role === 'forge') {
      const g = rpg.gear;
      const rows = Object.keys(SLOTS).map((sl) => { const it = itemOf(g, g.eq[sl]); return it ? itemRow(it, 'up') : ''; }).join('');
      openSheet(`<div class="w3d-shophdr forge">⚒️ Lò rèn</div>${say}<p class="w3d-p">Cường hoá đồ đang mặc bằng vàng và 💠 Đá cường hoá. Mỗi lần rèn phải trả lời đúng vài câu ôn từ; từ +5 có thể thất bại nhưng không mất đồ. Bạn có <b>${g.stones || 0} 💠</b>.</p>
        <div class="w3d-list">${rows || '<p class="w3d-p">Chưa mặc trang bị nào.</p>'}</div>
        <div class="w3d-row"><button class="w3d-btn" id="dClose">Để sau</button><button class="w3d-btn" id="dBag">🎒 Mở túi đồ</button></div>`);
      sheet.querySelectorAll('[data-up]').forEach((b2) => b2.addEventListener('click', () => openUpgrade(b2.dataset.up, n)));
      $('#dBag').onclick = () => openMenu('bag');
    } else if (d.role === 'talk') {
      talkTo(n, say);
    } else {
      const q = await queueInfo().catch(() => ({ due: [], fresh: [] }));
      dueN = q.due.length + q.fresh.length;
      const c = curChapter(rpg), st = storyOf(rpg), ready = c && st.prog >= c.need;
      if (c && rpg.story?.seen !== st.ch) { rpg = await saveRpg((r) => { r.story = { ...storyOf(r), seen: storyOf(r).ch }; }); updateMarks(); }
      const story = c ? `<div class="w3d-story ${ready ? 'rdy' : ''}"><div class="k">📜 Chương ${st.ch + 1}/${STORY.length} · ${c.em} <b>${esc(c.title)}</b></div>
          <div class="en">${esc(c.en)} <button class="say" data-say="${esc(c.en)}">🔊</button></div><div class="vi">${esc(c.vi)}</div>
          <div class="g">🎯 ${esc(c.goal)} · <b>${Math.min(st.prog, c.need)}/${c.need}</b><span class="w3d-hpbar xp"><i style="width:${Math.min(100, (st.prog / c.need) * 100)}%"></i></span></div>
          <div class="g">🎁 ${rewardText(c.reward)}</div>
          ${ready ? '<button class="w3d-btn pri" id="dStory">🎁 Báo cáo và nhận thưởng</button>' : ''}</div>`
        : `<div class="w3d-story rdy"><div class="k">📜 Đã xong cả ${STORY.length} chương</div><div class="vi">Cháu đã hạ Xà Vương Ba Đầu. Cả làng gọi cháu là <b>Người Giữ Lời</b>. Cổng Thời Không sẽ đưa cháu tới những vùng đất xa hơn.</div></div>`;
      openSheet(`${say}${story}<div class="w3d-list">
          <div class="w3d-item"><span>🗂️</span><span class="g"><b>Ôn ${dueN} thẻ hôm nay</b><small>${q.due.length} thẻ đến hạn · ${q.fresh.length} thẻ mới. Đánh quái cũng ôn các thẻ này.</small></span></div>
          <div class="w3d-item"><span>⚔️</span><span class="g"><b>Trận có thưởng ${Math.min(today(), RPG_DAILY_FULL_BATTLES)}/${RPG_DAILY_FULL_BATTLES}</b><small>Đồng Cỏ A1–A2 · qua cầu là Rừng Trúc Sương B1–B2 · qua tường thành là Thành Cổ B2–C1 · cổng đá phía bắc là Đền Bóng Tối C1–C2. Mỗi bậc mở thêm một vùng đất qua 🌀 Cổng Thời Không cạnh làng.</small></span></div>
        </div>
        <div class="w3d-row"><button class="w3d-btn" id="dClose">Khám phá tiếp</button>${dueN ? '<button class="w3d-btn pri" id="dReview">🗂️ Đi ôn thẻ</button>' : ''}</div>`);
      $('#dReview')?.addEventListener('click', () => host.goTab('review'));
      $('#dStory')?.addEventListener('click', () => claimStory(n));
      if (c) { speak(c.en); hud(); $('#dClose')?.addEventListener('click', closeSheet); return; }
      hud();
    }
    $('#dClose')?.addEventListener('click', closeSheet);
    speak(d.en || '', undefined, { key: 'npc:elder', gender: 'm' });
  }

  // ---------- Menu dưới ----------
  // ---------- Trang bị ----------
  const SHOP3D = [...RPG_SHOP, { id: 'stone2', em: '💠', name: 'Đá cường hoá (x2)', desc: 'Dùng ở Thợ rèn để nâng cấp trang bị.', price: 40, stones: 2 },
    ...Object.entries(CONSUMABLES).map(([k, c]) => ({ id: `c-${k}`, em: c.em, name: c.name, desc: c.desc, price: c.price, bag: k }))];
  const statLine = (it) => { const t = itemStats(it); return [t.atk && `Công +${t.atk}`, t.def && `Thủ +${t.def}`, t.hp && `Máu +${t.hp}`, t.crit && `Chí mạng ${Math.round(t.crit * 100)}%`].filter(Boolean).join(' · '); };
  function itemRow(it, act) {
    const r = RARITY[it.rar], eq = isEquipped(rpg.gear, it.uid);
    const extra = act === 'up' ? (it.plus >= MAX_PLUS ? '<span class="p">Tối đa</span>' : `<span class="p">${upgradeCost(it).gold} 🪙</span>`) : eq ? '<span class="p">Đang mặc</span>' : '';
    return `<button class="w3d-item gear" data-${act}="${it.uid}" style="border-left:3px solid ${r.color}"><span>${BASES[it.base].em}</span><span class="g"><b style="color:${r.color}">${esc(itemName(it))}</b><small>${r.name} · ${SLOTS[BASES[it.base].slot].name} · ${statLine(it)}</small></span>${extra}</button>`;
  }
  function openItem(uid) {
    const g = rpg.gear, it = itemOf(g, uid); if (!it) return openMenu('bag');
    const r = RARITY[it.rar], b = BASES[it.base], eq = isEquipped(g, uid), c = upgradeCost(it);
    openSheet(`<div class="w3d-res"><span class="w3d-big" style="background:${r.bg};color:${r.color}">${b.em}</span><div><div class="t" style="color:${r.color}">${esc(itemName(it))}</div><div class="m">${r.name} · ${SLOTS[b.slot].name}${b.two ? ' · cầm hai tay' : ''}<br>${statLine(it)}${b.slot === 'weapon' ? `<br><b>${STYLE[styleOfBase(b)].em} ${STYLE[styleOfBase(b)].name}:</b> ${STYLE[styleOfBase(b)].desc}` : ''}</div></div></div>
      <p class="w3d-p">${it.plus >= MAX_PLUS ? 'Đã cường hoá tối đa.' : `Cường hoá lên +${it.plus + 1}: ${c.gold} 🪙, ${c.stones} 💠, trả lời đúng ${c.qs} câu, tỉ lệ thành công ${Math.round(c.rate * 100)}%.`} Phân giải được ${salvageValue(it)} 💠.</p>
      <div class="w3d-row"><button class="w3d-btn" id="iBack">← Túi</button>${eq ? '' : '<button class="w3d-btn" id="iSalv">Phân giải</button>'}<button class="w3d-btn" id="iEq">${eq ? 'Tháo ra' : 'Trang bị'}</button>${it.plus < MAX_PLUS ? '<button class="w3d-btn pri" id="iUp">⚒️ Cường hoá</button>' : ''}</div>`);
    $('#iBack').onclick = () => openMenu('bag');
    $('#iEq').onclick = async () => { rpg = await saveRpg((r2) => { const g2 = ensureGear(r2); if (isEquipped(g2, uid)) unequip(g2, BASES[itemOf(g2, uid).base].slot); else equip(g2, uid); }); gearChanged(); sfx.ok(); openItem(uid); };
    $('#iSalv')?.addEventListener('click', async () => { const v = salvageValue(it); rpg = await saveRpg((r2) => { const g2 = ensureGear(r2); g2.items = g2.items.filter((x) => x.uid !== uid); g2.stones += v; }); feed(`<span class="s">[Túi]</span> Phân giải ${esc(itemName(it))}, nhận ${v} 💠.`); openMenu('bag'); });
    $('#iUp')?.addEventListener('click', () => openUpgrade(uid));
  }
  // Cường hoá: kiểm tra đủ vàng/đá, trả lời đúng đủ câu rồi mới trừ phí và tung tỉ lệ
  async function openUpgrade(uid, npc = null) {
    const it = itemOf(rpg.gear, uid); if (!it || it.plus >= MAX_PLUS) return;
    const c = upgradeCost(it);
    wall = await host.getWallet();
    const back = () => (npc ? openNpc(npc) : openItem(uid));
    if ((wall.gold || 0) < c.gold || (rpg.gear.stones || 0) < c.stones) {
      openSheet(`<p class="w3d-p">Cần ${c.gold} 🪙 và ${c.stones} 💠 để rèn ${esc(itemName(it))} lên +${it.plus + 1}. Bạn đang có ${wall.gold || 0} 🪙, ${rpg.gear.stones || 0} 💠. Săn quái để nhặt đá, hoặc mua ở Thương nhân.</p><div class="w3d-row"><button class="w3d-btn pri" id="uBack">Quay lại</button></div>`);
      $('#uBack').onclick = back; return;
    }
    cards = await host.getCards();
    if (cards.length < 4) { feed('<span class="s">[Lò rèn]</span> Cần ít nhất 4 thẻ để trả lời câu hỏi rèn.'); return; }
    let done = 0;
    const ask = (msg = '') => {
      const q = buildQ('vocab'); if (!q) return;
      openSheet(`<div class="w3d-brow"><span>⚒️ <b>${esc(itemName(it))}</b> → +${it.plus + 1}</span><span class="combo">${done}/${c.qs} câu</span></div>
        <div class="w3d-q">${q.head}</div>
        <div class="w3d-opts">${q.opts.map((o, k) => `<button data-k="${k}">${q.label(o)}</button>`).join('')}</div>
        <div class="w3d-msg">${msg || `Trả lời đúng ${c.qs} câu để nung lửa. Sai một câu thì dừng, không mất vàng hay đá.`}</div>
        <div class="w3d-row"><button class="w3d-btn" id="uBack">Thôi</button></div>`);
      $('#uBack').onclick = back;
      sheet.querySelectorAll('[data-k]').forEach((btn) => { btn.onclick = async () => {
        const o = q.opts[+btn.dataset.k];
        if (q.kind !== 'listen') speak(q.c.front);
        if (o !== q.c) {
          sfx.bad(); host.onWrongCard(q.c);
          openSheet(`<p class="w3d-p">✘ Đáp án: <b>${esc(q.c.front)}</b> = ${esc(q.c.back)}. Thẻ này đã về Ôn tập. Lửa lò tắt, chưa trừ vàng hay đá, thử lại khi sẵn sàng.</p><div class="w3d-row"><button class="w3d-btn" id="uBack">Quay lại</button><button class="w3d-btn pri" id="uRe">Thử lại</button></div>`);
          $('#uBack').onclick = back; $('#uRe').onclick = () => openUpgrade(uid, npc); return;
        }
        sfx.ok(); done++;
        if (done < c.qs) return ask(`✔ <b>${esc(q.c.front)}</b> = ${esc(q.c.back)}`);
        if (!(await host.spendGold(c.gold))) return feed('<span class="s">[Lò rèn]</span> Chưa đủ vàng.');
        const ok = Math.random() < c.rate;
        rpg = await saveRpg((r2) => { const g2 = ensureGear(r2); g2.stones -= c.stones; if (ok) itemOf(g2, uid).plus += 1; });
        wall = await host.getWallet(); gearChanged();
        const now = itemOf(rpg.gear, uid);
        if (ok) { sfx.win(); shake(0.25); heroAct('Cheer', 1.2); storyEvent('forge'); }
        else sfx.bad();
        openSheet(`<div class="w3d-res"><span class="w3d-big" style="background:${RARITY[now.rar].bg};color:${RARITY[now.rar].color}">${BASES[now.base].em}</span><div><div class="t">${ok ? `✨ Thành công! ${esc(itemName(now))}` : '💨 Rèn thất bại'}</div><div class="m">${ok ? statLine(now) : `Đồ vẫn giữ +${now.plus}. Đã dùng ${c.gold} 🪙 và ${c.stones} 💠.`}</div></div></div>
          <div class="w3d-row"><button class="w3d-btn" id="uBack">Xong</button>${now.plus < MAX_PLUS ? '<button class="w3d-btn pri" id="uRe">Rèn tiếp</button>' : ''}</div>`);
        feed(`<span class="s">[Lò rèn]</span> ${ok ? `Cường hoá thành công ${esc(itemName(now))}` : `Rèn ${esc(itemName(now))} thất bại`}.`);
        $('#uBack').onclick = back; $('#uRe')?.addEventListener('click', () => openUpgrade(uid, npc));
      }; });
    };
    ask();
  }

  // ---------- Túi đồ dạng lưới: Trang bị · Vật phẩm · Nguyên liệu · Chế tạo ----------
  let bagTab = 'gear';
  const BAG_TABS = { gear: '🛡️ Trang bị', items: '🎒 Vật phẩm', mats: '🧺 Nguyên liệu', craft: '⚒️ Chế tạo' };
  function openBag(tab = 'gear', msg = '') {
    bagTab = tab; dialog = { kind: 'bag' };
    const g = rpg.gear, A = advOf(rpg), bag = bagOf(rpg), T = GT();
    const wallet = `<div class="w3d-wallet"><span>🪙 <b>${(wall.gold || 0).toLocaleString('vi-VN')}</b></span><span>💎 <b>${wall.gems || 0}</b></span><span>🔮 <b>${rpg.orbs || 0}</b></span><span>💠 <b>${g.stones || 0}</b></span></div>`;
    const tabs = `<div class="w3d-tabs">${Object.entries(BAG_TABS).map(([k, v]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${v}</button>`).join('')}</div>`;
    const cell = (inner, attrs = '', cls = '') => `<button class="w3d-cell ${cls}" ${attrs}>${inner}</button>`;
    const pad = (arr, n) => arr.concat(Array.from({ length: Math.max(0, n - arr.length) }, () => '<span class="w3d-cell empty"></span>')).join('');
    let body = '';
    if (tab === 'gear') {
      const slot = (sl) => { const d = SLOTS[sl], it = itemOf(g, g.eq[sl]); return `<button class="w3d-doll-s s-${sl}" ${it ? `data-it="${it.uid}"` : 'disabled'} style="${it ? `--rc:${RARITY[it.rar].color};--rb:${RARITY[it.rar].bg}` : ''}"><span>${it ? BASES[it.base].em : d.em}</span>${it?.plus ? `<sup>+${it.plus}</sup>` : ''}<small>${it ? esc(itemName(it)) : d.name}</small></button>`; };
      const order = [...g.items].sort((x, y) => (isEquipped(g, y.uid) - isEquipped(g, x.uid)) || (y.rar - x.rar) || (y.plus - x.plus));
      body = `<div class="w3d-doll"><div class="w3d-doll-l">${slot('weapon')}${slot('off')}</div>
          <div class="w3d-doll-hero"><canvas class="w3d-doll-cv" width="240" height="320" title="Vuốt để xoay, chạm để vung vũ khí"></canvas><div class="nm">${esc(tier.name)}</div><small>↻ vuốt để xoay</small></div>
          <div class="w3d-doll-l">${slot('charm')}<div class="w3d-doll-st"><span>⚔️ ${T.atk}</span><span>🛡️ ${T.def}</span><span>❤️ ${T.hp}</span><span>⚡ ${Math.round(T.crit * 100)}%</span></div></div></div>
        <div class="w3d-grid-h">Hành trang ${g.items.length}/${BAG_MAX}</div>
        <div class="w3d-grid">${pad(order.map((it) => cell(`<span>${BASES[it.base].em}</span>${it.plus ? `<sup>+${it.plus}</sup>` : ''}${isEquipped(g, it.uid) ? '<i class="eq">E</i>' : ''}`, `data-it="${it.uid}" style="--rc:${RARITY[it.rar].color};--rb:${RARITY[it.rar].bg}" title="${esc(itemName(it))}"`, 'r')), BAG_MAX)}</div>`;
    } else if (tab === 'items') {
      const ids = Object.keys(CONSUMABLES).filter((k) => (bag[k] || 0) > 0);
      body = `<div class="w3d-grid">${pad([
        cell(`<span>🔮</span><b>${rpg.orbs || 0}</b>`, 'data-info="orb"'),
        ...ids.map((k) => cell(`<span>${CONSUMABLES[k].em}</span><b>${bag[k]}</b>${sb.on(k) ? '<i class="eq">✓</i>' : ''}`, `data-use="${k}" title="${CONSUMABLES[k].name}"`)),
      ], 20)}</div>
        <div class="w3d-ihelp">${ids.length ? 'Chạm một vật phẩm để dùng.' : 'Chưa có vật phẩm. Chế ở thẻ ⚒️ Chế tạo hoặc mua ở Thương nhân.'}</div>
        <div class="w3d-list">${Object.entries(CONSUMABLES).map(([k, c]) => `<div class="w3d-item"><span>${c.em}</span><span class="g"><b>${c.name} <i class="en">${c.en}</i> · có ${bag[k] || 0}</b><small>${c.desc}</small></span>${bag[k] ? `<button class="w3d-btn pri" data-use="${k}">Dùng</button>` : ''}</div>`).join('')}</div>`;
    } else if (tab === 'mats') {
      body = `<div class="w3d-grid">${pad(Object.entries(MATS).map(([k, m]) => cell(`<span>${m.em}</span><b>${A.mats[k] || 0}</b>`, `data-say="${m.en}" title="${m.name} · ${m.en}"`, (A.mats[k] || 0) ? '' : 'dim')), 10)}</div>
        <div class="w3d-list">${Object.entries(MATS).map(([k, m]) => `<div class="w3d-item"><span>${m.em}</span><span class="g"><b>${m.name} <i class="en">${m.en}</i> <button class="say" data-say="${m.en}">🔊</button></b><small>${{ wood: 'Chặt cây 🪓 khắp đại thế giới, hoặc nhặt khúc gỗ.', rope: 'Nhặt ở Đồng Cỏ và Rừng Trúc Sương.', stone: 'Đập đá ⛏️. Dùng để xây, ném vào quái trong trận.', crystal: 'Đào khối pha lê ở Thành Cổ, Đền Bóng Tối và phương bắc.', herb: 'Hái bụi cỏ thuốc 🌿. Dùng để chế thuốc.' }[k] || ''}</small></span><b class="n">${A.mats[k] || 0}</b></div>`).join('')}</div>
        <p class="w3d-p">Đã chế tạo: ${Object.entries(RECIPES).filter(([k2]) => A.built[k2]).map(([, r2]) => `${r2.em} ${r2.name}`).join(', ') || 'chưa có'}. Bấm 🧱 trên màn hình để xây khối bằng nguyên liệu.</p>`;
    } else {
      body = `<div class="w3d-list">${Object.entries(CONSUMABLES).map(([k, c]) => {
        const ok = Object.entries(c.need).every(([m, q]) => (A.mats[m] || 0) >= q);
        return `<div class="w3d-item w3d-recipe"><span>${c.em}</span><span class="g"><b>${c.name} <i class="en">${c.en}</i></b><small>${Object.entries(c.need).map(([m, q]) => `<em class="${(A.mats[m] || 0) >= q ? 'ok' : 'no'}">${MATS[m].em}${A.mats[m] || 0}/${q}</em>`).join(' ')} · ${c.desc}</small></span><button class="w3d-btn ${ok ? 'pri' : ''}" data-craft="${k}" ${ok ? '' : 'disabled'}>Chế</button></div>`;
      }).join('')}</div><p class="w3d-p">Mỗi lần chế cần trả lời đúng một câu từ vựng. Sai không mất nguyên liệu.</p>`;
    }
    openSheet(`${wallet}${tabs}${msg ? `<div class="w3d-msg">${msg}</div>` : ''}<div class="w3d-bagb">${body}</div><div class="w3d-row"><button class="w3d-btn pri" id="dClose">Đóng</button></div>`, 'bag');
    const dcv = sheet.querySelector('.w3d-doll-cv'); if (dcv) dollMount(dcv);
    sheet.querySelectorAll('[data-tab]').forEach((b2) => b2.addEventListener('click', () => { sfx.tap(); openBag(b2.dataset.tab); }));
    sheet.querySelectorAll('[data-it]').forEach((b2) => b2.addEventListener('click', () => openItem(b2.dataset.it)));
    sheet.querySelector('[data-info="orb"]')?.addEventListener('click', () => openBag('items', '🔮 Linh Cầu: ném khi quái yếu máu để thu phục Linh thú.'));
    sheet.querySelectorAll('[data-use]').forEach((b2) => b2.addEventListener('click', async () => {
      const k = b2.dataset.use, r = await sb.use(k);
      hud(); openBag('items', r === true ? `${CONSUMABLES[k].em} Đã dùng ${CONSUMABLES[k].name}.` : r || '');
    }));
    sheet.querySelectorAll('[data-craft]').forEach((b2) => b2.addEventListener('click', async () => {
      const k = b2.dataset.craft, why = await sb.craft(k);
      if (!why) { heroAct('Use_Item', 1.2); fx.rise(V3(P.x, 0.3, P.z), '#ffe08a', 14, 0.8); sfx.win(); }
      openBag('craft', why || `✨ Chế xong ${CONSUMABLES[k].em} ${CONSUMABLES[k].name}. Mở thẻ 🎒 Vật phẩm để dùng.`);
    }));
    $('#dClose')?.addEventListener('click', closeSheet);
  }

  async function openMenu(kind) {
    if (battle) return;
    dialog = { kind };
    if (kind === 'hero') {
      const st = rank().st || {};
      const rows = STATS.map((k) => `<div class="w3d-stat"><span>${SKILLS[k].em} ${SKILLS[k].name}</span><span class="bar"><i style="width:${Math.min(100, st[k] || 0)}%;background:${SKILLS[k].color}"></i></span><b>${Math.floor(st[k] || 0)}</b></div>`).join('');
      openSheet(`<div class="w3d-res"><img src="${art.src}" alt="" width="72" height="72" style="object-fit:contain"><div><div class="t">${esc(tier.name)}</div><div class="m">Bậc ${tierIdx} · Band ${tier.band} · Vũ khí +${rpg.weaponLv || 0} · HP ${Math.round(P.hp)}/${P.maxHp}</div></div></div>
        <div class="w3d-stats">${rows}</div>
        <p class="w3d-p">Đánh quái bằng 📖 Đọc, 🎧 Nghe, ✍️ Viết, 🗣️ Nói. Sai thì mất máu, hết máu là thua và mất một ít EXP. Thắng thì cộng một ít EXP và chỉ số đúng kỹ năng đã dùng, nên mỗi ngày đánh vài trận để cày dần. Đủ 100 cả 7 chỉ số thì thi lên bậc trong app. Lên bậc thì nhân vật 3D đổi trang phục giống tranh.</p>
        <div class="w3d-row"><button class="w3d-btn pri" id="dClose">Đóng</button></div>`);
    } else if (kind === 'bag') {
      wall = await host.getWallet();
      openBag(bagTab);
      return;
    } else if (kind === 'pets') {
      const companion = await host.companionMenu?.() || '';
      const pets = Object.values(rpg.pets || {});
      const list = pets.length ? pets.map((p) => `<button class="w3d-item ${rpg.activePet === p.id ? 'on' : ''}" data-pet="${p.id}"><img src="${mobPreviewURL(p.id, evoStageOf(p.lv || 1))}" alt="" width="44" height="44"><span class="g"><b>${esc(RPG_MOBS[p.id]?.evoNames?.[evoStageOf(p.lv || 1) - 1] || p.id)}</b><small>Cấp ${p.lv} · ${rpg.activePet === p.id ? 'đang đi theo' : 'chạm để cho đi theo'}</small></span></button>`).join('') : '<p class="w3d-p">Chưa thu phục quái. Đánh quái yếu máu rồi ném 🔮 Linh Cầu để thu phục.</p>';
      openSheet(`${companion}<p class="w3d-p">Thú Hôm nay nhận EXP khi thắng có câu đúng. Thú thu phục bên dưới hỗ trợ chiến đấu và lên cấp riêng.</p><div class="w3d-list">${list}</div><div class="w3d-row"><button class="w3d-btn pri" id="dClose">Đóng</button></div>`);
      sheet.querySelector('[data-companion]')?.addEventListener('change', e => host.chooseCompanion?.(Number(e.target.value)));
      sheet.querySelectorAll('[data-pet]').forEach((b) => b.addEventListener('click', async () => { rpg = await saveRpg((r) => { r.activePet = b.dataset.pet; }); makePet(); openMenu('pets'); }));
    } else if (kind === 'pilot') {
      // v3.18.0: chọn Lữ khách, mở khoá theo cấp bậc IELTS
      const owned = rpg.pilots || [], cur = rpg.pilot || 'sola';
      const list = PILOTS.map((p) => {
        const open = pilotOpen(p, tierIdx, owned), T = TIERS[p.tier] || TIERS[0], kit = kitOf(p.id);
        return `<button class="w3d-pil ${p.id === cur ? 'on' : ''} ${open ? '' : 'lock'}" data-pil="${p.id}" ${open ? '' : 'disabled'} style="--c:${kit.color}">
          <img src="./assets/sg/pilots/${p.id}.webp" alt="" width="56" height="56" loading="lazy">
          <span class="g"><b>${esc(p.name)}</b> <small>${esc(p.title)}</small>
          <span class="sk">${kit.kit.map((x, i) => `<i style="${skillIconStyle(p.id, i)}" title="${x.key} · ${esc(x.name)}"></i>`).join('')}</span>
          <small class="st">${p.id === cur ? '✔ Đang đồng hành' : open ? 'Chạm để chọn' : `🔒 Mở ở bậc ${esc(T.name)} (Band ${T.band})`}</small></span></button>`;
      }).join('');
      openSheet(`<p class="w3d-p">Học lên bậc IELTS mới là mở thêm Lữ khách. Mỗi Lữ khách có 4 chiêu Q W E R riêng của Starglade, dùng khi bật 🎮 Chơi giải trí.</p><div class="w3d-list">${list}</div><div class="w3d-row"><button class="w3d-btn pri" id="dClose">Đóng</button></div>`);
      sheet.querySelectorAll('[data-pil]').forEach((b) => b.addEventListener('click', async () => {
        const id = b.dataset.pil; if (id === cur) return;
        rpg = await saveRpg((r) => { r.pilot = id; });
        feed(`<span class="s">[Lữ khách]</span> ${esc(pilotById(id).name)} lên đường cùng bạn! Đang đổi nhân vật…`);
        if (host.reopen) { closeSheet(); later(() => host.reopen(), 350); } else openMenu('pilot');
      }));
    } else if (kind === 'set') {
      const opt = (k, v, t) => `<button class="w3c ${S[k] === v ? 'on' : ''}" data-set="${k}" data-v="${v}">${t}</button>`;
      openSheet(`<div class="w3d-setrow w3d-setmode"><span>🎮 Kiểu chơi<small>${S.relax ? 'Giải trí: chỉ câu từ vựng chạm nhanh, bẫy chậm hơn' : 'Học đủ Đọc, Nghe, Viết, Nói trong trận'}</small></span><span>${opt('relax', false, '📚 Học 4 kỹ năng')}${opt('relax', true, '🎮 Chơi giải trí')}</span></div>
        <div class="w3d-setrow"><span>🧭 Lữ khách<small>${esc(pilotById(rpg.pilot || 'sola').name)}: ${esc(pilotById(rpg.pilot || 'sola').title)}${S.relax ? ' · chiêu Q W E R dùng khi chơi giải trí' : ''}</small></span><span><button class="w3c" id="dPilot">Đổi Lữ khách</button></span></div>
        <div class="w3d-setrow"><span>Chất lượng đồ hoạ</span><span>${opt('quality', 'high', 'Cao')}${opt('quality', 'low', 'Tiết kiệm pin')}</span></div>
        <div class="w3d-setrow"><span>Rung màn hình</span><span>${opt('shake', true, 'Bật')}${opt('shake', false, 'Tắt')}</span></div>
        <div class="w3d-setrow"><span>Âm thanh</span><span>${opt('sound', true, 'Bật')}${opt('sound', false, 'Tắt')}</span></div>
        <div class="w3d-setrow"><span>Ánh sáng</span><span>${opt('clock', 'real', 'Theo giờ thật')}${opt('clock', 'day', 'Luôn ban ngày')}</span></div>
        <p class="w3d-p">Đổi chất lượng sẽ áp dụng khi mở lại thế giới.</p>
        <details class="w3d-about"><summary>ℹ️ Tác giả ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}</summary>${aboutHtml()}</details>
        <div class="w3d-row"><button class="w3d-btn pri" id="dClose">Đóng</button></div>`);
      $('#dPilot')?.addEventListener('click', () => openMenu('pilot'));
      sheet.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', async () => {
        const k = b.dataset.set; let v = b.dataset.v; if (v === 'true') v = true; if (v === 'false') v = false;
        S[k] = v; await setMeta('w3d', S); fieldSkills(); openMenu('set');
      }));
    }
    $('#dClose')?.addEventListener('click', closeSheet);
  }

  // ---------- Vòng lặp ----------
  const focus = new THREE.Vector3(P.x, 0, P.z), goal = new THREE.Vector3();
  let snapCam = true, zoom = 1, last = performance.now(), running = true, raf = 0;
  let frameAvg = 16, lastZone = '', mapT = 0, lastWeather = '';
  // chỉ khi chạy thử ở máy (localhost): dịch chuyển, đổi thời tiết để kiểm tra
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__w3d = { P, tp: (x, z) => { P.x = x; P.z = z; snapCam = true; }, weather: (w) => weather.set(w), hl: () => import('./w3d/scenery.js').then((m) => m.highlands()) };
  // Thời tiết theo vùng (v3.13.0): Rừng Sương hay có sương, Đền Bóng Tối hay giông, đỉnh núi gió và tuyết
  const weather = makeWeather(scene, { quality: S.quality });
  const RBIAS = { desert: 'desert', fjord: 'snow', jungle: 'jungle', skypalace: 'peak', fireland: 'dark', marble: 'default' };
  function weatherBias() {
    if (curRealm) return RBIAS[curRealm] || 'default';
    if (heightAt(P.x, P.z) > 7) return 'peak';
    const id = zoneAt(P.z).id;
    return id === 'mistforest' ? 'mist' : id === 'darktemple' ? 'dark' : 'default';
  }
  const v3 = new THREE.Vector3(), qTilt = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  let frameDt = 0, heroDead = false;
  function heroAct(name, speed = 1, hold = false) { hero.play(name, { once: true, speed, hold, then: hold ? null : () => hero.play('Idle') }); }
  const cA = new THREE.Color(), cB = new THREE.Color();

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = Math.min(60, Math.max(38, (2 * Math.atan(Math.tan((13 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI));
    camera.updateProjectionMatrix();
  }
  resize();
  const onResize = () => resize();
  window.addEventListener('resize', onResize);
  const onVis = () => { if (!document.hidden) last = performance.now(); };
  document.addEventListener('visibilitychange', onVis);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; });
  cv.addEventListener('webglcontextrestored', () => { running = true; last = performance.now(); });

  function lighting(fz) {
    const now = new Date();
    const h = S.clock === 'day' ? 12 : now.getHours() + now.getMinutes() / 60;
    const { a, b, t } = palAt(h);
    const L = (k) => cA.set(a[k]).lerp(cB.set(b[k]), t);
    hemi.color.copy(L('sky')); hemi.groundColor.copy(L('gnd'));
    hemi.intensity = a.hi + (b.hi - a.hi) * t;
    sun.color.copy(L('dir')); sun.intensity = a.di + (b.di - a.di) * t;
    const fog = L('fog').clone().lerp(cB.set('#c5d1c9'), fz * 0.38);
    // Thành Cổ: hoàng hôn cam; Đền Bóng Tối: tím sẫm, tối hơn, đèn lửa luôn sáng
    const cz = Math.min(1, Math.max(0, (CASTLE_Z + 2 - P.z) / 6)), tz = Math.min(1, Math.max(0, (TEMPLE_Z + 2 - P.z) / 6));
    fog.lerp(cB.set('#e8bf98'), cz * 0.5 * (1 - tz)).lerp(cB.set('#3f3650'), tz * 0.78);
    sun.color.lerp(cB.set('#ffb27a'), cz * 0.55 * (1 - tz)).lerp(cB.set('#b79cff'), tz * 0.6);
    hemi.intensity *= 1 - tz * 0.32; sun.intensity *= 1 - tz * 0.25;
    const th = curRealm && realmTheme(curRealm);
    if (th) { // vùng đất xa: màu trời, sương, nắng theo nền văn hoá
      fog.copy(L('fog')).lerp(cB.set(th.fog), 0.8);
      sun.color.copy(L('dir')).lerp(cB.set(th.sun), 0.6); hemi.color.copy(L('sky')).lerp(cB.set(th.hemi), 0.5);
      hemi.intensity = Math.max(a.hi + (b.hi - a.hi) * t, 1.4); sun.intensity = Math.max(a.di + (b.di - a.di) * t, 1.8) * (1 - th.night * 0.3);
    }
    scene.fog.color.copy(fog); scene.background.copy(fog);
    scene.fog.near = th ? 30 : 30 - fz * 6; scene.fog.far = th ? 64 : 62 - fz * 12;
    return th ? Math.max(a.n + (b.n - a.n) * t, th.night) : Math.max(a.n + (b.n - a.n) * t, tz * 0.85, cz * 0.35);
  }
  let night = lighting(0), lightT = 0, lastBuffs = '';

  function drawSprites(t) {
    const ms = t * 1000;
    if (pet && ms >= pet.next) {
      pet.next = ms + 90;
      const { ctx, c, tex } = pet.sp;
      ctx.clearRect(0, 0, c.width, c.height);
      drawMobArt(ctx, pet.id, 128, 150, 3, P.dir, ms, pet.evo);
      tex.needsUpdate = true;
    }
  }

  function step(dt, t) {
    // Di chuyển: cần điều khiển hoặc tự đi tới mục tiêu
    const js = joy.state;
    let ix = 0, iz = 0;
    const fieldFight = !!(battle?.kit && !battle.done);
    if ((!battle || fieldFight) && !dialog) {
      if (js.active && js.mag > 0) { ix = js.x; iz = js.y; auto = null; $('#wHint')?.remove(); }
      else if (auto && !battle) {
        const e = auto.ent;
        if (!e || (auto.kind === 'mob' && !e.alive)) auto = null;
        else {
          const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
          const reach = auto.kind === 'mob' ? STYLE[styleNow()].reach : auto.kind === 'adv' ? 1.9 : REACH_NPC;
          if (d <= reach) { const a = auto; auto = null; if (a.kind === 'mob') startBattle(e).then(() => { if (a.then != null && battle?.m === e) a.then === 'atk' ? basicAttack() : castManual(a.then); }); else if (a.kind === 'adv') adv.interact(e); else openNpc(e); }
          else { ix = dx / d; iz = dz / d; }
        }
      }
    }
    // Trong trận: tầm xa/phép lùi ra đúng khoảng cách của vũ khí, cận chiến áp sát
    if (battle && !battle.done && !(fieldFight && js.active && js.mag > 0)) {
      const m = battle.m, want = fieldFight ? basicOf(battle.kit.id).reach - 0.3 : STYLE[battle.style].reach - 0.4, dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz) || 1;
      if (Math.abs(d - want) > 0.3) { const sgn = d < want ? 1 : -1; ix = (dx / d) * sgn * 0.6; iz = (dz / d) * sgn * 0.6; }
    }
    const k = 1 - Math.exp(-12 * dt);
    const walk = WALK * (sb.on('speed') ? 1.6 : 1);
    P.vx += (ix * walk - P.vx) * k; P.vz += (iz * walk - P.vz) * k;
    const ox = P.x, oz = P.z;
    P.x += P.vx * dt; P.z += P.vz * dt;
    curRealm = realmAt(P.z);
    // đi tới gần vùng nào thì dựng vùng đó (đại thế giới liền mạch, không cần qua cổng)
    for (const [id, oz] of Object.entries(REALM_Z)) if (!realms[id] && P.z < oz + 55 && !adv.inCave) realmOf(id);
    for (const R of Object.values(realms)) if (!R.pruned) { R.pruned = true; sb.prune(R.colliders); }
    collide(P, 0.45, adv.colliders() || world.colliders);
    // Cao nguyên: không lội sông sâu, không leo vách quá dốc (trượt theo trục còn đi được)
    if (!adv.inCave && !canStep(ox, oz, P.x, P.z)) {
      if (canStep(ox, oz, P.x, oz)) P.z = oz; else if (canStep(ox, oz, ox, P.z)) P.x = ox; else { P.x = ox; P.z = oz; P.vx *= 0.3; P.vz *= 0.3; }
    }
    const spd = Math.hypot(P.vx, P.vz);
    if (P.vx < -0.2) P.dir = -1; else if (P.vx > 0.2) P.dir = 1;
    if (spd > 0.4) { P.walkT += dt * (5 + spd); P.dust -= dt; if (P.dust <= 0) { P.dust = 0.24; puff(P.x - P.vx * 0.05, P.z + 0.1, 0.55); } }
    else P.walkT = 0;
    if (!battle && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + dt * 2);

    // Quái đi lang thang quanh chỗ của nó
    for (const m of mobs) {
      if (!m.alive) {
        if (performance.now() > m.respawnAt) { m.alive = true; m.x = m.home.x; m.z = m.home.z; m.sp.mesh.visible = true; m.view.obj.visible = true; m.shadow.visible = true; rerollMob(m); m.view.act('spawn', { once: true }); }
        else { if (performance.now() > (m.hideAt || 0)) { m.view.obj.visible = false; m.shadow.visible = false; } m.sp.mesh.visible = false; m.tag.style.display = 'none'; continue; }
      }
      if (m.cool > 0) m.cool -= dt;
      m.moving = false;
      // Đi vụt qua sát quái: quái giật mình, nhảy lùi, hiện dấu ❗ (boss thì gầm lên)
      if (m.startle > 0) m.startle -= dt;
      m.jump = Math.max(0, (m.jump || 0) - dt * 2.4);
      if (!battle && !dialog && !(m.startle > 0) && spd > 2.2 && !m.view.busy()) {
        const dx = m.x - P.x, dz = m.z - P.z, dh = Math.hypot(dx, dz);
        if (dh < (isBoss(m.id) ? 5 : 3.2) && dh > 0.01) {
          m.startle = isBoss(m.id) ? 15 : 8;
          if (isBoss(m.id)) { m.view.act('taunt', { once: true }); shake(0.2); tone(120, 70, 260, 'sawtooth', 0.05); }
          else { m.view.act('hit', { once: true, speed: 1.4 }); m.jump = 1; m.tx = m.x + (dx / dh) * 2.4; m.tz = m.z + (dz / dh) * 2.4; m.wait = 2; m.flee = 0.8; tone(900, 1400, 70, 'square', 0.04); }
          dmgPop('❗', m.x, (m.tagH || 1.5) + 0.5, m.z, 'warn');
        }
      }
      if (battle?.m === m) { m.dir = P.x < m.x ? -1 : 1; }
      else {
        m.wait -= dt;
        if (m.wait <= 0) { m.wait = 2 + Math.random() * 3; const a = Math.random() * Math.PI * 2, r = Math.random() * (m.roam || 2.6); m.tx = m.home.x + Math.cos(a) * r; m.tz = m.home.z + Math.sin(a) * r; }
        const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz);
        if (m.flee > 0) m.flee -= dt;
        if (d > 0.05 && (!m.view.busy() || m.flee > 0)) { const s = Math.min(d, (m.flee > 0 ? 3.6 : 1.1) * dt); m.x += (dx / d) * s; m.z += (dz / d) * s; m.moving = true; m.mvx = dx; m.mvz = dz; if (Math.abs(dx) > 0.05) m.dir = dx < 0 ? -1 : 1; }
      }
      m.flash = Math.max(0, m.flash - dt * 4); m.lunge = Math.max(0, m.lunge - dt * 3.2);
    }
    // Dân làng đi dạo theo các điểm; dừng lại khi người học tới gần hoặc đang nói chuyện
    for (const n of npcs) {
      n.moving = false;
      if (!n.path || dialog?.n === n || Math.hypot(P.x - n.x, P.z - n.z) < 3) continue;
      n.wait -= dt; if (n.wait > 0) continue;
      const [tx, tz] = n.path[n.pi];
      const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
      if (d < 0.1) { n.pi = (n.pi + 1) % n.path.length; n.wait = 2 + Math.random() * 4; continue; }
      const sp = Math.min(d, 1.25 * dt);
      n.x += (dx / d) * sp; n.z += (dz / d) * sp; n.moving = true; n.mvx = dx; n.mvz = dz;
    }
    // Linh thú đi theo
    if (pet) {
      const tx = P.x - P.dir * 1.3, tz = P.z + 0.7;
      const kk = 1 - Math.exp(-4 * dt);
      pet.x += (tx - pet.x) * kk; pet.z += (tz - pet.z) * kk;
    }
    P.lunge = Math.max(0, P.lunge - dt * 3.6); P.flash = Math.max(0, P.flash - dt * 4);
    if (P.hop) { P.hopT = (P.hopT || 0) + dt; if (P.hopT >= P.hop) { P.hop = 0; P.hopT = 0; } }
  }

  function place(t) {
    // Nhân vật: nhún bước, nghiêng, co giãn, thở
    const moving = P.walkT > 0;
    const bob = moving ? Math.abs(Math.sin(P.walkT * 1.6)) * 0.12 : 0;
    const breathe = 1 + Math.sin(t * 2.2) * 0.015;
    let hx = P.x, hz = P.z;
    if (battle && P.lunge > 0) { const m = battle.m; const l = Math.sin(P.lunge * Math.PI) * 0.9; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz) || 1; hx += (dx / d) * l; hz += (dz / d) * l; }
    if (battle && battle.m.lunge > 0) { const m = battle.m; const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz) || 1; hx += (dx / d) * battle.m.lunge * 0.25; hz += (dz / d) * battle.m.lunge * 0.25; }
    const gy = heightAt(hx, hz) + (P.hop ? Math.sin(Math.min(1, (P.hopT || 0) / P.hop) * Math.PI) * 1.6 : 0); // chiêu nhảy (Starglade air)
    hero.obj.position.set(hx, gy, hz);
    // quay mặt theo hướng đi, trong trận quay về phía quái
    const spd = Math.hypot(P.vx, P.vz);
    let want = heroYaw;
    if (battle) want = Math.atan2(battle.m.x - P.x, battle.m.z - P.z);
    else if (dialog?.n) want = Math.atan2(dialog.n.x - P.x, dialog.n.z - P.z);
    else if (spd > 0.3) want = Math.atan2(P.vx, P.vz);
    let dy = ((want - heroYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    heroYaw += dy * Math.min(1, frameDt * 12);
    hero.obj.rotation.y = heroYaw;
    hero.setTint(P.flash);
    if (!hero.busy()) {
      if (heroDead) { /* giữ tư thế ngã */ }
      else if (spd > 3.3) hero.play('Running_A', { speed: spd / 4.6 });
      else if (spd > 0.35) hero.play('Walking_A', { speed: 0.6 + spd / 3 });
      else hero.play('Idle');
    }
    hero.update(frameDt);
    fx.update(frameDt);
    fieldTick(frameDt);
    adv.update(frameDt, t);
    gearFx(frameDt);
    wings?.userData.update(frameDt, spd > 0.35);
    for (const n of npcs) {
      const far = Math.abs(n.z - P.z) > FAR || Math.abs(n.x - P.x) > 24;
      n.act.obj.visible = !far; n.shadow.visible = !far;
      if (far) continue;
      n.act.obj.position.set(n.x, heightAt(n.x, n.z), n.z); n.sp.mesh.position.set(n.x, 0, n.z);
      if (!n.act.busy()) { if (n.moving) n.act.play('Walking_A', { speed: 0.75 }); else n.act.play(n.idle[0], { speed: n.idle[1] }); }
      const near = Math.hypot(P.x - n.x, P.z - n.z) < 5 || dialog?.n === n;
      const nw = n.moving ? Math.atan2(n.mvx, n.mvz) : near ? Math.atan2(P.x - n.x, P.z - n.z) : n.path ? n.yaw : 0;
      const d2 = ((nw - n.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      n.yaw += d2 * Math.min(1, frameDt * 4);
      n.act.obj.rotation.y = n.fixed ? 0 : n.yaw;
      n.act.update(frameDt);
    }
    heroShadow.position.set(hx, gy + 0.04, hz); heroShadow.scale.set(1.5 - bob, 1, (1.5 - bob) * 0.7);
    if (auraPts) {
      const a = auraPts.geometry.attributes.position;
      for (let i = 0; i < 12; i++) { const an = t * 1.2 + (i / 12) * Math.PI * 2; a.setXYZ(i, hx + Math.cos(an) * 0.9, 0.3 + ((t * 0.6 + i / 12) % 1) * 2.4, hz + Math.sin(an) * 0.6); }
      a.needsUpdate = true;
    }
    for (const m of mobs) {
      const v = m.view;
      if (!m.alive) { if (v.obj.visible) v.update(frameDt); continue; }
      // xa camera thì ẩn và không tính hoạt ảnh (nhân vật có da tắt cắt khung nên phải tự ẩn)
      const far = Math.abs(m.z - P.z) > FAR || Math.abs(m.x - P.x) > 24;
      v.obj.visible = !far; m.shadow.visible = !far;
      if (far) continue;
      let mx = m.x, mz = m.z;
      if (m.lunge > 0) { const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz) || 1; const l = Math.sin(m.lunge * Math.PI) * 1.0; mx += (dx / d) * l; mz += (dz / d) * l; }
      const gy = heightAt(mx, mz);
      const fl = v.def.float ? v.def.float + Math.sin(t * 2 + m.home.x) * 0.12 : 0;
      v.obj.position.set(mx, gy + fl + Math.sin((m.jump || 0) * Math.PI) * 0.55, mz); m.sp.mesh.position.set(mx, gy, mz);
      let want = m.yaw;
      if (battle?.m === m) want = Math.atan2(P.x - m.x, P.z - m.z);
      else if (m.moving) want = Math.atan2(m.mvx, m.mvz);
      const dy2 = ((want - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      m.yaw += dy2 * Math.min(1, frameDt * 6);
      v.obj.rotation.y = m.yaw;
      if (!v.busy()) v.act(m.moving ? 'walk' : 'idle');
      v.setTint(m.flash);
      // quái không trong trận và cách xa > 12 m: hoạt ảnh tính cách khung (đỡ tốn CPU điện thoại)
      m.adt = (m.adt || 0) + frameDt;
      if (battle?.m === m || Math.hypot(m.x - P.x, m.z - P.z) < 12 || (m.odd = !m.odd)) { v.update(m.adt); m.adt = 0; }
      m.shadow.position.set(mx, gy + 0.04, mz);
    }
    for (const n of npcs) {
      n.shadow.position.set(n.x, heightAt(n.x, n.z) + 0.04, n.z);
      n.mark.visible = !!n.markK && !battle && n.act.obj.visible;
      if (n.mark.visible) n.mark.position.set(n.x, (n.fixed ? 3.7 : 3.25) + Math.sin(t * 3 + n.x) * 0.1, n.z);
    }
    if (pet) { const hop = Math.abs(Math.sin(t * 6)) * 0.12; pet.sp.mesh.position.set(pet.x, heightAt(pet.x, pet.z) + hop, pet.z); pet.sp.mesh.quaternion.copy(camQ); pet.shadow.position.set(pet.x, heightAt(pet.x, pet.z) + 0.04, pet.z); }
    for (const d of dusts) { if (d.userData.t < 1) { d.userData.t += 1 / 30; const k2 = d.userData.t; d.material.opacity = 0.55 * (1 - k2); d.scale.setScalar(d.userData.s * (0.6 + k2 * 1.4)); d.position.y = 0.15 + k2 * 0.3; } }
  }

  function cameraUpdate(dt) {
    const qpFight = !!battle?.kit; // Chơi giải trí: khung câu hỏi ở trên nên đẩy trận xuống nửa dưới màn hình
    zoom += ((qpFight ? 0.86 : battle ? 0.72 : dialog ? 0.85 : 1) - zoom) * (1 - Math.exp(-5 * dt));
    const gy = heightAt(P.x, P.z) * 0.9; // máy quay nâng theo địa hình (leo núi)
    if (battle) { goal.set((P.x + battle.m.x) / 2, gy, (P.z + battle.m.z) / 2 + (qpFight ? -3.2 : 4.2)); }
    else if (dialog) { goal.set(P.x, gy, P.z + 3.4); }
    else { goal.set(P.x + P.vx * 0.28, gy, P.z + P.vz * 0.28 - 1.6); }
    if (snapCam) { focus.copy(goal); snapCam = false; }
    else focus.lerp(goal, 1 - Math.exp(-6 * dt));
    camera.position.copy(focus).addScaledVector(CAM_OFF, zoom);
    if (trauma > 0) {
      const s = trauma * trauma * 0.35, tt = performance.now() * 0.05;
      camera.position.x += Math.sin(tt * 1.7) * s; camera.position.y += Math.sin(tt * 2.3) * s * 0.6; camera.position.z += Math.cos(tt * 1.9) * s;
      trauma = Math.max(0, trauma - dt * 1.6);
    }
  }

  const tagV = new THREE.Vector3();
  let hudBoxes = [], hudT = 0;
  const underHud = (x, y) => hudBoxes.some((r) => x > r.l - 30 && x < r.r + 30 && y > r.t && y < r.b + 20);
  // chỉ ghi style khi vị trí đổi, làm tròn về điểm ảnh nguyên để chữ không rung
  function setTag(el, x, y, w, h) {
    const px = Math.round((x * 0.5 + 0.5) * w), py = Math.round((-y * 0.5 + 0.5) * h);
    if (underHud(px, py)) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    if (el.style.display === 'none') el.style.display = '';
    const k = px * 10000 + py;
    if (el._k !== k) { el._k = k; el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`; }
  }
  function placeTags(dt) {
    const w = root.clientWidth, h = root.clientHeight;
    hudT -= dt;
    if (hudT <= 0) {
      hudT = 0.5; const o = root.getBoundingClientRect();
      hudBoxes = ['.w3d-me', '.w3d-money', '.w3d-side', '.w3d-map', '#wTrack'].map((q) => $(q)?.getBoundingClientRect()).filter((r) => r && r.width)
        .map((r) => ({ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top }));
    }
    for (const n of npcs) {
      tagV.set(n.x, (n.act.obj.position.y || 0) + 2.35, n.z).project(camera);
      if (battle || !n.act.obj.visible || tagV.z > 1 || Math.abs(tagV.x) > 1.1 || Math.abs(tagV.y) > 1.1) { n.tag.style.display = 'none'; continue; }
      setTag(n.tag, tagV.x, tagV.y, w, h);
    }
    for (const m of mobs) {
      if (!m.alive || !m.view.obj.visible) { m.tag.style.display = 'none'; continue; }
      tagV.set(m.view.obj.position.x, m.view.obj.position.y + m.tagH + 0.3, m.view.obj.position.z).project(camera);
      if (tagV.z > 1 || Math.abs(tagV.x) > 1.1 || Math.abs(tagV.y) > 1.1 || (battle && battle.m !== m)) { m.tag.style.display = 'none'; continue; }
      setTag(m.tag, tagV.x, tagV.y, w, h);
      const hp = battle?.m === m ? battle.hp / battle.maxHp : 1;
      m.tag.querySelector('i').style.width = `${Math.max(0, hp * 100)}%`;
    }
  }

  function updateAtk() {
    const ae = adv.near(2.2), n = ae ? null : nearest('npc', REACH_NPC + 0.4);
    const toy = !ae && !n && nearToy();
    const rn = ae || n || toy ? null : sb.near(), lb = ae ? adv.label(ae) : toy ? ['🎲', 'CHƠI'] : rn ? sb.label(rn) : null;
    const m = ae || n || rn ? null : nearest('mob', 10);
    const ic = lb ? lb[0] : n ? '💬' : 'atk';
    if (atkIc !== ic) { atkIc = ic; $('#wAtkEm').innerHTML = ic === 'atk' ? ATK_SVG : ic; $('#wAtk').classList.toggle('emo', ic !== 'atk'); }
    $('#wAtkTx').textContent = lb ? lb[1] : n ? 'NÓI' : 'ĐÁNH';
    $('#wAtk').classList.toggle('dim', !ae && !n && !m && !rn && !toy);
  }

  function frame() {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    if (!running || document.hidden) return;
    const now = performance.now();
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    frameAvg += ((dt * 1000) - frameAvg) * 0.03;
    if (frameAvg > 26 && pr > 1 && now > 4000) { pr = Math.max(1, pr - 0.2); renderer.setPixelRatio(pr); resize(); frameAvg = 16; }
    else if (SHADOW && pr <= 1 && frameAvg > 30 && now > 6000) { slowT += dt; if (slowT > 3) dropShadows(); } else slowT = 0;
    const t = now / 1000;
    frameDt = dt;
    if (freeze > 0) { freeze -= dt; dt = 0; }
    step(dt, t);
    place(t);
    drawSprites(t);
    const fz = Math.min(1, Math.max(0, (-41 - P.z) / 6));
    lightT -= dt; if (lightT <= 0) { lightT = 0.5; night = lighting(fz); if (adv.light()) night = 1; }
    world.update(dt, t, curRealm ? SPAWN : P, night);
    weather.update(dt, { focus, bias: weatherBias(), fog: scene.fog, hemi, sun, indoor: !!adv.inCave, onBolt: () => { tone(70, 40, 700, 'sawtooth', 0.035); shake(0.12); } });
    U.hero.value.set(P.x, 0, P.z);
    sb.update(dt, t);
    { const bh = sb.hud(); if (bh !== lastBuffs) { lastBuffs = bh; $('#wBuffs').innerHTML = bh; } }
    amb.update(dt, t, P, { day: adv.inCave ? 0 : Math.max(0, 1 - night * 1.6), surface: surfaceAt(P.x, P.z), moving: Math.hypot(P.vx, P.vz) > 0.5, yaw: heroYaw, focus });
    for (const R of Object.values(realms)) R.update(dt, t, P);
    cameraUpdate(dt);
    if (SHADOW) {
      // bám theo tâm nhìn, làm tròn theo ô bóng để bóng không rung khi đi
      const q = 34 / sun.shadow.mapSize.x;
      sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q);
      sun.position.copy(sun.target.position).add(SUN_OFF);
    }
    renderer.render(scene, camera);
    dollFrame(dt);
    placeTags(dt); ageFeed(performance.now());
    mapT -= dt; if (mapT <= 0) {
      mapT = 0.2; drawMap(); updateAtk(); updateMarks();
      const rm = curRealm && mapOf(curRealm);
      const z = adv.zone() || (rm ? { id: rm.id, name: rm.name, lv: rm.lv } : zoneAt(P.z, P.x));
      const wk = adv.inCave ? '' : weather.state;
      if (wk !== lastWeather && lastZone) { if (wk) feed(`<span class="s">[Thời tiết]</span> ${weather.info.em} ${weather.info.name}`); }
      if (z.id !== lastZone || wk !== lastWeather) {
        const zoneChanged = z.id !== lastZone;
        lastWeather = wk;
        $('#wZone').innerHTML = `${z.name}<small>${z.lv}${wk ? ` · ${weather.info.em}` : ''}</small>`;
        if (zoneChanged) {
          lastZone = z.id;
          const mz = mapOf(z.id);
          if (lastZone) feed(`<span class="s">[Bản đồ]</span> Đến ${z.name} (${z.lv})${mz ? ` · Map ${mz.n}: ${esc(mz.culture)}` : ''}${mz && tierIdx < mz.tier ? ` · ⚠️ dành cho Bậc ${mz.tier}+` : ''}`);
        }
      }
      $('#wHp').style.width = `${Math.max(0, (P.hp / P.maxHp) * 100)}%`;
    }
  }

  const destroy = () => {
    weather.dispose();
    cancelAnimationFrame(raf);
    joy.destroy();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
    dead = true;
    timers.forEach(clearTimeout); timers.clear();
    if (battle) clearTimeout(battle.timer);
    try { mic?.stop(); } catch { /* bỏ qua */ }
    stopSpeech();
    scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { x.map?.dispose?.(); x.dispose?.(); }); });
    renderer.dispose();
    renderer.forceContextLoss?.();
    root.remove();
    document.body.style.overflow = prevOverflow;
    try { ac?.close(); } catch { /* bỏ qua */ }
  };
  active = { root, destroy };
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    root.__info = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, fps: Math.round(1000 / frameAvg), pr, P: { x: +P.x.toFixed(1), z: +P.z.toFixed(1) } });
    root.__tp = (x, z) => { P.x = x; P.z = z; }; // gỡ lỗi: dịch chuyển nhanh
    root.__hero = () => hero; // gỡ lỗi
    root.__mobs = () => mobs.map((m) => ({ id: m.id, zone: m.zoneId, x: +m.x.toFixed(1), z: +m.z.toFixed(1), alive: m.alive, lv: m.spec.lv })); // gỡ lỗi
    root.__dbg = { col: () => adv.colliders() || world.colliders, S, goTo: (e) => { auto = { kind: 'adv', ent: e }; }, hp: () => [P.hp, P.maxHp], adv, fx, hitFx, fight: (i) => startBattle(mobs[i]), battle: () => battle, answer,
      rpg: () => rpg, setRpg: async (fn) => { rpg = await saveRpg(fn); hud(); makePet(); updateMarks(); }, openNpc: (id) => openNpc(npcs.find((n) => n.id === id)),
      travel, realm: () => curRealm, marks: () => npcs.filter((n) => n.markK).map((n) => [n.id, n.markK]), style: () => styleNow(), mobsOf: (z) => mobs.filter((m) => m.zoneId === z).map((m) => mobs.indexOf(m)), sb, mobs, P, openBag: (t) => openBag(t), nearToy, openToys }; // gỡ lỗi: thử hiệu ứng đòn đánh
  }
  drawSprites(performance.now() / 1000);
  $('.w3d-load').classList.add('done');
  gameLoader.done();
  setTimeout(() => $('.w3d-load')?.remove(), 500);
  frame();
}
