// Giao diện Đấu Trường Chiến Đấu Linh Thú PvP 2D (Phase 23B · v1.71.0)
// Phong cách Monster Battle: thanh HP dọc hai bên, hệ nguyên tố, chọn kỹ năng,
// câu hỏi IELTS chung đếm ngược theo dạng câu, Đấu Máy AI offline + Phòng 4 số & QR WebRTC P2P!

import { PET_ELEMENTS, PET_HABITATS } from './pet-data.js';
import { getPetState, petDisplayInfo, lootText, petRewardText } from './pet-engine.js';
import {
  PVP_TYPE_LABEL, makeFighter, makeAiFighter, resolveBattleTurn,
  buildPvpDeck, simulateAiAnswer, claimPvpMatchReward,
} from './pet-pvp-core.js';
import {
  createPvpSession, renderQrDataUrl, roomJoinUrl, readJoinCodeFromHash,
} from './pet-pvp-net.js';
import { setDictLocked } from './dict.js';
import { stopSpeech } from './speech.js';
import { deckExtras, markDeck } from './game-quiz.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function openPetPvpArena(ctx) {
  const { cards = [], testBank = null, playerName = 'Bạn', speak, earnGold, toast, onExit } = ctx;
  // v1.94.0: trí nhớ câu vừa hỏi + từ bổ sung theo trình độ (nạp nền, trận bắt đầu trước khi xong thì dùng kho thẻ & đề)
  let gx = {};
  deckExtras(cards).then((v) => { gx = v; }).catch(() => {});
  const st = await getPetState();
  const pet = st.slots[st.activeIdx] || st.slots.find(Boolean);
  if (!pet) {
    toast?.('Bạn chưa có Linh Thú nào! Hãy nhận Trứng miễn phí trước nhé.');
    return;
  }
  if (pet.dead) {
    toast?.('💀 Linh Thú đang kiệt sức! Hãy dùng 🏮 Trường Sinh Linh Giá để hồi sinh trước khi đấu.');
    return;
  }

  document.querySelector('.pvp-overlay')?.remove();
  const ov = document.createElement('div');
  ov.className = 'pvp-overlay';
  document.body.appendChild(ov);

  let netSession = null;
  let roundTimer = null;
  let aiTimer = null;
  let closed = false;

  const cleanup = () => {
    closed = true;
    stopSpeech();
    setDictLocked(false);
    clearInterval(roundTimer);
    clearTimeout(aiTimer);
    try { netSession?.destroy(); } catch {}
    netSession = null;
    ov.remove();
    onExit?.();
  };

  let topic = 'all';
  let aiDiff = 'vua';
  let selectedSkillIdx = 0;

  // === 1. MÀN HÌNH SẢNH ĐẤU TRƯỜNG (LOBBY) ===
  const renderLobby = (prefillCode = '') => {
    setDictLocked(false);
    clearInterval(roundTimer);
    clearTimeout(aiTimer);
    try { netSession?.destroy(); } catch {}
    netSession = null;

    const myInfo = petDisplayInfo(pet);
    const elem = PET_ELEMENTS[myInfo.sp.elem];
    const mySkills = myInfo.unlockedSkills.length ? myInfo.unlockedSkills : [{ em: '🥚', name: 'Cú Húc Trứng', desc: 'Kỹ năng cơ bản khi còn trong trứng.' }];

    ov.innerHTML = `<div class="pvp-shell">
      <div class="pvp-topbar">
        <div class="pvp-title">⚔️ Đấu Trường Linh Thú</div>
        <button type="button" class="icon-btn" id="pvpCloseBtn" aria-label="Đóng">✕</button>
      </div>
      <div class="pvp-lobby">
        <div class="pvp-my-card">
          <img class="pet-pixel-img" src="${myInfo.img}" alt="${esc(myInfo.name)}" />
          <div class="grow">
            <div style="font-weight:800;font-size:.98rem">${elem.em} ${esc(myInfo.name)} <span class="pet-lv">Lv.${pet.lv}</span></div>
            <div class="muted small">❤️ ${myInfo.stats.hp} HP · ⚔️ ${myInfo.stats.atk} ATK · ⚡ ${myInfo.stats.spd} SPD</div>
            <div class="pvp-skill-chips">${mySkills.map((s) => `<span>${s.em} ${esc(s.name)}</span>`).join('')}</div>
          </div>
        </div>

        <div class="pvp-sec">1. Chọn chủ đề câu hỏi & đồng hồ</div>
        <div class="pvp-topic-grid" id="pvpTopics">
          <button type="button" class="pvp-pill is-full ${topic === 'all' ? 'on' : ''}" data-tp="all">🎯 Tổng hợp cả 4 kỹ năng (Tự động đổi đồng hồ)</button>
          <button type="button" class="pvp-pill ${topic === 'vocab' ? 'on' : ''}" data-tp="vocab">📚 Từ vựng · 12s</button>
          <button type="button" class="pvp-pill ${topic === 'grammar' ? 'on' : ''}" data-tp="grammar">📐 Ngữ pháp · 16s</button>
          <button type="button" class="pvp-pill ${topic === 'listening' ? 'on' : ''}" data-tp="listening">🎧 Nghe · 20s</button>
          <button type="button" class="pvp-pill ${topic === 'reading' ? 'on' : ''}" data-tp="reading">📖 Đọc · 25s</button>
        </div>

        <div class="pvp-sec">2. Chọn chế độ chiến đấu</div>
        <div class="pvp-mode-grid">
          <div class="pvp-mode-card">
            <div class="pvp-mode-hd">🤖 Đấu Máy AI <span class="tag green">Offline</span></div>
            <div class="muted small">Luyện phản xạ 1 mình mọi lúc mọi nơi, không cần mạng.</div>
            <div class="pvp-diff-grid">
              <button type="button" class="pvp-pill ${aiDiff === 'de' ? 'on' : ''}" data-diff="de">Dễ (4.5)</button>
              <button type="button" class="pvp-pill ${aiDiff === 'vua' ? 'on' : ''}" data-diff="vua">Vừa (6.0)</button>
              <button type="button" class="pvp-pill ${aiDiff === 'kho' ? 'on' : ''}" data-diff="kho">Khó (7.5)</button>
            </div>
            <button type="button" class="btn primary" id="startAiBtn" style="width:100%">⚔️ Chiến ngay với AI</button>
          </div>

          <div class="pvp-mode-card is-p2p">
            <div class="pvp-mode-hd">📡 Đấu 2 Người Gần Nhau <span class="tag blue">Wi-Fi / 4G</span></div>
            <div class="muted small">Ghép 2 máy iOS / Android trong 2 giây bằng <b>Phòng 4 số</b> hoặc <b>Quét mã QR</b> (WebRTC P2P).</div>
            <div class="pvp-p2p-actions">
              <button type="button" class="btn primary" id="hostRoomBtn">🏠 Tạo phòng 4 số & QR</button>
              <div class="pvp-join-row">
                <input type="text" inputmode="numeric" maxlength="4" id="joinCodeInput" placeholder="Nhập 4 số..." value="${esc(prefillCode)}" />
                <button type="button" class="btn primary" id="joinRoomBtn">Vào phòng</button>
              </div>
            </div>
          </div>
        </div>

        <div class="pvp-rules muted small">
          <b>Luật đấu & Phần thưởng:</b> Hai người trả lời cùng 1 câu hỏi IELTS. <b>Ai đúng trước ra đòn trước</b> bằng kỹ năng Linh Thú! Trả lời <b>sai hoặc bấm lụi quá nhanh</b> sẽ tự bị trừ HP. Chiến thắng nhận ngay <b>🍖 Đồ ăn + 🥤 Nước uống + 🎾 Đồ chơi + Pet EXP</b> (không thưởng vàng · tối đa 5 trận/ngày).
        </div>
      </div>
    </div>`;

    ov.querySelector('#pvpCloseBtn').onclick = cleanup;
    ov.querySelectorAll('[data-tp]').forEach((b) => { b.onclick = () => { topic = b.dataset.tp; renderLobby(ov.querySelector('#joinCodeInput')?.value || ''); }; });
    ov.querySelectorAll('[data-diff]').forEach((b) => { b.onclick = () => { aiDiff = b.dataset.diff; renderLobby(ov.querySelector('#joinCodeInput')?.value || ''); }; });

    ov.querySelector('#startAiBtn').onclick = () => {
      const seed = Date.now() & 0xfffffff;
      const p1 = makeFighter(pet, playerName || 'Bạn');
      const p2 = makeAiFighter(pet.lv, aiDiff, seed + 7);
      const deck = buildPvpDeck({ cards, testBank, topic, count: 10, seed, ...gx });
      markDeck(deck);
      startMatch({ mode: 'ai', p1, p2, deck, isHost: true });
    };

    ov.querySelector('#hostRoomBtn').onclick = () => openP2pWaiting('host', '');
    ov.querySelector('#joinRoomBtn').onclick = () => {
      const code = (ov.querySelector('#joinCodeInput').value || '').replace(/\D/g, '').slice(0, 4);
      if (code.length !== 4) return toast?.('Vui lòng nhập đủ 4 chữ số mã phòng!');
      openP2pWaiting('guest', code);
    };
  };

  // === 2. PHÒNG CHỜ 2 NGƯỜI (PHÒNG 4 SỐ + MÃ QR) ===
  const openP2pWaiting = async (role, inputCode) => {
    const myFighter = makeFighter(pet, playerName || 'Bạn');
    ov.innerHTML = `<div class="pvp-shell">
      <div class="pvp-topbar">
        <div class="pvp-title">📡 ${role === 'host' ? 'Tạo Phòng PvP' : `Đang vào phòng ${esc(inputCode)}...`}</div>
        <button type="button" class="icon-btn" id="pvpBackLobby">←</button>
      </div>
      <div class="pvp-wait-box" id="pvpWaitBox">
        <div class="muted">Đang khởi tạo kết nối WebRTC P2P...</div>
      </div>
    </div>`;
    ov.querySelector('#pvpBackLobby').onclick = () => renderLobby();

    const waitBox = ov.querySelector('#pvpWaitBox');
    let remoteFighter = null;
    let matchStarted = false;
    let pendingMessageHandler = null;

    try {
      netSession = await createPvpSession({
        role,
        code: inputCode || null,
        onStatus: async (status, detail) => {
          if (closed) return;
          if (status === 'waiting') {
            const url = roomJoinUrl(detail);
            const qrUrl = await renderQrDataUrl(url);
            waitBox.innerHTML = `
              <div class="pvp-code-label">MÃ PHÒNG CỦA BẠN</div>
              <div class="pvp-code-big">${esc(detail)}</div>
              ${qrUrl ? `<img class="pvp-qr-img" src="${qrUrl}" alt="QR vào phòng ${esc(detail)}" />` : ''}
              <div class="muted small" style="margin:8px 0">Máy kia chỉ cần <b>quét mã QR</b> bằng camera điện thoại hoặc nhập mã <b>${esc(detail)}</b> vào mục Đấu 2 Người!</div>
              <button type="button" class="btn" id="copyRoomLink">📋 Sao chép link mời</button>
              <div class="pvp-wait-pulse">⏳ Đang chờ đối thủ kết nối...</div>
            `;
            waitBox.querySelector('#copyRoomLink').onclick = async () => {
              try { await navigator.clipboard.writeText(url); toast?.('📋 Đã sao chép link phòng ' + detail); }
              catch { toast?.('Mã phòng: ' + detail); }
            };
          } else if (status === 'connecting') {
            waitBox.innerHTML = `<div class="pvp-wait-pulse">📡 Đang bắt tay WebRTC với phòng <b>${esc(detail)}</b>...</div>`;
          } else if (status === 'connected') {
            waitBox.innerHTML = `<div class="pvp-wait-pulse">⚡ Đã kết nối! Đang đồng bộ Linh Thú & bộ câu hỏi...</div>`;
            netSession.send({ type: 'HELLO', fighter: myFighter });
          } else if (status === 'error') {
            toast?.(`❌ ${detail}`);
            renderLobby(inputCode);
          }
        },
        onMessage: (msg) => {
          if (pendingMessageHandler) { pendingMessageHandler(msg); return; }
          if (msg.type === 'HELLO' && msg.fighter && !matchStarted) {
            remoteFighter = msg.fighter;
            if (role === 'host') {
              matchStarted = true;
              const seed = Date.now() & 0xfffffff;
              const deck = buildPvpDeck({ cards, testBank, topic, count: 10, seed, ...gx });
      markDeck(deck);
              netSession.send({ type: 'START', deck, hostFighter: myFighter });
              startMatch({
                mode: 'p2p', p1: myFighter, p2: remoteFighter, deck, isHost: true,
                setMsgHandler: (fn) => { pendingMessageHandler = fn; },
              });
            }
          } else if (msg.type === 'START' && msg.deck && !matchStarted) {
            matchStarted = true;
            startMatch({
              mode: 'p2p', p1: myFighter, p2: msg.hostFighter || remoteFighter, deck: msg.deck, isHost: false,
              setMsgHandler: (fn) => { pendingMessageHandler = fn; },
            });
          }
        },
        onClose: (reason) => {
          if (!closed) { toast?.(`🔌 ${reason}`); renderLobby(); }
        },
      });
    } catch (err) {
      toast?.(`❌ ${err.message}`);
      renderLobby(inputCode);
    }
  };

  // === 3. SÀN ĐẤU 2D TRỰC TIẾP (MONSTER BATTLE) ===
  const startMatch = ({ mode, p1, p2, deck, setMsgHandler }) => {
    // Khóa cứng Từ điển trong suốt trận Chiến Đấu Linh Thú PvP!
    setDictLocked(true, '🔒 Không được tra từ điển khi đang Chiến Đấu Linh Thú!');
    let roundIdx = 0;
    let myAns = null;
    let oppAns = null;
    let roundStartTs = 0;
    let resolved = false;
    let totalCorrect = 0;
    const missed = [];
    const arenaBg = PET_HABITATS[Math.floor(Math.random() * PET_HABITATS.length)].img;

    const e1 = PET_ELEMENTS[p1.elem] || PET_ELEMENTS.light;
    const e2 = PET_ELEMENTS[p2.elem] || PET_ELEMENTS.fire;

    ov.innerHTML = `<div class="pvp-shell">
      <div class="pvp-topbar">
        <div class="pvp-title">⚔️ ${mode === 'ai' ? 'Đấu Máy AI' : 'PvP 2 Người'} · <span id="pvpRoundTxt">Lượt 1/${deck.length}</span></div>
        <button type="button" class="icon-btn" id="pvpQuitBtn" aria-label="Thoát trận">✕</button>
      </div>

      <div class="pvp-arena" id="pvpArena" style="background-image:url('${arenaBg}')">
        <!-- Thanh HP dọc bên trái (Người chơi) -->
        <div class="pvp-vhp left">
          <div class="pvp-vhp-track"><i id="hpBar1" style="height:100%"></i></div>
          <span class="pvp-vhp-num" id="hpNum1">${p1.hp}</span>
          <span class="pvp-elem-box" style="background:${e1.bg};border-color:${e1.color}" title="Hệ ${e1.name}">${e1.em}</span>
        </div>

        <!-- Thanh HP dọc bên phải (Đối thủ) -->
        <div class="pvp-vhp right">
          <div class="pvp-vhp-track"><i id="hpBar2" style="height:100%"></i></div>
          <span class="pvp-vhp-num" id="hpNum2">${p2.hp}</span>
          <span class="pvp-elem-box" style="background:${e2.bg};border-color:${e2.color}" title="Hệ ${e2.name}">${e2.em}</span>
        </div>

        <!-- Tên 2 đấu sĩ -->
        <div class="pvp-nameplate left"><b>${esc(p1.name)}</b> <small>Lv.${p1.lv}</small></div>
        <div class="pvp-nameplate right"><b>${esc(p2.name)}</b> <small>Lv.${p2.lv}</small></div>

        <!-- 2 Linh Thú đối mặt kèm bong bóng biểu cảm -->
        <div class="pvp-fighter left" id="fighter1"><span class="pvp-emote" id="emote1">😤</span><img class="pet-pixel-img" src="${p1.img}" alt="${esc(p1.name)}" /><span class="pet-shadow"></span></div>
        <div class="pvp-fighter right" id="fighter2"><span class="pvp-emote" id="emote2">😤</span><img class="pet-pixel-img" src="${p2.img}" alt="${esc(p2.name)}" /><span class="pet-shadow"></span></div>

        <!-- Banner nhật ký đòn đánh -->
        <div class="pvp-log-strip" id="pvpLog">Trận đấu bắt đầu! Trả lời ĐÚNG & NHANH để ra đòn trước!</div>
      </div>

      <!-- Chọn kỹ năng (hiển thị hồi chiêu) -->
      <div class="pvp-skills-bar" id="pvpSkillsBar"></div>

      <!-- Khung câu hỏi & Đồng hồ đếm ngược -->
      <div class="pvp-qbox" id="pvpQbox"></div>
    </div>`;

    ov.querySelector('#pvpQuitBtn').onclick = () => renderLobby();

    const arenaEl = ov.querySelector('#pvpArena');
    const logEl = ov.querySelector('#pvpLog');
    const qboxEl = ov.querySelector('#pvpQbox');
    const skillsBarEl = ov.querySelector('#pvpSkillsBar');
    const f1El = ov.querySelector('#fighter1');
    const f2El = ov.querySelector('#fighter2');
    const em1El = ov.querySelector('#emote1');
    const em2El = ov.querySelector('#emote2');

    const setEmote = (side, emoji, persist = false) => {
      const el = side === 'p1' ? em1El : em2El;
      if (!el) return;
      el.textContent = emoji;
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      if (!persist) {
        setTimeout(() => {
          if (closed) return;
          const f = side === 'p1' ? p1 : p2;
          const pct = (f.hp / f.maxHp) * 100;
          el.textContent = f.hp <= 0 ? '😵' : pct < 30 ? '😰' : '😤';
        }, 1250);
      }
    };

    const spawnProjectile = (fromSide, emoji) => {
      const pr = document.createElement('span');
      pr.className = `pvp-proj ${fromSide === 'p1' ? 'go-right' : 'go-left'}`;
      pr.textContent = emoji || '💥';
      arenaEl.appendChild(pr);
      setTimeout(() => pr.remove(), 420);
    };

    const renderSkillsBar = () => {
      if ((p1.cooldowns?.[selectedSkillIdx] || 0) > 0) selectedSkillIdx = 0;
      skillsBarEl.innerHTML = p1.skills.map((sk, idx) => {
        const cd = p1.cooldowns?.[idx] || 0;
        const on = idx === selectedSkillIdx && cd === 0;
        return `<button type="button" class="pvp-sk-btn ${on ? 'on' : ''}" data-sk="${idx}" ${cd > 0 ? 'disabled' : ''} title="${esc(sk.desc)}">
          <span>${sk.em}</span> <b>${esc(sk.name)}</b> ${cd > 0 ? `<small class="pvp-cd">⏳${cd}</small>` : ''}
        </button>`;
      }).join('');
      skillsBarEl.querySelectorAll('[data-sk]').forEach((b) => {
        b.onclick = () => {
          selectedSkillIdx = Number(b.dataset.sk);
          renderSkillsBar();
        };
      });
    };
    renderSkillsBar();

    const updateHpBars = () => {
      const pct1 = Math.max(0, Math.round((p1.hp / p1.maxHp) * 100));
      const pct2 = Math.max(0, Math.round((p2.hp / p2.maxHp) * 100));
      ov.querySelector('#hpBar1').style.height = `${pct1}%`;
      ov.querySelector('#hpBar2').style.height = `${pct2}%`;
      ov.querySelector('#hpBar1').style.background = pct1 < 30 ? '#ef4444' : pct1 < 60 ? '#f59e0b' : '#22c55e';
      ov.querySelector('#hpBar2').style.background = pct2 < 30 ? '#ef4444' : pct2 < 60 ? '#f59e0b' : '#22c55e';
      ov.querySelector('#hpNum1').textContent = p1.hp;
      ov.querySelector('#hpNum2').textContent = p2.hp;
    };

    const spawnDmgPopup = (side, text, cls = '') => {
      const pop = document.createElement('div');
      pop.className = `pvp-dmg-pop ${side} ${cls}`;
      pop.textContent = text;
      arenaEl.appendChild(pop);
      setTimeout(() => pop.remove(), 1100);
    };

    const playTurnVisuals = (events, logs) => {
      logEl.textContent = logs.join(' · ');
      events.forEach((ev, idx) => {
        setTimeout(() => {
          if (closed) return;
          if (ev.type === 'attack') {
            const atkEl = ev.from === 'p1' ? f1El : f2El;
            const defEl = ev.to === 'p1' ? f1El : f2El;
            setEmote(ev.from, ev.crit ? '😎' : '😠');
            setEmote(ev.to, '😵');
            atkEl.classList.add('lunge');
            spawnProjectile(ev.from, ev.skill?.em || '💥');
            const elKey = ev.skill?.elem || ev.elem || 'light';
            if (arenaEl) {
              arenaEl.classList.remove('el-fire', 'el-water', 'el-wood', 'el-thunder', 'el-light');
              arenaEl.classList.add(`el-${elKey}`);
              setTimeout(() => arenaEl.classList.remove(`el-${elKey}`), 480);
            }
            setTimeout(() => {
              defEl.classList.add('hit');
              spawnDmgPopup(ev.to, `${ev.skill?.em || '💥'} ${ev.crit ? 'CRIT ' : ''}-${ev.dmg}`, ev.crit ? 'crit' : '');
            }, 160);
            setTimeout(() => { atkEl.classList.remove('lunge'); defEl.classList.remove('hit'); }, 520);
          } else if (ev.type === 'self') {
            const targetEl = ev.side === 'p1' ? f1El : f2El;
            setEmote(ev.side, ev.wildGuess ? '💢' : '😖');
            targetEl.classList.add('hit');
            spawnDmgPopup(ev.side, `${ev.wildGuess ? 'Lụi! ' : 'Sai! '}-${ev.dmg}`, 'self');
            setTimeout(() => targetEl.classList.remove('hit'), 450);
          } else if (ev.type === 'burn') {
            setEmote(ev.side, '🥵');
            spawnDmgPopup(ev.side, `🔥 -${ev.dmg}`, 'self');
          }
        }, idx * 460);
      });
      updateHpBars();
      renderSkillsBar();
    };

    const finishMatch = async () => {
      setDictLocked(false);
      clearInterval(roundTimer);
      clearTimeout(aiTimer);
      const won = p1.hp > p2.hp || (p1.hp === p2.hp && totalCorrect >= Math.ceil(deck.length / 2));
      // Lưu ngay, chỉ trì hoãn phần hiển thị để đòn cuối kịp chạy.
      const [rw] = await Promise.all([claimPvpMatchReward(won, Math.random, pet),
        new Promise(resolve => setTimeout(resolve, 1500))]).catch(err => {
        console.error('Lưu thưởng PvP', err);
        return [null];
      });
      if (closed || !qboxEl.isConnected) return;
      if (!rw) {
        toast?.('Không lưu được thưởng PvP. Kiểm tra dung lượng lưu trữ của trình duyệt.', 4500);
        return renderLobby();
      }
      setEmote('p1', won ? '🥳' : '😵', true);
      setEmote('p2', won ? '😵' : '🥳', true);
      f1El.classList.toggle('win-hop', won);
      f2El.classList.toggle('win-hop', !won);

      const petReward = rw.petReward;
      if (petReward?.pet) Object.assign(pet, petReward.pet);
      const lootHtml = rw.items?.length
        ? rw.items.map((it) => `<span class="pvp-loot-pill">${esc(lootText(it))}</span>`).join('')
        : '';

      qboxEl.innerHTML = `<div class="pvp-result">
        <div class="pvp-res-ico">${won ? '🏆' : '💪'}</div>
        <div class="pvp-res-title">${won ? 'CHIẾN THẮNG TUYỆT ĐỐI!' : 'HẾT TRẬN — CỐ LÊN NHÉ!'}</div>
        <div class="muted small">HP còn lại: <b>${p1.hp}/${p1.maxHp}</b> vs <b>${p2.hp}/${p2.maxHp}</b> · Trả lời đúng: <b>${totalCorrect}/${roundIdx + 1}</b></div>
        <div class="pvp-res-rw">
          ${rw.capped
            ? 'Đã nhận đủ 5 trận thưởng hôm nay (vẫn có thể đấu giao hữu thoải mái!)'
            : `<div style="font-weight:700;margin-bottom:5px">🎁 Phần thưởng chăm Linh Thú (còn ${rw.left} lượt hôm nay):</div>
               <div class="pvp-loot-row">${lootHtml}<span class="pvp-loot-pill exp">⭐ ${esc(petRewardText(petReward))}</span></div>`}
        </div>
        ${missed.length ? `<div class="pvp-missed"><div class="small" style="font-weight:700;margin-bottom:4px">📝 Câu sai để ôn lại:</div>${missed.slice(0, 4).map((m) => `<div class="small">• ${esc(m.q)} → <b>${esc(m.opts[m.ans])}</b></div>`).join('')}</div>` : ''}
        <div class="row" style="gap:8px;justify-content:center;margin-top:12px">
          <button type="button" class="btn primary" id="pvpAgainBtn">🔄 Đấu trận mới</button>
          <button type="button" class="btn" id="pvpDoneBtn">🏠 Về trang chủ</button>
        </div>
      </div>`;
      qboxEl.querySelector('#pvpAgainBtn').onclick = () => renderLobby();
      qboxEl.querySelector('#pvpDoneBtn').onclick = cleanup;
    };

    const tryResolveRound = () => {
      if (resolved || !myAns || !oppAns) return;
      resolved = true;
      clearInterval(roundTimer);
      clearTimeout(aiTimer);

      const { logs, events } = resolveBattleTurn(p1, p2, myAns, oppAns);
      playTurnVisuals(events, logs);

      if (p1.hp <= 0 || p2.hp <= 0 || roundIdx + 1 >= deck.length) return finishMatch();
      setTimeout(() => {
        if (closed || !qboxEl.isConnected) return;
        roundIdx++;
        runRound();
      }, 1500);
    };

    if (setMsgHandler) {
      setMsgHandler((msg) => {
        if (msg.type === 'ANSWER' && msg.roundIdx === roundIdx && !oppAns) {
          oppAns = msg.ans;
          if (!myAns) logEl.textContent = `⚡ ${p2.name} đã chốt đáp án! Nhanh tay lên!`;
          tryResolveRound();
        }
      });
    }

    const runRound = () => {
      const q = deck[roundIdx];
      myAns = null;
      oppAns = null;
      resolved = false;
      const penalty = p1.slowPenaltySec || 0;
      p1.slowPenaltySec = 0;
      const limitSec = Math.max(6, (q.sec || 12) - penalty);
      const limitMs = limitSec * 1000;
      roundStartTs = performance.now();

      ov.querySelector('#pvpRoundTxt').textContent = `Lượt ${roundIdx + 1}/${deck.length}`;
      qboxEl.innerHTML = `
        <div class="pvp-qhead">
          <span class="tag blue">${PVP_TYPE_LABEL[q.type] || '📚 IELTS'}</span>
          <span class="pvp-timer-txt" id="pvpTimerTxt">⏱️ ${limitSec.toFixed(1)}s</span>
        </div>
        <div class="pvp-timer-bar"><i id="pvpTimerFill" style="width:100%"></i></div>
        ${q.passage ? `<div class="pvp-passage">${esc(q.passage)}</div>` : ''}
        ${q.audio ? `<button type="button" class="btn pvp-audio-btn" id="pvpAudioBtn">🔊 Nghe phát âm câu hỏi</button>` : ''}
        <div class="pvp-qtext">${esc(q.q)}</div>
        <div class="pvp-opts">${q.opts.map((opt, idx) => `<button type="button" class="pvp-opt" data-opt="${idx}"><b>${String.fromCharCode(65 + idx)}.</b> ${esc(opt)}</button>`).join('')}</div>
      `;

      if (q.audio && speak) {
        const ab = qboxEl.querySelector('#pvpAudioBtn');
        ab.onclick = () => speak(q.audio);
        if (q.type === 'listening') setTimeout(() => speak(q.audio), 250);
      }

      const submitMy = (pickIdx, timeout = false) => {
        if (myAns || resolved) return;
        const elapsedMs = Math.round(performance.now() - roundStartTs);
        const correct = !timeout && pickIdx === q.ans;
        if (correct) totalCorrect++;
        else missed.push(q);
        myAns = { answered: !timeout, correct, elapsedMs, skillIdx: selectedSkillIdx, timeout };

        qboxEl.querySelectorAll('.pvp-opt').forEach((btn) => {
          const i = Number(btn.dataset.opt);
          btn.disabled = true;
          if (i === q.ans) btn.classList.add('ok');
          else if (i === pickIdx && !correct) btn.classList.add('bad');
        });

        if (mode === 'p2p' && netSession) {
          netSession.send({ type: 'ANSWER', roundIdx, ans: myAns });
          if (!oppAns) logEl.textContent = correct
            ? `⚡ ĐÚNG trong ${(elapsedMs / 1000).toFixed(1)}s! Đang chờ đối thủ...`
            : `💥 Trả lời sai! Đang chờ đối thủ...`;
        }
        tryResolveRound();
      };

      qboxEl.querySelectorAll('.pvp-opt').forEach((b) => {
        b.onclick = () => submitMy(Number(b.dataset.opt), false);
      });

      // Chế độ AI: lên lịch AI trả lời theo độ khó
      if (mode === 'ai') {
        const aiSim = simulateAiAnswer(q, aiDiff);
        aiTimer = setTimeout(() => {
          if (closed || resolved) return;
          oppAns = aiSim;
          if (!myAns) logEl.textContent = `🤖 ${p2.name} đã ra đòn! Hãy trả lời ngay!`;
          tryResolveRound();
        }, Math.min(limitMs - 200, aiSim.elapsedMs));
      }

      // Đếm ngược thời gian thực
      const fillEl = qboxEl.querySelector('#pvpTimerFill');
      const txtEl = qboxEl.querySelector('#pvpTimerTxt');
      clearInterval(roundTimer);
      roundTimer = setInterval(() => {
        const leftMs = Math.max(0, limitMs - (performance.now() - roundStartTs));
        const pct = (leftMs / limitMs) * 100;
        if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
        if (txtEl) txtEl.textContent = `⏱️ ${(leftMs / 1000).toFixed(1)}s`;
        if (leftMs <= 0) {
          clearInterval(roundTimer);
          if (!myAns) submitMy(-1, true);
          if (!oppAns) {
            oppAns = { answered: false, correct: false, elapsedMs: limitMs, skillIdx: 0, timeout: true };
            tryResolveRound();
          }
        }
      }, 100);
    };

    updateHpBars();
    runRound();
  };

  renderLobby(readJoinCodeFromHash() || '');
}
