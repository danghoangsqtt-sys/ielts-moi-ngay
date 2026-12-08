// Thế giới Phiêu lưu 2D (Phase 7 · Chặng 1: MapleStory × Ghost Online × Pokémon).
// 100% tài nguyên điện thoại (HTML5 Canvas 2D thuần + IndexedDB, không backend, không API, chạy offline).
import { RPG_MOBS, RPG_QUESTS, RPG_ZONES, RPG_DAILY_FULL_BATTLES, RPG_SHOP } from './rpg-data.js';
import { esc, dstr, shuffle, toast, spk } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { speak } from './speech.js';
import { weightedPick } from './srs.js';

const CW = 360;
const CH = 240;
const GRAVITY = 820;
const JUMP_VY = -315;
const MOVE_VX = 132;
const CLIMB_VY = 105;

const imgCache = new Map();
function loadImg(src) {
  if (!src) return null;
  if (imgCache.has(src)) return imgCache.get(src);
  const im = new Image();
  im.src = src;
  imgCache.set(src, im);
  return im;
}

const HERO_SPRITES = [
  { id: 'knight', name: 'Hiệp sĩ', src: './assets/characters/knight.svg' },
  { id: 'mage', name: 'Pháp sư', src: './assets/characters/mage.svg' },
  { id: 'ranger', name: 'Cung thủ', src: './assets/characters/ranger.svg' },
];

const BLANK_RPG = () => ({
  zone: 'village',
  heroCls: 'knight',
  orbs: 3,
  pets: {},
  seen: [],
  activePet: null,
  npcQuests: {},
  chests: {},
  defeated: {},
  zoneKills: {},
  chestsOpened: 0,
  battlesToday: { date: '', count: 0 },
});

async function getRpg() {
  const r = await getMeta('rpg', null);
  return { ...BLANK_RPG(), ...(r || {}) };
}
async function saveRpg(fn) {
  return updateMeta('rpg', (cur) => {
    const next = { ...BLANK_RPG(), ...(cur || {}) };
    const out = fn(next);
    return out === undefined ? next : out;
  }, BLANK_RPG());
}

function buildQuestion(cards, modeIdx = 0) {
  const pool = cards.length >= 4 ? cards : [];
  if (pool.length < 4) return null;
  const c = weightedPick(pool, 1)[0] || pool[0];
  const others = shuffle(pool.filter((x) => x.id !== c.id)).slice(0, 3);
  const opts = shuffle([c, ...others]);
  const modes = ['en2vi', 'vi2en', 'listen'];
  const mode = modes[modeIdx % modes.length];
  return { c, opts, mode };
}

function catchProb(mob, hp) {
  const ratio = Math.max(0, Math.min(1, hp / mob.hp));
  // Máu càng thấp càng dễ bắt (≤ 40% tăng vọt kiểu Pokémon)
  const p = mob.catchBase * (0.45 + (1 - ratio) * 1.15) + (ratio <= 0.4 ? 0.14 : 0);
  return Math.max(0.12, Math.min(0.95, p));
}

let activeStop = null;
export function stopRpgWorld() {
  if (activeStop) {
    activeStop();
    activeStop = null;
  }
}

