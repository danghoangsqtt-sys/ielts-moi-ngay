// Giao diện Điểm danh 7 ngày, Mở Trứng Ngẫu Nhiên, Túi đồ RPG & Cửa hàng RPG + Ủng hộ tác giả (v1.70.1)
import { ITEMS, COSMETICS } from './balance.js';
import { getMeta, setMeta, updateMeta } from './db.js';
import {
  PET_SPECIES, ALL_SPECIES_LIST, PET_ELEMENTS,
  PET_HABITATS, PET_ITEMS, PET_PROPS, RARITY_META, DAILY_CHECKIN_REWARDS, PET_MAX_SLOTS,
} from './pet-data.js';
import {
  getPetState, getPetBag, addPetItem, consumePetItem,
  switchPetSlot, unlockHabitat, setActiveHabitat,
  carePetWithItem, hatchMysteryEgg, petDisplayInfo,
  getCheckinState, claimDailyCheckin,
} from './pet-engine.js';
import { DONATE_INFO, verifyDonateIntegrity, guardDonateDom } from './donate-guard.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function openModal(html, onBind) {
  document.querySelector('.pet-modal-backdrop')?.remove();
  const bd = document.createElement('div');
  bd.className = 'pet-modal-backdrop';
  bd.innerHTML = `<div class="pet-modal" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => bd.remove();
  bd.onclick = (e) => { if (e.target === bd) close(); };
  document.body.appendChild(bd);
  bd.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
  if (onBind) onBind(bd, close);
  return { bd, close };
}

// === MODAL NHẬN TRỨNG NGẪU NHIÊN 100% (Tân thủ hoặc Mở Trứng Bí Ẩn / Hoàng Kim) ===
export async function openRandomEggModal({ isStarter = true, eggItemId = null, preferUnique = false, onDone, toast }) {
  const st = await getPetState();
  const emptyIdx = st.slots.findIndex((x) => !x);
  if (emptyIdx < 0) {
    toast?.('Cả 3 ô Linh Thú đều đã đầy!');
    return;
  }

  openModal(`
    <div class="pet-modal-head">
      <div>
        <div class="pet-modal-title">${isStarter ? '🥚 Quà Tân Thủ: Trứng Linh Thú Bí Ẩn' : preferUnique ? '🌟 Mở Trứng Hoàng Kim' : '🥚 Mở Trứng Linh Thú Bí Ẩn'}</div>
        <div class="muted small">Linh Thú nở ra <b>hoàn toàn ngẫu nhiên</b> — thử vận may của bạn nhé!</div>
      </div>
      <button class="icon-btn" data-close aria-label="Đóng">✕</button>
    </div>
    <div class="egg-gacha-box" id="eggGachaBox">
      <img class="pet-pixel-img egg-gacha-img" src="${preferUnique ? PET_PROPS.eggGold : PET_PROPS.eggCrack}" alt="Trứng bí ẩn" />
      <div class="egg-gacha-hint">Chạm nút bên dưới để nhận Trứng Linh Thú ngẫu nhiên (Lv.1 Trứng nứt → Lv.2 Nở 1/2 → Lv.3 Nở hoàn toàn!)</div>
      <button class="btn primary egg-gacha-btn" id="rollEggBtn">✨ Nhận Trứng Ngẫu Nhiên</button>
    </div>
  `, (bd, close) => {
    const rollBtn = bd.querySelector('#rollEggBtn');
    const box = bd.querySelector('#eggGachaBox');
    rollBtn.onclick = async () => {
      rollBtn.disabled = true;
      if (eggItemId) {
        const ok = await consumePetItem(eggItemId, 1);
        if (!ok) { toast?.('Bạn không còn trứng loại này.'); close(); return; }
      }
      const res = await hatchMysteryEgg({ preferUnique, isStarter });
      if (!res.ok) {
        if (eggItemId) await addPetItem(eggItemId, 1);
        toast?.(res.reason || 'Không thể nhận trứng.');
        close();
        return;
      }
      const sp = PET_SPECIES[res.pet.speciesId];
      const elem = PET_ELEMENTS[sp.elem];
      box.innerHTML = `
        <div class="egg-reveal-badge" style="background:${elem.bg};color:${elem.color}">${elem.em} Hệ ${elem.name}</div>
        <img class="pet-pixel-img egg-reveal-img" src="${PET_PROPS.eggCrack}" alt="" />
        <div class="egg-reveal-name">Trứng ${esc(sp.stages.baby.name)}!</div>
        <div class="muted small" style="margin-bottom:12px">${esc(sp.desc)}</div>
        <button class="btn primary" id="eggOkBtn">🎉 Đưa về ổ ngay!</button>
      `;
      toast?.(`🥚 Chúc mừng! Bạn nhận ngẫu nhiên Trứng ${sp.stages.baby.name}!`);
      box.querySelector('#eggOkBtn').onclick = () => { close(); onDone?.(res); };
    };
  });
}

// === MODAL ĐIỂM DANH 7 NGÀY GỘP 3 CÂU HỎI KHỞI ĐỘNG ĐẦU NGÀY (v1.74.7) ===
export async function openCheckinModal(ctx) {
  const {
    grantGold, grantGems, grantItem, toast, onDone,
    buildWarmupQuestions, onWarmupAnswer, onWarmupComplete,
    warmupDoneToday = false, speak,
  } = ctx;
  let st = await getCheckinState();

  const dayIcon = (r) => (r.big ? '🧁' : r.day === 6 ? '🎁' : r.day === 5 ? '⚗️' : r.day === 4 ? '🍖' : r.day === 3 ? '🧼' : r.day === 2 ? '💧' : '🍙');
  const renderGrid = (c) => DAILY_CHECKIN_REWARDS.map((r) => {
    const done = (!c.canClaim && r.day <= c.cycleDay) || (c.canClaim && r.day <= (c.cycleDay % 7));
    const isToday = c.canClaim && r.day === c.nextDay;
    return `<div class="ck-card ${done ? 'done' : ''} ${isToday ? 'today' : ''} ${r.big ? 'big' : ''}">
      <div class="ck-day">Ngày ${r.day}${r.big ? ' 👑' : ''}</div>
      <div class="ck-ico">${dayIcon(r)}</div>
      <div class="ck-lbl">${esc(r.label)}</div>
      ${done ? '<div class="ck-mark">✓ Đã nhận</div>' : isToday ? '<div class="ck-mark now">Hôm nay</div>' : ''}
    </div>`;
  }).join('');

  const renderStrip = (c) => `<div class="ck-strip">${DAILY_CHECKIN_REWARDS.map((r) => {
    const done = (!c.canClaim && r.day <= c.cycleDay) || (c.canClaim && r.day <= (c.cycleDay % 7));
    const isToday = c.canClaim && r.day === c.nextDay;
    return `<div class="ck-dot ${done ? 'done' : isToday ? 'today' : ''}"><span>N${r.day}</span><b>${done ? '✓' : dayIcon(r)}</b></div>`;
  }).join('')}</div>`;

  // Chuẩn bị 3 câu khởi động nếu hôm nay chưa điểm danh (nhấn điểm danh là trả lời 3 câu ngay!)
  let qs = [];
  if (buildWarmupQuestions && (st.canClaim || !warmupDoneToday)) {
    try { qs = (await buildWarmupQuestions()) || []; } catch { qs = []; }
  }

  let mode = (st.canClaim && qs.length > 0) ? 'quiz' : 'calendar';
  let idx = 0;
  let score = 0;
  let picked = null;
  let stepMarks = []; // 'ok' | 'bad'
  let doneSummary = null;
  let warmDone = warmupDoneToday;

  const { bd, close } = openModal('<div id="ckModalBody"></div>', () => {});
  const body = bd.querySelector('#ckModalBody');

  const finishQuiz = async () => {
    if (onWarmupComplete) await onWarmupComplete(score);
    warmDone = true;
    if (st.canClaim) {
      const res = await claimDailyCheckin({ grantGold, grantGems, grantItem, quizScore: score });
      if (res.ok) {
        st = await getCheckinState();
        const extraFood = res.bonusFood ? ` · Thưởng khởi động: <b>${res.bonusFood}</b>` : '';
        const extra = res.luckyEgg ? ' 🎊 Hên xui nổ thêm 1 Trứng Linh Thú Bí Ẩn!' : '';
        doneSummary = `🎉 <b>Điểm danh Ngày ${res.day} thành công!</b> Chuỗi <b>🔥 ${res.streak} ngày</b>.<br>Khởi động đúng <b>${score}/${qs.length}</b> (+5 EXP Từ vựng) · Nhận <b>${esc(res.reward.label)}</b>${extraFood}.${score < qs.length ? ' <i>Từ sai đã đưa vào phần ôn.</i>' : ''}${extra}`;
        toast?.(`🔥 Điểm danh Ngày ${res.day}: Đúng ${score}/${qs.length} · Nhận đồ ăn Linh Thú & ${res.reward.label}!${extra}`, res.luckyEgg ? 4500 : 3600);
        onDone?.(res);
      } else {
        toast?.(res.reason || 'Đã hoàn thành khởi động!');
      }
    } else {
      await addPetItem('food_rice', 1);
      doneSummary = `⚡ <b>Khởi động xong!</b> Đúng <b>${score}/${qs.length}</b> câu (+5 EXP Từ vựng · <b>🍙 +1 Cơm nắm Linh Thú</b>).${score < qs.length ? ' <i>Từ sai đã đưa vào phần ôn.</i>' : ' 🎉'}`;
      toast?.(`⚡ Khởi động xong: đúng ${score}/${qs.length} · +1 Cơm nắm Linh Thú!`, 3200);
      onDone?.({ warmupOnly: true, score });
    }
    mode = 'calendar';
    draw();
  };

  const draw = () => {
    const todayReward = DAILY_CHECKIN_REWARDS[(st.nextDay || 1) - 1];
    const decayWarn = st.canClaim && st.decayedBy > 0
      ? `<div class="ck-decay-warn">⚠️ Bạn đã bỏ lỡ <b>${st.missedDays} ngày</b> nên chuỗi bị trừ <b>-${st.decayedBy}</b> (còn <b>${st.streak} ngày</b>${st.streak === 0 ? ' · lửa đã tắt xám' : ''}). Hoàn thành 3 câu ngay để thắp lại chuỗi!</div>`
      : (st.canClaim && st.isZero
        ? '<div class="ck-decay-warn is-zero">🩶 Ngọn lửa chuỗi đang ở <b>0 ngày</b>. Trả lời 3 câu bên dưới để thắp lửa & nhận <b>đồ ăn Linh Thú</b>!</div>'
        : '');
    if (mode === 'quiz' && qs[idx]) {
      const q = qs[idx];
      body.innerHTML = `
        <div class="pet-modal-head">
          <div>
            <div class="pet-modal-title">${st.canClaim ? `🔥 Điểm Danh Ngày ${st.nextDay}` : '⚡ Khởi Động Đầu Ngày'}</div>
            <div class="muted small">Trả lời nhanh <b>${qs.length} câu từ vựng</b> để ${st.canClaim ? 'giữ chuỗi & nhận đồ ăn cho Linh Thú' : 'khởi động (+5 EXP & 🍙 Cơm nắm)'}</div>
          </div>
          <button class="icon-btn" data-close aria-label="Đóng">✕</button>
        </div>
        ${decayWarn}
        ${renderStrip(st)}
        <div class="ck-quiz-box">
          <div class="ck-quiz-top">
            <span class="tag yellow">⚡ Câu ${idx + 1}/${qs.length}</span>
            ${st.canClaim && todayReward ? `<span class="ck-quiz-rw">🎁 ${esc(todayReward.label)}</span>` : '<span class="ck-quiz-rw">🍙 +1 Cơm nắm · +5 EXP</span>'}
          </div>
          <div class="ck-quiz-steps">
            ${qs.map((_, i) => `<i class="${stepMarks[i] || (i === idx ? 'cur' : '')}"></i>`).join('')}
          </div>
          <div class="ck-quiz-word">
            <span>${esc(q.c.front)}</span>
            ${speak ? '<button type="button" class="ck-spk" id="ckSpkBtn" aria-label="Nghe phát âm">🔊</button>' : ''}
            <span class="ck-q-ask">nghĩa là gì?</span>
          </div>
          <div class="opts">
            ${q.opts.map((o, k) => `<button type="button" class="btn opt ${picked == null ? '' : o === q.c ? 'right' : k === picked ? 'wrong' : ''}" data-ckopt="${k}" ${picked != null ? 'disabled' : ''}>${esc(o.back)}</button>`).join('')}
          </div>
        </div>
        <div class="row" style="margin-top:12px;justify-content:space-between;gap:8px">
          <button type="button" class="btn small" id="ckShowCal">📅 Xem lịch 7 ngày</button>
          <button type="button" class="btn small" data-close>Để sau</button>
        </div>`;
      body.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
      const spkBtn = body.querySelector('#ckSpkBtn');
      if (spkBtn) spkBtn.onclick = () => speak(q.c.front);
      body.querySelector('#ckShowCal').onclick = () => { mode = 'calendar'; draw(); };
      body.querySelectorAll('[data-ckopt]').forEach((b) => {
        b.onclick = async () => {
          if (picked != null) return;
          picked = +b.dataset.ckopt;
          const isRight = q.opts[picked] === q.c;
          if (isRight) score++;
          stepMarks[idx] = isRight ? 'ok' : 'bad';
          if (onWarmupAnswer) await onWarmupAnswer(q.c, isRight);
          draw();
          setTimeout(async () => {
            idx++;
            picked = null;
            if (idx >= qs.length) await finishQuiz();
            else draw();
          }, 720);
        };
      });
      return;
    }

    body.innerHTML = `
      <div class="pet-modal-head">
        <div>
          <div class="pet-modal-title">📅 Điểm Danh Hàng Ngày</div>
          <div class="muted small">Chuỗi điểm danh: <b>🔥 ${st.streak} ngày</b> · Tổng cộng: <b>${st.totalDays || 0} ngày</b></div>
        </div>
        <button class="icon-btn" data-close aria-label="Đóng">✕</button>
      </div>
      ${doneSummary ? `<div class="ck-done-banner">${doneSummary}</div>` : ''}
      <div class="ck-grid">${renderGrid(st)}</div>
      <div class="row" style="margin-top:14px;justify-content:flex-end;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn" data-close>Đóng</button>
        ${st.canClaim
          ? (qs.length > 0
            ? `<button type="button" class="btn primary" id="ck-start-quiz">⚡ Trả lời 3 câu & Nhận quà Ngày ${st.nextDay}</button>`
            : `<button type="button" class="btn primary" id="ck-claim-btn">🎁 Nhận quà Ngày ${st.nextDay}</button>`)
          : (!warmDone && qs.length > 0
            ? '<button type="button" class="btn primary" id="ck-start-quiz">⚡ Làm 3 câu khởi động (+5 EXP)</button>'
            : '<button type="button" class="btn primary" disabled>✅ Hôm nay đã điểm danh</button>')}
      </div>`;
    body.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
    const startBtn = body.querySelector('#ck-start-quiz');
    if (startBtn) startBtn.onclick = () => { mode = 'quiz'; idx = 0; score = 0; picked = null; stepMarks = []; draw(); };
    const claimBtn = body.querySelector('#ck-claim-btn');
    if (claimBtn) {
      claimBtn.onclick = async () => {
        const res = await claimDailyCheckin({ grantGold, grantGems, grantItem });
        if (!res.ok) return toast?.(res.reason);
        const extra = res.luckyEgg ? ' 🎊 HÊN XUI NỔ THÊM 1 TRỨNG LINH THÚ BÍ ẨN!' : '';
        toast?.(`🎉 Điểm danh Ngày ${res.day}: Nhận ${res.reward.label}!${extra}`, res.luckyEgg ? 4500 : 3200);
        close();
        onDone?.(res);
      };
    }
  };

  draw();
}

// === GIAO DIỆN TÚI ĐỒ RPG (5 TAB) ===
export async function renderRpgBag(el, ctx) {
  const { walletBar, bindWallet, inv, openChest, useItem, toast, go } = ctx;
  let activeTab = ctx.tab || 'care';

  const draw = async () => {
    const [v, petBag, petSt, owned, eq] = await Promise.all([
      inv(), getPetBag(), getPetState(), getMeta('owned', []), getMeta('equip', {}),
    ]);
    const activePet = petSt.slots[petSt.activeIdx] || petSt.slots.find(Boolean);
    const activeInfo = activePet ? petDisplayInfo(activePet) : null;

    const tabs = [
      { id: 'care', em: '🍖', name: 'Chăm thú' },
      { id: 'pets', em: '🥚', name: 'Linh thú' },
      { id: 'bg', em: '🏞️', name: 'Nền cảnh' },
      { id: 'study', em: '🎒', name: 'Học tập' },
      { id: 'title', em: '🏷️', name: 'Danh hiệu' },
    ];

    let body = '';
    if (activeTab === 'care') {
      const groups = [
        { cat: 'food', title: '🍖 Đồ ăn (Linh Thú Lv càng cao càng đòi ăn nhiều)' },
        { cat: 'water', title: '🥤 Nước uống riêng (Giải khát)' },
        { cat: 'bath', title: '🛁 Nước tắm & Xà phòng riêng (Vệ sinh)' },
        { cat: 'toy', title: '🎾 Đồ chơi & Bánh EXP' },
        { cat: 'revive', title: '🏮 Thần vật Hồi sinh' },
      ];
      body = `
        <div class="rpg-hint-bar">
          ${activeInfo
            ? `<img class="pet-pixel-img" src="${activeInfo.img}" style="width:34px;height:34px;object-fit:contain" /> <span>Đang chăm: <b>${esc(activeInfo.name)}</b> (Lv.${activePet.lv})</span>`
            : '<span>Chưa có Linh Thú nào. Hãy nhận trứng ngẫu nhiên miễn phí ở tab <b>Linh thú</b>!</span>'}
        </div>
        ${groups.map((g) => {
          const list = Object.values(PET_ITEMS).filter((it) => it.cat === g.cat && (!it.farmOnly || (petBag[it.id] || 0) > 0));
          return `<div class="section" style="margin:10px 0 6px">${g.title}</div>
          <div class="rpg-grid">${list.map((it) => {
            const qty = petBag[it.id] || 0;
            const r = RARITY_META[it.rarity || 'common'];
            return `<div class="rpg-slot ${qty ? '' : 'empty'}" style="--r-border:${r.border};--r-bg:${r.bg};--r-col:${r.color}">
              <div class="rpg-slot-top">
                <span class="rpg-rarity">${r.label}</span>
                <span class="rpg-qty">x${qty}</span>
              </div>
              <div class="rpg-ico-wrap"><span class="rpg-ico">${it.em}</span></div>
              <div class="rpg-name">${esc(it.name)}</div>
              <div class="rpg-desc">${esc(it.desc)}</div>
              <button class="btn ${qty && activePet ? 'primary' : ''} rpg-act" data-pet-use="${it.id}" ${qty && activePet ? '' : 'disabled'}>
                ${qty ? 'Dùng ngay' : 'Hết hàng'}
              </button>
            </div>`;
          }).join('')}</div>`;
        }).join('')}`;
    } else if (activeTab === 'pets') {
      const eggs = ['egg_mystery', 'egg_gold'].map((id) => ({ ...PET_ITEMS[id], qty: petBag[id] || 0 }));
      const slotsHtml = [0, 1, 2].map((i) => {
        const p = petSt.slots[i];
        if (!p) {
          return `<div class="rpg-pet-slot empty">
            <div class="rpg-ico-wrap"><span class="rpg-ico" style="opacity:.55">🥚</span></div>
            <div class="rpg-name">Ô Linh Thú #${i + 1}</div>
            <div class="muted small">Đang trống</div>
            ${!petSt.starterClaimed
              ? `<button class="btn primary rpg-act" data-claim-starter="1">🥚 Nhận ngẫu nhiên</button>`
              : `<button class="btn rpg-act" data-go-shop="pets">Mua trứng</button>`}
          </div>`;
        }
        const info = petDisplayInfo(p);
        const elem = PET_ELEMENTS[info.sp.elem];
        const isAct = petSt.activeIdx === i;
        return `<div class="rpg-pet-slot ${isAct ? 'active' : ''}" style="--r-border:${elem.color}">
          <div class="rpg-slot-top">
            <span class="rpg-rarity" style="color:${elem.color}">${elem.em} ${elem.name}</span>
            <span class="rpg-qty">Lv.${p.lv}</span>
          </div>
          <img class="pet-pixel-img" src="${info.img}" alt="${esc(info.name)}" style="width:64px;height:64px;object-fit:contain;margin:4px auto;display:block" />
          <div class="rpg-name">${esc(info.name)}</div>
          <div class="muted small">${esc(info.stageTitle)}</div>
          <div class="rpg-mini-stats">❤️ ${info.stats.hp} · ⚔️ ${info.stats.atk} · ⚡ ${info.stats.spd}</div>
          <button class="btn ${isAct ? '' : 'primary'} rpg-act" data-switch-slot="${i}">${isAct ? '✓ Đang xuất chiến' : 'Chọn ra sân'}</button>
        </div>`;
      }).join('');

      body = `
        <div class="section" style="margin-top:4px">Đội hình Linh Thú (${petSt.slots.filter(Boolean).length}/${PET_MAX_SLOTS})</div>
        <div class="rpg-pet-slots">${slotsHtml}</div>
        <div class="section">Trứng trong túi (Mở ngẫu nhiên)</div>
        <div class="rpg-grid">${eggs.map((eg) => {
          const r = RARITY_META[eg.rarity];
          return `<div class="rpg-slot ${eg.qty ? '' : 'empty'}" style="--r-border:${r.border};--r-bg:${r.bg};--r-col:${r.color}">
            <div class="rpg-slot-top"><span class="rpg-rarity">${r.label}</span><span class="rpg-qty">x${eg.qty}</span></div>
            <div class="rpg-ico-wrap"><span class="rpg-ico">${eg.em}</span></div>
            <div class="rpg-name">${esc(eg.name)}</div>
            <div class="rpg-desc">${esc(eg.desc)}</div>
            <button class="btn ${eg.qty ? 'primary' : ''} rpg-act" data-hatch="${eg.id}" ${eg.qty ? '' : 'disabled'}>Ấp ngẫu nhiên</button>
          </div>`;
        }).join('')}</div>
        <div class="section">Bộ sưu tập (${petSt.collection.length}/20 loài)</div>
        <div class="petdex-strip">${ALL_SPECIES_LIST.map((sp) => {
          const got = petSt.collection.includes(sp.id);
          const el = PET_ELEMENTS[sp.elem];
          return `<div class="petdex-chip ${got ? 'got' : ''}" title="${got ? esc(sp.stages.baby.name) : 'Bí ẩn'}">
            ${sp.hasAssets ? `<img class="pet-pixel-img ${got ? '' : 'is-silhouette'}" src="${sp.stages.baby.img}" alt="" />` : `<span>${got ? sp.em : '❓'}</span>`}
            <div class="petdex-nm">${got ? esc(sp.stages.baby.name) : '???'}</div>
            <div class="petdex-el" style="color:${el.color}">${el.em}</div>
          </div>`;
        }).join('')}</div>`;
    } else if (activeTab === 'bg') {
      body = `<div class="rpg-bg-grid">${PET_HABITATS.map((bg) => {
        const unlocked = petSt.unlockedBgs.includes(bg.id);
        const on = petSt.activeBg === bg.id;
        return `<div class="rpg-bg-card ${on ? 'active' : ''} ${unlocked ? '' : 'locked'}">
          <div class="rpg-bg-thumb" style="background-image:url('${bg.img}')">
            ${on ? '<span class="rpg-bg-badge">Đang dùng</span>' : !unlocked ? '<span class="rpg-bg-badge lock">🔒 Chưa mở</span>' : ''}
          </div>
          <div class="rpg-bg-info">
            <div class="rpg-name">${bg.em} ${esc(bg.name)}</div>
            <div class="muted small">${esc(bg.desc)}</div>
            ${unlocked
              ? `<button class="btn ${on ? '' : 'primary'} rpg-act" data-use-bg="${bg.id}" ${on ? 'disabled' : ''}>${on ? '✓ Đang hiển thị' : 'Áp dụng nền'}</button>`
              : `<button class="btn rpg-act" data-go-shop="bg">Mua ở Cửa hàng (${bg.price} 🪙)</button>`}
          </div>
        </div>`;
      }).join('')}</div>`;
    } else if (activeTab === 'study') {
      body = `<div class="rpg-grid">${Object.entries(ITEMS).map(([k, it]) => {
        const qty = v[k] || 0;
        const r = RARITY_META[it.rarity || 'common'];
        const usable = (k === 'chest' || k === 'potion') && qty > 0;
        return `<div class="rpg-slot ${qty ? '' : 'empty'}" style="--r-border:${r.border};--r-bg:${r.bg};--r-col:${r.color}">
          <div class="rpg-slot-top"><span class="rpg-rarity">${r.label}</span><span class="rpg-qty">x${qty}</span></div>
          <div class="rpg-ico-wrap"><span class="rpg-ico">${it.em}</span></div>
          <div class="rpg-name">${esc(it.name)}</div>
          <div class="rpg-desc">${esc(it.d)}</div>
          ${usable ? `<button class="btn primary rpg-act" data-use="${k}">${k === 'chest' ? 'Mở rương' : 'Dùng ngay'}</button>` : `<div class="muted small" style="margin-top:auto;text-align:center">${qty ? 'Tự động dùng' : 'Chưa có'}</div>`}
        </div>`;
      }).join('')}</div>`;
    } else {
      const ownedTitles = COSMETICS.filter((c) => owned.includes(c.id));
      body = ownedTitles.length
        ? `<div class="rpg-grid">${ownedTitles.map((c) => {
            const on = eq[c.kind] === c.id;
            return `<div class="rpg-slot" style="--r-border:#c4b5fd;--r-bg:#f5f3ff;--r-col:#7c3aed">
              <div class="rpg-ico-wrap"><span class="rpg-ico">${c.em || '🏷️'}</span></div>
              <div class="rpg-name">${esc(c.name)}</div>
              <button class="btn ${on ? '' : 'primary'} rpg-act" data-eq="${c.id}">${on ? 'Đang dùng' : 'Trang bị'}</button>
            </div>`;
          }).join('')}</div>`
        : `<p class="muted small">Chưa có danh hiệu hoặc phụ kiện nào. Ghé Cửa hàng để mua nhé!</p>`;
    }

    el.innerHTML = `${await walletBar()}
      <div class="rpg-tabs">${tabs.map((t) => `<button class="rpg-tab ${activeTab === t.id ? 'on' : ''}" data-rtab="${t.id}">${t.em} ${t.name}</button>`).join('')}</div>
      <div class="rpg-body">${body}</div>`;

    bindWallet(el);
    el.querySelectorAll('[data-rtab]').forEach((b) => { b.onclick = () => { activeTab = b.dataset.rtab; draw(); }; });
    el.querySelectorAll('[data-go-shop]').forEach((b) => { b.onclick = () => go('today', 'shop', 'Cửa hàng'); });
    el.querySelectorAll('[data-claim-starter]').forEach((b) => {
      b.onclick = () => openRandomEggModal({ isStarter: true, toast, onDone: () => draw() });
    });
    el.querySelectorAll('[data-switch-slot]').forEach((b) => {
      b.onclick = async () => { await switchPetSlot(Number(b.dataset.switchSlot)); toast('Đã đổi Linh Thú ra sân!'); draw(); };
    });
    el.querySelectorAll('[data-use-bg]').forEach((b) => {
      b.onclick = async () => { await setActiveHabitat(b.dataset.useBg); toast('🏞️ Đã đổi nền cảnh Linh Thú!'); draw(); };
    });
    el.querySelectorAll('[data-pet-use]').forEach((b) => {
      b.onclick = async () => {
        const res = await carePetWithItem(b.dataset.petUse);
        if (!res.ok) return toast(res.reason);
        const msg = res.revived ? `🏮 Đã dùng Trường Sinh Linh Giá hồi sinh Linh Thú!`
          : res.evolved ? `✨ Tuyệt vời! Linh Thú đã tiến hóa lên Lv.${res.newLv}!`
          : res.leveledUp ? `🎉 Lên cấp Lv.${res.newLv}!`
          : `${res.item.em} Đã dùng ${res.item.name} (+${res.gain || 0} Pet EXP)!`;
        toast(msg);
        draw();
      };
    });
    el.querySelectorAll('[data-hatch]').forEach((b) => {
      b.onclick = () => {
        const kind = b.dataset.hatch;
        openRandomEggModal({
          isStarter: false,
          eggItemId: kind,
          preferUnique: kind === 'egg_gold',
          toast,
          onDone: () => draw(),
        });
      };
    });
    el.querySelectorAll('[data-use]').forEach((b) => {
      b.onclick = async () => {
        if (b.dataset.use === 'chest') await openChest();
        if (b.dataset.use === 'potion' && (await useItem('potion'))) {
          await updateMeta('boost', (x) => Math.max(Date.now(), x || 0) + 30 * 60e3, 0);
          toast('⚗️ EXP +50% trong 30 phút!');
        }
        draw();
      };
    });
    el.querySelectorAll('[data-eq]').forEach((b) => {
      b.onclick = async () => {
        const c = COSMETICS.find((x) => x.id === b.dataset.eq);
        const e = await getMeta('equip', {});
        e[c.kind] = e[c.kind] === c.id ? null : c.id;
        await setMeta('equip', e);
        draw();
      };
    });
  };
  await draw();
}

// === GIAO DIỆN CỬA HÀNG RPG (6 TAB · THIẾT KẾ ĐẸP + TAB BUY ME A COFFEE) ===
let stopDonateObs = null;
export async function renderRpgShop(el, ctx) {
  const { walletBar, bindWallet, wallet, spend, addItem, toast } = ctx;
  let activeTab = ctx.tab || 'care';

  const draw = async () => {
    if (stopDonateObs) { stopDonateObs(); stopDonateObs = null; }
    const [w, petBag, petSt, owned] = await Promise.all([
      wallet(), getPetBag(), getPetState(), getMeta('owned', []),
    ]);
    const tabs = [
      { id: 'care', em: '🍖', name: 'Chăm thú' },
      { id: 'pets', em: '🥚', name: 'Trứng hiếm' },
      { id: 'bg', em: '🏞️', name: 'Nền cảnh' },
      { id: 'study', em: '🎒', name: 'Học tập' },
      { id: 'title', em: '🏷️', name: 'Danh hiệu' },
      { id: 'donate', em: '☕', name: 'Ủng hộ' },
    ];
    const priceTxt = (p, cur) => `${p.toLocaleString('vi-VN')} ${cur === 'gems' ? '💎' : '🪙'}`;

    let body = '';
    if (activeTab === 'care') {
      const groups = [
        { cat: 'food', title: '🍖 Đồ ăn (Lv cao cần món bổ hơn)' },
        { cat: 'water', title: '🥤 Nước uống riêng (Tránh chết khát)' },
        { cat: 'bath', title: '🛁 Nước tắm & Xà phòng riêng (Tránh bẩn sinh bệnh)' },
        { cat: 'toy', title: '🎾 Đồ chơi & Bánh EXP' },
        { cat: 'revive', title: '🏮 Thần vật Hồi sinh' },
      ];
      body = groups.map((g) => {
        const list = Object.values(PET_ITEMS).filter((it) => it.cat === g.cat && !it.farmOnly);
        return `<div class="section" style="margin:10px 0 6px">${g.title}</div>
        <div class="rpg-grid">${list.map((it) => {
          const r = RARITY_META[it.rarity || 'common'];
          const qty = petBag[it.id] || 0;
          const can1 = w[it.cur] >= it.price;
          const can5 = w[it.cur] >= it.price * 5;
          return `<div class="rpg-slot shop-card" style="--r-border:${r.border};--r-bg:${r.bg};--r-col:${r.color}">
            <div class="rpg-slot-top"><span class="rpg-rarity">${r.label}</span><span class="rpg-qty">Có: ${qty}</span></div>
            <div class="rpg-ico-wrap"><span class="rpg-ico">${it.em}</span></div>
            <div class="rpg-name">${esc(it.name)}</div>
            <div class="rpg-desc">${esc(it.desc)}</div>
            <div class="rpg-buy-row">
              <button class="btn primary rpg-act" data-buy-pet="${it.id}" data-qty="1" ${can1 ? '' : 'disabled'}>${priceTxt(it.price, it.cur)}</button>
              ${it.cat !== 'revive' ? `<button class="btn rpg-act-sm" data-buy-pet="${it.id}" data-qty="5" title="Mua 5 · ${priceTxt(it.price * 5, it.cur)}" aria-label="Mua 5 ${esc(it.name)} · ${priceTxt(it.price * 5, it.cur)}" ${can5 ? '' : 'disabled'}>x5</button>` : ''}
            </div>
          </div>`;
        }).join('')}</div>`;
      }).join('');
    } else if (activeTab === 'pets') {
      const list = Object.values(PET_ITEMS).filter((it) => it.cat === 'egg');
      const eggBanner = `<div class="shop-egg-banner">
            <img class="pet-pixel-img" src="${PET_PROPS.eggGold}" alt="" />
            <div>
              <div style="font-weight:800;font-size:.9rem">🥚 Trứng Linh Thú Siêu Hiếm (100% Ngẫu Nhiên)</div>
              <div class="muted small">Cày vàng mua trực tiếp tại đây, hoặc thử vận may rớt hên xui khi vượt <b>Bài Test khó (15%)</b>, <b>Nhiệm vụ Tuần (12%)</b>, <b>Nhiệm vụ Tháng (25%)</b> & <b>Điểm danh Ngày 7 (10%)</b>!</div>
            </div>
          </div>`;
      body = `${eggBanner}<div class="rpg-grid">${list.map((it) => {
        const r = RARITY_META[it.rarity || 'common'];
        const qty = petBag[it.id] || 0;
        const can1 = w[it.cur] >= it.price;
        return `<div class="rpg-slot shop-card" style="--r-border:${r.border};--r-bg:${r.bg};--r-col:${r.color}">
          <div class="rpg-slot-top"><span class="rpg-rarity">${r.label}</span><span class="rpg-qty">Có: ${qty}</span></div>
          <div class="rpg-ico-wrap"><span class="rpg-ico">${it.em}</span></div>
          <div class="rpg-name">${esc(it.name)}</div>
          <div class="rpg-desc">${esc(it.desc)}</div>
          <div class="rpg-buy-row">
            <button class="btn primary rpg-act" data-buy-pet="${it.id}" data-qty="1" ${can1 ? '' : 'disabled'}>${priceTxt(it.price, it.cur)}</button>
          </div>
        </div>`;
      }).join('')}</div>`;
    } else if (activeTab === 'bg') {
      body = `<div class="rpg-bg-grid">${PET_HABITATS.map((bg) => {
        const unlocked = petSt.unlockedBgs.includes(bg.id);
        const can = w[bg.cur] >= bg.price;
        return `<div class="rpg-bg-card ${unlocked ? 'active' : ''}">
          <div class="rpg-bg-thumb" style="background-image:url('${bg.img}')">
            ${unlocked ? '<span class="rpg-bg-badge">✓ Đã sở hữu</span>' : ''}
          </div>
          <div class="rpg-bg-info">
            <div class="rpg-name">${bg.em} ${esc(bg.name)}</div>
            <div class="muted small">${esc(bg.desc)}</div>
            ${unlocked
              ? `<button class="btn rpg-act" data-equip-bg="${bg.id}">Dùng ngay</button>`
              : `<button class="btn primary rpg-act" data-buy-bg="${bg.id}" ${can ? '' : 'disabled'}>Mua · ${priceTxt(bg.price, bg.cur)}</button>`}
          </div>
        </div>`;
      }).join('')}</div>`;
    } else if (activeTab === 'study') {
      body = `<div class="rpg-grid">${Object.entries(ITEMS).map(([k, it]) => {
        const r = RARITY_META[it.rarity || 'common'];
        const can = w.gold >= it.price;
        return `<div class="rpg-slot shop-card" style="--r-border:${r.border};--r-bg:${r.bg};--r-col:${r.color}">
          <div class="rpg-slot-top"><span class="rpg-rarity">${r.label}</span></div>
          <div class="rpg-ico-wrap"><span class="rpg-ico">${it.em}</span></div>
          <div class="rpg-name">${esc(it.name)}</div>
          <div class="rpg-desc">${esc(it.d)}</div>
          <button class="btn primary rpg-act" data-buy="${k}" ${can ? '' : 'disabled'}>${priceTxt(it.price, 'gold')}</button>
        </div>`;
      }).join('')}</div>`;
    } else if (activeTab === 'title') {
      body = `<div class="rpg-grid">${COSMETICS.filter((c) => c.kind === 'title').map((c) => {
        const has = owned.includes(c.id);
        const can = w[c.cur] >= c.price;
        return `<div class="rpg-slot shop-card" style="--r-border:#c4b5fd;--r-bg:#f5f3ff;--r-col:#7c3aed">
          <div class="rpg-ico-wrap"><span class="rpg-ico">🏷️</span></div>
          <div class="rpg-name">${esc(c.name)}</div>
          ${has ? '<span class="tag green" style="margin:auto">Đã có</span>' : `<button class="btn primary rpg-act" data-cos="${c.id}" ${can ? '' : 'disabled'}>${priceTxt(c.price, c.cur)}</button>`}
        </div>`;
      }).join('')}</div>`;
    } else {
      // Tab ☕ Ủng hộ tác giả (Buy me a coffee + QR MB Bank xác thực SHA-256)
      const check = await verifyDonateIntegrity();
      body = check.ok ? `
        <div class="donate-card" id="donateCardBox">
          <div class="donate-hero">
            <div class="donate-cup">☕</div>
            <div>
              <div class="donate-title">Buy me a coffee if you like my app</div>
              <div class="donate-wish">Cảm ơn bạn đã tin dùng <b>IELTS Mỗi Ngày</b>! Ứng dụng hoàn toàn miễn phí và không quảng cáo. Chúc bạn học thật tốt, giữ chuỗi bền bỉ và sớm chinh phục Band điểm mơ ước nhé! 🎯✨</div>
            </div>
          </div>
          <div class="donate-body">
            <div class="donate-qr-wrap">
              <img class="donate-qr" data-donate-qr="1" src="${DONATE_INFO.qrPath}" alt="VietQR MB Bank ${esc(DONATE_INFO.accountName)}" />
              <div class="donate-shield">🛡️ ${check.verifiedCrypto ? 'Đã xác thực chữ ký SHA-256 chính chủ' : 'Ảnh QR nội bộ chính chủ'}</div>
            </div>
            <div class="donate-info">
              <div class="donate-sec-title">THÔNG TIN LIÊN HỆ & ỦNG HỘ</div>
              <div class="donate-row"><span>👤 Adviser</span><b>${esc(DONATE_INFO.adviser)}</b></div>
              <div class="donate-row"><span>📞 SĐT</span><b data-donate-phone="1">${esc(DONATE_INFO.phone)}</b></div>
              <div class="donate-row"><span>🏦 Ngân hàng</span><b>${esc(DONATE_INFO.bank)}</b></div>
              <div class="donate-row"><span>💳 Số tài khoản</span><b data-donate-acc="1" class="donate-acc">${esc(DONATE_INFO.accountNo)}</b></div>
              <button type="button" class="btn primary" id="copyDonateAcc" style="width:100%;margin-top:8px">📋 Sao chép Số tài khoản</button>
              <div class="muted small" style="margin-top:6px;text-align:center">Quét mã VietQR bằng app ngân hàng bất kỳ ❤️</div>
            </div>
          </div>
        </div>`
        : `<div class="callout red"><div class="ci">🛡️</div><div class="grow small"><b>${esc(check.reason)}</b></div></div>`;
    }

    el.innerHTML = `${await walletBar()}
      <div class="shop-hero-banner">
        <div>
          <div class="shop-hero-title">🏪 Cửa Hàng IELTS Mỗi Ngày</div>
          <div class="shop-hero-sub">Cày học mỗi ngày kiếm Vàng 🪙 nuôi Linh Thú, săn Trứng hiếm & đổi Nền cảnh!</div>
        </div>
        ${activeTab !== 'donate' ? `<button type="button" class="shop-coffee-pill" data-stab="donate">☕ Buy me a coffee</button>` : ''}
      </div>
      <div class="rpg-tabs">${tabs.map((t) => `<button class="rpg-tab ${activeTab === t.id ? 'on' : ''} ${t.id === 'donate' ? 'is-coffee' : ''}" data-stab="${t.id}">${t.em} ${t.name}</button>`).join('')}</div>
      <div class="rpg-body">${body}</div>`;

    bindWallet(el);
    el.querySelectorAll('[data-stab]').forEach((b) => { b.onclick = () => { activeTab = b.dataset.stab; draw(); }; });
    if (activeTab === 'donate') {
      const box = el.querySelector('#donateCardBox');
      if (box) stopDonateObs = guardDonateDom(box);
      const cp = el.querySelector('#copyDonateAcc');
      if (cp) {
        cp.onclick = async () => {
          try { await navigator.clipboard.writeText(DONATE_INFO.accountNo); toast('📋 Đã sao chép STK MB Bank: ' + DONATE_INFO.accountNo); }
          catch { toast('STK MB Bank: ' + DONATE_INFO.accountNo); }
        };
      }
    }
    el.querySelectorAll('[data-buy-pet]').forEach((b) => {
      b.onclick = async () => {
        const it = PET_ITEMS[b.dataset.buyPet];
        const qty = Number(b.dataset.qty || 1);
        if (!(await spend(it.cur, it.price * qty))) return toast('Chưa đủ tài nguyên!');
        await addPetItem(it.id, qty);
        toast(`Đã mua ${qty}x ${it.em} ${it.name}!`);
        draw();
      };
    });
    el.querySelectorAll('[data-buy-bg]').forEach((b) => {
      b.onclick = async () => {
        const bg = PET_HABITATS.find((x) => x.id === b.dataset.buyBg);
        if (!bg || !(await spend(bg.cur, bg.price))) return toast('Chưa đủ vàng!');
        await unlockHabitat(bg.id);
        toast(`🏞️ Đã mua & áp dụng nền ${bg.name}!`);
        draw();
      };
    });
    el.querySelectorAll('[data-equip-bg]').forEach((b) => {
      b.onclick = async () => { await setActiveHabitat(b.dataset.equipBg); toast('🏞️ Đã đổi nền cảnh!'); draw(); };
    });
    el.querySelectorAll('[data-buy]').forEach((b) => {
      b.onclick = async () => {
        const it = ITEMS[b.dataset.buy];
        if (!(await spend('gold', it.price))) return toast('Chưa đủ vàng!');
        await addItem(b.dataset.buy);
        toast(`Đã mua ${it.em} ${it.name}`);
        draw();
      };
    });
    el.querySelectorAll('[data-cos]').forEach((b) => {
      b.onclick = async () => {
        const c = COSMETICS.find((x) => x.id === b.dataset.cos);
        if (!(await spend(c.cur, c.price))) return toast('Chưa đủ!');
        await updateMeta('owned', (o) => { if (!o.includes(c.id)) o.push(c.id); }, []);
        const e = await getMeta('equip', {}); e[c.kind] = c.id; await setMeta('equip', e);
        toast(`Đã mua & trang bị ${c.name}!`);
        draw();
      };
    });
  };
  await draw();
}
