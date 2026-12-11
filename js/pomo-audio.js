// Trình phát nhạc Pomodoro: 10 bản Lofi/Piano/Mưa CC0 (3–6 phút, tự lưu đệm offline) + 4 âm thanh tập trung Web Audio 0 KB (Mưa, Tiếng ồn trắng, Lửa trại, Tiếng ồn nâu) + MP3 cá nhân (v1.64.2).

export const POMO_TRACKS = [
  { id: '01-morning-piano', kind: 'mp3', icon: '🎹', name: 'Phím Đàn Buổi Sáng', dur: '5:02', url: './assets/audio/pomo/01-morning-piano.mp3' },
  { id: '02-after-school-rain', kind: 'mp3', icon: '🌧️', name: 'Cơn Mưa Sau Giờ Học', dur: '3:11', url: './assets/audio/pomo/02-after-school-rain.mp3' },
  { id: '03-coffee-notebook', kind: 'mp3', icon: '☕', name: 'Vở Ghi Chép & Cà Phê', dur: '4:17', url: './assets/audio/pomo/03-coffee-notebook.mp3' },
  { id: '04-quiet-library', kind: 'mp3', icon: '📚', name: 'Góc Thư Viện Yên Tĩnh', dur: '5:55', url: './assets/audio/pomo/04-quiet-library.mp3' },
  { id: '05-lantern-rain', kind: 'mp3', icon: '🏮', name: 'Đèn Lồng & Mưa Đêm', dur: '5:26', url: './assets/audio/pomo/05-lantern-rain.mp3' },
  { id: '06-teacup-fog', kind: 'mp3', icon: '🍵', name: 'Tách Trà Sương Sớm', dur: '4:33', url: './assets/audio/pomo/06-teacup-fog.mp3' },
  { id: '07-warm-fireplace', kind: 'mp3', icon: '🔥', name: 'Bên Lò Sưởi Ấm', dur: '3:04', url: './assets/audio/pomo/07-warm-fireplace.mp3' },
  { id: '08-soft-clouds', kind: 'mp3', icon: '☁️', name: 'Những Giờ Trôi Nhẹ', dur: '3:43', url: './assets/audio/pomo/08-soft-clouds.mp3' },
  { id: '09-midnight-desk', kind: 'mp3', icon: '🌙', name: 'Ánh Đèn Bàn Đêm Khuya', dur: '4:26', url: './assets/audio/pomo/09-midnight-desk.mp3' },
  { id: '10-autumn-window', kind: 'mp3', icon: '🍂', name: 'Mùa Thu Ngoài Cửa Sổ', dur: '3:12', url: './assets/audio/pomo/10-autumn-window.mp3' },
  // 4 kênh âm thanh tập trung thuần offline 0 KB (Web Audio API)
  { id: 'rain', kind: 'synth', icon: '🌧️', name: 'Tiếng Mưa Thuần', dur: '∞' },
  { id: 'white', kind: 'synth', icon: '⚪', name: 'Tiếng Ồn Trắng Dịu', dur: '∞' },
  { id: 'fire', kind: 'synth', icon: '🔥', name: 'Tiếng Lửa Trại Thuần', dur: '∞' },
  { id: 'brown', kind: 'synth', icon: '🌊', name: 'Tiếng Ồn Nâu Sâu', dur: '∞' },
];

const POMO_AUDIO_CACHE = 'ielts-pomo-audio-v1';

let ctx = null;
let masterGain = null;
let noiseNode = null;
let crackleTimer = null;
let mediaAudio = null;
let mediaBlobUrl = '';
let customUrl = '';
let customName = '';
let activeTrack = '01-morning-piano';
let playing = false;
let repeatOne = false;
let baseVolume = 0.45;
let ducked = false;
let onChangeCb = null;

