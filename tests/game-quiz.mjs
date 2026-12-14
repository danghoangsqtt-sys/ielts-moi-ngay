// Kiểm thử v1.94.0 — câu hỏi trong các thế giới trò chơi phong phú hơn, ít lặp lại.
// Chạy: node tests/game-quiz.mjs
import fs from 'node:fs';
import path from 'node:path';
import { buildPvpDeck, pvpKey, FALLBACK_PVP_QUESTIONS } from '../js/pet-pvp-core.js';
import { normBankQ, normCard, qKey } from '../js/game-quiz.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tests.json'), 'utf8'));
let pass = 0; let total = 0;
const test = (name, fn) => { total++; try { fn(); pass++; console.log(`  ✓ ${name}`); } catch (e) { console.log(`  ✗ ${name}\n      ${e.message}`); } };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

// 60 thẻ dạng kho IndexedDB thật: {front, back}
const cards = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, type: 'vocab', front: `word${i}`, back: `nghĩa ${i}` }));
const fbQs = new Set(FALLBACK_PVP_QUESTIONS.map((q) => q.q));

test('Chuẩn hoá câu ngân hàng đề {options, answer} → {opts, ans}', () => {
  const q = normBankQ(bank.grammar[0], 4);
  ok(q && q.opts.length === 4 && q.opts[q.ans] === bank.grammar[0].options[bank.grammar[0].answer], 'sai chuẩn hoá');
  ok(normCard({ front: 'a', back: 'b' }).term === 'a', 'normCard front/back');
});

test('Đấu Linh Thú dùng thẻ {front, back} của người học và ngân hàng đề (không chỉ 14 câu dự phòng)', () => {
  const d = buildPvpDeck({ cards, testBank: bank, topic: 'all', count: 14, seed: 42 });
  ok(d.length === 14, 'đủ 14 câu');
  const fromFallback = d.filter((q) => fbQs.has(q.q)).length;
  ok(fromFallback === 0, `còn ${fromFallback} câu dự phòng dù kho đã đủ`);
  ok(d.some((q) => /word\d+|nghĩa \d+/.test(q.q + q.opts.join(' '))), 'không có câu từ thẻ người học');
  const types = new Set(d.map((q) => q.type));
  ok(types.size >= 3, `chỉ có ${[...types].join(',')} dạng`);
  d.forEach((q) => ok(q.opts.length >= 3 && q.ans >= 0 && q.ans < q.opts.length, 'câu hỏng: ' + q.q));
});

test('Cùng seed vẫn ra cùng bộ câu (2 máy đấu online)', () => {
  const a = buildPvpDeck({ cards, testBank: bank, count: 10, seed: 7 });
  const b = buildPvpDeck({ cards, testBank: bank, count: 10, seed: 7 });
  ok(JSON.stringify(a) === JSON.stringify(b), 'khác nhau');
});

test('Câu vừa hỏi được tránh ở trận sau (10 trận liên tiếp gần như không trùng)', () => {
  const avoid = new Set(); const seenQ = []; let dup = 0;
  for (let m = 0; m < 10; m++) {
    const d = buildPvpDeck({ cards, testBank: bank, count: 10, seed: 1000 + m, avoid });
    for (const q of d) { const k = pvpKey(q); if (avoid.has(k)) dup++; avoid.add(k); seenQ.push(k); }
  }
  ok(dup <= 5, `trùng ${dup}/100 câu`);
  ok(new Set(seenQ).size >= 95, `chỉ ${new Set(seenQ).size} câu khác nhau / 100`);
});

test('Trang trại (chỉ từ vựng): người mới chưa có thẻ vẫn có câu, có thẻ thì không dùng câu dự phòng', () => {
  const none = buildPvpDeck({ cards: [], topic: 'vocab', count: 4, seed: 3 });
  ok(none.length === 4, 'người mới thiếu câu');
  const d = buildPvpDeck({ cards, topic: 'vocab', count: 6, seed: 3 });
  ok(d.every((q) => !fbQs.has(q.q) && q.type === 'vocab'), 'dùng câu dự phòng / sai dạng');
});

test('Thủ Thành: ngân hàng ngữ pháp không còn bị lọc sạch', () => {
  const g = bank.grammar.map((x) => normBankQ(x, 3)).filter(Boolean);
  ok(g.length >= 80, `chỉ ${g.length} câu ngữ pháp`);
  ok(qKey('  Hello,  World ') === 'hello world', 'qKey');
});

test('Service Worker precache js/game-quiz.js', () => {
  ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./js/game-quiz.js'"), 'thiếu trong ASSETS');
});

console.log(`\nGame quiz Tests: ${pass}/${total} ${pass === total ? 'PASS' : 'FAIL'}`);
if (pass !== total) process.exit(1);
