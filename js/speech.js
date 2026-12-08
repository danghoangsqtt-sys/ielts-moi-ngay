// Đọc to (Web Speech TTS), nhận giọng nói và ghi âm.
import { SAY_AS, DEFAULTS } from './balance.js';
import { toast } from './utils.js';

let voices = [];
let speechS = { ...DEFAULTS };
export function setSpeechSettings(s) { speechS = { ...DEFAULTS, ...(s || {}) }; }
export function loadVoices() { voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : []; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export function pickVoice() {
  const want = speechS.accent;
  return voices.find((v) => v.lang === want) || voices.find((v) => v.lang.replace('_', '-').startsWith(want)) || voices.find((v) => v.lang.startsWith('en'));
}
export const sayable = (t) => SAY_AS.reduce((s, [re, r]) => s.replace(re, r), String(t));
export function sentences(text) { return (String(text).match(/[^.!?\n]+[.!?]*["”']?/g) || [text]).map((s) => s.trim()).filter(Boolean); }
export function speak(text, rate) {
  if (!('speechSynthesis' in window)) { toast('Máy này không hỗ trợ đọc to'); return; }
  speechSynthesis.cancel();
  const v = pickVoice();
  for (const part of sentences(sayable(text))) {
    const u = new SpeechSynthesisUtterance(part); u.lang = v?.lang || speechS.accent; if (v) u.voice = v; u.rate = rate || speechS.rate; speechSynthesis.speak(u);
  }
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
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mr = new MediaRecorder(stream); const chunks = [];
  mr.ondataavailable = (e) => chunks.push(e.data); mr.start();
  return { stop: () => new Promise((res) => { mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); res(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))); }; mr.stop(); }) };
}
export const SR_NOTE = SR ? 'Máy dùng tính năng nhận giọng nói của trình duyệt (cần mạng). Nó chỉ cho biết máy có nghe ra đúng từ không, không chấm chi tiết như giám khảo.'
  : 'Trình duyệt này không có nhận giọng nói, nên app sẽ ghi âm để bạn nghe lại và tự so với giọng mẫu.';
