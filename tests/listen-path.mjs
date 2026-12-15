// Kiểm thử Phase 30A (v3.1.0): 🎧 Nghe từ gốc + Chặng 1 Numbers & Spelling.
// Chạy: node tests/listen-path.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  LP_STAGES, mapKeys, LP_MODES, spokenLines, sayFor, transcriptVisible, examParts, flatExam,
  playsAllowed, validateListenStage, linesAsParagraphs,
} from '../js/lp-core.js';
import { checkTypeIn, gradeExamItem, stageStatus } from '../js/rp-core.js';
import { APP_VERSION } from '../js/balance.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const existing = LP_STAGES.filter((s) => fs.existsSync(path.join(ROOT, `data/listening/path/${s.id}.json`)));
const DATA = Object.fromEntries(existing.map((s) => [s.id, JSON.parse(read(`data/listening/path/${s.id}.json`))]));

test('30A.1 Bản đồ 7 chặng Listening theo thứ tự, chặng cuối là thi thử', () => {
  eq(LP_STAGES.map((s) => s.id), ['numbers', 'form', 'mcq', 'matching', 'map', 'notes', 'mock'], 'thứ tự');
  ok(LP_STAGES.at(-1).mock, 'chặng 7 là thi thử');
  eq(Object.keys(LP_MODES), ['show', 'after', 'real'], '3 chế độ lời bài');
});

test('30A.2 Mọi file chặng đã có đều hợp lệ (validateListenStage)', () => {
  ok(existing.length >= 1, 'chưa có chặng nào');
  for (const s of existing) eq(validateListenStage(DATA[s.id]), [], `lỗi ${s.id}`);
});

test('30A.3 Chặng 1: 3 nấc × 4 màn × 3 câu, chế độ lời show → after → real', () => {
  const d = DATA.numbers;
  eq(d.levels.map((l) => l.transcript), ['show', 'after', 'real'], 'chế độ');
  for (const l of d.levels) { eq(l.rounds.length, 4, `nấc ${l.level}`); for (const r of l.rounds) eq(r.items.length, 3, r.id); }
  eq(d.exam.plays, 2, 'thi chặng nghe 2 lần');
});

test('30A.4 Mọi đáp án và accept đều tự chấm đúng (gõ số, đánh vần)', () => {
  for (const s of existing) for (const l of DATA[s.id].levels || []) for (const r of l.rounds) for (const it of r.items) {
    const t = it.steps.find((x) => x.kind === 'typeIn');
    if (!t) continue;
    for (const a of [it.answer, ...(it.accept || [])]) ok(checkTypeIn(it, a, t).ok, `${r.id}: "${a}"`);
  }
  for (const s of existing) { const ex = DATA[s.id].exam; if (!ex) continue;
    for (const sec of flatExam(ex).sections) for (const it of sec.items) for (const a of [it.answer, ...(it.accept || [])]) ok(gradeExamItem(it, sec, a)[0].ok, `thi ${s.id}: "${a}"`);
  }
  ok(checkTypeIn({ answer: '45' }, '£45', { maxWords: 1, allowNumber: true }).ok, '£ không làm sai');
  ok(checkTypeIn({ answer: '6:30' }, '6.30', { maxWords: 1, allowNumber: true }).ok, '6.30 = 6:30');
});

test('30A.5 Câu đọc (say) khớp câu hiện (text) theo vị trí', () => {
  const lines = [{ who: 'A', g: 'f', text: "It's Kowalski. That's K-O-W.", say: "It's Kowalski. That's K, O, W." }];
  eq(spokenLines(lines)[0].text, "It's Kowalski. That's K, O, W.", 'đọc say');
  eq(sayFor(lines, "That's K-O-W.").text, "That's K, O, W.", 'câu gợi ý đọc bản say');
  eq(linesAsParagraphs(lines).length, 1, '1 lượt nói = 1 đoạn');
});

