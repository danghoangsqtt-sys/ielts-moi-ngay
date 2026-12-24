// Ôn tập ngắt quãng (SRS), nhập/xuất bài học, sao lưu/khôi phục và bài tập nhanh sau thẻ mới.
import { LADDER, STEPS, SCHEMA_VERSION } from './balance.js';
import { STORES, db, all, get, put, putMany, getMeta, updateMeta, settings } from './db.js';
import { DAY, dstr, sod, shuffle, norm, esc, download, spk } from './utils.js';
import { mergeBank, migrate } from './migrate.js';
import { packageProblem, sanitizePackage } from './sync-guard.js';

export const cardId = (type, front) => type + '|' + norm(front);

export function rungOf(c) {
  if (c.rung != null) return c.rung;
  if (!c.seen || !c.interval) return -1;
  const i = LADDER.findIndex((d) => d >= c.interval); return i < 0 ? LADDER.length - 1 : i;
}

export function schedule(c, g, now = Date.now()) {
  c = { ...c }; const MIN = 60e3; c.rung = rungOf(c);
  const learning = !c.seen || c.state === 'learning';
  const graduate = (r) => { c.state = 'review'; c.step = 0; c.rung = Math.min(Math.max(r, 0), LADDER.length - 1); c.interval = LADDER[c.rung]; c.due = sod(now) + c.interval * DAY; };
  if (g === 0) {
    if (c.seen && !learning) c.lapses = (c.lapses || 0) + 1;
    c.state = 'learning'; c.step = 0; c.rung = Math.max(-1, c.rung - 2); c.interval = 0; c.due = now + STEPS[0] * MIN;
    if ((c.lapses || 0) >= 3) c.hard = true;
  } else if (learning) {
    const step = c.step || 0;
    if (g === 1) {
      // Khó trên thẻ mới (step 0): nhắc lại sau 5 phút (giữa 1 phút và 10 phút) để không trùng với nút Quên (1 phút)
      const hardMin = step === 0 ? Math.max(STEPS[0] + 1, Math.floor((STEPS[0] + (STEPS[1] || 10)) / 2)) : STEPS[step];
      c.state = 'learning'; c.step = step; c.due = now + hardMin * MIN;
    }
    else if (g === 2) { if (step + 1 < STEPS.length) { c.state = 'learning'; c.step = step + 1; c.due = now + STEPS[step + 1] * MIN; } else graduate(c.rung + 1); }
    else graduate(c.rung + 2);
  } else graduate(g === 1 ? Math.max(0, c.rung) : g === 2 ? c.rung + 1 : c.rung + 2);
  if (g >= 2 && c.weak) c.weak = rungOf(c) >= 3 ? 0 : c.weak - 1; // nhớ tốt thì bớt "yếu"; lên bậc 3 thì xoá
  c.seen = true; c.last = now; c.reps = (c.reps || 0) + 1;
  return c;
}

export const ivLabel = (c, g) => { const n = schedule(c, g); return n.state === 'learning' ? `${Math.round((n.due - Date.now()) / 60e3)} phút` : `${n.interval} ngày`; };
export const strength = (c) => { const r = rungOf(c); return c.seen ? (c.state === 'learning' ? 0 : r + 1) : -1; };
export const meter = (c) => { const s = strength(c); return s < 0 ? '<span class="tag">Chưa học</span>' : `<span class="meter" title="Mức nhớ">${Array.from({ length: 8 }, (_, i) => `<i class="${i < s ? 'on' : ''}"></i>`).join('')}</span>`; };

// Trả lời sai trong game/bài tập: thẻ đã học bị ghi "yếu" và hạ bậc, tối đa 1 lần mỗi ngày (v1.36, BUG-4).
// Thẻ chưa học không bị ghi gì.
export async function markWeak(c) {
  if (!c || !c.id) return;
  const cur = await get('cards', c.id); if (!cur || !cur.seen) return;
  const today = dstr(); if (cur.weakDay === today) return;
  cur.weakDay = today; cur.weak = (cur.weak || 0) + 1; if (cur.weak >= 3) cur.hard = true;
  if (cur.state !== 'learning') { cur.state = 'learning'; cur.step = 1; cur.rung = Math.max(-1, rungOf(cur) - 1); cur.due = Date.now(); }
  await put('cards', cur);
}
// Trả lời đúng: giảm "yếu" 1, tối đa 1 lần mỗi ngày (không đổi lịch ôn)
export async function markRight(c) {
  if (!c || !c.id) return;
  const cur = await get('cards', c.id); if (!cur || !cur.seen || !cur.weak) return;
  const today = dstr(); if (cur.rightDay === today) return;
  cur.rightDay = today; cur.weak = Math.max(0, cur.weak - 1);
  await put('cards', cur);
}
export async function toggleHard(id) { const c = await get('cards', id); if (!c) return false; c.hard = !c.hard; await put('cards', c); return c.hard; }

