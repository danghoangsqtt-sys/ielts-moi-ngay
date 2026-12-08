// IELTS Mỗi Ngày — PWA học IELTS, dữ liệu lưu trên máy (IndexedDB).
// Không có máy chủ, không tài khoản. Sao lưu bằng nút "Xuất dữ liệu".

/* ---------------- Tiện ích ---------------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const APP_VERSION = '1.10.0'; // tăng cùng VERSION trong sw.js
const DAY = 864e5;
const pad = (n) => String(n).padStart(2, '0');
const dstr = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = (s) => String(s ?? '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const TYPE_LABEL = { vocab: 'Từ vựng', colloc: 'Collocation', grammar: 'Ngữ pháp' };
const TYPE_COLOR = { vocab: 'blue', colloc: 'purple', grammar: 'yellow' };
const toastQ = [];
function toast(msg, ms = 2200) { toastQ.push([msg, ms]); if (toastQ.length > 4) toastQ.splice(0, toastQ.length - 4); if (!toast.busy) toastNext(); }
function toastNext() { const t = $('#toast'); const x = toastQ.shift(); if (!x) { toast.busy = false; return; } toast.busy = true; t.textContent = x[0]; t.classList.add('show'); setTimeout(() => { t.classList.remove('show'); setTimeout(toastNext, 220); }, toastQ.length ? Math.min(x[1], 1800) : x[1]); }

/* ---------------- Cơ sở dữ liệu ---------------- */
let dbp;
function db() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('ielts-app', 1);
    r.onupgradeneeded = () => { const d = r.result; for (const s of ['cards', 'texts', 'meta']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); let out; const r = fn(t.objectStore(store));
    if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  });
}
const all = (s) => tx(s, 'readonly', (st) => st.getAll());
const get = (s, id) => tx(s, 'readonly', (st) => st.get(id));
const put = (s, v) => tx(s, 'readwrite', (st) => st.put(v));
const putMany = (s, arr) => tx(s, 'readwrite', (st) => { arr.forEach((v) => st.put(v)); });
const delMany = (s, ids) => tx(s, 'readwrite', (st) => { ids.forEach((id) => st.delete(id)); });
const clearStore = (s) => tx(s, 'readwrite', (st) => st.clear());
const getMeta = async (id, def) => { const v = await get('meta', id); return v ? v.value : def; };
const setMeta = (id, value) => put('meta', { id, value });
// Đọc-sửa-ghi một khoá meta trong CÙNG một transaction: hai thao tác chạy song song không ghi đè nhau.
// fn nhận giá trị hiện tại (hoặc def), sửa tại chỗ hoặc trả giá trị mới; phải chạy đồng bộ.
async function updateMeta(id, fn, def) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('meta', 'readwrite'); const st = t.objectStore('meta'); let out;
    const r = st.get(id);
    r.onsuccess = () => {
      const cur = r.result ? r.result.value : (def && typeof def === 'object' ? structuredClone(def) : def);
      const nv = fn(cur); out = nv === undefined ? cur : nv; st.put({ id, value: out });
    };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('updateMeta bị huỷ'));
  });
}

const DEFAULTS = { newPerDay: 40, remindTime: '20:00', remindTimes: ['08:00', '13:00', '20:00'], rate: 0.9, accent: 'en-GB', autoOpen: true };
async function settings() { return { ...DEFAULTS, ...(await getMeta('settings', {})) }; }
const remindTimesOf = (s = S) => Array.isArray(s.remindTimes) && s.remindTimes.length === 3 ? s.remindTimes : ['08:00', '13:00', s.remindTime || '20:00'];

/* ---------------- Nhật ký học & chuỗi ngày ---------------- */
async function bump(kind, n = 1, max = false) {
  await logAdd(kind, n, max);
  await checkQuests();
}
function streak(log) {
  const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  let t = Date.now(); if (!active(dstr(t))) t -= DAY;
  let n = 0; while (active(dstr(t))) { n++; t -= DAY; }
  return n;
}

/* ---------------- Ôn tập ngắt quãng ---------------- */
// Thẻ mới và thẻ vừa quên phải qua 2 lần nhắc lại ngay trong buổi (sau ~1 và ~10 phút),
// rồi mới giãn dần theo bậc: 1 → 3 → 7 → 14 → 30 → 60 → 120 → 240 ngày.
// grade: 0 Quên, 1 Khó, 2 Được, 3 Dễ
const LADDER = [1, 3, 7, 14, 30, 60, 120, 240];
const STEPS = [1, 10]; // phút
function rungOf(c) {
  if (c.rung != null) return c.rung;
  if (!c.seen || !c.interval) return -1;
  const i = LADDER.findIndex((d) => d >= c.interval); return i < 0 ? LADDER.length - 1 : i;
}
function schedule(c, g, now = Date.now()) {
  c = { ...c }; const MIN = 60e3; c.rung = rungOf(c);
  const learning = !c.seen || c.state === 'learning';
  const graduate = (r) => { c.state = 'review'; c.step = 0; c.rung = Math.min(Math.max(r, 0), LADDER.length - 1); c.interval = LADDER[c.rung]; c.due = sod(now) + c.interval * DAY; };
  if (g === 0) {
    if (c.seen && !learning) c.lapses = (c.lapses || 0) + 1;
    c.state = 'learning'; c.step = 0; c.rung = Math.max(-1, c.rung - 2); c.interval = 0; c.due = now + STEPS[0] * MIN;
    if ((c.lapses || 0) >= 3) c.hard = true; // quên nhiều lần → tự đánh dấu từ khó
  } else if (learning) {
    const step = c.step || 0;
    if (g === 1) { c.state = 'learning'; c.step = step; c.due = now + STEPS[step] * MIN; }
    else if (g === 2) { if (step + 1 < STEPS.length) { c.state = 'learning'; c.step = step + 1; c.due = now + STEPS[step + 1] * MIN; } else graduate(c.rung + 1); }
    else graduate(c.rung + 2);
  } else graduate(g === 1 ? Math.max(0, c.rung) : g === 2 ? c.rung + 1 : c.rung + 2);
  c.seen = true; c.last = now; c.reps = (c.reps || 0) + 1;
  return c;
}
const ivLabel = (c, g) => { const n = schedule(c, g); return n.state === 'learning' ? `${Math.round((n.due - Date.now()) / 60e3)} phút` : `${n.interval} ngày`; };
const strength = (c) => { const r = rungOf(c); return c.seen ? (c.state === 'learning' ? 0 : r + 1) : -1; }; // -1 chưa học … 8 rất chắc
const meter = (c) => { const s = strength(c); return s < 0 ? '<span class="tag">Chưa học</span>' : `<span class="meter" title="Mức nhớ">${Array.from({ length: 8 }, (_, i) => `<i class="${i < s ? 'on' : ''}"></i>`).join('')}</span>`; };

// Trả lời sai trong trò chơi / khởi động → đưa từ quay lại phần ôn hôm nay
async function markWeak(c) {
  if (!c || !c.id) return;
  const cur = await get('cards', c.id); if (!cur) return;
  cur.weak = (cur.weak || 0) + 1; if (cur.weak >= 3) cur.hard = true;
  if (cur.seen && cur.state !== 'learning') { cur.state = 'learning'; cur.step = 1; cur.rung = Math.max(-1, rungOf(cur) - 1); cur.due = Date.now(); }
  await put('cards', cur);
}
async function toggleHard(id) { const c = await get('cards', id); if (!c) return false; c.hard = !c.hard; await put('cards', c); return c.hard; }

// Chọn từ cho trò chơi: ưu tiên từ khó, từ hay sai, từ vừa học — từ cũ vẫn xen vào
function weightedPick(pool, n) {
  const w = (c) => 1 + (c.hard ? 4 : 0) + Math.min(c.lapses || 0, 4) * 1.5 + Math.min(c.weak || 0, 4) + (c.seen && rungOf(c) <= 1 ? 2 : 0) + (c.seen ? 0 : -0.5);
  const items = pool.map((c) => ({ c, k: Math.pow(Math.random(), 1 / Math.max(0.2, w(c))) }));
  return items.sort((a, b) => b.k - a.k).slice(0, n).map((x) => x.c);
}