export async function mountRpgWorld(el, host) {
  stopRpgWorld();

  let rpg = await getRpg();
  let cards = await host.getCards();
  let wall = await host.getWallet();
  let zone = RPG_ZONES[rpg.zone] || RPG_ZONES.village;

  const maxHp = 100 + (host.getRank().tier || 0) * 10;
  const player = {
    x: zone.spawn.x, y: zone.spawn.y, w: 30, h: 40,
    vx: 0, vy: 0, dir: 1, onGround: false, onLadder: false, walkT: 0,
    hp: maxHp, maxHp,
  };
  const petPos = { x: player.x - 32, y: player.y + 8, bob: 0 };
  let camX = 0;
  let entities = []; // mobs đang sống trong zone
  let fireflies = Array.from({ length: 18 }, () => ({
    x: Math.random() * 1300, y: 40 + Math.random() * 190,
    ph: Math.random() * Math.PI * 2, sp: 0.7 + Math.random() * 1.1,
  }));

  const keys = { left: false, right: false, up: false, down: false };
  let modal = null; // null | { kind: 'battle' | 'npc' | 'bestiary' | 'quests' | 'chest' | 'map', ... }
  let nearTarget = null; // { kind: 'npc' | 'portal' | 'chest' | 'mob', data, label, em }
  let rafId = 0;
  let lastT = performance.now();
  let lastNearKey = '';
  let destroyed = false;

  const spawnMobsForZone = (z) => {
    entities = (z.mobs || []).map((m, idx) => ({
      ...m,
      spec: RPG_MOBS[m.id],
      dir: idx % 2 === 0 ? 1 : -1,
      alive: true,
      respawnAt: 0,
      bob: idx * 1.3,
    }));
  };
  spawnMobsForZone(zone);

  // Tải trước sprites
  HERO_SPRITES.forEach((h) => loadImg(h.src));
  Object.values(RPG_MOBS).forEach((m) => loadImg(m.sprite));
  loadImg('./assets/items/chest.svg');
  loadImg('./assets/map-tiles/kd-ladder.png');
  const preloadZone = (z) => {
    (z.props || []).forEach((p) => loadImg(p.sprite));
    (z.npcs || []).forEach((n) => loadImg(n.sprite));
  };
  preloadZone(zone);

  function switchZone(zoneId, sx, sy) {
    const next = RPG_ZONES[zoneId];
    if (!next) return;
    zone = next;
    preloadZone(zone);
    player.x = sx ?? zone.spawn.x;
    player.y = sy ?? zone.spawn.y;
    player.vx = 0; player.vy = 0; player.onLadder = false;
    petPos.x = player.x - 32; petPos.y = player.y + 8;
    spawnMobsForZone(zone);
    saveRpg((r) => { r.zone = zone.id; }).then((r) => { rpg = r; refreshHud(); });
    toast(`🗺️ Đến ${zone.name}`, 1800);
    refreshHud();
  }

  // Vẽ khung UI chính một lần (canvas cố định, chỉ cập nhật HUD & overlay để giữ 60 FPS mượt)
  el.innerHTML = `<div class="rpg-wrap">
    <div class="rpg-hud" id="rpgHud"></div>
    <div class="rpg-stage">
      <canvas id="rpgCanvas" width="${CW}" height="${CH}" aria-label="Thế giới phiêu lưu 2D"></canvas>
      <div class="rpg-zonepill" id="rpgZonePill"></div>
      <div class="rpg-hint" id="rpgHint" hidden></div>
    </div>
    <div class="rpg-ctrl" id="rpgCtrl">
      <div class="rpg-dpad">
        <button class="btn rpg-k" data-k="left" aria-label="Đi trái">◀</button>
        <button class="btn rpg-k" data-k="up" aria-label="Nhảy hoặc leo lên">▲</button>
        <button class="btn rpg-k" data-k="down" aria-label="Leo xuống">▼</button>
        <button class="btn rpg-k" data-k="right" aria-label="Đi phải">▶</button>
      </div>
      <button class="btn primary rpg-act" id="rpgAct">⚔️ Khám phá</button>
    </div>
    <div class="rpg-bar">
      <button class="btn small grow" id="rpgBtnPets">📖 Linh thú</button>
      <button class="btn small grow" id="rpgBtnQuests">📜 Nhiệm vụ</button>
      <button class="btn small grow" id="rpgBtnMap">🗺️ Bản đồ</button>
      <button class="btn small" id="rpgBtnCls" title="Đổi lớp nhân vật">🧙</button>
    </div>
    <div id="rpgOverlay"></div>
  </div>`;

  const canvas = el.querySelector('#rpgCanvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CW * dpr;
  canvas.height = CH * dpr;
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;

  const hudEl = el.querySelector('#rpgHud');
  const zonePillEl = el.querySelector('#rpgZonePill');
  const hintEl = el.querySelector('#rpgHint');
  const actBtn = el.querySelector('#rpgAct');
  const ovEl = el.querySelector('#rpgOverlay');

  function refreshHud() {
    if (!hudEl) return;
    const petCount = Object.keys(rpg.pets || {}).length;
    const totMobs = Object.keys(RPG_MOBS).length;
    const readyQ = RPG_QUESTS.filter((q) => {
      const st = rpg.npcQuests?.[q.id];
      return st?.accepted && !st.claimed && questProgress(q, rpg) >= q.need;
    }).length;
    hudEl.innerHTML = `<div class="rpg-hrow">
      <span class="rpg-hp">❤️ <b>${player.hp}/${player.maxHp}</b></span>
      <span>🪙 <b>${wall.gold}</b></span>
      <span>🔮 <b>${rpg.orbs}</b></span>
      <span>🐾 <b>${petCount}/${totMobs}</b></span>
    </div>`;
    zonePillEl.textContent = zone.name;
    const qBtn = el.querySelector('#rpgBtnQuests');
    if (qBtn) qBtn.innerHTML = `📜 Nhiệm vụ${readyQ ? ` <span class="dot">${readyQ}</span>` : ''}`;
  }

  function questProgress(q, stateRpg) {
    if (q.type === 'kill_zone') return stateRpg.zoneKills?.[q.target] || 0;
    if (q.type === 'catch') return Object.keys(stateRpg.pets || {}).length;
    if (q.type === 'chest') return stateRpg.chestsOpened || 0;
    return 0;
  }

  function updateActionBtn() {
    const key = nearTarget ? `${nearTarget.kind}:${nearTarget.id || ''}` : '';
    if (key === lastNearKey) return;
    lastNearKey = key;
    if (nearTarget) {
      actBtn.textContent = `${nearTarget.em} ${nearTarget.label}`;
      actBtn.classList.add('primary');
      hintEl.textContent = `${nearTarget.em} ${nearTarget.hint}`;
      hintEl.hidden = false;
    } else {
      actBtn.textContent = '✨ Nhảy / Tìm';
      hintEl.hidden = true;
    }
  }

  // ---- Tính va chạm & vật lý MapleStory 2D ----
  function findLadderAt(cx, cy) {
    return (zone.ladders || []).find((ld) => Math.abs(cx - ld.x) <= 18 && cy >= ld.y1 - 8 && cy <= ld.y2 + 6);
  }

  function stepPhysics(dt) {
    if (modal) return;
    const cx = player.x + player.w / 2;
    const feetY = player.y + player.h;
    const ladder = findLadderAt(cx, feetY);

    if (ladder && (keys.up || keys.down)) {
      player.onLadder = true;
      player.x = ladder.x - player.w / 2;
      player.vy = 0;
    }

    if (player.onLadder) {
      const ld = findLadderAt(player.x + player.w / 2, player.y + player.h);
      if (!ld) {
        player.onLadder = false;
      } else {
        if (keys.up) player.y -= CLIMB_VY * dt;
        if (keys.down) player.y += CLIMB_VY * dt;
        if (keys.left) { player.x -= MOVE_VX * 0.55 * dt; player.dir = -1; player.onLadder = false; }
        if (keys.right) { player.x += MOVE_VX * 0.55 * dt; player.dir = 1; player.onLadder = false; }
        if (player.y + player.h < ld.y1) { player.y = ld.y1 - player.h; player.onLadder = false; }
        if (player.y + player.h > ld.y2) { player.y = ld.y2 - player.h; player.onLadder = false; }
      }
    } else {
      player.vx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (player.vx !== 0) { player.dir = player.vx; player.walkT += dt * 10; }
      player.x += player.vx * MOVE_VX * dt;
      if (keys.up && player.onGround) {
        player.vy = JUMP_VY;
        player.onGround = false;
      }
      const prevFeet = player.y + player.h;
      player.vy = Math.min(480, player.vy + GRAVITY * dt);
      player.y += player.vy * dt;
      player.onGround = false;

      // Rơi lên các tầng nền (một chiều từ trên xuống kiểu MapleStory)
      const newFeet = player.y + player.h;
      for (const pf of zone.platforms) {
        const withinX = player.x + player.w - 6 > pf.x && player.x + 6 < pf.x + pf.w;
        if (withinX && player.vy >= 0 && prevFeet <= pf.y + 8 && newFeet >= pf.y) {
          player.y = pf.y - player.h;
          player.vy = 0;
          player.onGround = true;
          break;
        }
      }
      // Không rơi khỏi đáy bản đồ
      if (player.y + player.h > zone.groundY) {
        player.y = zone.groundY - player.h;
        player.vy = 0;
        player.onGround = true;
      }
    }

    player.x = Math.max(8, Math.min(zone.width - player.w - 8, player.x));

    // Linh thú đồng hành bám theo nhân vật
    const targetPetX = player.x - player.dir * 32;
    const targetPetY = player.y + 10;
    petPos.x += (targetPetX - petPos.x) * Math.min(1, dt * 6);
    petPos.y += (targetPetY - petPos.y) * Math.min(1, dt * 6);
    petPos.bob += dt * 5;

    // Camera cuộn ngang mượt
    const wantCam = Math.max(0, Math.min(zone.width - CW, player.x - CW * 0.45));
    camX += (wantCam - camX) * Math.min(1, dt * 8);

    // Quái đi tuần tra & hồi sinh
    const now = performance.now();
    for (const m of entities) {
      if (!m.alive) {
        if (now >= m.respawnAt) m.alive = true;
        continue;
      }
      m.x += m.dir * m.speed * dt;
      if (m.x <= m.minX) { m.x = m.minX; m.dir = 1; }
      if (m.x >= m.maxX) { m.x = m.maxX; m.dir = -1; }
      m.bob += dt * 4.5;
    }

    // Tìm mục tiêu tương tác gần nhất
    nearTarget = null;
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;

    for (const m of entities) {
      if (!m.alive) continue;
      if (Math.hypot(pcx - (m.x + 18), pcy - (m.y + 18)) < 34) {
        nearTarget = { kind: 'mob', id: m.uid, data: m, em: '⚔️', label: 'Chiến đấu', hint: `${m.spec.name} (${m.spec.lv}) · Bấm Chiến đấu!` };
        break;
      }
    }
    if (!nearTarget) {
      for (const ch of zone.chests || []) {
        const opened = rpg.chests?.[ch.id] === dstr();
        if (!opened && Math.hypot(pcx - (ch.x + 14), pcy - (ch.y + 14)) < 36) {
          nearTarget = { kind: 'chest', id: ch.id, data: ch, em: '🎁', label: 'Mở rương', hint: `Rương kho báu (${ch.lv}) · Trả lời 1 câu IELTS` };
          break;
        }
      }
    }
    if (!nearTarget) {
      for (const npc of zone.npcs || []) {
        if (Math.hypot(pcx - (npc.x + 16), pcy - (npc.y + 20)) < 42) {
          nearTarget = { kind: 'npc', id: npc.id, data: npc, em: '💬', label: npc.name, hint: `Nói chuyện với ${npc.name}` };
          break;
        }
      }
    }
    if (!nearTarget) {
      for (const pt of zone.portals || []) {
        if (Math.hypot(pcx - pt.x, pcy - (pt.y + 24)) < 38) {
          nearTarget = { kind: 'portal', id: pt.to, data: pt, em: '🌀', label: 'Vào cổng', hint: pt.label };
          break;
        }
      }
    }
    updateActionBtn();
  }

  // ---- Vẽ thế giới 2D (MapleStory × Ghost Online) ----
  function drawScene(t) {
    // 1. Bầu trời gradient
    const g = ctx.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, zone.sky[0]);
    g.addColorStop(1, zone.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CW, CH);

    // Mây hoặc trăng
    if (zone.fireflies) {
      ctx.fillStyle = 'rgba(255,245,200,.9)';
      ctx.beginPath(); ctx.arc(CW - 52, 42, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = zone.sky[0];
      ctx.beginPath(); ctx.arc(CW - 45, 38, 14, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.72)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 120 - camX * 0.15 + t * 0.008) % (CW + 80)) - 40;
        const cy = 28 + (i % 2) * 20;
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy - 4, 15, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Đồi núi parallax 2 lớp
    ctx.fillStyle = zone.hill[0];
    ctx.beginPath(); ctx.moveTo(0, CH);
    for (let x = 0; x <= CW + 40; x += 40) {
      const wx = x + camX * 0.25;
      ctx.lineTo(x, 168 + Math.sin(wx * 0.012) * 22);
    }
    ctx.lineTo(CW, CH); ctx.fill();

    ctx.fillStyle = zone.hill[1];
    ctx.beginPath(); ctx.moveTo(0, CH);
    for (let x = 0; x <= CW + 30; x += 30) {
      const wx = x + camX * 0.45;
      ctx.lineTo(x, 198 + Math.cos(wx * 0.017) * 16);
    }
    ctx.lineTo(CW, CH); ctx.fill();

    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // 3. Các tầng nền (Platforms)
    for (const pf of zone.platforms) {
      ctx.fillStyle = zone.ground[1];
      ctx.fillRect(pf.x, pf.y + 5, pf.w, pf.h - 5);
      ctx.fillStyle = zone.ground[0];
      ctx.fillRect(pf.x, pf.y, pf.w, 7);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.fillRect(pf.x, pf.y, pf.w, 2);
    }

    // 4. Thang leo
    const ladImg = loadImg('./assets/map-tiles/kd-ladder.png');
    for (const ld of zone.ladders || []) {
      for (let y = ld.y1; y < ld.y2; y += 16) {
        if (ladImg && ladImg.complete && ladImg.naturalWidth) {
          ctx.drawImage(ladImg, ld.x - 10, y, 20, Math.min(18, ld.y2 - y));
        } else {
          ctx.strokeStyle = '#c89b62'; ctx.lineWidth = 2;
          ctx.strokeRect(ld.x - 7, y, 14, 14);
        }
      }
    }

    // 5. Công trình & cây cối
    for (const p of zone.props || []) {
      const im = loadImg(p.sprite);
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, p.x, p.y, p.w, p.h);
    }

    // 6. Cổng dịch chuyển xoáy sáng (MapleStory Portal)
    for (const pt of zone.portals || []) {
      const pulse = 1 + Math.sin(t * 0.006) * 0.1;
      ctx.save();
      ctx.translate(pt.x, pt.y + 26);
      ctx.fillStyle = 'rgba(79,195,247,.25)';
      ctx.beginPath(); ctx.ellipse(0, 0, 18 * pulse, 26 * pulse, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7ee8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 12 * pulse, 20 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(20,24,38,.78)';
      ctx.fillRect(pt.x - 42, pt.y - 16, 84, 14);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(pt.label, pt.x, pt.y - 6);
    }

    // 7. Rương kho báu
    const chestImg = loadImg('./assets/items/chest.svg');
    for (const ch of zone.chests || []) {
      const opened = rpg.chests?.[ch.id] === dstr();
      ctx.save();
      if (opened) ctx.globalAlpha = 0.42;
      if (chestImg && chestImg.complete && chestImg.naturalWidth) ctx.drawImage(chestImg, ch.x, ch.y, 30, 30);
      if (!opened) {
        ctx.fillStyle = '#ffd54f';
        const sy = ch.y - 4 + Math.sin(t * 0.008) * 3;
        ctx.beginPath(); ctx.arc(ch.x + 15, sy, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 8. NPCs
    for (const npc of zone.npcs || []) {
      const im = loadImg(npc.sprite);
      const bob = Math.sin(t * 0.004 + npc.x) * 1.5;
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, npc.x, npc.y + bob, 36, 40);
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      ctx.fillRect(npc.x - 10, npc.y - 13, 56, 12);
      ctx.fillStyle = '#2d2a26'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(npc.name, npc.x + 18, npc.y - 4);
    }

    // 9. Quái đi tuần tra
    for (const m of entities) {
      if (!m.alive) continue;
      const im = loadImg(m.spec.sprite);
      const sz = m.spec.boss ? 44 : 34;
      const dy = Math.abs(Math.sin(m.bob)) * -3;
      ctx.save();
      ctx.translate(m.x + sz / 2, m.y + dy + (36 - sz));
      ctx.scale(m.dir < 0 ? -1 : 1, 1);
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, -sz / 2, 0, sz, sz);
      ctx.restore();
      // Nhãn tên + đã bắt
      const caught = !!rpg.pets?.[m.id];
      ctx.fillStyle = m.spec.boss ? 'rgba(192,57,43,.9)' : 'rgba(25,25,35,.72)';
      ctx.fillRect(m.x - 10, m.y + (36 - sz) - 13, sz + 20, 11);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 7.5px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${caught ? '★ ' : ''}${m.spec.name}`, m.x + sz / 2, m.y + (36 - sz) - 5);
    }

    // 10. Linh thú đồng hành (Pokémon/Maple pet đi theo sau)
    if (rpg.activePet && RPG_MOBS[rpg.activePet]) {
      const pSpec = RPG_MOBS[rpg.activePet];
      const pim = loadImg(pSpec.sprite);
      const pdy = Math.abs(Math.sin(petPos.bob)) * -4;
      if (pim && pim.complete && pim.naturalWidth) {
        ctx.save();
        ctx.translate(petPos.x + 12, petPos.y + pdy);
        ctx.scale(player.dir < 0 ? -1 : 1, 1);
        ctx.drawImage(pim, -12, 0, 24, 24);
        ctx.restore();
      }
    }

    // 11. Nhân vật người chơi
    const hSpec = HERO_SPRITES.find((h) => h.id === rpg.heroCls) || HERO_SPRITES[0];
    const him = loadImg(hSpec.src);
    const wBob = player.onGround && player.vx !== 0 ? Math.abs(Math.sin(player.walkT)) * -3 : 0;
    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + wBob);
    ctx.scale(player.dir < 0 ? -1 : 1, 1);
    if (him && him.complete && him.naturalWidth) ctx.drawImage(him, -18, 0, 36, 40);
    ctx.restore();
    ctx.fillStyle = 'rgba(47,111,214,.92)';
    ctx.fillRect(player.x - 10, player.y + player.h + 2, player.w + 20, 11);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Bậc ${host.getRank().tier || 0}`, player.x + player.w / 2, player.y + player.h + 10);

    // 12. Đom đóm kiểu Ghost Online cho Rừng Sương
    if (zone.fireflies) {
      for (const ff of fireflies) {
        const fx = ff.x + Math.sin(t * 0.0012 * ff.sp + ff.ph) * 14;
        const fy = ff.y + Math.cos(t * 0.0015 * ff.sp + ff.ph) * 10;
        const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.004 + ff.ph));
        ctx.fillStyle = `rgba(170,255,220,${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  // ---- Xử lý tương tác (Chiến đấu / NPC / Cổng / Rương) ----
  async function interact() {
    if (modal) return;
    if (!nearTarget) {
      if (player.onGround) { player.vy = JUMP_VY; player.onGround = false; }
      return;
    }
    const t = nearTarget;
    if (t.kind === 'portal') {
      switchZone(t.data.to, t.data.spawnX, t.data.spawnY);
      return;
    }
    if (t.kind === 'npc') {
      openNpcModal(t.data);
      return;
    }
    if (t.kind === 'chest') {
      openChestModal(t.data);
      return;
    }
    if (t.kind === 'mob') {
      openBattleModal(t.data);
    }
  }

  function closeModal() {
    modal = null;
    ovEl.innerHTML = '';
    keys.left = keys.right = keys.up = keys.down = false;
    refreshHud();
  }

  // ---- 1. CHIẾN ĐẤU IELTS & THU PHỤC LINH THÚ KIỂU POKÉMON ----
  async function openBattleModal(entity) {
    cards = await host.getCards();
    if (cards.length < 4) {
      return toast('Cần ít nhất 4 từ vựng trong kho để chiến đấu IELTS!', 3000);
    }
    const spec = entity.spec;
    rpg = await saveRpg((r) => { if (!r.seen.includes(spec.id)) r.seen.push(spec.id); });
    const tier = host.getRank().tier || 0;
    const st = {
      kind: 'battle',
      entity,
      spec,
      mobHp: spec.hp,
      combo: 0,
      turn: 0,
      q: buildQuestion(cards, 0),
      ans: null,
      fx: '',
      msg: `Gặp ${spec.name} (${spec.en})! Trả lời đúng câu IELTS để tung đòn, máu thấp thì ném Linh Cầu thu phục.`,
      catching: false,
      done: null, // 'win' | 'caught' | 'lose'
    };
    modal = st;
    if (st.q?.mode === 'listen') speak(st.q.c.front);
    renderBattle();
  }

  function renderBattle() {
    if (!modal || modal.kind !== 'battle') return;
    const b = modal;
    const spec = b.spec;
    const prob = Math.round(catchProb(spec, b.mobHp) * 100);
    const hSpec = HERO_SPRITES.find((h) => h.id === rpg.heroCls) || HERO_SPRITES[0];
    const hpPct = Math.max(0, (b.mobHp / spec.hp) * 100);
    const myPct = Math.max(0, (player.hp / player.maxHp) * 100);

    if (b.done) {
      const icon = b.done === 'caught' ? '🔮' : b.done === 'win' ? '⚔️' : '💫';
      const head = b.done === 'caught'
        ? `Đã thu phục ${spec.name}!`
        : b.done === 'win' ? `Đánh bại ${spec.name}!` : 'Hết máu — tạm rút về hồi phục!';
      ovEl.innerHTML = `<div class="rpg-modal">
        <div class="center">
          <img src="${esc(spec.sprite)}" alt="${esc(spec.name)}" width="64" height="64" style="image-rendering:pixelated">
          <div style="font-size:1.15rem;font-weight:700;margin-top:4px">${icon} ${esc(head)}</div>
          <p class="small muted" style="margin:6px 0">${esc(b.msg)}</p>
        </div>
        <div class="row" style="margin-top:10px">
          ${b.done === 'caught' ? `<button class="btn grow" id="bEquipPet">🐾 Đem theo đi dạo</button>` : ''}
          <button class="btn primary grow" id="bClose">Tiếp tục phiêu lưu</button>
        </div>
      </div>`;
      ovEl.querySelector('#bEquipPet')?.addEventListener('click', async () => {
        rpg = await saveRpg((r) => { r.activePet = spec.id; });
        toast(`🐾 ${spec.name} đã chạy theo bên cạnh bạn!`);
        closeModal();
      });
      ovEl.querySelector('#bClose').onclick = closeModal;
      return;
    }

    const q = b.q;
    const qHead = q.mode === 'en2vi'
      ? `<div class="muted small">Nghĩa tiếng Việt của từ</div><div class="rpg-qword">${esc(q.c.front)} ${spk(q.c.front)}</div>`
      : q.mode === 'vi2en'
        ? `<div class="muted small">Từ tiếng Anh nào nghĩa là</div><div class="rpg-qword">${esc(q.c.back)}</div>`
        : `<div class="muted small">Nghe phát âm và chọn từ đúng</div><div class="rpg-qword"><button class="btn small" id="bListen">🔊 Nghe lại từ</button></div>`;

    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="rpg-arena ${b.fx}">
        <div class="rpg-unit">
          <img src="${esc(hSpec.src)}" alt="Bạn" width="46" height="46" style="image-rendering:pixelated">
          <div class="small"><b>Bạn</b> · ${player.hp}/${player.maxHp}</div>
          <div class="rpg-hpbar my"><i style="width:${myPct}%"></i></div>
        </div>
        <div class="rpg-vs">${b.combo >= 2 ? `<span class="tag yellow">Combo x${b.combo}</span>` : 'VS'}</div>
        <div class="rpg-unit">
          <img src="${esc(spec.sprite)}" alt="${esc(spec.name)}" width="50" height="50" style="image-rendering:pixelated" class="${b.fx === 'hit' ? 'hit' : ''}">
          <div class="small"><b>${esc(spec.name)}</b> · ${b.mobHp}/${spec.hp}</div>
          <div class="rpg-hpbar"><i style="width:${hpPct}%"></i></div>
        </div>
      </div>
      <div class="small" style="margin:6px 0;min-height:18px;color:var(--muted)">${esc(b.msg)}</div>
      <div class="rpg-qbox">${qHead}</div>
      <div class="opts rpg-opts">${q.opts.map((o, k) => {
        const cls = b.ans == null ? '' : o === q.c ? 'right' : k === b.ans ? 'wrong' : '';
        const txt = q.mode === 'en2vi' ? o.back : o.front;
        return `<button class="btn opt ${cls}" data-bk="${k}" ${b.ans != null || b.catching ? 'disabled' : ''}>${esc(txt)}</button>`;
      }).join('')}</div>
      <div class="row" style="margin-top:8px">
        <button class="btn grow ${hpPct <= 45 && rpg.orbs > 0 ? 'primary' : ''}" id="bCatch" ${rpg.orbs <= 0 || b.catching ? 'disabled' : ''}>🔮 Linh Cầu (${rpg.orbs}) · ${prob}%</button>
        ${b.ans != null ? '<button class="btn primary grow" id="bNext">Lượt tiếp →</button>' : '<button class="btn" id="bFlee">Chạy</button>'}
      </div>
    </div>`;

    ovEl.querySelector('#bListen')?.addEventListener('click', () => speak(q.c.front));
    ovEl.querySelector('#bFlee')?.addEventListener('click', closeModal);
    ovEl.querySelector('#bNext')?.addEventListener('click', () => {
      b.turn++;
      b.ans = null;
      b.fx = '';
      b.q = buildQuestion(cards, b.turn);
      if (b.q?.mode === 'listen') speak(b.q.c.front);
      renderBattle();
    });

    ovEl.querySelectorAll('[data-bk]').forEach((btn) => {
      btn.onclick = async () => {
        b.ans = +btn.dataset.bk;
        const ok = q.opts[b.ans] === q.c;
        speak(q.c.front);
        if (ok) {
          b.combo++;
          const tier = host.getRank().tier || 0;
          const crit = b.combo >= 3;
          const dmg = Math.round((15 + tier * 2 + Math.min(b.combo, 5) * 3) * (crit ? 1.5 : 1));
          b.mobHp = Math.max(0, b.mobHp - dmg);
          b.fx = 'hit';
          b.msg = crit ? `⚡ TUYỆT CHIÊU Combo x${b.combo}! Gây ${dmg} sát thương!` : `⚔️ Trả lời đúng! Gây ${dmg} sát thương cho ${spec.name}.`;
          if (b.mobHp <= 0) {
            await finishBattleWin(b, false);
            return;
          }
        } else {
          b.combo = 0;
          b.fx = 'hurt';
          player.hp = Math.max(0, player.hp - spec.atk);
          host.onWrongCard(q.c);
          b.msg = `💥 Sai rồi! ${spec.name} phản công -${spec.atk} HP. Từ "${q.c.front}" đã đưa về Ôn tập.`;
          if (player.hp <= 0) {
            player.hp = player.maxHp;
            b.done = 'lose';
            b.msg = 'Bạn đã được đưa về hồi đầy máu. Các từ sai đã vào phần Ôn tập hôm nay!';
            switchZone('village');
          }
        }
        refreshHud();
        renderBattle();
      };
    });

    ovEl.querySelector('#bCatch')?.addEventListener('click', async () => {
      if (rpg.orbs <= 0 || b.catching) return;
      b.catching = true;
      rpg = await saveRpg((r) => { r.orbs = Math.max(0, (r.orbs || 0) - 1); });
      refreshHud();
      b.msg = '🔮 Ném Linh Cầu! Linh Cầu đang rung lắc…';
      renderBattle();
      await new Promise((r) => setTimeout(r, 650));
      const p = catchProb(spec, b.mobHp);
      if (Math.random() <= p) {
        await finishBattleWin(b, true);
      } else {
        b.catching = false;
        b.msg = `💨 ${spec.name} thoát khỏi Linh Cầu! Hãy đánh yếu máu hơn nữa rồi thử lại.`;
        renderBattle();
      }
    });
  }

  async function finishBattleWin(b, caught) {
    const spec = b.spec;
    b.entity.alive = false;
    b.entity.respawnAt = performance.now() + 12000;

    // Giới hạn chống cày thưởng vàng/EXP mỗi ngày
    const today = dstr();
    const prevCount = rpg.battlesToday?.date === today ? rpg.battlesToday.count : 0;
    const dim = prevCount < RPG_DAILY_FULL_BATTLES ? 1 : prevCount < RPG_DAILY_FULL_BATTLES * 2 ? 0.5 : 0;
    const exp = Math.round(spec.exp * (caught ? 1.25 : 1) * dim);
    const gold = Math.round(spec.gold * (caught ? 1.15 : 1) * dim);

    rpg = await saveRpg((r) => {
      r.battlesToday = { date: today, count: prevCount + 1 };
      r.defeated[spec.id] = (r.defeated[spec.id] || 0) + 1;
      r.zoneKills[zone.id] = (r.zoneKills[zone.id] || 0) + 1;
      if (caught) {
        const prevPet = r.pets[spec.id];
        r.pets[spec.id] = prevPet
          ? { ...prevPet, lv: prevPet.lv + 1, count: (prevPet.count || 1) + 1 }
          : { id: spec.id, lv: 1, count: 1, caughtAt: today };
        if (!r.activePet) r.activePet = spec.id;
      } else if (r.activePet && r.pets[r.activePet]) {
        r.pets[r.activePet].wins = (r.pets[r.activePet].wins || 0) + 1;
        if (r.pets[r.activePet].wins % 3 === 0) r.pets[r.activePet].lv = (r.pets[r.activePet].lv || 1) + 1;
      }
    });

    await host.rewardBattle({ sk: 'voc', exp, gold, logKind: 'games' });
    wall = await host.getWallet();
    b.done = caught ? 'caught' : 'win';
    b.msg = `${exp || gold ? `Nhận +${exp} EXP · +${gold} 🪙` : 'Hôm nay đã săn nhiều lượt, trận này không thêm thưởng.'}${caught ? ` · ${spec.name} đã vào Sổ Linh Thú!` : ''}`;
    if (caught && spec.boss) host.celebrate({ em: '🔮', title: 'THU PHỤC BOSS!', head: spec.name, sub: 'Linh thú hiếm đã gia nhập đội của bạn!' });
    refreshHud();
    renderBattle();
  }

  // ---- 2. MỞ RƯƠNG KHO BÁU BẰNG CÂU HỎI IELTS ----
  async function openChestModal(ch) {
    cards = await host.getCards();
    if (cards.length < 4) return toast('Cần ít nhất 4 từ trong kho để mở rương!');
    const q = buildQuestion(cards, Math.floor(Math.random() * 2));
    modal = { kind: 'chest', ch, q, ans: null };
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>🎁 Rương Kho Báu (${esc(ch.lv)})</b><span class="grow"></span><button class="btn small" id="cClose">✕</button></div>
      <p class="muted small" style="margin:6px 0">Trả lời đúng 1 câu IELTS để mở khoá rương (+${ch.gold} 🪙, +${ch.exp} EXP, +${ch.orbs} 🔮).</p>
      <div class="rpg-qbox"><div class="muted small">${q.mode === 'en2vi' ? 'Nghĩa của từ' : 'Chọn từ tiếng Anh'}</div>
        <div class="rpg-qword">${esc(q.mode === 'en2vi' ? q.c.front : q.c.back)}</div></div>
      <div class="opts rpg-opts">${q.opts.map((o, k) => `<button class="btn opt" data-ck="${k}">${esc(q.mode === 'en2vi' ? o.back : o.front)}</button>`).join('')}</div>
    </div>`;
    ovEl.querySelector('#cClose').onclick = closeModal;
    ovEl.querySelectorAll('[data-ck]').forEach((btn) => {
      btn.onclick = async () => {
        const ok = q.opts[+btn.dataset.ck] === q.c;
        speak(q.c.front);
        if (ok) {
          rpg = await saveRpg((r) => {
            r.chests[ch.id] = dstr();
            r.orbs = (r.orbs || 0) + ch.orbs;
            r.chestsOpened = (r.chestsOpened || 0) + 1;
          });
          await host.rewardBattle({ sk: 'voc', exp: ch.exp, gold: ch.gold, logKind: 'games' });
          wall = await host.getWallet();
          toast(`🎁 Mở rương thành công! +${ch.gold} 🪙 · +${ch.exp} EXP · +${ch.orbs} 🔮`, 3200);
          closeModal();
        } else {
          host.onWrongCard(q.c);
          toast(`Sai mất rồi! Đáp án là "${q.mode === 'en2vi' ? q.c.back : q.c.front}". Thử lại sau nhé!`, 3200);
          closeModal();
        }
      };
    });
  }

  // ---- 3. HỘI THOẠI NPC (TRƯỞNG LÀNG / THƯƠNG NHÂN / THỢ RÈN) ----
  function openNpcModal(npc) {
    modal = { kind: 'npc', npc };
    let extra = '';
    if (npc.role === 'shop') {
      extra = `<div class="list" style="margin-top:8px">${RPG_SHOP.map((it) => `<div class="item row small">
        <span style="font-size:1.3rem">${it.em}</span>
        <div class="grow"><b>${esc(it.name)}</b><div class="muted">${esc(it.desc)}</div></div>
        <button class="btn small primary" data-buy="${it.id}" ${wall.gold < it.price ? 'disabled' : ''}>${it.price} 🪙</button>
      </div>`).join('')}</div>`;
    } else if (npc.role === 'quest') {
      extra = renderQuestsListHTML();
    } else if (npc.role === 'forge') {
      const r = host.getRank();
      extra = `<div class="callout blue" style="margin-top:8px"><div class="ci">⚒️</div><div class="grow small">Bậc hiện tại: <b>Bậc ${r.tier || 0}</b> · Sát thương cơ bản mỗi đòn đúng: <b>${15 + (r.tier || 0) * 2} HP</b> (Combo x3 nhân 1.5×). Chặng 2 sẽ mở Lò rèn vũ khí!</div></div>`;
    }
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row" style="gap:10px">
        <img src="${esc(npc.sprite)}" alt="${esc(npc.name)}" width="44" height="44" style="image-rendering:pixelated">
        <div class="grow"><b>${esc(npc.name)}</b><div class="small">${esc(npc.en)} ${spk(npc.en)}</div><div class="muted small">${esc(npc.vi)}</div></div>
        <button class="btn small" id="nClose">✕</button>
      </div>
      ${extra}
    </div>`;
    ovEl.querySelector('#nClose').onclick = closeModal;
    bindQuestButtons();
    ovEl.querySelectorAll('[data-buy]').forEach((b) => {
      b.onclick = async () => {
        const it = RPG_SHOP.find((x) => x.id === b.dataset.buy);
        if (!it) return;
        const paid = await host.spendGold(it.price);
        if (!paid) return toast('Chưa đủ vàng! Hãy ôn thẻ và làm nhiệm vụ kiếm thêm vàng nhé.');
        if (it.orbs) rpg = await saveRpg((r) => { r.orbs = (r.orbs || 0) + it.orbs; });
        if (it.heal) player.hp = player.maxHp;
        wall = await host.getWallet();
        refreshHud();
        toast(`Đã mua ${it.name}!`);
        openNpcModal(npc);
      };
    });
  }

  function renderQuestsListHTML() {
    return `<div class="list" style="margin-top:8px">${RPG_QUESTS.map((q) => {
      const st = rpg.npcQuests?.[q.id] || {};
      const prog = Math.min(q.need, questProgress(q, rpg));
      const done = prog >= q.need;
      let act = `<button class="btn small primary" data-qacc="${q.id}">Nhận</button>`;
      if (st.claimed) act = '<span class="tag green">Đã xong</span>';
      else if (st.accepted && done) act = `<button class="btn small primary" data-qclaim="${q.id}">Nhận thưởng</button>`;
      else if (st.accepted) act = `<span class="tag blue">${prog}/${q.need}</span>`;
      return `<div class="item row small"><span>${q.em}</span><div class="grow"><b>${esc(q.title)}</b><div class="muted">${esc(q.desc)}</div>
        <div class="muted">Thưởng: +${q.reward.gold} 🪙 · +${q.reward.exp} EXP · +${q.reward.orbs} 🔮</div></div>${act}</div>`;
    }).join('')}</div>`;
  }

  function bindQuestButtons() {
    ovEl.querySelectorAll('[data-qacc]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.qacc;
        rpg = await saveRpg((r) => { r.npcQuests[id] = { accepted: true, claimed: false }; });
        toast('📜 Đã nhận nhiệm vụ làng!');
        if (modal?.kind === 'npc') openNpcModal(modal.npc);
        else if (modal?.kind === 'quests') openQuestsModal();
      };
    });
    ovEl.querySelectorAll('[data-qclaim]').forEach((b) => {
      b.onclick = async () => {
        const q = RPG_QUESTS.find((x) => x.id === b.dataset.qclaim);
        if (!q || questProgress(q, rpg) < q.need) return;
        rpg = await saveRpg((r) => {
          r.npcQuests[q.id] = { accepted: true, claimed: true };
          r.orbs = (r.orbs || 0) + (q.reward.orbs || 0);
        });
        await host.rewardBattle({ sk: 'voc', exp: q.reward.exp, gold: q.reward.gold, logKind: 'games' });
        wall = await host.getWallet();
        refreshHud();
        toast(`🏆 Hoàn thành "${q.title}"! +${q.reward.gold} 🪙 · +${q.reward.exp} EXP · +${q.reward.orbs} 🔮`, 3500);
        if (modal?.kind === 'npc') openNpcModal(modal.npc);
        else if (modal?.kind === 'quests') openQuestsModal();
      };
    });
  }

  // ---- 4. SỔ LINH THÚ (POKÉDEX) & NHIỆM VỤ & BẢN ĐỒ NHANH ----
  function openBestiaryModal() {
    modal = { kind: 'bestiary' };
    const list = Object.values(RPG_MOBS);
    const caughtN = Object.keys(rpg.pets || {}).length;
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>📖 Sổ Linh Thú (${caughtN}/${list.length})</b><span class="grow"></span><button class="btn small" id="pClose">✕</button></div>
      <p class="muted small" style="margin:4px 0 8px">Đánh yếu máu quái rồi ném 🔮 Linh Cầu để thu phục. Chọn 1 Linh thú để đi theo bên cạnh bạn trên bản đồ 2D!</p>
      <div class="rpg-petgrid">${list.map((m) => {
        const p = rpg.pets?.[m.id];
        const seen = p || (rpg.seen || []).includes(m.id);
        const on = rpg.activePet === m.id;
        return `<div class="rpg-pet ${p ? 'got' : ''}">
          <img src="${esc(m.sprite)}" alt="${esc(m.name)}" width="40" height="40" style="image-rendering:pixelated;${seen ? '' : 'filter:brightness(0) opacity(.25)'}">
          <div class="small" style="font-weight:600">${seen ? esc(m.name) : '???'}</div>
          <div class="muted" style="font-size:.7rem">${p ? `Lv.${p.lv} · ${m.elem}` : seen ? `${m.lv} · Chưa bắt` : 'Chưa gặp'}</div>
          ${p ? `<button class="btn small ${on ? 'primary' : ''}" data-pet="${m.id}" style="margin-top:4px;width:100%">${on ? 'Đang theo' : 'Đem theo'}</button>` : ''}
        </div>`;
      }).join('')}</div>
    </div>`;
    ovEl.querySelector('#pClose').onclick = closeModal;
    ovEl.querySelectorAll('[data-pet]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.pet;
        rpg = await saveRpg((r) => { r.activePet = r.activePet === id ? null : id; });
        openBestiaryModal();
      };
    });
  }

  function openQuestsModal() {
    modal = { kind: 'quests' };
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>📜 Nhiệm vụ làng</b><span class="grow"></span><button class="btn small" id="qClose">✕</button></div>
      <p class="muted small" style="margin:4px 0">Tự động cập nhật khi bạn đánh bại quái, bắt Linh thú hoặc mở rương bằng câu hỏi IELTS.</p>
      ${renderQuestsListHTML()}
    </div>`;
    ovEl.querySelector('#qClose').onclick = closeModal;
    bindQuestButtons();
  }

  function openMapModal() {
    modal = { kind: 'map' };
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>🗺️ Bản đồ Thế giới 2D</b><span class="grow"></span><button class="btn small" id="mClose">✕</button></div>
      <div class="list" style="margin-top:8px">${Object.values(RPG_ZONES).map((z) => `<div class="item row small">
        <div class="grow"><b>${esc(z.name)}</b><div class="muted">${esc(z.sub)}</div></div>
        <button class="btn small ${z.id === zone.id ? '' : 'primary'}" data-zone="${z.id}" ${z.id === zone.id ? 'disabled' : ''}>${z.id === zone.id ? 'Đang ở đây' : 'Dịch chuyển'}</button>
      </div>`).join('')}</div>
    </div>`;
    ovEl.querySelector('#mClose').onclick = closeModal;
    ovEl.querySelectorAll('[data-zone]').forEach((b) => {
      b.onclick = () => { closeModal(); switchZone(b.dataset.zone); };
    });
  }

  // ---- Gắn sự kiện điều khiển (Cảm ứng + Bàn phím) ----
  el.querySelectorAll('[data-k]').forEach((btn) => {
    const k = btn.dataset.k;
    const down = (e) => { e.preventDefault(); keys[k] = true; btn.classList.add('on'); };
    const up = () => { keys[k] = false; btn.classList.remove('on'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
  });
  actBtn.onclick = interact;
  hintEl.onclick = interact;
  el.querySelector('#rpgBtnPets').onclick = openBestiaryModal;
  el.querySelector('#rpgBtnQuests').onclick = openQuestsModal;
  el.querySelector('#rpgBtnMap').onclick = openMapModal;
  el.querySelector('#rpgBtnCls').onclick = async () => {
    const idx = HERO_SPRITES.findIndex((h) => h.id === rpg.heroCls);
    const next = HERO_SPRITES[(idx + 1) % HERO_SPRITES.length];
    rpg = await saveRpg((r) => { r.heroCls = next.id; });
    toast(`🧙 Đổi lớp nhân vật: ${next.name}`);
  };

  const onKeyDown = (e) => {
    if (!canvas.isConnected) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { keys.left = true; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd') { keys.right = true; e.preventDefault(); }
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') { keys.up = true; e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 's') { keys.down = true; e.preventDefault(); }
    if (e.key === 'e' || e.key === 'Enter') { interact(); }
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') keys.up = false;
    if (e.key === 'ArrowDown' || e.key === 's') keys.down = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function cleanup() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }
  activeStop = cleanup;

  function loop(now) {
    if (destroyed || !canvas.isConnected) return cleanup();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    stepPhysics(dt);
    drawScene(now);
    rafId = requestAnimationFrame(loop);
  }

  refreshHud();
  rafId = requestAnimationFrame(loop);
}
