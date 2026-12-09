// 3D Tower Defense — Thủ Thành Ngôn Ngữ (Phase 8 · v1.51.0).
// Dùng chung hệ thống đồ hoạ 3D từ Thế giới 3D: KayKit Adventurers/Skeletons (assets/w3d/*.glb),
// cảnh quan world.glb, kiến trúc tháp/cổng thành dựng bằng Blender (td_props.glb), ánh sáng ban ngày & đổ bóng mềm.
import * as THREE from 'three';
import { buildTdMap, SLOTS, samplePath, cloneTdProp } from './td/map.js';
import { loadTdPool, buildTdQuestion, buildUltimateChallenge, matchWordFuzzy } from './td/quiz.js';
import { loadActors, loadMobs, makeActor } from './w3d/actors.js';
import { blobTex, glowTex } from './w3d/scenery.js';
import { speak, stopSpeech, recognize, SR } from './speech.js';
import { esc } from './utils.js';

const TOWERS = {
  archer: {
    id: 'archer', em: '🏹', name: 'Tháp Cung', cls: 'rogue', baseProp: 'td_base_archer', heroY: 1.04,
    gear: { r: '2H_Crossbow' }, atkAnim: '1H_Ranged_Shoot', color: 0x38bdf8,
    cost: 50, upCost: [60, 90], dmg: [18, 28, 42], range: [4.5, 5.0, 5.6], rate: [0.68, 0.55, 0.44],
    skillLabel: 'Từ vựng', desc: 'Bắn nhanh · đơn mục tiêu',
  },
  frost: {
    id: 'frost', em: '❄️', name: 'Tháp Băng', cls: 'mage', baseProp: 'td_base_frost', heroY: 1.02,
    gear: { r: '2H_Staff' }, atkAnim: 'Spellcast_Shoot', color: 0x60a5fa,
    cost: 65, upCost: [70, 100], dmg: [13, 21, 32], range: [4.2, 4.7, 5.2], rate: [1.05, 0.9, 0.78],
    slow: 0.42, slowSec: 2.5, skillLabel: 'Nghe HD', desc: 'Làm chậm đàn quái 40%',
  },
  cannon: {
    id: 'cannon', em: '🔥', name: 'Tháp Pháo', cls: 'barbarian', baseProp: 'td_base_cannon', heroY: 1.02,
    gear: { r: '2H_Axe' }, atkAnim: '2H_Melee_Attack_Spin', color: 0xf97316,
    cost: 80, upCost: [85, 115], dmg: [30, 48, 72], range: [4.0, 4.4, 4.9], rate: [1.45, 1.25, 1.05],
    aoe: 1.9, skillLabel: 'Ngữ pháp', desc: 'Nổ lan AOE · phá giáp',
  },
};

const MOB_TYPES = {
  minion: { cls: 'skel_minion', gear: { r: 'Skeleton_Blade' }, hp: 58, speed: 2.05, gold: 10, dmg: 1, h: 1.55, color: 0xe2e8f0 },
  rogue: { cls: 'skel_rogue', gear: { r: 'Skeleton_Crossbow' }, hp: 72, speed: 2.65, gold: 13, dmg: 1, h: 1.6, color: 0x94a3b8 },
  warrior: { cls: 'skel_warrior', gear: { r: 'Skeleton_Axe', l: 'Skeleton_Shield_Large_B' }, hp: 145, speed: 1.45, gold: 18, dmg: 2, h: 1.85, color: 0xfbbf24, armor: 0.25 },
  mage: { cls: 'skel_mage', gear: { r: 'Skeleton_Staff' }, hp: 110, speed: 1.85, gold: 16, dmg: 2, h: 1.75, color: 0xc084fc, tint: '#e4d4ff' },
  boss: { cls: 'skel_warrior', gear: { r: 'Skeleton_Axe', l: 'Skeleton_Shield_Large_B' }, hp: 620, speed: 1.05, gold: 80, dmg: 5, h: 2.95, color: 0xef4444, tint: '#fca5a5', armor: 0.2, boss: true },
};

