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

const DEFAULTS = { newPerDay: 15, remindTime: '20:00', rate: 0.9, accent: 'en-GB' };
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

/* ---------------- Ôn tập ngắt quãng (SM-2 rút gọn) ---------------- */
// grade: 0 Quên, 1 Khó, 2 Được, 3 Dễ
function schedule(c, g, now = Date.now()) {
  c = { ...c }; c.ease = c.ease || 2.5; c.reps = c.reps || 0;
  if (g === 0) { c.lapses = (c.lapses || 0) + 1; c.reps = 0; c.interval = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = now + 10 * 60e3; }
  else {
    let iv;
    if (c.reps === 0) iv = g === 3 ? 4 : 1;
    else if (c.reps === 1) iv = g === 1 ? 2 : g === 2 ? 3 : 6;
    else iv = Math.round((c.interval || 1) * (g === 1 ? 1.2 : g === 2 ? c.ease : c.ease * 1.3));
    iv = Math.max(1, Math.min(iv, 365));
    c.ease = Math.max(1.3, c.ease + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0));
    c.reps++; c.interval = iv; c.due = sod(now) + iv * DAY;
  }
  c.seen = true; c.last = now;
  return c;
}
const ivLabel = (c, g) => { const n = schedule(c, g); return g === 0 ? '10 phút' : n.interval + ' ngày'; };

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

/* ---------------- Hôm nay ---------------- */
async function viewToday(el) {
  const { cards, due, fresh } = await queueInfo();
  const log = await getMeta('log', {}); const L = log[dstr()] || {};
  const notify = await getMeta('notify', null);
  const texts = await all('texts');
  const learned = cards.filter((c) => (c.interval || 0) >= 21).length;
  const count = (t) => cards.filter((c) => c.type === t).length;
  const n = due.length + fresh.length;
  const tasks = [
    [n === 0 && (L.reviews || 0) > 0, `Ôn ${due.length} thẻ đến hạn và ${fresh.length} thẻ mới`, 'review', n === 0 && !(L.reviews) ? 'Không có thẻ nào hôm nay' : `Đã ôn ${L.reviews || 0} lượt`],
    [(L.games || 0) > 0, 'Chơi 1 trò chơi từ vựng', 'games', `${L.games || 0} lượt hôm nay`],
    [(L.listening || 0) > 0, 'Luyện nghe 1 bài', 'practice', `${texts.filter((t) => t.kind === 'listening').length} bài trong kho`],
    [(L.reading || 0) > 0, 'Luyện đọc 1 bài', 'practice', `${texts.filter((t) => t.kind === 'reading').length} bài trong kho`],
  ];
  el.innerHTML = `
  <div class="muted small" style="margin:-6px 0 14px">${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })} · 🔥 Chuỗi ${streak(log)} ngày</div>
  <div class="hero">
    <div class="row"><div class="grow"><div class="big">${n}</div><div class="muted small" style="margin-top:6px">thẻ cần học hôm nay</div></div>
    <button class="btn primary" data-go="review" ${n ? '' : 'disabled'}>${n ? 'Bắt đầu ôn' : 'Đã xong 🎉'}</button></div>
  </div>
  <div class="section">Việc hôm nay</div>
  <ul class="tasks">
    ${tasks.map(([done, t, tab, sub]) => `<li class="${done ? 'done' : ''}" data-go="${tab}"><span class="chk">${done ? '✓' : ''}</span><div class="grow"><div class="t">${t}</div><div class="muted small">${sub}</div></div><span class="arrow">›</span></li>`).join('')}
  </ul>
  ${notify?.on ? '' : `<div class="callout yellow" style="margin-top:14px"><div class="ci">⏰</div><div class="grow small">Chưa đặt lời nhắc học mỗi ngày. <a href="#" data-go="more" style="color:inherit;font-weight:600">Đặt lời nhắc</a></div></div>`}
  <div class="section">Kho của bạn</div>
  <div class="stats">
    <div class="stat"><b>${count('vocab')}</b><span>Từ vựng</span></div><div class="stat"><b>${count('colloc')}</b><span>Collocation</span></div>
    <div class="stat"><b>${texts.filter((t) => t.kind === 'grammar').length}</b><span>Chủ điểm ngữ pháp</span></div><div class="stat"><b>${learned}</b><span>Thẻ đã nhớ lâu</span></div>
  </div>
  <button class="btn block" style="margin-top:12px" data-go="more">＋ Thêm bài học mới</button>`;
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = (e) => { e.preventDefault(); go(b.dataset.go); });
}

