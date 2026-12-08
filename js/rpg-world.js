// Thế giới Phiêu lưu 2D (Phase 7 · Chặng 1 + 2: MapleStory × Ghost Online × Pokémon).
// 100% tài nguyên điện thoại (Canvas 2D sắc nét + IndexedDB, không backend, không đám mây, không API).
import { RPG_MOBS, RPG_FORGE, RPG_QUESTS, RPG_ZONES, RPG_DAILY_FULL_BATTLES, RPG_SHOP } from './rpg-data.js';
import {
  WEAPON_TIERS, evoStageOf, drawBackdrop, drawPlatform, drawLadder, drawProp,
  drawPortal, drawChest, drawHero, drawNpc, drawMobArt, mobPreviewURL, heroPreviewURL,
} from './rpg-art.js';
import { esc, dstr, shuffle, toast, spk } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { speak } from './speech.js';
import { weightedPick } from './srs.js';

const CW = 390;
const CH = 252;
const GRAVITY = 840;
const JUMP_VY = -325;
const MOVE_VX = 138;
const CLIMB_VY = 110;

const HERO_CLASSES = [
  { id: 'knight', name: 'Hiệp sĩ', em: '⚔️' },
  { id: 'mage', name: 'Pháp sư', em: '🪄' },
  { id: 'ranger', name: 'Cung thủ', em: '🏹' },
];