const WAVES = [
  { name: 'Đợt 1 · Trinh sát xương', list: Array(6).fill('minion'), gap: 1.35 },
  { name: 'Đợt 2 · Đột kích nhanh', list: ['minion', 'rogue', 'minion', 'rogue', 'minion', 'rogue', 'minion', 'minion'], gap: 1.15 },
  { name: 'Đợt 3 · Vệ binh thiết giáp', list: ['warrior', 'minion', 'warrior', 'minion', 'warrior', 'warrior', 'minion', 'warrior'], gap: 1.25 },
  { name: 'Đợt 4 · Binh đoàn ma thuật', list: ['warrior', 'mage', 'rogue', 'warrior', 'mage', 'rogue', 'warrior', 'mage', 'rogue', 'mage', 'warrior'], gap: 1.0 },
  { name: 'Đợt 5 · BOSS Thành Cổ', list: ['warrior', 'mage', 'warrior', 'mage', 'boss', 'warrior', 'mage'], gap: 1.25 },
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

  const st = {
    lives: 10,
    gold: 110,
    wave: 0,
    waveActive: false,
    spawnQueue: [],
    spawnTimer: 0,
    speed: 1,
    paused: false,
    over: false,
    won: false,
    selectedSlot: null,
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
    toastText: '',
    toastUntil: 0,
  };

  const towers = new Map();
  const enemies = [];
  const projectiles = [];
  const effects = [];
  let actorsReady = false;
  let mobsReady = false;

  const wrap = document.createElement('div');
  wrap.className = 'td-wrap';
  wrap.innerHTML = `
    <div class="td-stage" id="td-stage">
      <div class="td-hud">
        <span class="td-pill" id="td-lives">❤️ 10</span>
        <span class="td-pill" id="td-gold">🪙 110</span>
        <span class="td-pill" id="td-wave">🌊 0/${WAVES.length}</span>
        <span class="td-pill" id="td-acc">🎯 0/0</span>
        <span style="flex:1"></span>
        <button class="td-btn-sm" id="td-speed">1x</button>
        <button class="td-btn-sm" id="td-exit">← Thoát</button>
      </div>
      <div class="td-toast" id="td-toast" style="display:none"></div>
      <div class="td-wave-bar">
        <button class="td-ult-btn" id="td-ult" disabled>⚡ Chiêu cuối 0%</button>
        <button class="td-start-wave" id="td-start-wave">▶ Bắt đầu Đợt 1</button>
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
  const accEl = wrap.querySelector('#td-acc');
  const speedBtn = wrap.querySelector('#td-speed');
  const exitBtn = wrap.querySelector('#td-exit');
  const ultBtn = wrap.querySelector('#td-ult');
  const startWaveBtn = wrap.querySelector('#td-start-wave');

  function showToast(msg, ms = 1800) {
    st.toastText = msg;
    st.toastUntil = performance.now() + ms;
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
  }

  // Cảnh ban ngày tươi sáng đồng bộ Thế giới 3D (world3d.js)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9dbf2);
  scene.fog = new THREE.Fog(0xc6e2f5, 25, 58);

  const camera = new THREE.PerspectiveCamera(40, Math.max(1, stageEl.clientWidth) / Math.max(1, stageEl.clientHeight), 0.1, 90);
  camera.position.set(0, 17.8, 15.2);
  camera.lookAt(0, 0.3, 0.1);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageEl.clientWidth || 390, stageEl.clientHeight || 380);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stageEl.insertBefore(renderer.domElement, stageEl.firstChild);

  const hemi = new THREE.HemisphereLight(0xf0f7ff, 0x6b8e5a, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff5e0, 1.3);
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

  const shadowTex = blobTex();
  const spriteGlowTex = glowTex();
  const map = buildTdMap(scene);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  // Nạp đầy đủ nhân vật & quái KayKit 3D giống world3d.js (loadMobs phải chạy sau loadActors để có CLIPS/ARMS)
  loadActors(['rogue', 'mage', 'barbarian']).then(() => {
    actorsReady = true;
    for (const tw of towers.values()) {
      if (tw.fallback) attachHeroToTower(tw);
    }
    return loadMobs(['skel_minion', 'skel_rogue', 'skel_warrior', 'skel_mage']);
  }).then(() => {
    mobsReady = true;
  }).catch(() => {});

  function attachHeroToTower(tw) {
    const spec = TOWERS[tw.type];
    let actor = null;
    let fallback = true;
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
    if (tw.heroObj) tw.group.remove(tw.heroObj);
    actor.obj.position.set(0, spec.heroY, 0);
    tw.group.add(actor.obj);
    tw.heroObj = actor.obj;
    tw.actor = actor;
    tw.fallback = fallback;
  }

  function createTower(slot, type) {
    const spec = TOWERS[type];
    const group = new THREE.Group();
    group.position.set(slot.x, 0.08, slot.z);
    scene.add(group);

    // Đế tháp 3D dựng bằng Blender (td_base_archer / td_base_frost / td_base_cannon)
    const baseMesh = cloneTdProp(spec.baseProp, 1.0);
    if (baseMesh) {
      group.add(baseMesh);
    } else {
      const fb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.78, 0.95, 8),
        new THREE.MeshLambertMaterial({ color: spec.color }),
      );
      fb.position.y = 0.48;
      fb.castShadow = true;
      group.add(fb);
    }

    // Vòng hào quang cấp độ / Overcharge dưới chân tháp
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.04, 24),
      new THREE.MeshBasicMaterial({ color: spec.color, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.12;
    group.add(aura);

    const tw = {
      slotId: slot.id, x: slot.x, z: slot.z, type, level: 1, cd: 0,
      group, heroObj: null, actor: null, aura, fallback: true, spent: spec.cost,
    };
    attachHeroToTower(tw);
    towers.set(slot.id, tw);
    return tw;
  }

  function spawnEnemy(kind) {
    const spec = MOB_TYPES[kind] || MOB_TYPES.minion;
    let actor = null;
    if (mobsReady) {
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
    const start = samplePath(0);
    root.position.copy(start.pos);
    root.add(actor.obj);

    // Bóng tròn tiếp đất như world3d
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

    const hpBar = makeHpBar(!!spec.boss);
    hpBar.group.position.set(start.pos.x, spec.h + 0.5, start.pos.z);
    scene.add(hpBar.group);

    enemies.push({
      kind, spec, dist: 0, hp: spec.hp, maxHp: spec.hp, slowTimer: 0, stunTimer: 0,
      mesh: root, actor, hpBar, dead: false,
    });
  }

  function spawnFxRing(x, z, color, maxScale = 2.0, dur = 0.35) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.55, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.25, z);
    scene.add(ring);
    effects.push({ mesh: ring, t: 0, dur, maxScale });
  }

  function spawnLightningBeam(x, z) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.32, 9.5, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 }),
    );
    beam.position.set(x, 4.75, z);
    scene.add(beam);
    effects.push({ mesh: beam, t: 0, dur: 0.38, maxScale: 0.25, isBeam: true });
  }

  function triggerUltimateStrike() {
    st.ultCharge = 0;
    let hitCount = 0;
    for (const en of enemies) {
      if (en.dead) continue;
      hitCount++;
      const dmg = en.spec.boss ? 160 : 120;
      en.hp -= dmg;
      en.stunTimer = Math.max(en.stunTimer, en.spec.boss ? 2.5 : 1.8);
      spawnLightningBeam(en.mesh.position.x, en.mesh.position.z);
      spawnFxRing(en.mesh.position.x, en.mesh.position.z, 0xfacc15, 2.4, 0.45);
      if (en.hp <= 0) killEnemy(en);
    }
    showToast(`⚡ Mưa Sét Chiêu Cuối! Trúng ${hitCount} quái`, 2200);
    updateHud();
  }

  function killEnemy(en) {
    if (en.dead) return;
    en.dead = true;
    st.gold += en.spec.gold;
    scene.remove(en.mesh);
    scene.remove(en.hpBar.group);
    spawnFxRing(en.mesh.position.x, en.mesh.position.z, 0x22c55e, 1.35, 0.28);
    updateHud();
  }

  function startNextWave() {
    if (st.waveActive || st.over || st.wave >= WAVES.length) return;
    const w = WAVES[st.wave];
    st.wave += 1;
    st.waveActive = true;
    st.spawnQueue = w.list.slice();
    st.spawnTimer = 0.2;
    showToast(`${w.name}`, 2000);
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
        <h3 style="margin:0">${won ? 'Chiến thắng Thủ Thành 3D!' : `Dừng ở Đợt ${st.wave}/${WAVES.length}`}</h3>
        <div class="small" style="color:#cbd5e1">
          Đúng <b>${st.correct}/${st.answered}</b> câu (${Math.round(acc * 100)}%) · Còn <b>${st.lives} ❤️</b>
        </div>
        <div id="td-reward-line" class="small" style="color:#fde047;font-weight:700">Đang tính thưởng…</div>
        <div class="row" style="margin-top:4px">
          <button class="btn grow" id="td-replay">Chơi lại</button>
          <button class="btn ghost grow" id="td-done">Về Trò chơi</button>
        </div>
      </div>
    `;
    wrap.appendChild(modal);
    modal.querySelector('#td-replay').onclick = () => { stopTd3d(); mountTd3d(el, ctx); };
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
    accEl.textContent = `🎯 ${st.correct}/${st.answered}`;
    speedBtn.textContent = `${st.speed}x`;
    const pct = Math.min(100, Math.round(st.ultCharge));
    ultBtn.disabled = pct < 100 || st.over;
    ultBtn.textContent = pct >= 100 ? '⚡ DÙNG CHIÊU CUỐI!' : `⚡ Chiêu cuối ${pct}%`;
    if (st.waveActive) {
      startWaveBtn.style.display = 'none';
    } else if (st.wave < WAVES.length && !st.over) {
      startWaveBtn.style.display = 'inline-block';
      startWaveBtn.textContent = `▶ Bắt đầu Đợt ${st.wave + 1}`;
    } else {
      startWaveBtn.style.display = 'none';
    }
  }

  function renderPanel() {
    if (st.over) return;
    if (st.selectedSlot) {
      const slot = SLOTS.find((s) => s.id === st.selectedSlot);
      const tw = towers.get(st.selectedSlot);
      if (!tw) {
        panelEl.innerHTML = `
          <div class="td-qhead">
            <span class="td-qbadge">🏗️ Chọn tháp để xây (Ô ${slot.id.toUpperCase()})</span>
            <button class="td-btn-sm" id="td-close-slot">Về câu hỏi</button>
          </div>
          <div class="td-build-grid">
            ${Object.values(TOWERS).map((t) => `
              <button class="td-tower-btn" data-td-build="${t.id}" ${st.gold < t.cost ? 'disabled' : ''}>
                <span style="font-size:1.35rem">${t.em}</span>
                <b>${t.name}</b>
                <small>🪙 ${t.cost} · ${t.skillLabel}</small>
                <small>${t.desc}</small>
              </button>`).join('')}
          </div>
          <div class="small" style="color:#94a3b8;text-align:center">Thiếu vàng? Đóng bảng này và trả lời nhanh câu hỏi IELTS để kiếm +25 🪙 mỗi câu!</div>
        `;
        panelEl.querySelector('#td-close-slot').onclick = () => { st.selectedSlot = null; map.hideRange(); renderPanel(); };
        panelEl.querySelectorAll('[data-td-build]').forEach((b) => {
          b.onclick = () => {
            const tId = b.dataset.tdBuild;
            const spec = TOWERS[tId];
            if (!spec || st.gold < spec.cost) return;
            st.gold -= spec.cost;
            createTower(slot, tId);
            st.selectedSlot = null;
            map.hideRange();
            showToast(`Đã xây ${spec.em} ${spec.name}!`);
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
            <button class="td-btn-sm" id="td-close-slot">Về câu hỏi</button>
          </div>
          <div class="small" style="color:#cbd5e1">Sát thương: <b>${spec.dmg[tw.level - 1]}</b> · Tầm: <b>${spec.range[tw.level - 1]}m</b> · Hệ: <b>${spec.skillLabel}</b></div>
          <div class="row">
            ${canUp ? `<button class="btn grow" id="td-up" ${st.gold < upCost ? 'disabled' : ''}>⬆️ Nâng Lv.${tw.level + 1} (🪙 ${upCost})</button>` : '<button class="btn grow" disabled>⭐ Đã tối đa Lv.3</button>'}
            <button class="btn ghost" id="td-sell">💰 Bán (+${sellVal})</button>
          </div>
        `;
        panelEl.querySelector('#td-close-slot').onclick = () => { st.selectedSlot = null; map.hideRange(); renderPanel(); };
        const upBtn = panelEl.querySelector('#td-up');
        if (upBtn) upBtn.onclick = () => {
          if (!canUp || st.gold < upCost) return;
          st.gold -= upCost;
          tw.spent += upCost;
          tw.level += 1;
          tw.group.scale.setScalar(1 + (tw.level - 1) * 0.1);
          showToast(`⬆️ ${spec.name} lên Lv.${tw.level}!`);
          map.showRange(tw.x, tw.z, spec.range[tw.level - 1]);
          updateHud();
          renderPanel();
        };
        panelEl.querySelector('#td-sell').onclick = () => {
          st.gold += sellVal;
          scene.remove(tw.group);
          towers.delete(tw.slotId);
          st.selectedSlot = null;
          map.hideRange();
          showToast(`💰 Đã bán ${spec.name} (+${sellVal} 🪙)`);
          updateHud();
          renderPanel();
        };
      }
      return;
    }

    const q = st.question;
    if (!q) return;
    panelEl.innerHTML = `
      <div class="td-qhead">
        <span class="td-qbadge">${esc(q.badge)}</span>
        <div style="display:flex;gap:6px">
          ${q.speakText ? '<button class="td-btn-sm" id="td-say">🔊 Nghe</button>' : ''}
          <button class="td-btn-sm" id="td-quick-slot">🏗️ Xây tháp</button>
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
      const free = SLOTS.find((s) => !towers.has(s.id)) || SLOTS[0];
      selectSlot(free.id);
    };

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
          if (!st.selectedSlot) renderPanel();
        }, ok ? 450 : 1100);
      };
    });
  }

  function openUltimateModal() {
    if (st.ultCharge < 100 || st.over || st.ultModal) return;
    st.ultModal = true;
    st.paused = true;
    st.ultChallenge = buildUltimateChallenge(pool);
    const ch = st.ultChallenge;

    const modal = document.createElement('div');
    modal.className = 'td-modal';
    modal.id = 'td-ult-modal';

    const closeModal = () => {
      if (st.micStop) { try { st.micStop(); } catch { } st.micStop = null; }
      st.ultListening = false;
      st.ultModal = false;
      st.paused = false;
      modal.remove();
    };

    const renderUlt = () => {
      const useMic = st.ultMode === 'mic' && SR;
      modal.innerHTML = `
        <div class="td-card">
          <div style="font-size:1.7rem">⚡ CHIÊU CUỐI · MƯA SÉT</div>
          <div class="small" style="color:#94a3b8">${useMic ? 'Đọc chuẩn từ dưới đây bằng Micro để gọi Sét dọn quái' : 'Chế độ yên tĩnh: Gõ chính xác từ tiếng Anh (không gợi ý)'}</div>
          <div style="font-size:1.45rem;font-weight:800;color:#fde047">${useMic ? esc(ch.front) : esc(ch.back || 'Gõ từ tiếng Anh')}</div>
          <div class="small" style="color:#cbd5e1">${useMic ? `${esc(ch.ipa)} · ${esc(ch.back)}` : `Nghe phát âm để nhớ mặt chữ (${ch.front.length} ký tự)`}</div>
          <div style="display:flex;justify-content:center;gap:8px">
            <button class="td-btn-sm" id="td-ult-say">🔊 Nghe mẫu</button>
            <button class="td-btn-sm" id="td-ult-toggle">${useMic ? '⌨️ Chuyển sang Gõ từ' : (SR ? '🎙️ Chuyển sang Micro' : '⌨️ Chế độ Gõ từ')}</button>
          </div>
          ${useMic ? `
            <button class="btn" id="td-ult-mic">${st.ultListening ? '⏹️ Đang nghe…' : '🎙️ Bấm để đọc'}</button>
            <div class="small" id="td-ult-msg" style="color:#94a3b8">Ngưỡng đạt: ≥ 75%</div>
          ` : `
            <input class="td-input" id="td-ult-input" placeholder="Gõ từ tiếng Anh..." autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
            <button class="btn" id="td-ult-submit">⚡ Kích hoạt Chiêu cuối</button>
            <div class="small" id="td-ult-msg" style="color:#94a3b8"></div>
          `}
          <button class="btn ghost" id="td-ult-cancel">Đóng</button>
        </div>
      `;
      modal.querySelector('#td-ult-say').onclick = () => speak(ch.front);
      modal.querySelector('#td-ult-cancel').onclick = closeModal;
      modal.querySelector('#td-ult-toggle').onclick = () => {
        if (st.micStop) { try { st.micStop(); } catch { } st.micStop = null; }
        st.ultListening = false;
        st.ultMode = st.ultMode === 'mic' ? 'type' : (SR ? 'mic' : 'type');
        renderUlt();
      };
      if (useMic) {
        modal.querySelector('#td-ult-mic').onclick = () => {
          if (st.ultListening) { if (st.micStop) st.micStop(); st.ultListening = false; renderUlt(); return; }
          st.ultListening = true;
          const msgEl = modal.querySelector('#td-ult-msg');
          if (msgEl) msgEl.textContent = '🎙️ Đang nghe bạn đọc…';
          const rec = recognize({
            onText: (heard) => {
              const m = matchWordFuzzy(heard, ch.front);
              if (m.ok) {
                st.bySk.pro += 1;
                closeModal();
                triggerUltimateStrike();
              } else if (msgEl) {
                msgEl.textContent = `🔄 Nghe được “${heard}” (${m.pct}%), đọc lại rõ hơn hoặc bấm ⌨️ Gõ từ!`;
              }
            },
          });
          st.micStop = rec?.stop || null;
          rec?.done?.then(() => { st.ultListening = false; }).catch(() => { st.ultListening = false; });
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
    const slot = SLOTS.find((s) => s.id === slotId);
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
    const hits = raycaster.intersectObjects(hitTargets, false);
    if (hits.length && hits[0].object.userData?.slotId) {
      selectSlot(hits[0].object.userData.slotId);
    } else if (st.selectedSlot) {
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
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  speedBtn.onclick = () => { st.speed = st.speed === 1 ? 2 : 1; updateHud(); };
  startWaveBtn.onclick = startNextWave;
  ultBtn.onclick = openUltimateModal;
  exitBtn.onclick = () => { stopTd3d(); ctx.goBack?.(); };

  let rafId = 0;
  let lastT = performance.now();
  const tmpPos = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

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

      // Hiệu ứng tinh thể cổng thành, cổng quái & mây trôi
      map.gateCrystal.rotation.y += dt * 1.6;
      map.gateCrystal.position.y = 3.65 + Math.sin(now * 0.003) * 0.16;
      map.portal.material.opacity = 0.45 + Math.sin(now * 0.005) * 0.18;
      for (let i = 0; i < map.clouds.length; i++) {
        map.clouds[i].position.x += dt * (0.28 + i * 0.08);
        if (map.clouds[i].position.x > 16) map.clouds[i].position.x = -16;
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

      let aliveCount = 0;
      for (const en of enemies) {
        if (en.dead) continue;
        aliveCount++;
        en.actor?.update?.(dt);
        if (en.slowTimer > 0) en.slowTimer = Math.max(0, en.slowTimer - dt);
        if (en.stunTimer > 0) {
          en.stunTimer = Math.max(0, en.stunTimer - dt);
          continue;
        }
        const slowMul = en.slowTimer > 0 ? 0.58 : 1;
        const hasteMul = st.hasteTimer > 0 ? 1.35 : 1;
        en.dist += en.spec.speed * slowMul * hasteMul * dt;
        const step = samplePath(en.dist, tmpPos, tmpDir);
        en.mesh.position.copy(step.pos);
        en.mesh.rotation.y = Math.atan2(step.dir.x, step.dir.z);
        en.hpBar.group.position.set(step.pos.x, en.spec.h + 0.5, step.pos.z);
        en.hpBar.group.lookAt(camera.position);
        const ratio = Math.max(0.01, en.hp / en.maxHp);
        en.hpBar.fg.scale.x = ratio;
        en.hpBar.fg.position.x = -(en.hpBar.maxW * (1 - ratio)) / 2;

        if (step.done) {
          en.dead = true;
          scene.remove(en.mesh);
          scene.remove(en.hpBar.group);
          st.lives = Math.max(0, st.lives - en.spec.dmg);
          showToast(`💥 Quái lọt cổng! -${en.spec.dmg} ❤️`, 1400);
          updateHud();
          if (st.lives <= 0) finishGame(false);
        }
      }

      if (st.waveActive && !st.spawnQueue.length && aliveCount === 0 && !st.over) {
        st.waveActive = false;
        st.gold += 20;
        if (st.wave >= WAVES.length) {
          finishGame(true);
        } else {
          showToast(`✨ Xong Đợt ${st.wave}! +20 🪙 chuẩn bị Đợt ${st.wave + 1}`, 2200);
          updateHud();
        }
      }

      for (const tw of towers.values()) {
        tw.actor?.update?.(dt);
        const spec = TOWERS[tw.type];
        const boosted = st.overcharge[tw.type] > 0;
        tw.aura.material.color.setHex(boosted ? 0xfacc15 : spec.color);
        tw.aura.scale.setScalar(boosted ? 1.15 + Math.sin(now * 0.014) * 0.08 : 1);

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
          const dmg = spec.dmg[tw.level - 1] * (boosted ? 1.8 : 1);

          // Đạn phát sáng (sprite glow + lõi 3D)
          const projGroup = new THREE.Group();
          const core = new THREE.Mesh(
            new THREE.SphereGeometry(tw.type === 'cannon' ? 0.24 : 0.14, 8, 8),
            new THREE.MeshBasicMaterial({ color: boosted ? 0xfef08a : spec.color }),
          );
          const halo = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: spriteGlowTex, color: boosted ? 0xfacc15 : spec.color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
          );
          halo.scale.setScalar(tw.type === 'cannon' ? 1.15 : 0.75);
          projGroup.add(core, halo);
          projGroup.position.set(tw.x, spec.heroY + 1.1, tw.z);
          scene.add(projGroup);
          projectiles.push({ mesh: projGroup, target, dmg, type: tw.type, speed: 13.0, spec });
        }
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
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
        if (d < 0.45) {
          if (p.spec.aoe) {
            spawnFxRing(tx, tz, 0xf97316, p.spec.aoe, 0.32);
            for (const en of enemies) {
              if (en.dead) continue;
              const ed = Math.hypot(en.mesh.position.x - tx, en.mesh.position.z - tz);
              if (ed <= p.spec.aoe) {
                en.hp -= p.dmg;
                if (en.hp <= 0) killEnemy(en);
              }
            }
          } else {
            const armorMul = p.target.spec.armor ? (1 - p.target.spec.armor) : 1;
            p.target.hp -= p.dmg * armorMul;
            if (p.spec.slow) {
              p.target.slowTimer = Math.max(p.target.slowTimer, p.spec.slowSec);
              spawnFxRing(tx, tz, 0x7dd3fc, 1.1, 0.25);
            }
            if (p.target.hp <= 0) killEnemy(p.target);
          }
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        } else {
          const step = Math.min(d, p.speed * dt);
          p.mesh.position.x += (dx / d) * step;
          p.mesh.position.y += (dy / d) * step;
          p.mesh.position.z += (dz / d) * step;
        }
      }

      for (let i = effects.length - 1; i >= 0; i--) {
        const fx = effects[i];
        fx.t += dt;
        const k = Math.min(1, fx.t / fx.dur);
        if (fx.isBeam) {
          fx.mesh.scale.set(1 - k * 0.6, 1, 1 - k * 0.6);
        } else {
          fx.mesh.scale.setScalar(1 + k * fx.maxScale);
        }
        fx.mesh.material.opacity = 1 - k;
        if (fx.t >= fx.dur) {
          scene.remove(fx.mesh);
          effects.splice(i, 1);
        }
      }
    }

    renderer.render(scene, camera);
  }

  activeCleanup = () => {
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
