// 3D Tower Defense — Thủ Thành Ngôn Ngữ (Phase 8 · v1.50.0).
// Tận dụng Three.js (vendor/three/) + mô hình KayKit (assets/w3d/) + Hybrid IELTS 4 kỹ năng.
import * as THREE from 'three';
import { buildTdMap, SLOTS, samplePath } from './td/map.js';
import { loadTdPool, buildTdQuestion, buildUltimateChallenge, matchWordFuzzy } from './td/quiz.js';
import { loadActors, loadMobs, makeActor } from './w3d/actors.js';
import { speak, stopSpeech, recognize, SR } from './speech.js';
import { esc } from './utils.js';

const TOWERS = {
  archer: {
    id: 'archer', em: '🏹', name: 'Tháp Cung', cls: 'rogue', color: 0x38bdf8,
    cost: 50, upCost: [60, 90], dmg: [18, 28, 42], range: [4.5, 5.0, 5.6], rate: [0.68, 0.55, 0.44],
    skillLabel: 'Từ vựng', desc: 'Bắn nhanh · đơn mục tiêu',
  },
  frost: {
    id: 'frost', em: '❄️', name: 'Tháp Băng', cls: 'mage', color: 0x60a5fa,
    cost: 65, upCost: [70, 100], dmg: [13, 21, 32], range: [4.2, 4.7, 5.2], rate: [1.05, 0.9, 0.78],
    slow: 0.42, slowSec: 2.5, skillLabel: 'Nghe HD', desc: 'Làm chậm đàn quái 40%',
  },
  cannon: {
    id: 'cannon', em: '🔥', name: 'Tháp Pháo', cls: 'barbarian', color: 0xf97316,
    cost: 80, upCost: [85, 115], dmg: [30, 48, 72], range: [4.0, 4.4, 4.9], rate: [1.45, 1.25, 1.05],
    aoe: 1.9, skillLabel: 'Ngữ pháp', desc: 'Nổ lan AOE · phá giáp',
  },
};

const MOB_TYPES = {
  minion: { cls: 'skel_minion', hp: 58, speed: 2.05, gold: 10, dmg: 1, h: 1.45, color: 0xe2e8f0 },
  rogue: { cls: 'skel_rogue', hp: 72, speed: 2.65, gold: 13, dmg: 1, h: 1.5, color: 0x94a3b8 },
  warrior: { cls: 'skel_warrior', hp: 145, speed: 1.45, gold: 18, dmg: 2, h: 1.75, color: 0xfbbf24, armor: 0.25 },
  mage: { cls: 'skel_mage', hp: 110, speed: 1.85, gold: 16, dmg: 2, h: 1.65, color: 0xc084fc },
  boss: { cls: 'skel_warrior', hp: 620, speed: 1.05, gold: 80, dmg: 5, h: 2.8, color: 0xef4444, armor: 0.2, boss: true },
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
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, emissive: boss ? 0x7f1d1d : 0x000000, emissiveIntensity: boss ? 0.5 : 0 }),
  );
  body.position.y = height * 0.48;
  g.add(body);
  return { root: g, update: () => {}, play: () => {} };
}

