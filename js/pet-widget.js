// Thẻ Linh Thú tương tác ngang ngay dưới Thẻ Nhân Vật (Phase 23A · v1.70.0)
// - Góc trái trên: đảo nhanh giữa 3 ô Linh Thú [1] [2] [3]
// - Sân chơi pixel-art ngang: Linh Thú tự đi qua đi lại, chạm tương tác, dọn 💩, ăn/uống/tắm/chơi có hiệu ứng
// - Đổi nền cảnh nhanh (4 nền pixel-art) & xem kỹ năng tiến hóa

import {
  PET_ELEMENTS, PET_HABITATS, PET_ITEMS, PET_PROPS, PET_MAX_SLOTS,
} from './pet-data.js';
import {
  getPetState, getPetBag, switchPetSlot, setActiveHabitat,
  carePetWithItem, interactPet, petDisplayInfo,
} from './pet-engine.js';
import { openRandomEggModal } from './checkin-shop.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let activeRaf = null;
function stopLoop() {
  if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
}

// Chọn vật phẩm tốt nhất có sẵn trong túi theo loại chăm sóc (food/water/bath/toy)
function pickBestItem(bag, cat) {
  const candidates = Object.values(PET_ITEMS)
    .filter((it) => it.cat === cat && (bag[it.id] || 0) > 0)
    .sort((a, b) => a.price - b.price); // dùng loại cơ bản trước để tiết kiệm
  return candidates[0] || null;
}

function spawnParticle(stageEl, emoji, xPct = 50) {
  if (!stageEl) return;
  const p = document.createElement('span');
  p.className = 'pet-fx';
  p.textContent = emoji;
  p.style.left = `${xPct}%`;
  stageEl.appendChild(p);
  setTimeout(() => p.remove(), 950);
}

function showBubble(stageEl, text, xPct = 50) {
  if (!stageEl) return;
  stageEl.querySelector('.pet-bubble')?.remove();
  const b = document.createElement('div');
  b.className = 'pet-bubble';
  b.textContent = text;
  b.style.left = `${Math.max(18, Math.min(82, xPct))}%`;
  stageEl.appendChild(b);
  setTimeout(() => b.remove(), 2200);
}