export function weightedPick(pool, n) {
  const w = (c) => 1 + (c.hard ? 4 : 0) + Math.min(c.lapses || 0, 4) * 1.5 + Math.min(c.weak || 0, 4) + (c.seen && rungOf(c) <= 1 ? 2 : 0) + (c.seen ? 0 : -0.5);
  const items = pool.map((c) => ({ c, k: Math.pow(Math.random(), 1 / Math.max(0.2, w(c))) }));
  return items.sort((a, b) => b.k - a.k).slice(0, n).map((x) => x.c);
}

export async function queueInfo() {
  const cards = await all('cards'); const s = await settings();
  const end = sod() + DAY;
  // v3.21.0: từ "Ưu tiên ôn" trong Sổ tay (focus) lên đầu; từ ưu tiên sắp đến hạn trong 2 ngày được ôn sớm
  const dueAll = cards.filter((c) => c.seen && c.due < (c.focus ? end + 2 * DAY : end)).sort((a, b) =>
    ((b.focus ? 1 : 0) - (a.focus ? 1 : 0)) || ((b.weak || 0) - (a.weak || 0)) || ((b.hard ? 1 : 0) - (a.hard ? 1 : 0)) || ((a.due || 0) - (b.due || 0))
  );
  const cap = Number(s.maxReviewPerDay) || 0;
  const due = cap > 0 ? dueAll.slice(0, cap) : dueAll;
  const nt = await getMeta('newToday', { date: '', count: 0 });
  const left = Math.max(0, s.newPerDay - (nt.date === dstr() ? nt.count : 0));
  const today = dstr(); // v3.22.0: cách nói hàng ngày (xday = hôm nay) xen ngay sau từ ưu tiên
  const fresh = cards.filter((c) => !c.seen).sort((a, b) => ((b.focus ? 1 : 0) - (a.focus ? 1 : 0)) || ((b.xday === today ? 1 : 0) - (a.xday === today ? 1 : 0)) || ((b.pri || 0) - (a.pri || 0)) || (a.created - b.created) || ((a.order || 0) - (b.order || 0))).slice(0, left); // thẻ của Lộ trình học (pri) học trước
  return { cards, due, dueTotal: dueAll.length, fresh };
}

