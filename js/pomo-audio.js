// Bộ tổng hợp âm thanh Lofi & thiên nhiên 100% offline bằng Web Audio API (0 KB) + phát MP3 cá nhân (Phase 18 · v1.64.0).

export const POMO_TRACKS = [
  { id: 'lofi', icon: '🎹', name: 'Lofi Piano êm' },
  { id: 'rain', icon: '🌧️', name: 'Mưa ngoài cửa sổ' },
  { id: 'fire', icon: '🔥', name: 'Lửa trại ấm' },
  { id: 'brown', icon: '🌊', name: 'Tiếng ồn nâu' },
];

// Hợp âm Lofi ấm (Cmaj7 -> Am7 -> Fmaj7 -> G7 -> Dm9 -> Em7)
const LOFI_CHORDS = [
  [261.63, 329.63, 392.00, 493.88],
  [220.00, 261.63, 329.63, 392.00],
  [174.61, 220.00, 261.63, 329.63],
  [196.00, 246.94, 293.66, 349.23],
  [146.83, 220.00, 261.63, 329.63],
  [164.81, 246.94, 293.66, 392.00],
];

let ctx = null;
let masterGain = null;
let noiseNode = null;
let crackleTimer = null;
let chordTimer = null;
let chordIdx = 0;
let customAudio = null;
let customUrl = '';
let customName = '';
let activeTrack = 'lofi';
let playing = false;
let baseVolume = 0.45;
let ducked = false;

function ensureCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx || ctx.state === 'closed') {
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = effectiveGain();
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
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
  if (customAudio) {
    customAudio.volume = g;
  }
}

function stopSynthNodes() {
  if (chordTimer) { clearInterval(chordTimer); chordTimer = null; }
  if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
  if (noiseNode) {
    try { noiseNode.stop(); } catch {}
    try { noiseNode.disconnect(); } catch {}
    noiseNode = null;
  }
}

function createNoiseBuffer(ac, type = 'pink') {
  const len = ac.sampleRate * 3;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const out = buf.getChannelData(0);
  if (type === 'brown') {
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

function playLofiChord(ac) {
  if (!playing || !masterGain || ac.state !== 'running') return;
  const chord = LOFI_CHORDS[chordIdx % LOFI_CHORDS.length];
  chordIdx++;
  const now = ac.currentTime;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1100;
  lp.connect(masterGain);

  chord.forEach((freq, i) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq * (i === 0 ? 0.5 : 1);
    osc.detune.value = (i - 1.5) * 4;
    const t0 = now + i * 0.06;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(i === 0 ? 0.095 : 0.055, t0 + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 3.4);
    osc.connect(g);
    g.connect(lp);
    osc.start(t0);
    osc.stop(t0 + 3.55);
  });
}

function startAmbientNoise(ac, kind) {
  const src = ac.createBufferSource();
  src.buffer = createNoiseBuffer(ac, kind === 'rain' ? 'pink' : 'brown');
  src.loop = true;

  const flt = ac.createBiquadFilter();
  const g = ac.createGain();
  if (kind === 'rain') {
    flt.type = 'bandpass';
    flt.frequency.value = 950;
    flt.Q.value = 0.55;
    g.gain.value = 0.34;
  } else if (kind === 'fire') {
    flt.type = 'lowpass';
    flt.frequency.value = 340;
    g.gain.value = 0.38;
  } else if (kind === 'lofi') {
    flt.type = 'bandpass';
    flt.frequency.value = 1800;
    flt.Q.value = 0.9;
    g.gain.value = 0.035; // tiếng vinyl cực nhẹ
  } else {
    flt.type = 'lowpass';
    flt.frequency.value = 260;
    g.gain.value = 0.42;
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
      o.connect(cg);
      cg.connect(masterGain);
      o.start(t);
      o.stop(t + 0.03);
    }, 260);
  }
}

export function getAudioState() {
  return { track: activeTrack, playing, volume: baseVolume, customName };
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
  activeTrack = trackId || 'lofi';
  baseVolume = Math.max(0, Math.min(1, Number(volume) ?? baseVolume));
  stopSynthNodes();
  if (customAudio) {
    try { customAudio.pause(); } catch {}
  }

  if (activeTrack === 'custom' && customAudio) {
    playing = true;
    applyGain();
    try { await customAudio.play(); } catch {}
    return;
  }

  const ac = ensureCtx();
  if (!ac) return;
  playing = true;
  applyGain();
  if (activeTrack === 'lofi') {
    startAmbientNoise(ac, 'lofi');
    playLofiChord(ac);
    chordTimer = setInterval(() => playLofiChord(ac), 3600);
  } else {
    startAmbientNoise(ac, activeTrack);
  }
}

export function pauseAudio() {
  playing = false;
  stopSynthNodes();
  if (customAudio) {
    try { customAudio.pause(); } catch {}
  }
}

export async function toggleAudio() {
  if (playing) { pauseAudio(); return false; }
  await startTrack(activeTrack, baseVolume);
  return true;
}

export async function loadCustomAudio(file, volume = baseVolume) {
  if (!file) return '';
  if (customUrl) {
    try { URL.revokeObjectURL(customUrl); } catch {}
    customUrl = '';
  }
  if (customAudio) {
    try { customAudio.pause(); } catch {}
  }
  customUrl = URL.createObjectURL(file);
  customName = String(file.name || 'Nhạc cá nhân').replace(/\.[^.]+$/, '').slice(0, 26);
  customAudio = new Audio(customUrl);
  customAudio.loop = true;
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
      o.type = 'sine';
      o.frequency.value = freq;
      const t0 = now + i * 0.16;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.9);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t0);
      o.stop(t0 + 0.95);
    });
  } catch {}
}

export function stopAllAudio() {
  pauseAudio();
  if (customAudio) {
    try { customAudio.pause(); customAudio.src = ''; } catch {}
    customAudio = null;
  }
  if (customUrl) {
    try { URL.revokeObjectURL(customUrl); } catch {}
    customUrl = '';
  }
  customName = '';
  if (ctx && ctx.state !== 'closed') {
    ctx.close().catch(() => {});
  }
  ctx = null;
  masterGain = null;
}
