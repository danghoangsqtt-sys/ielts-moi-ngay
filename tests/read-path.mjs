// Kiểm thử Phase 29A (v2.3.0): 📖 Đọc từ gốc + Chặng 1 Gap Filling.
// Chạy: node tests/read-path.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  STAGES, POS_KEYS, stepsFor, countWords, checkTypeIn, checkStep, fillPrompt,
  examScore, examReward, applyExam, stageStatus, validateGapStage,
} from '../js/rp-core.js';
import { clueStars } from '../js/match-core.js';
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
const GAP = JSON.parse(read('data/reading/path/gap-fill.json'));

test('29A.1 Bản đồ đúng 8 chặng theo thứ tự người học chọn', () => {
  eq(STAGES.map((s) => s.id), ['gap', 'headings', 'features', 'tfng', 'matchinfo', 'mcq', 'others', 'mock'], 'thứ tự');
  eq(STAGES.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7, 8], 'số chặng');
  eq(STAGES.find((s) => s.id === 'matchinfo').file, 'match-ladder', 'chặng 5 dùng Matching từ gốc');
});

test('29A.2 Dữ liệu Gap Filling hợp lệ: 3 nấc × 6 màn, mỗi màn 3 câu, có thi chặng 6 câu', () => {
  eq(validateGapStage(GAP), [], 'lỗi dữ liệu');
  eq(GAP.levels.map((l) => l.rounds.length), [6, 6, 6], 'số màn');
  ok(GAP.levels.every((l) => l.rounds.every((r) => r.items.length === 3)), '3 câu mỗi màn');
  eq(GAP.exam.items.length, 6, 'thi chặng');
  ok(/NO MORE THAN TWO WORDS AND\/OR A NUMBER/.test(GAP.exam.instruction), 'đúng format IELTS');
});

test('29A.3 Bước theo nấc: nấc 1 chọn từ · nấc 2 đoán loại từ rồi chạm · nấc 3 tự gõ', () => {
  const [l1, l2, l3] = GAP.levels.map((l) => l.rounds[0].items[0]);
  const s1 = stepsFor(1, l1); eq(s1.map((s) => s.kind), ['choose'], 'nấc 1');
  eq(s1[0].options[s1[0].answer], l1.answer, 'chỉ số đáp án');
  const s2 = stepsFor(2, l2); eq(s2.map((s) => s.kind), ['choose', 'tapWord'], 'nấc 2');
  eq(s2[0].answer, POS_KEYS.indexOf(l2.pos), 'loại từ');
  eq(stepsFor(3, l3).map((s) => s.kind), ['typeIn'], 'nấc 3');
});

test('29A.4 Chấm từng bước: choose / tapWord / tapSentence', () => {
  const it = GAP.levels[1].rounds[0].items[2]; // đáp án "20"
  ok(checkStep({ kind: 'choose', answer: 2 }, it, 2).ok && !checkStep({ kind: 'choose', answer: 2 }, it, 1).ok, 'choose');
  ok(checkStep({ kind: 'tapWord' }, it, '20').ok, 'chạm đúng từ');
  ok(!checkStep({ kind: 'tapWord' }, it, 'honey').ok, 'chạm sai từ');
  ok(checkStep({ kind: 'tapSentence' }, it, it.evidence).ok, 'chạm đúng câu');
});

test('29A.5 Tự gõ theo luật "NO MORE THAN TWO WORDS AND/OR A NUMBER"', () => {
  const it = { answer: 'mobile app', accept: ['app'] };
  ok(checkTypeIn(it, ' Mobile App ').ok, 'không phân biệt hoa thường');
  ok(checkTypeIn(it, 'app').ok, 'accept[]');
  eq(checkTypeIn(it, 'the mobile app').reason, 'tooMany', 'mạo từ cũng tính là từ');
  eq(checkTypeIn(it, 'mobil app').reason, 'spelling', 'sai chính tả');
  eq(checkTypeIn(it, 'bus').reason, 'wrong', 'sai hẳn');
  eq(checkTypeIn(it, '').reason, 'empty', 'bỏ trống');
  ok(checkTypeIn({ answer: 'river' }, 'the river').ok, 'bỏ mạo từ đầu khi còn trong giới hạn');
  eq(countWords('3,000 visitors'), 1, 'con số không tính là từ');
  ok(checkTypeIn({ answer: '3,000', accept: ['3000'] }, '3000').ok, 'cách viết số khác');
});

