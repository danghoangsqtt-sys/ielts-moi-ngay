// Đồng hồ Pomodoro Lofi toàn màn hình dọc 9:16 (Nhân vật chính + Shiba, thời tiết Canvas 60fps & Web Audio offline, Phase 18 · v1.64.0).
import { all, getMeta, setMeta, settings } from './db.js';
import { speak } from './speech.js';
import { esc, dstr, pad, toast, haptic } from './utils.js';
import { emitStudy } from './study-src.js';
import { POMO_TRACKS, getAudioState, startTrack, toggleAudio, setVolume, duckAudio, loadCustomAudio, playChime, stopAllAudio, setAudioChangeHandler, setRepeatOne } from './pomo-audio.js';

const POMO_DEFAULT = {
  workMin: 25,
  breakMin: 5,
  scene: 'auto', // auto (06:00-17:59 sáng, 18:00-05:59 tối) | day | night
  weather: 'firefly', // off | rain | snow | leaf | firefly
  track: '01-morning-piano',
  repeatOne: false,
  volume: 0.45,
  noteColor: 'cream', // cream | sage | rose | white
  sessionsTotal: 0,
  minutesTotal: 0,
  byDay: {},
};

const SCENES = {
  portrait: {
    day: { video: './img/pomodoro/study-loop.mp4', poster: './img/pomodoro/study-poster.webp' },
    night: { video: './img/pomodoro/study-night-loop.mp4', poster: './img/pomodoro/study-night-poster.webp' },
  },
  landscape: {
    day: { video: './img/pomodoro/study-land-loop.mp4', poster: './img/pomodoro/study-land-poster.webp' },
    night: { video: './img/pomodoro/study-land-night-loop.mp4', poster: './img/pomodoro/study-land-night-poster.webp' },
  },
};
const isLandscapeView = () => window.innerWidth > window.innerHeight && window.innerWidth >= 640;
function resolveSceneKey(pref = 'auto') {
  if (pref === 'day' || pref === 'night') return pref;
  const h = new Date().getHours();
  return (h >= 18 || h < 6) ? 'night' : 'day';
}
function pickSceneMedia(pref = 'auto') {
  const key = resolveSceneKey(pref);
  const ori = isLandscapeView() ? 'landscape' : 'portrait';
  return { key, ori, ...SCENES[ori][key] };
}

const WEATHERS = [
  { id: 'off', icon: '🚫', label: 'Tắt hiệu ứng' },
  { id: 'rain', icon: '💧', label: 'Mưa rơi' },
  { id: 'snow', icon: '❄️', label: 'Tuyết rơi' },
  { id: 'leaf', icon: '🍃', label: 'Lá rơi' },
  { id: 'firefly', icon: '✨', label: 'Đom đóm' },
];

const NOTE_COLORS = [
  { id: 'cream', hex: '#fcfbf2' },
  { id: 'sage', hex: '#eef6e6' },
  { id: 'rose', hex: '#fdeef0' },
  { id: 'white', hex: '#ffffff' },
];

let activeRoot = null;
let rafId = 0;
let tickId = 0;
let wakeLock = null;
let customBgUrl = '';
let onCloseCb = null;
let onResizeCb = null;

async function reqWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch {}
}

function relWakeLock() {
  try { wakeLock?.release?.(); } catch {}
  wakeLock = null;
}

export function closePomodoro() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  if (tickId) { clearInterval(tickId); tickId = 0; }
  if (onResizeCb) {
    window.removeEventListener('resize', onResizeCb);
    window.removeEventListener('orientationchange', onResizeCb);
    onResizeCb = null;
  }
  relWakeLock();
  stopAllAudio();
  if (customBgUrl) {
    try { URL.revokeObjectURL(customBgUrl); } catch {}
    customBgUrl = '';
  }
  if (activeRoot) {
    const v = activeRoot.querySelector('#pomoVid');
    if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch {} }
    activeRoot.remove();
    activeRoot = null;
  }
  const cb = onCloseCb;
  onCloseCb = null;
  cb?.();
}