/* ---------------- Ôn tập ---------------- */
let session = null;
async function viewReview(el) {
  if (!session) {
    const { due, fresh } = await queueInfo();
    session = { queue: [...shuffle(due), ...fresh], done: 0, total: due.length + fresh.length, shown: false };
  }
  const c = session.queue[0];
  if (!c) {
    const finished = session.total > 0; session = null;
    el.innerHTML = `<div class="card center"><div class="big">${finished ? '🎉' : '✅'}</div><p>${finished ? 'Xong phần ôn hôm nay!' : 'Không có thẻ nào cần ôn lúc này.'}</p>
    <button class="btn primary block" id="toGames">Chơi trò chơi từ vựng</button></div>
    <p class="muted small center">Thẻ được hẹn lại theo mức nhớ của bạn: càng nhớ tốt, càng lâu mới gặp lại.</p>`;
    $('#toGames').onclick = () => go('games'); return;
  }
  const pct = Math.round((session.done / Math.max(1, session.total)) * 100);
  const back = `<div class="back">${esc(c.back)}</div>
    ${c.ipa || c.pos ? `<div class="muted small">${esc(c.ipa)} ${c.pos ? '· ' + esc(c.pos) : ''}</div>` : ''}
    ${c.example ? `<div class="ex">${esc(c.example)} ${spk(c.example)}</div>` : ''}${c.exampleVi ? `<div class="muted small">${esc(c.exampleVi)}</div>` : ''}
    ${c.explain ? `<div class="explain">${esc(c.explain)}</div>` : ''}${c.type === 'grammar' && c.note ? `<div class="muted small" style="margin-top:6px">Chủ điểm: ${esc(c.note)}</div>` : ''}`;
  el.innerHTML = `<div class="progress"><i style="width:${pct}%"></i></div>
  <div class="row small muted" style="margin-bottom:8px"><span class="tag ${TYPE_COLOR[c.type]}">${TYPE_LABEL[c.type]}</span>${c.seen ? '' : '<span class="tag green">Mới</span>'}<span class="grow"></span>còn ${session.queue.length}</div>
  <div class="card flash" id="flash">
    <div class="front">${esc(c.front)} ${c.type !== 'grammar' ? spk(c.front) : ''}</div>
    ${c.type === 'grammar' ? '<div class="muted small">Điền dạng đúng</div>' : ''}
    ${session.shown ? back : '<div class="muted small" style="margin-top:14px">Chạm để xem nghĩa</div>'}
  </div>
  ${session.shown ? `<div class="grades">${['Quên', 'Khó', 'Được', 'Dễ'].map((l, g) => `<button class="btn g${g}" data-g="${g}">${l}<small>${ivLabel(c, g)}</small></button>`).join('')}</div>`
    : '<button class="btn primary block" id="show">Xem đáp án</button>'}`;
  const show = () => { session.shown = true; if (c.type !== 'grammar') speak(c.front); viewReview(el); };
  if (!session.shown) { $('#flash').onclick = show; $('#show').onclick = show; }
  el.querySelectorAll('[data-g]').forEach((b) => b.onclick = async () => {
    const g = +b.dataset.g; const n = schedule(c, g);
    if (!c.seen) { const nt = await getMeta('newToday', { date: '', count: 0 }); await setMeta('newToday', { date: dstr(), count: (nt.date === dstr() ? nt.count : 0) + 1 }); }
    await put('cards', n); await bump('reviews');
    session.queue.shift(); session.shown = false;
    if (g === 0) session.queue.push(n); else session.done++;
    viewReview(el);
  });
}