test('29A.6 Sao: sai bước đầu mất ★1, sai bước cuối mất ★2, gợi ý mất ★3', () => {
  eq(clueStars({}), 3, 'hoàn hảo');
  eq(clueStars({ firstWrong: 1 }), 2, 'sai loại từ');
  eq(clueStars({ evidenceWrong: 2, hinted: true }), 1, 'sai từ + gợi ý');
  eq(fillPrompt('The sports centre is beside the ___.', 'river'), 'The sports centre is beside the river.', 'điền câu');
});

test('29A.7 Thi chặng: đạt từ 60%, chỉ ghi "đã có kỹ năng" khi đạt, giữ điểm cao nhất', () => {
  const r = (n, t = 6) => Array.from({ length: t }, (_, i) => ({ ok: i < n }));
  ok(!examScore(r(3)).passed && examScore(r(4)).passed, 'ngưỡng 4/6');
  let p = applyExam(null, 'gap', examScore(r(3)), 1);
  ok(!p.passed.gap && p.exams.gap.best === 3, 'chưa đạt');
  p = applyExam(p, 'gap', examScore(r(5)), 2);
  eq(p.passed.gap, { score: 5, total: 6, at: 2 }, 'đạt');
  p = applyExam(p, 'gap', examScore(r(2)), 3);
  eq([p.exams.gap.best, p.exams.gap.plays, p.passed.gap.at], [5, 3, 2], 'giữ tốt nhất');
  const first = examReward(examScore(r(6)), true); const again = examReward(examScore(r(6)), false);
  ok(first.exp > again.exp && first.gold > again.gold, 'lần đầu đạt thưởng lớn hơn');
});

test('29A.8 Trạng thái bản đồ: chặng có bài đầu tiên chưa đạt là "Tiếp theo"; chặng sau gắn "Nên làm trước"', () => {
  const rounds = { gap: ['g1'], matchinfo: ['m1'] };
  let { list, next } = stageStatus(rounds, {}, {});
  eq(next.id, 'gap', 'tiếp theo');
  eq(list.find((s) => s.id === 'matchinfo').recommend?.n, 1, 'nên làm trước chặng 1');
  ok(!list.find((s) => s.id === 'headings').has, 'chặng chưa tải dữ liệu thì sắp có');
  ({ list, next } = stageStatus(rounds, { g1: {} }, { gap: { score: 5 } }));
  eq(next.id, 'matchinfo', 'qua chặng 1 thì tới chặng 5');
  ok(list[0].passed && !list.find((s) => s.id === 'matchinfo').recommend, 'không còn nhãn');
});

test('29A.9 Thưởng chỉ khi xong: onComplete chỉ gọi ở finishRound và submitExam; tra từ không cộng gì', () => {
  const src = read('js/read-path.js');
  const calls = src.split('ctx.onComplete?.(').length - 1;
  eq(calls, 3, 'số chỗ gọi onComplete (màn, thi, chặng 5)');
  const fr = src.slice(src.indexOf('async function finishRound'), src.indexOf('function drawRoundResult'));
  const se = src.slice(src.indexOf('async function submitExam'));
  const mt = src.slice(src.indexOf('function drawMatch'), src.indexOf('/* ---------------- Trang 1 chặng'));
  ok(fr.includes('ctx.onComplete?.(') && se.includes('ctx.onComplete?.(') && mt.includes('ctx.onComplete?.('), 'đúng chỗ');
  ok(!/earn\(|award\(|bump\(/.test(src) && !/earn\(|award\(/.test(read('js/tap-lookup.js')), 'không tự cộng điểm');
  ok(!src.includes("setMeta('matchLadder'"), 'không ghi đè tiến độ Matching cũ');
});

test('29A.10 Tích hợp: thẻ 📖 trong mục Đọc, SW ≥ ielts-v161 có file mới, APP_VERSION ≥ 2.3.0', () => {
  const app = read('app.js'); const sw = read('sw.js');
  ok(app.includes("from './js/read-path.js'") && app.includes('<b>Đọc từ gốc</b>'), 'thẻ trong app.js');
  ok(+sw.match(/const VERSION = 'ielts-v(\d+)'/)[1] >= 161, 'VERSION');
  for (const f of ['./js/rp-core.js', './js/read-path.js', './data/reading/path/gap-fill.json']) ok(sw.includes(`'${f}'`), `ASSETS thiếu ${f}`);
  const [ma, mi] = APP_VERSION.split('.').map(Number);
  ok(ma > 2 || (ma === 2 && mi >= 3), `APP_VERSION ${APP_VERSION}`);
});

console.log(`Phase 29A · Đọc từ gốc\n${results.join('\n')}\n${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
