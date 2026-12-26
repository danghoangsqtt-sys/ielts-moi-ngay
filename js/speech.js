// Đọc to (Neural HD /api/tts tự lưu offline + fallback Web Speech), nhận giọng nói và ghi âm.
import { SAY_AS, DEFAULTS, NEURAL_VOICES, DEFAULT_VOICE_BY_ACCENT } from './balance.js';
import { toast } from './utils.js';

const TTS_CACHE = 'ielts-tts-v1';
const TTS_MAX_CACHED = 250;
const NEURAL_COOLDOWN_MS = 60_000;

let voices = [];
let speechS = { ...DEFAULTS };
let player = null;
let activeUrl = '';
let speakSeq = 0;
let neuralDownUntil = 0;
let lastMode = 'neural';
const speechListeners = new Set();
let ttsACtx = null, ttsAnalyser = null, ttsData = null, ttsLevelTimer = 0;

/** Đăng ký lắng nghe trạng thái & biên độ giọng đọc mẫu (0..1) để đồng bộ nhân vật 3D. Trả hàm huỷ. */
export function onSpeechLevel(fn) {
  if (typeof fn !== 'function') return () => {};
  speechListeners.add(fn);
  return () => speechListeners.delete(fn);
}
function emitSpeechLevel(speaking, level = 0) {
  for (const fn of speechListeners) { try { fn({ speaking, level }); } catch {} }
}
function stopLevelMeter() {
  if (ttsLevelTimer) { clearInterval(ttsLevelTimer); ttsLevelTimer = 0; }
  emitSpeechLevel(false, 0);
}
function startAudioLevelMeter(audioEl) {
  stopLevelMeter();
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx && !ttsACtx) {
      ttsACtx = new Ctx();
      const src = ttsACtx.createMediaElementSource(audioEl);
      ttsAnalyser = ttsACtx.createAnalyser();
      ttsAnalyser.fftSize = 256;
      src.connect(ttsAnalyser);
      ttsAnalyser.connect(ttsACtx.destination);
      ttsData = new Uint8Array(ttsAnalyser.frequencyBinCount);
    }
    if (ttsACtx?.state === 'suspended') ttsACtx.resume().catch(() => {});
  } catch { ttsAnalyser = null; }
  let t = 0;
  ttsLevelTimer = setInterval(() => {
    t += 0.35;
    if (ttsAnalyser && ttsData) {
      ttsAnalyser.getByteTimeDomainData(ttsData);
      let sum = 0;
      for (let i = 0; i < ttsData.length; i++) { const v = (ttsData[i] - 128) / 128; sum += v * v; }
      const rms = Math.min(1, Math.sqrt(sum / ttsData.length) * 3.8);
      emitSpeechLevel(true, rms);
    } else {
      emitSpeechLevel(true, 0.32 + Math.abs(Math.sin(t)) * 0.45);
    }
  }, 45);
}
function startSyntheticLevelMeter() {
  stopLevelMeter();
  let t = 0;
  ttsLevelTimer = setInterval(() => {
    t += 0.42;
    emitSpeechLevel(true, 0.28 + Math.abs(Math.sin(t) * Math.cos(t * 0.6)) * 0.62);
  }, 50);
}

