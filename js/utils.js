// Tiện ích thuần: DOM, ngày giờ, chuỗi, thông báo toast, tải tệp.
export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const DAY = 864e5;
export const pad = (n) => String(n).padStart(2, '0');
export const dstr = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const parseDay = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const norm = (s) => String(s ?? '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
export const fb = (b) => (+b).toFixed(1);
export const wordsOf = (t) => (t || '').match(/[A-Za-z][A-Za-z'’-]*/g) || [];
export function seededShuffle(arr, seed) {
  let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const r = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const toastQ = [];
let toastBusy = false;
function toastNext() {
  const t = $('#toast'); const x = toastQ.shift();
  if (!x || !t) { toastBusy = false; return; }
  toastBusy = true; t.textContent = x[0]; t.classList.add('show');
  setTimeout(() => { t.classList.remove('show'); setTimeout(toastNext, 220); }, toastQ.length ? Math.min(x[1], 1800) : x[1]);
}
export function toast(msg, ms = 2200) {
  toastQ.push([msg, ms]);
  if (toastQ.length > 4) toastQ.splice(0, toastQ.length - 4);
  if (!toastBusy) toastNext();
}

export function download(name, content, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export const pic = (img, cls = 'pic') => !img ? '' : /[/.]/.test(img) ? `<img class="${cls}" src="${esc(img)}" alt="" loading="lazy">` : `<span class="${cls}" aria-hidden="true">${esc(img)}</span>`;
export const spk = (text) => `<button class="spk" data-say="${esc(text)}" aria-label="Nghe"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>`;

let hapticOn = true;
export function setHapticEnabled(on) { hapticOn = on !== false; }
export function haptic(ms = 12) {
  if (!hapticOn) return;
  try { navigator.vibrate?.(ms); } catch {}
}
