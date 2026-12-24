// Kiểm thử Phase 25A (v1.75.0) — Nhiệm vụ linh hoạt: học ở đâu trong app cũng được tính.
// Chạy: node tests/phase25a.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  STUDY_KINDS, STUDY_SOURCES, sanitizeStudyEvent, mergeSrc, srcBreakdown, MAX_PER_EVENT,
} from '../js/study-src.js';
import { APP_VERSION } from '../js/balance.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

test('25A.1 sanitizeStudyEvent: chỉ nhận kỹ năng hợp lệ, nguồn lạ → core, kẹp số lượng chống gian lận', () => {
  eq(sanitizeStudyEvent({ kind: 'reviews', n: 12, source: 'band45' }), { kind: 'reviews', n: 12, source: 'band45' }, 'Sự kiện hợp lệ');
  eq(sanitizeStudyEvent({ kind: 'gold', n: 9999, source: 'band45' }), null, 'Không cho cộng vàng qua sự kiện');
  eq(sanitizeStudyEvent({ kind: 'reviews', n: 0 }), null, 'n = 0 bị bỏ');
  eq(sanitizeStudyEvent({ kind: 'reviews', n: -5 }), null, 'n âm bị bỏ');
  eq(sanitizeStudyEvent({ kind: 'reviews', n: 3, source: 'hacker' }).source, 'core', 'Nguồn lạ → core');
  eq(sanitizeStudyEvent({ kind: 'reviews', n: 99999 }).n, 100, 'Kẹp 100/sự kiện');
  eq(sanitizeStudyEvent({ kind: 'focus', n: 999 }).n, MAX_PER_EVENT.focus, 'Kẹp phút Pomodoro');
  for (const k of ['reviews', 'grammar', 'linked', 'words', 'boss', 'lookups', 'focus']) ok(STUDY_KINDS.includes(k), `Thiếu kỹ năng ${k}`);
  for (const s of ['band45', 'lesson', 'dict', 'pomo', 'review']) ok(STUDY_SOURCES[s] !== undefined, `Thiếu nguồn ${s}`);
});

test('25A.1 mergeSrc cộng dồn theo ngày & tự reset sang ngày mới', () => {
  let b = mergeSrc(null, 'reviews', 8, 'band45', '2026-12-13');
  b = mergeSrc(b, 'reviews', 4, 'review', '2026-12-13');
  b = mergeSrc(b, 'reviews', 2, 'band45', '2026-12-13');
  eq(b.by.reviews, { band45: 10, review: 4 }, 'Cộng dồn đúng');
  const nb = mergeSrc(b, 'grammar', 3, 'band45', '2026-12-14');
  eq(nb, { date: '2026-12-14', by: { grammar: { band45: 3 } } }, 'Sang ngày mới reset sổ');
});

test('25A.5 srcBreakdown hiển thị nguồn rõ ràng, sắp nhiều nhất trước', () => {
  let b = mergeSrc(null, 'reviews', 4, 'review', '2026-12-13');
  b = mergeSrc(b, 'reviews', 8, 'band45', '2026-12-13');
  b = mergeSrc(b, 'reviews', 3, 'core', '2026-12-13');
  eq(srcBreakdown(b, 'reviews', '2026-12-13'), '8 Band 4–5 · 7 Ôn tập', 'core của reviews gộp nhãn Ôn tập');
  eq(srcBreakdown(b, 'reviews', '2026-12-14'), '', 'Ngày khác → rỗng');
  eq(srcBreakdown(b, 'grammar', '2026-12-13'), '', 'Chưa học ngữ pháp → rỗng');
});

test('25A.2 Band 4–5 ghi đúng kỹ năng: Từ vựng → reviews/linked, Ngữ pháp → grammar, Boss → boss', () => {
  const app = read('app.js');
  ok(app.includes("recordStudy('reviews', total || 0, 'band45')"), 'Band 4–5 Từ vựng phải cộng reviews');
  ok(app.includes("recordStudy('linked', 1, 'band45')"), 'Band 4–5 Từ vựng đạt phải cộng linked');
  ok(app.includes("recordStudy('grammar', score || 0, 'band45')"), 'Band 4–5 Ngữ pháp phải cộng grammar');
  ok(app.includes("recordStudy('boss', 1, 'band45')"), 'Band 4–5 Boss phải cộng boss');
  ok(app.includes("recordStudy('words', words, 'band45')"), 'Band 4–5 Viết phải cộng words');
  ok(app.includes("await logAdd('b45')") && app.includes('const played = L.b45 || 0'), 'Trần thưởng Band 4–5 dùng bộ đếm riêng b45');
});

test('25A.3 Kho bài học theo bài & 25A.4 Từ điển/Pomodoro phát sự kiện ielts:study', () => {
  const ll = read('js/lesson-loop.js');
  ok(ll.includes("emitStudy('reviews', st.total, 'lesson')"), 'Học thẻ 4 tầng phải cộng reviews');
  ok((ll.match(/emitStudy\('reviews', items\.length, 'lesson'\)/g) || []).length === 2, 'Bài tập & Nghe viết phải cộng reviews');
  ok(ll.includes("emitStudy('linked', 1, 'lesson')"), 'Bài tập đạt phải cộng linked');
  const dict = read('js/dict.js');
  ok(dict.includes("emitStudy('lookups', 1, 'dict')") && dict.includes("emitStudy('dictSaved', 1, 'dict')"), 'Từ điển phải ghi tra cứu & lưu từ');
  ok(read('js/pomodoro.js').includes("emitStudy('focus', mins, 'pomo')"), 'Pomodoro phải ghi phút tập trung');
  const app = read('app.js');
  ok(app.includes("window.addEventListener('ielts:study'") && app.includes('sanitizeStudyEvent(e.detail)'), 'app.js phải lắng nghe & lọc sự kiện ielts:study');
});

test('25A.5 Nhiệm vụ gắn kỹ năng (k) + gợi ý nơi học, bảng nhiệm vụ hiện dòng nguồn', () => {
  const app = read('app.js');
  ok(app.includes("{ id: 'rev', k: 'reviews'") && app.includes("t: 'Ôn 20 lượt từ vựng'"), 'Nhiệm vụ Ôn phải gắn reviews & đổi chữ');
  ok(app.includes("{ id: 'gram', k: 'grammar'"), 'Nhiệm vụ ngữ pháp phải gắn grammar');
  ok(app.includes('src: srcOf(q)'), 'dailyItems phải truyền nguồn');
  const ui = read('js/today-ui.js');
  ok(ui.includes('class="gq-src"') && ui.includes('gq-src is-hint'), 'Thẻ nhiệm vụ phải hiển thị nguồn hoặc gợi ý');
  ok(read('styles.css').includes('.gq-src{'), 'CSS .gq-src');
});

test('25A.6 Phiên bản ≥ v1.75.0 · SW precache study-src.js', () => {
  const [ma, mi] = APP_VERSION.split('.').map(Number);
  ok(ma > 1 || (ma === 1 && mi >= 75), `APP_VERSION ${APP_VERSION} phải ≥ 1.75.0`);
  const sw = read('sw.js');
  ok(/const VERSION = 'ielts-v[1-9]\d{2,}'/.test(sw), 'SW có VERSION');
  ok(sw.includes("'./js/study-src.js'"), 'SW precache study-src.js');
});

console.log(`\nPhase 25A Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