async function queueInfo() {
  const cards = await all('cards'); const s = await settings();
  const end = sod() + DAY;
  const due = cards.filter((c) => c.seen && c.due < end);
  const nt = await getMeta('newToday', { date: '', count: 0 });
  const left = Math.max(0, s.newPerDay - (nt.date === dstr() ? nt.count : 0));
  const fresh = cards.filter((c) => !c.seen).sort((a, b) => (a.created - b.created) || ((a.order || 0) - (b.order || 0))).slice(0, left);
  return { cards, due, fresh };
}
async function updateBadge() {
  try { const { due, fresh } = await queueInfo(); const n = due.length + fresh.length; if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch {}
}

/* ---------------- Đọc to (giọng máy) ---------------- */
let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices(); }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
let S = { ...DEFAULTS };
function pickVoice() { const want = S.accent; return voices.find((v) => v.lang === want) || voices.find((v) => v.lang.replace('_', '-').startsWith(want)) || voices.find((v) => v.lang.startsWith('en')); }
// Từ viết tắt mà giọng máy hay đánh vần sai: viết lại theo cách đọc
const SAY_AS = [[/\bIELTS\b/gi, 'eye-elts'], [/\bTOEFL\b/gi, 'toe-full'], [/\bTOEIC\b/gi, 'toe-ick']];
const sayable = (t) => SAY_AS.reduce((s, [re, r]) => s.replace(re, r), String(t));
function sentences(text) { return (String(text).match(/[^.!?\n]+[.!?]*["”']?/g) || [text]).map((s) => s.trim()).filter(Boolean); }
function speak(text, rate) {
  if (!('speechSynthesis' in window)) { toast('Máy này không hỗ trợ đọc to'); return; }
  speechSynthesis.cancel();
  const v = pickVoice();
  for (const part of sentences(sayable(text))) { // chia câu để iOS không cắt giữa chừng
    const u = new SpeechSynthesisUtterance(part); u.lang = v?.lang || S.accent; if (v) u.voice = v; u.rate = rate || S.rate; speechSynthesis.speak(u);
  }
}
// Hình minh hoạ: emoji, hoặc đường dẫn ảnh (./img/...) nếu sau này thêm ảnh thật
const pic = (img, cls = 'pic') => !img ? '' : /[/.]/.test(img) ? `<img class="${cls}" src="${esc(img)}" alt="" loading="lazy">` : `<span class="${cls}" aria-hidden="true">${esc(img)}</span>`;
const spk = (text) => `<button class="spk" data-say="${esc(text)}" aria-label="Nghe"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>`;

/* ---------------- Nhập dữ liệu ---------------- */
const cardId = (type, front) => type + '|' + norm(front);
async function importLesson(obj) {
  if (obj && obj.app === 'ielts-app-backup') return restoreBackup(obj);
  const lessons = Array.isArray(obj) ? obj : obj.lessons || [obj];
  const existing = new Map((await all('cards')).map((c) => [c.id, c]));
  const cards = []; const texts = []; const now = Date.now(); let order = 0;
  const addCard = (c) => {
    if (!c.front || !c.back) return;
    c.id = cardId(c.type, c.front); const old = existing.get(c.id) || cards.find((x) => x.id === c.id);
    const merged = { created: now, order: order++, seen: false, ...(old || {}), ...c };
    if (old) for (const k of ['due', 'interval', 'ease', 'reps', 'lapses', 'seen', 'last', 'created']) if (old[k] !== undefined) merged[k] = old[k];
    const i = cards.findIndex((x) => x.id === c.id); i >= 0 ? (cards[i] = merged) : cards.push(merged);
  };
  for (const L of lessons) {
    const lesson = String(L.lesson || L.title || 'Bài ' + dstr()).trim();
    for (const v of L.vocab || L.vocabulary || []) addCard({ type: 'vocab', lesson, front: v.word || v.term || v.front, back: v.meaning || v.vi || v.back, ipa: v.ipa || '', pos: v.pos || '', example: v.example || '', exampleVi: v.example_vi || v.exampleVi || '', note: v.note || '', img: v.img || '' });
    for (const v of L.collocations || L.collocation || []) addCard({ type: 'colloc', lesson, front: v.phrase || v.collocation || v.front, back: v.meaning || v.vi || v.back, example: v.example || '', exampleVi: v.example_vi || v.exampleVi || '', note: v.note || '', img: v.img || '' });
    for (const g of L.grammar || []) {
      const gid = 'grammar|' + norm(lesson + ' ' + g.title);
      texts.push({ id: gid, kind: 'grammar', lesson, title: g.title, text: g.rule || g.explain || '', examples: g.examples || [] });
      const quiz = g.quiz || g.exercises || [];
      if (quiz.length) quiz.forEach((q) => addCard({ type: 'grammar', lesson, front: q.q || q.question, back: q.a || q.answer, note: g.title, ref: gid, explain: q.explain || '' }));
      else addCard({ type: 'grammar', lesson, front: g.title, back: g.rule || '', note: (g.examples || []).join('\n'), ref: gid });
    }
    for (const kind of ['reading', 'listening']) for (const t of L[kind] || []) {
      texts.push({ id: kind + '|' + norm(lesson + ' ' + t.title), kind, lesson, title: t.title, text: t.text || t.transcript || '', audio: t.audio || t.audio_url || '', questions: t.questions || [] });
    }
  }
  const bk = obj && !Array.isArray(obj) && (obj.bank || obj.tests);
  if (bk) await updateMeta('bankExtra', (ex) => mergeBank(ex, bk), {});
  if (cards.length) await putMany('cards', cards);
  if (texts.length) await putMany('texts', texts);
  return { cards: cards.length, texts: texts.length };
}
// Câu hỏi bổ sung: khoá theo loại + cấp + nội dung, nhập lại bài đã sửa thì thay câu cũ, không thêm bản trùng
const bankKey = (k, x) => `${k}|${x.lv ?? ''}|${norm(x.q || x.question || x.title || '')}`;
function mergeBank(ex = {}, add = {}) {
  for (const k of ['vocab', 'grammar', 'reading', 'listening']) {
    const m = new Map(); for (const x of [...(ex[k] || []), ...(add[k] || [])]) if (x && typeof x === 'object') m.set(bankKey(k, x), x);
    ex[k] = [...m.values()];
  }
  return ex;
}
// Dán nhanh: mỗi dòng "từ | nghĩa | ví dụ"
function parseQuick(text, type, lesson) {
  const items = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/\s*[|\t]\s*/));
  const key = type === 'colloc' ? 'collocations' : 'vocab';
  return { lesson, [key]: items.filter((p) => p.length >= 2).map(([a, b, ex]) => type === 'colloc' ? { phrase: a, meaning: b, example: ex || '' } : { word: a, meaning: b, example: ex || '' }) };
}
async function exportBackup(tag = '') {
  const data = { app: 'ielts-app-backup', version: 1, exported: new Date().toISOString(), cards: await all('cards'), texts: await all('texts'), meta: await all('meta') };
  download(`ielts-sao-luu-${dstr()}${tag ? '-' + tag : ''}.json`, JSON.stringify(data), 'application/json');
}
const STORES = ['cards', 'texts', 'meta'];
function backupProblem(b) {
  for (const s of STORES) {
    if (!Array.isArray(b[s])) return `thiếu mục "${s}"`;
    const i = b[s].findIndex((x) => !x || typeof x !== 'object' || typeof x.id !== 'string' || !x.id);
    if (i >= 0) return `${s}[${i}] không có id`;
  }
  if (!b.cards.length && !b.meta.length) return 'tệp không có dữ liệu';
  return '';
}
// Kiểm tra trước, tự lưu bản hiện tại, rồi xoá + ghi trong MỘT transaction: lỗi giữa chừng thì dữ liệu cũ còn nguyên.
async function restoreBackup(b) {
  const bad = backupProblem(b);
  if (bad) throw new Error(`Tệp sao lưu không hợp lệ (${bad}). Dữ liệu hiện tại chưa bị thay đổi.`);
  if (!confirm(`Khôi phục ${b.cards.length} thẻ, ${b.texts.length} bài từ bản sao lưu ngày ${String(b.exported || '').slice(0, 10) || '?'}? Dữ liệu hiện tại sẽ được tự lưu ra tệp trước.`)) return { cards: 0, texts: 0 };
  await exportBackup('truoc-khoi-phuc');
  const d = await db();
  await new Promise((res, rej) => {
    const t = d.transaction(STORES, 'readwrite');
    t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Khôi phục bị huỷ, dữ liệu cũ còn nguyên'));
    try { for (const s of STORES) { const st = t.objectStore(s); st.clear(); b[s].forEach((v) => st.put(v)); } } catch (e) { t.abort(); rej(e); }
  });
  return { cards: b.cards.length, texts: b.texts.length };
}
function download(name, content, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------------- Nhắc học (3 phiên/ngày) ---------------- */
function icsFile(times) {
  const arr = Array.isArray(times) ? times : [times];
  const labels = ['Sáng', 'Chiều', 'Tối'];
  const t = new Date(Date.now() + DAY);
  const ymd = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const url = location.origin + location.pathname;
  const events = arr.flatMap((tm, i) => {
    const [h, m] = (tm || '20:00').split(':');
    const lab = labels[i] || `Phiên ${i + 1}`;
    return ['BEGIN:VEVENT',
      `UID:ielts-daily-s${i + 1}-${Date.now()}@ielts-app`, `DTSTAMP:${stamp}`, `DTSTART:${ymd}T${h}${m}00`, 'DURATION:PT25M', 'RRULE:FREQ=DAILY',
      `SUMMARY:Học IELTS · Phiên ${lab} 📚`, `DESCRIPTION:Hoàn thành phiên ${lab} (đủ 3 phiên/ngày để không bị trừ EXP và vàng). Mở app: ${url}`, `URL:${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Đến giờ học IELTS phiên ${lab}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IELTS Moi Ngay//VI', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
}
function gcalLink(time, label = '') {
  const [h, m] = (time || '20:00').split(':'); const t = new Date(Date.now() + DAY);
  const d = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
  const end = new Date(t); end.setHours(+h, +m + 25);
  const e = `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
  const text = label ? `Học IELTS · Phiên ${label} 📚` : 'Học IELTS hôm nay 📚';
  const q = new URLSearchParams({ action: 'TEMPLATE', text, details: 'Hoàn thành đủ 3 phiên/ngày để giữ EXP, vàng và bậc. Mở app: ' + location.origin, dates: `${d}T${h}${m}00/${e}`, recur: 'RRULE:FREQ=DAILY' });
  return 'https://calendar.google.com/calendar/render?' + q;
}
async function enableNotifications() {
  if (!('Notification' in window)) { toast('Trình duyệt này không hỗ trợ thông báo. Hãy dùng lịch nhắc.'); return; }
  const p = await Notification.requestPermission();
  if (p !== 'granted') { toast('Chưa được cấp quyền thông báo'); return; }
  const reg = await navigator.serviceWorker?.ready;
  let periodic = false;
  try { if (reg && 'periodicSync' in reg) { await reg.periodicSync.register('daily-reminder', { minInterval: 12 * 3600e3 }); periodic = true; } } catch {}
  await setMeta('notify', { on: true, periodic });
  toast(periodic ? 'Đã bật. Máy sẽ cố nhắc khoảng 1–2 lần/ngày.' : 'Đã cấp quyền, nhưng máy này không cho web tự nhắc nền. Hãy dùng lịch nhắc.', 3500);
  render();
}
async function testNotification() {
  const reg = await navigator.serviceWorker?.ready;
  const { due, fresh } = await queueInfo();
  try { await reg.showNotification('IELTS Mỗi Ngày', { body: `Bạn có ${due.length} thẻ cần ôn và ${fresh.length} thẻ mới hôm nay.`, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'ielts-test' }); }
  catch { toast('Máy này không hiện được thông báo từ web.'); }
}

/* ---------------- Điều hướng ---------------- */
const state = { tab: 'today', sub: null, subTitle: '' };
const TITLES = { today: 'Hôm nay', review: 'Ôn tập', games: 'Trò chơi', practice: 'Luyện tập', library: 'Kho bài', more: 'Thêm bài & Cài đặt' };
const PAGE_ICON = { today: '☀️', review: '🗂️', games: '🎲', practice: '🎧', library: '📚', more: '⚙️' };
const PAGE_SUB = { review: 'Ôn đúng lúc sắp quên, nhớ lâu hơn.', games: 'Học từ mà không thấy chán.', practice: 'Nghe, đọc, phát âm, IPA, nói và viết.', library: 'Toàn bộ từ vựng, collocation và ngữ pháp của bạn.', more: 'Nhập bài mới, nhắc học, sao lưu.' };
function go(tab, sub = null, subTitle = '') { window.speechSynthesis?.cancel(); if (tab !== 'review') session = null; state.tab = tab; state.sub = sub; state.subTitle = subTitle; render(); window.scrollTo(0, 0); }
document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => go(b.dataset.tab));
$('#settingsBtn').onclick = () => go('more');
$('#backBtn').onclick = () => { if (state.sub === 'test' && test && !test.done && !confirm('Thoát bài kiểm tra? Bài đang làm sẽ không được tính.')) return; if (state.sub === 'test') test = null; if (state.sub?.startsWith('cur:')) return go('library', 'cur', 'Lộ trình chủ đề'); go(state.tab); };
document.addEventListener('click', (e) => { const s = e.target.closest('[data-say]'); if (s) { e.stopPropagation(); speak(s.dataset.say); } }, true);
addEventListener('scroll', () => $('.top').classList.toggle('scrolled', scrollY > 40), { passive: true });

async function render() {
  S = await settings();
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
  const sub = !!state.sub;
  $('#title').textContent = sub ? (state.subTitle || TITLES[state.tab]) : TITLES[state.tab];
  $('#backBtn').hidden = !sub;
  $('.top').classList.toggle('sub', sub);
  $('#pagehead').innerHTML = sub ? '' : `<div class="page-head"><div class="page-icon">${PAGE_ICON[state.tab]}</div><h1>${TITLES[state.tab]}</h1>${PAGE_SUB[state.tab] ? `<div class="sub">${PAGE_SUB[state.tab]}</div>` : ''}</div>`;
  const view = { today: viewToday, review: viewReview, games: viewGames, practice: viewPractice, library: viewLibrary, more: viewMore }[state.tab];
  await view($('#view'));
  updateBadge();
}

/* ---------------- Dẫn dắt: bước tiếp theo ---------------- */
async function nextStep() {
  const disc = await disciplineState();
  if (disc.pendingTest?.active) return { em: '🚨', t: 'Bài kiểm tra trí nhớ bắt buộc', d: `Bạn đã bỏ học ${disc.pendingTest.missedDays || 1} ngày · cần đạt ≥ ${Math.round(DISCIPLINE.testPass * 100)}% để không bị phạt nặng`, act: () => startTest('retention') };
  const { due, fresh, cards } = await queueInfo();
  const L = (await getMeta('log', {}))[dstr()] || {}; const texts = await all('texts');
  const words = cards.filter((c) => c.type !== 'grammar');
  const n = due.length + fresh.length;
  if (n) return { em: '🗂️', t: `Ôn ${n} thẻ`, d: `${due.length} thẻ đến hạn · ${fresh.length} thẻ mới, mỗi thẻ mới kèm 1 bài tập`, act: () => go('review') };
  if (!(await getMeta('placement', null))) return { em: '🧭', t: 'Làm bài kiểm tra đầu vào', d: 'Khoảng 15–20 phút · đo trình độ, lập lộ trình · +150 🪙, 1 🎁', act: () => startTest('placement') };
  if (statFull() && !promoLocked() && RANK.tier < TOP) return { em: '⚔️', t: `Thử thách lên Bậc ${RANK.tier + 1}`, d: `Đủ 100 cả 7 chỉ số · ${promoSpec(RANK.tier + 1)}`, act: () => startTest('promo', RANK.tier + 1) };
  const focus = await focusSkills(); const ctx = { texts, cards };
  const q = dailyQuests(ctx).filter((x) => x.id !== 'rev' && (x.v(L) || 0) < x.need).sort((a, b) => focus.includes(b.sk) - focus.includes(a.sk))[0];
  if (q) return { em: q.em, t: q.t, d: `Nhiệm vụ hằng ngày · ${rewardText(questReward(q, focus))}`, act: q.go };
  const weak = words.filter((c) => c.hard || (c.weak || 0) > 0 || (c.seen && rungOf(c) <= 1));
  if (!L.games && words.length >= 4) return { em: '✅', t: 'Trắc nghiệm nhanh 10 câu', d: weak.length >= 4 ? `Tập trung vào ${weak.length} từ khó và từ vừa học` : 'Ôn lại từ bằng trò chơi', act: () => startGame('quiz', weak.length >= 4 ? weak : words, 'Trắc nghiệm') };
  if (!L.linked && words.filter((c) => findTerm(c.example, c.front)).length >= 3) return { em: '📝', t: 'Điền từ vào đoạn', d: 'Bài tập liên kết: dùng từ của nhiều bài trong ngữ cảnh', act: () => startGame('cloze', words, 'Điền từ vào đoạn') };
  const pickText = (kind) => texts.filter((t) => t.kind === kind).sort((a, b) => (a.lastDone || 0) - (b.lastDone || 0))[0];
  const lt = pickText('listening'); if (!L.listening && lt) return { em: '🎧', t: `Nghe: ${lt.title}`, d: 'Nghe trước, chưa xem lời bài', act: () => go('practice', lt.id, lt.title) };
  const rt = pickText('reading'); if (!L.reading && rt) return { em: '📖', t: `Đọc: ${rt.title}`, d: 'Từ đã học sẽ được tô sáng trong bài', act: () => go('practice', rt.id, rt.title) };
  if (words.length >= 3) return { em: '🌿', t: 'Xong việc hôm nay! Thêm 1 bài viết?', d: 'Viết câu dùng 3 từ từ các chủ đề khác nhau', act: () => startGame('write', words, 'Viết câu nối chủ đề') };
  return { em: '📸', t: 'Thêm bài học mới', d: 'Gửi ảnh bài học cho Claude rồi dán vào app', act: () => go('more') };
}
const nextCard = (nx) => `<div class="hero next" data-next style="cursor:pointer"><div class="row" style="flex-wrap:nowrap"><span style="font-size:1.6rem">${nx.em}</span>
  <div class="grow"><div class="muted small">Bước tiếp theo</div><div style="font-weight:600">${esc(nx.t)}</div><div class="muted small">${esc(nx.d)}</div></div>
  <button class="btn primary" style="flex:none">Học tiếp →</button></div></div>`;
function bindNext(el, nx) { const b = el.querySelector('[data-next]'); if (b) b.onclick = () => nx.act(); }

/* ---------------- Khởi động nhanh 3 câu ---------------- */
let warm = null;
async function warmupHTML() {
  if ((await getMeta('warmup', '')) === dstr()) return '';
  if (!warm || warm.date !== dstr()) {
    const seen = (await all('cards')).filter((c) => c.type !== 'grammar' && c.seen);
    if (seen.length < 4) return '';
    warm = { date: dstr(), i: 0, score: 0, picked: null, qs: weightedPick(seen, 3).map((c) => ({ c, opts: shuffle([c, ...shuffle(seen.filter((x) => x.id !== c.id)).slice(0, 3)]) })) };
  }
  const q = warm.qs[warm.i]; if (!q) return '';
  return `<div class="card" id="warm"><div class="row small muted" style="margin-bottom:6px"><span class="tag yellow">⚡ Khởi động</span><span class="grow">Câu ${warm.i + 1}/3 · nhớ lại từ đã học</span></div>
    <div style="font-weight:600;margin-bottom:8px">${esc(q.c.front)} ${spk(q.c.front)} <span class="muted" style="font-weight:400">nghĩa là?</span></div>
    <div class="opts">${q.opts.map((o, k) => `<button class="btn opt ${warm.picked == null ? '' : o === q.c ? 'right' : k === warm.picked ? 'wrong' : ''}" data-w="${k}" ${warm.picked != null ? 'disabled' : ''}>${esc(o.back)}</button>`).join('')}</div></div>`;
}
function bindWarm(el) {
  el.querySelectorAll('[data-w]').forEach((b) => b.onclick = async () => {
    const q = warm.qs[warm.i]; warm.picked = +b.dataset.w;
    if (q.opts[warm.picked] === q.c) warm.score++; else markWeak(q.c);
    render();
    setTimeout(async () => {
      warm.i++; warm.picked = null;
      if (warm.i >= warm.qs.length) { await setMeta('warmup', dstr()); await bump('warmup'); await award('voc', 5); toast(`Khởi động xong: đúng ${warm.score}/3${warm.score < 3 ? '. Từ sai đã vào phần ôn.' : ' 🎉'}`, 3000); }
      if (state.tab === 'today') render();
    }, 900);
  });
}

/* ---------------- Mốc thưởng ---------------- */
async function milestone(log, cards) {
  const got = await getMeta('ms', []); const s = streak(log); const learned = cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length;
  const cand = [...[3, 7, 14, 30, 60, 100, 200, 365].filter((x) => s >= x).map((x) => ['s' + x, `🔥 Chuỗi ${x} ngày liên tục! Giữ nhịp này nhé.`]),
    ...[10, 25, 50, 100, 200, 500, 1000].filter((x) => learned >= x).map((x) => ['w' + x, `🏅 ${x} thẻ đã nhớ chắc (giữ được ≥ 14 ngày).`])];
  const fresh = cand.filter(([k]) => !got.includes(k));
  if (fresh.length) { await setMeta('ms', [...got, ...fresh.map(([k]) => k)]); await setMeta('msToday', { date: dstr(), text: fresh[fresh.length - 1][1] }); }
  const t = await getMeta('msToday', null); return t && t.date === dstr() ? t.text : '';
}

/* ---------------- Hôm nay ---------------- */
async function viewToday(el) {
  const { cards, due, fresh } = await queueInfo();
  const log = await getMeta('log', {}); const L = log[dstr()] || {};
  const notify = await getMeta('notify', null);
  const texts = await all('texts');
  const learned = cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length;
  const hard = cards.filter((c) => c.hard).length;
  const count = (t) => cards.filter((c) => c.type === t).length;
  const n = due.length + fresh.length;
  const SUBV = { hero: viewHero, quests: viewQuests, bag: viewBag, shop: viewShop, road: viewRoad, test: viewTest };
  if (SUBV[state.sub]) return SUBV[state.sub](el);
  const focus = await focusSkills(); const qctx = { texts, cards }; const daily = dailyQuests(qctx); const chal = await todayChallenges(qctx);
  const qd = await getMeta('questsDone', { date: '', ids: [] }); const qids = qd.date === dstr() ? qd.ids : [];
  const isDone = (q) => qids.includes(q.id) || (q.v(L) || 0) >= q.need;
  const doneN = daily.filter(isDone).length; const tasks = daily;
  const pl = await getMeta('placement', null);
  // 7 ngày gần nhất
  const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  const days = Array.from({ length: 7 }, (_, i) => { const t = Date.now() - (6 - i) * DAY; const d = new Date(t); return { on: active(dstr(t)), lab: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()], today: i === 6 }; });
  const last = Object.keys(log).filter(active).sort().pop();
  const gap = last ? Math.round((sod() - sod(new Date(last + 'T00:00').getTime())) / DAY) : 0;
  const ms = await milestone(log, cards);
  const disc = await disciplineState();
  const nx = await nextStep();
  el.innerHTML = `
  <div class="muted small" style="margin:-6px 0 12px">${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
  ${await heroCardHTML()}
  ${await walletBar()}
  ${disc.pendingTest?.active ? `<div class="callout red" id="retBanner" style="cursor:pointer;align-items:center"><div class="ci">🚨</div><div class="grow small"><b>Bắt buộc kiểm tra trí nhớ!</b> Bạn đã bỏ học ${disc.pendingTest.missedDays || 1} ngày. Làm ${DISCIPLINE.testCount} câu (đạt ≥ ${Math.round(DISCIPLINE.testPass * 100)}%); trượt sẽ bị trừ nặng -${Math.round(DISCIPLINE.testFailStatPct * 100)}% chỉ số, -${DISCIPLINE.testFailGold} 🪙, -${DISCIPLINE.testFailExp} EXP.</div><button class="btn danger" style="flex:none;align-self:center" id="goRet">Thi ngay</button></div>` : ''}
  ${pl ? `<div class="callout" data-sub="road" style="cursor:pointer"><div class="ci">🧭</div><div class="grow small"><b>Lộ trình:</b> ước tính Band ${pl.overall} → mục tiêu ${S.target || 6.5} · trọng tâm ${pl.focus.map((k) => SKILLS[k].name).join(', ')}</div><span class="muted">›</span></div>`
    : `<div class="callout yellow" data-sub="road" style="cursor:pointer"><div class="ci">🧭</div><div class="grow small"><b>Kiểm tra đầu vào</b> để đo chỉ số từng kỹ năng và lập lộ trình riêng. Thưởng 150 EXP, 150 🪙, 1 🎁.</div><span class="muted">›</span></div>`}
  <div class="week">${days.map((d) => `<div class="${d.on ? 'on' : ''} ${d.today ? 'today' : ''}"><i></i><span>${d.lab}</span></div>`).join('')}<div class="streak">🔥 <b>${streak(log)}</b> ngày</div></div>
  ${slotsCardHTML(disc)}
  ${ms ? `<div class="callout yellow"><div class="ci">🎉</div><div class="grow small">${esc(ms)}</div></div>` : ''}
  ${gap >= 2 ? `<div class="callout"><div class="ci">👋</div><div class="grow small">Bạn đã nghỉ ${gap} ngày. ${n ? `Có ${n} thẻ đang chờ — ôn 5 phút thôi là bắt kịp.` : 'Học một chút để giữ nhịp nhé.'}</div></div>` : ''}
  ${nextCard(nx)}
  ${await warmupHTML()}
  <div class="row" style="margin:22px 0 6px"><div class="section grow" style="margin:0">Nhiệm vụ hằng ngày</div><span class="muted small">${doneN}/${tasks.length}</span></div>
  <div class="progress"><i style="width:${(doneN / tasks.length) * 100}%"></i></div>
  ${doneN === tasks.length ? '<div class="callout blue"><div class="ci">🏆</div><div class="grow small">Hoàn thành tất cả nhiệm vụ hôm nay, đã nhận 🎁 rương và 100 🪙. Mở rương trong Túi đồ!</div></div>' : '<p class="muted small" style="margin:4px 0 8px">Xong hết nhận thêm 🎁 rương + 100 🪙. Ô chỉ tự đánh dấu khi bạn làm xong.</p>'}
  ${daily.map((q) => questRow(q, q.v(L), isDone(q), questReward(q, focus), 'd:' + q.id)).join('')}
  <div class="row" style="margin:22px 0 6px"><div class="section grow" style="margin:0">⚔️ Thử thách hôm nay</div><span class="muted small">${chal.filter(isDone).length}/${chal.length}</span></div>
  ${chal.map((q) => questRow(q, q.v(L), isDone(q), questReward(q, focus), 'c:' + q.id)).join('')}
  <button class="btn block" style="margin-top:8px" data-sub="quests">📋 Nhiệm vụ tuần & thành tích</button>
  ${notify?.on ? '' : `<div class="callout yellow" style="margin-top:14px"><div class="ci">⏰</div><div class="grow small">Chưa đặt lời nhắc học mỗi ngày. <a href="#" data-go="more" style="color:inherit;font-weight:600">Đặt lời nhắc</a></div></div>`}
  <div class="section">Kho của bạn</div>
  <div class="stats">
    <div class="stat"><b>${count('vocab')}</b><span>Từ vựng</span></div><div class="stat"><b>${count('colloc')}</b><span>Collocation</span></div>
    <div class="stat"><b>${learned}</b><span>Thẻ đã nhớ chắc</span></div><div class="stat" data-hard style="cursor:pointer"><b>${hard}</b><span>⭐ Từ khó</span></div>
  </div>
  <button class="btn block" style="margin-top:12px" data-go="more">＋ Thêm bài học mới</button>`;
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = (e) => { e.preventDefault(); go(b.dataset.go); });
  el.querySelectorAll('[data-qk]').forEach((r) => r.onclick = () => { const [t, id] = r.dataset.qk.split(':'); (t === 'd' ? QUESTS : CHALLENGES).find((q) => q.id === id)?.go(); });
  const SUBT = { quests: 'Nhiệm vụ', road: 'Lộ trình', bag: 'Túi đồ', shop: 'Cửa hàng' };
  el.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => go('today', b.dataset.sub, SUBT[b.dataset.sub]));
  el.querySelector('[data-hero]').onclick = () => go('today', 'hero', 'Nhân vật');
  el.querySelector('[data-hard]').onclick = () => { state.libFilter = 'hard'; go('library'); };
  $('#retBanner') && ($('#retBanner').onclick = () => startTest('retention'));
  bindNext(el, nx); bindWarm(el);
}

/* ---------------- Ôn tập ---------------- */
let session = null;
async function viewReview(el) {
  if (!session) {
    const { due, fresh } = await queueInfo();
    const learn = due.filter((c) => c.state === 'learning').sort((a, b) => a.due - b.due);
    const rev = shuffle(due.filter((c) => c.state !== 'learning'));
    // xen thẻ mới giữa thẻ cũ: cứ 2 thẻ cũ lại 1 thẻ mới
    const mixed = []; const f = [...fresh];
    rev.forEach((c, i) => { mixed.push(c); if (i % 2 === 1 && f.length) mixed.push(f.shift()); });
    session = { queue: [...learn, ...mixed, ...f], done: 0, total: due.length + fresh.length, shown: false, wrong: 0, t0: Date.now(), pool: (await all('cards')).filter((c) => c.type !== 'grammar'), ex: null };
  }
  if (session.ex) { // bài tập ngay sau khi học thẻ mới
    const ex = session.ex;
    el.innerHTML = exerciseHTML(ex, ex.picked);
    el.querySelectorAll('[data-x]').forEach((b) => b.onclick = async () => {
      ex.picked = +b.dataset.x; speak(ex.c.front);
      if (norm(ex.opts[ex.picked]) === norm(ex.ans)) await award('voc', 3);
      else { session.wrong++; await markWeak(ex.c); const fresh = await get('cards', ex.c.id); const i = session.queue.findIndex((x) => x.id === ex.c.id); if (i >= 0) session.queue.splice(i, 1); else session.done = Math.max(0, session.done - 1); session.queue.splice(Math.min(session.queue.length, 3), 0, fresh); }
      viewReview(el);
    });
    $('#xnext') && ($('#xnext').onclick = () => { session.ex = null; viewReview(el); });
    return;
  }
  const c = session.queue[0];
  if (!c) {
    const finished = session.total > 0; const s = session; session = null; autoFeed();
    const nx = await nextStep();
    el.innerHTML = `<div class="hero center" style="padding:28px 16px"><div style="font-size:2.6rem">${finished ? '🎉' : '✅'}</div>
      <div class="h2" style="font-size:1.2rem;font-weight:600;margin-top:6px">${finished ? 'Xong phần ôn hôm nay!' : 'Không có thẻ nào cần ôn lúc này.'}</div>
      ${finished ? `<p class="muted small">${s.total} thẻ · ${Math.max(1, Math.round((Date.now() - s.t0) / 60000))} phút${s.wrong ? ` · ${s.wrong} lần quên đã được ôn lại ngay` : ''}</p>` : ''}</div>
      ${nextCard(nx)}
      <p class="muted small">Mỗi từ được nhắc lại sau 1, 3, 7, 14, 30 ngày… Từ bạn quên sẽ quay lại sớm hơn cho tới khi nhớ chắc.</p>`;
    bindNext(el, nx); return;
  }
  const reverse = c.type !== 'grammar' && c.seen && c.state === 'review' && rungOf(c) % 2 === 1;
  const q = reverse ? c.back : c.front; const a = reverse ? c.front : c.back;
  const pct = Math.round((session.done / Math.max(1, session.total)) * 100);
  const back = `${pic(c.img, 'pic big')}<div class="back" style="${reverse ? 'font-size:1.5rem;font-weight:700' : ''}">${esc(a)} ${reverse ? spk(c.front) : ''}</div>
    ${c.ipa || c.pos ? `<div class="muted small">${esc(c.ipa)} ${c.pos ? '· ' + esc(c.pos) : ''}</div>` : ''}
    ${c.example ? `<div class="ex">${esc(c.example)} ${spk(c.example)}</div>` : ''}${c.exampleVi ? `<div class="muted small">${esc(c.exampleVi)}</div>` : ''}
    ${c.explain ? `<div class="explain">${esc(c.explain)}</div>` : ''}${c.type === 'grammar' && c.note ? `<div class="muted small" style="margin-top:6px">Chủ điểm: ${esc(c.note)}</div>` : ''}`;
  const badge = !c.seen ? '<span class="tag green">Mới</span>' : c.state === 'learning' ? '<span class="tag yellow">Đang học lại</span>' : '';
  el.innerHTML = `<div class="progress"><i style="width:${pct}%"></i></div>
  <div class="row small muted" style="margin-bottom:8px"><span class="tag ${TYPE_COLOR[c.type]}">${TYPE_LABEL[c.type]}</span>${badge}<span class="grow"></span>còn ${session.queue.length}
    <button class="icon-btn" id="star" aria-label="Đánh dấu từ khó" title="Đánh dấu từ khó" style="color:${c.hard ? '#cb912f' : 'var(--faint)'};font-size:1.2rem">${c.hard ? '★' : '☆'}</button></div>
  <div class="card flash" id="flash">
    <div class="muted small" style="margin-bottom:6px">${c.type === 'grammar' ? 'Điền dạng đúng' : reverse ? 'Từ tiếng Anh nào nghĩa là' : 'Nghĩa là gì?'}</div>
    <div class="front">${esc(q)} ${!reverse && c.type !== 'grammar' ? spk(c.front) : ''}</div>
    ${session.shown ? back : '<div class="muted small" style="margin-top:14px">Nghĩ ra câu trả lời trước, rồi chạm để xem</div>'}
  </div>
  ${session.shown ? `<div class="grades">${['Quên', 'Khó', 'Được', 'Dễ'].map((l, g) => `<button class="btn g${g}" data-g="${g}">${l}<small>${ivLabel(c, g)}</small></button>`).join('')}</div>`
    : '<button class="btn primary block" id="show">Xem đáp án</button>'}`;
  $('#star').onclick = async () => { const h = await toggleHard(c.id); c.hard = h; toast(h ? 'Đã đánh dấu từ khó ⭐' : 'Đã bỏ đánh dấu'); viewReview(el); };
  const show = () => { session.shown = true; if (c.type !== 'grammar') speak(c.front); viewReview(el); };
  if (!session.shown) { $('#flash').onclick = show; $('#show').onclick = show; }
  el.querySelectorAll('[data-g]').forEach((b) => b.onclick = async () => {
    if (session.busy) return; session.busy = true; // chặn bấm đúp: mỗi thẻ chỉ chấm một lần
    el.querySelectorAll('[data-g]').forEach((x) => { x.disabled = true; });
    try {
    const g = +b.dataset.g; const n = schedule({ ...(await get('cards', c.id)), ...c }, g);
    if (!c.seen) await updateMeta('newToday', (nt) => ({ date: dstr(), count: (nt.date === dstr() ? nt.count : 0) + 1 }), { date: '', count: 0 });
    await put('cards', n); await bump('reviews');
    if (c.type === 'grammar' && g >= 2) await bump('grammar');
    await award(c.type === 'grammar' ? 'gra' : 'voc', g >= 2 ? 2 : 1);
    session.queue.shift(); session.shown = false;
    if (g === 0) session.wrong++;
    if (!c.seen && c.type !== 'grammar') { session.ex = buildExercise(n, session.pool); }
    if (n.state === 'learning') session.queue.splice(Math.min(session.queue.length, n.step === 0 ? 3 : 8), 0, n); // gặp lại ngay trong buổi
    else session.done++;
    } finally { session.busy = false; }
    viewReview(el);
  });
}

/* ---------------- Bài tập dựng từ thẻ ---------------- */
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Tìm cụm từ trong câu, cho phép đuôi biến đổi (siblings, runs, made…)
function findTerm(sentence, term) {
  const words = norm(term).split(' ').filter(Boolean); if (!words.length || !sentence) return null;
  const re = new RegExp('\\b' + words.map((w) => reEsc(w.length > 3 ? w.slice(0, -1) : w) + "[\\w']{0,4}").join('\\s+') + '\\b', 'i');
  const m = sentence.match(re); return m ? { before: sentence.slice(0, m.index), answer: m[0], after: sentence.slice(m.index + m[0].length) } : null;
}
const COMMON_VERBS = ['make', 'do', 'take', 'have', 'get', 'give', 'pay', 'keep', 'spend', 'run', 'catch', 'break', 'come', 'go'];
const SKIP_WORDS = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'for', 'with', 'at', 'by']);
// Bài tập ngay sau khi học thẻ mới
function buildExercise(c, pool) {
  const same = pool.filter((x) => x.type === c.type && x.id !== c.id);
  if (c.type === 'colloc') {
    const words = c.front.split(/\s+/); const k = words.findIndex((w) => !SKIP_WORDS.has(w.toLowerCase()));
    if (k >= 0) {
      const ans = words[k];
      const others = [...new Set([...same.map((x) => x.front.split(/\s+/).find((w) => !SKIP_WORDS.has(w.toLowerCase()))), ...COMMON_VERBS].filter((w) => w && norm(w) !== norm(ans)))];
      const shown = words.map((w, i) => (i === k ? '____' : w)).join(' ');
      return { c, kind: 'Hoàn thành collocation', prompt: `<div class="front" style="font-size:1.4rem">${esc(shown)}</div><div class="muted small">${esc(c.back)}</div>`, opts: shuffle([ans, ...shuffle(others).slice(0, 3)]), ans };
    }
  }
  if (c.type === 'vocab' || c.type === 'colloc') {
    const cz = findTerm(c.example, c.front);
    if (cz && same.length >= 3) return { c, kind: 'Điền vào câu', prompt: `<div class="ex" style="font-size:1.1rem;font-style:normal">${esc(cz.before)}<b>_____</b>${esc(cz.after)}</div><div class="muted small" style="margin-top:4px">Chọn từ hợp (trong câu có thể đổi dạng: thêm -s, -ed…)</div>`, opts: shuffle([c.front, ...weightedPick(same, 3).map((x) => x.front)]), ans: c.front };
    if (same.length >= 3) return { c, kind: 'Nhớ lại từ', prompt: `<div class="muted small">Từ nào nghĩa là</div><div class="front" style="font-size:1.3rem">${esc(c.back)}</div>`, opts: shuffle([c.front, ...weightedPick(same, 3).map((x) => x.front)]), ans: c.front };
  }
  return null;
}
function exerciseHTML(ex, picked) {
  return `<div class="row small muted" style="margin-bottom:8px"><span class="tag purple">Bài tập nhanh</span><span>${ex.kind}</span></div>
  <div class="card" style="background:var(--bg-2);border-color:transparent;text-align:center;padding:20px 16px">${ex.prompt}</div>
  <div class="opts">${ex.opts.map((o, k) => `<button class="btn opt ${picked == null ? '' : norm(o) === norm(ex.ans) ? 'right' : k === picked ? 'wrong' : ''}" data-x="${k}" ${picked != null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
  ${picked != null ? `${ex.c.example ? `<p class="ex small">${esc(ex.c.example)} ${spk(ex.c.example)}</p>` : ''}<button class="btn primary block" id="xnext" style="margin-top:10px">Tiếp</button>` : ''}`;
}

/* ---------------- Trò chơi ---------------- */
let game = null;
const LINK_GAMES = [
  ['cloze', '📝', 'Điền từ vào đoạn', 'Một đoạn ghép câu từ nhiều bài, chọn từ cho mỗi chỗ trống', 3],
  ['cmatch', '🔗', 'Ghép collocation', 'Nối động từ / tính từ với phần còn lại', 3],
  ['write', '✍️', 'Viết câu nối chủ đề', 'Dùng 3 từ từ các bài khác nhau trong 1–3 câu', 3],
  ['sort', '🗂️', 'Xếp từ theo chủ đề', 'Mỗi từ thuộc bài nào? Gắn từ vào chủ đề', 2],
];
async function viewGames(el) {
  if (state.sub && game) return game.render(el);
  game = null;
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  const lessons = [...new Set(cards.map((c) => c.lesson))];
  const pick = await getMeta('gameLesson', '');
  const pool = cards.filter((c) => !pick || (pick === '__hard' ? c.hard || (c.lapses || 0) >= 2 : pick === '__recent' ? c.seen && rungOf(c) <= 1 : c.lesson === pick));
  const G = [
    ['flash', '🃏', 'Thẻ ghi nhớ', 'Lật thẻ, tự kiểm tra nghĩa', 1],
    ['quiz', '✅', 'Trắc nghiệm', '10 câu, chọn nghĩa đúng', 4],
    ['match', '🧩', 'Ghép từ', 'Ghép từ với nghĩa nhanh nhất', 4],
    ['spell', '🎧', 'Nghe & viết', 'Nghe máy đọc rồi gõ lại từ', 1],
    ['tf', '⚡', 'Đúng hay Sai 60 giây', 'Phán nhanh từ – nghĩa, ăn combo nhân điểm', 4],
    ['scramble', '🔠', 'Xếp chữ', 'Sắp các chữ cái thành từ đúng', 1, (p) => p.filter(singleWord).length],
    ['memory', '🎴', 'Lật cặp', 'Lật thẻ tìm cặp từ và nghĩa, càng ít lượt càng nhiều vàng', 6],
    ['boss', '👹', 'Đánh boss', 'Trả lời đúng để gây sát thương, sai mất tim. Thắng có thể rơi rương', 4],
    ['tower', '🗼', 'Tháp thử thách', 'Leo từng tầng, mỗi tầng một con quái. Câu khó dần, 10 tầng có boss', 4],
  ];
  const linkPool = cards; const avail = {
    cloze: linkPool.filter((c) => findTerm(c.example, c.front)).length, cmatch: linkPool.filter((c) => c.type === 'colloc' && c.front.includes(' ')).length,
    write: linkPool.length, sort: lessons.length,
  };
  const row = (k, em, t, d, ok) => `<div class="link-row" data-game="${k}" data-title="${t}" style="${ok ? '' : 'opacity:.4;pointer-events:none'}"><span class="em">${em}</span><div class="grow"><div class="t">${t}</div><div class="muted small">${d}</div></div><span class="muted">›</span></div>`;
  el.innerHTML = `<label for="lsel" style="margin-top:0">Bài học</label><select id="lsel" style="margin-bottom:14px">
    <option value="">Tất cả bài (${cards.length} thẻ)</option><option value="__hard" ${pick === '__hard' ? 'selected' : ''}>⭐ Từ khó (${cards.filter((c) => c.hard || (c.lapses || 0) >= 2).length})</option><option value="__recent" ${pick === '__recent' ? 'selected' : ''}>🕘 Vừa học (${cards.filter((c) => c.seen && rungOf(c) <= 1).length})</option>
    ${lessons.map((l) => `<option ${l === pick ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <div class="list">${G.map(([k, em, t, d, min, cnt]) => row(k, em, t, d, (cnt ? cnt(pool) : pool.length) >= min)).join('')}</div>
    ${pool.length < 4 ? '<p class="muted small">Cần ít nhất 4 từ để chơi trắc nghiệm và ghép từ.</p>' : ''}
    <div class="list" style="border-top:0">${row('gquiz', '📐', 'Luyện ngữ pháp', 'Gõ dạng đúng của động từ, so sánh…', (await all('cards')).some((c) => c.type === 'grammar'))}</div>
    <div class="section">Bài tập liên kết</div>
    <p class="muted small" style="margin-top:0">Trộn từ của nhiều bài và nhiều chủ đề để não tạo liên kết giữa các từ, nhớ lâu hơn học từng từ riêng lẻ.</p>
    <div class="list">${LINK_GAMES.map(([k, em, t, d, min]) => row(k, em, t, d, avail[k] >= min)).join('')}</div>
    ${lessons.length < 2 ? '<p class="muted small">“Xếp từ theo chủ đề” mở khi bạn có từ 2 bài trở lên.</p>' : ''}
    <p class="muted small">Chọn sai từ nào, từ đó sẽ quay lại phần Ôn tập hôm nay.</p>`;
  $('#lsel').onchange = async (e) => { await setMeta('gameLesson', e.target.value); viewGames(el); };
  el.querySelectorAll('[data-game]').forEach((b) => b.onclick = () => b.dataset.game === 'gquiz' ? startGameAll('gquiz', b.dataset.title) : startGame(b.dataset.game, LINK_GAMES.some((x) => x[0] === b.dataset.game) ? linkPool : pool, b.dataset.title));
}
function startGame(kind, pool, title) { game = GAMES[kind](pool); game.kind = kind; state.tab = 'games'; state.sub = kind; state.subTitle = title; render(); window.scrollTo(0, 0); }
// Lượt game trong ngày được thưởng đủ; sau đó một nửa; quá gấp đôi thì không thưởng (vẫn tính đã chơi)
const GAME_FULL_PER_DAY = 8;
// ratio: tỉ lệ làm đúng 0..1. Không đúng câu nào thì không thưởng, không tính nhiệm vụ.
async function endGame(el, title, detail, ratio = 1) {
  const g = game; if (!g || g.ended) return; g.ended = true; // chặn bấm đúp và lần vẽ lại
  const kd = g.kind; const linked = LINK_GAMES.some((x) => x[0] === kd);
  const r = Math.max(0, Math.min(1, +ratio || 0));
  const L = (await getMeta('log', {}))[dstr()] || {}; const played = (L.games || 0) + (L.linked || 0);
  const dim = played < GAME_FULL_PER_DAY ? 1 : played < 2 * GAME_FULL_PER_DAY ? 0.5 : 0;
  const coins = Math.round((g.coins ?? (linked ? 15 : 8)) * r * dim);
  const exp = Math.round((linked ? 12 : 8) * r * dim);
  if (r > 0 || kd === 'flash') { await tally('games'); await bump(linked ? 'linked' : 'games'); }
  await earn(coins);
  await award(kd === 'gquiz' ? 'gra' : kd === 'write' ? 'wri' : 'voc', exp, 'Xong bài');
  const nx = await nextStep();
  const rw = coins ? `+${coins} 🪙` : r === 0 ? (kd === 'flash' ? 'Lật thẻ không có thưởng. Ôn lại thẻ “Chưa nhớ” để nhận thưởng.' : 'Chưa có câu đúng nên chưa có thưởng') : 'Hôm nay đã chơi nhiều, lượt này không có thưởng';
  if (game !== g || !el.isConnected) return; // người học đã rời màn này
  el.innerHTML = `<div class="hero center" style="padding:28px 16px"><div style="font-size:2.4rem">🏁</div><div style="font-size:1.2rem;font-weight:600;margin-top:6px">${title}</div><p class="muted small">${detail}</p><div class="rwline">${rw}</div>
  <div class="row"><button class="btn grow" id="again">Chơi lại</button><button class="btn grow" id="back">Trò khác</button></div></div>${nextCard(nx)}`;
  const kind = g.kind, pool = g.pool;
  $('#again').onclick = () => { game = GAMES[kind](pool); game.kind = kind; game.render(el); };
  $('#back').onclick = () => go('games');
  bindNext(el, nx);
}
function matchGame(pool, pairs, hint) {
  const g = { pool, left: shuffle(pairs), right: shuffle(pairs), sel: null, done: new Set(), miss: 0, t0: Date.now() };
  g.render = (el) => {
    if (g.done.size === pairs.length) return endGame(el, `Hoàn thành trong ${Math.round((Date.now() - g.t0) / 1000)} giây`, `Ghép sai ${g.miss} lần`, pairs.length / (pairs.length + g.miss));
    el.innerHTML = `<p class="muted small">${hint}</p><div class="match">
    ${g.left.map((p, i) => `<button class="btn ${g.done.has(p.id) ? 'gone' : ''} ${g.sel === p.id ? 'sel' : ''}" data-l="${i}">${esc(p.l)}</button><button class="btn ${g.done.has(g.right[i].id) ? 'gone' : ''}" data-r="${i}">${esc(g.right[i].r)}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { const p = g.left[+b.dataset.l]; g.sel = p.id; speak(p.say || p.l); g.render(el); });
    el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
      if (!g.sel) return toast('Chọn ô bên trái trước');
      const r = g.right[+b.dataset.r];
      if (r.id === g.sel) { g.done.add(r.id); speak(r.say || r.l); g.sel = null; g.render(el); }
      else { g.miss++; markWeak(pairs.find((p) => p.id === g.sel)?.card); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    });
  };
  return g;
}
const GAMES = {
  gquiz(pool) {
    const g = { pool, list: weightedPick(pool, 8), i: 0, score: 0, res: null, val: '' };
    g.render = (el) => {
      const c = g.list[g.i]; if (!c) return endGame(el, `Đúng ${g.score}/${g.list.length}`, 'Ngữ pháp vững giúp tăng điểm cả Viết lẫn Nói.', g.score / g.list.length);
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" style="cursor:default;min-height:170px"><div class="muted small">${esc(c.note || 'Ngữ pháp')}</div><div class="front" style="font-size:1.3rem">${esc(c.front)}</div>
      <input type="text" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ dạng đúng" value="${esc(g.val)}" ${g.res ? 'disabled' : ''} style="margin-top:12px">
      ${g.res ? `<p style="font-weight:600;color:var(${g.res === 'ok' ? '--green' : '--red'})">${g.res === 'ok' ? '✓ Chính xác' : '✗ Đáp án: ' + esc(c.back)}</p>${c.explain ? `<div class="explain">${esc(c.explain)}</div>` : ''}` : ''}</div>
      <button class="btn primary block" id="go">${g.res ? 'Tiếp' : 'Kiểm tra'}</button>`;
      if (!g.res) { $('#ans').focus(); $('#ans').onkeydown = (e) => { if (e.key === 'Enter') $('#go').click(); }; }
      $('#go').onclick = async () => {
        if (g.res) { g.i++; g.res = null; g.val = ''; return g.render(el); }
        g.val = $('#ans').value; const ok = norm(g.val) === norm(c.back);
        if (ok) { g.score++; await bump('grammar'); await award('gra', 3); } else markWeak(c);
        g.res = ok ? 'ok' : 'bad'; g.render(el);
      };
    };
    return g;
  },
  flash(pool) {
    const g = { pool, list: weightedPick(pool, 20), i: 0, flipped: false, know: 0, again: [] };
    g.render = (el) => {
      const c = g.list[g.i];
      if (!c) { if (g.again.length) { g.list = g.again; g.again = []; g.i = 0; g.round2 = true; return g.render(el); } return endGame(el, 'Xong bộ thẻ', `Nhớ ngay: ${g.know} thẻ`, g.round2 ? 0.5 : 0); }
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" id="f"><div class="front">${esc(g.flipped ? c.back : c.front)} ${g.flipped ? '' : spk(c.front)}</div>
      ${g.flipped && c.example ? `<div class="ex">${esc(c.example)}</div>` : ''}<div class="muted small" style="margin-top:12px">Chạm để lật</div></div>
      <div class="row"><button class="btn grow" id="no">Chưa nhớ</button><button class="btn primary grow" id="yes">Nhớ rồi</button></div>`;
      $('#f').onclick = () => { g.flipped = !g.flipped; g.render(el); };
      $('#no').onclick = () => { markWeak(c); g.again.push(c); g.i++; g.flipped = false; g.render(el); };
      $('#yes').onclick = () => { g.know++; g.i++; g.flipped = false; g.render(el); };
    };
    return g;
  },
  quiz(pool) {
    const qs = weightedPick(pool, 10).map((c) => {
      const dir = Math.random() < 0.5; // true: Anh → Việt
      const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3);
      return { c, dir, opts: shuffle([c, ...others]) };
    });
    const g = { pool, qs, i: 0, score: 0, answered: null };
    g.render = (el) => {
      const q = g.qs[g.i]; if (!q) return endGame(el, `Đúng ${g.score}/${g.qs.length}`, g.score >= 8 ? 'Rất tốt!' : 'Các từ sai đã được đưa vào phần Ôn tập hôm nay.', g.score / g.qs.length);
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.qs.length) * 100}%"></i></div>
      <div class="card flash" style="min-height:150px;cursor:default"><div class="muted small">${q.dir ? 'Nghĩa của' : 'Từ tiếng Anh nào nghĩa là'}</div><div class="front" style="font-size:1.4rem">${esc(q.dir ? q.c.front : q.c.back)} ${q.dir ? spk(q.c.front) : ''}</div></div>
      <div class="opts">${q.opts.map((o, k) => {
        const cls = g.answered == null ? '' : o === q.c ? 'right' : k === g.answered ? 'wrong' : '';
        return `<button class="btn opt ${cls}" data-k="${k}">${esc(q.dir ? o.back : o.front)}</button>`;
      }).join('')}</div>
      ${g.answered != null ? `${q.c.example ? `<p class="ex small">${esc(q.c.example)}</p>` : ''}<button class="btn primary block" style="margin-top:10px" id="next">Tiếp</button>` : ''}`;
      if (g.answered == null) el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { g.answered = +b.dataset.k; if (q.opts[g.answered] === q.c) g.score++; else markWeak(q.c); speak(q.c.front); g.render(el); });
      else $('#next').onclick = () => { g.i++; g.answered = null; g.render(el); };
    };
    return g;
  },
  match(pool) {
    return matchGame(pool, weightedPick(pool, 6).map((c) => ({ id: c.id, l: c.front, r: c.back, card: c })), 'Chạm 1 từ bên trái rồi chạm nghĩa đúng bên phải.');
  },
  spell(pool) {
    const g = { pool, list: weightedPick(pool, 10), i: 0, score: 0, result: null };
    g.render = (el) => {
      const c = g.list[g.i]; if (!c) return endGame(el, `Viết đúng ${g.score}/${g.list.length}`, 'Nghe và viết giúp nhớ cả âm lẫn chính tả.', g.score / g.list.length);
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" style="cursor:default;min-height:180px"><div><button class="btn primary" id="play">▶ Nghe</button></div>
      <p class="muted small">Gợi ý nghĩa: ${esc(c.back)}</p>
      <input type="text" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ bạn nghe được" ${g.result ? 'disabled' : ''}>
      ${g.result ? `<p style="font-weight:600;color:var(${g.result === 'ok' ? '--green' : '--red'})">${g.result === 'ok' ? '✓ Chính xác' : '✗ Đáp án: ' + esc(c.front)}</p>` : ''}</div>
      <button class="btn primary block" id="go">${g.result ? 'Tiếp' : 'Kiểm tra'}</button>`;
      $('#play').onclick = () => speak(c.front, 0.8);
      if (!g.result) { setTimeout(() => speak(c.front, 0.8), 250); $('#ans').focus(); $('#ans').onkeydown = (e) => { if (e.key === 'Enter') $('#go').click(); }; }
      $('#go').onclick = () => {
        if (g.result) { g.i++; g.result = null; return g.render(el); }
        const ok = norm($('#ans').value) === norm(c.front); if (ok) g.score++; else markWeak(c); g.result = ok ? 'ok' : 'bad'; g.render(el);
      };
    };
    return g;
  },
  // Điền nhiều từ (nhiều bài) vào một đoạn
  cloze(pool) {
    const cands = pool.filter((c) => findTerm(c.example, c.front));
    const byLesson = {}; weightedPick(cands, cands.length).forEach((c) => (byLesson[c.lesson] ||= []).push(c));
    const picked = []; const groups = Object.values(byLesson);
    for (let i = 0; picked.length < Math.min(6, cands.length) && i < 50; i++) { const gr = groups[i % groups.length]; if (gr.length) picked.push(gr.shift()); }
    const items = shuffle(picked).map((c) => ({ c, ...findTerm(c.example, c.front) }));
    const bank = shuffle(items.map((x) => x.c.front));
    const g = { pool, items, picks: {}, done: false };
    g.render = (el) => {
      let score = 0;
      const body = items.map((x, i) => {
        const ok = norm(g.picks[i] || '') === norm(x.c.front); if (g.done && ok) score++;
        const sel = `<select data-i="${i}" style="display:inline-block;width:auto;min-height:32px;padding:2px 6px;margin:2px 0;${g.done ? `border-color:var(${ok ? '--green' : '--red'})` : ''}" ${g.done ? 'disabled' : ''}><option value="">— chọn —</option>${bank.map((b) => `<option ${g.picks[i] === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
        return `<p>${i + 1}. ${esc(x.before)}${sel}${esc(x.after)}${g.done && !ok ? ` <span class="small" style="color:var(--red)">→ ${esc(x.answer)}</span>` : ''}</p>`;
      }).join('');
      el.innerHTML = `<div class="callout"><div class="ci">🧠</div><div class="grow small">Ngân hàng từ: ${bank.map((b) => `<span class="tag">${esc(b)}</span>`).join(' ')}<br>Trong câu, từ có thể cần đổi dạng.</div></div>
      <div class="passage" style="font-size:1rem">${body}</div>
      ${g.done ? `<p style="font-weight:600">Đúng ${score}/${items.length}</p><button class="btn primary block" id="fin">Xong</button>` : '<button class="btn primary block" id="chk">Kiểm tra</button>'}`;
      el.querySelectorAll('select[data-i]').forEach((s) => s.onchange = () => { g.picks[s.dataset.i] = s.value; });
      $('#chk') && ($('#chk').onclick = () => { g.done = true; items.forEach((x, i) => { if (norm(g.picks[i] || '') !== norm(x.c.front)) markWeak(x.c); }); g.render(el); });
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Xong bài điền từ', 'Câu từ nhiều bài khác nhau giúp bạn dùng từ trong ngữ cảnh.', items.length ? score / items.length : 0));
    };
    return g;
  },
  cmatch(pool) {
    const seen = new Set(); const pairs = [];
    for (const c of weightedPick(pool.filter((x) => x.type === 'colloc' && x.front.includes(' ')), 40)) {
      const w = c.front.split(/\s+/); let k = w.findIndex((x) => !SKIP_WORDS.has(x.toLowerCase())); if (k < 0 || k === w.length - 1) k = 0;
      const l = w.slice(0, k + 1).join(' '), r = w.slice(k + 1).join(' ');
      if (!r || seen.has(norm(l)) || seen.has(norm(r))) continue; seen.add(norm(l)); seen.add(norm(r));
      pairs.push({ id: c.id, l, r, say: c.front, card: c }); if (pairs.length === 6) break;
    }
    return matchGame(pool, pairs, 'Ghép phần đầu với phần sau để thành collocation đúng.');
  },
  write(pool) {
    const g = { pool, set: null, text: '', checked: false };
    const newSet = () => { const by = {}; weightedPick(pool.filter((c) => c.seen).length >= 3 ? pool.filter((c) => c.seen) : pool, 60).forEach((c) => (by[c.lesson] ||= []).push(c)); const gs = shuffle(Object.values(by)); const out = []; for (let i = 0; out.length < 3 && i < 30; i++) { const gr = gs[i % gs.length]; if (gr.length) out.push(gr.shift()); } g.set = out; g.text = ''; g.checked = false; };
    newSet();
    g.render = (el) => {
      const used = g.set.map((c) => !!findTerm(g.text, c.front));
      el.innerHTML = `<p class="muted small" style="margin-top:0">Viết 1–3 câu tiếng Anh dùng cả 3 từ dưới đây (hoặc nói to trước rồi viết lại). Đây là cách nối các chủ đề lại với nhau.</p>
      <div class="list" style="margin-bottom:12px">${g.set.map((c, i) => `<div class="item row"><span style="font-weight:600">${g.checked ? (used[i] ? '✅ ' : '⬜ ') : ''}${esc(c.front)}</span><span class="muted small grow">${esc(c.back)}</span><span class="tag">${esc(c.lesson)}</span></div>`).join('')}</div>
      <textarea id="wt" style="font-family:var(--font);font-size:1rem;min-height:120px" placeholder="Ví dụ: My supportive family helps me make decisions about my curriculum.">${esc(g.text)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary grow" id="chk">Kiểm tra từ đã dùng</button><button class="btn grow" id="nw">Bộ từ khác</button></div>
      ${g.checked ? `<div class="callout blue" style="margin-top:12px"><div class="ci">💬</div><div class="grow small">${used.every(Boolean) ? 'Đủ cả 3 từ! ' : 'Còn thiếu từ chưa dùng. '}App chỉ kiểm tra bạn đã dùng từ chưa, không chấm ngữ pháp. Muốn được sửa câu, bấm sao chép rồi dán gửi Claude trong dự án.</div></div>
      <div class="row"><button class="btn grow" id="cp">Sao chép để gửi Claude</button><button class="btn primary grow" id="fin">Xong</button></div>` : ''}`;
      $('#wt').oninput = (e) => { g.text = e.target.value; };
      $('#chk').onclick = async () => { g.text = $('#wt').value; if (!g.text.trim()) return toast('Hãy viết ít nhất một câu'); g.checked = true; g.render(el); };
      $('#nw').onclick = () => { newSet(); g.render(el); };
      $('#cp') && ($('#cp').onclick = async () => { const t = `Chấm giúp tôi câu IELTS này (từ cần dùng: ${g.set.map((c) => c.front).join(', ')}):\n${g.text}`; try { await navigator.clipboard.writeText(t); toast('Đã sao chép'); } catch { toast('Không sao chép được, hãy bôi đen để copy'); } });
      $('#fin') && ($('#fin').onclick = async () => {
        if (g.ended) return; const n = used.filter(Boolean).length;
        if (n) await updateMeta('writings', (w) => [...w, { at: Date.now(), words: g.set.map((c) => c.front), text: g.text }].slice(-200), []);
        endGame(el, 'Đã viết xong', 'Dùng từ trong câu của chính mình là cách nhớ sâu nhất.', n / g.set.length);
      });
    };
    return g;
  },
  sort(pool) {
    const by = {}; pool.forEach((c) => (by[c.lesson] ||= []).push(c));
    const ls = shuffle(Object.keys(by)).slice(0, 3); const items = [];
    for (let i = 0; items.length < 8 && i < 40; i++) { const l = ls[i % ls.length]; const c = weightedPick(by[l].filter((x) => !items.includes(x)), 1)[0]; if (c) items.push(c); }
    const g = { pool, items: shuffle(items), picks: {}, done: false };
    g.render = (el) => {
      let score = 0;
      el.innerHTML = `<p class="muted small" style="margin-top:0">Mỗi từ thuộc chủ đề (bài) nào? Gắn từ vào đúng chủ đề giúp bạn nhớ từ theo nhóm.</p>
      <div class="list">${g.items.map((c, i) => { const ok = g.picks[i] === c.lesson; if (g.done && ok) score++; return `<div class="item"><div class="row"><span style="font-weight:600">${esc(c.front)}</span><span class="muted small grow">${esc(c.back)}</span></div>
        <select data-i="${i}" style="margin-top:6px;${g.done ? `border-color:var(${ok ? '--green' : '--red'})` : ''}" ${g.done ? 'disabled' : ''}><option value="">— chọn chủ đề —</option>${ls.map((l) => `<option ${g.picks[i] === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${g.done && !ok ? `<div class="small" style="color:var(--red)">→ ${esc(c.lesson)}</div>` : ''}</div>`; }).join('')}</div>
      ${g.done ? `<p style="font-weight:600">Đúng ${score}/${g.items.length}</p><button class="btn primary block" id="fin">Xong</button>` : '<button class="btn primary block" id="chk" style="margin-top:10px">Kiểm tra</button>'}`;
      el.querySelectorAll('select[data-i]').forEach((s) => s.onchange = () => { g.picks[s.dataset.i] = s.value; });
      $('#chk') && ($('#chk').onclick = () => { g.done = true; g.items.forEach((c, i) => { if (g.picks[i] !== c.lesson) markWeak(c); }); g.render(el); });
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Xong phần xếp chủ đề', 'Nhớ từ theo nhóm chủ đề giúp bạn lấy từ nhanh hơn khi nói và viết.', g.items.length ? score / g.items.length : 0));
    };
    return g;
  },
};

/* ---------------- Nghe · Đọc ---------------- */
/* ================= Game từ vựng mới ================= */
const BOSSES = [['👹', 'Quỷ Quên Lãng'], ['🐙', 'Bạch tuộc Lười Biếng'], ['🦂', 'Bọ cạp Phân Tâm'], ['🐲', 'Rồng Trì Hoãn'], ['👻', 'Bóng ma Ngại Nói']];
const singleWord = (c) => /^[a-z]{3,12}$/i.test(String(c.front).trim());
function mcq(pool, c) {
  const dir = Math.random() < 0.6;
  const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back) && norm(x.front) !== norm(c.front))).slice(0, 3);
  return { c, dir, opts: shuffle([c, ...others]) };
}
Object.assign(GAMES, {
  // Đúng hay sai 60 giây, combo nhân điểm
  tf(pool) {
    const g = { pool, score: 0, combo: 0, best: 0, t0: 0, n: 0, q: null, over: false, flash: '' };
    const newQ = () => { const c = weightedPick(pool, 1)[0]; const real = Math.random() < 0.5; const o = real ? c : shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back)))[0] || c; g.q = { c, shown: o.back, ok: o === c }; };
    const left = () => Math.max(0, 60 - Math.floor((Date.now() - g.t0) / 1000));
    g.render = (el) => {
      if (!g.t0) {
        g.t0 = Date.now(); newQ();
        clearInterval(GAMES.tfTimer); GAMES.tfTimer = setInterval(async () => {
          const t = document.getElementById('tfl'); if (!t) return clearInterval(GAMES.tfTimer);
          const l = left(); t.textContent = l + 's'; const bar = document.getElementById('tfb'); if (bar) bar.style.width = (l / 60) * 100 + '%';
          if (l <= 0 && !g.over) { g.over = true; clearInterval(GAMES.tfTimer); await bump('tfbest', g.score, true); g.coins = Math.min(60, 5 + Math.floor(g.score / 25)); endGame(el, `${g.score} điểm`, `Trả lời ${g.n} câu · combo cao nhất x${g.best}`, g.score > 0 ? 1 : 0); }
        }, 250);
      }
      el.innerHTML = `<div class="row" style="margin-bottom:6px"><span class="tag" id="tfl">${left()}s</span><span class="grow"></span><span class="tag ${g.combo >= 5 ? 'purple' : 'yellow'}">Combo x${g.combo}</span><b style="font-size:1.2rem;min-width:52px;text-align:right">${g.score}</b></div>
      <div class="progress"><i id="tfb" style="width:${(left() / 60) * 100}%"></i></div>
      <div class="card flash ${g.flash}" style="cursor:default;min-height:170px"><div class="front" style="font-size:1.5rem">${esc(g.q.c.front)}</div><div class="muted">nghĩa là</div><div style="font-size:1.15rem;font-weight:600;margin-top:4px">${esc(g.q.shown)}</div></div>
      <div class="row"><button class="btn grow tfb" data-a="0" style="min-height:56px">✗ Sai</button><button class="btn primary grow tfb" data-a="1" style="min-height:56px">✓ Đúng</button></div>
      <p class="muted small">Đúng liên tiếp để tăng combo. Mỗi câu đúng: 10 điểm + 2 × combo.</p>`;
      el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
        if (g.over) return; const right = (b.dataset.a === '1') === g.q.ok; g.n++;
        if (right) { g.combo++; g.best = Math.max(g.best, g.combo); g.score += 10 + 2 * Math.min(g.combo, 10); g.flash = 'okf'; }
        else { g.combo = 0; markWeak(g.q.c); g.flash = 'badf'; toast(`${g.q.c.front} = ${g.q.c.back}`, 1400); }
        newQ(); g.render(el);
      });
    };
    return g;
  },
  // Xếp chữ cái thành từ
  scramble(pool) {
    const cands = pool.filter(singleWord);
    const g = { pool, list: weightedPick(cands, 8), i: 0, score: 0, picked: [], tiles: null, res: null, hint: false };
    g.render = (el) => {
      const c = g.list[g.i];
      if (!c) { g.coins = 4 + g.score * 3; return endGame(el, `Xếp đúng ${g.score}/${g.list.length}`, 'Xếp chữ giúp nhớ chính tả từng từ.', g.score ? 1 : 0); }
      const word = c.front.trim().toLowerCase();
      if (!g.tiles) { let t, k = 0; do { t = shuffle([...word]); } while (t.join('') === word && ++k < 10); g.tiles = t; g.picked = []; }
      const cur = g.picked.map((i) => g.tiles[i]).join('');
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" style="cursor:default;min-height:150px"><div class="muted small">Xếp các chữ thành từ có nghĩa</div><div style="font-size:1.2rem;font-weight:600;margin:4px 0">${esc(c.back)}</div>${c.ipa ? `<div class="muted small">${esc(c.ipa)}</div>` : ''}
        <div class="slots">${[...word].map((ch, i) => `<span class="${g.res ? (g.res === 'ok' ? 'ok' : 'bad') : ''}">${esc(cur[i] || (g.hint && i === 0 ? ch : ''))}</span>`).join('')}</div>
        ${g.res === 'bad' ? `<p style="color:var(--red);font-weight:600;margin:8px 0 0">Đáp án: ${esc(c.front)}</p>` : g.res === 'ok' ? '<p style="color:var(--green);font-weight:600;margin:8px 0 0">✓ Chính xác</p>' : ''}</div>
      <div class="tiles">${g.tiles.map((ch, i) => `<button class="btn" data-t="${i}" ${g.picked.includes(i) || g.res ? 'disabled' : ''}>${esc(ch)}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px">${g.res ? '<button class="btn primary grow" id="nx">Tiếp</button>' : `<button class="btn grow" id="undo">⌫ Xoá</button><button class="btn grow" id="hn">Gợi ý chữ đầu</button><button class="btn grow" id="sp">🔊</button>`}</div>`;
      el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
        g.picked.push(+b.dataset.t); const w = g.picked.map((i) => g.tiles[i]).join('');
        if (w.length === word.length) { g.res = w === word ? 'ok' : 'bad'; if (g.res === 'ok') g.score++; else markWeak(c); speak(c.front); }
        g.render(el);
      });
      $('#undo') && ($('#undo').onclick = () => { g.picked.pop(); g.render(el); });
      $('#hn') && ($('#hn').onclick = () => { g.hint = true; g.render(el); });
      $('#sp') && ($('#sp').onclick = () => speak(c.front));
      $('#nx') && ($('#nx').onclick = () => { g.i++; g.tiles = null; g.res = null; g.hint = false; g.render(el); });
    };
    return g;
  },
  // Lật thẻ tìm cặp từ – nghĩa
  memory(pool) {
    const pairs = weightedPick(pool, 6);
    const tiles = shuffle(pairs.flatMap((c) => [{ id: c.id, t: c.front, en: true, c }, { id: c.id, t: c.back, c }]));
    const g = { pool, tiles, open: [], done: new Set(), moves: 0, lock: false, t0: Date.now() };
    g.render = (el) => {
      if (g.done.size === pairs.length) { const extra = Math.max(0, g.moves - pairs.length); g.coins = Math.max(5, 25 - extra * 2); return endGame(el, `Xong trong ${g.moves} lượt lật`, `${Math.round((Date.now() - g.t0) / 1000)} giây · ít lượt hơn thì thưởng nhiều vàng hơn`); }
      el.innerHTML = `<div class="row muted small" style="margin-bottom:8px"><span class="grow">Lật 2 thẻ, tìm cặp từ – nghĩa</span><span>Lượt: <b>${g.moves}</b></span></div>
      <div class="mem">${g.tiles.map((x, i) => { const up = g.open.includes(i) || g.done.has(x.id); return `<button class="mt ${up ? 'up' : ''} ${g.done.has(x.id) ? 'got' : ''}" data-m="${i}">${up ? `<span class="${x.en ? 'en' : ''}">${esc(x.t)}</span>` : '?'}</button>`; }).join('')}</div>`;
      el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
        const i = +b.dataset.m; const x = g.tiles[i];
        if (g.lock || g.open.includes(i) || g.done.has(x.id)) return;
        if (x.en) speak(x.t);
        g.open.push(i);
        if (g.open.length === 2) {
          g.moves++; const [a, b2] = g.open.map((k) => g.tiles[k]);
          if (a.id === b2.id) { g.done.add(a.id); g.open = []; }
          else { g.lock = true; markWeak(a.c); setTimeout(() => { g.open = []; g.lock = false; g.render(el); }, 900); }
        }
        g.render(el);
      });
    };
    return g;
  },
  // Đánh boss: trả lời đúng để gây sát thương
  boss(pool) {
    const h0 = 3; const [em, name] = BOSSES[Math.floor(Math.random() * BOSSES.length)];
    const g = { pool, em, name, hp: 150, max: 150, hearts: h0, lost: 0, combo: 0, q: mcq(pool, weightedPick(pool, 1)[0]), ans: null, elim: [], log: '', hits: 0, inv: null };
    g.render = async (el) => {
      if (!g.inv) g.inv = await inv();
      if (g.hp <= 0 || g.hearts <= 0) {
        const win = g.hp <= 0;
        if (win) { await bump('boss'); await tally('boss'); if (!g.lost) await bump('bossPerfect'); g.coins = 40 + g.hearts * 10; if (Math.random() < 0.35) { await addItem('chest'); g.drop = true; } }
        else g.coins = 0;
        return endGame(el, win ? `Hạ ${g.name}!` : `${g.name} đã thắng`, win ? `Còn ${g.hearts} ❤️${g.drop ? ' · rơi ra 1 🎁 rương!' : ''}` : 'Các từ trả lời sai đã vào phần Ôn tập. Thử lại nhé!', win ? 1 : 0);
      }
      const q = g.q;
      el.innerHTML = `<div class="boss"><div class="bem ${g.log === 'hit' ? 'hit' : ''}">${g.em}</div><div class="grow"><div style="font-weight:700">${g.name}</div>
        <div class="hpbar"><i style="width:${(g.hp / g.max) * 100}%"></i></div><div class="muted small">${g.hp}/${g.max} HP</div></div></div>
      <div class="row" style="margin:8px 0"><span>${'❤️'.repeat(g.hearts)}${'🤍'.repeat(Math.max(0, h0 - g.hearts))}</span><span class="grow"></span><span class="tag yellow">Combo x${g.combo}</span></div>
      <div class="card flash" style="min-height:120px;cursor:default"><div class="muted small">${q.dir ? 'Nghĩa của' : 'Từ tiếng Anh nào nghĩa là'}</div><div class="front" style="font-size:1.35rem">${esc(q.dir ? q.c.front : q.c.back)} ${q.dir ? spk(q.c.front) : ''}</div>${g.dmg ? `<div class="dmg">${g.dmg}</div>` : ''}</div>
      <div class="opts">${q.opts.map((o, k) => { const cls = g.ans == null ? '' : o === q.c ? 'right' : k === g.ans ? 'wrong' : ''; const gone = g.elim.includes(k) && g.ans == null; return `<button class="btn opt ${cls}" data-k="${k}" ${gone || g.ans != null ? 'disabled' : ''} style="${gone ? 'opacity:.25' : ''}">${esc(q.dir ? o.back : o.front)}</button>`; }).join('')}</div>
      <div class="row" style="margin-top:10px">${g.ans == null ? `<button class="btn grow" id="hint" ${g.inv.hint ? '' : 'disabled'}>💡 Gợi ý (${g.inv.hint})</button><button class="btn grow" id="heal" ${g.inv.heart && g.hearts < h0 ? '' : 'disabled'}>❤️ Hồi máu (${g.inv.heart})</button>` : '<button class="btn primary grow" id="nx">Tiếp</button>'}</div>`;
      el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
        g.ans = +b.dataset.k; speak(q.c.front);
        if (q.opts[g.ans] === q.c) { g.combo++; const crit = Math.random() < 0.15; const d = (14 + 3 * Math.min(g.combo, 6)) * (crit ? 2 : 1); g.hp = Math.max(0, g.hp - d); g.dmg = `${crit ? 'CHÍ MẠNG! ' : ''}-${d}`; g.log = 'hit'; }
        else { g.combo = 0; g.hearts--; g.lost++; g.dmg = ''; g.log = ''; markWeak(q.c); }
        g.render(el);
      });
      $('#hint') && ($('#hint').onclick = async () => { if (!(await useItem('hint'))) return; g.inv.hint--; g.elim = shuffle(q.opts.map((o, k) => k).filter((k) => q.opts[k] !== q.c)).slice(0, 2); g.render(el); });
      $('#heal') && ($('#heal').onclick = async () => { if (!(await useItem('heart'))) return; g.inv.heart--; g.hearts++; g.render(el); });
      $('#nx') && ($('#nx').onclick = () => { g.q = mcq(pool, weightedPick(pool, 1)[0]); g.ans = null; g.elim = []; g.dmg = ''; g.log = ''; g.render(el); });
    };
    return g;
  },
});