export function setAudioChangeHandler(fn) { onChangeCb = fn || null; }
export function setRepeatOne(v) { repeatOne = !!v; if (mediaAudio) mediaAudio.loop = repeatOne || activeTrack === 'custom'; }

function ensureCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx || ctx.state === 'closed') {
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = effectiveGain();
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function effectiveGain() {
  return Math.max(0, Math.min(1, baseVolume * (ducked ? 0.18 : 1)));
}

function applyGain() {
  const g = effectiveGain();
  if (masterGain && ctx && ctx.state !== 'closed') {
    try { masterGain.gain.setTargetAtTime(g, ctx.currentTime, 0.08); } catch { masterGain.gain.value = g; }
  }
  if (mediaAudio) mediaAudio.volume = g;
}

function stopSynthNodes() {
  if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
  if (noiseNode) {
    try { noiseNode.stop(); } catch {}
    try { noiseNode.disconnect(); } catch {}
    noiseNode = null;
  }
}

function stopMediaAudio() {
  if (mediaAudio) {
    try { mediaAudio.pause(); mediaAudio.onended = null; mediaAudio.onerror = null; } catch {}
  }
  if (mediaBlobUrl) {
    try { URL.revokeObjectURL(mediaBlobUrl); } catch {}
    mediaBlobUrl = '';
  }
}

function createNoiseBuffer(ac, type = 'pink') {
  const len = ac.sampleRate * 3;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const out = buf.getChannelData(0);
  if (type === 'white') {
    for (let i = 0; i < len; i++) out[i] = (Math.random() * 2 - 1) * 0.22;
  } else if (type === 'brown') {
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      out[i] = last * 3.2;
    }
  } else {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
      b6 = w * 0.115926;
    }
  }
  return buf;
}