export function setSpeechSettings(s) { speechS = { ...DEFAULTS, ...(s || {}) }; }
export function loadVoices() { voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : []; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export function speechStatus() {
  const wantNeural = (speechS.ttsEngine || 'neural') !== 'device';
  return {
    engine: wantNeural && Date.now() >= neuralDownUntil ? 'neural' : 'device',
    lastMode,
    voice: resolveNeuralVoice(),
  };
}

export function resolveNeuralVoice(gender) {
  const accent = speechS.accent || 'en-GB';
  const pair = DEFAULT_VOICE_BY_ACCENT[accent] || DEFAULT_VOICE_BY_ACCENT['en-GB'];
  if (gender === 'm') return pair.m;
  if (gender === 'f') return pair.f;
  const sel = NEURAL_VOICES.find((v) => v.id === speechS.voice);
  if (sel && sel.accent === accent) return sel.id;
  return pair.f;
}

export function pickVoice() {
  const r = enRanked();
  return r[0] || voices.find((v) => (v.lang || '').startsWith('en')) || null;
}
export const sayable = (t) => SAY_AS.reduce((s, [re, r]) => s.replace(re, r), String(t));
export function sentences(text) { return (String(text).match(/[^.!?\n]+[.!?]*["”']?/g) || [text]).map((s) => s.trim()).filter(Boolean); }

// Xếp hạng giọng trên thiết bị (dùng làm fallback offline hoặc khi người dùng chọn giọng máy):
// ưu tiên đúng chất giọng Anh/Mỹ/Úc + giọng tự nhiên Google/Apple Enhanced/Microsoft Neural, tránh espeak/compact.
const FEMALE = /female|woman|girl|samantha|victoria|serena|kate|karen|moira|tessa|fiona|amelie|anna|zira|hazel|susan|linda|joanna|salli|kendra|aria|jenny|sonia|libby|natasha|clara|catherine|emma|amy|nicky|neerja|yuna/i;
const MALE = /male|\bman\b|boy|daniel|alex|fred|george|james|thomas|arthur|ryan|guy|david|mark|matthew|justin|liam|william|oliver|ethan|tom|aaron|eric|nathan|roger|brian/i;
function enRanked() {
  const want = (speechS.accent || 'en-GB').replace('_', '-');
  const en = voices.filter((v) => (v.lang || '').replace('_', '-').toLowerCase().startsWith('en'));
  const score = (v) => {
    const lang = (v.lang || '').replace('_', '-'); const n = (v.name || '').toLowerCase(); let s = 0;
    if (lang === want) s += 50; else if (lang.slice(0, 3) === want.slice(0, 3)) s += 24; else s += 4;
    if (/natural|neural|premium|enhanced|siri/.test(n)) s += 18;
    if (/google/.test(n)) s += 15;
    if (/serena|daniel|samantha|karen|kate|arthur|martha|oliver/.test(n)) s += 10;
    if (/microsoft/.test(n)) s += 7;
    if (/compact|espeak|pico|novelty|eloquence|albert|bad news|bells|boing|bubbles|trinoids|zarvox/.test(n)) s -= 24;
    if (v.localService === false) s += 3;
    return s;
  };
  return en.slice().sort((a, b) => score(b) - score(a));
}
function genderOf(v) { const n = v?.name || ''; return FEMALE.test(n) ? 'f' : MALE.test(n) ? 'm' : ''; }
function keyHash(s) { let h = 0; const t = String(s); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
function voiceFor(key, gender) {
  const pool = enRanked();
  if (!pool.length) return { voice: null, pitch: gender === 'm' ? 0.84 : gender === 'f' ? 1.14 : 1 };
  let list = pool;
  if (gender) { const g = pool.filter((v) => genderOf(v) === gender); if (g.length) list = g; }
  const voice = list[keyHash(key) % list.length];
  const solo = pool.length < 2;
  const pitch = gender === 'm' ? 0.85 : gender === 'f' ? 1.14 : (solo ? 0.82 + (keyHash(key) % 5) * 0.1 : 1);
  return { voice, pitch };
}

function getAudio() {
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
  }
  return player;
}

export function stopSpeech() {
  speakSeq++;
  stopLevelMeter();
  try { window.speechSynthesis?.cancel(); } catch { }
  if (player) {
    try { player.pause(); player.currentTime = 0; } catch { }
  }
  if (activeUrl) {
    try { URL.revokeObjectURL(activeUrl); } catch { }
    activeUrl = '';
  }
}

function neuralUrl(text, voice) {
  return `./api/tts?v=${encodeURIComponent(voice)}&t=${encodeURIComponent(text)}`;
}

async function fetchNeuralBlob(text, voice) {
  const clean = String(text || '').trim().slice(0, 420);
  if (!clean) return null;
  const url = neuralUrl(clean, voice);
  // 1. Ưu tiên Cache API trên máy (nghe offline 0ms sau lần đầu)
  let cache = null;
  if ('caches' in window) {
    try {
      cache = await caches.open(TTS_CACHE);
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        const ct = hit.headers.get('content-type') || '';
        if (ct.includes('audio')) return hit.blob();
      }
    } catch { cache = null; }
  }
  // 2. Nếu đang cooldown hoặc mất mạng thì không gọi server
  if (Date.now() < neuralDownUntil || navigator.onLine === false) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5500);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('audio')) {
      if (res.status === 404 || res.status === 501 || res.status === 503 || !ct.includes('audio')) {
        neuralDownUntil = Date.now() + NEURAL_COOLDOWN_MS;
      }
      return null;
    }
    if (cache) {
      try {
        await cache.put(url, res.clone());
        // Giữ bộ đệm gọn nhẹ (~250 câu/từ gần nhất)
        cache.keys().then((ks) => {
          if (ks.length > TTS_MAX_CACHED) {
            for (const old of ks.slice(0, ks.length - TTS_MAX_CACHED)) cache.delete(old);
          }
        }).catch(() => {});
      } catch { }
    }
    return res.blob();
  } catch {
    return null;
  }
}

function playBlob(blob, rate, seq) {
  return new Promise((resolve, reject) => {
    if (seq !== speakSeq) return resolve(false);
    const a = getAudio();
    if (activeUrl) { try { URL.revokeObjectURL(activeUrl); } catch { } activeUrl = ''; }
    const objUrl = URL.createObjectURL(blob);
    activeUrl = objUrl;
    a.src = objUrl;
    const r = Math.max(0.55, Math.min(1.4, Number(rate) || Number(speechS.rate) || 0.9));
    a.playbackRate = r;
    if ('preservesPitch' in a) a.preservesPitch = true;
    const cleanup = (ok) => {
      a.onended = null; a.onerror = null;
      stopLevelMeter();
      resolve(ok);
    };
    a.onended = () => cleanup(true);
    a.onerror = () => { stopLevelMeter(); reject(new Error('audio_play_error')); };
    if (speechListeners.size) startAudioLevelMeter(a);
    const p = a.play();
    if (p && typeof p.catch === 'function') p.catch((err) => { stopLevelMeter(); reject(err); });
  });
}

function utter(part, v, rate, pitch) {
  const u = new SpeechSynthesisUtterance(part);
  u.lang = v?.lang || speechS.accent;
  if (v) u.voice = v;
  u.rate = rate || speechS.rate;
  if (pitch) u.pitch = pitch;
  return u;
}

function speakWebSpeech(parts, rate, opt) {
  if (!('speechSynthesis' in window)) { toast('Máy này không hỗ trợ đọc to'); return Promise.resolve(); }
  speechSynthesis.cancel();
  lastMode = 'device';
  let v = pickVoice(), pitch = 0;
  if (opt) {
    const o = typeof opt === 'string' ? { key: opt } : opt;
    if (o.voice) v = o.voice;
    else if (o.key) { const r = voiceFor(o.key, o.gender); v = r.voice || v; pitch = r.pitch; }
    if (o.gender && !pitch) pitch = o.gender === 'm' ? 0.85 : 1.14;
  }
  return new Promise((res) => {
    let left = parts.length;
    if (!left) return res();
    if (speechListeners.size) startSyntheticLevelMeter();
    for (const part of parts) {
      const u = utter(part, v, rate, pitch);
      u.onend = u.onerror = () => { if (--left <= 0) { stopLevelMeter(); res(); } };
      speechSynthesis.speak(u);
    }
  });
}

// Tải trước âm thanh Neural HD vào Cache API (im lặng, không phát) để bấm nghe phát ngay 0ms
export async function prefetchSpeech(texts = [], gender) {
  if ((speechS.ttsEngine || 'neural') === 'device' || Date.now() < neuralDownUntil || navigator.onLine === false) return;
  const voice = resolveNeuralVoice(gender);
  const list = Array.isArray(texts) ? texts : [texts];
  for (const raw of list.slice(0, 3)) {
    const part = sentences(raw)[0];
    if (!part) continue;
    const blob = await fetchNeuralBlob(part, voice);
    if (!blob && Date.now() < neuralDownUntil) break;
  }
}

export async function speak(text, rate, opt) {
  stopSpeech();
  const seq = speakSeq;
  const neuralParts = sentences(text);
  const parts = sentences(sayable(text));
  if (!parts.length) return;
  const useNeural = (speechS.ttsEngine || 'neural') !== 'device';
  const o = typeof opt === 'string' ? { key: opt } : (opt || {});

  if (useNeural && !o.forceDevice) {
    const voice = o.neuralVoice || resolveNeuralVoice(o.gender);
    let okAll = true;
    for (let i = 0; i < neuralParts.length; i++) {
      if (seq !== speakSeq) return;
      const blob = await fetchNeuralBlob(neuralParts[i], voice);
      if (seq !== speakSeq) return;
      if (!blob) {
        okAll = false;
        // Fallback ngay sang giọng máy cho các phần còn lại để người học không bị câm
        await speakWebSpeech(parts.slice(i), rate, opt);
        return;
      }
      try {
        lastMode = 'neural';
        await playBlob(blob, rate, seq);
      } catch {
        okAll = false;
        await speakWebSpeech(parts.slice(i), rate, opt);
        return;
      }
    }
    if (okAll) return;
  }
  await speakWebSpeech(parts, rate, opt);
}

// Đọc hội thoại: mỗi người một giọng riêng (Neural cặp Nam/Nữ chuẩn IELTS, tự fallback sang giọng máy).
export async function speakDialog(lines, rate) {
  stopSpeech();
  const seq = speakSeq;
  const useNeural = (speechS.ttsEngine || 'neural') !== 'device';
  const who = [...new Set(lines.map((l) => l.who))];

  if (useNeural) {
    const gMap = {};
    who.forEach((w, i) => {
      const explicit = (lines.find((l) => l.who === w) || {}).g;
      gMap[w] = explicit || (i % 2 === 0 ? 'f' : 'm');
    });
    let usedNeural = false;
    for (let li = 0; li < lines.length; li++) {
      if (seq !== speakSeq) return;
      const l = lines[li];
      const voice = resolveNeuralVoice(gMap[l.who]);
      const parts = sentences(l.text);
      for (const part of parts) {
        if (seq !== speakSeq) return;
        const blob = await fetchNeuralBlob(part, voice);
        if (seq !== speakSeq) return;
        if (!blob) {
          if (!usedNeural) break;
          await speakWebSpeech([part], rate, { key: l.who, gender: gMap[l.who] });
          continue;
        }
        try {
          usedNeural = true;
          lastMode = 'neural';
          await playBlob(blob, rate, seq);
        } catch {
          await speakWebSpeech([part], rate, { key: l.who, gender: gMap[l.who] });
        }
      }
      if (!usedNeural && li === 0) break;
    }
    if (usedNeural) return;
  }

  if (!('speechSynthesis' in window)) { toast('Máy này không hỗ trợ đọc to'); return; }
  speechSynthesis.cancel();
  const vmap = {}; who.forEach((w, i) => { const g = (lines.find((l) => l.who === w) || {}).g; vmap[w] = voiceFor(w + '#' + i, g); });
  return new Promise((res) => {
    let left = 0;
    lines.forEach((l) => {
      const vp = vmap[l.who] || { voice: pickVoice(), pitch: 0 };
      for (const part of sentences(sayable(l.text))) {
        const u = utter(part, vp.voice, rate, vp.pitch);
        left++; u.onend = u.onerror = () => { if (--left <= 0) res(); };
        speechSynthesis.speak(u);
      }
    });
    if (!left) res();
  });
}

export const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export function recognize({ continuous = false, onText } = {}) {
  const r = new SR(); r.lang = speechS.accent; r.continuous = continuous; r.interimResults = continuous; r.maxAlternatives = 5;
  let finalText = ''; let alts = []; let settled = false; let resolve;
  const done = new Promise((res) => { resolve = res; });
  r.onresult = (e) => {
    if (!continuous) { alts = [...e.results[0]].map((a) => a.transcript); return; }
    let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) finalText += t + ' '; else interim += t; }
    onText?.(finalText + interim);
  };
  r.onerror = (e) => { if (!settled) { settled = true; resolve({ error: e.error, alts, text: finalText }); } };
  r.onend = () => { if (!settled) { settled = true; resolve({ alts, text: finalText }); } };
  r.start();
  return { stop: () => r.stop(), done };
}
export async function recorder(opts = {}) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new Error('Trình duyệt không hỗ trợ ghi âm');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mr = new MediaRecorder(stream); const chunks = [];
  let micCtx = null, micTimer = 0;
  if (typeof opts.onLevel === 'function') {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        micCtx = new Ctx();
        const an = micCtx.createAnalyser(); an.fftSize = 256;
        micCtx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        micTimer = setInterval(() => {
          an.getByteTimeDomainData(buf);
          let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
          opts.onLevel(Math.min(1, Math.sqrt(s / buf.length) * 4.2));
        }, 55);
      }
    } catch {}
  }
  mr.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
  mr.start();
  return {
    stop: () => new Promise((res) => {
      if (micTimer) { clearInterval(micTimer); micTimer = 0; }
      if (typeof opts.onLevel === 'function') opts.onLevel(0);
      if (micCtx) { try { micCtx.close().catch(() => {}); } catch {} micCtx = null; }
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const fr = new FileReader();
        fr.onloadend = () => res({ url, dataUrl: typeof fr.result === 'string' && fr.result.length < 1_500_000 ? fr.result : '' });
        fr.onerror = () => res({ url, dataUrl: '' });
        fr.readAsDataURL(blob);
      };
      mr.stop();
    }),
  };
}