/* ---------------- Tháp thử thách ---------------- */
// Mỗi tầng 1 quái: đủ số câu đúng là qua tầng. 3 tim mỗi lượt leo; hết tim thì lần sau leo lại từ mốc gần nhất.
// Thưởng CHỈ khi lên tầng chưa từng qua (không cày lại tầng cũ). Câu sai đưa từ về phần Ôn tập.
const TOWER = {
  hearts: 3, checkpoint: 5, hits: 3, bossHits: 6, bossEvery: 10,
  mobs: [ // [từ tầng, các con quái] — hình trong assets/monsters
    [1, ['kd-slime', 'slime', 'kd-bat']],
    [5, ['kd-spider', 'kd-crab', 'goblin', 'bat']],
    [11, ['kd-ghost', 'skeleton', 'kd-cultist']],
  ],
  bosses: ['kd-mimic', 'kd-ogre', 'boss-dragon'],
};
let monsterInfo = null;
async function monsters() {
  if (monsterInfo) return monsterInfo;
  try { const m = await (await fetch('./assets/monsters/index.json')).json(); monsterInfo = Object.fromEntries(m.items.map((x) => [x.id, x])); }
  catch { monsterInfo = {}; }
  return monsterInfo;
}
const towerStart = (best) => Math.floor(best / TOWER.checkpoint) * TOWER.checkpoint + 1; // mốc gần nhất đã đạt
function towerMob(f, info) {
  const boss = f % TOWER.bossEvery === 0;
  const ids = boss ? TOWER.bosses : TOWER.mobs.filter(([from]) => f >= from).pop()[1];
  const id = ids[(boss ? f / TOWER.bossEvery - 1 : f * 7) % ids.length];
  const x = info[id] || { id, file: `monsters/${id}.svg`, en: id, name: id };
  const hp = boss ? TOWER.bossHits : TOWER.hits;
  return { id, file: x.file, en: x.en || id, name: x.name || id, boss, hp, max: hp };
}
function towerQ(g) {
  const f = g.floor; const kinds = ['mean'];
  if (f > 10) kinds.push('word');
  if (f > 20 && 'speechSynthesis' in window) kinds.push('listen');
  if (f > 20 && g.gpool.length >= 4) kinds.push('gram');
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const pool = kind === 'gram' ? g.gpool : g.pool;
  const c = weightedPick(pool, 1)[0];
  const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back) && norm(x.front) !== norm(c.front))).slice(0, 3);
  return { kind, c, opts: shuffle([c, ...others]) };
}
Object.assign(GAMES, {
  tower(pool) {
    const g = { pool, gpool: null, phase: 'intro', floor: 1, best: 0, hearts: TOWER.hearts, combo: 0, mob: null, q: null, ans: null, gained: { gold: 0, gems: 0, chest: 0, floors: 0, bosses: 0 }, busy: false };
    const clearFloor = async () => {
      const f = g.floor; const isNew = f > g.best;
      if (isNew) {
        g.best = f; g.gained.floors++;
        await updateMeta('tower', (t) => { t.best = Math.max(t.best || 0, f); t.runs = t.runs || 0; }, {});
        const gold = 4 + Math.ceil(f / 3); g.gained.gold += gold;
        if (g.mob.boss) { g.gained.bosses++; g.gained.gems++; g.gained.chest++; await grant({ sk: 'voc', exp: 10 + Math.ceil(f / 2), gold: 40 + 2 * f + gold, gems: 1, chest: 1 }, `👑 Hạ boss tầng ${f}`, { em: '👑', title: 'HẠ BOSS' }); await bump('boss'); await tally('boss'); }
        else { await earn(gold); await award('voc', 4, `Qua tầng ${f}`); }
      } else toast(`Qua tầng ${f} (đã qua trước đây, không có thưởng)`);
      g.floor++; g.mob = towerMob(g.floor, g.info); g.q = towerQ(g);
    };
    const endRun = async () => {
      g.phase = 'over';
      await updateMeta('tower', (t) => { t.runs = (t.runs || 0) + 1; t.last = dstr(); }, {});
      if (g.gained.floors) { await tally('games'); await bump('games'); }
    };
    g.render = async (el) => {
      if (!g.info) {
        g.info = await monsters(); g.gpool = (await all('cards')).filter((c) => c.type === 'grammar' && c.back);
        g.best = (await getMeta('tower', {})).best || 0;
      }
      // Sân khấu: tường gạch + 2 đèn + cờ, nền đổi màu theo nhóm tầng, viền đỏ khi gặp boss
      const tier = g.floor > 20 ? 3 : g.floor > 10 ? 2 : 1;
      const stage = (inner, cls = '') => `<div class="tw-stage t${tier} ${cls}"><div class="tw-wall"></div>
        <span class="tw-torch l"><img src="./assets/decorations/lantern.svg" alt=""></span><span class="tw-torch r"><img src="./assets/decorations/lantern.svg" alt=""></span>
        <img class="tw-banner" src="./assets/decorations/banner.svg" alt=""><i class="tw-mote m1"></i><i class="tw-mote m2"></i><i class="tw-mote m3"></i>${inner}<div class="tw-vig"></div></div>`;
      const unit = (img, cls = '') => `<div class="tw-unit ${cls}">${img}<i class="tw-shadow"></i></div>`;
      const hero = (cls = '') => unit(`<img class="tw-hero" src="./assets/characters/kd-knight.png" alt="">`, `me ${cls}`);
      if (g.phase === 'intro') {
        const start = towerStart(g.best);
        el.innerHTML = stage(`<div class="tw-floor">🗼 Tầng ${start}</div>${hero()}${unit(`<img class="tw-mob door" src="./assets/map-tiles/kd-door.png" alt="">`, 'foe')}`) + `
          <div class="card"><div style="font-weight:700;font-size:1.1rem">🗼 Tháp thử thách</div>
          <p class="small" style="margin:6px 0">Tầng cao nhất đã qua: <b>${g.best}</b>. Lượt này bắt đầu từ tầng <b>${start}</b>.</p>
          <ul class="small muted" style="margin:0;padding-left:18px">
            <li>Mỗi tầng một con quái: ${TOWER.hits} câu đúng là hạ. Tầng ${TOWER.bossEvery}, ${TOWER.bossEvery * 2}… là boss (${TOWER.bossHits} câu).</li>
            <li>Bạn có ${TOWER.hearts} ❤️. Sai mất 1 tim, từ sai quay về phần Ôn tập.</li>
            <li>Tầng 11+ hỏi ngược (cho nghĩa, chọn từ); tầng 21+ thêm câu nghe và ngữ pháp.</li>
            <li>Chỉ tầng mới có thưởng. Mốc lưu cứ ${TOWER.checkpoint} tầng.</li></ul></div>
          <button class="btn primary block" id="go">Bắt đầu leo</button>`;
        $('#go').onclick = () => { g.floor = start; g.mob = towerMob(g.floor, g.info); g.q = towerQ(g); g.phase = 'fight'; g.fx = 'enter'; g.render(el); };
        return;
      }
      if (g.phase === 'over') {
        const r = g.gained;
        el.innerHTML = stage(`<div class="tw-floor">Tầng ${g.floor}</div>${hero('down')}${unit(`<img class="tw-mob ${g.mob.boss ? 'boss' : ''}" src="./assets/${esc(g.mob.file)}" alt="">`, 'foe')}`, 'over') + `
          <div class="hero center" style="padding:18px 12px"><div style="font-size:1.2rem;font-weight:700">Dừng ở tầng ${g.floor}</div>
          <p class="muted small">Tầng cao nhất: ${g.best}. Lần sau bắt đầu từ tầng ${towerStart(g.best)}.</p>
          <div class="rwline">${r.floors ? `${r.floors} tầng mới · +${r.gold} 🪙${r.gems ? ` · +${r.gems} 💎` : ''}${r.chest ? ` · +${r.chest} 🎁` : ''}` : 'Chưa lên tầng mới nên chưa có thưởng'}</div>
          <div class="row"><button class="btn grow" id="again">Leo lại</button><button class="btn grow" id="back">Trò khác</button></div></div>
          <p class="muted small">Các từ trả lời sai đã vào phần Ôn tập hôm nay.</p>`;
        $('#again').onclick = () => { Object.assign(g, { phase: 'intro', hearts: TOWER.hearts, combo: 0, ans: null, gained: { gold: 0, gems: 0, chest: 0, floors: 0, bosses: 0 } }); g.render(el); };
        $('#back').onclick = () => go('games');
        return;
      }
      const { mob, q } = g; const listen = q.kind === 'listen';
      const prompt = { mean: ['Nghĩa của', q.c.front], word: ['Từ tiếng Anh nào nghĩa là', q.c.back], listen: ['Nghe rồi chọn từ đúng', '🔊'], gram: ['Chọn đáp án đúng', q.c.front] }[q.kind];
      const optText = (o) => (q.kind === 'mean' || q.kind === 'gram' ? o.back : o.front);
      // Hiệu ứng của lượt vừa trả lời: g.fx = 'hit' | 'kill' | 'miss' | 'enter' (chỉ chạy một lần rồi xoá)
      const fx = g.fx; g.fx = null;
      const nextCp = Math.ceil((g.floor + 1) / TOWER.checkpoint) * TOWER.checkpoint;
      const coins = fx === 'kill' && g.floor > g.best ? [1, 2, 3, 4, 5].map((k) => `<img class="tw-coin c${k}" src="./assets/items/kd-coin.png" alt="">`).join('') : '';
      const pips = Array.from({ length: mob.max }, (_, k) => `<i class="${k < mob.hp ? 'on' : ''}"></i>`).join('');
      el.innerHTML = stage(`<div class="tw-floor">Tầng ${g.floor}</div><div class="tw-cp">🚩 ${nextCp}</div>${mob.boss ? '<div class="tw-bosstag">BOSS</div>' : ''}
          ${hero(fx === 'hit' || fx === 'kill' ? 'atk' : fx === 'miss' ? 'hurt' : '')}
          <div class="tw-foe ${fx === 'enter' ? 'enter' : ''}">
            <div class="tw-name" data-say="${esc(mob.en)}">${esc(mob.en)} <span>${esc(mob.name)}</span></div>
            <div class="tw-hp ${mob.boss ? 'boss' : ''}">${pips}</div>
            ${unit(`<img class="tw-mob ${mob.boss ? 'boss' : ''}" src="./assets/${esc(mob.file)}" alt="${esc(mob.name)}">`, `foe ${fx === 'hit' ? 'hit' : fx === 'kill' ? 'die' : fx === 'miss' ? 'lunge' : ''}`)}
            ${fx === 'hit' || fx === 'kill' ? `<i class="tw-slash"></i><b class="tw-dmg">${g.combo >= 3 ? 'Combo!' : '−1'}</b>` : ''}${fx === 'kill' ? '<b class="tw-dmg ko">Hạ gục!</b>' : ''}${coins}
          </div>${fx === 'miss' ? '<b class="tw-dmg bad">−❤️</b>' : ''}`, `${mob.boss ? 'boss' : ''} ${fx === 'miss' ? 'shake' : ''}`) + `
        <div class="row small" style="margin:8px 0"><span class="tw-hearts">${'❤️'.repeat(g.hearts)}${fx === 'miss' ? '<span class="lost">💔</span>' : ''}${'🤍'.repeat(Math.max(0, TOWER.hearts - g.hearts - (fx === 'miss' ? 1 : 0)))}</span><span class="grow"></span><span class="muted">Cao nhất: ${g.best}</span>${g.combo > 1 ? `<span class="tag yellow">Combo x${g.combo}</span>` : ''}</div>
        <div class="card flash" style="min-height:96px;cursor:default"><div class="muted small">${prompt[0]}</div>
          <div class="front" style="font-size:${q.kind === 'gram' ? '1.05' : '1.3'}rem">${listen ? `<button class="btn" id="play">🔊 Nghe lại</button>` : `${esc(prompt[1])} ${q.kind === 'mean' ? spk(q.c.front) : ''}`}</div></div>
        <div class="opts">${q.opts.map((o, k) => { const cls = g.ans == null ? '' : o === q.c ? 'right' : k === g.ans ? 'wrong' : ''; return `<button class="btn opt ${cls}" data-k="${k}" ${g.ans != null ? 'disabled' : ''}>${esc(optText(o))}</button>`; }).join('')}</div>
        ${g.ans != null ? '<button class="btn primary block" id="nx" style="margin-top:10px">Tiếp</button>' : ''}`;
      if (listen) { $('#play').onclick = () => speak(q.c.front); if (g.ans == null && !q.played) { q.played = true; setTimeout(() => speak(q.c.front), 250); } }
      el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
        if (g.ans != null) return; g.ans = +b.dataset.k;
        if (q.opts[g.ans] === q.c) { g.combo++; mob.hp = Math.max(0, mob.hp - 1); g.fx = mob.hp ? 'hit' : 'kill'; if (!listen) speak(q.c.front); }
        else { g.combo = 0; g.hearts--; g.fx = 'miss'; markWeak(q.c); }
        g.render(el);
      });
      $('#nx') && ($('#nx').onclick = async () => {
        if (g.busy) return; g.busy = true;
        try {
          g.ans = null;
          if (g.hearts <= 0) await endRun();
          else if (mob.hp <= 0) { await clearFloor(); g.fx = 'enter'; }
          else g.q = towerQ(g);
        } finally { g.busy = false; }
        if (game === g) g.render(el);
      });
    };
    return g;
  },
});