test('30A.6 Lời bài: show luôn hiện, after hiện ở bước tìm câu, real chỉ hiện khi xong', () => {
  ok(transcriptVisible('show', {}, { kind: 'choose' }), 'show');
  ok(!transcriptVisible('after', {}, { kind: 'typeIn' }), 'after ẩn khi gõ');
  ok(transcriptVisible('after', {}, { kind: 'tapSentence' }), 'after hiện khi tìm câu');
  ok(!transcriptVisible('real', {}, { kind: 'typeIn' }), 'real ẩn');
  ok(transcriptVisible('real', { done: true }, null), 'real hiện khi xong');
  ok(transcriptVisible('real', { peek: true }, { kind: 'typeIn' }), 'xem trộm (mất ★3)');
});

test('30A.7 Lượt nghe: thi chặng 2 lần, thi thử 1 lần, đề tự đặt thì theo đề', () => {
  eq(playsAllowed({}, false), 2, 'thi chặng');
  eq(playsAllowed({}, true), 1, 'thi thử');
  eq(playsAllowed({ plays: 3 }, true), 3, 'theo đề');
  eq(examParts({ lines: [1], sections: [] }).length, 1, 'đề 1 phần');
});

test('30A.8 Trạng thái chặng dùng danh sách chặng Listening (không lẫn Reading)', () => {
  const st = stageStatus({}, {}, {}, LP_STAGES);
  eq(st.list.map((s) => s.id), LP_STAGES.map((s) => s.id), '7 chặng Listening');
});