function startAmbientNoise(ac, kind) {
  const src = ac.createBufferSource();
  const nType = kind === 'white' ? 'white' : kind === 'rain' ? 'pink' : 'brown';
  src.buffer = createNoiseBuffer(ac, nType);
  src.loop = true;

  const flt = ac.createBiquadFilter();
  const g = ac.createGain();
  if (kind === 'rain') {
    flt.type = 'bandpass'; flt.frequency.value = 950; flt.Q.value = 0.55; g.gain.value = 0.36;
  } else if (kind === 'white') {
    flt.type = 'lowpass'; flt.frequency.value = 2600; g.gain.value = 0.30; // tiếng ồn trắng lọc dịu, không gắt tai
  } else if (kind === 'fire') {
    flt.type = 'lowpass'; flt.frequency.value = 340; g.gain.value = 0.38;
  } else {
    flt.type = 'lowpass'; flt.frequency.value = 260; g.gain.value = 0.42;
  }

  src.connect(flt);
  flt.connect(g);
  g.connect(masterGain);
  src.start();
  noiseNode = src;

  if (kind === 'fire') {
    crackleTimer = setInterval(() => {
      if (!playing || !ctx || ctx.state !== 'running') return;
      if (Math.random() > 0.45) return;
      const o = ctx.createOscillator();
      const cg = ctx.createGain();
      o.type = 'square';
      o.frequency.value = 1600 + Math.random() * 2400;
      const t = ctx.currentTime;
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.linearRampToValueAtTime(0.025 + Math.random() * 0.02, t + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
      o.connect(cg); cg.connect(masterGain);
      o.start(t); o.stop(t + 0.03);
    }, 260);
  }
}

async function resolveCachedMp3(url) {
  if (!('caches' in window)) return url;
  try {
    const cache = await caches.open(POMO_AUDIO_CACHE);
    const abs = new URL(url, location.href).href;
    const hit = await cache.match(abs);
    if (hit && hit.ok) {
      mediaBlobUrl = URL.createObjectURL(await hit.blob());
      return mediaBlobUrl;
    }
    // Nền tự lưu đệm sau khi phát để lần sau nghe offline 100%
    fetch(abs).then((res) => { if (res.ok) cache.put(abs, res.clone()); }).catch(() => {});
  } catch {}
  return url;
}

export function getAudioState() {
  return { track: activeTrack, playing, volume: baseVolume, customName, repeatOne };
}

export function setVolume(v) {
  baseVolume = Math.max(0, Math.min(1, Number(v) || 0));
  applyGain();
}

export function duckAudio(on) {
  ducked = !!on;
  applyGain();
}

export async function startTrack(trackId = activeTrack, volume = baseVolume) {
  const found = POMO_TRACKS.find((t) => t.id === trackId);
  activeTrack = (trackId === 'custom' && customUrl) ? 'custom' : (found ? found.id : POMO_TRACKS[0].id);
  baseVolume = Math.max(0, Math.min(1, Number(volume) ?? baseVolume));
  stopSynthNodes();
  stopMediaAudio();

  if (activeTrack === 'custom' && customUrl) {
    mediaAudio ||= new Audio();
    mediaAudio.src = customUrl;
    mediaAudio.loop = true;
    playing = true;
    applyGain();
    try { await mediaAudio.play(); } catch {}
    onChangeCb?.();
    return;
  }

  const tr = POMO_TRACKS.find((t) => t.id === activeTrack) || POMO_TRACKS[0];
  if (tr.kind === 'mp3') {
    mediaAudio ||= new Audio();
    mediaAudio.preload = 'auto';
    mediaAudio.loop = repeatOne;
    const playSrc = await resolveCachedMp3(tr.url);
    mediaAudio.src = playSrc;
    playing = true;
    applyGain();
    mediaAudio.onended = () => {
      if (!playing || repeatOne) return;
      const mp3s = POMO_TRACKS.filter((x) => x.kind === 'mp3');
      const idx = mp3s.findIndex((x) => x.id === activeTrack);
      const next = mp3s[(idx + 1) % mp3s.length];
      startTrack(next.id, baseVolume);
    };
    mediaAudio.onerror = () => {
      // Nếu đang mất mạng và bài chưa lưu đệm -> tự chuyển sang Tiếng Mưa thuần offline 0 KB
      if (!playing) return;
      startTrack('rain', baseVolume);
    };
    try { await mediaAudio.play(); } catch {}
    onChangeCb?.();
    return;
  }

  // Kênh âm thanh tập trung thuần Web Audio 0 KB
  const ac = ensureCtx();
  if (!ac) return;
  playing = true;
  applyGain();
  startAmbientNoise(ac, tr.id);
  onChangeCb?.();
}

export function pauseAudio() {
  playing = false;
  stopSynthNodes();
  if (mediaAudio) { try { mediaAudio.pause(); } catch {} }
  onChangeCb?.();
}

export async function toggleAudio() {
  if (playing) { pauseAudio(); return false; }
  await startTrack(activeTrack, baseVolume);
  return true;
}

export async function loadCustomAudio(file, volume = baseVolume) {
  if (!file) return '';
  if (customUrl) { try { URL.revokeObjectURL(customUrl); } catch {} customUrl = ''; }
  customUrl = URL.createObjectURL(file);
  customName = String(file.name || 'Nhạc cá nhân').replace(/\.[^.]+$/, '').slice(0, 26);
  await startTrack('custom', volume);
  return customName;
}

export function playChime(sfxEnabled = true) {
  if (!sfxEnabled) return;
  try {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      const t0 = now + i * 0.16;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.9);
      o.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + 0.95);
    });
  } catch {}
}

export function stopAllAudio() {
  playing = false;
  onChangeCb = null;
  stopSynthNodes();
  stopMediaAudio();
  if (mediaAudio) { try { mediaAudio.src = ''; } catch {} mediaAudio = null; }
  if (customUrl) { try { URL.revokeObjectURL(customUrl); } catch {} customUrl = ''; }
  customName = '';
  if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
  ctx = null;
  masterGain = null;
}