async function viewPractice(el) {
  const texts = (await all('texts')).filter((t) => t.kind === 'reading' || t.kind === 'listening');
  if (state.sub) { const t = texts.find((x) => x.id === state.sub); if (t) return viewText(el, t, (await all('cards')).filter((c) => c.type !== 'grammar')); }
  const kind = (await getMeta('practiceKind', 'listening'));
  const list = texts.filter((t) => t.kind === kind);
  const chips = `<div class="chips">${[['listening', '🎧 Nghe'], ['reading', '📖 Đọc'], ['pron', '🗣️ Phát âm'], ['ipa', '🔤 IPA'], ['speak', '💬 Nói'], ['write', '✍️ Viết']].map(([k, l]) => `<button class="chip ${kind === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>`;
  const sub = { pron: viewPron, ipa: viewIPA, speak: viewSpeak, write: viewWrite }[kind];
  if (sub) {
    el.innerHTML = chips + '<div id="pz"></div>';
    el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { window.speechSynthesis?.cancel(); await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
    const ch = el.querySelector('.chip.on'); ch?.scrollIntoView({ inline: 'center', block: 'nearest' });
    return sub($('#pz'));
  }
  el.innerHTML = `${chips}
  ${list.length ? '<div class="list" style="border-top:0">' + list.map((t) => `<div class="link-row" data-open="${esc(t.id)}" data-title="${esc(t.title)}"><span class="em">${kind === 'reading' ? '📄' : '🎙️'}</span><div class="grow"><div class="t">${esc(t.title)}</div><div class="muted small">${esc(t.lesson)} · ${t.questions.length} câu hỏi${t.best != null ? ` · Tốt nhất ${t.best}/${t.questions.length}` : ''}</div></div><span class="muted">›</span></div>`).join('') + '</div>'
    : `<div class="callout"><div class="ci">📭</div><div class="grow small">Chưa có bài ${kind === 'reading' ? 'đọc' : 'nghe'}. Gửi ảnh bài học cho Claude để nhận bài nhập vào đây.</div></div>`}
  ${kind === 'listening' ? '<p class="muted small" style="margin-top:14px">Bài nghe dùng giọng đọc có sẵn trên máy (giọng Anh). Nếu bài có đường link âm thanh thật, app sẽ phát âm thanh đó.</p>' : ''}`;
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
  el.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => go('practice', b.dataset.open, b.dataset.title));
}
function answerIndex(q) { if (typeof q.answer === 'number') return q.answer; if (q.options) { const i = q.options.findIndex((o) => norm(o) === norm(q.answer)); if (i >= 0) return i; const L = String(q.answer).trim().toUpperCase(); if (/^[A-H]$/.test(L)) return L.charCodeAt(0) - 65; } return -1; }
// Tô sáng từ đã có trong kho khi xuất hiện trong bài nghe/đọc
function highlight(text, cards, found) {
  const ranges = [];
  for (const c of [...cards].sort((a, b) => b.front.length - a.front.length)) {
    const words = norm(c.front).split(' ').filter(Boolean); if (!words.length) continue;
    const re = new RegExp('\\b' + words.map((w) => reEsc(w.length > 3 ? w.slice(0, -1) : w) + "[\\w']{0,4}").join('\\s+') + '\\b', 'gi');
    let m; while ((m = re.exec(text))) { const s = m.index, e = s + m[0].length; if (!ranges.some((r) => s < r.e && e > r.s)) { ranges.push({ s, e, c }); found?.add(c); } }
  }
  ranges.sort((a, b) => a.s - b.s); let out = '', p = 0;
  for (const r of ranges) { out += esc(text.slice(p, r.s)) + `<mark class="w" data-id="${esc(r.c.id)}">${esc(text.slice(r.s, r.e))}</mark>`; p = r.e; }
  return out + esc(text.slice(p));
}
function viewText(el, t, cards = []) {
  const listening = t.kind === 'listening';
  const st = { picks: {}, submitted: false, showText: !listening, rate: S.rate };
  const draw = () => {
    let score = 0;
    const qs = t.questions.map((q, i) => {
      const ai = answerIndex(q); const pick = st.picks[i];
      const ok = q.options ? pick === ai : norm(pick) === norm(q.answer);
      if (st.submitted && ok) score++;
      return `<div class="q"><div><b>${i + 1}.</b> ${esc(q.q || q.question)}</div>
      ${q.options ? `<div class="opts">${q.options.map((o, k) => {
        const cls = !st.submitted ? (pick === k ? 'sel' : '') : k === ai ? 'right' : pick === k ? 'wrong' : '';
        return `<button class="btn opt ${cls}" data-q="${i}" data-o="${k}" ${st.submitted ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>`
        : `<input type="text" data-q="${i}" value="${esc(pick || '')}" ${st.submitted ? 'disabled' : ''} placeholder="Câu trả lời">${st.submitted && !ok ? `<div class="small" style="color:var(--red)">Đáp án: ${esc(q.answer)}</div>` : ''}`}
      ${st.submitted && q.explain ? `<div class="explain">${esc(q.explain)}</div>` : ''}</div>`;
    }).join('');
    st.score = score;
    el.innerHTML = `<div class="card"><h2>${esc(t.title)}</h2><div class="muted small">${esc(t.lesson)}</div>
      ${listening ? (t.audio ? `<audio controls src="${esc(t.audio)}" style="width:100%;margin-top:10px"></audio>`
        : `<div class="row" style="margin-top:10px"><button class="btn primary" id="play">▶ Nghe</button><button class="btn" id="stop">⏹</button>
          <select id="rate" style="width:auto">${[0.7, 0.8, 0.9, 1, 1.1].map((r) => `<option ${r === st.rate ? 'selected' : ''} value="${r}">${r}×</option>`).join('')}</select></div>`)
        + `<button class="btn block" style="margin-top:8px" id="tog">${st.showText ? 'Ẩn lời bài nghe' : 'Hiện lời bài nghe (nghe trước, xem sau)'}</button>` : ''}
      ${st.showText ? (() => { const found = new Set(); const html = t.text.split(/\n\s*\n|\n/).map((p) => `<p>${highlight(p, cards, found)}</p>`).join(''); return `<div class="passage" style="margin-top:12px">${html}</div>${found.size ? `<div class="note"><b>${found.size} từ của bạn trong bài</b> (chạm từ tô sáng để xem nghĩa): ${[...found].map((c) => `<span class="tag blue">${esc(c.front)}</span>`).join(' ')}</div>` : ''}`; })() : ''}</div>
    <div class="card"><h2>Câu hỏi</h2>${qs || '<p class="muted">Bài này chưa có câu hỏi.</p>'}
      ${st.submitted ? `<p style="font-weight:700">Kết quả: ${score}/${t.questions.length}</p><button class="btn block" id="redo">Làm lại</button>${st.nx ? `<div style="margin-top:12px">${nextCard(st.nx)}</div>` : ''}`
        : t.questions.length ? '<button class="btn primary block" style="margin-top:10px" id="submit">Nộp bài</button>' : ''}</div>`;
    el.querySelectorAll('mark.w').forEach((m) => m.onclick = () => { const c = cards.find((x) => x.id === m.dataset.id); if (c) { toast(`${c.front} — ${c.back}`, 3500); speak(c.front); } });
    st.nx && bindNext(el, st.nx);
    $('#play') && ($('#play').onclick = () => speak(t.text, st.rate));
    $('#stop') && ($('#stop').onclick = () => window.speechSynthesis?.cancel());
    $('#rate') && ($('#rate').onchange = (e) => { st.rate = +e.target.value; });
    $('#tog') && ($('#tog').onclick = () => { st.showText = !st.showText; draw(); });
    el.querySelectorAll('button[data-o]').forEach((b) => b.onclick = () => { st.picks[b.dataset.q] = +b.dataset.o; draw(); });
    el.querySelectorAll('input[data-q]').forEach((inp) => inp.oninput = () => { st.picks[inp.dataset.q] = inp.value; });
    $('#submit') && ($('#submit').onclick = async () => {
      if (st.submitted) return; st.submitted = true; st.showText = true; draw();
      const s = st.score; const cur = (await get('texts', t.id)) || t;
      const firstToday = cur.rewardDay !== dstr(); // mỗi bài chỉ được thưởng một lần mỗi ngày
      const paid = firstToday && s > 0;
      await put('texts', { ...cur, best: Math.max(cur.best ?? 0, s), lastScore: s, lastDone: Date.now(), ...(paid ? { rewardDay: dstr() } : {}) });
      if (paid) { await bump(t.kind); await award(listening ? 'lis' : 'rea', 4 * s, listening ? 'Xong bài nghe' : 'Xong bài đọc'); }
      else toast(s > 0 ? 'Bài này đã tính hôm nay. Làm lại để luyện, không cộng thêm EXP.' : 'Chưa có câu đúng nên chưa có thưởng. Đọc lại đoạn văn rồi thử lại nhé.', 3200);
      st.nx = await nextStep(); draw();
    });
    $('#redo') && ($('#redo').onclick = () => { st.picks = {}; st.submitted = false; st.nx = null; st.showText = !listening; draw(); });
  };
  draw();
}

/* ---------------- Nhân vật: EXP, cấp độ, chỉ số ---------------- */
const SKILLS = {
  voc: { name: 'Từ vựng', em: '📚', color: '#4f8fd9' }, gra: { name: 'Ngữ pháp', em: '📐', color: '#8e6ad8' },
  lis: { name: 'Nghe', em: '🎧', color: '#4caf7d' }, rea: { name: 'Đọc', em: '📖', color: '#2fa3a3' },
  spe: { name: 'Nói', em: '💬', color: '#f08a3c' }, wri: { name: 'Viết', em: '✍️', color: '#e0607e' },
  pro: { name: 'Phát âm', em: '🗣️', color: '#d9a42b' },
};
/* Bậc và chỉ số (v1.7, chi tiết ở docs/RANK.md)
   11 bậc: bậc 0 Tân binh (Band 0) → bậc 10 God (Band 8.5). Mỗi bậc 7 chỉ số đi từ 0 tới 100.
   Làm xong việc của kỹ năng nào thì chỉ số đó tăng: điểm = EXP ÷ giá của bậc (giá tăng dần).
   Đủ 100 cả 7 chỉ số mới được thi Thử thách thăng bậc; đỗ mới lên bậc (lên Band). */
const STATS = Object.keys(SKILLS);
const TIERS = [
  { band: 0, img: 1, name: 'Tân binh', en: 'Newbie', d: 'Áo hoodie, ba lô, cuốn sổ và cây bút chì sau tai.' },
  { band: 2, img: 2, name: 'Học việc từ vựng', en: 'Word Apprentice', d: 'Áo khoác học viện, khăn đỏ, kiếm bút chì, chữ cái bay quanh tay.' },
  { band: 3, img: 3, name: 'Cận vệ ngữ pháp', en: 'Grammar Squire', d: 'Giáp da khắc rune xanh, khiên hình cuốn sách.' },
  { band: 3.5, img: 4, name: 'Kỹ sư ngôn ngữ sơ cấp', en: 'Junior Language Engineer', d: 'Găng cơ khí, kính bảo hộ, bảng chữ ba chiều.' },
  { band: 4, img: 5, name: 'Hiệp sĩ từ điển', en: 'Lexicon Knight', d: 'Giáp bạc viền vàng, khiên từ điển, kiếm rune.' },
  { band: 4.5, img: 6, name: 'Xạ thủ cú pháp', en: 'Syntax Ranger', d: 'Áo choàng xanh rừng, cung ánh sáng, tên đầu chữ.' },
  { band: 5, img: 7, name: 'Pháp sư hùng biện', en: 'Rhetoric Mage', d: 'Áo pháp sư thêu vàng, sách phép bay, vòng phù chú.' },
  { band: 5.5, img: 8, name: 'Kiếm thánh đa ngữ', en: 'Polyglot Blademaster', d: 'Giáp đen đỏ, katana chữ lửa, sóng âm quanh người.' },
  { band: 6.5, img: 9, name: 'Đại hiền giả ngôn từ', en: 'Archsage of Words', d: 'Giáp trắng vàng, cánh bằng trang sách, vương miện bút lông.' },
  { band: 7.5, img: 9, aura: true, name: 'Đại hiền giả thức tỉnh', en: 'Awakened Archsage', d: 'Hào quang vàng bao quanh, sách phép tự mở, chữ bay thành vòng.' },
  { band: 8.5, img: 10, name: 'Thần ngôn ngữ', en: 'God of Lang', d: 'Giáp thần đen vàng, áo choàng sao, hào quang chữ, kiếm ánh sáng.' },
];
const TOP = TIERS.length - 1;
const STAT_COST = [2, 4, 7, 11, 16, 23, 32, 45, 65, 95]; // EXP cho 1 điểm chỉ số khi đang ở bậc i
// Đề Thử thách lên bậc i: cấp đề, số câu từ vựng và ngữ pháp (mỗi loại), số bài đọc và nghe (mỗi loại), số từ phải viết, giây mỗi câu, % đúng cần đạt
const PROMO = [null,
  { lv: [1], n: 4, pas: 1, words: 0, sec: 75, pass: 60 }, { lv: [1, 2], n: 5, pas: 1, words: 0, sec: 70, pass: 65 },
  { lv: [2], n: 6, pas: 1, words: 60, sec: 65, pass: 65 }, { lv: [2, 3], n: 6, pas: 1, words: 80, sec: 60, pass: 70 },
  { lv: [3], n: 6, pas: 1, words: 100, sec: 58, pass: 70 }, { lv: [3, 4], n: 8, pas: 2, words: 120, sec: 55, pass: 72 },
  { lv: [4], n: 8, pas: 2, words: 150, sec: 52, pass: 75 }, { lv: [4, 5], n: 10, pas: 2, words: 200, sec: 48, pass: 78 },
  { lv: [5], n: 10, pas: 2, words: 250, sec: 44, pass: 82 }, { lv: [5], n: 12, pas: 2, words: 280, sec: 40, pass: 88 },
];
const ESSAYS = [ // đề viết tự soạn theo kiểu IELTS Task 2, khó dần theo bậc
  'Describe your daily routine and explain which part of the day you enjoy most.',
  'Some people prefer to live in a big city, others in the countryside. Which do you prefer and why?',
  'Many students now study online instead of in a classroom. What are the advantages and disadvantages?',
  'Some people think that children should start learning a foreign language at primary school. Do you agree or disagree?',
  'In many countries, people are working longer hours. What are the causes of this, and what effects does it have on family life?',
  'Some believe that governments should spend money on public transport rather than building new roads. To what extent do you agree?',
  'Online shopping is replacing traditional shops. Discuss both views and give your own opinion.',
  'Tourism brings economic benefits but can damage local culture and the environment. Do the advantages outweigh the disadvantages?',
  'Some argue that the main goal of education is to prepare students for employment, while others believe it should develop critical thinking. Discuss both views.',
  'As technology increasingly replaces human workers, some people say a universal basic income is inevitable. To what extent do you agree or disagree?',
];
const fb = (b) => (+b).toFixed(1);
const wordsOf = (t) => (t || '').match(/[A-Za-z][A-Za-z'’-]*/g) || []; // chỉ đếm từ tiếng Anh
const blankSt = () => Object.fromEntries(STATS.map((k) => [k, 0]));
let RANK = { tier: 0, st: blankSt(), promo: {} }; // bản đệm để vẽ và tính vàng đồng bộ; nguồn thật là meta.rank
const goldMul = () => 1 + 0.1 * (RANK.tier || 0);
const statFull = (r = RANK) => STATS.every((k) => (r.st?.[k] || 0) >= 100);
const statAvg = (r = RANK) => STATS.reduce((a, k) => a + Math.min(100, r.st?.[k] || 0), 0) / STATS.length;
const statLow = (r = RANK) => [...STATS].sort((a, b) => (r.st?.[a] || 0) - (r.st?.[b] || 0))[0];
const promoLocked = (r = RANK) => r.promo?.failDay === dstr(); // trượt thì mai mới thi lại
async function loadRank() { // chưa có meta.rank: tạo bậc 0, chỉ số khởi đầu từ EXP đã có (không xoá EXP)
  if (!(await getMeta('rank', null))) {
    const xp = (await getMeta('hero', {})).xp || {};
    await updateMeta('rank', (r) => r || { tier: 0, st: Object.fromEntries(STATS.map((k) => [k, Math.min(100, (xp[k] || 0) / STAT_COST[0])])), promo: {} }, null);
  }
  const r = await getMeta('rank'); RANK = { ...r, st: { ...blankSt(), ...r.st }, promo: r.promo || {} }; return RANK;
}
const tierOf = () => RANK.tier || 0;
const titleOf = () => TIERS[tierOf()].name;
const tierImg = (i) => `./img/hero/hero-${String(TIERS[i].img).padStart(2, '0')}.webp`;
async function hero() {
  const h = await getMeta('hero', {});
  return { name: 'Lin', xp: {}, ...h, xp: { ...(h.xp || {}) } };
}
const totalXP = (h) => Object.values(h.xp).reduce((a, b) => a + b, 0);
const pts = (x) => (x >= 10 ? Math.floor(x) : Math.floor(x * 10) / 10);
async function award(skill, n, why = '') {
  if (!n) return; if (await boostOn()) n = Math.round(n * 1.5);
  await updateMeta('hero', (x) => { x.xp = { ...(x.xp || {}) }; x.xp[skill] = (x.xp[skill] || 0) + n; delete x.gates; delete x.mockBest; }, {});
  let before = 0, after = 0;
  const r = await updateMeta('rank', (r) => {
    r.st = { ...blankSt(), ...r.st }; before = r.st[skill];
    if ((r.tier || 0) < TOP) r.st[skill] = Math.min(100, before + n / STAT_COST[r.tier || 0]);
    after = r.st[skill];
  }, { tier: 0, st: blankSt(), promo: {} });
  RANK = { ...r, promo: r.promo || {} };
  const S = SKILLS[skill];
  if (before < 100 && after >= 100) {
    if (statFull(r)) celebrate({ kind: 'evo', key: 'ready', title: 'ĐỦ CHỈ SỐ!', icon: '<div class="cem">⚔️</div>', head: `Sẵn sàng thi lên Bậc ${r.tier + 1}`,
      body: `<p class="small" style="margin:6px 0">Cả 7 chỉ số đã đạt 100. Vào Lộ trình → <b>Thử thách thăng bậc</b> để lên Band ${fb(TIERS[r.tier + 1].band)}.</p>`, btn: 'Xem thử thách', onclose: () => go('today', 'road', 'Lộ trình') });
    else toast(`${S.em} ${S.name} đầy 100! Còn ${STATS.filter((k) => r.st[k] < 100).length} chỉ số nữa`, 3000);
  } else if (why) toast(`${why} · +${n} EXP · ${S.em} +${pts(after - before)}`, 2600);
}
// Giới thiệu hành trình 11 bậc một lần cho người đã có EXP
async function rankIntro() {
  if (await getMeta('rankSys', 0) >= 3) return; await setMeta('rankSys', 3);
  const h = await hero(); if (!totalXP(h)) return;
  celebrate({ kind: 'info', title: 'HÀNH TRÌNH 11 BẬC', icon: bandBadge(TIERS[RANK.tier].band), head: `Bậc ${RANK.tier} · ${TIERS[RANK.tier].name}`,
    body: `<p class="small" style="margin:6px 0">11 bậc từ <b>Tân binh (Band 0)</b> tới <b>God (Band 8.5)</b>. Mỗi bậc phải đưa cả 7 chỉ số lên 100 (làm bài kỹ năng nào tăng chỉ số đó), rồi vượt <b>Thử thách thăng bậc</b> có giờ, khó dần như IELTS.</p>${statChips(RANK)}<p class="muted small" style="margin:6px 0 0">Chỉ số trên được tính từ những bài bạn đã làm.</p>`, btn: 'Đã hiểu', confetti: false });
}
function heroArt(h, size = 200, i = tierOf()) {
  return `<img class="heroimg ${TIERS[i].aura ? 'aura' : ''}" src="${tierImg(i)}" width="${size}" height="${size}" alt="${esc(TIERS[i].name)}" decoding="async">`;
}
const bandBadge = (b, cls = '') => `<div class="bbadge ${cls}"><small>BAND</small><b>${fb(b)}</b></div>`;
const statChips = (r) => `<div class="bchips">${STATS.map((k) => `<span class="${(r.st[k] || 0) >= 100 ? 'full' : k === statLow(r) ? 'weak' : ''}">${SKILLS[k].em} ${SKILLS[k].name}<b>${pts(r.st[k] || 0)}</b></span>`).join('')}</div>`;
function showRankUp(t) {
  const nx = TIERS[t + 1];
  celebrate({ kind: 'evo', key: 'rank', title: 'THĂNG BẬC!', icon: `<div class="lvhero">${heroArt(null, 180, t)}</div>${bandBadge(TIERS[t].band, 'mini')}`,
    head: `Bậc ${t} · ${TIERS[t].name}`, sub: TIERS[t].en,
    body: `<div class="muted small" style="margin-top:8px">🎉 Mở khoá dạng mới: ${TIERS[t].d}</div><div class="small" style="margin-top:8px">${nx ? `Bậc tiếp theo: <b>${nx.name}</b> · Band ${fb(nx.band)}. 7 chỉ số bắt đầu lại từ 0, mỗi điểm cần ${STAT_COST[t]} EXP.` : '👑 Bạn đã đạt bậc cao nhất!'}</div>` });
}
// Hộp chúc mừng dùng chung: thăng bậc, mở rương, thành tích, xong nhiệm vụ lớn. Có hàng đợi để không chồng nhau.
const celebQ = [];
function celebrate(o) {
  if (o.key) { const i = celebQ.findIndex((x) => x.key === o.key); if (i >= 0) celebQ.splice(i, 1); }
  celebQ.push(o); if (!document.querySelector('.lvup')) celebNext();
}
function celebNext() {
  const o = celebQ.shift(); if (!o) return;
  const kind = o.kind || 'gold'; const fx = o.confetti !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = ['#f2c14e', '#e0607e', '#4f8fd9', '#4caf7d', '#8e6ad8', '#f08a3c'];
  const conf = fx ? Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % 6]};animation-delay:${(i % 7) * 0.09}s;--r:${(i * 53) % 360}deg;--x:${((i * 29) % 60) - 30}px"></i>`).join('') : '';
  const d = document.createElement('div'); d.className = `lvup cel ${kind}`;
  d.innerHTML = `<div class="rays"></div><div class="confetti">${conf}</div><div class="lvbox cbox ${kind}">
    <div class="cframe"></div>${o.title ? `<div class="lvtitle">${o.title}</div>` : ''}<div class="cicon">${o.icon || ''}</div>
    ${o.head ? `<div class="chead">${o.head}</div>` : ''}${o.sub ? `<div class="muted small">${o.sub}</div>` : ''}${o.body || ''}
    <button class="btn primary block cbtn">${o.btn || 'Tuyệt!'}</button></div>`;
  document.body.appendChild(d);
  const close = () => { d.remove(); o.onclose?.(); setTimeout(celebNext, 120); };
  d.querySelector('.cbtn').onclick = close; d.onclick = (e) => { if (e.target === d || e.target.classList.contains('rays')) close(); };
  return d;
}
async function heroCardHTML() {
  const h = await hero(); const r = RANK; const t = r.tier; const eq = await getMeta('equip', {});
  const pet = COSMETICS.find((c) => c.id === eq.pet); const ttl = COSMETICS.find((c) => c.id === eq.title);
  return `<div class="herocard" data-hero><div class="hc-art">${heroArt(h, 96)}${pet ? `<span class="hc-pet">${pet.em}</span>` : ''}</div><div class="grow">
    <div style="font-weight:700">${esc(h.name)} <span class="tag yellow">Bậc ${t} · Band ${fb(TIERS[t].band)}</span></div><div class="muted small">${titleOf()}${ttl ? ` · <span class="tag purple">${ttl.name}</span>` : ''}</div>
    <div class="xpbar ${statFull(r) ? 'ready' : ''}"><i style="width:${t >= TOP ? 100 : statAvg(r)}%"></i></div><div class="muted small">${rankLine(r)}</div></div><span class="muted">›</span></div>`;
}
const rankLine = (r) => r.tier >= TOP ? '👑 Bậc cao nhất' : statFull(r) ? (promoLocked(r) ? '⏳ Đủ chỉ số · thi lại vào ngày mai' : `⚔️ Đủ chỉ số! Thi lên Bậc ${r.tier + 1}`) : `Chỉ số ${Math.floor(statAvg(r))}% · thấp nhất: ${SKILLS[statLow(r)].em} ${SKILLS[statLow(r)].name} ${pts(r.st[statLow(r)] || 0)}/100`;
const promoSpec = (t) => { const P = PROMO[t]; return `${2 * P.n + 4}+ câu, ${P.pas} bài đọc, ${P.pas} bài nghe${P.words ? `, viết ≥ ${P.words} từ` : ''} · ${P.sec} giây/câu · cần đúng ${P.pass}%`; };
async function viewHero(el) {
  const h = await hero(); const r = RANK; const t = r.tier; const nx = TIERS[t + 1];
  el.innerHTML = `<div class="center hero-stage">${heroArt(h, 260)}</div>
  <div class="center"><div style="font-size:1.4rem;font-weight:700">${esc(h.name)}</div><div class="muted">Bậc ${t} · Band ${fb(TIERS[t].band)} · ${TIERS[t].name} <span class="small">(${TIERS[t].en})</span></div><div class="muted small">${Math.round(totalXP(h)).toLocaleString('vi-VN')} EXP trọn đời</div></div>
  <div class="xpbar ${statFull(r) ? 'ready' : ''}" style="margin:10px 0 4px"><i style="width:${t >= TOP ? 100 : statAvg(r)}%"></i></div><div class="muted small center">${rankLine(r)}</div>
  ${nx ? `<div class="section">Chỉ số bậc ${t} → ${t + 1}</div>
  ${STATS.map((k) => { const v = r.st[k] || 0; return `<div class="statrow"><span class="sn">${SKILLS[k].em} ${SKILLS[k].name}</span><span class="sb"><i style="width:${Math.min(100, v)}%;background:${SKILLS[k].color}"></i></span><b>${pts(v)}</b></div>`; }).join('')}
  <p class="muted small">Ở bậc này mỗi điểm chỉ số cần <b>${STAT_COST[t]} EXP</b> của đúng kỹ năng đó (làm bài đọc → Đọc). Đủ 100 cả 7 chỉ số mới được thi lên bậc.</p>
  <div class="callout ${statFull(r) ? 'blue' : ''}"><div class="ci">⚔️</div><div class="grow small"><b>Thử thách lên Bậc ${t + 1} (Band ${fb(nx.band)})</b><br>${promoSpec(t + 1)}${r.promo?.tries ? `<br>Đã thi ${r.promo.tries} lần · tốt nhất ${r.promo.best}%` : ''}</div>${statFull(r) && !promoLocked(r) ? '<button class="btn primary" id="promo">Thi</button>' : ''}</div>` : ''}
  <div class="section">Hành trình 11 bậc</div>
  <p class="muted small" style="margin-top:0">Bậc 0 Tân binh (Band 0) tới bậc 10 God (Band 8.5). Càng lên cao, chỉ số càng đắt và đề càng khó.</p>
  <div class="tiergrid">${TIERS.map((x, i) => `<div class="tier ${i <= t ? '' : 'locked'} ${i === t ? 'cur' : ''}"><img class="${x.aura ? 'aura' : ''}" src="${tierImg(i)}" alt="" loading="lazy"><b>${i}. ${x.name}</b><span>Band ${fb(x.band)}${i > t && i ? ` · ${STAT_COST[i - 1]} EXP/điểm` : ''}</span></div>`).join('')}</div>
  <div class="section">Tuỳ chỉnh</div>
  <label for="hname" style="margin-top:0">Tên nhân vật</label><input type="text" id="hname" value="${esc(h.name)}" maxlength="16">`;
  $('#hname').onchange = async (e) => { const name = e.target.value.trim() || 'Lin'; await updateMeta('hero', (x) => { x.name = name; }, {}); viewHero(el); };
  $('#promo') && ($('#promo').onclick = () => startTest('promo', t + 1));
}
/* ================= Kinh tế game: vàng, kim cương, vật phẩm ================= */
// Độ khó quyết định phần thưởng: càng khó càng nhiều EXP, vàng, kim cương
const DIFF = {
  de: { name: 'Dễ', cls: 'green', exp: 10, gold: 10 },
  vua: { name: 'Vừa', cls: 'blue', exp: 20, gold: 25 },
  kho: { name: 'Khó', cls: 'yellow', exp: 35, gold: 60 },
  tt: { name: 'Thử thách', cls: 'purple', exp: 60, gold: 120, gems: 1 },
};
const ITEMS = {
  chest: { em: '🎁', name: 'Rương thưởng', d: 'Mở ra vàng, vật phẩm, đôi khi có kim cương.', price: 80 },
  freeze: { em: '🧊', name: 'Bùa giữ chuỗi', d: 'Tự dùng khi bạn lỡ nghỉ 1 ngày, chuỗi ngày không bị đứt.', price: 120 },
  potion: { em: '⚗️', name: 'Bình EXP x1.5', d: 'EXP nhận được tăng 50% trong 30 phút.', price: 200 },
  hint: { em: '💡', name: 'Thẻ gợi ý', d: 'Loại 2 đáp án sai trong Trắc nghiệm và Đánh boss.', price: 20 },
  heart: { em: '❤️', name: 'Bình máu', d: 'Hồi 1 tim khi đánh boss.', price: 35 },
};
const COSMETICS = [
  { id: 'pet_owl', kind: 'pet', em: '🦉', name: 'Cú thông thái', price: 300, cur: 'gold' },
  { id: 'pet_fox', kind: 'pet', em: '🦊', name: 'Cáo lanh lợi', price: 450, cur: 'gold' },
  { id: 'pet_wolf', kind: 'pet', em: '🐺', name: 'Sói bạc', price: 6, cur: 'gems' },
  { id: 'pet_eagle', kind: 'pet', em: '🦅', name: 'Đại bàng', price: 10, cur: 'gems' },
  { id: 'pet_dragon', kind: 'pet', em: '🐉', name: 'Rồng xanh', price: 18, cur: 'gems' },
  { id: 't_hunter', kind: 'title', name: 'Thợ săn từ vựng', price: 250, cur: 'gold' },
  { id: 't_iron', kind: 'title', name: 'Ý chí thép', price: 600, cur: 'gold' },
  { id: 't_slayer', kind: 'title', name: 'Kẻ diệt boss', price: 8, cur: 'gems' },
  { id: 't_band7', kind: 'title', name: 'Chiến binh Band 7', price: 25, cur: 'gems' },
];
async function wallet() { return { gold: 0, gems: 0, ...(await getMeta('wallet', {})) }; }
async function earn(gold = 0, gems = 0) { if (!gold && !gems) return; if (gold > 0) gold = Math.round(gold * goldMul()); /* vàng nhân theo bậc */ await updateMeta('wallet', (w) => { w.gold = (w.gold || 0) + gold; w.gems = (w.gems || 0) + gems; }, {}); if (gold > 0) await tally('gold', gold); }
async function spend(cur, n) { let ok = false; await updateMeta('wallet', (w) => { if ((w[cur] || 0) >= n) { w[cur] -= n; ok = true; } }, {}); return ok; }
async function inv() { return { chest: 0, freeze: 0, potion: 0, hint: 0, heart: 0, ...(await getMeta('inv', {})) }; }
async function addItem(k, n = 1) { const v = await updateMeta('inv', (v) => { v[k] = Math.max(0, (v[k] || 0) + n); }, {}); return v[k]; }
async function useItem(k) { let ok = false; await updateMeta('inv', (v) => { if (v[k] > 0) { v[k]--; ok = true; } }, {}); return ok; }
async function tally(k, n = 1) { await updateMeta('totals', (t) => { t[k] = (t[k] || 0) + n; }, {}); }
async function logAdd(kind, n = 1, max = false) {
  const k = dstr();
  await updateMeta('log', (log) => { log[k] = log[k] || {}; log[k][kind] = max ? Math.max(log[k][kind] || 0, n) : (log[k][kind] || 0) + n; }, {});
  if (kind !== 'frozen' && n > 0) await recordStudySlot();
}
const rewardText = (r) => [r.exp && `+${r.exp} EXP`, r.gold && `+${Math.round(r.gold * goldMul())} 🪙`, r.gems && `+${r.gems} 💎`, r.chest && `+${r.chest} 🎁`].filter(Boolean).join(' · ');
// r = { sk: 'voc' | 'all' | {voc: 2, lis: 1}, exp, gold, gems, chest }
async function grant(r, why = '', big = null) {
  if (r.exp) {
    if (typeof r.sk === 'object') { const tot = Object.values(r.sk).reduce((a, b) => a + b, 0) || 1; for (const [k, v] of Object.entries(r.sk)) if (v) await award(k, Math.round((r.exp * v) / tot)); }
    else if (r.sk === 'all') { for (const k of Object.keys(SKILLS)) await award(k, Math.round(r.exp / 7)); }
    else await award(r.sk, r.exp);
  }
  await earn(r.gold || 0, r.gems || 0);
  if (r.chest) await addItem('chest', r.chest);
  if (big) celebrate({ kind: big.kind || 'gold', title: big.title, icon: `<div class="cem">${big.em}</div>`, head: why.replace(/^\S+\s/, ''), body: `<div class="rwline big">${rewardText(r)}</div>` });
  else if (why) toast(`${why} · ${rewardText(r)}`, 3200);
}
const boostOn = async () => (await getMeta('boost', 0)) > Date.now();
function rollChest() {
  const x = Math.random();
  if (x < 0.42) return { gold: 30 + Math.floor(Math.random() * 91) };
  if (x < 0.58) return { item: 'hint', n: 3 };
  if (x < 0.70) return { item: 'potion', n: 1 };
  if (x < 0.81) return { item: 'heart', n: 2 };
  if (x < 0.91) return { item: 'freeze', n: 1 };
  return { gems: 1 + Math.floor(Math.random() * 3) };
}
function modal(html, o = {}) { return celebrate({ body: html, ...o }); }
async function openChest() {
  if (!(await useItem('chest'))) return toast('Bạn chưa có rương nào');
  const r = rollChest(); let em, txt;
  if (r.gold) { await earn(r.gold); em = '🪙'; txt = `+${Math.round(r.gold * goldMul())} vàng`; }
  else if (r.gems) { await earn(0, r.gems); em = '💎'; txt = `+${r.gems} kim cương`; }
  else { await addItem(r.item, r.n); em = ITEMS[r.item].em; txt = `${ITEMS[r.item].name} x${r.n}`; }
  celebrate({ kind: r.gems ? 'evo' : 'gold', title: 'MỞ RƯƠNG', icon: `<div class="chest"><img class="c0" src="./assets/items/kd-chest.png" alt=""><span class="loot">${em}</span></div>`, head: txt });
}
// Bùa giữ chuỗi: tự dùng khi mở app sau ngày nghỉ
async function applyFreeze() {
  const log = await getMeta('log', {}); const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  const gap = []; let t = Date.now() - DAY;
  while (!active(dstr(t)) && gap.length < 7) { gap.push(dstr(t)); t -= DAY; }
  if (!gap.length || !active(dstr(t))) return;
  let ok = false; await updateMeta('inv', (v) => { if ((v.freeze || 0) >= gap.length) { v.freeze -= gap.length; ok = true; } }, {}); if (!ok) return;
  await updateMeta('log', (lg) => { for (const k of gap) lg[k] = { ...(lg[k] || {}), frozen: 1 }; }, {});
  setTimeout(() => toast(`🧊 Đã dùng ${gap.length} bùa giữ chuỗi. Chuỗi ngày của bạn vẫn còn!`, 3500), 1500);
}

/* ================= Kỷ luật học tập: 3 phiên/ngày, suy giảm, tụt bậc, kiểm tra trí nhớ (v1.10) ================= */
const DISCIPLINE = {
  slots: [
    { id: 0, name: 'Sáng', em: '🌅', range: '00–12h', def: '08:00' },
    { id: 1, name: 'Chiều', em: '☀️', range: '12–18h', def: '13:00' },
    { id: 2, name: 'Tối', em: '🌙', range: '18–24h', def: '20:00' },
  ],
  missSlotExp: 15, missSlotGold: 20,
  absentExp: 30, absentGold: 60,
  absentStat: [5, 8, 10], // điểm trừ mỗi chỉ số cho ngày vắng liên tiếp 1, 2, 3+
  demoteBase: 80,
  testPass: 0.7, testCount: 10,
  testFailExp: 40, testFailGold: 50, testFailStatPct: 0.15, testFailMin: 5,
};
const slotOf = (t = Date.now()) => { const h = new Date(t).getHours(); return h < 12 ? 0 : h < 18 ? 1 : 2; };
const parseDay = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const blankDisc = () => ({ enabledFrom: dstr(), lastChecked: dstr(sod() - DAY), slots: {}, absentStreak: 0, pendingTest: null, history: [] });
async function disciplineState() { return { ...blankDisc(), ...(await getMeta('discipline', {})) }; }
async function recordStudySlot(t = Date.now()) {
  const k = dstr(t); const idx = slotOf(t);
  await updateMeta('discipline', (d) => {
    d.enabledFrom ||= k; d.lastChecked ||= k; d.slots = d.slots || {};
    const cur = Array.isArray(d.slots[k]) ? [...d.slots[k]] : [0, 0, 0];
    cur[idx] = 1; d.slots[k] = cur;
    const keys = Object.keys(d.slots).sort();
    if (keys.length > 45) for (const old of keys.slice(0, keys.length - 45)) delete d.slots[old];
  }, blankDisc());
}
// Trừ EXP, vàng, 7 chỉ số; khi chỉ số trung bình về 0 và bậc > 0 thì tụt bậc (không âm, sàn bậc 0).
async function penalize({ exp = 0, gold = 0, statDrop = 0, statPct = 0, minStatDrop = 0 } = {}) {
  let goldLost = 0, expLost = 0, statLostAvg = 0, demoted = 0;
  const fromTier = RANK.tier || 0;
  if (gold > 0) await updateMeta('wallet', (w) => {
    const before = Math.max(0, w.gold || 0);
    goldLost = Math.min(before, Math.round(gold));
    w.gold = before - goldLost;
  }, {});
  if (exp > 0) await updateMeta('hero', (h) => {
    h.xp = { ...(h.xp || {}) }; let rem = Math.round(exp);
    for (let pass = 0; pass < 3 && rem > 0; pass++) {
      const ks = STATS.filter((k) => (h.xp[k] || 0) > 0); if (!ks.length) break;
      const share = Math.max(1, Math.ceil(rem / ks.length));
      for (const k of ks) { if (rem <= 0) break; const take = Math.min(h.xp[k], share, rem); h.xp[k] -= take; rem -= take; expLost += take; }
    }
  }, {});
  if (statDrop > 0 || statPct > 0) {
    const r = await updateMeta('rank', (r) => {
      r.st = { ...blankSt(), ...r.st }; r.tier = r.tier || 0;
      if (statPct > 0) {
        let sum = 0;
        for (const k of STATS) {
          const cur = r.st[k] || 0; const d = cur > 0 ? Math.max(minStatDrop, cur * statPct) : minStatDrop;
          sum += Math.min(cur, d); r.st[k] = Math.max(0, Math.round((cur - d) * 10) / 10);
        }
        statLostAvg += sum / STATS.length;
        if (statAvg(r) <= 0 && r.tier > 0) {
          r.tier -= 1; demoted += 1;
          r.st = Object.fromEntries(STATS.map((k) => [k, DISCIPLINE.demoteBase]));
          r.promo = r.promo || {}; delete r.promo.failDay;
        }
      }
      if (statDrop > 0) {
        let rem = statDrop;
        while (rem > 0) {
          const avg0 = statAvg(r); if (avg0 <= 0 && r.tier === 0) break;
          const maxCur = Math.max(...STATS.map((k) => r.st[k] || 0));
          if (maxCur > rem) {
            let sum = 0;
            for (const k of STATS) { const cur = r.st[k] || 0; const take = Math.min(cur, rem); r.st[k] = Math.max(0, Math.round((cur - take) * 10) / 10); sum += take; }
            statLostAvg += sum / STATS.length; rem = 0;
          } else {
            statLostAvg += avg0;
            for (const k of STATS) r.st[k] = 0;
            rem = Math.max(0, rem - maxCur);
            if (r.tier > 0) {
              r.tier -= 1; demoted += 1;
              r.st = Object.fromEntries(STATS.map((k) => [k, DISCIPLINE.demoteBase]));
              r.promo = r.promo || {}; delete r.promo.failDay;
            } else break;
          }
        }
      }
    }, { tier: 0, st: blankSt(), promo: {} });
    RANK = { ...r, st: { ...blankSt(), ...r.st }, promo: r.promo || {} };
  }
  return { expLost, goldLost, statLost: Math.round(statLostAvg * 10) / 10, demoted, fromTier, toTier: RANK.tier || 0 };
}
// Chạy sau applyFreeze() khi mở app: đối chiếu từng ngày từ sau lastChecked tới hôm qua (idempotent, không phạt hồi tố).
async function applyDiscipline() {
  const today = dstr(); const cur = await getMeta('discipline', null);
  if (!cur || !cur.enabledFrom) { await setMeta('discipline', blankDisc()); return null; }
  const yestMs = sod() - DAY; const yest = dstr(yestMs);
  const last = cur.lastChecked || cur.enabledFrom;
  if (last >= yest) return null;
  const log = await getMeta('log', {}); const qd = await getMeta('questsDone', { date: '', ids: [] });
  let t = Math.max(parseDay(cur.enabledFrom), parseDay(last) + DAY, yestMs - 29 * DAY);
  let absentStreak = cur.absentStreak || 0;
  let missedDays = 0, missedSlots = 0, totalExp = 0, totalGold = 0, totalStat = 0, triggerTest = false;
  while (t <= yestMs) {
    const day = dstr(t); const L = log[day] || {};
    const didStudy = studied(L);
    const frozen = !!L.frozen && !didStudy;
    const qDone = (cur.questsByDay?.[day] || 0) > 0 || (qd.date === day && (qd.ids?.length || 0) > 0);
    if (frozen) { /* Bùa giữ chuỗi: miễn phạt vắng mặt & không bắt làm kiểm tra trí nhớ */ }
    else if (!didStudy && !qDone) {
      absentStreak++; missedDays++;
      const stDrop = DISCIPLINE.absentStat[Math.min(absentStreak - 1, DISCIPLINE.absentStat.length - 1)];
      totalExp += DISCIPLINE.absentExp; totalGold += DISCIPLINE.absentGold; totalStat += stDrop;
      triggerTest = true;
    } else {
      absentStreak = 0;
      const sl = cur.slots?.[day];
      const doneN = Array.isArray(sl) ? sl.filter(Boolean).length : 1;
      const miss = Math.max(0, 3 - doneN);
      if (miss > 0) { missedSlots += miss; totalExp += miss * DISCIPLINE.missSlotExp; totalGold += miss * DISCIPLINE.missSlotGold; }
    }
    t += DAY;
  }
  const pen = (totalExp || totalGold || totalStat) ? await penalize({ exp: totalExp, gold: totalGold, statDrop: totalStat }) : { expLost: 0, goldLost: 0, statLost: 0, demoted: 0, fromTier: RANK.tier || 0, toTier: RANK.tier || 0 };
  await updateMeta('discipline', (d) => {
    d.lastChecked = yest; d.absentStreak = absentStreak;
    if (triggerTest) d.pendingTest = { active: true, day: yest, missedDays: Math.max(missedDays, absentStreak) };
    if (missedDays || missedSlots) {
      d.history = [...(d.history || []), { day: today, missedDays, missedSlots, ...pen }].slice(-30);
    }
  }, blankDisc());
  if (missedDays || missedSlots) {
    const lines = [];
    if (missedDays) lines.push(`❌ Bỏ học <b>${missedDays} ngày</b> (không học & không làm nhiệm vụ)`);
    if (missedSlots) lines.push(`⏰ Thiếu <b>${missedSlots} phiên học</b> trong ngày`);
    const lost = [pen.expLost && `-${pen.expLost} EXP`, pen.goldLost && `-${pen.goldLost} 🪙`, pen.statLost && `-${pen.statLost} chỉ số/kỹ năng`].filter(Boolean).join(' · ');
    if (lost) lines.push(`📉 Đã trừ: <b>${lost}</b>`);
    if (pen.demoted > 0) lines.push(`⬇️ <b>Tụt bậc!</b> Bậc ${pen.fromTier} → <b>Bậc ${pen.toTier}</b> (Band ${fb(TIERS[pen.toTier].band)} · ${TIERS[pen.toTier].name})`);
    if (triggerTest) lines.push(`🚨 Bắt buộc làm <b>Bài kiểm tra trí nhớ</b> (đạt ≥ ${Math.round(DISCIPLINE.testPass * 100)}%, trượt bị phạt nặng thêm).`);
    celebrate({
      kind: 'warn', key: 'discipline', confetti: false,
      title: pen.demoted > 0 ? 'BỊ TỤT BẬC!' : 'CẢNH BÁO KỶ LUẬT',
      icon: pen.demoted > 0 ? `<div class="lvhero">${heroArt(null, 150, pen.toTier)}</div>${bandBadge(TIERS[pen.toTier].band, 'mini')}` : '<div class="cem">⚠️</div>',
      head: missedDays ? `Bạn đã nghỉ ${missedDays} ngày` : `Thiếu ${missedSlots} phiên học`,
      body: `<div class="penlist">${lines.map((l) => `<div>${l}</div>`).join('')}</div>`,
      btn: triggerTest ? 'Làm bài kiểm tra trí nhớ' : 'Đã hiểu, học ngay',
      onclose: triggerTest ? () => startTest('retention') : () => render(),
    });
  }
  return { missedDays, missedSlots, pen, triggerTest };
}
function slotsCardHTML(disc) {
  const k = dstr(); const sl = Array.isArray(disc.slots?.[k]) ? disc.slots[k] : [0, 0, 0];
  const curIdx = slotOf(); const ts = remindTimesOf(); const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const doneN = sl.filter(Boolean).length;
  const cells = DISCIPLINE.slots.map((s, i) => {
    const [hh, mm] = (ts[i] || s.def).split(':').map(Number);
    const pastRemind = i === curIdx && nowMin >= hh * 60 + mm;
    const cls = sl[i] ? 'done' : i < curIdx ? 'miss' : pastRemind ? 'due' : i === curIdx ? 'now' : '';
    const st = sl[i] ? '✓ Đã học' : i < curIdx ? 'Thiếu' : pastRemind ? 'Đến giờ!' : i === curIdx ? 'Đang mở' : ts[i];
    return `<div class="slot ${cls}"><span>${s.em}</span><b>${s.name}</b><small>${st}</small></div>`;
  }).join('');
  const note = doneN === 3 ? 'Đủ cả 3 phiên hôm nay — không bị phạt!' : `Thiếu mỗi phiên bị trừ ${DISCIPLINE.missSlotExp} EXP & ${DISCIPLINE.missSlotGold} 🪙 vào ngày mai (tự đánh dấu khi bạn học xong).`;
  return `<div class="slotcard"><div class="row" style="margin-bottom:2px"><b class="grow small">📅 3 phiên học hôm nay</b><span class="tag ${doneN === 3 ? 'green' : 'yellow'}">${doneN}/3 phiên</span></div><div class="slots">${cells}</div><div class="muted small" style="margin-top:6px;font-size:.76rem">${note}</div></div>`;
}

/* ================= Nhiệm vụ: ngày, thử thách, tuần, thành tích ================= */
const hasText = (kind) => ({ texts }) => texts.some((t) => t.kind === kind);
const hasGram = ({ cards }) => cards.some((c) => c.type === 'grammar');
const hasWords = (n) => ({ cards }) => cards.filter((c) => c.type !== 'grammar').length >= n;
const QUESTS = [
  { id: 'rev', em: '🗂️', t: 'Ôn 20 lượt thẻ', sk: 'voc', d: 'vua', need: 20, v: (L) => L.reviews, go: () => go('review') },
  { id: 'game', em: '🎲', t: 'Chơi 1 game từ vựng', sk: 'voc', d: 'de', need: 1, v: (L) => L.games, go: () => go('games'), req: hasWords(4) },
  { id: 'gram', em: '📐', t: 'Đúng 5 câu ngữ pháp', sk: 'gra', d: 'de', need: 5, v: (L) => L.grammar, go: () => startGameAll('gquiz', 'Luyện ngữ pháp'), req: hasGram },
  { id: 'link', em: '🔗', t: 'Làm 1 bài tập liên kết', sk: 'voc', d: 'vua', need: 1, v: (L) => L.linked, go: () => startGameAll('cloze', 'Điền từ vào đoạn'), req: hasWords(3) },
  { id: 'lis', em: '🎧', t: 'Nghe 1 bài', sk: 'lis', d: 'vua', need: 1, v: (L) => L.listening, go: () => goPractice('listening'), req: hasText('listening') },
  { id: 'rea', em: '📖', t: 'Đọc 1 bài', sk: 'rea', d: 'vua', need: 1, v: (L) => L.reading, go: () => goPractice('reading'), req: hasText('reading') },
  { id: 'pro', em: '🗣️', t: 'Luyện phát âm 5 từ', sk: 'pro', d: 'de', need: 5, v: (L) => L.pron, go: () => goPractice('pron') },
  { id: 'ipa', em: '🔤', t: 'Đúng 6 câu IPA', sk: 'pro', d: 'de', need: 6, v: (L) => L.ipa, go: () => goPractice('ipa') },
  { id: 'spk', em: '💬', t: 'Nói tiếng Anh 30 giây', sk: 'spe', d: 'vua', need: 1, v: (L) => L.speak, go: () => goPractice('speak') },
  { id: 'wri', em: '✍️', t: 'Viết 50 từ', sk: 'wri', d: 'vua', need: 50, v: (L) => L.words, go: () => goPractice('write') },
];
const CHALLENGES = [
  { id: 'c_rev', em: '🗂️', t: 'Ôn 60 lượt thẻ', sk: 'voc', d: 'kho', need: 60, v: (L) => L.reviews, go: () => go('review') },
  { id: 'c_tf', em: '⚡', t: 'Đúng hay Sai: đạt 250 điểm', sk: 'voc', d: 'kho', need: 250, v: (L) => L.tfbest, go: () => startGameAll('tf', 'Đúng hay Sai 60 giây'), req: hasWords(4) },
  { id: 'c_boss', em: '👹', t: 'Hạ 1 boss từ vựng', sk: 'voc', d: 'kho', need: 1, v: (L) => L.boss, go: () => startGameAll('boss', 'Đánh boss'), req: hasWords(4) },
  { id: 'c_flaw', em: '🛡️', t: 'Hạ boss không mất tim nào', sk: 'voc', d: 'tt', need: 1, v: (L) => L.bossPerfect, go: () => startGameAll('boss', 'Đánh boss'), req: hasWords(4) },
  { id: 'c_wri', em: '✍️', t: 'Viết 150 từ', sk: 'wri', d: 'kho', need: 150, v: (L) => L.words, go: () => goPractice('write') },
  { id: 'c_spk', em: '💬', t: 'Luyện nói 3 lượt', sk: 'spe', d: 'kho', need: 3, v: (L) => L.speak, go: () => goPractice('speak') },
  { id: 'c_gram', em: '📐', t: 'Đúng 15 câu ngữ pháp', sk: 'gra', d: 'kho', need: 15, v: (L) => L.grammar, go: () => startGameAll('gquiz', 'Luyện ngữ pháp'), req: hasGram },
  { id: 'c_ipa', em: '🔤', t: 'Đúng 20 câu IPA', sk: 'pro', d: 'kho', need: 20, v: (L) => L.ipa, go: () => goPractice('ipa') },
  { id: 'c_lis', em: '🎧', t: 'Nghe 2 bài', sk: 'lis', d: 'kho', need: 2, v: (L) => L.listening, go: () => goPractice('listening'), req: hasText('listening') },
  { id: 'c_rea', em: '📖', t: 'Đọc 2 bài', sk: 'rea', d: 'kho', need: 2, v: (L) => L.reading, go: () => goPractice('reading'), req: hasText('reading') },
  { id: 'c_mock', em: '📝', t: 'Làm 1 bài thi thử', sk: 'all', d: 'tt', need: 1, v: (L) => L.mock, go: () => startTest('mock') },
];
const weekStart = () => { const d = new Date(sod()); return d.getTime() - ((d.getDay() + 6) % 7) * DAY; };
const studied = (x) => Object.entries(x || {}).some(([k, v]) => k !== 'frozen' && v > 0);
function weekSum(log, f) { let s = 0; for (let i = 0; i < 7; i++) { const k = dstr(weekStart() + i * DAY + 12 * 3600e3); if (log[k]) s += f(log[k]) || 0; } return s; }
const WEEKLY = [
  { id: 'w_days', em: '📅', t: 'Học 5 ngày trong tuần', need: 5, v: (log) => weekSum(log, (x) => (studied(x) ? 1 : 0)), r: { sk: 'all', exp: 60, gold: 150, chest: 1 } },
  { id: 'w_rev', em: '🗂️', t: 'Ôn 150 lượt thẻ', need: 150, v: (log) => weekSum(log, (x) => x.reviews), r: { sk: 'voc', exp: 50, gold: 150, gems: 1 } },
  { id: 'w_all', em: '🏆', t: 'Xong hết nhiệm vụ ngày 3 lần', need: 3, v: (log) => weekSum(log, (x) => x.allq), r: { sk: 'all', exp: 75, gold: 200, gems: 2 } },
  { id: 'w_boss', em: '👹', t: 'Hạ boss 3 lần', need: 3, v: (log) => weekSum(log, (x) => x.boss), r: { sk: 'voc', exp: 50, gold: 180, gems: 1 } },
  { id: 'w_lr', em: '🎧', t: 'Nghe hoặc đọc 5 bài', need: 5, v: (log) => weekSum(log, (x) => (x.listening || 0) + (x.reading || 0)), r: { sk: { lis: 1, rea: 1 }, exp: 60, gold: 150, gems: 1 } },
  { id: 'w_out', em: '🗣️', t: 'Nói 5 lượt và viết 300 từ', need: 2, v: (log) => (weekSum(log, (x) => x.speak) >= 5 ? 1 : 0) + (weekSum(log, (x) => x.words) >= 300 ? 1 : 0), r: { sk: { spe: 1, wri: 1 }, exp: 75, gold: 200, gems: 2 } },
];
const ACH = [
  { id: 'streak', em: '🔥', t: 'Chuỗi ngày học', tiers: [3, 7, 14, 30, 60, 100, 200], v: (c) => c.streak },
  { id: 'mem', em: '🧠', t: 'Thẻ đã nhớ chắc', tiers: [10, 50, 100, 250, 500, 1000], v: (c) => c.learned },
  { id: 'quest', em: '🎯', t: 'Nhiệm vụ hoàn thành', tiers: [10, 50, 150, 400, 1000], v: (c) => c.tot.quests || 0 },
  { id: 'game', em: '🎲', t: 'Lượt chơi game', tiers: [10, 50, 150, 400], v: (c) => c.tot.games || 0 },
  { id: 'boss', em: '👹', t: 'Boss bị hạ', tiers: [1, 5, 20, 50, 100], v: (c) => c.tot.boss || 0 },
  { id: 'band', em: '🎓', t: 'Bậc đã đạt', tiers: [1, 2, 4, 6, 8, 10], v: (c) => c.tier },
  { id: 'rich', em: '🪙', t: 'Tổng vàng kiếm được', tiers: [500, 2000, 5000, 15000], v: (c) => c.tot.gold || 0 },
];
const achReward = (i) => ({ sk: 'all', exp: 20 * (i + 1), gold: 0, gems: i + 1 });
function seededShuffle(arr, seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const r = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296); const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
async function questCtx() { return { texts: await all('texts'), cards: await all('cards') }; }
async function todayChallenges(ctx) {
  const saved = await getMeta('chal', null);
  if (saved && saved.date === dstr()) return saved.ids.map((id) => CHALLENGES.find((q) => q.id === id)).filter(Boolean);
  ctx = ctx || (await questCtx());
  const pick = seededShuffle(CHALLENGES.filter((q) => !q.req || q.req(ctx)), dstr()).slice(0, 3);
  await setMeta('chal', { date: dstr(), ids: pick.map((q) => q.id) });
  return pick;
}
const dailyQuests = (ctx) => QUESTS.filter((q) => !q.req || q.req(ctx));
async function focusSkills() { return (await getMeta('placement', null))?.focus || []; }
function questReward(q, focus) { const D = DIFF[q.d]; const f = focus.includes(q.sk) ? 1.5 : 1; return { sk: q.sk, exp: Math.round(D.exp * f), gold: Math.round(D.gold * f), gems: D.gems || 0, focus: f > 1 }; }
async function checkQuests() {
  if (checkQuests.run) { checkQuests.again = true; return; }
  checkQuests.run = true;
  try {
    const log = await getMeta('log', {}); const L = log[dstr()] || {}; const focus = await focusSkills(); const ctx = await questCtx();
    const qd = await getMeta('questsDone', { date: '', ids: [] }); if (qd.date !== dstr()) { qd.date = dstr(); qd.ids = []; qd.bonus = false; }
    const daily = dailyQuests(ctx); const chal = await todayChallenges(ctx);
    for (const q of [...daily, ...chal]) if (!qd.ids.includes(q.id) && (q.v(L) || 0) >= q.need) {
      qd.ids.push(q.id); await setMeta('questsDone', qd); await tally('quests');
      await grant(questReward(q, focus), `🎯 ${q.t}`);
    }
    if (daily.every((q) => qd.ids.includes(q.id)) && !qd.bonus) {
      qd.bonus = true; await setMeta('questsDone', qd); await logAdd('allq');
      await grant({ sk: 'all', exp: 35, gold: 100, chest: 1 }, '🏆 Xong tất cả nhiệm vụ ngày', { em: '🏆', title: 'HOÀN THÀNH NGÀY' });
    }
    await setMeta('questsDone', qd);
    const wd = await getMeta('weeklyDone', { week: '', ids: [] }); const wk = dstr(weekStart()); if (wd.week !== wk) { wd.week = wk; wd.ids = []; }
    const log2 = await getMeta('log', {});
    for (const q of WEEKLY) if (!wd.ids.includes(q.id) && q.v(log2) >= q.need) { wd.ids.push(q.id); await setMeta('weeklyDone', wd); await grant(q.r, `📅 Nhiệm vụ tuần: ${q.t}`, { em: q.em, title: 'NHIỆM VỤ TUẦN' }); }
    await setMeta('weeklyDone', wd);
    const ac = await achCtx(log2, ctx.cards); const got = await getMeta('achGot', {});
    for (const a of ACH) { const v = a.v(ac); let i = got[a.id] ?? -1; while (i + 1 < a.tiers.length && v >= a.tiers[i + 1]) { i++; got[a.id] = i; await setMeta('achGot', got); await grant(achReward(i), `🏅 ${a.t}: ${a.tiers[i]}`, { em: a.em, title: 'THÀNH TÍCH', kind: i >= 3 ? 'evo' : 'gold' }); } }
  } finally { checkQuests.run = false; if (checkQuests.again) { checkQuests.again = false; checkQuests(); } }
}
async function achCtx(log, cards) {
  return { streak: streak(log), learned: cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length, tot: await getMeta('totals', {}), tier: RANK.tier || 0 };
}
async function goPractice(kind) { await setMeta('practiceKind', kind); go('practice'); }
async function startGameAll(kind, title) { startGame(kind, (await all('cards')).filter((c) => kind === 'gquiz' ? c.type === 'grammar' : c.type !== 'grammar'), title); }

function questRow(q, val, done, rw, key) {
  const v = Math.min(q.need, val || 0); const D = DIFF[q.d] || DIFF.vua;
  return `<div class="qrow ${done ? 'done' : ''}" ${key ? `data-qk="${key}"` : ''}><div class="qic">${q.em}</div>
    <div class="grow"><div class="qt">${esc(q.t)}</div>
      <div class="row" style="gap:6px;margin-top:3px">${q.d ? `<span class="tag ${D.cls}">${D.name}</span>` : ''}${rw.focus ? '<span class="tag purple">🎯 Trọng tâm x1.5</span>' : ''}</div>
      <div class="qbar"><i style="width:${(v / q.need) * 100}%"></i></div><div class="muted small">${v}/${q.need}</div></div>
    <div class="qrw">${rw.exp ? `<span>+${rw.exp} <small>EXP</small></span>` : ''}${rw.gold ? `<span>+${rw.gold} 🪙</span>` : ''}${rw.gems ? `<span>+${rw.gems} 💎</span>` : ''}${rw.chest ? `<span>+${rw.chest} 🎁</span>` : ''}</div>
    ${done ? '<span class="qok">✓</span>' : key ? '<button class="btn qgo" aria-label="Làm ngay">→</button>' : '<span class="qok off"></span>'}</div>`;
}
async function viewQuests(el) {
  const tab = state.qtab || 'day';
  const log = await getMeta('log', {}); const L = log[dstr()] || {}; const focus = await focusSkills(); const ctx = await questCtx();
  const qd = await getMeta('questsDone', { date: '', ids: [] }); const ids = qd.date === dstr() ? qd.ids : [];
  const wd = await getMeta('weeklyDone', { week: '', ids: [] }); const wids = wd.week === dstr(weekStart()) ? wd.ids : [];
  const daily = dailyQuests(ctx); const chal = await todayChallenges(ctx);
  const segs = [['day', 'Hằng ngày'], ['chal', 'Thử thách'], ['week', 'Tuần'], ['ach', 'Thành tích']];
  let body = '';
  if (tab === 'day') body = `<p class="muted small">Tự hoàn thành khi bạn làm xong việc. Làm mới lúc 0 giờ mỗi ngày. Xong hết nhận thêm 🎁 rương và 100 🪙.</p>` + daily.map((q) => questRow(q, q.v(L), ids.includes(q.id), questReward(q, focus), 'd:' + q.id)).join('');
  if (tab === 'chal') body = `<p class="muted small">3 thử thách khó mỗi ngày, thưởng gấp 2–4 lần nhiệm vụ thường.</p>` + chal.map((q) => questRow(q, q.v(L), ids.includes(q.id), questReward(q, focus), 'c:' + q.id)).join('');
  if (tab === 'week') body = `<p class="muted small">Tính từ thứ Hai đến Chủ nhật.</p>` + WEEKLY.map((q) => questRow(q, q.v(log), wids.includes(q.id), q.r, '')).join('');
  if (tab === 'ach') {
    const ac = await achCtx(log, ctx.cards); const got = await getMeta('achGot', {});
    body = `<p class="muted small">Mỗi bậc thành tích tặng kim cương 💎.</p>` + ACH.map((a) => { const i = got[a.id] ?? -1; const nxt = a.tiers[i + 1]; const v = a.v(ac);
      return questRow({ em: a.em, t: `${a.t}${nxt ? ` · bậc ${i + 2}` : ' · tối đa'}`, need: nxt || a.tiers[a.tiers.length - 1] }, v, !nxt, nxt ? achReward(i + 1) : {}, ''); }).join('');
  }
  el.innerHTML = `<div class="seg">${segs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-seg="${k}">${n}</button>`).join('')}</div>${body}`;
  el.querySelectorAll('[data-seg]').forEach((b) => b.onclick = () => { state.qtab = b.dataset.seg; viewQuests(el); });
  el.querySelectorAll('[data-qk]').forEach((r) => r.onclick = () => { const [t, id] = r.dataset.qk.split(':'); (t === 'd' ? QUESTS : CHALLENGES).find((q) => q.id === id)?.go(); });
}

/* ================= Túi đồ & cửa hàng ================= */
async function walletBar() {
  const w = await wallet(); const v = await inv(); const b = await boostOn();
  return `<div class="wbar"><button data-sub="shop"><span>🪙</span><b>${w.gold}</b></button><button data-sub="shop"><span>💎</span><b>${w.gems}</b></button>
    <button data-sub="bag"><span>🎒</span>Túi đồ${v.chest ? ` <span class="dot">${v.chest}</span>` : ''}</button><button data-sub="shop"><span>🛒</span>Cửa hàng</button></div>
    ${b ? `<div class="muted small" style="margin:-6px 0 10px">⚗️ Đang tăng 50% EXP tới ${new Date(await getMeta('boost', 0)).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>` : ''}`;
}
function bindWallet(el) { el.querySelectorAll('.wbar [data-sub]').forEach((b) => b.onclick = () => go('today', b.dataset.sub, b.dataset.sub === 'bag' ? 'Túi đồ' : 'Cửa hàng')); }
async function viewBag(el) {
  const v = await inv(); const owned = await getMeta('owned', []); const eq = await getMeta('equip', {});
  el.innerHTML = `${await walletBar()}
  <div class="section" style="margin-top:6px">Vật phẩm</div>
  <div class="list">${Object.entries(ITEMS).map(([k, it]) => `<div class="item row"><span style="font-size:1.4rem">${it.em}</span><div class="grow"><div style="font-weight:600">${it.name} <span class="muted">x${v[k] || 0}</span></div><div class="muted small">${it.d}</div></div>
    ${k === 'chest' && v[k] ? '<button class="btn primary" data-use="chest">Mở</button>' : k === 'potion' && v[k] ? '<button class="btn" data-use="potion">Dùng</button>' : ''}</div>`).join('')}</div>
  <div class="section">Thú cưng & danh hiệu</div>
  ${owned.length ? `<div class="list">${COSMETICS.filter((c) => owned.includes(c.id)).map((c) => { const on = eq[c.kind] === c.id; return `<div class="item row"><span style="font-size:1.4rem">${c.em || '🏷️'}</span><span class="grow">${c.name}</span><button class="btn ${on ? 'primary' : ''}" data-eq="${c.id}">${on ? 'Đang dùng' : 'Trang bị'}</button></div>`; }).join('')}</div>` : '<p class="muted small">Chưa có. Mua ở Cửa hàng bằng vàng hoặc kim cương.</p>'}
  <p class="muted small">Rương nhận được khi xong hết nhiệm vụ ngày, nhiệm vụ tuần, thắng boss và vượt ải Band.</p>`;
  bindWallet(el);
  el.querySelectorAll('[data-use]').forEach((b) => b.onclick = async () => {
    if (b.dataset.use === 'chest') await openChest();
    if (b.dataset.use === 'potion' && (await useItem('potion'))) { await updateMeta('boost', (b) => Math.max(Date.now(), b || 0) + 30 * 60e3, 0); toast('⚗️ EXP +50% trong 30 phút!'); }
    viewBag(el);
  });
  el.querySelectorAll('[data-eq]').forEach((b) => b.onclick = async () => { const c = COSMETICS.find((x) => x.id === b.dataset.eq); const e = await getMeta('equip', {}); e[c.kind] = e[c.kind] === c.id ? null : c.id; await setMeta('equip', e); viewBag(el); });
}
async function viewShop(el) {
  const w = await wallet(); const owned = await getMeta('owned', []);
  const price = (p, cur) => `${p} ${cur === 'gems' ? '💎' : '🪙'}`;
  el.innerHTML = `${await walletBar()}
  <div class="section" style="margin-top:6px">Vật phẩm</div>
  <div class="list">${Object.entries(ITEMS).map(([k, it]) => `<div class="item row"><span style="font-size:1.4rem">${it.em}</span><div class="grow"><div style="font-weight:600">${it.name}</div><div class="muted small">${it.d}</div></div><button class="btn" data-buy="${k}" ${w.gold < it.price ? 'disabled' : ''}>${price(it.price, 'gold')}</button></div>`).join('')}</div>
  <div class="section">Thú cưng đi cùng nhân vật</div>
  <div class="list">${COSMETICS.filter((c) => c.kind === 'pet').map((c) => `<div class="item row"><span style="font-size:1.4rem">${c.em}</span><span class="grow">${c.name}</span>${owned.includes(c.id) ? '<span class="tag green">Đã có</span>' : `<button class="btn" data-cos="${c.id}" ${w[c.cur] < c.price ? 'disabled' : ''}>${price(c.price, c.cur)}</button>`}</div>`).join('')}</div>
  <div class="section">Danh hiệu</div>
  <div class="list">${COSMETICS.filter((c) => c.kind === 'title').map((c) => `<div class="item row"><span>🏷️</span><span class="grow">${c.name}</span>${owned.includes(c.id) ? '<span class="tag green">Đã có</span>' : `<button class="btn" data-cos="${c.id}" ${w[c.cur] < c.price ? 'disabled' : ''}>${price(c.price, c.cur)}</button>`}</div>`).join('')}</div>
  <p class="muted small">Vàng 🪙 có từ nhiệm vụ, game và bài kiểm tra. Kim cương 💎 có từ thử thách, nhiệm vụ tuần, thành tích và ải Band.</p>`;
  bindWallet(el);
  el.querySelectorAll('[data-buy]').forEach((b) => b.onclick = async () => { const it = ITEMS[b.dataset.buy]; if (!(await spend('gold', it.price))) return toast('Chưa đủ vàng'); await addItem(b.dataset.buy); toast(`Đã mua ${it.em} ${it.name}`); viewShop(el); });
  el.querySelectorAll('[data-cos]').forEach((b) => b.onclick = async () => { const c = COSMETICS.find((x) => x.id === b.dataset.cos); if (!(await spend(c.cur, c.price))) return toast('Chưa đủ'); await updateMeta('owned', (o) => { if (!o.includes(c.id)) o.push(c.id); }, []); const e = await getMeta('equip', {}); e[c.kind] = c.id; await setMeta('equip', e); toast(`Đã có ${c.em || '🏷️'} ${c.name} và trang bị luôn`); viewShop(el); });
}

/* ================= Kiểm tra đầu vào, ải Band, thi thử ================= */
const GATES = [
  { lv: 1, band: '4.0', d: 'de' }, { lv: 2, band: '5.0', d: 'vua' }, { lv: 3, band: '5.5', d: 'kho' }, { lv: 4, band: '6.5', d: 'tt' }, { lv: 5, band: '7.5', d: 'tt' },
];
const SEC = { voc: 'Từ vựng', gra: 'Ngữ pháp', rea: 'Đọc', lis: 'Nghe', own: 'Từ của bạn', self: 'Tự đánh giá', wri: 'Viết' };
const SELF = [
  { sk: 'spe', q: 'Bạn nói tiếng Anh được tới mức nào?', o: [['Chỉ chào hỏi, nói vài từ', 3.5], ['Nói câu đơn giản về bản thân, hay ngập ngừng', 4.5], ['Nói 1–2 phút về chủ đề quen thuộc, còn nhiều lỗi', 5.5], ['Thảo luận chủ đề trừu tượng khá trôi chảy', 6.5]] },
  { sk: 'wri', q: 'Bạn viết tiếng Anh được tới mức nào?', o: [['Chỉ viết được câu rất ngắn', 3.5], ['Viết đoạn ngắn về chủ đề quen thuộc, nhiều lỗi', 4.5], ['Viết bài 150–250 từ có bố cục, còn lỗi ngữ pháp', 5.5], ['Viết bài luận rõ lập luận, ít lỗi', 6.5]] },
  { sk: 'pro', q: 'Người nước ngoài hiểu bạn phát âm thế nào?', o: [['Thường không hiểu', 3.5], ['Hiểu nếu nói chậm và lặp lại', 4.5], ['Phần lớn hiểu, đôi chỗ sai âm', 5.5], ['Hiểu dễ dàng, có ngữ điệu', 6.5]] },
];
let bankCache = null;
async function testBank() {
  if (!bankCache) { try { bankCache = await (await fetch('./data/tests.json')).json(); } catch { bankCache = { vocab: [], grammar: [], reading: [], listening: [] }; } }
  const extra = await getMeta('bankExtra', {}); const out = {};
  for (const k of ['vocab', 'grammar', 'reading', 'listening']) out[k] = [...(bankCache[k] || []), ...(extra[k] || [])];
  return out;
}
const isTF = (o) => o && o[0] === 'True' && o[1] === 'False';
function mcItem(sec, x, extra = {}) {
  const right = x.options[typeof x.answer === 'number' ? x.answer : Math.max(0, x.options.indexOf(x.answer))];
  const opts = isTF(x.options) ? [...x.options] : shuffle(x.options);
  return { sec, q: x.q, opts, ans: opts.indexOf(right), explain: x.explain || '', w: x.lv || 1, ...extra };
}
const pickN = (arr, n) => shuffle(arr).slice(0, n);
function passageItems(sec, p) { return p ? p.questions.map((q, i) => mcItem(sec, { ...q, lv: p.lv }, { pas: p, first: i === 0 })) : []; }
async function ownItems(n) {
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar'); if (cards.length < 4) return [];
  return weightedPick(cards, n).map((c) => { const opts = shuffle([c, ...shuffle(cards.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3)]); return { sec: 'own', q: `“${c.front}” nghĩa là gì?`, opts: opts.map((o) => o.back), ans: opts.indexOf(c), explain: c.example || '', card: c, w: 2 }; });
}
async function buildTest(kind, lv) {
  const B = await testBank(); const at = (arr, l) => arr.filter((x) => x.lv === l); let items = [];
  if (kind === 'placement') {
    for (let l = 1; l <= 5; l++) items.push(...pickN(at(B.vocab, l), 2).map((x) => mcItem('voc', x)), ...pickN(at(B.grammar, l), 2).map((x) => mcItem('gra', x)));
    items.push(...passageItems('rea', pickN(at(B.reading, 2), 1)[0]), ...passageItems('rea', pickN(at(B.reading, 4), 1)[0]));
    items.push(...passageItems('lis', pickN(at(B.listening, 2), 1)[0]), ...passageItems('lis', pickN(at(B.listening, 4), 1)[0]));
    items.push(...SELF.map((s) => ({ sec: 'self', sk: s.sk, q: s.q, opts: s.o.map((x) => x[0]), vals: s.o.map((x) => x[1]), ans: -1 })));
  } else if (kind === 'promo') { // Thử thách thăng bậc: thiếu câu ở cấp cao thì lấy thêm cấp liền dưới
    const P = PROMO[lv]; const top = Math.max(...P.lv); const lvs = [...P.lv, ...[5, 4, 3, 2, 1].filter((l) => l < top && !P.lv.includes(l))];
    const take = (arr, n) => { const out = []; for (const l of lvs) { if (out.length >= n) break; out.push(...pickN(at(arr, l), n - out.length)); } return out; };
    items.push(...take(B.vocab, P.n).map((x) => mcItem('voc', x)), ...take(B.grammar, P.n).map((x) => mcItem('gra', x)));
    for (const p of take(B.reading, P.pas)) items.push(...passageItems('rea', p));
    for (const p of take(B.listening, P.pas)) items.push(...passageItems('lis', p));
    items.push(...(await ownItems(4)));
  } else if (kind === 'retention') {
    const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
    const seen = cards.filter((c) => c.seen);
    const makeOwn = (src, n) => cards.length < 4 ? [] : weightedPick(src, n).map((c) => {
      const opts = shuffle([c, ...shuffle(cards.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3)]);
      return { sec: 'own', q: `“${c.front}” nghĩa là gì?`, opts: opts.map((o) => o.back), ans: opts.indexOf(c), explain: c.example || '', card: c, w: 1 };
    });
    if (seen.length) items.push(...makeOwn(seen, DISCIPLINE.testCount));
    if (items.length < DISCIPLINE.testCount && cards.length >= 4) {
      const used = new Set(items.map((x) => x.card?.id));
      items.push(...makeOwn(cards.filter((c) => !used.has(c.id)), DISCIPLINE.testCount - items.length));
    }
    if (items.length < DISCIPLINE.testCount) {
      const need = DISCIPLINE.testCount - items.length;
      const vN = Math.ceil(need / 2); const gN = need - vN;
      items.push(...pickN(B.vocab, vN).map((x) => mcItem('voc', x)), ...pickN(B.grammar, gN).map((x) => mcItem('gra', x)));
    }
  } else if (kind === 'band') {
    items.push(...pickN(at(B.vocab, lv), 6).map((x) => mcItem('voc', x)), ...pickN(at(B.grammar, lv), 6).map((x) => mcItem('gra', x)));
    items.push(...passageItems('rea', pickN(at(B.reading, lv), 1)[0]), ...passageItems('lis', pickN(at(B.listening, lv), 1)[0]));
    items.push(...(await ownItems(4)));
  } else {
    const est = Math.round(((await getMeta('placement', null))?.overall || 5) - 2.5); const L = Math.min(5, Math.max(2, est));
    items.push(...pickN(B.vocab, 8).map((x) => mcItem('voc', x)), ...pickN(B.grammar, 8).map((x) => mcItem('gra', x)));
    items.push(...passageItems('rea', pickN(at(B.reading, L), 1)[0] || pickN(B.reading, 1)[0]), ...passageItems('lis', pickN(at(B.listening, Math.max(1, L - 1)), 1)[0] || pickN(B.listening, 1)[0]));
    items.push(...(await ownItems(4)));
  }
  // giữ các câu của cùng một bài đọc/nghe đứng liền nhau; còn lại đảo thứ tự
  const loose = shuffle(items.filter((x) => (x.sec === 'voc' || x.sec === 'gra' || x.sec === 'own'))); const rest = items.filter((x) => !loose.includes(x));
  const essay = kind === 'promo' && PROMO[lv].words ? [{ sec: 'wri', q: ESSAYS[lv - 1] || ESSAYS[ESSAYS.length - 1], min: PROMO[lv].words, ans: -1 }] : [];
  return [...loose, ...rest, ...essay];
}
const bandOf = (p) => Math.min(8, Math.max(3, Math.round((3.5 + p * 4) * 2) / 2));
let test = null;
async function startTest(kind, lv = 0) {
  const items = await buildTest(kind, lv);
  if (!items.length) return toast('Chưa tải được đề, thử lại khi có mạng');
  if (kind === 'promo') { await loadRank(); if (!statFull() || promoLocked() || lv !== RANK.tier + 1) return toast('Chưa thi được: cần đủ 100 cả 7 chỉ số, mỗi ngày thi 1 lần'); }
  test = { kind, lv, items, i: 0, picks: [], t0: Date.now() };
  if (kind === 'promo') { const P = PROMO[lv]; const mc = items.filter((x) => x.sec !== 'wri').length; test.end = Date.now() + (mc * P.sec + (P.words ? P.words * 8 : 0)) * 1000; }
  const name = kind === 'placement' ? 'Kiểm tra đầu vào' : kind === 'promo' ? `Thử thách lên Bậc ${lv}` : kind === 'band' ? `Ải Band ${GATES[lv - 1].band}` : kind === 'retention' ? 'Kiểm tra trí nhớ' : 'Thi thử';
  state.tab = 'today'; state.sub = 'test'; state.subTitle = name; render(); window.scrollTo(0, 0);
}
async function viewTest(el) {
  if (!test) return go('today', 'road', 'Lộ trình');
  const x = test.items[test.i];
  clearInterval(viewTest.tick);
  if (!x || (test.end && Date.now() >= test.end)) return finishTest(el);
  const clock = test.end ? '<span class="tag" id="tleft"></span>' : '';
  if (test.end) { // đồng hồ đếm ngược; hết giờ thì nộp, câu chưa làm tính sai
    const upd = () => { const ms = test.end - Date.now(); const e = document.getElementById('tleft'); if (!e || test.done) return clearInterval(viewTest.tick);
      if (ms <= 0) { clearInterval(viewTest.tick); if (x.sec === 'wri') test.essay = $('#essay')?.value ?? test.essay; return finishTest(el); }
      e.textContent = `⏱ ${Math.floor(ms / 60e3)}:${String(Math.floor(ms / 1e3) % 60).padStart(2, '0')}`; e.classList.toggle('red', ms < 60e3); };
    viewTest.tick = setInterval(upd, 1000); setTimeout(upd, 0);
  }
  if (x.sec === 'wri') {
    el.innerHTML = `<div class="row small muted"><span class="tag">Viết</span><span class="grow"></span>${clock}<span>Phần cuối</span></div>
    <div class="card" style="cursor:default"><div class="muted small">Writing · viết ít nhất ${x.min} từ tiếng Anh</div><div style="font-weight:600;font-size:1.02rem;margin-top:4px">${esc(x.q)}</div></div>
    <textarea id="essay" rows="10" placeholder="Viết bài của bạn bằng tiếng Anh...">${esc(test.essay || '')}</textarea>
    <div class="row small" style="margin:6px 0"><span id="wc" class="muted"></span></div>
    <button class="btn primary block" id="sub">Nộp bài</button>`;
    const wc = () => { const n = wordsOf($('#essay').value).length; $('#wc').textContent = `${n}/${x.min} từ`; $('#wc').style.color = n >= x.min ? 'var(--green)' : ''; };
    $('#essay').oninput = () => { test.essay = $('#essay').value; wc(); }; wc();
    $('#sub').onclick = () => { test.essay = $('#essay').value; test.i++; viewTest(el); };
    return;
  }
  const showPas = x.pas && (x.sec === 'rea');
  el.innerHTML = `<div class="row small muted"><span class="tag">${SEC[x.sec]}</span><span class="grow"></span>${clock}<span>Câu ${test.i + 1}/${test.items.length}</span></div>
  <div class="progress"><i style="width:${(test.i / test.items.length) * 100}%"></i></div>
  ${showPas ? `<details class="card" ${x.first ? 'open' : ''}><summary style="font-weight:600;cursor:pointer">📖 ${esc(x.pas.title)}</summary><div class="passage" style="margin-top:8px">${esc(x.pas.text)}</div></details>` : ''}
  ${x.sec === 'lis' ? `<div class="card center"><div class="muted small" style="margin-bottom:8px">🎧 ${esc(x.pas.title)} · nghe rồi trả lời (được nghe lại)</div><button class="btn primary" id="play">▶ Nghe bài</button></div>` : ''}
  <div class="card" style="cursor:default"><div style="font-weight:600;font-size:1.05rem">${esc(x.q)}</div></div>
  <div class="opts">${x.opts.map((o, k) => `<button class="btn opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
  <p class="muted small" style="margin-top:12px">Chế độ thi: chưa hiện đáp án, xem lời giải ở cuối bài.</p>`;
  if (x.sec === 'lis') { $('#play').onclick = () => speak(x.pas.text, 0.9); if (x.first) setTimeout(() => speak(x.pas.text, 0.9), 300); }
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { window.speechSynthesis?.cancel(); test.picks[test.i] = +b.dataset.k; test.i++; viewTest(el); window.scrollTo(0, 0); });
}
async function finishTest(el) {
  const t = test; if (t.done) return showTestResult(el, t);
  t.done = true; clearInterval(viewTest.tick); window.speechSynthesis?.cancel();
  const sc = {}; // sec -> [đúng có trọng số, tổng trọng số, đúng, tổng]
  const self = {};
  t.items.forEach((x, i) => {
    if (x.sec === 'self') { self[x.sk] = x.vals[t.picks[i]] ?? 4.5; return; }
    if (x.sec === 'wri') return;
    const ok = t.picks[i] === x.ans; const s = (sc[x.sec] ||= [0, 0, 0, 0]); s[0] += ok ? x.w : 0; s[1] += x.w; s[2] += ok ? 1 : 0; s[3]++;
    if (!ok && x.card) markWeak(x.card);
  });
  const p = (k) => (sc[k] ? sc[k][0] / sc[k][1] : null);
  const raw = Object.values(sc).reduce((a, s) => a + s[2], 0), tot = Object.values(sc).reduce((a, s) => a + s[3], 0);
  t.score = tot ? raw / tot : 0; t.raw = raw; t.tot = tot; t.sc = sc;
  const res = await getMeta('tests', {});
  const sk = { voc: sc.voc?.[2] || 0, gra: sc.gra?.[2] || 0, rea: sc.rea?.[2] || 0, lis: sc.lis?.[2] || 0 }; sk.voc += sc.own?.[2] || 0;
  if (t.kind === 'placement') {
    const b = { voc: bandOf(p('voc') ?? 0), gra: bandOf(p('gra') ?? 0), rea: bandOf(p('rea') ?? 0), lis: bandOf(p('lis') ?? 0) };
    b.spe = Math.round(((self.spe * 2 + b.voc + b.gra) / 4) * 2) / 2; b.wri = Math.round(((self.wri * 2 + b.voc + b.gra) / 4) * 2) / 2; b.pro = self.pro ?? 4.5;
    const overall = Math.round(((b.lis + b.rea + b.wri + b.spe) / 4) * 2) / 2;
    const focus = Object.entries(b).sort((a, c) => a[1] - c[1]).slice(0, 2).map(([k]) => k);
    const first = !(await getMeta('placement', null));
    await setMeta('placement', { date: dstr(), bands: b, overall, focus, start: (await getMeta('placement', null))?.start || dstr() });
    t.bands = b; t.overall = overall; t.focus = focus;
    t.reward = first ? { gold: 150, chest: 1 } : { gold: 40 }; // chỉ đo trình độ, không cộng chỉ số
  } else if (t.kind === 'promo') {
    const P = PROMO[t.lv]; const essay = t.items.find((x) => x.sec === 'wri'); const w = wordsOf(t.essay || '');
    t.words = w.length; t.wordsOk = !essay || (w.length >= essay.min && new Set(w.map((x) => x.toLowerCase())).size >= w.length * 0.4);
    const pct = Math.round(t.score * 100); t.need = P.pass; t.pass = pct >= P.pass && t.wordsOk;
    if (w.length) await bump('words', w.length);
    const r = await updateMeta('rank', (r) => {
      r.promo = r.promo || {}; r.promo.tries = (r.promo.tries || 0) + 1; r.promo.best = Math.max(r.promo.best || 0, pct);
      if (t.pass && (r.tier || 0) + 1 === t.lv) { r.tier = t.lv; r.st = blankSt(); r.promo = { passed: { ...(r.promo.passed || {}), [t.lv]: dstr() } }; } else if (!t.pass) r.promo.failDay = dstr();
    }, { tier: 0, st: blankSt(), promo: {} });
    RANK = { ...r, promo: r.promo || {} }; t.reward = t.pass ? { gold: 200 * t.lv, gems: t.lv, chest: 1 } : {};
  } else if (t.kind === 'retention') {
    const pass = t.score >= DISCIPLINE.testPass;
    t.pass = pass; t.need = Math.round(DISCIPLINE.testPass * 100); t.reward = {};
    if (!pass) t.penalty = await penalize({ exp: DISCIPLINE.testFailExp, gold: DISCIPLINE.testFailGold, statPct: DISCIPLINE.testFailStatPct, minStatDrop: DISCIPLINE.testFailMin });
    await updateMeta('discipline', (d) => {
      d.pendingTest = null;
      d.history = [...(d.history || []), { day: dstr(), type: pass ? 'test_pass' : 'test_fail', score: Math.round(t.score * 100), ...(t.penalty || {}) }].slice(-30);
    }, blankDisc());
  } else if (t.kind === 'band') {
    const key = 'band' + t.lv; const r = (res[key] ||= {}); const pass = t.score >= 0.7; const firstPass = pass && !r.passed;
    r.best = Math.max(r.best || 0, Math.round(t.score * 100)); r.tries = (r.tries || 0) + 1; if (pass) r.passed = r.passed || dstr();
    const lvx = t.lv; const today = r.day === dstr(); r.day = dstr();
    t.pass = pass;
    t.reward = firstPass ? { sk, exp: 60 * lvx, gold: 150 * lvx, gems: lvx + 1, chest: 1 } : today ? { sk, exp: Math.round(5 * lvx * t.score), gold: 0 } : { sk, exp: Math.round(20 * lvx * t.score), gold: Math.round(40 * lvx * t.score) };
    t.firstPass = firstPass;
  } else {
    const r = (res.mock ||= { list: [] }); const today = r.day === dstr(); r.day = dstr();
    r.list = [...(r.list || []), { date: dstr(), pct: Math.round(t.score * 100), band: bandOf(t.score) }].slice(-30);
    await logAdd('mock');
    t.reward = today ? { sk, exp: Math.round(20 * t.score), gold: Math.round(20 * t.score) } : { sk, exp: Math.round(80 * t.score), gold: Math.round(200 * t.score), gems: t.score >= 0.8 ? 2 : t.score >= 0.6 ? 1 : 0 };
  }
  await setMeta('tests', res);
  await grant(t.reward); await tally('tests');
  if (t.kind === 'promo' && t.pass) showRankUp(t.lv);
  await checkQuests();
  showTestResult(el, t);
}
function showTestResult(el, t) {
  const rows = Object.entries(t.sc).map(([k, s]) => `<div class="statrow"><span class="sn">${SEC[k]}</span><span class="sb"><i style="width:${(s[2] / s[3]) * 100}%;background:var(--blue)"></i></span><b style="width:44px">${s[2]}/${s[3]}</b></div>`).join('');
  const head = t.kind === 'placement'
    ? `<div style="font-size:2.4rem">🧭</div><div style="font-size:1.25rem;font-weight:700">Ước tính Band ${t.overall}</div><p class="muted small">Đây là ước tính sơ bộ từ ${t.tot} câu, chưa thay thế bài thi thật. Nói và Viết dựa một phần vào phần tự đánh giá.</p>`
    : t.kind === 'promo'
      ? `<div style="font-size:2.4rem">${t.pass ? '👑' : '💪'}</div><div style="font-size:1.25rem;font-weight:700">${t.pass ? `Lên Bậc ${t.lv} · Band ${fb(TIERS[t.lv].band)}!` : 'Chưa đỗ thử thách lần này'}</div><p class="muted small">Đúng ${Math.round(t.score * 100)}% · cần ${t.need}%${t.items.some((x) => x.sec === 'wri') ? ` · Viết ${t.words} từ ${t.wordsOk ? '✓' : `✗ (cần ${PROMO[t.lv].words} từ, không lặp từ quá nhiều)`}` : ''}${t.pass ? '' : ' · thi lại từ ngày mai, chỉ số vẫn giữ'}</p>`
    : t.kind === 'retention'
      ? `<div style="font-size:2.4rem">${t.pass ? '🛡️' : '⚠️'}</div><div style="font-size:1.25rem;font-weight:700">${t.pass ? 'Vượt qua kiểm tra trí nhớ!' : 'Chưa nhớ chắc — đã áp phạt nặng'}</div><p class="muted small">Đúng ${Math.round(t.score * 100)}% (${t.raw}/${t.tot}) · cần ${t.need}%${t.pass ? ' · không bị phạt thêm, giữ nhịp 3 phiên/ngày nhé!' : ' · các từ sai đã được đưa về Ôn tập hôm nay.'}</p>${!t.pass && t.penalty ? `<div class="penlist"><div>📉 Đã trừ: <b>${[t.penalty.expLost && `-${t.penalty.expLost} EXP`, t.penalty.goldLost && `-${t.penalty.goldLost} 🪙`, t.penalty.statLost && `-${t.penalty.statLost} chỉ số/kỹ năng`].filter(Boolean).join(' · ') || 'Đã chạm sàn 0'}</b></div>${t.penalty.demoted > 0 ? `<div>⬇️ <b>Tụt bậc:</b> Bậc ${t.penalty.fromTier} → <b>Bậc ${t.penalty.toTier}</b> (Band ${fb(TIERS[t.penalty.toTier].band)})</div>` : ''}</div>` : ''}`
    : t.kind === 'band'
      ? `<div style="font-size:2.4rem">${t.pass ? '🎓' : '💪'}</div><div style="font-size:1.25rem;font-weight:700">${t.pass ? `Vượt ải Band ${GATES[t.lv - 1].band}!` : 'Chưa qua ải lần này'}</div><p class="muted small">Đúng ${Math.round(t.score * 100)}% · cần 70% để qua${t.firstPass ? ' · mở khoá ải tiếp theo' : ''}</p>`
      : `<div style="font-size:2.4rem">📝</div><div style="font-size:1.25rem;font-weight:700">Đúng ${Math.round(t.score * 100)}% · ước tính Band ${bandOf(t.score)}</div><p class="muted small">Ước tính phần Nghe/Đọc/Từ vựng, chưa chấm Nói và Viết.</p>`;
  const wrong = t.items.map((x, i) => [x, t.picks[i]]).filter(([x, k]) => x.sec !== 'self' && x.sec !== 'wri' && k !== x.ans);
  el.innerHTML = `<div class="hero center" style="padding:22px 16px">${head}${rewardText(t.reward) ? `<div class="rwline">${rewardText(t.reward)}</div>` : ''}</div>
  ${rows}
  ${t.bands ? `<div class="section">Chỉ số khởi điểm</div><div class="list">${Object.entries(t.bands).map(([k, b]) => `<div class="item row"><span>${SKILLS[k].em}</span><span class="grow">${SKILLS[k].name}</span><b>Band ~${b}</b>${t.focus.includes(k) ? '<span class="tag purple">Trọng tâm</span>' : ''}</div>`).join('')}</div>
    <div class="callout blue" style="margin-top:12px"><div class="ci">🎯</div><div class="grow small">Nhiệm vụ của ${t.focus.map((k) => SKILLS[k].name).join(' và ')} được thưởng x1.5 để kéo kỹ năng yếu lên. Xem chi tiết ở Lộ trình.</div></div>` : ''}
  ${wrong.length ? `<div class="section">Xem lại câu sai (${wrong.length})</div>${wrong.map(([x, k]) => `<div class="card"><div class="muted small">${SEC[x.sec]}${x.pas ? ' · ' + esc(x.pas.title) : ''}</div><div style="font-weight:600">${esc(x.q)}</div>
    <div class="small" style="color:var(--red)">Bạn chọn: ${esc(x.opts[k] ?? '—')}</div><div class="small" style="color:var(--green)">Đáp án: ${esc(x.opts[x.ans])}</div>${x.explain ? `<div class="explain">${esc(x.explain)}</div>` : ''}
    ${x.sec === 'lis' && x.first !== undefined ? `<details class="small"><summary>Lời bài nghe</summary>${esc(x.pas.text)}</details>` : ''}</div>`).join('')}` : ''}
  <div class="row" style="margin-top:12px"><button class="btn grow" id="road">Xem lộ trình</button><button class="btn primary grow" id="home">Về Hôm nay</button></div>`;
  $('#road').onclick = () => { test = null; go('today', 'road', 'Lộ trình'); };
  $('#home').onclick = () => { test = null; go('today'); };
}

/* ================= Lộ trình ================= */
const PHASES = [
  [0, 2, 'Nền tảng', 'Từ vựng chủ đề thường gặp, ngữ pháp cốt lõi, phát âm và IPA'],
  [2, 5, 'Làm quen dạng bài IELTS', 'Từng dạng câu hỏi Nghe, Đọc; Writing Task 1 và 2; Speaking Part 1–3'],
  [5, 9, 'Tăng tốc kỹ năng', 'Tập trung kỹ năng yếu, viết và nói mỗi tuần, ải Band 5.5 và 6.5'],
  [9, 12, 'Thi thử và về đích', 'Thi thử hằng tuần, sửa lỗi, giữ phong độ trước ngày thi'],
];
async function viewRoad(el) {
  const pl = await getMeta('placement', null); const S2 = await settings(); const target = S2.target || 6.5; const res = await getMeta('tests', {});
  const R = RANK; const nt = R.tier + 1; const P = PROMO[nt]; const canPromo = P && statFull(R) && !promoLocked(R);
  const promoHTML = !P ? '<div class="callout"><div class="ci">👑</div><div class="grow small">Bạn đã ở bậc cao nhất (God, Band 8.5).</div></div>'
    : `<div class="qrow" ${canPromo ? 'data-promo' : ''} style="${canPromo ? '' : 'opacity:.6'}"><div class="qic">${statFull(R) ? (promoLocked(R) ? '⏳' : '⚔️') : '🔒'}</div>
      <div class="grow"><div class="qt">Thử thách lên Bậc ${nt} · Band ${fb(TIERS[nt].band)}</div><div class="muted small" style="margin-top:3px">${promoSpec(nt)}</div>
      <div class="muted small">${statFull(R) ? (promoLocked(R) ? 'Đã thi hôm nay, mai thi lại' : 'Đủ chỉ số, thi được rồi') : `Cần cả 7 chỉ số đạt 100 (hiện trung bình ${Math.floor(statAvg(R))}%)`}${R.promo?.tries ? ` · đã thi ${R.promo.tries} lần, tốt nhất ${R.promo.best}%` : ''}</div></div>
      <div class="qrw"><span>+${Math.round(200 * nt * (1 + 0.1 * nt))} 🪙</span><span>+${nt} 💎</span><span>+1 🎁</span></div>${canPromo ? '<button class="btn qgo">→</button>' : ''}</div>`;
  const mocks = res.mock?.list || [];
  let plan = '';
  if (pl) {
    const months = Math.max(0, Math.floor((sod() - new Date(pl.start + 'T00:00').getTime()) / (30.4 * DAY)));
    const cur = PHASES.findIndex(([a, b]) => months >= a && months < b);
    plan = `<div class="hero"><div class="row"><div class="grow"><div class="muted small">Ước tính hiện tại</div><div style="font-size:1.6rem;font-weight:700">Band ${pl.overall}</div></div><div style="text-align:right"><div class="muted small">Mục tiêu</div><div style="font-size:1.6rem;font-weight:700">${target}</div></div></div>
      <div class="xpbar"><i style="width:${Math.min(100, ((pl.overall - 3) / (target - 3)) * 100)}%"></i></div><div class="muted small">Đo lần cuối ${new Date(pl.date + 'T00:00').toLocaleDateString('vi-VN')} · làm lại sau 30 ngày để cập nhật</div></div>
    <div class="section">Kỹ năng</div>
    ${Object.entries(pl.bands).map(([k, b]) => `<div class="statrow"><span class="sn">${SKILLS[k].em} ${SKILLS[k].name}</span><span class="sb"><i style="width:${Math.min(100, ((b - 3) / (target - 3)) * 100)}%;background:${SKILLS[k].color}"></i></span><b style="width:40px">${b}</b></div>`).join('')}
    <div class="callout blue" style="margin-top:10px"><div class="ci">🎯</div><div class="grow small">Trọng tâm: <b>${pl.focus.map((k) => SKILLS[k].name).join(', ')}</b>. Nhiệm vụ của các kỹ năng này được thưởng x1.5.</div></div>
    <div class="section">Các giai đoạn</div>
    <div class="list">${PHASES.map(([a, b, n, d], i) => `<div class="item row" style="${i === cur ? 'background:var(--blue-bg)' : ''}"><span>${i < cur ? '✅' : i === cur ? '📍' : '⬜'}</span><div class="grow"><div style="font-weight:600">Tháng ${a + 1}–${b}: ${n}</div><div class="muted small">${d}</div></div></div>`).join('')}</div>`;
  } else {
    plan = `<div class="callout yellow"><div class="ci">🧭</div><div class="grow small">Làm bài <b>kiểm tra đầu vào</b> (khoảng 15–20 phút, 35 câu) để app đo chỉ số từng kỹ năng, đặt chỉ số khởi điểm cho nhân vật và chọn kỹ năng trọng tâm.</div></div>`;
  }
  el.innerHTML = `${plan}
  <div class="section">Bài kiểm tra</div>
  ${questRow({ em: '🧭', t: pl ? 'Kiểm tra lại đầu vào' : 'Kiểm tra đầu vào', need: 1, d: 'vua' }, pl ? 1 : 0, false, pl ? { gold: 40 } : { gold: 150, chest: 1 }, 'placement')}
  ${questRow({ em: '📝', t: 'Thi thử tổng hợp', need: 1, d: 'tt' }, 0, false, { exp: 80, gold: 200, gems: 2 }, 'mock')}
  ${mocks.length ? `<p class="muted small">Thi thử gần đây: ${mocks.slice(-5).map((m) => `${m.pct}% (~${m.band})`).join(' · ')}</p>` : ''}
  <div class="section">Thăng bậc</div><p class="muted small" style="margin-top:0">Bậc ${R.tier} · ${TIERS[R.tier].name} · Band ${fb(TIERS[R.tier].band)}. Đủ 100 cả 7 chỉ số thì thi; có giờ, khó dần như IELTS. Trượt thì mai thi lại, không mất chỉ số.</p>
  ${promoHTML}
  <div class="section">Gửi tiến độ cho Claude</div>
  <p class="muted small" style="margin-top:0">App không tự gửi được dữ liệu (không có máy chủ). Bấm nút dưới để sao chép báo cáo, rồi dán vào cuộc trò chuyện với Claude trong dự án. Claude sẽ chỉnh lộ trình và soạn bài học theo đúng điểm yếu của bạn.</p>
  <button class="btn block" id="report">📋 Sao chép báo cáo cho Claude</button>
  <label for="tgt">Band mục tiêu</label><select id="tgt">${[5.5, 6, 6.5, 7, 7.5, 8].map((b) => `<option ${b === target ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  const ph = el.querySelector('[data-qk="placement"]'); if (ph) ph.onclick = () => { if (pl && sod() - new Date(pl.date + 'T00:00').getTime() < 30 * DAY && !confirm('Bạn đã kiểm tra trong 30 ngày qua. Làm lại sẽ đặt lại chỉ số khởi điểm. Tiếp tục?')) return; startTest('placement'); };
  const mk = el.querySelector('[data-qk="mock"]'); if (mk) mk.onclick = () => startTest('mock');
  const pr = el.querySelector('[data-promo]'); if (pr) pr.onclick = () => startTest('promo', RANK.tier + 1);
  $('#report').onclick = shareReport;
  $('#tgt').onchange = async (e) => { const s = await settings(); s.target = +e.target.value; await setMeta('settings', s); viewRoad(el); };
}
async function reportText() {
  const h = await hero(); const pl = await getMeta('placement', null); const res = await getMeta('tests', {}); const log = await getMeta('log', {});
  const cards = await all('cards'); const S2 = await settings(); const w = await wallet(); const tot = await getMeta('totals', {});
  const disc = await disciplineState();
  const slots7 = Array.from({ length: 7 }, (_, i) => dstr(Date.now() - (6 - i) * DAY)).reduce((n, k) => n + (Array.isArray(disc.slots?.[k]) ? disc.slots[k].filter(Boolean).length : 0), 0);
  const pen7 = (disc.history || []).slice(-5).map((h) => h.type ? `${h.day} test ${h.score}%${h.type === 'test_fail' ? ' (phạt)' : ' (đạt)'}` : `${h.day} nghỉ ${h.missedDays}ng/thiếu ${h.missedSlots} phiên${h.demoted ? ` tụt Bậc ${h.toTier}` : ''}`).join('; ');
  const last7 = Array.from({ length: 7 }, (_, i) => dstr(Date.now() - (6 - i) * DAY)).map((k) => { const x = log[k] || {}; const sl = Array.isArray(disc.slots?.[k]) ? disc.slots[k].filter(Boolean).length : 0; return `- ${k} (${sl}/3 phiên): ôn ${x.reviews || 0} thẻ, game ${x.games || 0}, ngữ pháp ${x.grammar || 0}, nghe ${x.listening || 0}, đọc ${x.reading || 0}, nói ${x.speak || 0}, viết ${x.words || 0} từ, phát âm ${x.pron || 0}, IPA ${x.ipa || 0}${x.frozen && !studied(x) ? ' (bùa giữ chuỗi)' : ''}`; }).join('\n');
  const weak = cards.filter((c) => c.type !== 'grammar' && (c.hard || (c.lapses || 0) >= 2 || (c.weak || 0) > 0)).sort((a, b) => ((b.lapses || 0) + (b.weak || 0)) - ((a.lapses || 0) + (a.weak || 0))).slice(0, 20).map((c) => `${c.front} (${c.back})`);
  const lessons = [...new Set(cards.map((c) => c.lesson))];
  return `BÁO CÁO HỌC IELTS · ${dstr()}
Nhân vật: ${h.name}, Bậc ${RANK.tier} (Band ${fb(TIERS[RANK.tier].band)}), ${Math.round(totalXP(h))} EXP trọn đời · vàng ${w.gold}, kim cương ${w.gems} · chuỗi ${streak(log)} ngày
Mục tiêu: Band ${S2.target || 6.5}
Chỉ số bậc này (0–100): ${STATS.map((k) => `${SKILLS[k].name} ${pts(RANK.st[k] || 0)}`).join(', ')}${RANK.promo?.tries ? ` · thử thách thăng bậc: ${RANK.promo.tries} lần, tốt nhất ${RANK.promo.best}%` : ''}
${pl ? `Kiểm tra đầu vào (${pl.date}): ước tính Band ${pl.overall}; ${Object.entries(pl.bands).map(([k, b]) => `${SKILLS[k].name} ${b}`).join(', ')}; trọng tâm ${pl.focus.map((k) => SKILLS[k].name).join(', ')}` : 'Chưa làm kiểm tra đầu vào'}
Thi thử: ${(res.mock?.list || []).slice(-5).map((m) => `${m.date} ${m.pct}%`).join(', ') || 'chưa có'}
Kho: ${cards.filter((c) => c.type === 'vocab').length} từ, ${cards.filter((c) => c.type === 'colloc').length} collocation, ${cards.filter((c) => c.type === 'grammar').length} câu ngữ pháp, ${lessons.length} bài (${lessons.slice(-5).join('; ')})
Đã nhớ chắc: ${cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length} thẻ · nhiệm vụ đã xong: ${tot.quests || 0} · boss đã hạ: ${tot.boss || 0}
Kỷ luật 7 ngày: ${slots7}/21 phiên${disc.pendingTest?.active ? ' · ĐANG NỢ bài kiểm tra trí nhớ' : ''}${pen7 ? ` · gần đây: ${pen7}` : ''}
7 ngày qua:
${last7}
Từ hay sai: ${weak.join(', ') || 'chưa có'}
Nhờ Claude: xem điểm yếu, chỉnh lộ trình tuần tới và soạn bài học tiếp theo.`;
}
async function shareReport() {
  const t = await reportText();
  try { await navigator.clipboard.writeText(t); toast('Đã sao chép. Dán vào cuộc trò chuyện với Claude nhé.', 3500); }
  catch { if (navigator.share) { try { await navigator.share({ title: 'Báo cáo IELTS', text: t }); } catch {} } else download(`bao-cao-ielts-${dstr()}.txt`, t, 'text/plain'); }
}

/* ---------------- Luyện phát âm, IPA, nói, viết ---------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function recognize({ continuous = false, onText } = {}) {
  // Trả về { stop, done: Promise<string[]> } — các phương án máy nghe được
  const r = new SR(); r.lang = S.accent; r.continuous = continuous; r.interimResults = continuous; r.maxAlternatives = 5;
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
async function recorder() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mr = new MediaRecorder(stream); const chunks = [];
  mr.ondataavailable = (e) => chunks.push(e.data); mr.start();
  return { stop: () => new Promise((res) => { mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); res(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))); }; mr.stop(); }) };
}
const SR_NOTE = SR ? 'Máy dùng tính năng nhận giọng nói của trình duyệt (cần mạng). Nó chỉ cho biết máy có nghe ra đúng từ không, không chấm chi tiết như giám khảo.'
  : 'Trình duyệt này không có nhận giọng nói, nên app sẽ ghi âm để bạn nghe lại và tự so với giọng mẫu.';

// --- Phát âm ---
async function viewPron(el) {
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  if (!pron || pron.done) pron = { list: weightedPick(cards.filter((c) => c.ipa).length >= 5 ? cards.filter((c) => c.ipa) : cards, 8), i: 0, ok: 0, msg: '', tried: false, audio: null, busy: false };
  const c = pron.list[pron.i];
  if (!c) { pron.done = true; el.innerHTML = `<div class="hero center"><div style="font-size:2rem">🗣️</div><b>Xong ${pron.list.length} từ</b><p class="muted small">Máy nghe đúng ${pron.ok} từ.</p><button class="btn primary" id="again">Luyện bộ khác</button></div>`; $('#again').onclick = () => viewPron(el); return; }
  el.innerHTML = `<div class="progress"><i style="width:${(pron.i / pron.list.length) * 100}%"></i></div>
  <div class="card flash" style="cursor:default"><div class="front">${esc(c.front)}</div><div class="muted">${esc(c.ipa || '')}</div><div class="muted small">${esc(c.back)}</div>
    <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="m1">🔊 Nghe mẫu</button><button class="btn" id="m2">🐢 Chậm</button></div></div>
  <button class="btn primary block" id="rec" ${pron.busy === 'rec' ? '' : ''}>${pron.busy ? '⏹ Dừng' : SR ? '🎙️ Nói thử' : '🎙️ Ghi âm'}</button>
  ${pron.msg ? `<div class="note">${pron.msg}</div>` : ''}${pron.audio ? `<audio controls src="${pron.audio}" style="width:100%"></audio><div class="row" style="margin-top:6px"><button class="btn grow" id="same">Giống mẫu</button><button class="btn grow" id="diff">Chưa giống</button></div>` : ''}
  <button class="btn block" style="margin-top:8px" id="nx" ${pron.tried ? '' : 'disabled'}>Từ tiếp theo</button>
  <p class="muted small">${SR_NOTE}</p>`;
  $('#m1').onclick = () => speak(c.front); $('#m2').onclick = () => speak(c.front, 0.6);
  const attempt = async () => { if (!pron.tried) { pron.tried = true; await bump('pron'); } };
  $('#rec').onclick = async () => {
    if (SR) {
      if (pron.busy) return; pron.busy = true; pron.msg = 'Đang nghe… hãy đọc to từ này'; viewPron(el);
      const r = await recognize().done; pron.busy = false; await attempt();
      const alts = r.alts || []; const hit = alts.some((a) => norm(a) === norm(c.front) || norm(a).includes(norm(c.front)));
      if (r.error && !alts.length) pron.msg = r.error === 'not-allowed' ? 'Chưa cho phép dùng micro. Hãy cấp quyền micro cho trang.' : 'Máy chưa nghe rõ, thử lại nhé.';
      else if (hit) { pron.ok++; pron.msg = `✅ Máy nghe ra: “${esc(alts[0])}”. Chuẩn rồi!`; await award('pro', 3); }
      else pron.msg = `Máy nghe ra: “${esc(alts[0] || '…')}”. Nghe mẫu chậm rồi thử lại.`;
      viewPron(el);
    } else {
      try {
        if (!pron.busy) { pron.rec = await recorder(); pron.busy = true; pron.msg = 'Đang ghi âm… bấm Dừng khi đọc xong'; viewPron(el); }
        else { pron.audio = await pron.rec.stop(); pron.busy = false; pron.msg = 'Nghe lại giọng bạn rồi so với mẫu:'; await attempt(); viewPron(el); }
      } catch { pron.busy = false; pron.msg = 'Không mở được micro trên máy này.'; viewPron(el); }
    }
  };
  $('#same') && ($('#same').onclick = async () => { pron.ok++; await award('pro', 2); $('#nx').click(); });
  $('#diff') && ($('#diff').onclick = () => { markWeak(c); speak(c.front, 0.6); });
  $('#nx').onclick = () => { pron.i++; pron.msg = ''; pron.tried = false; pron.audio = null; viewPron(el); };
}
let pron = null;

// --- IPA ---
const IPA_CHART = [
  ['iː', 'see', 'v'], ['ɪ', 'sit', 'v'], ['e', 'bed', 'v'], ['æ', 'cat', 'v'], ['ʌ', 'cup', 'v'], ['ɑː', 'car', 'v'], ['ɒ', 'hot', 'v'], ['ɔː', 'saw', 'v'], ['ʊ', 'put', 'v'], ['uː', 'too', 'v'], ['ɜː', 'bird', 'v'], ['ə', 'about', 'v'],
  ['eɪ', 'day', 'd'], ['aɪ', 'my', 'd'], ['ɔɪ', 'boy', 'd'], ['aʊ', 'now', 'd'], ['əʊ', 'go', 'd'], ['ɪə', 'near', 'd'], ['eə', 'hair', 'd'], ['ʊə', 'pure', 'd'],
  ['p', 'pen', 'c'], ['b', 'bad', 'c'], ['t', 'tea', 'c'], ['d', 'dog', 'c'], ['k', 'cat', 'c'], ['g', 'get', 'c'], ['f', 'fat', 'c'], ['v', 'van', 'c'], ['θ', 'think', 'c'], ['ð', 'this', 'c'], ['s', 'see', 'c'], ['z', 'zoo', 'c'],
  ['ʃ', 'she', 'c'], ['ʒ', 'vision', 'c'], ['h', 'hat', 'c'], ['tʃ', 'chair', 'c'], ['dʒ', 'jam', 'c'], ['m', 'man', 'c'], ['n', 'no', 'c'], ['ŋ', 'sing', 'c'], ['l', 'leg', 'c'], ['r', 'red', 'c'], ['j', 'yes', 'c'], ['w', 'wet', 'c'],
];
let ipaQ = null;
async function viewIPA(el) {
  const cards = (await all('cards')).filter((c) => c.ipa && c.type !== 'grammar');
  if (!ipaQ || ipaQ.done) {
    const qs = [];
    weightedPick(cards, cards.length >= 4 ? 4 : 0).forEach((c) => { const others = shuffle(cards.filter((x) => x.id !== c.id)).slice(0, 3); qs.push(Math.random() < 0.5 ? { p: `<div class="front" style="font-size:1.5rem">${esc(c.ipa)}</div><div class="muted small">Phiên âm này là từ nào?</div>`, opts: shuffle([c, ...others]).map((x) => x.front), a: c.front, say: c.front } : { p: `<div class="front">${esc(c.front)}</div><div class="muted small">Chọn phiên âm đúng</div>`, opts: shuffle([c, ...others]).map((x) => x.ipa), a: c.ipa, say: c.front }); });
    shuffle(IPA_CHART).slice(0, 8 - qs.length).forEach(([sym, word]) => { const others = shuffle(IPA_CHART.filter((x) => x[0] !== sym && x[1] !== word)).slice(0, 3).map((x) => x[1]); qs.push({ p: `<div class="front" style="font-size:2rem">/${sym}/</div><div class="muted small">Âm này có trong từ nào?</div>`, opts: shuffle([word, ...others]), a: word, say: word }); });
    ipaQ = { qs: shuffle(qs), i: 0, score: 0, picked: null, chart: false };
  }
  const q = ipaQ.qs[ipaQ.i];
  const chart = `<details class="toggle" style="margin-top:14px" ${ipaQ.chart ? 'open' : ''} id="chartd"><summary>Bảng IPA 44 âm (chạm để nghe từ ví dụ)</summary>
    ${[['v', 'Nguyên âm đơn'], ['d', 'Nguyên âm đôi'], ['c', 'Phụ âm']].map(([k, n]) => `<div class="muted small" style="margin:8px 0 4px">${n}</div><div class="ipagrid">${IPA_CHART.filter((x) => x[2] === k).map(([s, w]) => `<button class="ipa" data-say="${w}"><b>${s}</b><span>${w}</span></button>`).join('')}</div>`).join('')}</details>`;
  if (!q) { ipaQ.done = true; el.innerHTML = `<div class="hero center"><div style="font-size:2rem">🔤</div><b>Đúng ${ipaQ.score}/${ipaQ.qs.length}</b><p class="muted small">Đọc được phiên âm giúp bạn tự phát âm đúng từ mới.</p><button class="btn primary" id="again">Làm bộ khác</button></div>${chart}`; $('#again').onclick = () => viewIPA(el); return; }
  el.innerHTML = `<div class="progress"><i style="width:${(ipaQ.i / ipaQ.qs.length) * 100}%"></i></div>
  <div class="card flash" style="min-height:140px;cursor:default">${q.p}</div>
  <div class="opts">${q.opts.map((o, k) => `<button class="btn opt ${ipaQ.picked == null ? '' : o === q.a ? 'right' : k === ipaQ.picked ? 'wrong' : ''}" data-k="${k}" ${ipaQ.picked != null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
  ${ipaQ.picked != null ? '<button class="btn primary block" style="margin-top:10px" id="nx">Tiếp</button>' : ''}${chart}`;
  $('#chartd').ontoggle = (e) => { ipaQ.chart = e.target.open; };
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { ipaQ.picked = +b.dataset.k; speak(q.say); if (q.opts[ipaQ.picked] === q.a) { ipaQ.score++; await bump('ipa'); await award('pro', 2); } viewIPA(el); });
  $('#nx') && ($('#nx').onclick = () => { ipaQ.i++; ipaQ.picked = null; viewIPA(el); });
}

// --- Nói ---
const SPEAK_PROMPTS = [
  ['Part 1', 'Where is your hometown, and what do you like about it?'], ['Part 1', 'Do you work or are you a student? Tell me about it.'],
  ['Part 1', 'How do you usually spend your weekends?'], ['Part 1', 'What kind of food do you enjoy eating?'], ['Part 1', 'Do you prefer mornings or evenings? Why?'],
  ['Part 1', 'How often do you use your phone each day?'], ['Part 1', 'What do you usually do to relax after a long day?'], ['Part 1', 'Tell me about a festival you celebrate with your family.'],
  ['Part 1', 'Do you prefer studying alone or with other people?'], ['Part 1', 'What kind of weather do you like most?'],
  ['Part 2', 'Describe a person in your family you admire. You should say: who this person is, what they do, how often you see them, and explain why you admire them.'],
  ['Part 2', 'Describe a place you would like to visit in the future. You should say: where it is, how you know about it, what you would do there, and explain why you want to go.'],
  ['Part 2', 'Describe a skill you learned recently. You should say: what it is, how you learned it, how long it took, and explain how you feel about it.'],
  ['Part 2', 'Describe a time you helped someone. You should say: who you helped, what the problem was, what you did, and explain how you felt afterwards.'],
  ['Part 3', 'Do you think families today spend less time together than in the past? Why?'], ['Part 3', 'What are the advantages of learning a foreign language as an adult?'],
  ['Part 3', 'Should schools teach practical life skills? Why or why not?'], ['Part 3', 'How has technology changed the way people communicate?'],
];
let spk2 = null;
const SPEAK_MIN_WORDS = 25; // khi có nhận giọng nói: im lặng 30 giây không được tính
async function viewSpeak(el) {
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar' && c.seen);
  if (!spk2) { const [part, q] = SPEAK_PROMPTS[Math.floor(Math.random() * SPEAK_PROMPTS.length)]; spk2 = { part, q, words: weightedPick(cards, 3), text: '', sec: 0, busy: false, audio: null, done: false }; }
  const goal = spk2.part === 'Part 2' ? 90 : 30;
  const used = spk2.words.filter((c) => findTerm(spk2.text, c.front));
  el.innerHTML = `<div class="card"><div class="row small muted"><span class="tag ${spk2.part === 'Part 2' ? 'purple' : spk2.part === 'Part 3' ? 'yellow' : 'blue'}">${spk2.part}</span><span class="grow"></span><button class="icon-btn" id="newq" title="Câu khác">↻</button></div>
    <div style="font-size:1.08rem;font-weight:600;margin:6px 0">${esc(spk2.q)} ${spk(spk2.q)}</div>
    ${spk2.words.length ? `<div class="small muted">Cố dùng: ${spk2.words.map((c) => `<span class="tag ${used.includes(c) ? 'green' : ''}">${esc(c.front)}</span>`).join(' ')}</div>` : ''}
    ${spk2.part === 'Part 2' ? '<div class="muted small" style="margin-top:6px">Như thi thật: 1 phút chuẩn bị, rồi nói 1–2 phút.</div>' : ''}</div>
  <div class="center" style="margin:14px 0"><div class="big" id="clock">${Math.floor(spk2.sec / 60)}:${pad(spk2.sec % 60)}</div><div class="muted small">mục tiêu ${goal} giây</div></div>
  <button class="btn primary block" id="rec">${spk2.busy ? '⏹ Dừng' : '🎙️ Bắt đầu nói'}</button>
  ${SR ? `<div class="note" id="live" style="min-height:60px">${esc(spk2.text) || '<span class="muted">Lời bạn nói sẽ hiện ở đây…</span>'}</div>` : ''}
  ${spk2.audio ? `<audio controls src="${spk2.audio}" style="width:100%;margin-top:8px"></audio>` : ''}
  ${spk2.done ? `<div class="callout blue" style="margin-top:10px"><div class="ci">💬</div><div class="grow small">Bạn đã nói ${spk2.sec} giây${SR ? `, khoảng ${spk2.text.trim().split(/\s+/).filter(Boolean).length} từ` : ''}. ${SR ? 'Muốn được sửa lỗi và gợi ý câu hay hơn, sao chép rồi gửi Claude.' : 'Nghe lại bản ghi để tự sửa.'}</div></div>
    <div class="row">${SR ? '<button class="btn grow" id="cp">Sao chép gửi Claude</button>' : ''}<button class="btn primary grow" id="newq2">Câu khác</button></div>` : ''}
  <p class="muted small">${SR_NOTE}</p>`;
  const newQ = () => { spk2 = null; viewSpeak(el); };
  $('#newq').onclick = newQ; $('#newq2') && ($('#newq2').onclick = newQ);
  $('#cp') && ($('#cp').onclick = async () => { try { await navigator.clipboard.writeText(`Sửa giúp tôi câu trả lời IELTS Speaking (${spk2.part}): "${spk2.q}"\nCâu trả lời của tôi:\n${spk2.text}`); toast('Đã sao chép'); } catch { toast('Không sao chép được'); } });
  $('#rec').onclick = async () => {
    if (!spk2.busy) {
      spk2.busy = true; spk2.done = false; spk2.sec = 0; spk2.text = ''; spk2.audio = null;
      try {
        if (SR) spk2.h = recognize({ continuous: true, onText: (t) => { spk2.text = t; const lv = $('#live'); if (lv) lv.textContent = t; } });
        else spk2.h = await recorder();
      } catch { spk2.busy = false; toast('Không mở được micro'); return viewSpeak(el); }
      spk2.timer = setInterval(() => { spk2.sec++; const c = $('#clock'); if (c) c.textContent = `${Math.floor(spk2.sec / 60)}:${pad(spk2.sec % 60)}`; }, 1000);
      viewSpeak(el);
    } else {
      clearInterval(spk2.timer); spk2.busy = false;
      if (SR) { spk2.h.stop(); const r = await spk2.h.done; spk2.text = (r.text || spk2.text).trim(); } else spk2.audio = await spk2.h.stop();
      spk2.done = true;
      const words = spk2.text.split(/\s+/).filter(Boolean).length;
      if (spk2.sec >= 30 && (!SR || words >= SPEAK_MIN_WORDS)) { await bump('speak'); await award('spe', Math.min(40, Math.round(spk2.sec / 3)), 'Luyện nói'); }
      else toast(spk2.sec < 30 ? 'Cố nói ít nhất 30 giây để tính nhiệm vụ nhé' : `Máy mới nghe được ${words} từ. Nói to, rõ, ít nhất ${SPEAK_MIN_WORDS} từ để tính nhiệm vụ.`, 3200);
      viewSpeak(el);
    }
  };
}

// --- Viết ---
const WRITE_PROMPTS = [
  ['Nhật ký', 'Write 50–80 words about your day today. What did you do, and how did you feel?'],
  ['Nhật ký', 'Write about a person you talked to this week and what you talked about.'],
  ['Task 2', 'Some people think young adults should live with their parents until they get married. To what extent do you agree or disagree? (Write one paragraph.)'],
  ['Task 2', 'More and more people work from home. What are the advantages and disadvantages of this? (Write one paragraph.)'],
  ['Task 2', 'Many students choose to study abroad. Why do they do this? Is it a positive development? (Write one paragraph.)'],
  ['Task 2', 'Some people believe that the best way to learn a language is to live in a country where it is spoken. Do you agree? (Write one paragraph.)'],
  ['Task 2', 'Families today spend less time together than in the past. What are the causes, and what can be done? (Write one paragraph.)'],
];
let wr = null;
async function viewWrite(el) {
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  if (!wr) { const [kind, q] = WRITE_PROMPTS[Math.floor(Math.random() * WRITE_PROMPTS.length)]; wr = { kind, q, words: weightedPick(cards.filter((c) => c.seen).length >= 3 ? cards.filter((c) => c.seen) : cards, 3), text: (await getMeta('draft', '')) || '', saved: false }; }
  const n = wr.text.trim().split(/\s+/).filter(Boolean).length;
  const used = wr.words.filter((c) => findTerm(wr.text, c.front));
  el.innerHTML = `<div class="card"><div class="row small muted"><span class="tag ${wr.kind === 'Task 2' ? 'purple' : 'blue'}">${wr.kind}</span><span class="grow"></span><button class="icon-btn" id="newq" title="Đề khác">↻</button></div>
    <div style="font-weight:600;margin:6px 0">${esc(wr.q)}</div>
    <div class="small muted">Dùng ít nhất 2 từ: ${wr.words.map((c) => `<span class="tag ${used.includes(c) ? 'green' : ''}">${esc(c.front)}</span>`).join(' ')}</div></div>
  <textarea id="wt" style="font-family:var(--serif);font-size:1.02rem;min-height:200px;line-height:1.6" placeholder="Bắt đầu viết…" ${wr.saved ? 'disabled' : ''}>${esc(wr.text)}</textarea>
  <div class="row small muted" style="margin:6px 0 10px"><span id="wc">${n} từ</span><span class="grow"></span><span>${used.length}/${wr.words.length} từ gợi ý</span></div>
  ${wr.saved ? `<div class="callout blue"><div class="ci">✅</div><div class="grow small">Đã lưu bài viết ${n} từ. Muốn được sửa lỗi, chấm theo tiêu chí IELTS và gợi ý cách viết hay hơn, sao chép rồi gửi Claude.</div></div>
    <div class="row"><button class="btn grow" id="cp">Sao chép gửi Claude</button><button class="btn primary grow" id="newq2">Đề khác</button></div>`
    : '<button class="btn primary block" id="save">Nộp bài</button>'}`;
  const newQ = async () => { wr = null; await setMeta('draft', ''); viewWrite(el); };
  $('#newq').onclick = newQ; $('#newq2') && ($('#newq2').onclick = newQ);
  $('#wt').oninput = (e) => { wr.text = e.target.value; const k = wr.text.trim().split(/\s+/).filter(Boolean).length; $('#wc').textContent = `${k} từ`; clearTimeout(wr.t); wr.t = setTimeout(() => setMeta('draft', wr.text), 600); };
  $('#save') && ($('#save').onclick = async () => {
    const k = wr.text.trim().split(/\s+/).filter(Boolean).length; if (k < 20) return toast('Viết ít nhất 20 từ rồi nộp nhé');
    wr.saved = true; await updateMeta('writings', (w) => [...w, { at: Date.now(), prompt: wr.q, text: wr.text, words: k }].slice(-200), []); await setMeta('draft', '');
    await bump('words', k); await award('wri', Math.min(40, Math.round(k / 3)), `Viết ${k} từ`); viewWrite(el);
  });
  $('#cp') && ($('#cp').onclick = async () => { try { await navigator.clipboard.writeText(`Chấm và sửa giúp tôi bài viết IELTS (${wr.kind}).\nĐề: ${wr.q}\nBài của tôi:\n${wr.text}`); toast('Đã sao chép'); } catch { toast('Không sao chép được'); } });
}

/* ---------------- Kho bài ---------------- */
async function viewLibrary(el) {
  if (state.sub === 'cur') return viewCurriculum(el);
  if (state.sub?.startsWith('cur:')) return viewTopic(el, state.sub.slice(4));
  const cards = await all('cards'); const texts = await all('texts');
  const f = state.libFilter || 'vocab'; const qv = state.libQuery || '';
  const lessons = [...new Set([...cards.map((c) => c.lesson), ...texts.map((t) => t.lesson)])];
  let body = '';
  const match = (s) => !qv || norm(s).includes(norm(qv));
  if (f === 'grammar') {
    const gs = texts.filter((t) => t.kind === 'grammar' && match(t.title + ' ' + t.text));
    body = gs.map((g) => `<details class="item"><summary><span style="font-weight:600">${esc(g.title)}</span> <span class="tag">${esc(g.lesson)}</span></summary>
      <p style="white-space:pre-wrap">${esc(g.text)}</p>${(g.examples || []).map((x) => `<div class="ex small">• ${esc(x)} ${spk(x)}</div>`).join('')}
      <div class="muted small" style="margin-top:6px">${cards.filter((c) => c.ref === g.id).length} câu luyện trong phần Ôn tập</div></details>`).join('');
  } else if (f === 'lessons') {
    body = lessons.map((l) => `<div class="item row"><div class="grow"><b>${esc(l)}</b><div class="muted small">${cards.filter((c) => c.lesson === l).length} thẻ · ${texts.filter((t) => t.lesson === l && t.kind !== 'grammar').length} bài nghe/đọc</div></div><button class="btn danger" data-del="${esc(l)}">Xoá</button></div>`).join('');
  } else {
    const cs = cards.filter((c) => (f === 'hard' ? c.hard : c.type === f) && match(c.front + ' ' + c.back)).sort((a, b) => a.front.localeCompare(b.front));
    body = cs.map((c) => `<details class="item"><summary class="row" style="flex-wrap:nowrap">${pic(c.img, 'pic')}<span class="grow"><span style="font-weight:600">${c.hard ? '⭐ ' : ''}${esc(c.front)}</span> <span class="muted">${esc(c.back)}</span></span>${meter(c)}</summary>
      <div class="small" style="margin-top:6px">${spk(c.front)} ${esc(c.ipa)} ${c.pos ? '· ' + esc(c.pos) : ''}</div>
      ${c.example ? `<div class="ex small">${esc(c.example)}</div>` : ''}${c.exampleVi ? `<div class="muted small">${esc(c.exampleVi)}</div>` : ''}
      <div class="muted small" style="margin-top:4px"><span class="tag">${esc(c.lesson)}</span> ${c.seen ? `ôn lại sau ${Math.max(0, Math.ceil((c.due - Date.now()) / DAY))} ngày` : 'chưa học'}${c.lapses ? ` · quên ${c.lapses} lần` : ''}</div>
      <button class="btn" style="margin-top:8px;min-height:32px;padding:4px 10px;font-size:.85rem" data-star="${esc(c.id)}">${c.hard ? '☆ Bỏ đánh dấu từ khó' : '⭐ Đánh dấu từ khó'}</button></details>`).join('');
  }
  el.innerHTML = `<button class="curbanner" id="cur"><span class="cb-em">🗺️</span><span class="grow"><b>Lộ trình chủ đề IELTS</b><span class="small">15 chủ đề · A2 → C1 · từ vựng, collocation có hình minh hoạ</span></span><span class="cb-go">›</span></button>
  <div class="chips">${[['vocab', 'Từ vựng'], ['colloc', 'Collocation'], ['grammar', 'Ngữ pháp'], ['hard', '⭐ Từ khó'], ['lessons', 'Các bài']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
  ${f !== 'lessons' ? `<input type="search" id="q" placeholder="Tìm…" value="${esc(qv)}" style="margin-bottom:6px">` : ''}
  <div class="list">${body || '<p class="muted">Chưa có mục nào.</p>'}</div>
  <button class="btn block" id="add">＋ Thêm bài học</button>`;
  el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { state.libFilter = b.dataset.f; viewLibrary(el); });
  $('#q') && ($('#q').oninput = (e) => { state.libQuery = e.target.value; clearTimeout(viewLibrary._t); viewLibrary._t = setTimeout(async () => { await viewLibrary(el); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
  $('#add').onclick = () => go('more');
  $('#cur').onclick = () => go('library', 'cur', 'Lộ trình chủ đề');
  el.querySelectorAll('[data-star]').forEach((b) => b.onclick = async () => { await toggleHard(b.dataset.star); viewLibrary(el); });
  el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
    const l = b.dataset.del; if (!confirm(`Xoá bài "${l}" cùng toàn bộ thẻ và tiến độ của bài này?`)) return;
    await delMany('cards', cards.filter((c) => c.lesson === l).map((c) => c.id)); await delMany('texts', texts.filter((t) => t.lesson === l).map((t) => t.id));
    toast('Đã xoá'); viewLibrary(el);
  });
}

/* ---------------- Lộ trình chủ đề (data/curriculum, tạo bởi tools/curriculum/build.mjs) ---------------- */
let CUR = null; const curFiles = {};
async function curIndex() { if (!CUR) { const r = await fetch('./data/curriculum/index.json'); if (!r.ok) throw new Error(r.status); CUR = await r.json(); } return CUR; }
async function curTopic(t) { if (!curFiles[t.id]) { const r = await fetch(t.file); if (!r.ok) throw new Error(r.status); curFiles[t.id] = await r.json(); } return curFiles[t.id]; }
const curSuggest = (idx) => Object.keys(idx.levels).find((k) => (RANK.tier || 0) <= idx.levels[k].ranks[1]) || 'C1';
const curFail = (el) => { el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được lộ trình. Kiểm tra kết nối mạng rồi mở lại; lần sau app sẽ dùng được khi không có mạng.</div></div>'; };
const lvTabs = (idx, lv, sug) => `<div class="lvtabs">${Object.entries(idx.levels).map(([k, v]) => `<button class="lvtab ${k === lv ? 'on' : ''}" data-lv="${k}"><b>${k}</b><small>Band ${v.band}</small>${k === sug ? '<i>hợp với bạn</i>' : ''}</button>`).join('')}</div>`;
async function viewCurriculum(el) {
  let idx; try { idx = await curIndex(); } catch { return curFail(el); }
  const sug = curSuggest(idx); const lv = state.curLv || sug; const L = idx.levels[lv];
  const cnt = {}; for (const c of await all('cards')) cnt[c.lesson] = (cnt[c.lesson] || 0) + 1;
  const total = idx.topics.reduce((n, t) => n + t.levels[lv].vocab + t.levels[lv].colloc, 0);
  el.innerHTML = `<div class="callout blue"><div class="ci">🧭</div><div class="grow small">Trình độ chia theo khung CEFR mà các kỳ thi Cambridge dùng, quy đổi sang band IELTS. Bậc ${RANK.tier || 0} của bạn hợp với <b>${sug}</b>. Mở một chủ đề, xem từ, rồi thêm vào bài học để ôn mỗi ngày.</div></div>
  ${lvTabs(idx, lv, sug)}
  <div class="muted small" style="margin:2px 2px 10px">${L.vi} · ${idx.topics.length} chủ đề · ${total} từ và cụm từ</div>
  <div class="topicgrid">${idx.topics.map((t) => {
    const m = t.levels[lv]; if (!m) return ''; const tot = m.vocab + m.colloc; const have = Math.min(tot, cnt[`${t.en} · ${lv}`] || 0); const pct = Math.round((have / tot) * 100);
    return `<button class="topic" data-t="${esc(t.id)}" style="--tc:${esc(t.color)}">${pct >= 100 ? '<span class="t-done">✓</span>' : ''}<span class="t-em">${t.emoji}</span>
      <span class="t-name">${esc(t.vi)}</span><span class="t-en">${esc(t.en)}</span><span class="t-prev">${m.preview.slice(0, 5).join(' ')}</span>
      <span class="t-meta">${m.vocab} từ · ${m.colloc} cụm${m.reading ? ' · 📖' : ''}${m.listening ? ' · 🎧' : ''}</span>
      <span class="t-bar"><i style="width:${pct}%"></i></span></button>`;
  }).join('')}</div>`;
  el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { state.curLv = b.dataset.lv; viewCurriculum(el); });
  el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { const t = idx.topics.find((x) => x.id === b.dataset.t); go('library', 'cur:' + t.id, t.vi); });
}
async function viewTopic(el, id) {
  let idx, t, T; try { idx = await curIndex(); t = idx.topics.find((x) => x.id === id); T = await curTopic(t); } catch { return curFail(el); }
  const sug = curSuggest(idx); const lv = state.curLv || sug; const L = T.lessons.find((x) => x.level === lv);
  if (!L) return curFail(el);
  const have = new Set((await all('cards')).map((c) => c.id));
  const items = [...L.vocab.map((v) => ({ type: 'vocab', front: v.word, ...v })), ...L.collocations.map((v) => ({ type: 'colloc', front: v.phrase, ...v }))];
  const isIn = (x) => have.has(cardId(x.type, x.front)); const added = items.filter(isIn).length; const all_ = added >= items.length;
  const row = (x) => `<details class="item"><summary class="row" style="flex-wrap:nowrap">${pic(x.img, 'pic')}<span class="grow"><b>${esc(x.front)}</b> <span class="muted">${esc(x.meaning)}</span></span>${isIn(x) ? '<span class="tag green">Đã thêm</span>' : ''}</summary>
    <div class="small" style="margin-top:6px">${spk(x.front)} ${esc(x.ipa || '')} ${x.pos ? '· ' + esc(x.pos) : ''}</div>
    ${x.example ? `<div class="ex small">${esc(x.example)} ${spk(x.example)}</div>` : ''}${x.example_vi ? `<div class="muted small">${esc(x.example_vi)}</div>` : ''}</details>`;
  const txt = [...(L.reading || []).map((r) => ['📖 Bài đọc', r]), ...(L.listening || []).map((r) => ['🎧 Bài nghe', r])];
  el.innerHTML = `<div class="topichero" style="--tc:${esc(t.color)}"><div class="th-em">${t.emoji}</div><div class="grow"><div class="th-name">${esc(t.vi)}</div><div class="small">${esc(t.en)} · ${lv} · Band ${idx.levels[lv].band}</div>
    <div class="th-prev">${items.slice(0, 8).map((x) => x.img).join(' ')}</div></div></div>
  ${lvTabs(idx, lv, sug)}
  <div class="section">Từ vựng · ${L.vocab.length}</div><div class="list">${items.filter((x) => x.type === 'vocab').map(row).join('')}</div>
  <div class="section">Collocation · ${L.collocations.length}</div><div class="list">${items.filter((x) => x.type === 'colloc').map(row).join('')}</div>
  ${txt.length ? `<div class="section">Bài luyện kèm theo</div><div class="list">${txt.map(([k, r]) => `<div class="item"><b>${k}:</b> ${esc(r.title)} <span class="muted small">· ${r.questions.length} câu hỏi, mở ở mục Luyện tập sau khi thêm</span></div>`).join('')}</div>` : ''}
  <button class="btn ${all_ ? '' : 'primary'} block" id="addTopic" style="margin-top:14px">${all_ ? '✓ Đã có trong bài học · Ôn tập ngay' : added ? `＋ Thêm ${items.length - added} mục còn lại` : `＋ Thêm vào bài học của tôi (${items.length} mục)`}</button>
  <p class="muted small">Thêm vào chỉ tạo thẻ ôn tập. EXP và chỉ số chỉ tăng khi bạn ôn và làm bài.</p>`;
  el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { state.curLv = b.dataset.lv; viewTopic(el, id); });
  $('#addTopic').onclick = async () => {
    if (all_) return go('review');
    const r = await importLesson(L); toast(`Đã thêm ${r.cards} thẻ${r.texts ? ` và ${r.texts} bài đọc/nghe` : ''}`); updateBadge(); viewTopic(el, id);
  };
}

/* ---------------- Kho từ tự động (data/vocab, tạo bởi tools/vocab/build.mjs) ----------------
   Giữ luôn đủ thẻ mới cho hôm nay: khi số thẻ chưa học < "Số thẻ mới mỗi ngày", lấy tiếp từ trong kho
   theo thứ tự CEFR A1 → C2 (bắt đầu từ trình độ đã chọn). Chỉ thêm thẻ, không cộng EXP hay vàng. */
let VB = null; let feeding = false;
async function vbIndex() { if (!VB) { const r = await fetch('./data/vocab/index.json'); if (!r.ok) throw new Error(r.status); VB = await r.json(); } return VB; }
const VB_START = [['C2', 10], ['C1', 9], ['B2', 7], ['B1', 4], ['A2', 2], ['A1', 0]];
const vbStartFor = (tier) => (VB_START.find(([, t]) => tier >= t) || ['A1'])[0];
async function feedState() { return (await getMeta('feed', null)) || { start: vbStartFor(RANK.tier || 0), chunk: -1 }; }
async function autoFeed(quiet = true) {
  if (feeding) return 0; feeding = true;
  try {
    const s = await settings(); if (!s.newPerDay) return 0;
    const cards = await all('cards'); const unseen = cards.filter((c) => !c.seen).length;
    if (unseen >= s.newPerDay) return 0;
    const idx = await vbIndex(); const have = new Set(cards.map((c) => c.id)); const st = await feedState();
    let i = st.chunk >= 0 ? st.chunk : Math.max(0, idx.chunks.findIndex((c) => c.lv === st.start));
    let need = s.newPerDay - unseen; let added = 0;
    while (need > 0 && i < idx.chunks.length) {
      const ch = idx.chunks[i]; const r = await fetch(ch.file); if (!r.ok) break;
      const vocab = []; const collocations = [];
      for (const [w, pos, ipa, vi, ex, exvi, img, col] of await r.json()) {
        if (need <= 0) break;
        const vid = cardId('vocab', w);
        if (!have.has(vid)) { have.add(vid); vocab.push({ word: w, pos, ipa, meaning: vi, example: ex, example_vi: exvi, img }); need--; }
        const cid = col ? cardId('colloc', col[0]) : '';
        if (col && need > 0 && !have.has(cid)) { have.add(cid); collocations.push({ phrase: col[0], meaning: col[1], example: col[2], img }); need--; }
      }
      if (vocab.length || collocations.length) added += (await importLesson({ lesson: `Kho từ ${ch.lv} · phần ${ch.part}`, vocab, collocations })).cards;
      if (need > 0) i++; // phần này đã lấy hết
    }
    await setMeta('feed', { ...st, chunk: i });
    if (added) { updateBadge(); if (!quiet) toast(`Đã thêm ${added} thẻ mới từ Kho từ`); }
    return added;
  } catch (e) { console.warn('Chưa tải được Kho từ', e); return 0; } finally { feeding = false; }
}
async function feedInfo() {
  try {
    const idx = await vbIndex(); const st = await feedState();
    const i = st.chunk >= 0 ? Math.min(st.chunk, idx.chunks.length - 1) : Math.max(0, idx.chunks.findIndex((c) => c.lv === st.start));
    const ch = idx.chunks[i]; const ofLv = idx.chunks.filter((c) => c.lv === ch.lv).length;
    return { idx, st, ch, ofLv, done: st.chunk >= idx.chunks.length };
  } catch { return null; }
}

/* ---------------- Thêm bài & Cài đặt ---------------- */
async function viewMore(el) {
  const notify = await getMeta('notify', null);
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  el.innerHTML = `
  <div class="section" style="margin-top:4px">Thêm bài học</div>
  <div class="callout blue"><div class="ci">📸</div><div class="grow small">Gửi ảnh bài học cho Claude trong dự án. Claude trả lại một đoạn mã, bạn sao chép rồi dán vào ô dưới và bấm <b>Nhập</b>.</div></div>
  <textarea id="json" placeholder='{"lesson":"Unit 2","vocab":[{"word":"...","meaning":"..."}]}'></textarea>
  <div class="row" style="margin-top:8px"><button class="btn primary grow" id="doImport">Nhập</button>
  <label class="btn grow" style="margin:0;color:var(--text)">Chọn tệp .json<input type="file" id="file" accept=".json,application/json" hidden></label></div>
  <details class="toggle" style="margin-top:10px"><summary>Gõ nhanh từng dòng: <b>từ | nghĩa | ví dụ</b></summary>
    <label>Tên bài</label><input type="text" id="qlesson" placeholder="Ví dụ: Unit 3 - Education">
    <label>Loại</label><select id="qtype"><option value="vocab">Từ vựng</option><option value="colloc">Collocation</option></select>
    <label>Nội dung</label><textarea id="qtext" placeholder="curriculum | chương trình học | The school changed its curriculum.&#10;tuition fee | học phí"></textarea>
    <button class="btn primary block" id="doQuick" style="margin-top:8px">Thêm</button></details>

  <div class="section">⏰ Nhắc học 3 phiên mỗi ngày</div>
  <p class="small muted" style="margin-top:0">Mỗi ngày cần học đủ 3 phiên (Sáng &lt;12h, Chiều 12–18h, Tối ≥18h). Thiếu 1 phiên bị trừ ${DISCIPLINE.missSlotExp} EXP và ${DISCIPLINE.missSlotGold} 🪙.</p>
  <div class="rtimes">
    <div><label for="rt0" style="margin-top:0">🌅 Sáng</label><input type="time" id="rt0" value="${remindTimesOf()[0]}"></div>
    <div><label for="rt1" style="margin-top:0">☀️ Chiều</label><input type="time" id="rt1" value="${remindTimesOf()[1]}"></div>
    <div><label for="rt2" style="margin-top:0">🌙 Tối</label><input type="time" id="rt2" value="${remindTimesOf()[2]}"></div>
  </div>
  <p class="small" style="margin:14px 0 6px"><b>Cách 1 · chắc chắn nhất:</b> thêm 3 lời nhắc lặp lại hằng ngày vào ứng dụng Lịch.</p>
  <button class="btn block" id="ics">📅 Tải lịch nhắc 3 phiên/ngày (.ics)</button>
  <div class="row" style="margin-top:6px"><a class="btn grow small" id="gcal0" target="_blank" rel="noopener">GCal Sáng</a><a class="btn grow small" id="gcal1" target="_blank" rel="noopener">GCal Chiều</a><a class="btn grow small" id="gcal2" target="_blank" rel="noopener">GCal Tối</a></div>
  <p class="small" style="margin:14px 0 6px"><b>Cách 2 · thông báo từ app</b>${notify?.on ? ' <span class="tag green">Đã bật</span>' : ''}</p>
  <div class="row"><button class="btn grow" id="notif">🔔 Bật thông báo</button><button class="btn grow" id="testN">Gửi thử</button></div>
  <details class="toggle" style="margin-top:10px"><summary>Giới hạn của nhắc nhở trên web</summary>
  <div class="note warn small">Không có máy chủ thì web không thể báo đúng giờ.
    Trên <b>Android (Chrome)</b>, app đã cài có thể tự nhắc nền nhưng máy quyết định giờ, thường 1–2 lần/ngày và có thể bỏ qua.
    Trên <b>iPhone</b>, thông báo web chỉ có từ iOS 16.4 khi app đã thêm vào Màn hình chính, và cần máy chủ gửi. Bản này chưa có, nên iPhone hãy dùng Cách 1.
    Biểu tượng app sẽ hiện số thẻ cần ôn nếu máy hỗ trợ.</div></details>

  <div class="section">📱 Cài vào điện thoại</div>
  ${standalone ? '<p class="small">Bạn đang dùng app đã cài ✓</p>' : isIOS
    ? '<p class="small">Mở trang này bằng <b>Safari</b> → nút <b>Chia sẻ</b> (ô vuông có mũi tên) → <b>Thêm vào MH chính</b>.</p>'
    : '<p class="small">Trên Chrome Android: menu <b>⋮</b> → <b>Cài đặt ứng dụng</b> (hoặc <b>Thêm vào màn hình chính</b>).</p>'}
  <p class="small muted">Sau khi cài, app chạy được khi không có mạng.</p>

  <div class="section">Cài đặt học</div>
  <label class="row" style="color:var(--text);font-size:.94rem;margin:0 0 8px"><input type="checkbox" id="auto" ${S.autoOpen ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)"> Vào app là mở ngay phần ôn nếu có thẻ đến hạn</label>
  <label for="npd" style="margin-top:0">Số thẻ mới mỗi ngày</label><input type="number" id="npd" min="0" max="100" value="${S.newPerDay}">
  <div id="feedBox" class="callout" style="margin-top:10px"><div class="ci">📦</div><div class="grow small">Đang tải Kho từ…</div></div>
  <label for="acc">Giọng đọc</label><select id="acc"><option value="en-GB" ${S.accent === 'en-GB' ? 'selected' : ''}>Anh – Anh</option><option value="en-US" ${S.accent === 'en-US' ? 'selected' : ''}>Anh – Mỹ</option><option value="en-AU" ${S.accent === 'en-AU' ? 'selected' : ''}>Anh – Úc</option></select>
  <label for="rate">Tốc độ đọc: <span id="rv">${S.rate}</span>×</label><input type="range" id="rate" min="0.6" max="1.2" step="0.1" value="${S.rate}">
  <button class="btn block" style="margin-top:8px" data-say="Welcome to your daily IELTS practice.">Thử giọng đọc</button>

  <div class="section">🎮 Gói hình game</div>
  <p class="small muted" style="margin-top:0">Hình nhân vật, quái, vật phẩm, bản đồ cho phần chơi. Lưu một lần trên máy này, chơi được khi không có mạng.</p>
  <details class="toggle" id="gal"><summary>Xem bộ hình và từ tiếng Anh</summary><div id="galBody" class="muted small">Đang tải…</div></details>

  <div class="section">Sao lưu dữ liệu</div>
  <p class="small muted" style="margin-top:0">Dữ liệu chỉ nằm trên máy này. Xoá app hoặc xoá dữ liệu trình duyệt là mất hết, nên thỉnh thoảng hãy xuất một bản sao lưu.</p>
  <div class="row"><button class="btn grow" id="exp">Xuất dữ liệu</button><label class="btn grow" style="margin:0;color:var(--text)">Khôi phục<input type="file" id="restore" accept=".json" hidden></label></div>
  <button class="btn danger block" style="margin-top:8px" id="wipe">Xoá toàn bộ dữ liệu</button>
  <p class="muted small center" style="margin-top:28px">IELTS Mỗi Ngày · bản ${APP_VERSION}</p>`;

  const doImport = async (text) => {
    let obj; try { obj = JSON.parse(text.trim().replace(/^```(?:json)?|```$/g, '')); } catch { return toast('Mã JSON chưa đúng. Hãy sao chép lại toàn bộ đoạn Claude gửi.', 3500); }
    try { const r = await importLesson(obj); toast(`Đã nhập ${r.cards} thẻ và ${r.texts} bài`); $('#json').value = ''; updateBadge(); }
    catch (e) { toast('Lỗi khi nhập: ' + e.message, 3500); }
  };
  $('#doImport').onclick = () => doImport($('#json').value);
  $('#file').onchange = async (e) => { const f = e.target.files[0]; if (f) doImport(await f.text()); };
  $('#restore').onchange = async (e) => { const f = e.target.files[0]; if (f) { await doImport(await f.text()); render(); } };
  $('#doQuick').onclick = async () => {
    const lesson = $('#qlesson').value.trim() || 'Gõ nhanh ' + dstr();
    const obj = parseQuick($('#qtext').value, $('#qtype').value, lesson);
    const n = (obj.vocab || obj.collocations).length; if (!n) return toast('Mỗi dòng cần dạng: từ | nghĩa');
    const r = await importLesson(obj); toast(`Đã thêm ${r.cards} thẻ`); $('#qtext').value = '';
  };
  const saveS = async (patch) => { await updateMeta('settings', (x) => ({ ...x, ...patch }), {}); S = await settings(); };
  const curTimes = () => [$('#rt0').value || '08:00', $('#rt1').value || '13:00', $('#rt2').value || '20:00'];
  const setG = () => { const ts = curTimes(); DISCIPLINE.slots.forEach((sl, i) => { $(`#gcal${i}`).href = gcalLink(ts[i], sl.name); }); }; setG();
  [0, 1, 2].forEach((i) => { $(`#rt${i}`).onchange = async () => { const ts = curTimes(); await saveS({ remindTimes: ts, remindTime: ts[2] }); setG(); toast('Đã lưu 3 khung giờ nhắc'); }; });
  $('#ics').onclick = () => download('nhac-hoc-ielts-3-phien.ics', icsFile(curTimes()), 'text/calendar');
  $('#notif').onclick = enableNotifications;
  $('#testN').onclick = testNotification;
  $('#auto').onchange = (e) => saveS({ autoOpen: e.target.checked });
  const renderFeed = () => feedInfo().then((f) => {
    const box = $('#feedBox'); if (!box) return;
    if (!f) { box.querySelector('.grow').textContent = 'Chưa tải được Kho từ. Có mạng lại thì app tự thêm từ mới.'; return; }
    box.querySelector('.grow').innerHTML = `<b>Kho từ tự động</b>: ${f.idx.words.toLocaleString('vi')} từ + ${f.idx.colloc.toLocaleString('vi')} collocation, A1 → C2. Mỗi ngày app tự thêm thẻ mới cho đủ số ở trên, bạn không cần nhập tay.
      <div style="margin-top:6px">${f.done ? 'Bạn đã đi hết kho 🎉' : `Đang ở: <b>${f.ch.lv}</b> · phần ${f.ch.part}/${f.ofLv}`}</div>
      <label for="fst" style="margin-top:8px">Bắt đầu từ trình độ</label><select id="fst">${f.idx.levels.map((l) => `<option ${l === f.st.start ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="muted" style="margin-top:4px">A1–A2 ≈ band 2–3.5 · B1 ≈ 4–5 · B2 ≈ 5.5–6.5 · C1 ≈ 7–8 · C2 ≈ 8.5+</div>
      <div class="muted" style="margin-top:6px">${esc(f.idx.credits)}</div>`;
    $('#fst').onchange = async (e) => { await setMeta('feed', { start: e.target.value, chunk: -1 }); toast('Từ mới tiếp theo sẽ lấy từ ' + e.target.value); await autoFeed(false); renderFeed(); };
  });
  $('#npd').onchange = async (e) => { await saveS({ newPerDay: Math.max(0, +e.target.value || 0) }); await autoFeed(false); renderFeed(); };
  renderFeed();
  $('#acc').onchange = (e) => saveS({ accent: e.target.value });
  $('#rate').oninput = (e) => { $('#rv').textContent = e.target.value; saveS({ rate: +e.target.value }); };
  $('#exp').onclick = () => exportBackup();
  $('#gal').ontoggle = () => { if ($('#gal').open) viewGallery($('#galBody')); };
  $('#wipe').onclick = async () => { if (!confirm('Xoá toàn bộ từ vựng, bài học và tiến độ? Không thể hoàn tác.')) return; for (const s of ['cards', 'texts', 'meta']) await clearStore(s); await setMeta('seeded', true); toast('Đã xoá'); go('today'); };
}

/* ---------------- Gói hình game (assets/) ---------------- */
const ASSET_CACHE = 'ielts-assets-v1'; // trùng tên trong sw.js
const MODULE_NAMES = { characters: 'Nhân vật', npcs: 'NPC', monsters: 'Quái vật', weapons: 'Vũ khí', items: 'Vật phẩm', 'map-tiles': 'Ô bản đồ', plants: 'Thực vật', architecture: 'Kiến trúc', quests: 'Nhiệm vụ', decorations: 'Trang trí' };
async function assetIndex() {
  const man = await (await fetch('./assets/manifest.json')).json();
  const mods = await Promise.all(Object.keys(man.modules).map(async (m) => (await fetch(`./assets/${man.modules[m].index}`)).json()));
  return { man, mods };
}
async function assetsSaved(files) {
  if (!('caches' in window)) return 0;
  const c = await caches.open(ASSET_CACHE); let n = 0;
  for (const f of files) if (await c.match(new URL('./assets/' + f, location.href).href)) n++;
  return n;
}
async function viewGallery(el) {
  let data; try { data = await assetIndex(); } catch { el.textContent = 'Chưa tải được gói hình. Cần mạng ở lần mở đầu.'; return; }
  const { man, mods } = data; const files = mods.flatMap((m) => m.items.map((x) => x.file));
  const saved = await assetsSaved(files);
  el.innerHTML = `<p class="small" style="margin:8px 0">${files.length} hình · ${(man.totalBytes / 1024).toFixed(0)} KB · đã lưu trên máy <b>${saved}/${files.length}</b></p>
    ${saved < files.length ? '<button class="btn block" id="galSave">⬇️ Lưu cả gói hình về máy</button>' : '<p class="small">✅ Đã lưu đủ, chơi được khi không có mạng.</p>'}
    ${mods.map((m) => `<div class="section" style="margin-top:14px">${MODULE_NAMES[m.module] || m.module} <span class="muted small">${m.count}</span></div>
    <div class="sprites">${m.items.map((x) => `<button class="sprite" data-say="${esc(x.en)}" title="${esc(x.name)}"><img src="./assets/${esc(x.file)}" alt="${esc(x.name)}" loading="lazy" width="48" height="48"><b>${esc(x.en)}</b><span>${esc(x.name)}</span></button>`).join('')}</div>`).join('')}`;
  $('#galSave') && ($('#galSave').onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Đang lưu…';
    try { await (await caches.open(ASSET_CACHE)).addAll(files.map((f) => './assets/' + f)); toast('Đã lưu gói hình trên máy'); }
    catch { toast('Lưu chưa xong, kiểm tra mạng rồi thử lại'); }
    viewGallery(el);
  });
}

/* ---------------- Khởi động ---------------- */
async function boot() {
  try { await navigator.storage?.persist?.(); } catch {}
  if (!(await getMeta('seeded', false))) {
    try { const r = await fetch('./data/sample-lesson.json'); await importLesson(await r.json()); } catch (e) { console.warn('Không tải được bài mẫu', e); }
    await setMeta('seeded', true);
  }
  await updateMeta('bankExtra', (ex) => mergeBank(ex), {}); // gỡ câu trùng do các bản trước nhập lại bài
  await loadRank(); await applyFreeze(); await applyDiscipline(); checkQuests();
  if (!(await getMeta('npd40', false))) { await updateMeta('settings', (x) => ({ ...x, newPerDay: Math.max(40, x.newPerDay || 0) }), {}); await setMeta('npd40', true); } // người học chọn 40 thẻ mới/ngày
  autoFeed().then((n) => { if (n && !state.sub && ['today', 'library'].includes(state.tab)) render(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW', e));
  const p = new URLSearchParams(location.search).get('tab');
  const disc0 = await disciplineState();
  if (p && TITLES[p]) state.tab = p;
  else if (!disc0.pendingTest?.active && (await settings()).autoOpen) { // tự mở phần ôn khi có thẻ đến hạn (trừ khi đang nợ bài kiểm tra trí nhớ)
    const { due } = await queueInfo();
    if (due.length) { state.tab = 'review'; setTimeout(() => toast(`Có ${due.length} thẻ đang chờ, ôn luôn nhé 💪`, 3000), 400); }
  }
  render(); setTimeout(rankIntro, 600);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !session && !state.sub) render(); });
boot();
