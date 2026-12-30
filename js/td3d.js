// 3D Tower Defense — Thủ Thành Ngôn Ngữ (v1.52.0).
// - 4 bản đồ 3D có hình dạng & chủ đề riêng (TD_MAPS), tự đổi màn khi thắng hoặc chọn trực tiếp.
// - Đếm lùi tự động giữa các đợt (có nút gọi sớm +15 🪙).
// - Giá tháp tăng theo số lượng & đợt; nâng cấp Lv.1→3 bằng 1 chạm; hiệu ứng skill 3D riêng từng hệ.
// - 5 loại Bẫy & Đạo cụ chiến trường (Làm chậm, Đóng băng, Bẫy sập, Bom lửa, Đá lăn ngược đường).
// - Chiêu cuối Phát âm hiển thị rõ đúng/sai/từ máy nghe được + nút chuyển nhanh Gõ 1 từ.
import * as THREE from 'three';
import { buildTdMap, TD_MAPS, getTdMapDef, cloneTdProp, cloneSgCourt, loadTdAssets } from './td/map.js';
import { makePilot, loadPilot } from './sg/pilots.js';
import { makeVfx } from './sg/vfx.js';
import { makeLegion } from './sg/legion.js';
import { SG_UNIFORMS } from './sg/kit.js';
import { loadTdPool, buildTdQuestion, buildUltimateChallenge, matchWordFuzzy } from './td/quiz.js';
import { loadActors, loadMobs, makeActor } from './w3d/actors.js';
import { blobTex, glowTex } from './w3d/scenery.js';
import { speak, stopSpeech, recognize, SR } from './speech.js';
import { esc } from './utils.js';
import { gameLoader } from './game-loader.js';

const TOWERS = {
  archer: {
    id: 'archer', em: '🏹', name: 'Tháp Cung', cls: 'rogue', baseProp: 'td_base_archer', heroY: 1.04,
    gear: { r: '2H_Crossbow' }, atkAnim: '1H_Ranged_Shoot', color: 0x38bdf8,
    baseCost: 50, upCost: [65, 105], dmg: [18, 30, 46], range: [4.6, 5.2, 5.8], rate: [0.68, 0.54, 0.42],
    skillLabel: 'Từ vựng', skillDesc: 'Liên hoàn tiễn (Lv3/Overcharge bắn 2–3 mũi tên chí mạng)',
  },
  frost: {
    id: 'frost', em: '❄️', name: 'Tháp Băng', cls: 'mage', baseProp: 'td_base_frost', heroY: 1.02,
    gear: { r: '2H_Staff' }, atkAnim: 'Spellcast_Shoot', color: 0x60a5fa,
    baseCost: 65, upCost: [75, 115], dmg: [14, 24, 38], range: [4.3, 4.9, 5.5], rate: [1.02, 0.88, 0.74],
    slow: 0.45, slowSec: 2.8, skillLabel: 'Nghe HD', skillDesc: 'Trụ băng chồi đất làm chậm 45% (Lv3 đóng băng cứng 0.8s)',
  },
  cannon: {
    id: 'cannon', em: '🔥', name: 'Tháp Pháo', cls: 'barbarian', baseProp: 'td_base_cannon', heroY: 1.02,
    gear: { r: '2H_Axe' }, atkAnim: '2H_Melee_Attack_Spin', color: 0xf97316,
    baseCost: 80, upCost: [90, 135], dmg: [32, 52, 82], range: [4.1, 4.6, 5.1], rate: [1.4, 1.2, 1.0],
    aoe: 2.05, skillLabel: 'Ngữ pháp', skillDesc: 'Cầu lửa parabol nổ cột lửa AOE, phá giáp quái trâu',
  },
};

// v3.8.0: tháp là công trình Starglade, người canh là Lữ khách (lỗi tải thì dùng mô hình KayKit cũ)
const SG_TOWER = { archer: ['tidePylon', 2.8], frost: ['tideRelay', 2.0], cannon: ['emberPylon', 2.8] };
const TOWER_PILOT = { archer: 'tavi', frost: 'vela', cannon: 'brin' };
const TW_ELEM = { archer: 'tide', frost: 'ice', cannon: 'fire' };

const TRAPS = {
  slow:   { id: 'slow',   em: '🕸️', name: 'Bẫy Chậm',     cost: 30, desc: 'Làm chậm 55% trong 4s (3 lượt)' },
  freeze: { id: 'freeze', em: '🧊', name: 'Bẫy Đóng Băng', cost: 45, desc: 'Đóng băng cứng 3s cả nhóm quái' },
  pit:    { id: 'pit',    em: '🕳️', name: 'Bẫy Sập',       cost: 55, desc: 'Rơi hố mất 45% máu tối đa' },
  bomb:   { id: 'bomb',   em: '💣', name: 'Bom Lửa',       cost: 60, desc: 'Ném nổ ngay 135 sát thương AOE' },
  boulder:{ id: 'boulder',em: '🪨', name: 'Đá Lăn',        cost: 75, desc: 'Lăn ngược từ Thành nghiền cả đường' },
};

const MOB_TYPES = {
  minion:  { cls: 'skel_minion',  gear: { r: 'Skeleton_Blade' }, hp: 62,  speed: 2.05, gold: 10, dmg: 1, h: 1.55, color: 0xe2e8f0 },
  rogue:   { cls: 'skel_rogue',   gear: { r: 'Skeleton_Crossbow' }, hp: 78,  speed: 2.65, gold: 13, dmg: 1, h: 1.6,  color: 0x94a3b8 },
  warrior: { cls: 'skel_warrior', gear: { r: 'Skeleton_Axe', l: 'Skeleton_Shield_Large_B' }, hp: 158, speed: 1.45, gold: 18, dmg: 2, h: 1.85, color: 0xfbbf24, armor: 0.25 },
  mage:    { cls: 'skel_mage',    gear: { r: 'Skeleton_Staff' }, hp: 118, speed: 1.85, gold: 16, dmg: 2, h: 1.75, color: 0xc084fc, tint: '#e4d4ff' },
  boss:    { cls: 'skel_warrior', gear: { r: 'Skeleton_Axe', l: 'Skeleton_Shield_Large_B' }, hp: 680, speed: 1.05, gold: 80, dmg: 5, h: 2.95, color: 0xef4444, tint: '#fca5a5', armor: 0.2, boss: true },
};

const WAVES = [
  { name: 'Đợt 1 · Trinh sát xương', list: Array(6).fill('minion'), gap: 1.3 },
  { name: 'Đợt 2 · Đột kích nhanh', list: ['minion', 'rogue', 'minion', 'rogue', 'minion', 'rogue', 'minion', 'minion'], gap: 1.1 },
  { name: 'Đợt 3 · Vệ binh thiết giáp', list: ['warrior', 'minion', 'warrior', 'minion', 'warrior', 'warrior', 'minion', 'warrior'], gap: 1.2 },
  { name: 'Đợt 4 · Binh đoàn ma thuật', list: ['warrior', 'mage', 'rogue', 'warrior', 'mage', 'rogue', 'warrior', 'mage', 'rogue', 'mage', 'warrior'], gap: 0.98 },
  { name: 'Đợt 5 · BOSS Thành Cổ', list: ['warrior', 'mage', 'warrior', 'mage', 'boss', 'warrior', 'mage'], gap: 1.2 },
];

let activeCleanup = null;
export function stopTd3d() {
  if (activeCleanup) {
    const fn = activeCleanup;
    activeCleanup = null;
    try { fn(); } catch { /* ignore */ }
  }
}

function makeFallbackMesh(color, height, boss = false) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(boss ? 0.45 : 0.26, height * 0.42, 4, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55 }),
  );
  body.position.y = height * 0.48;
  body.castShadow = true;
  g.add(body);
  return { obj: g, update: () => {}, play: () => {}, setGear: () => {} };
}

function makeHpBar(boss = false) {
  const w = boss ? 1.65 : 0.92;
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.14), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, 0.09), new THREE.MeshBasicMaterial({ color: boss ? 0xf43f5e : 0x22c55e, side: THREE.DoubleSide }));
  fg.position.z = 0.01;
  g.add(bg, fg);
  return { group: g, fg, maxW: w - 0.04 };
}

