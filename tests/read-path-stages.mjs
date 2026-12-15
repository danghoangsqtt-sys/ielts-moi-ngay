// Kiểm thử Phase 29B–29H: các chặng 2–8 của 📖 Đọc từ gốc (bộ máy bước chung + thi chặng nhiều dạng).
// Chạy: node tests/read-path-stages.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  STAGES, resolveStep, checkStep, validateStage, examSections, examKind, examMarks,
  gradeExamItem, examScore, weakTypes, mergeWeak,
} from '../js/rp-core.js';
import { validateLadder } from '../js/match-core.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const has = (rel) => fs.existsSync(path.join(ROOT, rel));
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

// Chặng nào đã có tệp dữ liệu thì kiểm chặng đó (cho phép làm dần từng phase).
// Chặng 1 Gap Filling sinh bước theo nấc, đã kiểm riêng ở tests/read-path.mjs.
const FILES = STAGES.filter((s) => s.id !== 'gap' && s.file && s.file !== 'match-ladder' && has(s.file));
const SW = read('sw.js');

test('29B.1 Bước chung: "@khoá" lấy danh sách của màn, đáp án ghi bằng chữ cũng được', () => {
  const round = { headings: ['i. A', 'ii. B', 'iii. C'] };
  const st = resolveStep({ kind: 'choose', options: '@headings', answer: 'ii. B' }, round);
  eq([st.options.length, st.answer], [3, 1], 'resolve');
  ok(checkStep(st, {}, 1).ok && !checkStep(st, {}, 0).ok, 'choose');
});

test('29B.2 Loại trừ và chọn nhiều: gạch nhầm đáp án đúng là sai; chọn đủ các đáp án đúng', () => {
  const el = resolveStep({ kind: 'eliminate', options: ['a', 'b', 'c', 'd'], answer: 2, count: 2 });
  ok(checkStep(el, {}, 0).ok && checkStep(el, {}, 3).ok && !checkStep(el, {}, 2).ok, 'eliminate');
  const pk = resolveStep({ kind: 'pickAll', options: ['a', 'b', 'c', 'd', 'e'], answers: ['b', 'e'] });
  eq(pk.answers, [1, 4], 'answers theo chữ');
  ok(checkStep(pk, {}, 4).ok && !checkStep(pk, {}, 0).ok, 'pickAll');
});

test('29B.3 Chấm thi nhiều dạng: chọn (so key), chọn 2 (mỗi đáp án 1 điểm, chọn thừa bị trừ), tự gõ', () => {
  const sec = { options: [{ key: 'i' }, { key: 'ii' }, { key: 'iii' }] };
  const ch = { prompt: 'Paragraph A', answer: 'ii' };
  eq(examKind(ch, sec), 'choose', 'kiểu chọn');
  ok(gradeExamItem(ch, sec, 'II')[0].ok && !gradeExamItem(ch, sec, 'i')[0].ok, 'chọn');
  eq(gradeExamItem(ch, sec, '')[0].reason, 'empty', 'bỏ trống');
  const two = { prompt: 'Which TWO…?', answers: ['B', 'D'], options: [{ key: 'A' }, { key: 'B' }, { key: 'C' }, { key: 'D' }, { key: 'E' }] };
  eq([examKind(two, {}), examMarks(two, {})], ['pickTwo', 2], 'chọn 2 = 2 điểm');
  eq(gradeExamItem(two, {}, ['D', 'B']).map((r) => r.ok), [true, true], 'đủ 2');
  eq(gradeExamItem(two, {}, ['B', 'C']).map((r) => r.ok), [true, false], 'đúng 1');
  eq(gradeExamItem(two, {}, ['A', 'B', 'D']).map((r) => r.ok), [true, false], 'chọn 3 bị trừ 1');
  const ty = { prompt: 'Name: ___', answer: 'Lake Como' };
  ok(gradeExamItem(ty, { maxWords: 3 }, 'lake como')[0].ok, 'tự gõ');
  eq(examScore(gradeExamItem(two, {}, ['B', 'C'])).correct, 1, 'điểm');
});

