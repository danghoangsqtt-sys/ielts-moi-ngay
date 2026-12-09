// Đọc to (Web Speech TTS), nhận giọng nói và ghi âm.
import { SAY_AS, DEFAULTS } from './balance.js';
import { toast } from './utils.js';

let voices = [];
let speechS = { ...DEFAULTS };
export function setSpeechSettings(s) { speechS = { ...DEFAULTS, ...(s || {}) }; }
export function loadVoices() { voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : []; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export function pickVoice() {
  const r = enRanked();
  return r[0] || voices.find((v) => (v.lang || '').startsWith('en')) || null;
}
export const sayable = (t) => SAY_AS.reduce((s, [re, r]) => s.replace(re, r), String(t));
export function sentences(text) { return (String(text).match(/[^.!?\n]+[.!?]*["”']?/g) || [text]).map((s) => s.trim()).filter(Boolean); }

// Xếp hạng giọng tiếng Anh: đúng chất giọng đã cài (Anh/Mỹ/Úc) + ưu tiên giọng tự nhiên, tránh giọng máy thô.
const FEMALE = /female|woman|girl|samantha|victoria|serena|kate|karen|moira|tessa|fiona|amelie|anna|zira|hazel|susan|linda|joanna|salli|kendra|aria|jenny|sonia|libby|natasha|clara|catherine|emma|amy|nicky|neerja|yuna/i;
const MALE = /male|\bman\b|boy|daniel|alex|fred|george|james|thomas|arthur|ryan|guy|david|mark|matthew|justin|liam|william|oliver|ethan|tom|aaron|eric|nathan|roger|brian/i;
function enRanked() {
  const want = (speechS.accent || 'en-GB').replace('_', '-');
  const en = voices.filter((v) => (v.lang || '').replace('_', '-').toLowerCase().startsWith('en'));
  const score = (v) => {
    const lang = (v.lang || '').replace('_', '-'); const n = (v.name || '').toLowerCase(); let s = 0;
    if (lang === want) s += 50; else if (lang.slice(0, 3) === want.slice(0, 3)) s += 24; else s += 4;
    if (/google/.test(n)) s += 14;
    if (/natural|neural|online|premium|enhanced|siri/.test(n)) s += 12;
    if (/microsoft/.test(n)) s += 7;
    if (/compact|espeak|pico|novelty|eloquence/.test(n)) s -= 12;
    if (v.localService === false) s += 3;
    return s;
  };
  return en.slice().sort((a, b) => score(b) - score(a));
}
function genderOf(v) { const n = v?.name || ''; return FEMALE.test(n) ? 'f' : MALE.test(n) ? 'm' : ''; }
function keyHash(s) { let h = 0; const t = String(s); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
// Giọng ổn định theo "key" (vd id nhân vật): mỗi người một giọng khác nhau khi máy có nhiều giọng; nếu chỉ 1 giọng thì đổi cao độ.
function voiceFor(key, gender) {
  const pool = enRanked();
  if (!pool.length) return { voice: null, pitch: gender === 'm' ? 0.8 : gender === 'f' ? 1.18 : 1 };
  let list = pool;
  if (gender) { const g = pool.filter((v) => genderOf(v) === gender); if (g.length) list = g; }
  const voice = list[keyHash(key) % list.length];
  const solo = pool.length < 2;
  const pitch = gender === 'm' ? 0.82 : gender === 'f' ? 1.18 : (solo ? 0.78 + (keyHash(key) % 5) * 0.12 : 1);
  return { voice, pitch };
}
function utter(part, v, rate, pitch) {
  const u = new SpeechSynthesisUtterance(part); u.lang = v?.lang || speechS.accent; if (v) u.voice = v; u.rate = rate || speechS.rate; if (pitch) u.pitch = pitch; return u;
}
export function speak(text, rate, opt) {
  if (!('speechSynthesis' in window)) { toast('Máy này không hỗ trợ đọc to'); return; }
  speechSynthesis.cancel();
  let v = pickVoice(), pitch = 0;
  if (opt) {
    const o = typeof opt === 'string' ? { key: opt } : opt;
    if (o.voice) v = o.voice;
    else if (o.key) { const r = voiceFor(o.key, o.gender); v = r.voice || v; pitch = r.pitch; }
    if (o.gender && !pitch) pitch = o.gender === 'm' ? 0.85 : 1.15;
  }
  for (const part of sentences(sayable(text))) speechSynthesis.speak(utter(part, v, rate, pitch));
}

// Đọc hội thoại: mỗi người một giọng riêng (theo giới tính nếu biết). lines = [{ who, text, g: 'f'|'m' }].
export function speakDialog(lines, rate) {
  if (!('speechSynthesis' in window)) { toast('Máy này không hỗ trợ đọc to'); return Promise.resolve(); }
  speechSynthesis.cancel();
  const who = [...new Set(lines.map((l) => l.who))];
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
export async function recorder() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new Error('Trình duyệt không hỗ trợ ghi âm');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mr = new MediaRecorder(stream); const chunks = [];
  mr.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
  mr.start();
  return {
    stop: () => new Promise((res) => {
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
export function beep(freq = 880, ms = 180) {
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