function openPetDetailModal(pet, info, st, onRefresh, goShop) {
  document.querySelector('.pet-modal-backdrop')?.remove();
  const el = PET_ELEMENTS[info.sp.elem];
  const bd = document.createElement('div');
  bd.className = 'pet-modal-backdrop';
  const evoStages = [
    { lv: 'Lv.1', lbl: 'Trứng nứt', img: PET_PROPS.eggCrack, unlocked: pet.lv >= 1 },
    { lv: 'Lv.2', lbl: 'Nở 1/2', img: PET_PROPS.eggHalf, unlocked: pet.lv >= 2 },
    { lv: 'Lv.3', lbl: info.sp.stages.baby.name, img: info.sp.stages.baby.img, unlocked: pet.lv >= 3 },
    { lv: 'Lv.10', lbl: info.sp.stages.evo1.name, img: info.sp.stages.evo1.img, unlocked: pet.lv >= 10 },
    { lv: 'Lv.30', lbl: info.sp.stages.evo2.name, img: info.sp.stages.evo2.img, unlocked: pet.lv >= 30 },
    { lv: 'Lv.100', lbl: info.sp.stages.evo3.name, img: info.sp.stages.evo3.img, unlocked: pet.lv >= 100 },
  ];
  bd.innerHTML = `<div class="pet-modal" role="dialog" aria-modal="true">
    <div class="pet-modal-head">
      <div>
        <div class="pet-modal-title">${el.em} ${esc(info.name)} <span class="tag" style="background:${el.bg};color:${el.color}">Lv.${pet.lv}</span></div>
        <div class="muted small">${esc(info.stageTitle)} · ${info.happyBoost ? '✨ Đang hưng phấn (+20% EXP, +10% ATK)' : info.neglected ? '😢 Đang đói/bẩn (tạm dừng EXP)' : '😊 Trạng thái ổn định'}</div>
      </div>
      <button class="icon-btn" data-close aria-label="Đóng">✕</button>
    </div>
    <div class="pet-detail-stats">
      <div><span>❤️ HP</span><b>${info.stats.hp}</b></div>
      <div><span>⚔️ ATK</span><b>${info.stats.atk}</b></div>
      <div><span>⚡ SPD</span><b>${info.stats.spd}</b></div>
      <div><span>💗 Thiện cảm</span><b>${Math.round(info.affection)}%</b></div>
    </div>
    <div class="section" style="margin:10px 0 6px">Lộ trình Tiến hóa (Lv.1 → Lv.100 · Bí ẩn)</div>
    <div class="pet-evo-strip">${evoStages.map((s) => `<div class="pet-evo-step ${s.unlocked ? 'on' : 'locked'}">
      <div class="pet-evo-img-wrap">
        <img class="pet-pixel-img ${s.unlocked ? '' : 'is-silhouette'}" src="${s.img}" alt="" />
        ${s.unlocked ? '' : '<span class="pet-evo-q">?</span>'}
      </div>
      <b>${s.lv}</b>
      <small>${s.unlocked ? esc(s.lbl) : '???'}</small>
    </div>`).join('')}</div>
    <div class="section" style="margin:10px 0 6px">Kỹ năng Chiến đấu riêng</div>
    <div class="pet-skill-list">${(info.sp.skills || []).map((sk) => {
      const ok = pet.lv >= sk.unlockLv;
      return `<div class="pet-skill-row ${ok ? 'on' : ''}">
        <span class="pet-sk-em">${sk.em}</span>
        <div class="grow">
          <div><b>${esc(sk.name)}</b> <span class="muted small">(${ok ? 'Đã mở' : `Mở ở Lv.${sk.unlockLv}`})</span></div>
          <div class="muted small">${esc(sk.desc)}</div>
        </div>
      </div>`;
    }).join('')}</div>
    <div class="section" style="margin:10px 0 6px">Nền cảnh Habitat</div>
    <div class="pet-bg-picks">${PET_HABITATS.map((bg) => {
      const has = st.unlockedBgs.includes(bg.id);
      const act = st.activeBg === bg.id;
      return `<button class="pet-bg-pill ${act ? 'on' : ''} ${has ? '' : 'locked'}" data-pick-bg="${bg.id}" data-has="${has ? 1 : 0}">
        ${bg.em} ${esc(bg.name)} ${has ? (act ? '✓' : '') : `🔒 ${bg.price}🪙`}
      </button>`;
    }).join('')}</div>
  </div>`;
  const close = () => bd.remove();
  bd.onclick = (e) => { if (e.target === bd) close(); };
  bd.querySelector('[data-close]').onclick = close;
  bd.querySelectorAll('[data-pick-bg]').forEach((b) => {
    b.onclick = async () => {
      if (b.dataset.has !== '1') { close(); goShop?.(); return; }
      await setActiveHabitat(b.dataset.pickBg);
      close();
      onRefresh?.();
    };
  });
  document.body.appendChild(bd);
}