function fmtMMSS(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${pad(m)}:${pad(r)}`;
}

function fmtClock() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function openPomodoro({ onClose } = {}) {
  closePomodoro();
  onCloseCb = onClose || null;

  const S = await settings();
  const saved = await getMeta('pomodoro', null);
  const st = { ...POMO_DEFAULT, ...(saved || {}), byDay: { ...(saved?.byDay || {}) } };
  if (!POMO_TRACKS.some((t) => t.id === st.track)) st.track = POMO_DEFAULT.track;
  setRepeatOne(!!st.repeatOne);
  const allCards = (await all('cards')).filter((c) => c.front && c.back && c.type !== 'grammar');
  const weakPool = allCards.filter((c) => c.hard || (c.weak || 0) > 0 || (c.lapses || 0) > 0);
  const vocabPool = weakPool.length ? weakPool : allCards;

  let mode = 'pomodoro'; // pomodoro | clock
  let phase = 'work'; // work | break
  let totalSec = (st.workMin || 25) * 60;
  let remSec = totalSec;
  let running = false;
  let endAt = 0;
  let presetOpen = false;
  let volOpen = false;
  let listOpen = false;
  let noteOpen = true;
  let noteTab = 'goal'; // goal | vocab
  let vocabIdx = vocabPool.length ? Math.floor(Math.random() * vocabPool.length) : 0;

  const saveSt = async () => {
    await setMeta('pomodoro', {
      workMin: st.workMin,
      breakMin: st.breakMin,
      scene: st.scene || 'auto',
      weather: st.weather,
      track: st.track,
      repeatOne: !!st.repeatOne,
      volume: st.volume,
      noteColor: st.noteColor,
      sessionsTotal: st.sessionsTotal,
      minutesTotal: st.minutesTotal,
      byDay: st.byDay,
    });
  };

  const reduceMotionInit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const initScene = pickSceneMedia(st.scene);
  let lastOri = initScene.ori;
  const root = document.createElement('div');
  root.className = 'pomo-overlay';
  root.id = 'pomoOverlay';
  root.innerHTML = `
  <div class="pomo-bg-wrap">
    <img class="pomo-bg-img" id="pomoPoster" src="${initScene.poster}" alt="Nhân vật đang ngồi học bài cùng Shiba">
    <video class="pomo-bg-vid" id="pomoVid" src="${initScene.video}" poster="${initScene.poster}" autoplay loop muted playsinline preload="auto" ${reduceMotionInit ? 'hidden' : ''}></video>
    <div class="pomo-scrim"></div>
    <canvas class="pomo-fx" id="pomoFxCanvas" aria-hidden="true"></canvas>
  </div>

  <div class="pomo-ui">
    <div class="pomo-top">
      <div class="pomo-music">
        <button type="button" class="pomo-m-btn" id="pomoAudioToggle" aria-label="Bật hoặc tắt nhạc nền">▶</button>
        <button type="button" class="pomo-m-meta pomo-m-pick" id="pomoListBtn" title="Mở danh sách 14 bản nhạc & âm thanh">
          <span class="pomo-m-sub" id="pomoTrackSub">Danh sách nhạc Lofi ▾</span>
          <span class="pomo-m-name" id="pomoTrackName">🎹 Phím Đàn Buổi Sáng</span>
        </button>
        <button type="button" class="pomo-m-ic" id="pomoNextTrack" title="Bài tiếp theo" aria-label="Bài tiếp theo">⏭</button>
        <button type="button" class="pomo-m-ic" id="pomoVolBtn" title="Âm lượng" aria-label="Âm lượng">🎚️</button>
        <label class="pomo-m-ic" title="Chọn file MP3 từ máy" aria-label="Chọn file MP3 từ máy">📁<input type="file" id="pomoMp3In" accept="audio/*" hidden></label>
        <label class="pomo-m-ic" title="Chọn video hoặc GIF dọc từ máy" aria-label="Chọn video nền">🎬<input type="file" id="pomoVidIn" accept="video/*,image/gif,image/webp" hidden></label>
      </div>
      <button type="button" class="pomo-close" id="pomoClose" aria-label="Đóng Pomodoro">✕</button>
    </div>

    <div class="pomo-vol-pop" id="pomoVolPop" hidden>
      <span class="small">🔊 Âm lượng</span>
      <input type="range" id="pomoVolRange" min="0" max="1" step="0.05" value="${st.volume}">
      <button type="button" class="pomo-rep-btn ${st.repeatOne ? 'active' : ''}" id="pomoRepBtn" title="Lặp 1 bài hoặc tự chuyển bài">${st.repeatOne ? '🔂 Lặp 1' : '🔁 Chuyển'}</button>
    </div>

    <div class="pomo-playlist" id="pomoPlaylist" hidden>
      <div class="pomo-pl-head">
        <b>🎵 Nhạc Lofi &amp; Âm thanh tập trung (14)</b>
        <button type="button" class="pomo-pl-x" id="pomoPlClose" aria-label="Đóng danh sách">✕</button>
      </div>
      <div class="pomo-pl-sec">Nhạc Lofi &amp; Piano (3–6 phút · tự lưu offline sau lần nghe đầu)</div>
      <div class="pomo-pl-list">
        ${POMO_TRACKS.filter((t) => t.kind === 'mp3').map((t) => `<button type="button" class="pomo-pl-item" data-tid="${t.id}"><span>${t.icon}</span><b class="grow">${esc(t.name)}</b><small>${t.dur}</small></button>`).join('')}
      </div>
      <div class="pomo-pl-sec">Âm thanh thiên nhiên &amp; Tiếng ồn tập trung (0 KB · offline ngay)</div>
      <div class="pomo-pl-list">
        ${POMO_TRACKS.filter((t) => t.kind === 'synth').map((t) => `<button type="button" class="pomo-pl-item" data-tid="${t.id}"><span>${t.icon}</span><b class="grow">${esc(t.name)}</b><small>${t.dur}</small></button>`).join('')}
      </div>
    </div>

    <div class="pomo-center">
      <div class="pomo-ring-box">
        <svg class="pomo-ring" viewBox="0 0 240 240" aria-hidden="true">
          <circle class="pomo-ring-bg" cx="120" cy="120" r="106"/>
          <circle class="pomo-ring-fg" id="pomoRingFg" cx="120" cy="120" r="106" stroke-dasharray="666" stroke-dashoffset="0"/>
        </svg>
        <div class="pomo-ring-inner">
          <div class="pomo-mode-pills">
            <button type="button" class="pomo-mp active" data-pmode="pomodoro">Pomodoro</button>
            <button type="button" class="pomo-mp" data-pmode="clock">Giờ</button>
          </div>
          <button type="button" class="pomo-time" id="pomoTimeBtn" title="Chạm để chọn mốc thời gian">${fmtMMSS(remSec)}</button>
          <div class="pomo-phase-lbl" id="pomoPhaseLbl">Tập trung · ${st.workMin} phút</div>
          <div class="pomo-adj" id="pomoAdjRow">
            <button type="button" data-adj="-5">-5</button>
            <button type="button" data-adj="1">+1</button>
            <button type="button" data-adj="5">+5</button>
            <button type="button" data-adj="10">+10</button>
          </div>
          <div class="pomo-ctrls" id="pomoCtrlRow">
            <button type="button" class="pomo-cbtn" id="pomoReset" title="Đặt lại" aria-label="Đặt lại">↺</button>
            <button type="button" class="pomo-cbtn main" id="pomoPlay" title="Bắt đầu / Tạm dừng" aria-label="Bắt đầu">▶</button>
            <button type="button" class="pomo-cbtn" id="pomoSkip" title="Chuyển Học / Nghỉ" aria-label="Chuyển phiên">⏭</button>
          </div>
        </div>
      </div>

      <div class="pomo-presets" id="pomoPresets" hidden>
        <div class="pomo-pre-row">
          <span>Học:</span>
          ${[15, 25, 35, 45, 60].map((m) => `<button type="button" data-wmin="${m}">${m}p</button>`).join('')}
        </div>
        <div class="pomo-pre-row">
          <span>Nghỉ:</span>
          ${[5, 10, 15].map((m) => `<button type="button" data-bmin="${m}">${m}p</button>`).join('')}
        </div>
      </div>

      <div class="pomo-stat-pill" id="pomoStatPill"></div>
    </div>

    <div class="pomo-bottom">
      <div class="pomo-weather" id="pomoWeatherBar">
        <button type="button" class="pomo-wbtn" id="pomoSceneBtn" title="Đổi cảnh Sáng / Tối / Tự động" aria-label="Đổi cảnh Sáng hoặc Tối">🌓</button>
        ${WEATHERS.map((w) => `<button type="button" class="pomo-wbtn ${st.weather === w.id ? 'active' : ''}" data-w="${w.id}" title="${esc(w.label)}" aria-label="${esc(w.label)}">${w.icon}</button>`).join('')}
        <button type="button" class="pomo-wbtn ${noteOpen ? 'active' : ''}" id="pomoNoteToggle" title="Ẩn/hiện thẻ ghi chú" aria-label="Thẻ ghi chú">📝</button>
      </div>

      <div class="pomo-note" id="pomoNoteCard" style="background:${NOTE_COLORS.find((c) => c.id === st.noteColor)?.hex || '#fcfbf2'}">
        <div class="pomo-note-top">
          <div class="pomo-note-tabs">
            <button type="button" class="active" data-ntab="goal">🎯 Mục tiêu</button>
            <button type="button" data-ntab="vocab">📘 Từ yếu</button>
          </div>
          <div class="pomo-note-dots">
            ${NOTE_COLORS.map((c) => `<button type="button" class="pomo-dot ${st.noteColor === c.id ? 'active' : ''}" data-nc="${c.id}" style="background:${c.hex}" aria-label="Màu thẻ"></button>`).join('')}
          </div>
        </div>
        <div class="pomo-note-body" id="pomoNoteBody"></div>
      </div>
    </div>
  </div>`;

  document.body.appendChild(root);
  activeRoot = root;

  const $r = (s) => root.querySelector(s);
  const bgVid = $r('#pomoVid');
  const bgPoster = $r('#pomoPoster');
  if (bgVid && !reduceMotionInit) {
    bgVid.onerror = () => { bgVid.hidden = true; };
    bgVid.play().catch(() => {});
  }

  function applyScene(showToast = false) {
    const sc = pickSceneMedia(st.scene);
    lastOri = sc.ori;
    const btn = $r('#pomoSceneBtn');
    const ic = st.scene === 'day' ? '☀️' : st.scene === 'night' ? '🌙' : '🌓';
    const label = st.scene === 'day' ? 'Cảnh Ban ngày' : st.scene === 'night' ? 'Cảnh Buổi tối' : `Tự động (${sc.key === 'night' ? 'Buổi tối' : 'Ban ngày'})`;
    if (btn) { btn.textContent = ic; btn.title = label; btn.classList.toggle('active', st.scene !== 'auto'); }
    if (bgPoster) { bgPoster.src = sc.poster; bgPoster.hidden = false; }
    if (bgVid && !reduceMotionInit) {
      bgVid.poster = sc.poster;
      if (!bgVid.getAttribute('src')?.endsWith(sc.video.slice(1))) {
        bgVid.src = sc.video;
        bgVid.load();
      }
      bgVid.hidden = false;
      bgVid.play().catch(() => {});
    }
    if (showToast) toast(`${ic} ${label}`);
  }
  const ringFg = $r('#pomoRingFg');
  const CIRC = 2 * Math.PI * 106;
  ringFg.setAttribute('stroke-dasharray', String(CIRC));

  function updateStatUI() {
    const today = st.byDay[dstr()] || { sessions: 0, minutes: 0 };
    $r('#pomoStatPill').textContent = `Hôm nay: ${today.sessions} phiên · ${today.minutes} phút · Tổng: ${st.sessionsTotal} phiên`;
  }

  function updateMusicUI() {
    const a = getAudioState();
    if (a.track && a.track !== 'custom' && a.track !== st.track && POMO_TRACKS.some((t) => t.id === a.track)) {
      st.track = a.track;
      saveSt();
    }
    const tr = POMO_TRACKS.find((t) => t.id === st.track) || POMO_TRACKS[0];
    $r('#pomoAudioToggle').textContent = a.playing ? '⏸' : '▶';
    if (st.track === 'custom' && a.customName) {
      $r('#pomoTrackSub').textContent = 'Nhạc MP3 cá nhân ▾';
      $r('#pomoTrackName').textContent = '🎵 ' + a.customName;
    } else {
      $r('#pomoTrackSub').textContent = `${a.playing ? 'Đang phát' : 'Danh sách (14)'} · ${tr.dur} ▾`;
      $r('#pomoTrackName').textContent = `${tr.icon} ${tr.name}`;
    }
    root.querySelectorAll('[data-tid]').forEach((b) => b.classList.toggle('active', b.dataset.tid === st.track));
  }
  setAudioChangeHandler(() => { if (activeRoot) updateMusicUI(); });

  function updateNoteUI() {
    const card = $r('#pomoNoteCard');
    card.hidden = !noteOpen;
    $r('#pomoNoteToggle').classList.toggle('active', noteOpen);
    card.style.background = NOTE_COLORS.find((c) => c.id === st.noteColor)?.hex || '#fcfbf2';
    root.querySelectorAll('[data-ntab]').forEach((b) => b.classList.toggle('active', b.dataset.ntab === noteTab));
    root.querySelectorAll('[data-nc]').forEach((b) => b.classList.toggle('active', b.dataset.nc === st.noteColor));

    const body = $r('#pomoNoteBody');
    if (noteTab === 'goal') {
      const goal = (S.studyGoal || '').trim();
      body.innerHTML = goal
        ? `<div class="pomo-goal-tx">“${esc(goal)}”</div>`
        : `<div class="pomo-goal-tx muted">Đặt mục tiêu IELTS trong <b>Cài đặt → Hồ sơ</b> để luôn thấy động lực ở đây.</div>`;
    } else if (!vocabPool.length) {
      body.innerHTML = '<div class="small muted">Chưa có thẻ từ vựng nào trong kho.</div>';
    } else {
      const c = vocabPool[vocabIdx % vocabPool.length];
      body.innerHTML = `
      <div class="pomo-voc-row">
        <div class="grow">
          <div class="pomo-voc-w">${esc(c.front)} ${c.ipa ? `<span class="pomo-voc-ipa">${esc(c.ipa)}</span>` : ''}</div>
          <div class="pomo-voc-m">${esc(String(c.back || '').split(';')[0])}</div>
        </div>
        <button type="button" class="pomo-voc-btn" id="pomoVocSay" aria-label="Nghe phát âm">🔊</button>
        <button type="button" class="pomo-voc-btn" id="pomoVocNext" aria-label="Từ khác">↻</button>
      </div>`;
      body.querySelector('#pomoVocSay').onclick = async () => {
        duckAudio(true);
        try { await speak(c.front); } finally { setTimeout(() => duckAudio(false), 900); }
      };
      body.querySelector('#pomoVocNext').onclick = () => {
        vocabIdx = (vocabIdx + 1) % vocabPool.length;
        haptic(8);
        updateNoteUI();
      };
    }
  }

  function updateTimerUI() {
    $r('#pomoPlay').textContent = running ? '⏸' : '▶';
    root.querySelectorAll('[data-pmode]').forEach((b) => b.classList.toggle('active', b.dataset.pmode === mode));
    $r('#pomoAdjRow').hidden = mode === 'clock';
    $r('#pomoCtrlRow').hidden = mode === 'clock';
    if (mode === 'clock') {
      $r('#pomoTimeBtn').textContent = fmtClock();
      $r('#pomoPhaseLbl').textContent = 'Đồng hồ thực · Desk Mode';
      ringFg.style.strokeDashoffset = '0';
      return;
    }
    $r('#pomoTimeBtn').textContent = fmtMMSS(remSec);
    $r('#pomoPhaseLbl').textContent = phase === 'work'
      ? `Tập trung · ${Math.round(totalSec / 60)} phút`
      : `Nghỉ ngắn · ${Math.round(totalSec / 60)} phút`;
    const frac = totalSec > 0 ? Math.max(0, Math.min(1, remSec / totalSec)) : 0;
    ringFg.style.strokeDashoffset = String(CIRC * (1 - frac));
  }

  async function finishPhase() {
    running = false;
    relWakeLock();
    playChime(S.sfx !== false);
    haptic(28);
    if (phase === 'work') {
      const mins = Math.max(1, Math.round(totalSec / 60));
      const today = dstr();
      const cur = st.byDay[today] || { sessions: 0, minutes: 0 };
      st.byDay[today] = { sessions: cur.sessions + 1, minutes: cur.minutes + mins };
      st.sessionsTotal = (st.sessionsTotal || 0) + 1;
      st.minutesTotal = (st.minutesTotal || 0) + mins;
      await saveSt();
      emitStudy('focus', mins, 'pomo');
      updateStatUI();
      toast(`🎉 Hoàn thành ${mins} phút tập trung! Nghỉ ${st.breakMin} phút nhé.`, 3800);
      phase = 'break';
      totalSec = (st.breakMin || 5) * 60;
      remSec = totalSec;
      noteTab = 'vocab';
      noteOpen = true;
      updateNoteUI();
    } else {
      toast('⏰ Hết giờ nghỉ! Sẵn sàng cho phiên tập trung mới.', 3000);
      phase = 'work';
      totalSec = (st.workMin || 25) * 60;
      remSec = totalSec;
    }
    updateTimerUI();
  }

  tickId = setInterval(() => {
    if (mode === 'clock') { updateTimerUI(); return; }
    if (!running) return;
    remSec = Math.max(0, (endAt - Date.now()) / 1000);
    if (remSec <= 0) finishPhase();
    else updateTimerUI();
  }, 250);

  // Canvas 60fps: ánh đèn ấm + hơi trà + 5 chế độ thời tiết
  const fxCanvas = $r('#pomoFxCanvas');
  const fxCtx = fxCanvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let particles = [];
  let steam = [];

  function resizeFx() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fxCanvas.width = Math.round(root.clientWidth * dpr);
    fxCanvas.height = Math.round(root.clientHeight * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    const w = root.clientWidth || 390;
    const h = root.clientHeight || 844;
    particles = [];
    const count = st.weather === 'rain' ? 70 : st.weather === 'snow' ? 42 : st.weather === 'leaf' ? 16 : st.weather === 'firefly' ? 24 : 0;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: st.weather === 'rain' ? -2.2 : (Math.random() - 0.5) * 0.8,
        vy: st.weather === 'rain' ? 11 + Math.random() * 6 : st.weather === 'snow' ? 0.7 + Math.random() * 1.1 : st.weather === 'leaf' ? 0.8 + Math.random() * 0.9 : (Math.random() - 0.5) * 0.4,
        sz: st.weather === 'rain' ? 12 + Math.random() * 10 : st.weather === 'snow' ? 1.8 + Math.random() * 2.5 : st.weather === 'leaf' ? 5 + Math.random() * 4 : 1.6 + Math.random() * 2.4,
        ph: Math.random() * Math.PI * 2,
      });
    }
    steam = Array.from({ length: 7 }, (_, i) => ({
      x: w * 0.145 + (Math.random() - 0.5) * 14,
      y: h * 0.48 - i * 10,
      r: 4 + Math.random() * 6,
      a: 0.14 + Math.random() * 0.14,
      ph: Math.random() * Math.PI * 2,
    }));
  }

  function drawFx(ts) {
    if (!activeRoot) return;
    const w = root.clientWidth || 390;
    const h = root.clientHeight || 844;
    fxCtx.clearRect(0, 0, w, h);

    if (!reduceMotion) {
      // Hơi ấm nhẹ từ đèn bàn & tách trà bên trái
      const pulse = 0.08 + Math.sin(ts * 0.0014) * 0.03;
      const lamp = fxCtx.createRadialGradient(w * 0.08, h * 0.36, 10, w * 0.16, h * 0.44, w * 0.55);
      lamp.addColorStop(0, `rgba(255, 224, 150, ${pulse})`);
      lamp.addColorStop(1, 'rgba(255, 224, 150, 0)');
      fxCtx.fillStyle = lamp;
      fxCtx.fillRect(0, 0, w, h);

      for (const s of steam) {
        s.y -= 0.24;
        s.x += Math.sin(ts * 0.002 + s.ph) * 0.18;
        if (s.y < h * 0.36) { s.y = h * 0.485; s.x = w * 0.145 + (Math.random() - 0.5) * 12; }
        const life = Math.max(0, 1 - (h * 0.485 - s.y) / (h * 0.13));
        fxCtx.fillStyle = `rgba(255,250,240,${(s.a * life).toFixed(3)})`;
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.r * (1.4 - life * 0.4), 0, Math.PI * 2);
        fxCtx.fill();
      }

      // 4 chế độ thời tiết
      if (st.weather === 'rain') {
        fxCtx.strokeStyle = 'rgba(215, 235, 255, 0.42)';
        fxCtx.lineWidth = 1.25;
        fxCtx.beginPath();
        for (const p of particles) {
          fxCtx.moveTo(p.x, p.y);
          fxCtx.lineTo(p.x + p.vx * 1.4, p.y + p.sz);
          p.x += p.vx; p.y += p.vy;
          if (p.y > h) { p.y = -20; p.x = Math.random() * (w + 60); }
        }
        fxCtx.stroke();
      } else if (st.weather === 'snow') {
        fxCtx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        for (const p of particles) {
          p.x += Math.sin(ts * 0.0015 + p.ph) * 0.55;
          p.y += p.vy;
          if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
          fxCtx.beginPath();
          fxCtx.arc(p.x, p.y, p.sz, 0, Math.PI * 2);
          fxCtx.fill();
        }
      } else if (st.weather === 'leaf') {
        for (const p of particles) {
          p.x += Math.sin(ts * 0.0018 + p.ph) * 0.9 - 0.25;
          p.y += p.vy;
          if (p.y > h + 15) { p.y = -15; p.x = Math.random() * w; }
          if (p.x < -15) p.x = w + 10;
          fxCtx.save();
          fxCtx.translate(p.x, p.y);
          fxCtx.rotate(ts * 0.001 + p.ph);
          fxCtx.fillStyle = p.ph > 3.1 ? 'rgba(234, 152, 72, 0.72)' : 'rgba(134, 189, 108, 0.72)';
          fxCtx.beginPath();
          fxCtx.ellipse(0, 0, p.sz, p.sz * 0.48, 0, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }
      } else if (st.weather === 'firefly') {
        for (const p of particles) {
          p.x += Math.cos(ts * 0.0007 + p.ph) * 0.35;
          p.y += Math.sin(ts * 0.0009 + p.ph) * 0.32;
          if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
          const glow = 0.25 + (Math.sin(ts * 0.003 + p.ph) + 1) * 0.32;
          fxCtx.fillStyle = `rgba(255, 232, 148, ${glow.toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.arc(p.x, p.y, p.sz, 0, Math.PI * 2);
          fxCtx.fill();
        }
      }
    }
    rafId = requestAnimationFrame(drawFx);
  }

  resizeFx();
  initParticles();
  rafId = requestAnimationFrame(drawFx);

  onResizeCb = () => {
    if (!activeRoot) return;
    resizeFx();
    const curOri = isLandscapeView() ? 'landscape' : 'portrait';
    if (curOri !== lastOri && !customBgUrl) applyScene(false);
  };
  window.addEventListener('resize', onResizeCb);
  window.addEventListener('orientationchange', onResizeCb);

  // Gắn sự kiện điều khiển
  $r('#pomoClose').onclick = () => {
    if (running && !confirm('Đồng hồ Pomodoro đang chạy. Bạn muốn dừng và thoát không?')) return;
    haptic(10);
    closePomodoro();
  };

  $r('#pomoAudioToggle').onclick = async () => {
    const a = getAudioState();
    if (a.playing) { await toggleAudio(); }
    else { await startTrack(st.track, st.volume); }
    haptic(8);
    updateMusicUI();
  };

  $r('#pomoNextTrack').onclick = async () => {
    const idx = POMO_TRACKS.findIndex((t) => t.id === st.track);
    st.track = POMO_TRACKS[(idx + 1) % POMO_TRACKS.length].id;
    await saveSt();
    await startTrack(st.track, st.volume);
    haptic(8);
    updateMusicUI();
  };

  $r('#pomoListBtn').onclick = () => {
    listOpen = !listOpen;
    if (listOpen) { volOpen = false; $r('#pomoVolPop').hidden = true; }
    $r('#pomoPlaylist').hidden = !listOpen;
    haptic(8);
  };
  $r('#pomoPlClose').onclick = () => { listOpen = false; $r('#pomoPlaylist').hidden = true; };
  root.querySelectorAll('[data-tid]').forEach((b) => {
    b.onclick = async () => {
      st.track = b.dataset.tid;
      await saveSt();
      await startTrack(st.track, st.volume);
      listOpen = false;
      $r('#pomoPlaylist').hidden = true;
      haptic(8);
      updateMusicUI();
    };
  });

  $r('#pomoVolBtn').onclick = () => {
    volOpen = !volOpen;
    if (volOpen) { listOpen = false; $r('#pomoPlaylist').hidden = true; }
    $r('#pomoVolPop').hidden = !volOpen;
  };
  $r('#pomoVolRange').oninput = (e) => {
    st.volume = +e.target.value;
    setVolume(st.volume);
    saveSt();
  };
  $r('#pomoRepBtn').onclick = () => {
    st.repeatOne = !st.repeatOne;
    setRepeatOne(st.repeatOne);
    $r('#pomoRepBtn').classList.toggle('active', st.repeatOne);
    $r('#pomoRepBtn').textContent = st.repeatOne ? '🔂 Lặp 1' : '🔁 Chuyển';
    saveSt();
    haptic(8);
  };

  $r('#pomoMp3In').onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    st.track = 'custom';
    const name = await loadCustomAudio(f, st.volume);
    toast('🎵 Đang phát: ' + name);
    updateMusicUI();
  };

  $r('#pomoVidIn').onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (customBgUrl) { try { URL.revokeObjectURL(customBgUrl); } catch {} }
    customBgUrl = URL.createObjectURL(f);
    const vid = $r('#pomoVid');
    const poster = $r('#pomoPoster');
    if (f.type.startsWith('video/')) {
      vid.src = customBgUrl;
      vid.hidden = false;
      poster.hidden = true;
      vid.play().catch(() => {});
      toast('🎬 Đã áp dụng video nền dọc của bạn ✓');
    } else {
      vid.hidden = true;
      poster.src = customBgUrl;
      poster.hidden = false;
      toast('🖼️ Đã đổi ảnh/GIF nền Pomodoro ✓');
    }
  };

  root.querySelectorAll('[data-pmode]').forEach((b) => {
    b.onclick = () => {
      mode = b.dataset.pmode;
      haptic(8);
      updateTimerUI();
    };
  });

  $r('#pomoTimeBtn').onclick = () => {
    if (mode !== 'pomodoro') return;
    presetOpen = !presetOpen;
    $r('#pomoPresets').hidden = !presetOpen;
    haptic(8);
  };

  root.querySelectorAll('[data-wmin]').forEach((b) => {
    b.onclick = () => {
      st.workMin = +b.dataset.wmin;
      phase = 'work';
      running = false;
      relWakeLock();
      totalSec = st.workMin * 60;
      remSec = totalSec;
      presetOpen = false;
      $r('#pomoPresets').hidden = true;
      saveSt();
      haptic(8);
      updateTimerUI();
    };
  });

  root.querySelectorAll('[data-bmin]').forEach((b) => {
    b.onclick = () => {
      st.breakMin = +b.dataset.bmin;
      if (phase === 'break') { running = false; relWakeLock(); totalSec = st.breakMin * 60; remSec = totalSec; }
      presetOpen = false;
      $r('#pomoPresets').hidden = true;
      saveSt();
      haptic(8);
      updateTimerUI();
    };
  });

  root.querySelectorAll('[data-adj]').forEach((b) => {
    b.onclick = () => {
      const deltaSec = +b.dataset.adj * 60;
      remSec = Math.max(60, Math.min(120 * 60, remSec + deltaSec));
      if (!running) {
        totalSec = remSec;
        if (phase === 'work') st.workMin = Math.round(totalSec / 60);
        else st.breakMin = Math.round(totalSec / 60);
        saveSt();
      } else {
        totalSec = Math.max(totalSec, remSec);
        endAt = Date.now() + remSec * 1000;
      }
      haptic(8);
      updateTimerUI();
    };
  });

  $r('#pomoPlay').onclick = async () => {
    running = !running;
    haptic(12);
    if (running) {
      endAt = Date.now() + remSec * 1000;
      reqWakeLock();
    } else {
      relWakeLock();
    }
    updateTimerUI();
  };

  $r('#pomoReset').onclick = () => {
    running = false;
    relWakeLock();
    totalSec = (phase === 'work' ? st.workMin : st.breakMin) * 60;
    remSec = totalSec;
    haptic(10);
    updateTimerUI();
  };

  $r('#pomoSkip').onclick = () => {
    running = false;
    relWakeLock();
    phase = phase === 'work' ? 'break' : 'work';
    totalSec = (phase === 'work' ? st.workMin : st.breakMin) * 60;
    remSec = totalSec;
    if (phase === 'break') { noteTab = 'vocab'; noteOpen = true; updateNoteUI(); }
    haptic(10);
    updateTimerUI();
  };

  $r('#pomoSceneBtn').onclick = () => {
    if (customBgUrl) { try { URL.revokeObjectURL(customBgUrl); } catch {} customBgUrl = ''; }
    const order = ['auto', 'day', 'night'];
    st.scene = order[(order.indexOf(st.scene || 'auto') + 1) % order.length];
    saveSt();
    haptic(8);
    applyScene(true);
  };

  root.querySelectorAll('[data-w]').forEach((b) => {
    b.onclick = () => {
      st.weather = b.dataset.w;
      root.querySelectorAll('[data-w]').forEach((x) => x.classList.toggle('active', x.dataset.w === st.weather));
      initParticles();
      saveSt();
      haptic(8);
    };
  });

  $r('#pomoNoteToggle').onclick = () => {
    noteOpen = !noteOpen;
    haptic(8);
    updateNoteUI();
  };

  root.querySelectorAll('[data-ntab]').forEach((b) => {
    b.onclick = () => { noteTab = b.dataset.ntab; haptic(8); updateNoteUI(); };
  });

  root.querySelectorAll('[data-nc]').forEach((b) => {
    b.onclick = () => { st.noteColor = b.dataset.nc; saveSt(); haptic(6); updateNoteUI(); };
  });

  applyScene(false);
  updateStatUI();
  updateMusicUI();
  updateNoteUI();
  updateTimerUI();
}