/* ---------------- Trò chơi ---------------- */
let game = null;
async function viewGames(el) {
  if (state.sub && game) return game.render(el);
  game = null;
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  const lessons = [...new Set(cards.map((c) => c.lesson))];
  const pick = await getMeta('gameLesson', '');
  const pool = cards.filter((c) => !pick || c.lesson === pick);
  const G = [
    ['flash', '🃏', 'Thẻ ghi nhớ', 'Lật thẻ, tự kiểm tra nghĩa', 1],
    ['quiz', '✅', 'Trắc nghiệm', '10 câu, chọn nghĩa đúng', 4],
    ['match', '🧩', 'Ghép từ', 'Ghép từ với nghĩa nhanh nhất', 4],
    ['spell', '✍️', 'Nghe & viết', 'Nghe máy đọc rồi gõ lại từ', 1],
  ];
  el.innerHTML = `<label for="lsel" style="margin-top:0">Bài học</label><select id="lsel" style="margin-bottom:14px"><option value="">Tất cả bài (${cards.length} thẻ)</option>
    ${lessons.map((l) => `<option ${l === pick ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <div class="list">${G.map(([k, em, t, d, min]) => `<div class="link-row" data-game="${k}" data-title="${t}" style="${pool.length < min ? 'opacity:.4;pointer-events:none' : ''}"><span class="em">${em}</span><div class="grow"><div class="t">${t}</div><div class="muted small">${d}</div></div><span class="muted">›</span></div>`).join('')}</div>
    ${pool.length < 4 ? '<p class="muted small center">Cần ít nhất 4 từ để chơi trắc nghiệm và ghép từ.</p>' : ''}`;
  $('#lsel').onchange = async (e) => { await setMeta('gameLesson', e.target.value); viewGames(el); };
  el.querySelectorAll('[data-game]').forEach((b) => b.onclick = () => { game = GAMES[b.dataset.game](pool); state.sub = b.dataset.game; state.subTitle = b.dataset.title; render(); });
}
async function endGame(el, title, detail) {
  await bump('games');
  el.innerHTML = `<div class="card center"><div class="big">🏁</div><h2>${title}</h2><p class="muted">${detail}</p>
  <button class="btn primary block" id="again">Chơi lại</button><button class="btn block" style="margin-top:8px" id="back">Chọn trò khác</button></div>`;
  const kind = state.sub;
  $('#again').onclick = () => { game = GAMES[kind](game.pool); game.render(el); };
  $('#back').onclick = () => go('games');
}
const GAMES = {
  flash(pool) {
    const g = { pool, list: shuffle(pool).slice(0, 20), i: 0, flipped: false, know: 0, again: [] };
    g.render = (el) => {
      const c = g.list[g.i];
      if (!c) { if (g.again.length) { g.list = g.again; g.again = []; g.i = 0; return g.render(el); } return endGame(el, 'Xong bộ thẻ', `Nhớ ngay: ${g.know} thẻ`); }
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" id="f"><div class="front">${esc(g.flipped ? c.back : c.front)} ${g.flipped ? '' : spk(c.front)}</div>
      ${g.flipped && c.example ? `<div class="ex">${esc(c.example)}</div>` : ''}<div class="muted small" style="margin-top:12px">Chạm để lật</div></div>
      <div class="row"><button class="btn grow" id="no">😕 Chưa nhớ</button><button class="btn primary grow" id="yes">😊 Nhớ rồi</button></div>`;
      $('#f').onclick = () => { g.flipped = !g.flipped; g.render(el); };
      $('#no').onclick = () => { g.again.push(c); g.i++; g.flipped = false; g.render(el); };
      $('#yes').onclick = () => { g.know++; g.i++; g.flipped = false; g.render(el); };
    };
    return g;
  },
  quiz(pool) {
    const qs = shuffle(pool).slice(0, 10).map((c) => {
      const dir = Math.random() < 0.5; // true: Anh → Việt
      const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3);
      return { c, dir, opts: shuffle([c, ...others]) };
    });
    const g = { pool, qs, i: 0, score: 0, answered: null };
    g.render = (el) => {
      const q = g.qs[g.i]; if (!q) return endGame(el, `Đúng ${g.score}/${g.qs.length}`, g.score >= 8 ? 'Rất tốt!' : 'Các từ sai sẽ dễ nhớ hơn nếu bạn ôn lại trong phần Ôn tập.');
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.qs.length) * 100}%"></i></div>
      <div class="card center"><div class="muted small">${q.dir ? 'Nghĩa của' : 'Từ tiếng Anh nào nghĩa là'}</div><div class="front" style="font-size:1.4rem;font-weight:700">${esc(q.dir ? q.c.front : q.c.back)} ${q.dir ? spk(q.c.front) : ''}</div></div>
      <div class="opts">${q.opts.map((o, k) => {
        const cls = g.answered == null ? '' : o === q.c ? 'right' : k === g.answered ? 'wrong' : '';
        return `<button class="btn opt ${cls}" data-k="${k}">${esc(q.dir ? o.back : o.front)}</button>`;
      }).join('')}</div>
      ${g.answered != null ? `${q.c.example ? `<p class="small muted">${esc(q.c.example)}</p>` : ''}<button class="btn primary block" style="margin-top:10px" id="next">Tiếp</button>` : ''}`;
      if (g.answered == null) el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { g.answered = +b.dataset.k; if (q.opts[g.answered] === q.c) g.score++; speak(q.c.front); g.render(el); });
      else $('#next').onclick = () => { g.i++; g.answered = null; g.render(el); };
    };
    return g;
  },
  match(pool) {
    const set = shuffle(pool).slice(0, 6);
    const g = { pool, left: shuffle(set), right: shuffle(set), sel: null, done: new Set(), miss: 0, t0: Date.now() };
    g.render = (el) => {
      if (g.done.size === set.length) return endGame(el, `Hoàn thành trong ${Math.round((Date.now() - g.t0) / 1000)} giây`, `Ghép sai ${g.miss} lần`);
      el.innerHTML = `<p class="muted small center">Chạm 1 từ bên trái rồi chạm nghĩa đúng bên phải.</p><div class="match">
      ${g.left.map((c, i) => `<button class="btn ${g.done.has(c.id) ? 'gone' : ''} ${g.sel === c.id ? 'sel' : ''}" data-l="${i}">${esc(c.front)}</button><button class="btn ${g.done.has(g.right[i].id) ? 'gone' : ''}" data-r="${i}">${esc(g.right[i].back)}</button>`).join('')}</div>`;
      el.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { g.sel = g.left[+b.dataset.l].id; speak(g.left[+b.dataset.l].front); g.render(el); });
      el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
        if (!g.sel) return toast('Chọn từ bên trái trước');
        const r = g.right[+b.dataset.r];
        if (r.id === g.sel) { g.done.add(r.id); g.sel = null; g.render(el); }
        else { g.miss++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
    };
    return g;
  },
  spell(pool) {
    const g = { pool, list: shuffle(pool).slice(0, 10), i: 0, score: 0, result: null };
    g.render = (el) => {
      const c = g.list[g.i]; if (!c) return endGame(el, `Viết đúng ${g.score}/${g.list.length}`, 'Nghe và viết giúp nhớ cả âm lẫn chính tả.');
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card center"><button class="btn primary" id="play" style="font-size:1.4rem">🔊 Nghe</button>
      <p class="muted small">Gợi ý nghĩa: ${esc(c.back)}</p>
      <input type="text" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ bạn nghe được" ${g.result ? 'disabled' : ''}>
      ${g.result ? `<p class="${g.result === 'ok' ? '' : ''}" style="font-weight:600;color:var(${g.result === 'ok' ? '--ok' : '--bad'})">${g.result === 'ok' ? '✓ Chính xác' : '✗ Đáp án: ' + esc(c.front)}</p>` : ''}</div>
      <button class="btn primary block" id="go">${g.result ? 'Tiếp' : 'Kiểm tra'}</button>`;
      $('#play').onclick = () => speak(c.front, 0.8);
      if (!g.result) { setTimeout(() => speak(c.front, 0.8), 250); $('#ans').focus(); $('#ans').onkeydown = (e) => { if (e.key === 'Enter') $('#go').click(); }; }
      $('#go').onclick = () => {
        if (g.result) { g.i++; g.result = null; return g.render(el); }
        const ok = norm($('#ans').value) === norm(c.front); if (ok) g.score++; g.result = ok ? 'ok' : 'bad'; g.render(el);
      };
    };
    return g;
  },
};

