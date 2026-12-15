// Kiểm thử Phase 28A (v2.2.0): 🧩 Matching từ gốc + Tra từ chạm-là-hiện.
// Chạy: node tests/matching-ladder.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  CLUE_TYPES, splitSentences, tokenize, isEvidenceWord, isEvidenceSentence, typeOptions, seedOf,
  firstStep, clueStars, roundReward, applyProgress, recommendBefore, validateLadder,
} from '../js/match-core.js';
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
const DATA = JSON.parse(read('data/reading/matching-ladder.json'));

test('28A.2 Dữ liệu hợp lệ: mọi câu bằng chứng nằm trọn trong đoạn đáp án, cặp từ khớp', () => {
  eq(validateLadder(DATA), [], 'lỗi dữ liệu');
});

test('28A.2 / 29E.1 Đủ 5 nấc, mỗi nấc 6 màn (30 màn), không còn nấc "Sắp có"', () => {
  for (const lv of [1, 2, 3, 4, 5]) eq(DATA.levels.find((l) => l.level === lv).rounds.length, 6, `nấc ${lv}`);
  ok(DATA.levels.every((l) => !l.soon), 'không còn soon');
});

test('29E.2 Nấc 4: 4 đoạn 5 manh mối, có đoạn dùng 2 lần · Nấc 5: 5 đoạn 5 manh mối, 1 đoạn không dùng, đoạn bỏ trống thay đổi', () => {
  const count = (r) => r.paragraphs.map((p) => r.clues.filter((c) => c.answer === p.letter).length);
  for (const r of DATA.levels[3].rounds) {
    eq([r.paragraphs.length, r.clues.length], [4, 5], r.id);
    ok(count(r).includes(2), `${r.id}: có đoạn dùng 2 lần`);
  }
  const unused = new Set();
  for (const r of DATA.levels[4].rounds) {
    eq([r.paragraphs.length, r.clues.length], [5, 5], r.id);
    const c = count(r);
    eq(c.filter((n) => n === 0).length, 1, `${r.id}: đúng 1 đoạn không dùng`);
    unused.add(r.paragraphs[c.indexOf(0)].letter);
  }
  ok(unused.size >= 3, 'đoạn không dùng không cố định 1 chữ');
});

test('28A.2 Đúng cấu trúc từng nấc: nấc 1–2 một đoạn, nấc 3 hai đoạn A/B dùng cả hai chữ', () => {
  for (const r of DATA.levels[0].rounds) eq(r.paragraphs.length, 1, r.id);
  for (const r of DATA.levels[1].rounds) { eq(r.paragraphs.length, 1, r.id); ok(r.clues.length >= 2, `${r.id} ≥2 manh mối`); }
  for (const r of DATA.levels[2].rounds) {
    eq(r.paragraphs.map((p) => p.letter), ['A', 'B'], r.id);
    eq(r.clues.length, 3, `${r.id} 3 manh mối`);
  }
  const used = new Set(DATA.levels[2].rounds.flatMap((r) => r.clues.map((c) => c.answer)));
  ok(used.has('A') && used.has('B'), 'nấc 3 có đáp án ở cả A và B');
});

test('28A.2 Nấc 2 dùng ít nhất 6 loại manh mối khác nhau', () => {
  const types = new Set(DATA.levels[1].rounds.flatMap((r) => r.clues.map((c) => c.type)));
  ok(types.size >= 6, `chỉ có ${types.size} loại`);
});

test('28A.3 Tách câu và tách từ', () => {
  eq(splitSentences('Hi there. It is 300 metres long. “Yes,” she said.'), ['Hi there.', 'It is 300 metres long.', '“Yes,” she said.'], 'câu');
  eq(tokenize('low-cost, child.').filter((t) => t.w).map((t) => t.t), ['low-cost', 'child'], 'từ');
});

test('28A.3 Nấc 1 chấm từ đồng nghĩa: chạm từ trong cụm đáp án là đúng', () => {
  const c = { keyPair: ['cheap', 'low-cost'] };
  ok(isEvidenceWord(c, 'low-cost'), 'low-cost');
  ok(!isEvidenceWord(c, 'breakfast'), 'breakfast sai');
  const c2 = { keyPair: ['replay', 'watch lessons again'] };
  ok(isEvidenceWord(c2, 'again') && isEvidenceWord(c2, 'Watch'), 'từ trong cụm nhiều chữ');
  ok(!isEvidenceWord(c2, ''), 'rỗng là sai');
});

test('28A.3 Câu bằng chứng so khớp bỏ qua hoa thường và dấu câu', () => {
  const c = { evidence: 'Apps are cheaper than most language schools.' };
  ok(isEvidenceSentence(c, 'apps are cheaper than most language schools'), 'khớp');
  ok(!isEvidenceSentence(c, 'Other learners like to use mobile apps.'), 'không khớp');
});