function makeHpBar(boss = false) {
  const w = boss ? 1.5 : 0.9;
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

  // Trạng thái trận đấu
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

  const towers = new Map(); // slotId -> tower obj
  const enemies = [];
  const projectiles = [];
  const effects = [];
  let actorsReady = false;
  let mobsReady = false;

  // Dựng khung giao diện 2 tầng (54% sân khấu 3D trên, 46% bảng câu hỏi/xây tháp dưới)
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

  // Khởi tạo Three.js Scene + Isometric 45° Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16243a);
  scene.fog = new THREE.Fog(0x16243a, 24, 48);

  const camera = new THREE.PerspectiveCamera(42, Math.max(1, stageEl.clientWidth) / Math.max(1, stageEl.clientHeight), 0.1, 80);
  camera.position.set(0, 17.5, 14.5);
  camera.lookAt(0, 0, 0.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageEl.clientWidth || 390, stageEl.clientHeight || 380);
  stageEl.insertBefore(renderer.domElement, stageEl.firstChild);

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff7ed, 1.35);
  sun.position.set(9, 18, 10);
  scene.add(sun);

  const map = buildTdMap(scene);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  // Tải ngầm mô hình KayKit 3D (không chặn mở màn hình)
  Promise.all([
    loadActors(['rogue', 'mage', 'barbarian']).then(() => { actorsReady = true; }).catch(() => {}),
    loadMobs(['skel_minion', 'skel_rogue', 'skel_warrior', 'skel_mage']).then(() => { mobsReady = true; }).catch(() => {}),
  ]).then(() => {
    // Nâng cấp mô hình các tháp đã xây nếu GLB tải xong sau
    for (const tw of towers.values()) {
      if (tw.fallback && actorsReady) upgradeTowerMesh(tw);
    }
  });

  function upgradeTowerMesh(tw) {
    const spec = TOWERS[tw.type];
    try {
      const actor = makeActor(spec.cls, { height: 1.55 + tw.level * 0.14 });
      if (actor?.root) {
        scene.remove(tw.mesh);
        actor.root.position.set(tw.x, 0.15, tw.z);
        scene.add(actor.root);
        tw.mesh = actor.root;
        tw.actor = actor;
        tw.fallback = false;
      }
    } catch { /* giữ fallback */ }
  }

  function createTower(slot, type) {
    const spec = TOWERS[type];
    let meshObj = null;
    let fallback = true;
    if (actorsReady) {
      try {
        meshObj = makeActor(spec.cls, { height: 1.65 });
        if (meshObj?.root) fallback = false;
      } catch { meshObj = null; }
    }
    if (!meshObj?.root) meshObj = makeFallbackMesh(spec.color, 1.55);
    meshObj.root.position.set(slot.x, 0.15, slot.z);
    scene.add(meshObj.root);

    // Vòng chỉ thị cấp độ / Overcharge dưới chân tháp
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.84, 24),
      new THREE.MeshBasicMaterial({ color: spec.color, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.set(slot.x, 0.18, slot.z);
    scene.add(aura);

    const tw = {
      slotId: slot.id, x: slot.x, z: slot.z, type, level: 1, cd: 0,
      mesh: meshObj.root, actor: meshObj, aura, fallback, spent: spec.cost,
    };
    towers.set(slot.id, tw);
    return tw;
  }

  function spawnEnemy(kind) {
    const spec = MOB_TYPES[kind] || MOB_TYPES.minion;
    let meshObj = null;
    if (mobsReady) {
      try { meshObj = makeActor(spec.cls, { height: spec.h, tint: spec.boss ? '#ef4444' : null }); } catch { meshObj = null; }
    }
    if (!meshObj?.root) meshObj = makeFallbackMesh(spec.color, spec.h, !!spec.boss);
    const start = samplePath(0);
    meshObj.root.position.copy(start.pos);
    scene.add(meshObj.root);
    try { meshObj.play?.('Walking_D_Skeletons'); } catch { /* ignore */ }

    const hpBar = makeHpBar(!!spec.boss);
    hpBar.group.position.set(start.pos.x, spec.h + 0.45, start.pos.z);
    scene.add(hpBar.group);

    enemies.push({
      kind, spec, dist: 0, hp: spec.hp, maxHp: spec.hp, slowTimer: 0, stunTimer: 0,
      mesh: meshObj.root, actor: meshObj, hpBar, dead: false,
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

  function triggerUltimateStrike() {
    st.ultCharge = 0;
    let hitCount = 0;
    for (const en of enemies) {
      if (en.dead) continue;
      hitCount++;
      const dmg = en.spec.boss ? 160 : 120;
      en.hp -= dmg;
      en.stunTimer = Math.max(en.stunTimer, en.spec.boss ? 2.5 : 1.8);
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
    spawnFxRing(en.mesh.position.x, en.mesh.position.z, 0x22c55e, 1.3, 0.28);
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
          tw.mesh.scale.setScalar(1 + (tw.level - 1) * 0.14);
          showToast(`⬆️ ${spec.name} lên Lv.${tw.level}!`);
          map.showRange(tw.x, tw.z, spec.range[tw.level - 1]);
          updateHud();
          renderPanel();
        };
        panelEl.querySelector('#td-sell').onclick = () => {
          st.gold += sellVal;
          scene.remove(tw.mesh);
          scene.remove(tw.aura);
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

    // Mặc định: Bảng câu hỏi Hybrid IELTS 4 lựa chọn bấm 1 tay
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

    // Nút chọn nhanh ô đất trống gần nhất (hữu ích khi chơi 1 tay hoặc kiểm thử)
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

  // Raycast chạm ô đất xây tháp
  const onStagePointerDown = (e) => {
    if (e.target !== renderer.domElement || st.over || st.ultModal) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hitTargets = map.slotMeshes.flatMap((s) => [s.pad, s.ring]);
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

  // Vòng lặp 60 FPS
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

      // Hiệu ứng xoay tinh thể cổng thành & cổng quái
      map.gateCrystal.rotation.y += dt * 1.4;
      map.portal.material.opacity = 0.6 + Math.sin(now * 0.005) * 0.16;

      // Giảm bộ đếm Overcharge & Haste
      for (const k of ['archer', 'frost', 'cannon']) {
        if (st.overcharge[k] > 0) st.overcharge[k] = Math.max(0, st.overcharge[k] - dt);
      }
      if (st.hasteTimer > 0) st.hasteTimer = Math.max(0, st.hasteTimer - dt);

      // Sinh quái theo đợt
      if (st.waveActive && st.spawnQueue.length) {
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          spawnEnemy(st.spawnQueue.shift());
          st.spawnTimer = WAVES[st.wave - 1].gap;
        }
      }

      // Cập nhật quái di chuyển theo đường chữ S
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
        en.hpBar.group.position.set(step.pos.x, en.spec.h + 0.45, step.pos.z);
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

      // Kiểm tra kết thúc đợt / thắng trận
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

      // Cập nhật Tháp bắn đạn
      for (const tw of towers.values()) {
        tw.actor?.update?.(dt);
        const spec = TOWERS[tw.type];
        const boosted = st.overcharge[tw.type] > 0;
        tw.aura.material.color.setHex(boosted ? 0xfacc15 : spec.color);
        tw.aura.scale.setScalar(boosted ? 1.2 + Math.sin(now * 0.014) * 0.08 : 1);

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
          tw.mesh.rotation.y = Math.atan2(target.mesh.position.x - tw.x, target.mesh.position.z - tw.z);
          const dmg = spec.dmg[tw.level - 1] * (boosted ? 1.8 : 1);
          const projMesh = new THREE.Mesh(
            new THREE.SphereGeometry(tw.type === 'cannon' ? 0.24 : 0.14, 8, 8),
            new THREE.MeshBasicMaterial({ color: boosted ? 0xfacc15 : spec.color }),
          );
          projMesh.position.set(tw.x, 1.35, tw.z);
          scene.add(projMesh);
          projectiles.push({ mesh: projMesh, target, dmg, type: tw.type, speed: 12.5, spec });
        }
      }

      // Cập nhật Đạn bay & sát thương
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
            spawnFxRing(tx, tz, 0xf97316, p.spec.aoe, 0.3);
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
            if (p.spec.slow) p.target.slowTimer = Math.max(p.target.slowTimer, p.spec.slowSec);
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

      // Hiệu ứng vòng nổ
      for (let i = effects.length - 1; i >= 0; i--) {
        const fx = effects[i];
        fx.t += dt;
        const k = Math.min(1, fx.t / fx.dur);
        fx.mesh.scale.setScalar(1 + k * fx.maxScale);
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