/* ---------------- Nghe · Đọc ---------------- */
async function viewPractice(el) {
  const texts = (await all('texts')).filter((t) => t.kind === 'reading' || t.kind === 'listening');
  if (state.sub) { const t = texts.find((x) => x.id === state.sub); if (t) return viewText(el, t); }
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
function viewText(el, t) {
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
        : `<input type="text" data-q="${i}" value="${esc(pick || '')}" ${st.submitted ? 'disabled' : ''} placeholder="Câu trả lời">${st.submitted && !ok ? `<div class="small" style="color:var(--bad)">Đáp án: ${esc(q.answer)}</div>` : ''}`}
      ${st.submitted && q.explain ? `<div class="explain">${esc(q.explain)}</div>` : ''}</div>`;
    }).join('');
    st.score = score;
    el.innerHTML = `<div class="card"><h2>${esc(t.title)}</h2><div class="muted small">${esc(t.lesson)}</div>
      ${listening ? (t.audio ? `<audio controls src="${esc(t.audio)}" style="width:100%;margin-top:10px"></audio>`
        : `<div class="row" style="margin-top:10px"><button class="btn primary" id="play">▶ Nghe</button><button class="btn" id="stop">⏹</button>
          <select id="rate" style="width:auto">${[0.7, 0.8, 0.9, 1, 1.1].map((r) => `<option ${r === st.rate ? 'selected' : ''} value="${r}">${r}×</option>`).join('')}</select></div>`)
        + `<button class="btn block" style="margin-top:8px" id="tog">${st.showText ? 'Ẩn lời bài nghe' : 'Hiện lời bài nghe (nghe trước, xem sau)'}</button>` : ''}
      ${st.showText ? `<div class="passage" style="margin-top:12px">${t.text.split(/\n\s*\n|\n/).map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}</div>
    <div class="card"><h2>Câu hỏi</h2>${qs || '<p class="muted">Bài này chưa có câu hỏi.</p>'}
      ${st.submitted ? `<p style="font-weight:700">Kết quả: ${score}/${t.questions.length}</p><button class="btn block" id="redo">Làm lại</button>`
        : t.questions.length ? '<button class="btn primary block" style="margin-top:10px" id="submit">Nộp bài</button>' : ''}</div>`;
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
    });
    $('#redo') && ($('#redo').onclick = () => { st.picks = {}; st.submitted = false; st.showText = !listening; draw(); });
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
    const cs = cards.filter((c) => c.type === f && match(c.front + ' ' + c.back)).sort((a, b) => a.front.localeCompare(b.front));
    body = cs.map((c) => `<details class="item"><summary><span style="font-weight:600">${esc(c.front)}</span> <span class="muted">${esc(c.back)}</span></summary>
      <div class="small" style="margin-top:6px">${spk(c.front)} ${esc(c.ipa)} ${c.pos ? '· ' + esc(c.pos) : ''}</div>
      ${c.example ? `<div class="ex small">${esc(c.example)}</div>` : ''}${c.exampleVi ? `<div class="muted small">${esc(c.exampleVi)}</div>` : ''}
      <div class="muted small" style="margin-top:4px"><span class="tag">${esc(c.lesson)}</span> ${c.seen ? `ôn lại sau ${Math.max(0, Math.ceil((c.due - Date.now()) / DAY))} ngày` : 'chưa học'}</div></details>`).join('');
  }
  el.innerHTML = `<div class="chips">${[['vocab', 'Từ vựng'], ['colloc', 'Collocation'], ['grammar', 'Ngữ pháp'], ['lessons', 'Các bài']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
  ${f !== 'lessons' ? `<input type="search" id="q" placeholder="Tìm…" value="${esc(qv)}" style="margin-bottom:6px">` : ''}
  <div class="list">${body || '<p class="muted">Chưa có mục nào.</p>'}</div>
  <button class="btn block" id="add">＋ Thêm bài học</button>`;
  el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { state.libFilter = b.dataset.f; viewLibrary(el); });
  $('#q') && ($('#q').oninput = (e) => { state.libQuery = e.target.value; clearTimeout(viewLibrary._t); viewLibrary._t = setTimeout(async () => { await viewLibrary(el); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
  $('#add').onclick = () => go('more');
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
  const p = new URLSearchParams(location.search).get('tab'); if (p && TITLES[p]) state.tab = p;
  render();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !session && !state.sub) render(); });
boot();