export async function mountPetHabitatCard(mountEl, ctx) {
  stopLoop();
  if (!mountEl) return;
  const { toast, go, earnGold } = ctx;

  const render = async () => {
    stopLoop();
    const [st, bag] = await Promise.all([getPetState(), getPetBag()]);
    const bgObj = PET_HABITATS.find((h) => h.id === st.activeBg) || PET_HABITATS[0];
    const pet = st.slots[st.activeIdx];
    const hasAnyPet = st.slots.some(Boolean);

    // Góc trái trên: nút đảo nhanh 3 ô [1] [2] [3]
    const slotBtns = Array.from({ length: PET_MAX_SLOTS }, (_, i) => {
      const p = st.slots[i];
      const on = st.activeIdx === i;
      if (!p) {
        return `<button type="button" class="pet-slot-pill empty ${on ? 'on' : ''}" data-slot="${i}" title="Ô Linh Thú #${i + 1} (Trống)">+</button>`;
      }
      const pi = petDisplayInfo(p);
      return `<button type="button" class="pet-slot-pill ${on ? 'on' : ''}" data-slot="${i}" title="${esc(pi.name)} · Lv.${p.lv}">
        <img class="pet-pixel-img" src="${pi.img}" alt="" />
        <span>${i + 1}</span>
      </button>`;
    }).join('');

    // Trường hợp chưa nhận trứng tân thủ HOẶC đang chọn ô trống
    if (!pet) {
      mountEl.innerHTML = `<div class="pet-card">
        <div class="pet-stage" style="background-image:url('${bgObj.img}')">
          <div class="pet-top-left">${slotBtns}</div>
          <div class="pet-top-right">
            <span class="pet-tag">🏞️ ${esc(bgObj.name)}</span>
          </div>
          <div class="pet-empty-cta">
            <img class="pet-pixel-img pet-egg-bounce" src="${PET_PROPS.eggGold}" alt="Trứng Linh Thú" />
            <div>
              <div class="pet-empty-title">${!hasAnyPet ? 'Nhận Trứng Linh Thú Ngẫu Nhiên!' : `Ô Linh Thú #${st.activeIdx + 1} đang trống`}</div>
              <div class="pet-empty-sub">${!hasAnyPet ? 'Quà tân thủ: mở ngẫu nhiên 1 trong 20 Linh Thú bí ẩn!' : 'Cày vàng mua Trứng ở Cửa hàng hoặc săn hên xui qua bài Test khó / Tuần / Tháng!'}</div>
            </div>
            <button type="button" class="btn primary" id="petAdoptBtn">${!hasAnyPet ? '🥚 Nhận ngay' : '🛒 Cửa hàng'}</button>
          </div>
        </div>
      </div>`;

      mountEl.querySelectorAll('[data-slot]').forEach((b) => {
        b.onclick = async () => { await switchPetSlot(Number(b.dataset.slot)); render(); };
      });
      const adoptBtn = mountEl.querySelector('#petAdoptBtn');
      if (adoptBtn) {
        adoptBtn.onclick = () => {
          if (!hasAnyPet) {
            openRandomEggModal({ isStarter: true, toast, onDone: () => render() });
          } else {
            go('today', 'shop', 'Cửa hàng');
          }
        };
      }
      return;
    }

    const info = petDisplayInfo(pet);
    const elem = PET_ELEMENTS[info.sp.elem];
    const poopsHtml = Array.from({ length: pet.poops || 0 }, (_, idx) => {
      const left = 18 + idx * 26;
      return `<button type="button" class="pet-poop" data-clean-poop="${idx}" style="left:${left}%" title="Chạm để dọn (+5 🪙)">
        <img class="pet-pixel-img" src="${PET_PROPS.poop}" alt="Dọn vệ sinh" />
      </button>`;
    }).join('');

    const foodCnt = Object.values(PET_ITEMS).filter((x) => x.cat === 'food').reduce((s, x) => s + (bag[x.id] || 0), 0);
    const waterCnt = Object.values(PET_ITEMS).filter((x) => x.cat === 'water').reduce((s, x) => s + (bag[x.id] || 0), 0);
    const bathCnt = Object.values(PET_ITEMS).filter((x) => x.cat === 'bath').reduce((s, x) => s + (bag[x.id] || 0), 0);
    const toyCnt = Object.values(PET_ITEMS).filter((x) => x.cat === 'toy').reduce((s, x) => s + (bag[x.id] || 0), 0);
    const reviveCnt = bag.revive_amulet || 0;

    mountEl.innerHTML = `<div class="pet-card ${info.dead ? 'is-dead' : ''}" data-pet-uid="${pet.uid}">
      <div class="pet-stage" id="petStage" style="background-image:url('${bgObj.img}')">
        <div class="pet-top-left">${slotBtns}</div>
        <div class="pet-top-right">
          <button type="button" class="pet-tag pet-info-btn" id="petInfoBtn" title="Chi tiết, kỹ năng & đổi nền">
            <span>${elem.em} <b>${esc(info.name)}</b></span>
            <span class="pet-lv">Lv.${pet.lv}</span>
          </button>
          <button type="button" class="pet-mini-ico" id="petBgQuick" title="Đổi nền cảnh">🎨</button>
        </div>
        ${info.dead ? '' : poopsHtml}
        <button type="button" class="pet-actor ${info.st.isEgg ? 'is-egg' : ''} ${info.dead ? 'dead' : ''}" id="petActor" style="left:50%;--pet-scale:${info.scale.toFixed(2)}" aria-label="${esc(info.name)}">
          ${info.dead ? '<span class="pet-ghost">👻</span>' : ''}
          <img class="pet-pixel-img pet-sprite" src="${info.img}" alt="${esc(info.name)}" />
          <span class="pet-shadow"></span>
        </button>
        ${info.dead
          ? `<div class="pet-dead-overlay">
              <div><b>💀 ${esc(info.name)} đã tử vong (${esc(info.deathCause || 'bỏ bê quá lâu')})!</b><small>Dùng 🏮 Trường Sinh Linh Giá để hồi sinh</small></div>
              <button type="button" class="btn primary" id="petReviveBtn">${reviveCnt > 0 ? `🏮 Hồi sinh (${reviveCnt})` : '🛒 Mua Linh Giá'}</button>
            </div>`
          : info.neglected ? '<div class="pet-alert-pill">😢 Cần chăm sóc & xoa đầu!</div>'
          : info.happyBoost ? '<div class="pet-alert-pill happy">✨ +20% EXP</div>' : ''}
      </div>
      <div class="pet-hud">
        <div class="muted small" style="margin-bottom:5px" data-pet-progress>
          <b>${pet.lv >= 100 ? 'Cấp tối đa' : pet.exp + ' / ' + info.need + ' EXP'}</b>
          ${pet.hunger <= 15 || pet.thirst <= 15 || pet.clean <= 15 ? ' · Tạm dừng EXP đến khi được chăm sóc' : ''}
        </div>
        <div class="pet-bars pet-bars-5">
          <div class="pet-bar" title="Kinh nghiệm: ${pet.exp}/${info.need}"><span>⭐</span><div class="pet-track"><i style="width:${info.expPct}%;background:#8b5cf6"></i></div></div>
          <div class="pet-bar ${pet.hunger < 25 ? 'low' : ''}" title="Độ no: ${Math.round(pet.hunger)}%"><span>🍖</span><div class="pet-track"><i style="width:${Math.round(pet.hunger)}%;background:#f97316"></i></div></div>
          <div class="pet-bar ${pet.thirst < 25 ? 'low' : ''}" title="Nước: ${Math.round(pet.thirst)}%"><span>💧</span><div class="pet-track"><i style="width:${Math.round(pet.thirst)}%;background:#0ea5e9"></i></div></div>
          <div class="pet-bar ${pet.clean < 25 ? 'low' : ''}" title="Sạch sẽ: ${Math.round(pet.clean)}%"><span>🧼</span><div class="pet-track"><i style="width:${Math.round(pet.clean)}%;background:#10b981"></i></div></div>
          <div class="pet-bar ${info.affection < 25 ? 'low' : ''}" title="Thiện cảm (xoa đầu thường xuyên): ${Math.round(info.affection)}%"><span>💗</span><div class="pet-track"><i style="width:${Math.round(info.affection)}%;background:#ec4899"></i></div></div>
        </div>
        <div class="pet-actions">
          <button type="button" class="pet-act-btn" data-care="food" ${info.dead ? 'disabled' : ''}>🍖 Ăn <small>${foodCnt}</small></button>
          <button type="button" class="pet-act-btn" data-care="water" ${info.dead ? 'disabled' : ''}>💧 Uống <small>${waterCnt}</small></button>
          <button type="button" class="pet-act-btn" data-care="bath" ${info.dead ? 'disabled' : ''}>🛁 Tắm <small>${bathCnt}</small></button>
          <button type="button" class="pet-act-btn" data-care="toy" ${info.dead ? 'disabled' : ''}>🎾 Chơi <small>${toyCnt}</small></button>
          <button type="button" class="pet-act-btn world" id="petWorldBtn">🌿 Thảo Nguyên</button>
          <button type="button" class="pet-act-btn pvp" id="petPvpBtn">⚔️ Đấu</button>
        </div>
      </div>
    </div>`;

    const stageEl = mountEl.querySelector('#petStage');
    const actorEl = mountEl.querySelector('#petActor');
    let curX = 50;
    let dir = 1;
    let targetX = 68;
    let pauseUntil = Date.now() + 800;

    // Vòng lặp đi qua đi lại mượt mà (chỉ di chuyển ngang khi đã nở Lv >= 3 và còn sống)
    if (!info.st.isEgg && !info.dead && actorEl) {
      let lastTs = performance.now();
      const tick = (ts) => {
        if (!document.body.contains(actorEl)) { stopLoop(); return; }
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        if (Date.now() >= pauseUntil) {
          const diff = targetX - curX;
          if (Math.abs(diff) < 1.2) {
            pauseUntil = Date.now() + 1400 + Math.random() * 2000;
            targetX = 16 + Math.random() * 68;
            actorEl.classList.remove('walking');
          } else {
            dir = diff > 0 ? 1 : -1;
            curX += dir * 16 * dt;
            actorEl.style.left = `${curX.toFixed(2)}%`;
            actorEl.classList.toggle('flip-l', dir < 0);
            actorEl.classList.add('walking');
          }
        }
        activeRaf = requestAnimationFrame(tick);
      };
      activeRaf = requestAnimationFrame(tick);
    }

    // Nút Hồi sinh bằng Trường Sinh Linh Giá
    const reviveBtn = mountEl.querySelector('#petReviveBtn');
    if (reviveBtn) {
      reviveBtn.onclick = async () => {
        if (reviveCnt <= 0) {
          toast('Hãy mua 🏮 Trường Sinh Linh Giá (800 🪙) trong Cửa hàng để hồi sinh!');
          go('today', 'shop', 'Cửa hàng');
          return;
        }
        const res = await carePetWithItem('revive_amulet');
        if (!res.ok) return toast(res.reason);
        toast(`🏮 ${info.name} đã hồi sinh rực rỡ! Hãy nhớ cho ăn & xoa đầu thường xuyên nhé!`, 4000);
        render();
      };
    }

    // Đảo 3 ô góc trái trên
    mountEl.querySelectorAll('[data-slot]').forEach((b) => {
      b.onclick = async () => { await switchPetSlot(Number(b.dataset.slot)); render(); };
    });

    // Chạm trực tiếp vào Linh Thú -> Xoa đầu tăng Thiện cảm + lời thoại + tim
    actorEl.onclick = async () => {
      if (info.dead) return toast('💀 Linh Thú đã kiệt sức! Cần 🏮 Trường Sinh Linh Giá để hồi sinh.');
      actorEl.classList.remove('hop');
      void actorEl.offsetWidth;
      actorEl.classList.add('hop');
      const res = await interactPet('pet');
      spawnParticle(stageEl, info.st.isEgg ? '🤚✨' : '🤚💕', curX);
      const quotes = info.st.isEgg
        ? ['Ấm quá! Xoa nữa đi~', 'Lắc lắc... sắp nứt thêm rồi!', 'Cho mình ăn nhiều để mau nở nhé!']
        : (info.sp.quotes || ['Thích xoa đầu quá!']);
      showBubble(stageEl, quotes[Math.floor(Math.random() * quotes.length)], curX);
      if (res.evolved) { toast(`✨ ${info.name} đã tiến hóa lên Lv.${res.newLv}!`); setTimeout(render, 650); }
      else if (res.leveledUp) { toast(`🎉 ${info.name} lên Lv.${res.newLv}!`); setTimeout(render, 650); }
      else if (res.rewarded) setTimeout(render, 600);
    };

    // Chạm vào 💩 để dọn ngay
    mountEl.querySelectorAll('[data-clean-poop]').forEach((pBtn) => {
      pBtn.onclick = async () => {
        const res = await interactPet('clean_poop');
        if (res.ok) {
          if (res.goldReward && earnGold) await earnGold(res.goldReward);
          toast('🧹 Đã dọn sạch! +5 🪙 · +6 Pet EXP');
          render();
        }
      };
    });

    // Mini-game nhấp đồ chơi trực tiếp trên sân để chơi cùng Linh Thú
    const startToyMiniGame = (toyItem) => {
      if (stageEl.querySelector('.pet-toy-live')) return;
      let taps = 0;
      const goal = 5;
      const toyBtn = document.createElement('button');
      toyBtn.type = 'button';
      toyBtn.className = 'pet-toy-live';
      const moveToy = () => {
        const nx = 18 + Math.random() * 64;
        const ny = 28 + Math.random() * 44;
        toyBtn.style.left = `${nx.toFixed(1)}%`;
        toyBtn.style.top = `${ny.toFixed(1)}%`;
        // Kéo Linh Thú chạy đuổi theo đồ chơi!
        targetX = nx;
        pauseUntil = 0;
      };
      toyBtn.innerHTML = `<span class="pet-toy-em">${toyItem.em}</span><small>${taps}/${goal}</small>`;
      moveToy();
      stageEl.appendChild(toyBtn);
      showBubble(stageEl, `Nhấp ${toyItem.em} ${goal} lần chơi cùng mình nào!`, curX);

      toyBtn.onclick = async () => {
        taps++;
        spawnParticle(stageEl, '💕', parseFloat(toyBtn.style.left));
        actorEl.classList.remove('hop');
        void actorEl.offsetWidth;
        actorEl.classList.add('hop');
        if (taps < goal) {
          toyBtn.innerHTML = `<span class="pet-toy-em">${toyItem.em}</span><small>${taps}/${goal}</small>`;
          moveToy();
          return;
        }
        toyBtn.remove();
        const res = await carePetWithItem(toyItem.id);
        if (!res.ok) return toast(res.reason);
        spawnParticle(stageEl, '🎉', curX);
        if (res.evolved) toast(`🌟 TIẾN HÓA! ${info.name} đã đạt Lv.${res.newLv}!`, 3800);
        else if (res.leveledUp) toast(`🎉 Lên cấp! ${info.name} đạt Lv.${res.newLv}!`);
        else toast(`${toyItem.em} Chơi cực vui! +12 Thiện cảm · +${res.gain || 0} Pet EXP`);
        setTimeout(render, 420);
      };
    };

    // Nút chăm sóc 1 chạm (Ăn / Uống / Tắm / Chơi)
    mountEl.querySelectorAll('[data-care]').forEach((btn) => {
      btn.onclick = async () => {
        if (info.dead) return toast('💀 Linh Thú đã kiệt sức! Hãy hồi sinh bằng 🏮 Trường Sinh Linh Giá.');
        const cat = btn.dataset.care;
        const curBag = await getPetBag();
        const item = pickBestItem(curBag, cat);
        if (!item) {
          toast('Hết vật phẩm loại này rồi! Đang mở Cửa hàng...');
          go('today', 'shop', 'Cửa hàng');
          return;
        }
        // Đồ chơi (Bóng len / Khối gỗ) -> hiện đồ chơi trên sân để nhấp chơi cùng!
        if (cat === 'toy' && item.id !== 'evo_cake') {
          startToyMiniGame(item);
          return;
        }
        const res = await carePetWithItem(item.id);
        if (!res.ok) return toast(res.reason);
        const fxMap = { food: '🍖', water: '💧', bath: '🫧', toy: '🧁' };
        spawnParticle(stageEl, fxMap[cat] || '✨', curX);
        if (res.evolved) toast(`🌟 TIẾN HÓA! ${info.name} đã đạt Lv.${res.newLv}!`, 3800);
        else if (res.leveledUp) toast(`🎉 Lên cấp! ${info.name} đạt Lv.${res.newLv}!`);
        else toast(`${item.em} ${item.name}: +${res.gain || 0} Pet EXP`);
        setTimeout(render, 420);
      };
    });

    // Chi tiết + đổi nền nhanh + nút Đấu PvP
    const openDet = () => openPetDetailModal(pet, info, st, render, () => go('today', 'shop', 'Cửa hàng'));
    mountEl.querySelector('#petInfoBtn').onclick = openDet;
    mountEl.querySelector('#petBgQuick').onclick = openDet;
    mountEl.querySelector('#petWorldBtn') && (mountEl.querySelector('#petWorldBtn').onclick = () => {
      if (ctx.onOpenPetWorld) ctx.onOpenPetWorld();
      else go('games', 'petworld', 'Thảo Nguyên Linh Thú 3D');
    });
    mountEl.querySelector('#petPvpBtn').onclick = () => {
      if (ctx.onOpenPvp) ctx.onOpenPvp();
      else openDet();
    };
  };

  await render();
}