export async function updateBadge() {
  try { const { due, fresh } = await queueInfo(); const n = due.length + fresh.length; if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch {}
}

export async function importLesson(obj) {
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
  const normEx = (v) => {
    if (Array.isArray(v.examples) && v.examples.length) {
      return v.examples.map((x) => typeof x === 'string' ? { en: x, vi: '' } : { en: x.en || x.example || '', vi: x.vi || x.example_vi || '' }).filter((x) => x.en);
    }
    return v.example ? [{ en: v.example, vi: v.example_vi || v.exampleVi || '' }] : [];
  };
  const normCol = (v) => Array.isArray(v.collocs)
    ? v.collocs.map((x) => typeof x === 'string' ? { phrase: x, vi: '' } : { phrase: x.phrase || x.en || '', vi: x.vi || x.meaning || '', ex: x.ex || x.example || '' }).filter((x) => x.phrase)
    : [];
  const normList = (a) => Array.isArray(a) ? a.map((x) => String(x || '').trim()).filter(Boolean) : [];
  for (const L of lessons) {
    const lesson = String(L.lesson || L.title || 'Bài ' + dstr()).trim();
    const lvDef = L.level || '';
    for (const v of L.vocab || L.vocabulary || []) {
      const exs = normEx(v);
      addCard({
        type: 'vocab', lesson, front: v.word || v.term || v.front, back: v.meaning || v.vi || v.back,
        ipa: v.ipa || '', pos: v.pos || '', posVi: v.posVi || v.pos_vi || '', level: v.level || lvDef,
        register: v.register || '', usage: v.usage || v.explain || '', ieltsUse: v.ieltsUse || v.ielts_use || '',
        pitfall: v.pitfall || '', examples: exs,
        example: v.example || exs[0]?.en || '', exampleVi: v.example_vi || v.exampleVi || exs[0]?.vi || '',
        collocs: normCol(v), synonyms: normList(v.synonyms), antonyms: normList(v.antonyms), family: normList(v.family || v.wordFamily),
        note: v.note || '', img: v.img || '',
        ...((v.pri ?? L.pri) ? { pri: v.pri ?? L.pri } : {}), // bộ từ cần học gấp: lên đầu hàng thẻ mới
      });
    }
    for (const v of L.collocations || L.collocation || []) {
      const exs = normEx(v);
      addCard({
        type: 'colloc', lesson, front: v.phrase || v.collocation || v.front, back: v.meaning || v.vi || v.back,
        ipa: v.ipa || '', pos: v.pos || 'colloc', posVi: v.posVi || v.pos_vi || 'Cụm từ cố định', level: v.level || lvDef,
        register: v.register || '', usage: v.usage || v.explain || '', ieltsUse: v.ieltsUse || v.ielts_use || '',
        pitfall: v.pitfall || '', examples: exs,
        example: v.example || exs[0]?.en || '', exampleVi: v.example_vi || v.exampleVi || exs[0]?.vi || '',
        collocs: normCol(v), synonyms: normList(v.synonyms), antonyms: normList(v.antonyms), family: normList(v.family),
        note: v.note || '', img: v.img || '',
      });
    }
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

export function parseQuick(text, type, lesson) {
  const items = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/\s*[|\t]\s*/));
  const key = type === 'colloc' ? 'collocations' : 'vocab';
  return { lesson, [key]: items.filter((p) => p.length >= 2).map(([a, b, ex]) => type === 'colloc' ? { phrase: a, meaning: b, example: ex || '' } : { word: a, meaning: b, example: ex || '' }) };
}

export async function buildBackupData() {
  const metaAll = (await all('meta')).filter((m) => m.id !== 'wallpaperBg');
  return { app: 'ielts-app-backup', version: 1, schemaVersion: SCHEMA_VERSION, exported: new Date().toISOString(), cards: await all('cards'), texts: await all('texts'), meta: metaAll };
}

export async function exportBackup(tag = '') {
  const data = await buildBackupData();
  download(`ielts-sao-luu-${dstr()}${tag ? '-' + tag : ''}.json`, JSON.stringify(data), 'application/json');
}

export function backupProblem(b) {
  return packageProblem(b);
}

// Ghi đè toàn bộ 3 kho trong 1 giao dịch (lỗi giữa chừng → dữ liệu cũ còn nguyên)
export async function writeAllStores(data) {
  const d = await db();
  await new Promise((res, rej) => {
    const t = d.transaction(STORES, 'readwrite');
    t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Khôi phục bị huỷ, dữ liệu cũ còn nguyên'));
    try { for (const s of STORES) { const st = t.objectStore(s); st.clear(); (data[s] || []).forEach((v) => st.put(v)); } } catch (e) { t.abort(); rej(e); }
  });
  await migrate(); // nâng cấp dữ liệu bản cũ (vd v1.3 chưa có schemaVersion)
}

export async function restoreBackup(b) {
  const bad = backupProblem(b);
  if (bad) throw new Error(`Tệp sao lưu không hợp lệ (${bad}). Dữ liệu hiện tại chưa bị thay đổi.`);
  if (!confirm(`Khôi phục ${b.cards.length} thẻ, ${b.texts.length} bài từ bản sao lưu ngày ${String(b.exported || '').slice(0, 10) || '?'}? Dữ liệu hiện tại sẽ được tự lưu ra tệp trước.`)) return { cards: 0, texts: 0 };
  // Phase 26A (S2): lọc gói — khóa bảo vệ thiếu/sai niêm phong giữ dữ liệu máy này, bỏ khóa riêng thiết bị
  const { data, report } = sanitizePackage(b, await all('meta'));
  await exportBackup('truoc-khoi-phuc');
  await writeAllStores(data);
  return { cards: data.cards.length, texts: data.texts.length, report };
}

// Bài tập nhanh sau khi học thẻ mới
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function findTerm(sentence, term) {
  const words = norm(term).split(' ').filter(Boolean); if (!words.length || !sentence) return null;
  const re = new RegExp('\\b' + words.map((w) => reEsc(w.length > 3 ? w.slice(0, -1) : w) + "[\\w']{0,4}").join('\\s+') + '\\b', 'i');
  const m = sentence.match(re); return m ? { before: sentence.slice(0, m.index), answer: m[0], after: sentence.slice(m.index + m[0].length) } : null;
}
const COMMON_VERBS = ['make', 'do', 'take', 'have', 'get', 'give', 'pay', 'keep', 'spend', 'run', 'catch', 'break', 'come', 'go'];
export const SKIP_WORDS = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'for', 'with', 'at', 'by']);
export function buildExercise(c, pool) {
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
export function exerciseHTML(ex, picked) {
  return `<div class="row small muted" style="margin-bottom:8px"><span class="tag purple">Bài tập nhanh</span><span>${ex.kind}</span></div>
  <div class="card" style="background:var(--bg-2);border-color:transparent;text-align:center;padding:20px 16px">${ex.prompt}</div>
  <div class="opts">${ex.opts.map((o, k) => `<button class="btn opt ${picked == null ? '' : norm(o) === norm(ex.ans) ? 'right' : k === picked ? 'wrong' : ''}" data-x="${k}" ${picked != null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
  ${picked != null ? `${ex.c.example ? `<p class="ex small">${esc(ex.c.example)} ${spk(ex.c.example)}</p>` : ''}<button class="btn primary block" id="xnext" style="margin-top:10px">Tiếp</button>` : ''}`;
}