/**
 * Micro kép: ghi âm (MediaRecorder + sóng âm) SONG SONG chuyển chữ (SpeechRecognition) + thu độ tin cậy từng cụm.
 * Tự động fallback an toàn nếu máy không có SR hoặc bị lỗi mạng/thiết bị.
 */
export async function dualCapture({ onText, onLevel, onLowConf } = {}) {
  let rec = null;
  let sr = null;
  let stopped = false;
  let finalText = '';
  let liveText = '';
  const altsSet = new Set();
  const lowConf = [];

  try { rec = await recorder({ onLevel }); } catch { rec = null; }

  const startSR = () => {
    if (!SR || stopped) return;
    try {
      const r = new SR();
      r.lang = speechS.accent || 'en-GB';
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 5;
      let segFinal = '';
      r.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          const top = res[0];
          const t = (top?.transcript || '').trim();
          if (res.isFinal) {
            segFinal += (segFinal ? ' ' : '') + t;
            for (let k = 0; k < Math.min(5, res.length); k++) {
              const a = (res[k]?.transcript || '').trim();
              if (a) altsSet.add((finalText ? finalText + ' ' : '') + a);
            }
            if (typeof top?.confidence === 'number' && top.confidence > 0 && top.confidence < 0.74 && t) {
              const item = { text: t, conf: top.confidence };
              lowConf.push(item);
              onLowConf?.(item);
            }
          } else interim += (interim ? ' ' : '') + t;
        }
        liveText = [finalText, segFinal, interim].filter(Boolean).join(' ').trim();
        onText?.(liveText);
      };
      r.onerror = () => {};
      r.onend = () => {
        if (segFinal) finalText = [finalText, segFinal].filter(Boolean).join(' ').trim();
        if (!stopped && sr === r) setTimeout(startSR, 120);
      };
      sr = r;
      r.start();
    } catch { sr = null; }
  };
  startSR();

  if (!rec && !sr) throw new Error('Không mở được micro trên thiết bị này');

  return {
    hasAudio: !!rec,
    hasSR: !!sr,
    stop: async () => {
      stopped = true;
      try { sr?.stop(); } catch {}
      const audio = rec ? await rec.stop().catch(() => ({ url: '', dataUrl: '' })) : { url: '', dataUrl: '' };
      const text = (liveText || finalText).trim();
      const alts = [...altsSet];
      if (text && !alts.includes(text)) alts.unshift(text);
      return { url: audio.url || '', dataUrl: audio.dataUrl || '', text, alts, lowConf };
    },
  };
}
export function beep(freq = 880, ms = 180) {
  if (speechS.sfx === false) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq; g.gain.value = 0.08;
    o.connect(g); g.connect(ctx.destination); o.start();
    setTimeout(() => { o.stop(); ctx.close().catch(() => {}); }, ms);
  } catch {}
}
export const SR_NOTE = SR ? 'Máy dùng tính năng nhận giọng nói của trình duyệt (cần mạng). Nó chỉ cho biết máy có nghe ra đúng từ không, không chấm chi tiết như giám khảo.'
  : 'Trình duyệt này không có nhận giọng nói, nên app sẽ ghi âm để bạn nghe lại và tự so với giọng mẫu.';
