import assert from 'node:assert/strict';
import { alignWords, diagnosePronunciation, analyzeFreeSpeech, classifyWordError } from '../js/speak-diag.js';

// 1. Khớp hoàn toàn câu mẫu
const exact = diagnosePronunciation('I think it works really well.', ['I think it works really well']);
assert.equal(exact.score, 100);
assert.equal(exact.errors.length, 0);
assert.ok(exact.tokens.every((t) => t.status === 'ok'));

// 2. Bắt lỗi mất âm cuối (-s / -ed)
const endErr = diagnosePronunciation('She works in a big hospital and studied hard.', ['She work in a big hospital and study hard']);
assert.ok(endErr.score >= 70 && endErr.score < 100, 'score ' + endErr.score);
const worksTok = endErr.tokens.find((t) => t.norm === 'works');
assert.equal(worksTok.status, 'near');
assert.equal(worksTok.err.code, 'ending');
assert.equal(worksTok.err.ipa, 's');

// 3. Bắt lỗi âm /θ/ (think → sink) & /ʃ/ (she → see)
const thErr = classifyWordError('think', 'sink');
assert.equal(thErr.code, 'th');
assert.equal(thErr.ipa, 'θ');
const shErr = classifyWordError('sheet', 'seat');
assert.equal(shErr.code, 'sh_ch');
assert.equal(shErr.ipa, 'ʃ');

// 4. Bắt lỗi nguyên âm (ship → sheep) & /r/-/l/ (right → light)
assert.equal(classifyWordError('sheep', 'ship').code, 'vowel');
assert.equal(classifyWordError('right', 'light').code, 'rl');

// 5. Chọn phương án tốt nhất trong alts
const multi = diagnosePronunciation('My hometown is peaceful', ['My home town is piece full', 'My hometown is peaceful']);
assert.equal(multi.score, 100);

// 6. Phân tích bài tự nói (WPM, filler, lặp từ, confidence thấp, từ mục tiêu)
const free = analyzeFreeSpeech(
  'Um I actually like living in my hometown because because it is very peaceful and affordable.',
  10,
  { targetWords: ['hometown', 'peaceful', 'crowded'], lowConf: [{ text: 'affordable', conf: 0.58 }, { text: 'peaceful', conf: 0.92 }] },
);
assert.equal(free.wc, 16);
assert.equal(free.wpm, 96);
assert.ok(free.fillerTotal >= 3, 'fillers ' + free.fillerTotal);
assert.deepEqual(free.repeats, ['because']);
assert.deepEqual(free.usedTargets, ['hometown', 'peaceful']);
assert.equal(free.suspect.length, 1);
assert.equal(free.suspect[0].text, 'affordable');

// 7. Trường hợp rỗng không lỗi
const empty = diagnosePronunciation('Hello world', []);
assert.equal(empty.score, 0);
assert.equal(alignWords('', 'hello').total, 0);

console.log('✓ speak-diag: 7/7 kiểm thử chẩn đoán phát âm & bài nói tự do đạt');