test('28A.3 Lựa chọn loại manh mối: 4 lựa chọn, có đáp án, không trùng, ổn định theo hạt giống', () => {
  const c = { type: 'reason' };
  const a = typeOptions(c, seedOf('m2-01#0'));
  eq(a.length, 4, 'số lựa chọn');
  ok(a.includes('reason'), 'có đáp án');
  eq(new Set(a).size, 4, 'không trùng');
  ok(a.every((k) => CLUE_TYPES[k]), 'loại hợp lệ');
  eq(typeOptions(c, seedOf('m2-01#0')), a, 'ổn định');
});

test('28A.3 Bước đầu theo nấc: nấc 1 tự động, nấc 2 loại manh mối, nấc 3 chọn đoạn', () => {
  eq(firstStep(1, DATA.levels[0].rounds[0]), 'auto', 'nấc 1');
  eq(firstStep(2, DATA.levels[1].rounds[0]), 'type', 'nấc 2');
  eq(firstStep(3, DATA.levels[2].rounds[0]), 'para', 'nấc 3');
});

test('28A.3 Chấm sao: 3★ khi đúng hết không gợi ý; mỗi lỗi/gợi ý mất đúng 1 sao', () => {
  eq(clueStars({}), 3, 'hoàn hảo');
  eq(clueStars({ firstWrong: 2 }), 2, 'sai bước đầu');
  eq(clueStars({ evidenceWrong: 1 }), 2, 'sai bằng chứng');
  eq(clueStars({ hinted: true }), 2, 'gợi ý');
  eq(clueStars({ firstWrong: 1, evidenceWrong: 1, hinted: true }), 0, 'tệ nhất');
});

test('28A.3 Thưởng: lần đầu theo tỉ lệ sao, làm lại thưởng nhỏ cố định', () => {
  eq(roundReward(9, 9, true), { exp: 12, gold: 10 }, 'đủ sao');
  eq(roundReward(0, 9, true), { exp: 6, gold: 5 }, '0 sao vẫn có thưởng hoàn thành');
  eq(roundReward(9, 9, false), { exp: 3, gold: 2 }, 'làm lại');
});

test('28A.3 Tiến độ giữ số sao cao nhất và đếm số lần chơi', () => {
  let p = applyProgress(null, 'm1-01', 7, 9, 1);
  p = applyProgress(p, 'm1-01', 5, 9, 2);
  eq(p.done['m1-01'], { stars: 7, max: 9, plays: 2, at: 2 }, 'tiến độ');
});

test('28A.3 Nhãn "Nên làm trước" khi nấc trước chưa xong một nửa', () => {
  eq(recommendBefore(DATA.levels, {}, 1), null, 'nấc 1 không có');
  eq(recommendBefore(DATA.levels, {}, 2)?.level, 1, 'nấc 2 gợi ý nấc 1');
  const done = Object.fromEntries(DATA.levels[0].rounds.slice(0, 3).map((r) => [r.id, {}]));
  eq(recommendBefore(DATA.levels, done, 2), null, 'đã làm 3/6 thì hết nhãn');
});

test('28A.3 EXP/vàng chỉ cộng khi xong cả màn (onComplete chỉ gọi trong finishRound)', () => {
  const src = read('js/match-ladder.js');
  eq((src.match(/onComplete\?\.\(/g) || []).length, 1, 'số chỗ gọi onComplete');
  const fn = src.slice(src.indexOf('async function finishRound'), src.indexOf('function drawResult'));
  ok(fn.includes('onComplete'), 'onComplete nằm trong finishRound');
  ok(!/award|earn\(/.test(read('js/tap-lookup.js')), 'tra từ không cộng EXP/vàng');
});

test('28A.1 Tra từ: dict.js có lookupWord / saveEntryToDeck, tôn trọng khóa từ điển', () => {
  const d = read('js/dict.js');
  ok(/export async function lookupWord/.test(d) && /export async function saveEntryToDeck/.test(d), 'hàm tra nhanh');
  ok(read('js/tap-lookup.js').includes('isDictLocked()'), 'kiểm tra khóa');
});

test('28A.4 Tích hợp: mở từ chặng 5 của Đọc từ gốc, SW ≥ ielts-v160 có file mới, APP_VERSION ≥ 2.2.0', () => {
  const app = read('app.js'); const sw = read('sw.js');
  ok(read('js/read-path.js').includes("from './match-ladder.js'") && app.includes('id="mlEntry"'), 'Matching mở từ Đọc từ gốc');
  ok(+(sw.match(/const VERSION = 'ielts-v(\d+)'/) || [])[1] >= 160, 'VERSION');
  for (const f of ['./js/match-core.js', './js/match-ladder.js', './js/tap-lookup.js', './data/reading/matching-ladder.json']) ok(sw.includes(`'${f}'`), `ASSETS thiếu ${f}`);
  ok(APP_VERSION.localeCompare('2.2.0', undefined, { numeric: true }) >= 0, 'APP_VERSION');
});

console.log(`Phase 28A · Matching từ gốc\n${results.join('\n')}\n${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