const BLANK_RPG = () => ({
  zone: 'village',
  heroCls: 'knight',
  weaponLv: 0,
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

export async function getRpg() {
  const r = await getMeta('rpg', null);
  return { ...BLANK_RPG(), ...(r || {}) };
}
export async function saveRpg(fn) {
  return updateMeta('rpg', (cur) => {
    const next = { ...BLANK_RPG(), ...(cur || {}) };
    const out = fn(next);
    return out === undefined ? next : out;
  }, BLANK_RPG());
}

export function weaponBonus(lv = 0) {
  return RPG_FORGE.find((f) => f.lv === lv)?.bonus || 0;
}

export function buildQuestion(cards, modeIdx = 0) {
  const pool = cards.length >= 4 ? cards : [];
  if (pool.length < 4) return null;
  const c = weightedPick(pool, 1)[0] || pool[0];
  const others = shuffle(pool.filter((x) => x.id !== c.id)).slice(0, 3);
  const opts = shuffle([c, ...others]);
  const modes = ['en2vi', 'vi2en', 'listen'];
  return { c, opts, mode: modes[modeIdx % modes.length] };
}

export function catchProb(mob, hp) {
  const ratio = Math.max(0, Math.min(1, hp / mob.hp));
  const p = mob.catchBase * (0.45 + (1 - ratio) * 1.15) + (ratio <= 0.4 ? 0.15 : 0);
  return Math.max(0.12, Math.min(0.95, p));
}

let activeStop = null;
export function stopRpgWorld() {
  if (activeStop) { activeStop(); activeStop = null; }
}

export async function mountRpgWorld(el, host) {
  stopRpgWorld();

  let rpg = await getRpg();
  let cards = await host.getCards();
  let wall = await host.getWallet();
  let zone = RPG_ZONES[rpg.zone] || RPG_ZONES.village;

  const maxHp = 100 + (host.getRank().tier || 0) * 10;
  const player = {
    x: zone.spawn.x, y: zone.spawn.y, w: 32, h: 40,
    vx: 0, vy: 0, dir: 1, onGround: false, onLadder: false, walkT: 0,
    hp: maxHp, maxHp,
  };
  const petPos = { x: player.x - 34, y: player.y + 16, bob: 0 };
  let camX = 0;
  let entities = [];
  const particles = Array.from({ length: 20 }, () => ({
    x: Math.random() * 1400, y: Math.random() * 210,
    vx: 0.01 + Math.random() * 0.02, vy: 0.012 + Math.random() * 0.016,
    ph: Math.random() * Math.PI * 2,
  }));

  const keys = { left: false, right: false, up: false, down: false };
  let modal = null;
  let nearTarget = null;
  let rafId = 0;
  let lastT = performance.now();
  let lastNearKey = '';
  let destroyed = false;

  const spawnMobsForZone = (z) => {
    entities = (z.mobs || []).map((m, idx) => ({
      ...m, spec: RPG_MOBS[m.id], dir: idx % 2 === 0 ? 1 : -1,
      alive: true, respawnAt: 0, bob: idx * 1.4,
    }));
  };
  spawnMobsForZone(zone);

  function switchZone(zoneId, sx, sy) {
    const next = RPG_ZONES[zoneId];
    if (!next) return;
    zone = next;
    player.x = sx ?? zone.spawn.x;
    player.y = sy ?? zone.spawn.y;
    player.vx = 0; player.vy = 0; player.onLadder = false;
    petPos.x = player.x - 34; petPos.y = player.y + 16;
    spawnMobsForZone(zone);
    saveRpg((r) => { r.zone = zone.id; }).then((r) => { rpg = r; refreshHud(); });
    toast(`🗺️ Đến ${zone.name}`, 1800);
    refreshHud();
  }

  el.innerHTML = `<div class="rpg-wrap">
    <div class="rpg-hud" id="rpgHud"></div>
    <div class="rpg-stage">
      <canvas id="rpgCanvas" width="${CW}" height="${CH}" aria-label="Thế giới phiêu lưu 2D MapleStory"></canvas>
      <div class="rpg-zonepill" id="rpgZonePill"></div>
      <div class="rpg-hint" id="rpgHint" hidden></div>
    </div>
    <div class="rpg-ctrl" id="rpgCtrl">
      <div class="rpg-dpad">
        <button class="btn rpg-k" data-k="left" aria-label="Đi trái">←</button>
        <button class="btn rpg-k" data-k="up" aria-label="Nhảy hoặc leo lên">↑</button>
        <button class="btn rpg-k" data-k="down" aria-label="Leo xuống">↓</button>
        <button class="btn rpg-k" data-k="right" aria-label="Đi phải">→</button>
      </div>
      <button class="btn primary rpg-act" id="rpgAct">✨ Nhảy</button>
    </div>
    <div class="rpg-bar">
      <button class="btn rpg-tab" id="rpgBtnPets"><span>🐾</span><small>Linh thú</small></button>
      <button class="btn rpg-tab" id="rpgBtnQuests"><span>📜</span><small>Nhiệm vụ</small></button>
      <button class="btn rpg-tab" id="rpgBtnForge"><span>⚒️</span><small>Lò rèn</small></button>
      <button class="btn rpg-tab" id="rpgBtnMap"><span>🗺️</span><small>Bản đồ</small></button>
      <button class="btn rpg-tab" id="rpgBtnCls"><span>🧙</span><small>Đổi lớp</small></button>
    </div>
    <div id="rpgOverlay"></div>
    <div id="rpgGuide"></div>
  </div>`;

  const canvas = el.querySelector('#rpgCanvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CW * dpr;
  canvas.height = CH * dpr;
  ctx.scale(dpr, dpr);

  const hudEl = el.querySelector('#rpgHud');
  const zonePillEl = el.querySelector('#rpgZonePill');
  const hintEl = el.querySelector('#rpgHint');
  const actBtn = el.querySelector('#rpgAct');
  const ovEl = el.querySelector('#rpgOverlay');
  const guideEl = el.querySelector('#rpgGuide');

  function questProgress(q, stRpg) {
    if (q.type === 'kill_zone') return stRpg.zoneKills?.[q.target] || 0;
    if (q.type === 'kill_mob') return stRpg.defeated?.[q.target] || 0;
    if (q.type === 'catch') return Object.keys(stRpg.pets || {}).length;
    if (q.type === 'chest') return stRpg.chestsOpened || 0;
    if (q.type === 'weapon') return stRpg.weaponLv || 0;
    return 0;
  }

  function refreshHud() {
    if (!hudEl) return;
    const petCount = Object.keys(rpg.pets || {}).length;
    const totMobs = Object.keys(RPG_MOBS).length;
    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    const cls = HERO_CLASSES.find((c) => c.id === rpg.heroCls) || HERO_CLASSES[0];
    const readyQ = RPG_QUESTS.filter((q) => {
      const st = rpg.npcQuests?.[q.id];
      return st?.accepted && !st.claimed && questProgress(q, rpg) >= q.need;
    }).length;
    hudEl.innerHTML = `<div class="rpg-ms-hud">
      <div class="rpg-lvbadge"><span>Bậc</span><b>${host.getRank().tier || 0}</b></div>
      <div class="rpg-hpmain">
        <div class="rpg-hpmeta"><span>${cls.em} ${cls.name} ${rpg.weaponLv ? `<b class="rpg-wtag">+${rpg.weaponLv}</b>` : ''}</span><span>HP ${player.hp}/${player.maxHp}</span></div>
        <div class="rpg-ms-bar"><i style="width:${hpPct}%"></i></div>
      </div>
      <div class="rpg-res">
        <span>🪙 <b>${wall.gold}</b></span>
        <span>🔮 <b>${rpg.orbs}</b></span>
        <span>🐾 <b>${petCount}/${totMobs}</b></span>
      </div>
    </div>`;
    zonePillEl.textContent = zone.name;
    const qBtn = el.querySelector('#rpgBtnQuests');
    if (qBtn) qBtn.innerHTML = `<span>📜${readyQ ? `<i class="rpg-qdot">${readyQ}</i>` : ''}</span><small>Nhiệm vụ</small>`;
    if (guideEl) {
      if (modal) {
        guideEl.innerHTML = '';
      } else {
        const curQ = RPG_QUESTS.find((q) => !rpg.npcQuests?.[q.id]?.claimed) || RPG_QUESTS[0];
        const qSt = rpg.npcQuests?.[curQ.id];
        const prog = Math.min(curQ.need, questProgress(curQ, rpg));
        const activePetSpec = rpg.activePet ? RPG_MOBS[rpg.activePet] : null;
        const petRec = rpg.activePet ? rpg.pets?.[rpg.activePet] : null;
        const petEvo = evoStageOf(petRec?.lv || 1);
        guideEl.innerHTML = `<div class="rpg-guide">
          <div class="row" style="gap:8px;align-items:center">
            <span style="font-size:1.25rem">${curQ.em}</span>
            <div class="grow small"><b>${esc(curQ.title)}</b><div class="muted">${esc(curQ.desc)}</div></div>
            <span class="tag ${qSt?.accepted ? (prog >= curQ.need ? 'green' : 'blue') : 'yellow'}">${qSt?.accepted ? `${prog}/${curQ.need}` : 'Chưa nhận'}</span>
          </div>
          <div class="rpg-gfoot small muted">
            <span>📍 ${esc(zone.sub)}</span>
            ${activePetSpec ? `<span>🐾 Đồng hành: <b>${esc(activePetSpec.evoNames[petEvo - 1])}</b> (Lv.${petRec?.lv || 1})</span>` : '<span>💡 Chạm quái để đấu IELTS &amp; ném 🔮 Linh Cầu thu phục!</span>'}
          </div>
        </div>`;
      }
    }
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
      actBtn.textContent = '✨ Nhảy';
      hintEl.hidden = true;
    }
  }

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
      if (player.vx !== 0) { player.dir = player.vx; player.walkT += dt * 11; }
      player.x += player.vx * MOVE_VX * dt;
      if (keys.up && player.onGround) { player.vy = JUMP_VY; player.onGround = false; }
      const prevFeet = player.y + player.h;
      player.vy = Math.min(480, player.vy + GRAVITY * dt);
      player.y += player.vy * dt;
      player.onGround = false;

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
      if (player.y + player.h > zone.groundY) {
        player.y = zone.groundY - player.h;
        player.vy = 0;
        player.onGround = true;
      }
    }

    player.x = Math.max(8, Math.min(zone.width - player.w - 8, player.x));

    // Linh thú đồng hành bám sát phía sau
    const tx = player.x + 16 - player.dir * 34;
    const ty = player.y + 24;
    petPos.x += (tx - petPos.x) * Math.min(1, dt * 6.5);
    petPos.y += (ty - petPos.y) * Math.min(1, dt * 6.5);
    petPos.bob += dt * 5;

    const wantCam = Math.max(0, Math.min(zone.width - CW, player.x - CW * 0.44));
    camX += (wantCam - camX) * Math.min(1, dt * 8);

    const now = performance.now();
    for (const m of entities) {
      if (!m.alive) { if (now >= m.respawnAt) m.alive = true; continue; }
      m.x += m.dir * m.speed * dt;
      if (m.x <= m.minX) { m.x = m.minX; m.dir = 1; }
      if (m.x >= m.maxX) { m.x = m.maxX; m.dir = -1; }
      m.bob += dt * 4.5;
    }

    nearTarget = null;
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;

    for (const m of entities) {
      if (!m.alive) continue;
      if (Math.hypot(pcx - m.x, pcy - m.y) < 38) {
        nearTarget = { kind: 'mob', id: m.uid, data: m, em: '⚔️', label: 'Chiến đấu', hint: `${m.spec.name} (${m.spec.lv}) · Bấm Chiến đấu!` };
        break;
      }
    }
    if (!nearTarget) {
      for (const ch of zone.chests || []) {
        if (rpg.chests?.[ch.id] !== dstr() && Math.hypot(pcx - (ch.x + 15), pcy - (ch.y + 15)) < 38) {
          nearTarget = { kind: 'chest', id: ch.id, data: ch, em: '🎁', label: 'Mở rương', hint: `Rương kho báu (${ch.lv}) · Giải 1 câu IELTS` };
          break;
        }
      }
    }
    if (!nearTarget) {
      for (const npc of zone.npcs || []) {
        if (Math.hypot(pcx - (npc.x + 18), pcy - (npc.y + 20)) < 44) {
          nearTarget = { kind: 'npc', id: npc.id, data: npc, em: '💬', label: npc.name, hint: `Nói chuyện với ${npc.name}` };
          break;
        }
      }
    }
    if (!nearTarget) {
      for (const pt of zone.portals || []) {
        if (Math.hypot(pcx - pt.x, pcy - (pt.y + 24)) < 40) {
          nearTarget = { kind: 'portal', id: pt.to, data: pt, em: '🌀', label: 'Vào cổng', hint: pt.label };
          break;
        }
      }
    }
    updateActionBtn();
  }

  // Vẽ minimap thu nhỏ kiểu MapleStory ở góc phải trên
  function drawMinimap() {
    const mw = 82, mh = 24, mx = CW - mw - 8, my = 8;
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,.66)';
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.stroke();
    const sx = (wx) => mx + 5 + (wx / zone.width) * (mw - 10);
    const sy = (wy) => my + 4 + (wy / CH) * (mh - 8);
    // Portals (xanh ngọc)
    ctx.fillStyle = '#38bdf8';
    for (const pt of zone.portals || []) ctx.fillRect(sx(pt.x) - 1.5, sy(pt.y + 20) - 1.5, 3, 3);
    // NPCs (vàng)
    ctx.fillStyle = '#fde047';
    for (const n of zone.npcs || []) ctx.fillRect(sx(n.x) - 1.5, sy(n.y + 20) - 1.5, 3, 3);
    // Mobs (đỏ)
    ctx.fillStyle = '#fb7185';
    for (const m of entities) if (m.alive) ctx.fillRect(sx(m.x) - 1.2, sy(m.y) - 1.2, 2.4, 2.4);
    // Player (trắng nổi bật)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(sx(player.x + 16), sy(player.y + 20), 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawScene(t) {
    drawBackdrop(ctx, zone, camX, CW, CH, t, particles);

    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    for (const pf of zone.platforms) drawPlatform(ctx, pf, zone);
    for (const ld of zone.ladders || []) drawLadder(ctx, ld);
    for (const p of zone.props || []) drawProp(ctx, p, t);
    for (const pt of zone.portals || []) drawPortal(ctx, pt, t);
    for (const ch of zone.chests || []) drawChest(ctx, ch, rpg.chests?.[ch.id] === dstr(), t);
    for (const npc of zone.npcs || []) drawNpc(ctx, npc, t);

    // Quái tuần tra
    for (const m of entities) {
      if (!m.alive) continue;
      const sc = m.spec.boss ? 1.25 : 0.96;
      const dy = Math.abs(Math.sin(m.bob)) * -3.2;
      drawMobArt(ctx, m.id, m.x, m.y + dy, sc, m.dir, t, m.spec.boss ? 2 : 1);
      // Nhãn tên + ★ nếu đã bắt
      const caught = !!rpg.pets?.[m.id];
      const lbl = `${caught ? '★ ' : ''}${m.spec.name}`;
      ctx.save();
      ctx.font = 'bold 7.5px sans-serif';
      const tw = ctx.measureText(lbl).width + 10;
      ctx.fillStyle = m.spec.boss ? 'rgba(185,28,28,.9)' : 'rgba(15,23,42,.78)';
      ctx.beginPath(); ctx.roundRect(m.x - tw / 2, m.y - (m.spec.boss ? 34 : 26), tw, 11, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.fillText(lbl, m.x, m.y - (m.spec.boss ? 26 : 18));
      ctx.restore();
    }

    // Linh thú đồng hành tiến hoá (chạy/bay theo nhân vật!)
    if (rpg.activePet && RPG_MOBS[rpg.activePet]) {
      const petRec = rpg.pets?.[rpg.activePet];
      const evo = evoStageOf(petRec?.lv || 1);
      const pdy = Math.abs(Math.sin(petPos.bob)) * -4;
      drawMobArt(ctx, rpg.activePet, petPos.x, petPos.y + pdy, evo >= 3 ? 0.78 : 0.68, player.dir, t, evo);
    }

    // Nhân vật người chơi MapleStory
    drawHero(ctx, player.x, player.y, player.dir, rpg.heroCls, rpg.weaponLv, player.walkT, player.vx !== 0, !player.onGround, t, host.getRank().tier || 0);

    ctx.restore();
    drawMinimap();
  }

  async function interact() {
    if (modal) return;
    if (!nearTarget) {
      if (player.onGround) { player.vy = JUMP_VY; player.onGround = false; }
      return;
    }
    const t = nearTarget;
    if (t.kind === 'portal') return switchZone(t.data.to, t.data.spawnX, t.data.spawnY);
    if (t.kind === 'npc') return openNpcModal(t.data);
    if (t.kind === 'chest') return openChestModal(t.data);
    if (t.kind === 'mob') return openBattleModal(t.data);
  }

  function closeModal() {
    modal = null;
    ovEl.innerHTML = '';
    if (guideEl) guideEl.hidden = false;
    keys.left = keys.right = keys.up = keys.down = false;
    refreshHud();
  }
  function setModal(m) {
    modal = m;
    if (guideEl) guideEl.hidden = !!m;
  }

  // ---- 1. CHIẾN ĐẤU IELTS KIỂU MAPLESTORY & BẮT LINH THÚ POKÉMON ----
  async function openBattleModal(entity) {
    cards = await host.getCards();
    if (cards.length < 4) return toast('Cần ít nhất 4 từ vựng trong kho để chiến đấu IELTS!', 3000);
    const spec = entity.spec;
    rpg = await saveRpg((r) => { if (!r.seen.includes(spec.id)) r.seen.push(spec.id); });
    const st = {
      kind: 'battle', entity, spec, mobHp: spec.hp, combo: 0, turn: 0,
      q: buildQuestion(cards, 0), ans: null, fx: '', dmgPop: '',
      msg: `Chạm trán ${spec.name} (${spec.lv})! Trả lời đúng để ra đòn, yếu máu thì ném Linh Cầu!`,
      catching: false, done: null,
    };
    setModal(st);
    if (st.q?.mode === 'listen') speak(st.q.c.front);
    renderBattle();
  }

  function renderBattle() {
    if (!modal || modal.kind !== 'battle') return;
    const b = modal;
    const spec = b.spec;
    const prob = Math.round(catchProb(spec, b.mobHp) * 100);
    const hpPct = Math.max(0, (b.mobHp / spec.hp) * 100);
    const myPct = Math.max(0, (player.hp / player.maxHp) * 100);
    const mobImg = mobPreviewURL(spec.id, spec.boss ? 2 : 1);
    const heroImg = heroPreviewURL(rpg.heroCls, rpg.weaponLv);

    if (b.done) {
      const icon = b.done === 'caught' ? '🔮' : b.done === 'win' ? '⚔️' : '💫';
      const head = b.done === 'caught' ? `Thu phục thành công ${spec.name}!`
        : b.done === 'win' ? `Đánh bại ${spec.name}!` : 'Hết máu — tạm rút về Làng hồi phục!';
      ovEl.innerHTML = `<div class="rpg-modal">
        <div class="center">
          <img src="${mobImg}" alt="${esc(spec.name)}" width="72" height="72">
          <div style="font-size:1.15rem;font-weight:700;margin-top:4px">${icon} ${esc(head)}</div>
          <p class="small muted" style="margin:6px 0">${esc(b.msg)}</p>
        </div>
        <div class="row" style="margin-top:10px">
          ${b.done === 'caught' ? '<button class="btn grow" id="bEquipPet">🐾 Đem theo đi dạo</button>' : ''}
          <button class="btn primary grow" id="bClose">Tiếp tục phiêu lưu</button>
        </div>
      </div>`;
      ovEl.querySelector('#bEquipPet')?.addEventListener('click', async () => {
        rpg = await saveRpg((r) => { r.activePet = spec.id; });
        toast(`🐾 ${spec.name} đã chạy theo bạn trên bản đồ!`);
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
      <div class="rpg-arena ${b.fx}" style="background:linear-gradient(180deg,${zone.sky[0]}44,${zone.ground[0]}28)">
        <div class="rpg-unit">
          <img src="${heroImg}" alt="Bạn" width="58" height="58">
          <div class="small"><b>Bạn</b> · ${player.hp}/${player.maxHp}</div>
          <div class="rpg-hpbar my"><i style="width:${myPct}%"></i></div>
        </div>
        <div class="rpg-vs">${b.combo >= 2 ? `<span class="tag yellow">Combo x${b.combo}</span>` : 'VS'}</div>
        <div class="rpg-unit" style="position:relative">
          ${b.dmgPop ? `<div class="rpg-dmgpop">${esc(b.dmgPop)}</div>` : ''}
          <img src="${mobImg}" alt="${esc(spec.name)}" width="58" height="58" class="${b.fx === 'hit' ? 'hit' : ''}">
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
      b.turn++; b.ans = null; b.fx = ''; b.dmgPop = '';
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
          const base = 15 + tier * 2 + weaponBonus(rpg.weaponLv) + Math.min(b.combo, 5) * 3;
          const dmg = Math.round(base * (crit ? 1.5 : 1));
          b.mobHp = Math.max(0, b.mobHp - dmg);
          b.fx = 'hit';
          b.dmgPop = crit ? `⚡ -${dmg}!` : `-${dmg}`;
          b.msg = crit ? `⚡ TUYỆT CHIÊU Combo x${b.combo}! Gây ${dmg} sát thương!` : `⚔️ Trúng đòn! Gây ${dmg} sát thương cho ${spec.name}.`;
          if (b.mobHp <= 0) { await finishBattleWin(b, false); return; }
        } else {
          b.combo = 0; b.fx = 'hurt'; b.dmgPop = '';
          player.hp = Math.max(0, player.hp - spec.atk);
          host.onWrongCard(q.c);
          b.msg = `💥 Sai rồi! ${spec.name} phản công -${spec.atk} HP. Từ "${q.c.front}" đã về Ôn tập.`;
          if (player.hp <= 0) {
            player.hp = player.maxHp;
            b.done = 'lose';
            b.msg = 'Bạn được đưa về Làng Khởi Nguyên hồi đầy máu. Các từ sai đã vào Ôn tập!';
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
      b.msg = '🔮 Linh Cầu bay ra và đang rung lắc 3 nhịp…';
      renderBattle();
      await new Promise((r) => setTimeout(r, 650));
      if (Math.random() <= catchProb(spec, b.mobHp)) {
        await finishBattleWin(b, true);
      } else {
        b.catching = false;
        b.msg = `💨 ${spec.name} bật thoát! Hãy đánh thêm 1–2 câu IELTS cho yếu máu rồi ném tiếp.`;
        renderBattle();
      }
    });
  }

  async function finishBattleWin(b, caught) {
    const spec = b.spec;
    b.entity.alive = false;
    b.entity.respawnAt = performance.now() + 12000;

    const today = dstr();
    const prevCount = rpg.battlesToday?.date === today ? rpg.battlesToday.count : 0;
    const dim = prevCount < RPG_DAILY_FULL_BATTLES ? 1 : prevCount < RPG_DAILY_FULL_BATTLES * 2 ? 0.5 : 0;
    const exp = Math.round(spec.exp * (caught ? 1.25 : 1) * dim);
    const gold = Math.round(spec.gold * (caught ? 1.15 : 1) * dim);

    let evolvedName = '';
    rpg = await saveRpg((r) => {
      r.battlesToday = { date: today, count: prevCount + 1 };
      r.defeated[spec.id] = (r.defeated[spec.id] || 0) + 1;
      r.zoneKills[zone.id] = (r.zoneKills[zone.id] || 0) + 1;
      if (caught) {
        const prevPet = r.pets[spec.id];
        const nextLv = prevPet ? prevPet.lv + 1 : 1;
        if (prevPet && evoStageOf(nextLv) > evoStageOf(prevPet.lv)) {
          evolvedName = spec.evoNames[evoStageOf(nextLv) - 1];
        }
        r.pets[spec.id] = prevPet
          ? { ...prevPet, lv: nextLv, count: (prevPet.count || 1) + 1 }
          : { id: spec.id, lv: 1, count: 1, caughtAt: today };
        if (!r.activePet) r.activePet = spec.id;
      } else if (r.activePet && r.pets[r.activePet]) {
        const ap = r.pets[r.activePet];
        ap.wins = (ap.wins || 0) + 1;
        if (ap.wins % 2 === 0) {
          const oldEvo = evoStageOf(ap.lv || 1);
          ap.lv = (ap.lv || 1) + 1;
          const newEvo = evoStageOf(ap.lv);
          if (newEvo > oldEvo) evolvedName = RPG_MOBS[r.activePet].evoNames[newEvo - 1];
        }
      }
    });

    await host.rewardBattle({ sk: 'voc', exp, gold, logKind: 'games' });
    wall = await host.getWallet();
    b.done = caught ? 'caught' : 'win';
    b.msg = `${exp || gold ? `Nhận +${exp} EXP · +${gold} 🪙` : 'Hôm nay đã săn nhiều lượt, trận này không thêm thưởng.'}${evolvedName ? ` ✨ Linh thú tiến hoá thành ${evolvedName}!` : ''}`;
    if (caught && spec.boss) host.celebrate({ em: '🐉', title: 'THU PHỤC BOSS!', head: spec.name, sub: 'Linh thú huyền thoại đã gia nhập đội của bạn!' });
    else if (evolvedName) host.celebrate({ em: '✨', title: 'TIẾN HOÁ LINH THÚ!', head: evolvedName, sub: 'Linh thú đồng hành đã đổi hình dáng mới!' });
    refreshHud();
    renderBattle();
  }

  // ---- 2. LÒ RÈN VŨ KHÍ (RÈN BẰNG VÀNG + THỬ THÁCH IELTS → ĐỔI HÌNH VŨ KHÍ PHÁT SÁNG!) ----
  async function openForgeModal() {
    cards = await host.getCards();
    const curLv = rpg.weaponLv || 0;
    const nxt = RPG_FORGE.find((f) => f.lv === curLv + 1);
    const curTier = WEAPON_TIERS[curLv];
    const nxtTier = nxt ? WEAPON_TIERS[nxt.lv] : null;
    setModal({ kind: 'forge', trial: null });

    const renderForgeHome = () => {
      ovEl.innerHTML = `<div class="rpg-modal">
        <div class="row"><b>⚒️ Lò Rèn Vũ Khí</b><span class="grow"></span><button class="btn small" id="fClose">✕</button></div>
        <div class="rpg-arena" style="margin-top:8px">
          <div class="rpg-unit">
            <img src="${heroPreviewURL(rpg.heroCls, curLv)}" alt="Hiện tại" width="60" height="60">
            <div class="small"><b>+${curLv} · ${esc(curTier.name)}</b></div>
            <div class="muted" style="font-size:.72rem">+${weaponBonus(curLv)} sát thương</div>
          </div>
          <div class="rpg-vs">→</div>
          <div class="rpg-unit">
            <img src="${heroPreviewURL(rpg.heroCls, nxt ? nxt.lv : curLv)}" alt="Kế tiếp" width="60" height="60">
            <div class="small"><b>${nxt ? `+${nxt.lv} · ${esc(nxtTier.name)}` : 'Đã tối đa +5!'}</b></div>
            <div class="muted" style="font-size:.72rem">${nxt ? `+${nxt.bonus} sát thương` : 'Đỉnh cao Thần khí'}</div>
          </div>
        </div>
        ${nxt ? `<p class="muted small" style="margin:8px 0">Cần <b>${nxt.gold} 🪙</b> và trả lời đúng liên tiếp <b>${nxt.qs} câu IELTS</b> để rèn thành công. Sai câu nào không mất vàng, thử lại được ngay!</p>
          <button class="btn primary block" id="fStart" ${wall.gold < nxt.gold || cards.length < 4 ? 'disabled' : ''}>⚒️ Rèn lên +${nxt.lv} (${nxt.gold} 🪙)</button>` : '<p class="small center" style="margin-top:8px">🏆 Bạn đã rèn tới vũ khí Thần khí tối thượng!</p>'}
      </div>`;
      ovEl.querySelector('#fClose').onclick = closeModal;
      ovEl.querySelector('#fStart')?.addEventListener('click', () => {
        if (wall.gold < nxt.gold) return toast('Chưa đủ vàng!');
        const qs = Array.from({ length: nxt.qs }, (_, i) => buildQuestion(cards, i));
        renderForgeTrial(nxt, qs, 0);
      });
    };

    const renderForgeTrial = (target, qs, idx) => {
      const q = qs[idx];
      ovEl.innerHTML = `<div class="rpg-modal">
        <div class="row"><b>🔥 Thử lửa lò rèn (${idx + 1}/${qs.length})</b><span class="grow"></span><button class="btn small" id="fCancel">Huỷ</button></div>
        <div class="rpg-qbox"><div class="muted small">${q.mode === 'en2vi' ? 'Nghĩa tiếng Việt của' : 'Chọn từ tiếng Anh'}</div>
          <div class="rpg-qword">${esc(q.mode === 'en2vi' ? q.c.front : q.c.back)}</div></div>
        <div class="opts rpg-opts">${q.opts.map((o, k) => `<button class="btn opt" data-fk="${k}">${esc(q.mode === 'en2vi' ? o.back : o.front)}</button>`).join('')}</div>
      </div>`;
      ovEl.querySelector('#fCancel').onclick = closeModal;
      ovEl.querySelectorAll('[data-fk]').forEach((b) => {
        b.onclick = async () => {
          const ok = q.opts[+b.dataset.fk] === q.c;
          speak(q.c.front);
          if (!ok) {
            host.onWrongCard(q.c);
            toast(`Chưa rèn xong! Đáp án là "${q.mode === 'en2vi' ? q.c.back : q.c.front}". Không mất vàng, thử lại nhé!`, 3400);
            return renderForgeHome();
          }
          if (idx + 1 < qs.length) return renderForgeTrial(target, qs, idx + 1);
          const paid = await host.spendGold(target.gold);
          if (!paid) { toast('Chưa đủ vàng!'); return renderForgeHome(); }
          rpg = await saveRpg((r) => { r.weaponLv = target.lv; });
          await host.rewardBattle({ sk: 'voc', exp: 12, gold: 0, logKind: 'games' });
          wall = await host.getWallet();
          refreshHud();
          host.celebrate({ em: '⚒️', title: 'RÈN VŨ KHÍ THÀNH CÔNG!', head: target.name, sub: `Vũ khí phát sáng mới đã hiện trên tay bạn (+${target.bonus} sát thương)!` });
          closeModal();
        };
      });
    };

    renderForgeHome();
  }

  // ---- 3. RƯƠNG KHO BÁU ----
  async function openChestModal(ch) {
    cards = await host.getCards();
    if (cards.length < 4) return toast('Cần ít nhất 4 từ trong kho để mở rương!');
    const q = buildQuestion(cards, Math.floor(Math.random() * 2));
    setModal({ kind: 'chest', ch, q });
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>🎁 Rương Kho Báu (${esc(ch.lv)})</b><span class="grow"></span><button class="btn small" id="cClose">✕</button></div>
      <p class="muted small" style="margin:6px 0">Trả lời đúng 1 câu IELTS để mở rương (+${ch.gold} 🪙, +${ch.exp} EXP, +${ch.orbs} 🔮).</p>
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
        } else {
          host.onWrongCard(q.c);
          toast(`Sai mất rồi! Đáp án là "${q.mode === 'en2vi' ? q.c.back : q.c.front}".`, 3000);
        }
        closeModal();
      };
    });
  }

  // ---- 4. HỘI THOẠI NPC ----
  function openNpcModal(npc) {
    if (npc.role === 'forge') return openForgeModal();
    setModal({ kind: 'npc', npc });
    const extra = npc.role === 'shop'
      ? `<div class="list" style="margin-top:8px">${RPG_SHOP.map((it) => `<div class="item row small">
          <span style="font-size:1.3rem">${it.em}</span>
          <div class="grow"><b>${esc(it.name)}</b><div class="muted">${esc(it.desc)}</div></div>
          <button class="btn small primary" data-buy="${it.id}" ${wall.gold < it.price ? 'disabled' : ''}>${it.price} 🪙</button>
        </div>`).join('')}</div>`
      : renderQuestsListHTML();
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row" style="gap:10px">
        <span style="font-size:2rem">${npc.role === 'shop' ? '🧳' : '🧙‍♂️'}</span>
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
        if (!paid) return toast('Chưa đủ vàng! Ôn thẻ và làm nhiệm vụ để kiếm vàng nhé.');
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
      let act = `<button class="btn small primary" data-qacc="${q.id}">Nhận</button>`;
      if (st.claimed) act = '<span class="tag green">Đã xong</span>';
      else if (st.accepted && prog >= q.need) act = `<button class="btn small primary" data-qclaim="${q.id}">Nhận thưởng</button>`;
      else if (st.accepted) act = `<span class="tag blue">${prog}/${q.need}</span>`;
      return `<div class="item row small"><span>${q.em}</span><div class="grow"><b>${esc(q.title)}</b><div class="muted">${esc(q.desc)}</div>
        <div class="muted">Thưởng: +${q.reward.gold} 🪙 · +${q.reward.exp} EXP · +${q.reward.orbs} 🔮</div></div>${act}</div>`;
    }).join('')}</div>`;
  }

  function bindQuestButtons() {
    ovEl.querySelectorAll('[data-qacc]').forEach((b) => {
      b.onclick = async () => {
        rpg = await saveRpg((r) => { r.npcQuests[b.dataset.qacc] = { accepted: true, claimed: false }; });
        toast('📜 Đã nhận nhiệm vụ!');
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

  // ---- 5. SỔ LINH THÚ (10 LOÀI · TIẾN HOÁ 3 BẬC) & BẢN ĐỒ 5 VÙNG ----
  function openBestiaryModal() {
    setModal({ kind: 'bestiary' });
    const list = Object.values(RPG_MOBS);
    const caughtN = Object.keys(rpg.pets || {}).length;
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>🐾 Sổ Linh Thú (${caughtN}/${list.length})</b><span class="grow"></span><button class="btn small" id="pClose">✕</button></div>
      <p class="muted small" style="margin:4px 0 8px">Đem Linh thú theo khi chiến đấu IELTS để tăng cấp & tiến hoá: <b>Bậc 2 (Lv.4)</b> có hào quang, <b>Bậc 3 (Lv.8)</b> mang vương miện hoàng kim!</p>
      <div class="rpg-petgrid">${list.map((m) => {
        const p = rpg.pets?.[m.id];
        const seen = p || (rpg.seen || []).includes(m.id);
        const evo = evoStageOf(p?.lv || 1);
        const dispName = p ? m.evoNames[evo - 1] : m.name;
        const on = rpg.activePet === m.id;
        return `<div class="rpg-pet ${p ? 'got' : ''}">
          <img src="${mobPreviewURL(m.id, evo)}" alt="${esc(dispName)}" width="50" height="50" style="${seen ? '' : 'filter:brightness(0) opacity(.22)'}">
          <div class="small" style="font-weight:600">${seen ? esc(dispName) : '???'}</div>
          <div class="muted" style="font-size:.7rem">${p ? `Lv.${p.lv} · Bậc ${evo}/3 · ${m.elem}` : seen ? `${m.lv} · Chưa bắt` : 'Chưa gặp'}</div>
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
    setModal({ kind: 'quests' });
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>📜 Nhiệm vụ 6 Chương</b><span class="grow"></span><button class="btn small" id="qClose">✕</button></div>
      <p class="muted small" style="margin:4px 0">Tự động cập nhật khi bạn đánh quái, bắt Linh thú, mở rương hoặc rèn vũ khí thật.</p>
      ${renderQuestsListHTML()}
    </div>`;
    ovEl.querySelector('#qClose').onclick = closeModal;
    bindQuestButtons();
  }

  function openMapModal() {
    setModal({ kind: 'map' });
    ovEl.innerHTML = `<div class="rpg-modal">
      <div class="row"><b>🗺️ Bản đồ 5 Vùng Đất (A1 → C2)</b><span class="grow"></span><button class="btn small" id="mClose">✕</button></div>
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
  el.querySelector('#rpgBtnForge').onclick = openForgeModal;
  el.querySelector('#rpgBtnMap').onclick = openMapModal;
  el.querySelector('#rpgBtnCls').onclick = async () => {
    const idx = HERO_CLASSES.findIndex((h) => h.id === rpg.heroCls);
    const next = HERO_CLASSES[(idx + 1) % HERO_CLASSES.length];
    rpg = await saveRpg((r) => { r.heroCls = next.id; });
    refreshHud();
    toast(`${next.em} Đổi lớp nhân vật: ${next.name}`);
  };

  const onKeyDown = (e) => {
    if (!canvas.isConnected) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { keys.left = true; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd') { keys.right = true; e.preventDefault(); }
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') { keys.up = true; e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 's') { keys.down = true; e.preventDefault(); }
    if (e.key === 'e' || e.key === 'Enter') interact();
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