export async function mountTd3d(el, ctx) {
  stopTd3d();
  stopSpeech();

  const pool = await loadTdPool({ source: ctx.source || '__weak', getCards: ctx.getCards });
  if (!pool.cards.length) {
    ctx.fail?.('Chưa có đủ thẻ từ để mở Thủ Thành 3D.');
    return;
  }

  const mapDef = getTdMapDef(ctx.mapId || TD_MAPS[0].id);
  const mapIdx = TD_MAPS.findIndex((m) => m.id === mapDef.id);
  const nextMap = TD_MAPS[(mapIdx + 1) % TD_MAPS.length];

  const st = {
    lives: 10,
    gold: 115,
    wave: 0,
    waveActive: false,
    waveCountdown: 14, // Đếm lùi tự động giữa các đợt (giây)
    spawnQueue: [],
    spawnTimer: 0,
    speed: 1,
    paused: false,
    over: false,
    won: false,
    selectedSlot: null,
    panelMode: 'quiz', // 'quiz' | 'slot' | 'traps' | 'upgrades'
    ultCharge: 0,
    ultModal: false,
    ultMode: SR ? 'mic' : 'type',
    ultChallenge: null,
    ultListening: false,
    micStop: null,
    overcharge: { archer: 0, frost: 0, cannon: 0 },
    hasteTimer: 0,
    answered: 0,
    correct: 0,
    bySk: { voc: 0, lis: 0, gra: 0, pro: 0 },
    question: buildTdQuestion(pool),
    qLocked: false,
    rewarded: false,
    toastUntil: 0,
  };

  const towers = new Map();
  const enemies = [];
  const projectiles = [];
  const trapsOnPath = [];
  const boulders = [];
  const effects = [];
  let actorsReady = false;
  let pilotsReady = false;
  let mobsReady = false;

  // Giá tháp tăng dần theo số tháp cùng hệ đã xây + theo số đợt đã qua
  function towerCost(type) {
    const spec = TOWERS[type];
    let same = 0;
    for (const tw of towers.values()) if (tw.type === type) same++;
    const waveTax = Math.max(0, st.wave - 1) * 10;
    return Math.round(spec.baseCost * (1 + same * 0.25)) + waveTax;
  }

  const wrap = document.createElement('div');
  wrap.className = 'td-wrap';
  wrap.dataset.biome = mapDef.id;
  wrap.innerHTML = `
    <div class="td-stage" id="td-stage">
      <div class="td-hud">
        <span class="td-pill" id="td-lives">❤️ 10</span>
        <span class="td-pill" id="td-gold">🪙 115</span>
        <span class="td-pill" id="td-wave">🌊 0/${WAVES.length}</span>
        <span class="td-pill" id="td-map-pill">${mapDef.em} ${esc(mapDef.name)}</span>
        <span style="flex:1"></span>
        <button class="td-btn-sm" id="td-speed">1x</button>
        <button class="td-btn-sm" id="td-exit">← Thoát</button>
      </div>
      <div class="td-toast" id="td-toast" style="display:none"></div>
      <div class="td-wave-bar">
        <button class="td-ult-btn" id="td-ult" disabled>⚡ Chiêu cuối 0%</button>
        <button class="td-start-wave" id="td-start-wave">▶ Gọi Đợt 1 (14s)</button>
      </div>
    </div>
    <div class="td-panel" id="td-panel"></div>
  `;
  el.innerHTML = '';
  el.appendChild(wrap);

  const stageEl = wrap.querySelector('#td-stage');
  const panelEl = wrap.querySelector('#td-panel');
  const toastEl = wrap.querySelector('#td-toast');
  const livesEl = wrap.querySelector('#td-lives');
  const goldEl = wrap.querySelector('#td-gold');
  const waveEl = wrap.querySelector('#td-wave');
  const speedBtn = wrap.querySelector('#td-speed');
  const exitBtn = wrap.querySelector('#td-exit');
  const ultBtn = wrap.querySelector('#td-ult');
  const startWaveBtn = wrap.querySelector('#td-start-wave');

  function showToast(msg, ms = 1900) {
    st.toastUntil = performance.now() + ms;
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
  }

  // Cảnh 3D theo đúng chủ đề của bản đồ hiện tại
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(mapDef.sky);
  scene.fog = new THREE.Fog(mapDef.fog, 25, 58);

  const camera = new THREE.PerspectiveCamera(40, Math.max(1, stageEl.clientWidth) / Math.max(1, stageEl.clientHeight), 0.1, 90);
  camera.position.set(0, 18.2, 15.6);
  camera.lookAt(0, 0.2, 0.0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageEl.clientWidth || 390, stageEl.clientHeight || 380);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stageEl.insertBefore(renderer.domElement, stageEl.firstChild);

  const hemi = new THREE.HemisphereLight(mapDef.hemiTop, mapDef.hemiBot, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(mapDef.sunColor, mapDef.sunInt);
  sun.position.set(11, 20, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 45;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  const vfx = makeVfx(scene, { quality: (navigator.deviceMemory || 4) <= 2 ? 'low' : 'high' });
  // v3.13.0: quái là Quân đoàn Starglade phe Ember (js/sg/legion.js); lỗi tải thì dùng xương KayKit
  const legion = makeLegion(scene, { shadow: (navigator.deviceMemory || 4) > 2 });
  let legionReady = false;
  legion.ready.then(() => { legionReady = true; }).catch(() => {});
  const LEGION_OF = {
    minion: { kind: 'melee', h: 1.45 }, rogue: { kind: 'caster', h: 1.4 }, warrior: { kind: 'siege', h: 1.75 },
    mage: { kind: 'caster', h: 1.6, glow: 0.7 }, boss: { kind: 'guardian', h: 2.9, glow: 0.35 },
  };
  vfx.resize(stageEl.clientHeight || 380);
  const shadowTex = blobTex();
  const spriteGlowTex = glowTex();
  const map = buildTdMap(scene, mapDef.id);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  // Tải công trình Starglade trước khi người học kịp xây tháp; Lữ khách canh tháp tải song song
  const tdAssets = loadTdAssets().catch(() => {});
  // v3.16.0: màn tải chung tắt khi công trình + quân đoàn đã nạp (tối đa 9 giây)
  Promise.race([Promise.allSettled([tdAssets, legion.ready]), new Promise((r) => setTimeout(r, 9000))]).then(() => gameLoader.done());
  Promise.all(Object.values(TOWER_PILOT).map((id) => loadPilot(id))).then(() => {
    pilotsReady = true;
    for (const tw of towers.values()) attachHeroToTower(tw);
  }).catch(() => {});
  loadActors(['rogue', 'mage', 'barbarian']).then(() => {
    actorsReady = true;
    for (const tw of towers.values()) {
      if (tw.fallback) attachHeroToTower(tw);
    }
    return loadMobs(['skel_minion', 'skel_rogue', 'skel_warrior', 'skel_mage']);
  }).then(() => {
    mobsReady = true;
  }).catch(() => {});

  function tagSlotHit(obj, slotId) {
    obj.traverse((m) => { if (m.isMesh) m.userData = { ...(m.userData || {}), slotId }; });
  }

  function attachHeroToTower(tw) {
    const spec = TOWERS[tw.type];
    let actor = null;
    let fallback = true;
    if (pilotsReady) {
      makePilot(TOWER_PILOT[tw.type], { height: 1.45 }).then((a) => {
        if (towers.get(tw.slotId) !== tw || tw.actor?.cls?.id === 'pilot') return; // tháp đã bị bán
        if (tw.heroObj) tw.group.remove(tw.heroObj);
        a.obj.position.set(0, tw.heroY ?? spec.heroY, tw.sg ? 0.42 : 0);
        a.play('Idle');
        tagSlotHit(a.obj, tw.slotId);
        tw.group.add(a.obj);
        tw.heroObj = a.obj; tw.actor = a; tw.fallback = false;
      }).catch(() => {});
    }
    if (actorsReady) {
      try {
        actor = makeActor(spec.cls, { height: 1.55 });
        if (actor?.obj) {
          actor.setGear?.(spec.gear);
          actor.play?.('Idle');
          fallback = false;
        }
      } catch { actor = null; }
    }
    if (!actor?.obj) actor = makeFallbackMesh(spec.color, 1.45);
    if (tw.actor?.cls?.id === 'pilot') return; // đã có Lữ khách
    if (tw.heroObj) tw.group.remove(tw.heroObj);
    actor.obj.position.set(0, tw.heroY ?? spec.heroY, tw.sg ? 0.42 : 0);
    tagSlotHit(actor.obj, tw.slotId);
    tw.group.add(actor.obj);
    tw.heroObj = actor.obj;
    tw.actor = actor;
    tw.fallback = fallback;
  }

  function updateTowerStars(tw) {
    if (tw.starGroup) { tw.group.remove(tw.starGroup); tw.starGroup = null; }
    if (tw.level < 2) return;
    const sg = new THREE.Group();
    const n = tw.level - 1;
    const starMat = new THREE.MeshBasicMaterial({ color: tw.level === 3 ? 0xfacc15 : 0x38bdf8 });
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMat);
      const a = (i / n) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.55, 2.75, Math.sin(a) * 0.55);
      sg.add(s);
    }
    tw.group.add(sg);
    tw.starGroup = sg;
  }

  function createTower(slot, type, paidCost) {
    const spec = TOWERS[type];
    const group = new THREE.Group();
    group.position.set(slot.x, 0.08, slot.z);
    scene.add(group);

    const [sgName, sgH] = SG_TOWER[type] || [];
    const sgMesh = cloneSgCourt(sgName, sgH);
    const baseMesh = sgMesh || cloneTdProp(spec.baseProp, 1.0);
    if (sgMesh) {
      sgMesh.position.set(0, 0, -0.42);
      sgMesh.userData = { slotId: slot.id };
      group.add(sgMesh);
    } else if (baseMesh) {
      tagSlotHit(baseMesh, slot.id);
      group.add(baseMesh);
    } else {
      const fb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.78, 0.95, 8),
        new THREE.MeshLambertMaterial({ color: spec.color }),
      );
      fb.position.y = 0.48;
      fb.castShadow = true;
      fb.userData = { slotId: slot.id };
      group.add(fb);
    }

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.04, 24),
      new THREE.MeshBasicMaterial({ color: spec.color, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.12;
    group.add(aura);

    const tw = {
      slotId: slot.id, x: slot.x, z: slot.z, type, level: 1, cd: 0,
      group, heroObj: null, actor: null, aura, starGroup: null, fallback: true, spent: paidCost,
      sg: !!sgMesh, heroY: sgMesh ? 0.1 : spec.heroY,
    };
    attachHeroToTower(tw);
    towers.set(slot.id, tw);
    return tw;
  }

  function spawnEnemy(kind) {
    const spec = MOB_TYPES[kind] || MOB_TYPES.minion;
    const hpScale = 1 + mapIdx * 0.12; // Màn sau quái khoẻ hơn chút
    let actor = null;
    const lgSpec = LEGION_OF[kind];
    if (legionReady && lgSpec) {
      const u = legion.spawn(lgSpec.kind, 1, { height: lgSpec.h });
      u.highlight = lgSpec.glow || 0;
      actor = { obj: u.obj, legion: u, update() {} };
    }
    if (!actor && mobsReady) {
      try {
        actor = makeActor(spec.cls, { height: spec.h, tint: spec.tint || null });
        if (actor?.obj) {
          actor.setGear?.(spec.gear);
          actor.play?.('Walking_D_Skeletons');
        }
      } catch { actor = null; }
    }
    if (!actor?.obj) actor = makeFallbackMesh(spec.color, spec.h, !!spec.boss);

    const root = new THREE.Group();
    const start = map.samplePath(0);
    root.position.copy(start.pos);
    root.add(actor.obj);

    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.boss ? 2.1 : 1.15, spec.boss ? 2.1 : 1.15),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.09;
    root.add(sh);

    if (spec.boss) {
      const bossRing = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.15, 28),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
      );
      bossRing.rotation.x = -Math.PI / 2;
      bossRing.position.y = 0.11;
      root.add(bossRing);
    }

    scene.add(root);

    const maxHp = Math.round(spec.hp * hpScale);
    const hpBar = makeHpBar(!!spec.boss);
    hpBar.group.position.set(start.pos.x, spec.h + 0.5, start.pos.z);
    scene.add(hpBar.group);

    enemies.push({
      lastHp: maxHp,
      kind, spec, dist: 0, hp: maxHp, maxHp, slowTimer: 0, stunTimer: 0, shieldT: 0,
      mesh: root, actor, hpBar, dead: false,
    });
  }

  // === Hệ thống Hiệu ứng 3D (VFX) ===
  // v3.10.0: hiệu ứng kiểu Starglade (js/sg/vfx.js) thay khối hình đơn giản; giữ tên hàm cũ
  const HEX_ELEM = { 0x7dd3fc: 'ice', 0x38bdf8: 'tide', 0x22c55e: 'grass', 0x84cc16: 'poison', 0xef4444: 'ember', 0xfacc15: 'holy', 0xf97316: 'fire' };
  function spawnFxRing(x, z, color, maxScale = 2.0, dur = 0.35) {
    const elem = HEX_ELEM[color] || color;
    vfx.ring({ x, y: 0.1, z }, { elem, radius: maxScale * 0.9, life: dur * 1.3 });
    if (maxScale >= 2) vfx.ring({ x, y: 0.1, z }, { elem, radius: maxScale * 0.7, life: dur * 1.8, rune: true });
  }
  function spawnIceSpikes(x, z) {
    vfx.spikes({ x, y: 0.05, z }, { elem: 'ice', count: 7, radius: 0.75, height: 1.15, life: 0.75 });
    vfx.burst({ x, y: 0.6, z }, { elem: 'ice', count: 14, speed: 3, size: 0.28, grav: -3 });
  }
  function spawnFirePillar(x, z, radius = 2.0) {
    vfx.explode({ x, y: 0.05, z }, { elem: 'fire', radius });
  }
  function spawnCritStar(x, y, z) {
    vfx.flash({ x, y, z }, { elem: 'holy', size: 2.2, life: 0.28 });
    vfx.burst({ x, y, z }, { elem: 'holy', count: 12, speed: 4, size: 0.3, life: 0.4 });
  }
  function spawnLightningBeam(x, z) {
    vfx.beam({ x: x + (Math.random() - 0.5) * 2, y: 11, z: z - 2 }, { x, y: 0.4, z }, { elem: 'thunder', width: 0.2, life: 0.38, zig: 1.1 });
    vfx.pillar({ x, y: 0, z }, { elem: 'holy', radius: 0.55, height: 6, life: 0.5 });
  }
  const shieldMul = (en) => (en.shieldT > 0 ? 0.6 : 1);
  // Kỹ năng quái & boss (v3.10.0): pháp sư dựng khiên, sát thủ lướt, chiến binh hồi sức; boss dậm đất choáng tháp, gọi đệ, cuồng nộ
  function mobSkills(en, dt) {
    if (en.shieldT > 0) en.shieldT -= dt;
    en.skillT = (en.skillT ?? (1.5 + Math.random() * 2)) - dt;
    const p = en.mesh.position;
    const k = en.kind;
    if (k === 'mage' && en.skillT <= 0) {
      en.skillT = 5.5;
      en.actor?.legion?.strike();
      vfx.sigil(p, { elem: 'shadow', radius: 1.6, life: 0.9 });
      vfx.rise(p, { elem: 'shadow', count: 12, radius: 0.5 });
      for (const o of enemies) {
        if (o.dead || Math.hypot(o.mesh.position.x - p.x, o.mesh.position.z - p.z) > 2.6) continue;
        o.shieldT = 2.6;
        vfx.shield(o.mesh, { elem: 'shadow', radius: o.spec.h * 0.55, life: 2.6, y: o.spec.h * 0.5 });
      }
    } else if (k === 'rogue' && en.skillT <= 0 && en.stunTimer <= 0) {
      en.skillT = 4.2;
      vfx.burst({ x: p.x, y: 0.5, z: p.z }, { elem: 0x64748b, count: 14, speed: 2.4, size: 0.5, life: 0.6, grav: 1 });
      en.dist += 1.6;
    } else if (k === 'warrior' && !en.healed && en.hp < en.maxHp * 0.4) {
      en.healed = true;
      en.hp = Math.min(en.maxHp, en.hp + en.maxHp * 0.2);
      vfx.rise(p, { elem: 'grass', count: 18, radius: 0.6, life: 1.1 });
      vfx.ring(p, { elem: 'grass', radius: 1.2, life: 0.6, rune: true });
    } else if (k === 'boss') {
      if (en.skillT <= 0 && en.stunTimer <= 0) {
        en.skillT = 6.5;
        en.actor?.legion?.strike();
        vfx.explode({ x: p.x, y: 0, z: p.z }, { elem: 'ember', radius: 2.4 });
        vfx.ring(p, { elem: 'ember', radius: 4.6, life: 0.7 });
        let best = null, bd = 4.6;
        for (const tw of towers.values()) { const d = Math.hypot(tw.x - p.x, tw.z - p.z); if (d < bd) { bd = d; best = tw; } }
        if (best) {
          best.stunT = 1.8;
          vfx.beam({ x: p.x, y: 2.2, z: p.z }, { x: best.x, y: 1.2, z: best.z }, { elem: 'ember', width: 0.22, life: 0.4, zig: 0.6 });
          vfx.sigil({ x: best.x, y: 0, z: best.z }, { elem: 'ember', radius: 1.2, life: 1.8 });
          showToast('💢 Boss dậm đất: một tháp bị choáng!', 1300);
        }
      }
      if (!en.summoned && en.hp < en.maxHp * 0.5) {
        en.summoned = true;
        vfx.pillar(p, { elem: 'shadow', radius: 0.9, height: 6, life: 0.7 });
        for (const off of [0.7, 1.3]) {
          spawnEnemy('minion');
          const m = enemies[enemies.length - 1];
          m.dist = Math.max(0, en.dist - off);
        }
        showToast('👹 Boss triệu hồi đệ tử!', 1300);
      }
      if (!en.enraged && en.hp < en.maxHp * 0.3) {
        en.enraged = true;
        vfx.aura(en.mesh, { elem: 'ember', radius: 0.8, life: 60, rate: 22 });
        showToast('🔥 Boss cuồng nộ: đi nhanh hơn!', 1300);
      }
    }
  }

  // === Hệ thống 5 Bẫy & Đạo cụ chiến trường ===
  function deployTrap(trapId) {
    const spec = TRAPS[trapId];
    if (!spec || st.gold < spec.cost) return;
    st.gold -= spec.cost;

    if (trapId === 'boulder') {
      // Thả Đá Lăn khổng lồ lăn ngược từ Cổng Thành dọc theo toàn bộ đường đi!
      const bMesh = cloneTdProp('rockA', 1.35) || new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75, 0),
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 }),
      );
      const start = map.samplePath(map.totalLen - 0.5);
      bMesh.position.set(start.pos.x, 0.72, start.pos.z);
      scene.add(bMesh);
      boulders.push({ mesh: bMesh, dist: map.totalLen - 0.5, speed: 6.2, hitIds: new Set() });
      showToast('🪨 Thả Đá Lăn từ Cổng Thành nghiền nát đường đi!', 2000);
      updateHud();
      renderPanel();
      return;
    }

    // Tìm vị trí mục tiêu: ưu tiên quái dẫn đầu, nếu chưa có quái thì đặt ở 45% đường đi
    const alive = enemies.filter((e) => !e.dead).sort((a, b) => b.dist - a.dist);
    const targetDist = alive.length ? Math.min(map.totalLen - 1.2, alive[0].dist + (trapId === 'bomb' ? 0.3 : 1.4)) : map.totalLen * 0.42;
    const pt = map.samplePath(targetDist);

    if (trapId === 'bomb') {
      spawnFirePillar(pt.pos.x, pt.pos.z, 2.8);
      let hits = 0;
      for (const en of enemies) {
        if (en.dead) continue;
        if (Math.hypot(en.mesh.position.x - pt.pos.x, en.mesh.position.z - pt.pos.z) <= 2.9) {
          hits++;
          en.hp -= 135;
          if (en.hp <= 0) killEnemy(en);
        }
      }
      showToast(`💣 Bom Lửa nổ trúng ${hits} quái!`, 1800);
      updateHud();
      renderPanel();
      return;
    }

    // Các bẫy đặt trên đường: slow / freeze / pit
    const g = new THREE.Group();
    if (trapId === 'slow') {
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 18),
        new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.11;
      g.add(pad);
    } else if (trapId === 'freeze') {
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 6),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.11;
      const cry = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.35, 0),
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.7 }),
      );
      cry.position.y = 0.4;
      g.add(pad, cry);
    } else {
      // pit (Bẫy Sập hố chông)
      const hole = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.08, 1.35),
        new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 1 }),
      );
      hole.position.y = 0.09;
      g.add(hole);
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, metalness: 0.6, roughness: 0.3 });
      for (const sx of [-0.35, 0.35]) {
        for (const sz of [-0.35, 0.35]) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 4), spikeMat);
          sp.position.set(sx, 0.24, sz);
          g.add(sp);
        }
      }
    }
    g.position.set(pt.pos.x, 0, pt.pos.z);
    scene.add(g);
    trapsOnPath.push({ type: trapId, mesh: g, x: pt.pos.x, z: pt.pos.z, charges: trapId === 'slow' ? 3 : 1, cooldown: 0 });
    showToast(`${spec.em} Đã đặt ${spec.name} lên đường!`, 1600);
    updateHud();
    renderPanel();
  }

  function triggerUltimateStrike() {
    st.ultCharge = 0;
    let hitCount = 0;
    for (const en of enemies) {
      if (en.dead) continue;
      hitCount++;
      const dmg = en.spec.boss ? 175 : 135;
      en.hp -= dmg * shieldMul(en);
      en.stunTimer = Math.max(en.stunTimer, en.spec.boss ? 2.6 : 1.8);
      spawnLightningBeam(en.mesh.position.x, en.mesh.position.z);
      spawnFxRing(en.mesh.position.x, en.mesh.position.z, 0xfacc15, 2.5, 0.45);
      if (en.hp <= 0) killEnemy(en);
    }
    showToast(`⚡ Mưa Sét Chiêu Cuối! Trúng ${hitCount} quái`, 2200);
    updateHud();
  }

  function killEnemy(en) {
    if (en.dead) return;
    en.dead = true;
    st.gold += en.spec.gold;
    en.actor?.legion?.die(); // ngã rồi lún xuống đất ở chỗ vừa đứng
    scene.remove(en.mesh);
    scene.remove(en.hpBar.group);
    const kp = en.mesh.position;
    vfx.burst({ x: kp.x, y: en.spec.h * 0.5, z: kp.z }, { elem: en.spec.boss ? 'ember' : 'shadow', count: en.spec.boss ? 40 : 16, speed: 3.2, size: 0.34, life: 0.7, up: 1.5 });
    vfx.rise(kp, { elem: 'holy', count: en.spec.boss ? 24 : 6, radius: 0.4, size: 0.24 });
    if (en.spec.boss) vfx.pillar(kp, { elem: 'holy', radius: 0.9, height: 8, life: 0.9 });
    updateHud();
  }

  function startNextWave(earlyBonus = false) {
    if (st.waveActive || st.over || st.wave >= WAVES.length) return;
    if (earlyBonus && st.waveCountdown > 1.5) {
      st.gold += 15;
    }
    const w = WAVES[st.wave];
    st.wave += 1;
    st.waveActive = true;
    st.waveCountdown = 0;
    st.spawnQueue = w.list.slice();
    st.spawnTimer = 0.2;
    showToast(earlyBonus ? `⚡ Gọi sớm +15 🪙 · ${w.name}` : `${w.name}`, 2000);
    updateHud();
  }

  function finishGame(won) {
    if (st.over) return;
    st.over = true;
    st.won = won;
    stopSpeech();
    if (st.micStop) { try { st.micStop(); } catch { } st.micStop = null; }
    const acc = st.answered ? st.correct / st.answered : 0;
    const ratio = won ? Math.max(0.35, acc * (0.6 + 0.4 * (st.lives / 10))) : (st.wave >= 3 ? acc * 0.45 : 0);
    const modal = document.createElement('div');
    modal.className = 'td-modal';
    modal.innerHTML = `
      <div class="td-card">
        <div style="font-size:2.3rem">${won ? '🏆' : '🛡️'}</div>
        <h3 style="margin:0">${won ? `Thắng ${mapDef.em} ${esc(mapDef.name)}!` : `Dừng ở Đợt ${st.wave}/${WAVES.length}`}</h3>
        <div class="small" style="color:#cbd5e1">
          Đúng <b>${st.correct}/${st.answered}</b> câu (${Math.round(acc * 100)}%) · Còn <b>${st.lives} ❤️</b>
        </div>
        <div id="td-reward-line" class="small" style="color:#fde047;font-weight:700">Đang tính thưởng…</div>
        <div class="row" style="margin-top:4px">
          ${won ? `<button class="btn grow" id="td-next-map">🗺️ Màn tiếp: ${nextMap.em} ${esc(nextMap.name)}</button>` : '<button class="btn grow" id="td-replay">Chơi lại</button>'}
          <button class="btn ghost" id="td-done">Về Trò chơi</button>
        </div>
      </div>
    `;
    wrap.appendChild(modal);
    const nextBtn = modal.querySelector('#td-next-map');
    if (nextBtn) nextBtn.onclick = () => { stopTd3d(); ctx.onMapChange?.(nextMap.id); mountTd3d(el, { ...ctx, mapId: nextMap.id }); };
    const replayBtn = modal.querySelector('#td-replay');
    if (replayBtn) replayBtn.onclick = () => { stopTd3d(); mountTd3d(el, ctx); };
    modal.querySelector('#td-done').onclick = () => { stopTd3d(); ctx.goBack?.(); };

    if (!st.rewarded && ctx.onFinish) {
      st.rewarded = true;
      Promise.resolve(ctx.onFinish({ won, wave: st.wave, lives: st.lives, correct: st.correct, answered: st.answered, ratio, bySk: st.bySk }))
        .then((msg) => {
          const rEl = modal.querySelector('#td-reward-line');
          if (rEl) rEl.textContent = msg || (st.correct > 0 ? 'Đã ghi nhận kết quả học!' : 'Cần trả lời đúng ít nhất 1 câu để nhận thưởng.');
        }).catch(() => {});
    }
  }

  function updateHud() {
    livesEl.textContent = `❤️ ${st.lives}`;
    goldEl.textContent = `🪙 ${st.gold}`;
    waveEl.textContent = `🌊 ${st.wave}/${WAVES.length}`;
    speedBtn.textContent = `${st.speed}x`;
    const pct = Math.min(100, Math.round(st.ultCharge));
    ultBtn.disabled = pct < 100 || st.over;
    ultBtn.textContent = pct >= 100 ? '⚡ DÙNG CHIÊU CUỐI!' : `⚡ Chiêu cuối ${pct}%`;
    if (st.waveActive) {
      startWaveBtn.style.display = 'none';
    } else if (st.wave < WAVES.length && !st.over) {
      startWaveBtn.style.display = 'inline-block';
      const sec = Math.max(0, Math.ceil(st.waveCountdown));
      startWaveBtn.textContent = `▶ Đợt ${st.wave + 1} (${sec}s · +15🪙)`;
    } else {
      startWaveBtn.style.display = 'none';
    }
  }

  function renderPanel() {
    if (st.over) return;

    // 1. Chế độ chọn Ô xây / Nâng cấp tháp
    if (st.panelMode === 'slot' && st.selectedSlot) {
      const slot = map.slots.find((s) => s.id === st.selectedSlot);
      const tw = towers.get(st.selectedSlot);
      if (!tw) {
        panelEl.innerHTML = `
          <div class="td-qhead">
            <span class="td-qbadge">🏗️ Xây tháp (Ô ${slot.id.toUpperCase()})</span>
            <button class="td-btn-sm" id="td-back-quiz">Về câu hỏi</button>
          </div>
          <div class="td-build-grid">
            ${Object.values(TOWERS).map((t) => {
              const cost = towerCost(t.id);
              return `<button class="td-tower-btn" data-td-build="${t.id}" ${st.gold < cost ? 'disabled' : ''}>
                <span style="font-size:1.3rem">${t.em}</span>
                <b>${t.name}</b>
                <small style="color:#fde047">🪙 ${cost}</small>
                <small>${t.skillLabel}</small>
              </button>`;
            }).join('')}
          </div>
          <div class="small" style="color:#94a3b8;text-align:center">Giá tháp tăng nhẹ theo số lượng & số đợt · Trả lời IELTS để kiếm +25 🪙/câu!</div>
        `;
        panelEl.querySelector('#td-back-quiz').onclick = () => { st.panelMode = 'quiz'; st.selectedSlot = null; map.hideRange(); renderPanel(); };
        panelEl.querySelectorAll('[data-td-build]').forEach((b) => {
          b.onclick = () => {
            const tId = b.dataset.tdBuild;
            const cost = towerCost(tId);
            if (st.gold < cost) return;
            st.gold -= cost;
            createTower(slot, tId, cost);
            st.panelMode = 'quiz';
            st.selectedSlot = null;
            map.hideRange();
            showToast(`Đã xây ${TOWERS[tId].em} ${TOWERS[tId].name} (-${cost} 🪙)`);
            updateHud();
            renderPanel();
          };
        });
      } else {
        const spec = TOWERS[tw.type];
        const canUp = tw.level < 3;
        const upCost = canUp ? spec.upCost[tw.level - 1] : 0;
        const sellVal = Math.round(tw.spent * 0.6);
        panelEl.innerHTML = `
          <div class="td-qhead">
            <span class="td-qbadge">${spec.em} ${spec.name} · Lv.${tw.level}</span>
            <button class="td-btn-sm" id="td-back-quiz">Về câu hỏi</button>
          </div>
          <div class="small" style="color:#cbd5e1">Sát thương: <b>${spec.dmg[tw.level - 1]}</b> · Tầm: <b>${spec.range[tw.level - 1]}m</b></div>
          <div class="small" style="color:#7dd3fc">✨ Skill: ${spec.skillDesc}</div>
          <div class="row">
            ${canUp ? `<button class="btn grow" id="td-up" ${st.gold < upCost ? 'disabled' : ''}>⬆️ Nâng Lv.${tw.level + 1} (🪙 ${upCost})</button>` : '<button class="btn grow" disabled>⭐ Đã tối đa Lv.3</button>'}
            <button class="btn ghost" id="td-sell">💰 Bán (+${sellVal})</button>
          </div>
        `;
        panelEl.querySelector('#td-back-quiz').onclick = () => { st.panelMode = 'quiz'; st.selectedSlot = null; map.hideRange(); renderPanel(); };
        const upBtn = panelEl.querySelector('#td-up');
        if (upBtn) upBtn.onclick = () => {
          if (!canUp || st.gold < upCost) return;
          st.gold -= upCost;
          tw.spent += upCost;
          tw.level += 1;
          tw.group.scale.setScalar(1 + (tw.level - 1) * 0.1);
          updateTowerStars(tw);
          spawnFxRing(tw.x, tw.z, 0xfacc15, 2.2, 0.4);
          showToast(`⬆️ ${spec.name} lên Lv.${tw.level}!`);
          map.showRange(tw.x, tw.z, spec.range[tw.level - 1]);
          updateHud();
          renderPanel();
        };
        panelEl.querySelector('#td-sell').onclick = () => {
          st.gold += sellVal;
          scene.remove(tw.group);
          towers.delete(tw.slotId);
          st.panelMode = 'quiz';
          st.selectedSlot = null;
          map.hideRange();
          showToast(`💰 Đã bán ${spec.name} (+${sellVal} 🪙)`);
          updateHud();
          renderPanel();
        };
      }
      return;
    }

    // 2. Chế độ nâng cấp nhanh mọi tháp đang có (1 chạm)
    if (st.panelMode === 'upgrades') {
      const list = [...towers.values()];
      panelEl.innerHTML = `
        <div class="td-qhead">
          <span class="td-qbadge">⬆️ Nâng cấp Tháp (${list.length} tháp)</span>
          <button class="td-btn-sm" id="td-back-quiz">Về câu hỏi</button>
        </div>
        ${list.length ? `<div class="td-opts">${list.map((tw) => {
          const sp = TOWERS[tw.type];
          const up = tw.level < 3 ? `⬆️ Lv.${tw.level + 1} (🪙 ${sp.upCost[tw.level - 1]})` : '⭐ MAX Lv.3';
          return `<button class="td-opt" data-td-pick-tw="${tw.slotId}">${sp.em} ${sp.name} Lv.${tw.level}<br><small style="color:#fde047">${up}</small></button>`;
        }).join('')}</div>` : '<div class="small" style="color:#94a3b8;text-align:center;padding:12px">Chưa có tháp nào — bấm 🏗️ Xây tháp để đặt tháp đầu tiên!</div>'}
      `;
      panelEl.querySelector('#td-back-quiz').onclick = () => { st.panelMode = 'quiz'; map.hideRange(); renderPanel(); };
      panelEl.querySelectorAll('[data-td-pick-tw]').forEach((b) => {
        b.onclick = () => selectSlot(b.dataset.tdPickTw);
      });
      return;
    }

    // 3. Chế độ mua Bẫy & Đạo cụ chiến trường (5 loại)
    if (st.panelMode === 'traps') {
      panelEl.innerHTML = `
        <div class="td-qhead">
          <span class="td-qbadge">💣 Bẫy & Đạo cụ (🪙 ${st.gold})</span>
          <button class="td-btn-sm" id="td-back-quiz">Về câu hỏi</button>
        </div>
        <div class="td-trap-grid">
          ${Object.values(TRAPS).map((tr) => `
            <button class="td-tower-btn" data-td-trap="${tr.id}" ${st.gold < tr.cost ? 'disabled' : ''}>
              <span style="font-size:1.2rem">${tr.em}</span>
              <b>${tr.name}</b>
              <small style="color:#fde047">🪙 ${tr.cost}</small>
              <small>${tr.desc}</small>
            </button>`).join('')}
        </div>
      `;
      panelEl.querySelector('#td-back-quiz').onclick = () => { st.panelMode = 'quiz'; renderPanel(); };
      panelEl.querySelectorAll('[data-td-trap]').forEach((b) => {
        b.onclick = () => deployTrap(b.dataset.tdTrap);
      });
      return;
    }

    // 4. Mặc định: Bảng câu hỏi Hybrid IELTS 4 lựa chọn + thanh công cụ nhanh (Xây / Nâng / Bẫy)
    const q = st.question;
    if (!q) return;
    panelEl.innerHTML = `
      <div class="td-qhead">
        <span class="td-qbadge">${esc(q.badge)}</span>
        <div class="td-tools">
          ${q.speakText ? '<button class="td-btn-sm" id="td-say" aria-label="Nghe lại từ">🔊</button>' : ''}
          <button class="td-btn-sm" id="td-quick-slot">🏗️ Xây</button>
          <button class="td-btn-sm" id="td-open-up">⬆️ Nâng</button>
          <button class="td-btn-sm" id="td-open-traps">💣 Bẫy</button>
        </div>
      </div>
      <div class="td-qprompt">${esc(q.prompt)}</div>
      <div class="td-qsub">${esc(q.sub || '')}</div>
      <div class="td-opts">
        ${q.options.map((op, i) => `<button class="td-opt" data-td-opt="${i}">${esc(op)}</button>`).join('')}
      </div>
    `;
    const sayBtn = panelEl.querySelector('#td-say');
    if (sayBtn) sayBtn.onclick = () => speak(q.speakText);
    if (q.kind === 'frost' && q.speakText) speak(q.speakText);

    panelEl.querySelector('#td-quick-slot').onclick = () => {
      const free = map.slots.find((s) => !towers.has(s.id)) || map.slots[0];
      selectSlot(free.id);
    };
    panelEl.querySelector('#td-open-up').onclick = () => { st.panelMode = 'upgrades'; renderPanel(); };
    panelEl.querySelector('#td-open-traps').onclick = () => { st.panelMode = 'traps'; renderPanel(); };

    panelEl.querySelectorAll('[data-td-opt]').forEach((b) => {
      b.onclick = () => {
        if (st.qLocked || st.over) return;
        st.qLocked = true;
        const idx = Number(b.dataset.tdOpt);
        const ok = idx === q.answerIdx;
        st.answered += 1;
        if (ok) {
          b.classList.add('ok');
          st.correct += 1;
          st.bySk[q.sk] = (st.bySk[q.sk] || 0) + 1;
          st.gold += 25;
          st.overcharge[q.kind] = 4.5;
          st.ultCharge = Math.min(100, st.ultCharge + 25);
          showToast(`✅ +25 🪙 · Overcharge ${TOWERS[q.kind].em} ${TOWERS[q.kind].name}!`, 1400);
        } else {
          b.classList.add('bad');
          const rightBtn = panelEl.querySelector(`[data-td-opt="${q.answerIdx}"]`);
          if (rightBtn) rightBtn.classList.add('ok');
          st.hasteTimer = 2.0;
          if (q.card && ctx.onWrongCard) ctx.onWrongCard(q.card);
          showToast(`❌ Đáp án: ${q.answerText} (quái tăng tốc 2s)`, 1800);
        }
        updateHud();
        setTimeout(() => {
          if (st.over) return;
          st.qLocked = false;
          st.question = buildTdQuestion(pool);
          if (st.panelMode === 'quiz') renderPanel();
        }, ok ? 450 : 1100);
      };
    });
  }

  // === Chiêu cuối Phát âm (đã sửa đọc đúng rec.done.alts + phản hồi tức thì đúng/sai/lỗi micro) ===
  function openUltimateModal() {
    if (st.ultCharge < 100 || st.over || st.ultModal) return;
    st.ultModal = true;
    st.paused = true;
    st.ultChallenge = buildUltimateChallenge(pool);
    const ch = st.ultChallenge;
    let feedbackHtml = '<span style="color:#94a3b8">Bấm nút Micro, đọc rõ 1 lần rồi dừng (ngưỡng ≥ 75%)</span>';
    let micTimer = null;

    const modal = document.createElement('div');
    modal.className = 'td-modal';
    modal.id = 'td-ult-modal';

    const stopActiveMic = () => {
      if (micTimer) { clearTimeout(micTimer); micTimer = null; }
      if (st.micStop) { try { st.micStop(); } catch { } st.micStop = null; }
      st.ultListening = false;
    };

    const closeModal = () => {
      stopActiveMic();
      st.ultModal = false;
      st.paused = false;
      modal.remove();
    };

    const renderUlt = () => {
      const useMic = st.ultMode === 'mic' && SR;
      modal.innerHTML = `
        <div class="td-card">
          <div style="font-size:1.55rem;font-weight:800">⚡ CHIÊU CUỐI · MƯA SÉT</div>
          <div class="small" style="color:#94a3b8">${useMic ? 'Đọc chuẩn từ dưới đây bằng Micro để gọi Sét dọn quái' : 'Chế độ yên tĩnh: Gõ chính xác từ tiếng Anh (không gợi ý)'}</div>
          <div style="font-size:1.45rem;font-weight:800;color:#fde047">${useMic ? esc(ch.front) : esc(ch.back || 'Gõ từ tiếng Anh')}</div>
          <div class="small" style="color:#cbd5e1">${useMic ? `${esc(ch.ipa)} · ${esc(ch.back)}` : `Nghe phát âm để nhớ mặt chữ (${ch.front.length} ký tự)`}</div>
          <div style="display:flex;justify-content:center;gap:8px">
            <button class="td-btn-sm" id="td-ult-say">🔊 Nghe mẫu</button>
            <button class="td-btn-sm" id="td-ult-toggle">${useMic ? '⌨️ Chuyển sang Gõ từ' : (SR ? '🎙️ Chuyển sang Micro' : '⌨️ Chế độ Gõ từ')}</button>
          </div>
          ${useMic ? `
            <button class="btn" id="td-ult-mic">${st.ultListening ? '⏹️ Đang nghe… (bấm để dừng)' : '🎙️ Bấm để đọc'}</button>
            <div class="small" id="td-ult-msg" style="min-height:34px;line-height:1.35">${feedbackHtml}</div>
          ` : `
            <input class="td-input" id="td-ult-input" placeholder="Gõ từ tiếng Anh..." autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
            <button class="btn" id="td-ult-submit">⚡ Kích hoạt Chiêu cuối</button>
            <div class="small" id="td-ult-msg" style="min-height:24px;color:#fda4af"></div>
          `}
          <button class="btn ghost" id="td-ult-cancel">Đóng</button>
        </div>
      `;
      modal.querySelector('#td-ult-say').onclick = () => speak(ch.front);
      modal.querySelector('#td-ult-cancel').onclick = closeModal;
      modal.querySelector('#td-ult-toggle').onclick = () => {
        stopActiveMic();
        st.ultMode = st.ultMode === 'mic' ? 'type' : (SR ? 'mic' : 'type');
        renderUlt();
      };
      if (useMic) {
        modal.querySelector('#td-ult-mic').onclick = async () => {
          if (st.ultListening) { stopActiveMic(); renderUlt(); return; }
          stopSpeech();
          st.ultListening = true;
          feedbackHtml = `<span style="color:#7dd3fc">🎙️ Đang nghe bạn đọc <b>“${esc(ch.front)}”</b>… hãy nói rõ rồi dừng!</span>`;
          renderUlt();
          try {
            const rec = recognize({ continuous: false });
            st.micStop = rec.stop;
            micTimer = setTimeout(() => { try { rec.stop(); } catch { } }, 6000);
            const res = await rec.done;
            stopActiveMic();
            if (!st.ultModal) return;

            if (res?.error === 'not-allowed' || res?.error === 'service-not-allowed') {
              feedbackHtml = '<span style="color:#fda4af">🔒 Trình duyệt chưa cấp quyền Micro. Bấm <b>⌨️ Chuyển sang Gõ từ</b> ở trên để dùng ngay!</span>';
              renderUlt();
              return;
            }
            const alts = (res?.alts || []).filter(Boolean);
            if (!alts.length) {
              feedbackHtml = '<span style="color:#fde047">🔇 Chưa nghe rõ giọng bạn — thử đọc to hơn hoặc bấm <b>⌨️ Gõ từ</b>!</span>';
              renderUlt();
              return;
            }
            let best = { ok: false, pct: 0, heard: alts[0] };
            for (const alt of alts) {
              const m = matchWordFuzzy(alt, ch.front);
              if (m.pct > best.pct) best = { ...m, heard: alt };
            }
            if (best.ok) {
              feedbackHtml = `<span style="color:#86efac">✅ Chuẩn (${best.pct}%)! Máy nghe: <b>“${esc(best.heard)}”</b> — ⚡ KÍCH HOẠT MƯA SÉT!</span>`;
              renderUlt();
              st.bySk.pro += 1;
              setTimeout(() => {
                if (st.ultModal) { closeModal(); triggerUltimateStrike(); }
              }, 550);
            } else {
              feedbackHtml = `<span style="color:#fda4af">❌ Chưa đúng (${best.pct}%) — máy nghe thành <b>“${esc(best.heard)}”</b>. Đọc lại rõ âm cuối hoặc bấm <b>⌨️ Gõ từ</b>!</span>`;
              renderUlt();
            }
          } catch {
            stopActiveMic();
            feedbackHtml = '<span style="color:#fda4af">⚠️ Không mở được Micro lúc này — bấm <b>⌨️ Chuyển sang Gõ từ</b> để dùng ngay!</span>';
            if (st.ultModal) renderUlt();
          }
        };
      } else {
        const inp = modal.querySelector('#td-ult-input');
        const checkType = () => {
          const val = (inp?.value || '').trim();
          const m = matchWordFuzzy(val, ch.front);
          if (m.ok) {
            st.bySk.pro += 1;
            closeModal();
            triggerUltimateStrike();
          } else {
            const msgEl = modal.querySelector('#td-ult-msg');
            if (msgEl) msgEl.textContent = `❌ Chưa khớp (gợi ý chữ đầu: “${ch.front.slice(0, 2)}…”)`;
          }
        };
        modal.querySelector('#td-ult-submit').onclick = checkType;
        inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkType(); });
        setTimeout(() => inp?.focus(), 60);
      }
    };

    wrap.appendChild(modal);
    renderUlt();
    speak(ch.front);
  }

  function selectSlot(slotId) {
    st.selectedSlot = slotId;
    st.panelMode = 'slot';
    const slot = map.slots.find((s) => s.id === slotId);
    const tw = towers.get(slotId);
    if (slot) {
      const r = tw ? TOWERS[tw.type].range[tw.level - 1] : 2.1;
      map.showRange(slot.x, slot.z, r);
    }
    renderPanel();
  }

  const onStagePointerDown = (e) => {
    if (e.target !== renderer.domElement || st.over || st.ultModal) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hitTargets = [];
    for (const s of map.slotMeshes) {
      hitTargets.push(s.pad, s.ring);
      if (s.visual) s.visual.traverse((m) => { if (m.isMesh) hitTargets.push(m); });
    }
    for (const tw of towers.values()) {
      tw.group.traverse((m) => { if (m.isMesh) hitTargets.push(m); });
    }
    const hits = raycaster.intersectObjects(hitTargets, false);
    if (hits.length && hits[0].object.userData?.slotId) {
      selectSlot(hits[0].object.userData.slotId);
    } else if (st.panelMode === 'slot') {
      st.panelMode = 'quiz';
      st.selectedSlot = null;
      map.hideRange();
      renderPanel();
    }
  };
  renderer.domElement.addEventListener('pointerdown', onStagePointerDown);

  const onResize = () => {
    const w = stageEl.clientWidth || 390;
    const h = stageEl.clientHeight || 360;
    camera.aspect = w / Math.max(1, h);
    // Giữ cả cổng và các ô ngoài rìa trên màn dọc, tránh kéo camera quá xa ở màn rộng.
    camera.fov = Math.max(40, THREE.MathUtils.radToDeg(2 * Math.atan(0.46 / camera.aspect)));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    vfx.resize(h);
  };
  onResize();
  window.addEventListener('resize', onResize);

  speedBtn.onclick = () => { st.speed = st.speed === 1 ? 2 : 1; updateHud(); };
  startWaveBtn.onclick = () => startNextWave(true);
  ultBtn.onclick = openUltimateModal;
  exitBtn.onclick = () => { stopTd3d(); ctx.goBack?.(); };

  let rafId = 0;
  let lastT = performance.now();
  let lastHudSec = -1;
  const tmpPos = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

  function fireProjectile(tw, target, spec, boosted, extraDelay = 0) {
    const dmg = spec.dmg[tw.level - 1] * (boosted ? 1.8 : 1);
    const projGroup = new THREE.Group();
    if (tw.type === 'archer') {
      // Mũi tên dài phát sáng
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.85, 5),
        new THREE.MeshBasicMaterial({ color: boosted ? 0xfef08a : 0x38bdf8 }),
      );
      shaft.rotation.x = Math.PI / 2;
      projGroup.add(shaft);
    } else if (tw.type === 'frost') {
      // Tinh thể băng xoay
      const cry = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      );
      projGroup.add(cry);
    } else {
      // Cầu lửa
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      projGroup.add(ball);
    }
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: spriteGlowTex, color: boosted ? 0xfacc15 : spec.color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    halo.scale.setScalar(tw.type === 'cannon' ? 1.25 : 0.8);
    projGroup.add(halo);
    projGroup.position.set(tw.x, spec.heroY + 1.1, tw.z);
    scene.add(projGroup);
    projectiles.push({
      mesh: projGroup, target, dmg, type: tw.type, speed: tw.type === 'archer' ? 16 : 12.5,
      spec, boosted, level: tw.level, delay: extraDelay, startY: spec.heroY + 1.1, progress: 0,
      startPos: new THREE.Vector3(tw.x, spec.heroY + 1.1, tw.z),
    });
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const rawDt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (st.toastUntil && now > st.toastUntil) {
      st.toastUntil = 0;
      toastEl.style.display = 'none';
    }

    if (!st.paused && !st.over) {
      const dt = rawDt * st.speed;

      map.gateCrystal.rotation.y += dt * 1.6;
      map.gateCrystal.position.y = 3.65 + Math.sin(now * 0.003) * 0.16;
      map.portal.material.opacity = 0.45 + Math.sin(now * 0.005) * 0.18;
      for (let i = 0; i < map.clouds.length; i++) {
        map.clouds[i].position.x += dt * (0.28 + i * 0.08);
        if (map.clouds[i].position.x > 16) map.clouds[i].position.x = -16;
      }

      // Đếm lùi tự động giữa các đợt
      if (!st.waveActive && st.wave < WAVES.length) {
        st.waveCountdown -= rawDt; // đếm theo thời gian thực để người chơi dễ căn
        const sec = Math.max(0, Math.ceil(st.waveCountdown));
        if (sec !== lastHudSec) { lastHudSec = sec; updateHud(); }
        if (st.waveCountdown <= 0) startNextWave(false);
      }

      for (const k of ['archer', 'frost', 'cannon']) {
        if (st.overcharge[k] > 0) st.overcharge[k] = Math.max(0, st.overcharge[k] - dt);
      }
      if (st.hasteTimer > 0) st.hasteTimer = Math.max(0, st.hasteTimer - dt);

      if (st.waveActive && st.spawnQueue.length) {
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          spawnEnemy(st.spawnQueue.shift());
          st.spawnTimer = WAVES[st.wave - 1].gap;
        }
      }

      // Cập nhật quái + kích hoạt Bẫy trên đường
      let aliveCount = 0;
      for (const en of enemies) {
        if (en.dead) continue;
        aliveCount++;
        en.actor?.update?.(dt);
        if (en.actor?.legion && en.hp < en.lastHp) en.actor.legion.hurt();
        en.lastHp = en.hp;
        if (en.slowTimer > 0) en.slowTimer = Math.max(0, en.slowTimer - dt);
        mobSkills(en, dt);
        if (en.stunTimer > 0) {
          en.stunTimer = Math.max(0, en.stunTimer - dt);
          continue;
        }
        const slowMul = en.slowTimer > 0 ? 0.52 : 1;
        const hasteMul = st.hasteTimer > 0 ? 1.35 : 1;
        en.dist += en.spec.speed * slowMul * hasteMul * (en.enraged ? 1.35 : 1) * dt;
        const step = map.samplePath(en.dist, tmpPos, tmpDir);
        en.mesh.position.copy(step.pos);
        en.mesh.rotation.y = Math.atan2(step.dir.x, step.dir.z);
        en.hpBar.group.position.set(step.pos.x, en.spec.h + 0.5, step.pos.z);
        en.hpBar.group.lookAt(camera.position);
        const ratio = Math.max(0.01, en.hp / en.maxHp);
        en.hpBar.fg.scale.x = ratio;
        en.hpBar.fg.position.x = -(en.hpBar.maxW * (1 - ratio)) / 2;

        if (step.done) {
          en.dead = true;
          en.actor?.legion?.remove();
          scene.remove(en.mesh);
          scene.remove(en.hpBar.group);
          st.lives = Math.max(0, st.lives - en.spec.dmg);
          showToast(`💥 Quái lọt cổng! -${en.spec.dmg} ❤️`, 1400);
          updateHud();
          if (st.lives <= 0) finishGame(false);
        }
      }

      // Kiểm tra Bẫy đặt trên đường
      for (let i = trapsOnPath.length - 1; i >= 0; i--) {
        const tr = trapsOnPath[i];
        if (tr.cooldown > 0) { tr.cooldown -= dt; continue; }
        let triggered = false;
        for (const en of enemies) {
          if (en.dead) continue;
          if (Math.hypot(en.mesh.position.x - tr.x, en.mesh.position.z - tr.z) <= 1.25) {
            triggered = true;
            break;
          }
        }
        if (triggered) {
          tr.charges -= 1;
          tr.cooldown = 0.9;
          if (tr.type === 'slow') {
            spawnFxRing(tr.x, tr.z, 0x84cc16, 2.5, 0.38);
            for (const en of enemies) {
              if (!en.dead && Math.hypot(en.mesh.position.x - tr.x, en.mesh.position.z - tr.z) <= 2.6) {
                en.slowTimer = Math.max(en.slowTimer, 4.0);
              }
            }
          } else if (tr.type === 'freeze') {
            spawnIceSpikes(tr.x, tr.z);
            spawnFxRing(tr.x, tr.z, 0x38bdf8, 2.8, 0.42);
            for (const en of enemies) {
              if (!en.dead && Math.hypot(en.mesh.position.x - tr.x, en.mesh.position.z - tr.z) <= 2.8) {
                en.stunTimer = Math.max(en.stunTimer, en.spec.boss ? 1.5 : 3.0);
                en.slowTimer = Math.max(en.slowTimer, 4.0);
              }
            }
          } else if (tr.type === 'pit') {
            spawnFxRing(tr.x, tr.z, 0xef4444, 2.2, 0.35);
            for (const en of enemies) {
              if (!en.dead && Math.hypot(en.mesh.position.x - tr.x, en.mesh.position.z - tr.z) <= 1.65) {
                const dmg = Math.round(en.maxHp * (en.spec.boss ? 0.15 : 0.45));
                en.hp -= dmg;
                if (en.spec.boss) en.stunTimer = Math.max(en.stunTimer, 1.5);
                if (en.hp <= 0) killEnemy(en);
              }
            }
          }
          if (tr.charges <= 0) {
            scene.remove(tr.mesh);
            trapsOnPath.splice(i, 1);
          }
        }
      }

      // Cập nhật Đá Lăn ngược đường
      for (let i = boulders.length - 1; i >= 0; i--) {
        const b = boulders[i];
        b.dist -= b.speed * dt;
        const step = map.samplePath(Math.max(0, b.dist), tmpPos, tmpDir);
        b.mesh.position.set(step.pos.x, 0.72, step.pos.z);
        b.mesh.rotation.x -= dt * 5.2;
        b.mesh.rotation.z += dt * 3.1;
        for (const en of enemies) {
          if (en.dead || b.hitIds.has(en)) continue;
          if (Math.hypot(en.mesh.position.x - step.pos.x, en.mesh.position.z - step.pos.z) <= 1.55) {
            b.hitIds.add(en);
            en.hp -= 110;
            en.stunTimer = Math.max(en.stunTimer, 1.2);
            spawnFxRing(en.mesh.position.x, en.mesh.position.z, 0xd6d3d1, 1.6, 0.25);
            if (en.hp <= 0) killEnemy(en);
          }
        }
        if (b.dist <= 0.2) {
          spawnFxRing(step.pos.x, step.pos.z, 0xa8a29e, 2.0, 0.35);
          scene.remove(b.mesh);
          boulders.splice(i, 1);
        }
      }

      // Kết thúc đợt -> tự bật đếm lùi 10s cho đợt tiếp theo
      if (st.waveActive && !st.spawnQueue.length && aliveCount === 0 && !st.over) {
        st.waveActive = false;
        st.gold += 20;
        if (st.wave >= WAVES.length) {
          finishGame(true);
        } else {
          st.waveCountdown = 10;
          showToast(`✨ Xong Đợt ${st.wave}! +20 🪙 · Đợt ${st.wave + 1} sau 10s`, 2200);
          updateHud();
        }
      }

      // Cập nhật Tháp + Skill đặc biệt từng hệ
      for (const tw of towers.values()) {
        tw.actor?.update?.(dt);
        if (tw.starGroup) tw.starGroup.rotation.y += dt * 2.2;
        const spec = TOWERS[tw.type];
        const boosted = st.overcharge[tw.type] > 0;
        tw.aura.material.color.setHex(boosted ? 0xfacc15 : spec.color);
        tw.aura.scale.setScalar(boosted ? 1.15 + Math.sin(now * 0.014) * 0.08 : 1);

        if (tw.stunT > 0) { tw.stunT -= dt; continue; } // bị boss làm choáng
        // Tháp cấp 3: hạt sáng bốc lên liên tục; Overcharge: phù chú vàng
        tw.fxT = (tw.fxT || 0) - dt;
        if (tw.fxT <= 0 && (tw.level >= 3 || boosted)) {
          tw.fxT = 0.45;
          vfx.rise({ x: tw.x, y: 0.2, z: tw.z }, { elem: boosted ? 'holy' : TW_ELEM[tw.type], count: 3, radius: 0.8, size: 0.26, life: 0.9 });
        }
        tw.cd -= dt;
        if (tw.cd > 0) continue;
        const range = spec.range[tw.level - 1];
        let target = null;
        let bestDist = -1;
        for (const en of enemies) {
          if (en.dead) continue;
          const dx = en.mesh.position.x - tw.x;
          const dz = en.mesh.position.z - tw.z;
          if (dx * dx + dz * dz <= range * range && en.dist > bestDist) {
            bestDist = en.dist;
            target = en;
          }
        }
        if (target) {
          tw.cd = spec.rate[tw.level - 1] * (boosted ? 0.72 : 1);
          if (tw.heroObj) {
            tw.heroObj.rotation.y = Math.atan2(target.mesh.position.x - tw.x, target.mesh.position.z - tw.z);
          }
          tw.actor?.play?.(spec.atkAnim, { once: true, speed: 1.5, then: () => tw.actor?.play?.('Idle') });
          fireProjectile(tw, target, spec, boosted, 0);
          vfx.flash({ x: tw.x, y: spec.heroY + 1.1, z: tw.z }, { elem: boosted ? 'holy' : TW_ELEM[tw.type], size: 1.3, life: 0.18 });
          if (tw.level >= 2) vfx.sigil({ x: tw.x, y: 0.02, z: tw.z }, { elem: TW_ELEM[tw.type], radius: 0.95, life: 0.5 });
          // Skill Liên Hoàn Tiễn của Tháp Cung (Lv3 hoặc khi Overcharge bắn thêm mũi tên!)
          if (tw.type === 'archer' && (tw.level >= 3 || boosted)) {
            fireProjectile(tw, target, spec, boosted, 0.12);
          }
        }
      }

      // Cập nhật Đạn bay + Hiệu ứng trúng đích đặc trưng
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        if (p.delay > 0) { p.delay -= dt; continue; }
        if (p.target.dead) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
          continue;
        }
        const tx = p.target.mesh.position.x;
        const ty = p.target.spec.h * 0.55;
        const tz = p.target.mesh.position.z;
        const dx = tx - p.mesh.position.x;
        const dy = ty - p.mesh.position.y;
        const dz = tz - p.mesh.position.z;
        const d = Math.hypot(dx, dy, dz);
        if (p.type === 'archer') p.mesh.lookAt(tx, ty, tz);
        if (p.type === 'frost') p.mesh.rotation.y += dt * 8;

        if (d < 0.48) {
          if (p.spec.aoe) {
            // Skill Tháp Pháo: Cột lửa + sóng nổ AOE
            spawnFirePillar(tx, tz, p.spec.aoe);
            for (const en of enemies) {
              if (en.dead) continue;
              const ed = Math.hypot(en.mesh.position.x - tx, en.mesh.position.z - tz);
              if (ed <= p.spec.aoe) {
                en.hp -= p.dmg * shieldMul(en);
                if (en.hp <= 0) killEnemy(en);
              }
            }
          } else {
            const armorMul = p.target.spec.armor ? (1 - p.target.spec.armor) : 1;
            p.target.hp -= p.dmg * armorMul * shieldMul(p.target);
            vfx.burst({ x: tx, y: ty, z: tz }, { elem: p.type === 'frost' ? 'ice' : 'tide', count: 9, speed: 3, size: 0.26, life: 0.35 });
            if (p.type === 'archer' && (p.boosted || p.level >= 3)) spawnCritStar(tx, ty + 0.3, tz);
            if (p.spec.slow) {
              // Skill Tháp Băng: Trụ băng chồi đất + vòng tuyết (Lv3 đóng băng cứng)
              p.target.slowTimer = Math.max(p.target.slowTimer, p.spec.slowSec);
              if (p.level >= 3 || p.boosted) p.target.stunTimer = Math.max(p.target.stunTimer, 0.8);
              spawnIceSpikes(tx, tz);
              spawnFxRing(tx, tz, 0x7dd3fc, 1.35, 0.28);
            }
            if (p.target.hp <= 0) killEnemy(p.target);
          }
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        } else {
          vfx.spark(p.mesh.position, { elem: p.boosted ? 'holy' : TW_ELEM[p.type], size: p.type === 'cannon' ? 0.5 : 0.3, life: p.type === 'cannon' ? 0.45 : 0.28, jitter: 0.5 });
          const step = Math.min(d, p.speed * dt);
          p.mesh.position.x += (dx / d) * step;
          p.mesh.position.z += (dz / d) * step;
          if (p.type === 'cannon') {
            // Cầu lửa bay parabol cong đẹp mắt
            p.progress = Math.min(1, p.progress + dt * 2.2);
            p.mesh.position.y = THREE.MathUtils.lerp(p.startY, ty, p.progress) + Math.sin(p.progress * Math.PI) * 1.85;
          } else {
            p.mesh.position.y += (dy / d) * step;
          }
        }
      }

      for (let i = effects.length - 1; i >= 0; i--) {
        const fx = effects[i];
        fx.t += dt;
        const k = Math.min(1, fx.t / fx.dur);
        if (fx.isGroup) {
          fx.mesh.scale.setScalar(0.6 + k * 0.6);
          if (fx.mat) fx.mat.opacity = 1 - k;
        } else if (fx.isBeam) {
          fx.mesh.scale.set(1 - k * 0.55, 1 + k * 0.2, 1 - k * 0.55);
          fx.mesh.material.opacity = 1 - k;
        } else {
          fx.mesh.scale.setScalar(1 + k * (fx.maxScale || 1.5));
          fx.mesh.material.opacity = 1 - k;
        }
        if (fx.t >= fx.dur) {
          scene.remove(fx.mesh);
          effects.splice(i, 1);
        }
      }
    }

    vfx.update(st.paused ? 0 : rawDt * st.speed);
    legion.update(st.paused ? 0 : rawDt * st.speed);
    SG_UNIFORMS.uTime.value = now / 1000;
    renderer.render(scene, camera);
  }

  activeCleanup = () => {
    map.dispose();
    vfx.dispose();
    legion.dispose();
    cancelAnimationFrame(rafId);
    stopSpeech();
    if (st.micStop) { try { st.micStop(); } catch { } st.micStop = null; }
    window.removeEventListener('resize', onResize);
    renderer.domElement.removeEventListener('pointerdown', onStagePointerDown);
    renderer.dispose();
    wrap.remove();
  };

  updateHud();
  renderPanel();
  rafId = requestAnimationFrame(tick);
}
