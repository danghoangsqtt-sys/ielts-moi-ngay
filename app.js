// IELTS Mỗi Ngày — PWA học IELTS, dữ liệu lưu trên máy (IndexedDB).
// Không có máy chủ, không tài khoản. Sao lưu bằng nút "Xuất dữ liệu".

/* ---------------- Tiện ích ---------------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 864e5;
const pad = (n) => String(n).padStart(2, '0');
const dstr = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = (s) => String(s ?? '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const TYPE_LABEL = { vocab: 'Từ vựng', colloc: 'Collocation', grammar: 'Ngữ pháp' };
const TYPE_COLOR = { vocab: 'blue', colloc: 'purple', grammar: 'yellow' };
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms); }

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

const DEFAULTS = { newPerDay: 15, remindTime: '20:00', rate: 0.9, accent: 'en-GB', autoOpen: true };
async function settings() { return { ...DEFAULTS, ...(await getMeta('settings', {})) }; }

/* ---------------- Nhật ký học & chuỗi ngày ---------------- */
async function bump(kind, n = 1) {
  const log = await getMeta('log', {}); const k = dstr();
  log[k] = log[k] || { reviews: 0, games: 0, reading: 0, listening: 0 };
  log[k][kind] = (log[k][kind] || 0) + n;
  await setMeta('log', log);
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
    for (const v of L.vocab || L.vocabulary || []) addCard({ type: 'vocab', lesson, front: v.word || v.term || v.front, back: v.meaning || v.vi || v.back, ipa: v.ipa || '', pos: v.pos || '', example: v.example || '', exampleVi: v.example_vi || v.exampleVi || '', note: v.note || '' });
    for (const v of L.collocations || L.collocation || []) addCard({ type: 'colloc', lesson, front: v.phrase || v.collocation || v.front, back: v.meaning || v.vi || v.back, example: v.example || '', exampleVi: v.example_vi || v.exampleVi || '', note: v.note || '' });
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
  if (cards.length) await putMany('cards', cards);
  if (texts.length) await putMany('texts', texts);
  return { cards: cards.length, texts: texts.length };
}
// Dán nhanh: mỗi dòng "từ | nghĩa | ví dụ"
function parseQuick(text, type, lesson) {
  const items = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/\s*[|\t]\s*/));
  const key = type === 'colloc' ? 'collocations' : 'vocab';
  return { lesson, [key]: items.filter((p) => p.length >= 2).map(([a, b, ex]) => type === 'colloc' ? { phrase: a, meaning: b, example: ex || '' } : { word: a, meaning: b, example: ex || '' }) };
}
async function exportBackup() {
  const data = { app: 'ielts-app-backup', version: 1, exported: new Date().toISOString(), cards: await all('cards'), texts: await all('texts'), meta: await all('meta') };
  download(`ielts-sao-luu-${dstr()}.json`, JSON.stringify(data), 'application/json');
}
async function restoreBackup(b) {
  if (!confirm('Khôi phục sẽ thay toàn bộ dữ liệu hiện tại bằng bản sao lưu. Tiếp tục?')) return { cards: 0, texts: 0 };
  for (const s of ['cards', 'texts', 'meta']) await clearStore(s);
  await putMany('cards', b.cards || []); await putMany('texts', b.texts || []); await putMany('meta', b.meta || []);
  return { cards: (b.cards || []).length, texts: (b.texts || []).length };
}
function download(name, content, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------------- Nhắc học ---------------- */
function icsFile(time) {
  const [h, m] = time.split(':'); const t = new Date(Date.now() + DAY);
  const start = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}T${h}${m}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const url = location.origin + location.pathname;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IELTS Moi Ngay//VI', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:ielts-daily-${Date.now()}@ielts-app`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT45M', 'RRULE:FREQ=DAILY',
    'SUMMARY:Học IELTS hôm nay 📚', `DESCRIPTION:Ôn thẻ đến hạn\\, chơi 1 trò chơi\\, luyện nghe hoặc đọc 1 bài. Mở app: ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Đến giờ học IELTS', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function gcalLink(time) {
  const [h, m] = time.split(':'); const t = new Date(Date.now() + DAY);
  const d = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
  const end = new Date(t); end.setHours(+h, +m + 45);
  const e = `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: 'Học IELTS hôm nay 📚', details: 'Mở app: ' + location.origin, dates: `${d}T${h}${m}00/${e}`, recur: 'RRULE:FREQ=DAILY' });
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
const TITLES = { today: 'Hôm nay', review: 'Ôn tập', games: 'Trò chơi', practice: 'Nghe · Đọc', library: 'Kho bài', more: 'Thêm bài & Cài đặt' };
const PAGE_ICON = { today: '☀️', review: '🗂️', games: '🎲', practice: '🎧', library: '📚', more: '⚙️' };
const PAGE_SUB = { review: 'Ôn đúng lúc sắp quên, nhớ lâu hơn.', games: 'Học từ mà không thấy chán.', practice: 'Mỗi ngày một bài nghe hoặc một bài đọc.', library: 'Toàn bộ từ vựng, collocation và ngữ pháp của bạn.', more: 'Nhập bài mới, nhắc học, sao lưu.' };
function go(tab, sub = null, subTitle = '') { window.speechSynthesis?.cancel(); if (tab !== 'review') session = null; state.tab = tab; state.sub = sub; state.subTitle = subTitle; render(); window.scrollTo(0, 0); }
document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => go(b.dataset.tab));
$('#settingsBtn').onclick = () => go('more');
$('#backBtn').onclick = () => go(state.tab);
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
  const { due, fresh, cards } = await queueInfo();
  const L = (await getMeta('log', {}))[dstr()] || {}; const texts = await all('texts');
  const words = cards.filter((c) => c.type !== 'grammar');
  const n = due.length + fresh.length;
  if (n) return { em: '🗂️', t: `Ôn ${n} thẻ`, d: `${due.length} thẻ đến hạn · ${fresh.length} thẻ mới, mỗi thẻ mới kèm 1 bài tập`, act: () => go('review') };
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
      if (warm.i >= warm.qs.length) { await setMeta('warmup', dstr()); await bump('warmup'); toast(`Khởi động xong: đúng ${warm.score}/3${warm.score < 3 ? '. Từ sai đã vào phần ôn.' : ' 🎉'}`, 3000); }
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
  const tasks = [
    [n === 0 && (L.reviews || 0) > 0, `Ôn ${due.length} thẻ đến hạn và ${fresh.length} thẻ mới`, 'review', n === 0 && !(L.reviews) ? 'Không có thẻ nào hôm nay' : `Đã ôn ${L.reviews || 0} lượt`],
    [(L.games || 0) > 0, 'Chơi 1 trò chơi từ vựng', 'games', `${L.games || 0} lượt hôm nay`],
    [(L.linked || 0) > 0, 'Làm 1 bài tập liên kết', 'games', 'Điền đoạn, ghép collocation, viết câu, xếp chủ đề'],
    [(L.listening || 0) > 0, 'Luyện nghe 1 bài', 'practice', `${texts.filter((t) => t.kind === 'listening').length} bài trong kho`],
    [(L.reading || 0) > 0, 'Luyện đọc 1 bài', 'practice', `${texts.filter((t) => t.kind === 'reading').length} bài trong kho`],
  ];
  const doneN = tasks.filter((t) => t[0]).length;
  // 7 ngày gần nhất
  const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  const days = Array.from({ length: 7 }, (_, i) => { const t = Date.now() - (6 - i) * DAY; const d = new Date(t); return { on: active(dstr(t)), lab: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()], today: i === 6 }; });
  const last = Object.keys(log).filter(active).sort().pop();
  const gap = last ? Math.round((sod() - sod(new Date(last + 'T00:00').getTime())) / DAY) : 0;
  const ms = await milestone(log, cards);
  const nx = await nextStep();
  el.innerHTML = `
  <div class="muted small" style="margin:-6px 0 12px">${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
  <div class="week">${days.map((d) => `<div class="${d.on ? 'on' : ''} ${d.today ? 'today' : ''}"><i></i><span>${d.lab}</span></div>`).join('')}<div class="streak">🔥 <b>${streak(log)}</b> ngày</div></div>
  ${ms ? `<div class="callout yellow"><div class="ci">🎉</div><div class="grow small">${esc(ms)}</div></div>` : ''}
  ${gap >= 2 ? `<div class="callout"><div class="ci">👋</div><div class="grow small">Bạn đã nghỉ ${gap} ngày. ${n ? `Có ${n} thẻ đang chờ — ôn 5 phút thôi là bắt kịp.` : 'Học một chút để giữ nhịp nhé.'}</div></div>` : ''}
  ${nextCard(nx)}
  ${await warmupHTML()}
  <div class="row" style="margin:22px 0 6px"><div class="section grow" style="margin:0">Mục tiêu hôm nay</div><span class="muted small">${doneN}/${tasks.length}</span></div>
  <div class="progress"><i style="width:${(doneN / tasks.length) * 100}%"></i></div>
  ${doneN === tasks.length ? '<div class="callout blue"><div class="ci">🌟</div><div class="grow small">Hoàn thành mục tiêu hôm nay. Mai gặp lại!</div></div>' : ''}
  <ul class="tasks">
    ${tasks.map(([done, t, tab, sub]) => `<li class="${done ? 'done' : ''}" data-go="${tab}"><span class="chk">${done ? '✓' : ''}</span><div class="grow"><div class="t">${t}</div><div class="muted small">${sub}</div></div><span class="arrow">›</span></li>`).join('')}
  </ul>
  ${notify?.on ? '' : `<div class="callout yellow" style="margin-top:14px"><div class="ci">⏰</div><div class="grow small">Chưa đặt lời nhắc học mỗi ngày. <a href="#" data-go="more" style="color:inherit;font-weight:600">Đặt lời nhắc</a></div></div>`}
  <div class="section">Kho của bạn</div>
  <div class="stats">
    <div class="stat"><b>${count('vocab')}</b><span>Từ vựng</span></div><div class="stat"><b>${count('colloc')}</b><span>Collocation</span></div>
    <div class="stat"><b>${learned}</b><span>Thẻ đã nhớ chắc</span></div><div class="stat" data-hard style="cursor:pointer"><b>${hard}</b><span>⭐ Từ khó</span></div>
  </div>
  <button class="btn block" style="margin-top:12px" data-go="more">＋ Thêm bài học mới</button>`;
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = (e) => { e.preventDefault(); go(b.dataset.go); });
  el.querySelector('[data-hard]').onclick = () => { state.libFilter = 'hard'; go('library'); };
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
      if (norm(ex.opts[ex.picked]) !== norm(ex.ans)) { session.wrong++; await markWeak(ex.c); const fresh = await get('cards', ex.c.id); const i = session.queue.findIndex((x) => x.id === ex.c.id); if (i >= 0) session.queue.splice(i, 1); else session.done = Math.max(0, session.done - 1); session.queue.splice(Math.min(session.queue.length, 3), 0, fresh); }
      viewReview(el);
    });
    $('#xnext') && ($('#xnext').onclick = () => { session.ex = null; viewReview(el); });
    return;
  }
  const c = session.queue[0];
  if (!c) {
    const finished = session.total > 0; const s = session; session = null;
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
  const back = `<div class="back" style="${reverse ? 'font-size:1.5rem;font-weight:700' : ''}">${esc(a)} ${reverse ? spk(c.front) : ''}</div>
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
    const g = +b.dataset.g; const n = schedule({ ...(await get('cards', c.id)), ...c }, g);
    if (!c.seen) { const nt = await getMeta('newToday', { date: '', count: 0 }); await setMeta('newToday', { date: dstr(), count: (nt.date === dstr() ? nt.count : 0) + 1 }); }
    await put('cards', n); await bump('reviews');
    session.queue.shift(); session.shown = false;
    if (g === 0) session.wrong++;
    if (!c.seen && c.type !== 'grammar') { session.ex = buildExercise(n, session.pool); }
    if (n.state === 'learning') session.queue.splice(Math.min(session.queue.length, n.step === 0 ? 3 : 8), 0, n); // gặp lại ngay trong buổi
    else session.done++;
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
  ];
  const linkPool = cards; const avail = {
    cloze: linkPool.filter((c) => findTerm(c.example, c.front)).length, cmatch: linkPool.filter((c) => c.type === 'colloc' && c.front.includes(' ')).length,
    write: linkPool.length, sort: lessons.length,
  };
  const row = (k, em, t, d, ok) => `<div class="link-row" data-game="${k}" data-title="${t}" style="${ok ? '' : 'opacity:.4;pointer-events:none'}"><span class="em">${em}</span><div class="grow"><div class="t">${t}</div><div class="muted small">${d}</div></div><span class="muted">›</span></div>`;
  el.innerHTML = `<label for="lsel" style="margin-top:0">Bài học</label><select id="lsel" style="margin-bottom:14px">
    <option value="">Tất cả bài (${cards.length} thẻ)</option><option value="__hard" ${pick === '__hard' ? 'selected' : ''}>⭐ Từ khó (${cards.filter((c) => c.hard || (c.lapses || 0) >= 2).length})</option><option value="__recent" ${pick === '__recent' ? 'selected' : ''}>🕘 Vừa học (${cards.filter((c) => c.seen && rungOf(c) <= 1).length})</option>
    ${lessons.map((l) => `<option ${l === pick ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <div class="list">${G.map(([k, em, t, d, min]) => row(k, em, t, d, pool.length >= min)).join('')}</div>
    ${pool.length < 4 ? '<p class="muted small">Cần ít nhất 4 từ để chơi trắc nghiệm và ghép từ.</p>' : ''}
    <div class="section">Bài tập liên kết</div>
    <p class="muted small" style="margin-top:0">Trộn từ của nhiều bài và nhiều chủ đề để não tạo liên kết giữa các từ, nhớ lâu hơn học từng từ riêng lẻ.</p>
    <div class="list">${LINK_GAMES.map(([k, em, t, d, min]) => row(k, em, t, d, avail[k] >= min)).join('')}</div>
    ${lessons.length < 2 ? '<p class="muted small">“Xếp từ theo chủ đề” mở khi bạn có từ 2 bài trở lên.</p>' : ''}
    <p class="muted small">Chọn sai từ nào, từ đó sẽ quay lại phần Ôn tập hôm nay.</p>`;
  $('#lsel').onchange = async (e) => { await setMeta('gameLesson', e.target.value); viewGames(el); };
  el.querySelectorAll('[data-game]').forEach((b) => b.onclick = () => startGame(b.dataset.game, LINK_GAMES.some((x) => x[0] === b.dataset.game) ? linkPool : pool, b.dataset.title));
}
function startGame(kind, pool, title) { game = GAMES[kind](pool); game.kind = kind; state.tab = 'games'; state.sub = kind; state.subTitle = title; render(); window.scrollTo(0, 0); }
async function endGame(el, title, detail) {
  await bump(LINK_GAMES.some((x) => x[0] === game?.kind) ? 'linked' : 'games');
  const nx = await nextStep();
  el.innerHTML = `<div class="hero center" style="padding:28px 16px"><div style="font-size:2.4rem">🏁</div><div style="font-size:1.2rem;font-weight:600;margin-top:6px">${title}</div><p class="muted small">${detail}</p>
  <div class="row"><button class="btn grow" id="again">Chơi lại</button><button class="btn grow" id="back">Trò khác</button></div></div>${nextCard(nx)}`;
  const kind = game.kind, pool = game.pool;
  $('#again').onclick = () => { game = GAMES[kind](pool); game.kind = kind; game.render(el); };
  $('#back').onclick = () => go('games');
  bindNext(el, nx);
}
function matchGame(pool, pairs, hint) {
  const g = { pool, left: shuffle(pairs), right: shuffle(pairs), sel: null, done: new Set(), miss: 0, t0: Date.now() };
  g.render = (el) => {
    if (g.done.size === pairs.length) return endGame(el, `Hoàn thành trong ${Math.round((Date.now() - g.t0) / 1000)} giây`, `Ghép sai ${g.miss} lần`);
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
  flash(pool) {
    const g = { pool, list: weightedPick(pool, 20), i: 0, flipped: false, know: 0, again: [] };
    g.render = (el) => {
      const c = g.list[g.i];
      if (!c) { if (g.again.length) { g.list = g.again; g.again = []; g.i = 0; return g.render(el); } return endGame(el, 'Xong bộ thẻ', `Nhớ ngay: ${g.know} thẻ`); }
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
      const q = g.qs[g.i]; if (!q) return endGame(el, `Đúng ${g.score}/${g.qs.length}`, g.score >= 8 ? 'Rất tốt!' : 'Các từ sai đã được đưa vào phần Ôn tập hôm nay.');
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
      const c = g.list[g.i]; if (!c) return endGame(el, `Viết đúng ${g.score}/${g.list.length}`, 'Nghe và viết giúp nhớ cả âm lẫn chính tả.');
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
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Xong bài điền từ', 'Câu từ nhiều bài khác nhau giúp bạn dùng từ trong ngữ cảnh.'));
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
      $('#chk').onclick = async () => { g.text = $('#wt').value; if (!g.text.trim()) return toast('Hãy viết ít nhất một câu'); g.checked = true; const w = await getMeta('writings', []); w.push({ at: Date.now(), words: g.set.map((c) => c.front), text: g.text }); await setMeta('writings', w.slice(-200)); g.render(el); };
      $('#nw').onclick = () => { newSet(); g.render(el); };
      $('#cp') && ($('#cp').onclick = async () => { const t = `Chấm giúp tôi câu IELTS này (từ cần dùng: ${g.set.map((c) => c.front).join(', ')}):\n${g.text}`; try { await navigator.clipboard.writeText(t); toast('Đã sao chép'); } catch { toast('Không sao chép được, hãy bôi đen để copy'); } });
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Đã viết xong', 'Dùng từ trong câu của chính mình là cách nhớ sâu nhất.'));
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
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Xong phần xếp chủ đề', 'Nhớ từ theo nhóm chủ đề giúp bạn lấy từ nhanh hơn khi nói và viết.'));
    };
    return g;
  },
};

/* ---------------- Nghe · Đọc ---------------- */
async function viewPractice(el) {
  const texts = (await all('texts')).filter((t) => t.kind === 'reading' || t.kind === 'listening');
  if (state.sub) { const t = texts.find((x) => x.id === state.sub); if (t) return viewText(el, t, (await all('cards')).filter((c) => c.type !== 'grammar')); }
  const kind = (await getMeta('practiceKind', 'listening'));
  const list = texts.filter((t) => t.kind === kind);
  el.innerHTML = `<div class="chips"><button class="chip ${kind === 'listening' ? 'on' : ''}" data-k="listening">Luyện nghe</button><button class="chip ${kind === 'reading' ? 'on' : ''}" data-k="reading">Luyện đọc</button></div>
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
      st.submitted = true; st.showText = true; draw();
      await bump(t.kind); const s = st.score;
      await put('texts', { ...t, best: Math.max(t.best ?? 0, s), lastScore: s, lastDone: Date.now() });
      st.nx = await nextStep(); draw();
    });
    $('#redo') && ($('#redo').onclick = () => { st.picks = {}; st.submitted = false; st.nx = null; st.showText = !listening; draw(); });
  };
  draw();
}

/* ---------------- Kho bài ---------------- */
async function viewLibrary(el) {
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
    body = cs.map((c) => `<details class="item"><summary class="row" style="flex-wrap:nowrap"><span class="grow"><span style="font-weight:600">${c.hard ? '⭐ ' : ''}${esc(c.front)}</span> <span class="muted">${esc(c.back)}</span></span>${meter(c)}</summary>
      <div class="small" style="margin-top:6px">${spk(c.front)} ${esc(c.ipa)} ${c.pos ? '· ' + esc(c.pos) : ''}</div>
      ${c.example ? `<div class="ex small">${esc(c.example)}</div>` : ''}${c.exampleVi ? `<div class="muted small">${esc(c.exampleVi)}</div>` : ''}
      <div class="muted small" style="margin-top:4px"><span class="tag">${esc(c.lesson)}</span> ${c.seen ? `ôn lại sau ${Math.max(0, Math.ceil((c.due - Date.now()) / DAY))} ngày` : 'chưa học'}${c.lapses ? ` · quên ${c.lapses} lần` : ''}</div>
      <button class="btn" style="margin-top:8px;min-height:32px;padding:4px 10px;font-size:.85rem" data-star="${esc(c.id)}">${c.hard ? '☆ Bỏ đánh dấu từ khó' : '⭐ Đánh dấu từ khó'}</button></details>`).join('');
  }
  el.innerHTML = `<div class="chips">${[['vocab', 'Từ vựng'], ['colloc', 'Collocation'], ['grammar', 'Ngữ pháp'], ['hard', '⭐ Từ khó'], ['lessons', 'Các bài']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
  ${f !== 'lessons' ? `<input type="search" id="q" placeholder="Tìm…" value="${esc(qv)}" style="margin-bottom:6px">` : ''}
  <div class="list">${body || '<p class="muted">Chưa có mục nào.</p>'}</div>
  <button class="btn block" id="add">＋ Thêm bài học</button>`;
  el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { state.libFilter = b.dataset.f; viewLibrary(el); });
  $('#q') && ($('#q').oninput = (e) => { state.libQuery = e.target.value; clearTimeout(viewLibrary._t); viewLibrary._t = setTimeout(async () => { await viewLibrary(el); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
  $('#add').onclick = () => go('more');
  el.querySelectorAll('[data-star]').forEach((b) => b.onclick = async () => { await toggleHard(b.dataset.star); viewLibrary(el); });
  el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
    const l = b.dataset.del; if (!confirm(`Xoá bài "${l}" cùng toàn bộ thẻ và tiến độ của bài này?`)) return;
    await delMany('cards', cards.filter((c) => c.lesson === l).map((c) => c.id)); await delMany('texts', texts.filter((t) => t.lesson === l).map((t) => t.id));
    toast('Đã xoá'); viewLibrary(el);
  });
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

  <div class="section">⏰ Nhắc học mỗi ngày</div>
  <label for="rtime" style="margin-top:0">Giờ học</label><input type="time" id="rtime" value="${S.remindTime}">
  <p class="small" style="margin:14px 0 6px"><b>Cách 1 · chắc chắn nhất:</b> thêm lời nhắc lặp lại hằng ngày vào ứng dụng Lịch.</p>
  <div class="row"><button class="btn grow" id="ics">📅 Tải lịch nhắc</button><a class="btn grow" id="gcal" target="_blank" rel="noopener">Google Calendar</a></div>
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
  <label for="acc">Giọng đọc</label><select id="acc"><option value="en-GB" ${S.accent === 'en-GB' ? 'selected' : ''}>Anh – Anh</option><option value="en-US" ${S.accent === 'en-US' ? 'selected' : ''}>Anh – Mỹ</option><option value="en-AU" ${S.accent === 'en-AU' ? 'selected' : ''}>Anh – Úc</option></select>
  <label for="rate">Tốc độ đọc: <span id="rv">${S.rate}</span>×</label><input type="range" id="rate" min="0.6" max="1.2" step="0.1" value="${S.rate}">
  <button class="btn block" style="margin-top:8px" data-say="Welcome to your daily IELTS practice.">Thử giọng đọc</button>

  <div class="section">Sao lưu dữ liệu</div>
  <p class="small muted" style="margin-top:0">Dữ liệu chỉ nằm trên máy này. Xoá app hoặc xoá dữ liệu trình duyệt là mất hết, nên thỉnh thoảng hãy xuất một bản sao lưu.</p>
  <div class="row"><button class="btn grow" id="exp">Xuất dữ liệu</button><label class="btn grow" style="margin:0;color:var(--text)">Khôi phục<input type="file" id="restore" accept=".json" hidden></label></div>
  <button class="btn danger block" style="margin-top:8px" id="wipe">Xoá toàn bộ dữ liệu</button>
  <p class="muted small center" style="margin-top:28px">IELTS Mỗi Ngày · bản 1.1</p>`;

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
  const saveS = async (patch) => { await setMeta('settings', { ...(await getMeta('settings', {})), ...patch }); S = await settings(); };
  const setG = () => { $('#gcal').href = gcalLink($('#rtime').value || '20:00'); }; setG();
  $('#rtime').onchange = async (e) => { await saveS({ remindTime: e.target.value }); setG(); };
  $('#ics').onclick = () => download('nhac-hoc-ielts.ics', icsFile($('#rtime').value || '20:00'), 'text/calendar');
  $('#notif').onclick = enableNotifications;
  $('#testN').onclick = testNotification;
  $('#auto').onchange = (e) => saveS({ autoOpen: e.target.checked });
  $('#npd').onchange = (e) => saveS({ newPerDay: Math.max(0, +e.target.value || 0) });
  $('#acc').onchange = (e) => saveS({ accent: e.target.value });
  $('#rate').oninput = (e) => { $('#rv').textContent = e.target.value; saveS({ rate: +e.target.value }); };
  $('#exp').onclick = exportBackup;
  $('#wipe').onclick = async () => { if (!confirm('Xoá toàn bộ từ vựng, bài học và tiến độ? Không thể hoàn tác.')) return; for (const s of ['cards', 'texts', 'meta']) await clearStore(s); await setMeta('seeded', true); toast('Đã xoá'); go('today'); };
}

/* ---------------- Khởi động ---------------- */
async function boot() {
  try { await navigator.storage?.persist?.(); } catch {}
  if (!(await getMeta('seeded', false))) {
    try { const r = await fetch('./data/sample-lesson.json'); await importLesson(await r.json()); } catch (e) { console.warn('Không tải được bài mẫu', e); }
    await setMeta('seeded', true);
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW', e));
  const p = new URLSearchParams(location.search).get('tab');
  if (p && TITLES[p]) state.tab = p;
  else if ((await settings()).autoOpen) { // tự mở phần ôn khi có thẻ đến hạn
    const { due } = await queueInfo();
    if (due.length) { state.tab = 'review'; setTimeout(() => toast(`Có ${due.length} thẻ đang chờ, ôn luôn nhé 💪`, 3000), 400); }
  }
  render();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !session && !state.sub) render(); });
boot();