test('29B.4 Bảng "Dạng bạn hay sai" đếm đúng và cộng dồn', () => {
  const secs = [{ type: 'tfng', items: [1, 2] }, { type: 'headings', items: [1] }];
  const w = weakTypes(secs, [[[{ ok: false }], [{ ok: true }]], [[{ ok: false }]]]);
  eq(w, { tfng: { wrong: 1, total: 2 }, headings: { wrong: 1, total: 1 } }, 'một đề');
  eq(mergeWeak(w, { tfng: { wrong: 2, total: 3 } }).tfng, { wrong: 3, total: 5 }, 'cộng dồn');
});

for (const s of FILES) {
  const data = JSON.parse(read(s.file.slice(2)));
  test(`Chặng ${s.n} · ${s.name}: dữ liệu hợp lệ${s.mock ? ', 3 đề hẹn giờ' : ', 3 nấc × 6 màn + thi chặng'}`, () => {
    eq(validateStage(data), [], 'lỗi dữ liệu');
    if (s.mock) {
      eq(data.tests.length, 3, 'số đề');
      for (const t of data.tests) {
        ok(t.minutes === 20, `${t.id}: hẹn giờ 20 phút`);
        const marks = examSections(t).reduce((a, sec) => a + sec.items.reduce((b, it) => b + examMarks(it, sec), 0), 0);
        eq(marks, 13, `${t.id}: 13 câu`);
        ok(new Set(examSections(t).map((x) => x.type)).size >= 3, `${t.id}: trộn ít nhất 3 dạng`);
        ok(examSections(t).every((x) => STAGES.some((st) => st.id === x.type)), `${t.id}: mỗi phần gắn đúng chặng`);
      }
    } else {
      eq(data.levels.map((l) => l.rounds.length), [6, 6, 6], 'số màn');
      ok(data.exam && examSections(data.exam).some((x) => x.items.length), 'thi chặng');
    }
    ok(SW.includes(`'${s.file}'`), `sw.js ASSETS thiếu ${s.file}`);
  });
}

const MI = STAGES.find((s) => s.id === 'matchinfo');
if (has(MI.exam.slice(2))) {
  test('Chặng 5 · Matching Information: đủ 5 nấc, thi chặng 6 đoạn 7 câu, có đoạn dùng 2 lần', () => {
    const ladder = JSON.parse(read('data/reading/matching-ladder.json'));
    eq(validateLadder(ladder), [], 'lỗi Matching từ gốc');
    ok(ladder.levels.every((l) => !l.soon && l.rounds.length === 6), '5 nấc × 6 màn');
    const ex = JSON.parse(read(MI.exam.slice(2)));
    eq(validateStage({ exam: ex }), [], 'lỗi thi chặng');
    eq(ex.paragraphs.length, 6, '6 đoạn');
    const items = examSections(ex).flatMap((x) => x.items);
    eq(items.length, 7, '7 câu');
    const counts = items.reduce((a, it) => ({ ...a, [it.answer]: (a[it.answer] || 0) + 1 }), {});
    ok(Object.values(counts).some((n) => n >= 2), 'có đoạn dùng 2 lần');
    ok(SW.includes(`'${MI.exam}'`), 'ASSETS');
  });
}

test('Thưởng chỉ khi xong: read-path chỉ gọi onComplete ở màn, thi, chặng 5', () => {
  const src = read('js/read-path.js');
  eq(src.split('ctx.onComplete?.(').length - 1, 3, 'số chỗ gọi');
  ok(!/earn\(|award\(|bump\(/.test(src), 'không tự cộng điểm');
});

console.log(`Phase 29B–29H · Các chặng Đọc từ gốc (${FILES.length} tệp dữ liệu)\n${results.join('\n')}\n${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