test('30A.9 Thưởng chỉ qua onComplete, gọi đúng 2 chỗ (xong màn, nộp bài thi)', () => {
  const src = read('js/listen-path.js');
  eq((src.match(/ctx\.onComplete\?\.\(/g) || []).length, 2, 'số chỗ gọi onComplete');
  const app = read('app.js');
  ok(/award\('lis', exp, title\)/.test(app), 'app cộng EXP kỹ năng Nghe');
  ok(app.includes("id=\"lpEntry\""), 'có lối vào Nghe từ gốc');
});

test('30A.10 Service worker cache đủ file, phiên bản tăng cùng nhau', () => {
  const sw = read('sw.js');
  for (const f of ['./js/lp-core.js', './js/listen-path.js', ...existing.map((s) => `./data/listening/path/${s.id}.json`)]) ok(sw.includes(`'${f}'`), `thiếu ${f}`);
  ok(/ielts-v(\d+)/.test(sw) && +sw.match(/ielts-v(\d+)/)[1] >= 169, 'VERSION ≥ v169');
  ok(APP_VERSION >= '3.1.0', 'APP_VERSION ≥ 3.1.0');
});

test('30B.1 Chặng 2 Form: 3 nấc × 4 màn × 3 câu; chọn → gõ + chạm câu → gõ như đề thật', () => {
  const d = DATA.form;
  ok(d, 'chưa có data/listening/path/form.json');
  eq(d.levels.map((l) => l.transcript), ['show', 'after', 'real'], 'chế độ');
  const kinds = d.levels.map((l) => [...new Set(l.rounds.flatMap((r) => r.items.map((it) => it.steps.map((x) => x.kind).join('+'))))]);
  eq(kinds, [['choose'], ['typeIn+tapSentence'], ['typeIn']], 'kiểu bước theo nấc');
  for (const l of d.levels) { eq(l.rounds.length, 4, `nấc ${l.level}`); for (const r of l.rounds) eq(r.items.length, 3, r.id); }
});

const NUMW = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve'.split(' ').map((w, i) => [String(i), w]));
test('30B.2 Đáp án nằm trong lời bài; nấc 2 màn nào cũng có bẫy sửa lời', () => {
  const d = DATA.form;
  for (const l of d.levels) for (const r of l.rounds) {
    const said = r.lines.map((x) => x.text).join(' ').toLowerCase();
    for (const it of r.items) ok([it.answer, ...(it.accept || []), NUMW[it.answer]].filter(Boolean).some((a) => said.includes(String(a).toLowerCase())), `${r.id}: "${it.answer}" không có trong lời bài`);
    if (l.level === 2) ok(r.lines.some((x) => /\b(sorry|actually|wait|mistake)\b/i.test(x.text)), `${r.id}: thiếu bẫy sửa lời`);
  }
});

test('30B.3 Thi chặng Form: phiếu ≥ 8 ô, ONE WORD AND/OR A NUMBER, nghe tối đa 2 lần', () => {
  const ex = DATA.form.exam;
  eq(ex.plays, 2, 'nghe 2 lần');
  const sec = ex.sections[0];
  ok(sec.items.length >= 8, 'ít nhất 8 ô');
  ok(/ONE WORD AND\/OR A NUMBER/.test(sec.instruction) && sec.maxWords === 1, 'luật số từ');
  ok(sec.notesTitle, 'có tên phiếu');
});

test('30C–F.1 Chặng 2–6: 3 nấc × 4 màn (≥ 3 câu), lời show → after → real, có thi chặng', () => {
  for (const id of ['form', 'mcq', 'matching', 'map', 'notes']) {
    const d = DATA[id];
    ok(d, `chưa có data/listening/path/${id}.json`);
    eq(d.levels.map((l) => l.transcript), ['show', 'after', 'real'], `${id}: chế độ`);
    for (const l of d.levels) { eq(l.rounds.length, 4, `${id} nấc ${l.level}`); for (const r of l.rounds) ok(r.items.length >= 3, r.id); }
    ok(d.exam && flatExam(d.exam).sections.flatMap((s) => s.items).length >= 5, `${id}: thi chặng ≥ 5 câu`);
    ok(d.levels[1].rounds.every((r) => r.items.every((it) => it.steps.some((x) => x.kind === 'tapSentence'))), `${id}: nấc 2 có bước chạm câu`);
  }
});

test('30C–G.2 Mọi câu thi (chặng và thi thử) tự chấm đúng với đáp án và accept', () => {
  for (const s of existing) {
    const exams = DATA[s.id].tests || (DATA[s.id].exam ? [DATA[s.id].exam] : []);
    for (const ex of exams) for (const sec of flatExam(ex).sections) for (const it of sec.items) {
      for (const a of [it.answer, ...(it.accept || [])]) ok(gradeExamItem(it, sec, a)[0].ok, `${s.id}: "${a}"`);
      ok(!gradeExamItem(it, sec, 'zzz')[0].ok, `${s.id}: đáp án sai vẫn đúng`);
    }
  }
});

test('30E.1 Map: màn nào cũng có sơ đồ, đáp án là chữ cái có trên sơ đồ', () => {
  for (const l of DATA.map.levels) for (const r of l.rounds) {
    ok(r.map, `${r.id}: thiếu sơ đồ`);
    const keys = mapKeys(r.map);
    for (const it of r.items) for (const st of it.steps) if (st.options) ok(st.options.every((o) => keys.includes(o)) && keys.includes(it.answer), `${r.id}: lựa chọn ngoài sơ đồ`);
  }
  ok(DATA.map.exam.map && DATA.map.exam.sections[0].items.every((it) => mapKeys(DATA.map.exam.map).includes(it.answer)), 'thi chặng có sơ đồ');
});

test('30G.1 Thi thử: 3 đề × 4 phần (Part 1 phiếu, Part 4 bài giảng), mỗi phần có dạng để thống kê', () => {
  const d = DATA.mock;
  eq(d.tests.length, 3, '3 đề');
  const ids = LP_STAGES.map((s) => s.id);
  for (const t of d.tests) {
    eq(t.parts.length, 4, `${t.id}: 4 phần`);
    eq(t.parts[0].sections[0].type, 'form', `${t.id}: Part 1 là phiếu`);
    eq(t.parts[3].sections[0].type, 'notes', `${t.id}: Part 4 là ghi chú`);
    for (const p of t.parts) for (const sec of p.sections) ok(ids.includes(sec.type), `${t.id}: dạng "${sec.type}" không thuộc chặng nào`);
    ok(new Set(t.parts.flatMap((p) => p.sections.map((s) => s.type))).size >= 4, `${t.id}: trộn ít nhất 4 dạng`);
    ok(!t.plays, `${t.id}: thi thử chỉ nghe 1 lần`);
  }
  eq(playsAllowed(d.tests[0], true), 1, 'nghe 1 lần');
});

console.log(results.join('\n'));
console.log(`${pass}/${results.length} ${pass === results.length ? 'PASS' : 'FAIL'}`);
process.exit(pass === results.length ? 0 : 1);
