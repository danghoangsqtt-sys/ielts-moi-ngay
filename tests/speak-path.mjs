// Kiểm thử Phase 33 (v3.5.0): 🗣️ Nói từ gốc · lõi chấm (js/sp-core.js) và 7 tệp chặng.
// Chạy: node tests/speak-path.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  SP_STAGES, SP_SHOW, sayTokens, sayMatch, checkSay, checkTalk, checkBuild, shuffleChunks, recordMinSec,
  stepsForSpeak, examItems, validateSpeakStage,
} from '../js/sp-core.js';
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
const DATA = Object.fromEntries(SP_STAGES.map((s) => [s.id, JSON.parse(read(`data/speaking/path/${s.id}.json`))]));

test('33.1 Bản đồ 7 chặng Speaking theo thứ tự, chặng cuối là thi thử', () => {
  eq(SP_STAGES.map((s) => s.id), ['chunks', 'short', 'extend', 'part1', 'part2', 'part3', 'mock'], 'thứ tự');
  ok(SP_STAGES.at(-1).mock, 'chặng 7 là thi thử');
  for (const s of SP_STAGES) eq(s.file, `./data/speaking/path/${s.id}.json`, `${s.id}: đường dẫn`);
});

test('33.2 Tách từ: bỏ dấu câu, mở rộng viết tắt giống nhau ở câu mẫu và câu máy nghe', () => {
  eq(sayTokens("I'm from Vietnam."), ['i', 'am', 'from', 'vietnam'], 'I\'m');
  eq(sayTokens("I don't like it, but it's OK!"), ['i', 'do', 'not', 'like', 'it', 'but', 'it', 'is', 'ok'], 'don\'t, it\'s');
  eq(sayMatch('I am a student.', "I'm a student").ratio, 1, 'viết tắt vẫn khớp');
});

test('33.3 Chấm nói lại: lấy cách nghe tốt nhất, câu ≤ 2 từ phải đủ, câu dài cần ≥ 70%', () => {
  const r = checkSay('My name is Lan.', ['my name is land', 'my name is lan']);
  ok(r.ok && r.ratio === 1 && r.heard === 'my name is lan', 'chọn phương án tốt nhất');
  ok(!checkSay('Nice to meet you.', ['nice to']).ok, '50% chưa đạt');
  ok(checkSay('I live with my parents.', ['I live with my parent']).ok, '80% đạt');
  ok(!checkSay('Hello.', []).ok, 'không nghe gì thì chưa đạt');
  ok(!checkSay('Thank you.', ['thank']).ok && checkSay('Thank you.', ['thank you']).ok, 'câu 2 từ phải đủ');
  eq(sayMatch('the the cat', 'the cat').hit, [true, false, true], 'mỗi từ nghe được chỉ tính 1 lần');
});

test('33.4 Tự nói: đủ giây và (khi máy nghe được) đủ từ; ghi âm chỉ xét giây', () => {
  const st = { kind: 'talk', min: 10, words: 12 };
  eq(checkTalk(st, 8, 'a b c d e f g h i j k l m').reason, 'short', 'thiếu giây');
  eq(checkTalk(st, 12, 'one two three').reason, 'few', 'thiếu từ');
  ok(checkTalk(st, 12, 'I like it because it is quiet and I can read my books there every day').ok, 'đủ');
  ok(checkTalk(st, 12, null).ok && !checkTalk(st, 9, null).ok, 'ghi âm: chỉ xét giây');
  ok(recordMinSec('Hi.') === 1.5 && recordMinSec('I usually read books in the evening.') >= 2, 'ghi âm câu dài cần lâu hơn');
});

test('33.5 Xếp cụm: đúng thứ tự mới nhận; trộn cố định theo seed và không trùng thứ tự đúng', () => {
  const ch = ['I like', 'my bedroom', 'the most.'];
  ok(checkBuild(ch, [], 'I like').ok && !checkBuild(ch, [], 'the most.').ok, 'cụm đầu');
  ok(checkBuild(ch, [{}], 'my bedroom').ok, 'cụm thứ 2');
  for (let seed = 1; seed < 30; seed++) {
    const o = shuffleChunks(ch, seed);
    eq([...o].sort(), [0, 1, 2], 'đủ chỉ số');
    ok(o.some((v, i) => v !== i), `seed ${seed}: không được giữ nguyên thứ tự đúng`);
    eq(shuffleChunks(ch, seed), o, 'cùng seed cùng thứ tự');
  }
});

test('33.6 Mọi tệp chặng hợp lệ (validateSpeakStage)', () => {
  for (const s of SP_STAGES) eq(validateSpeakStage(DATA[s.id]), [], `lỗi ${s.id}`);
});

test('33.7 Chặng 1–6: 3 nấc × 4 màn × ≥ 3 câu, nấc sau ít gợi ý hơn, có thi chặng ≥ 3 câu', () => {
  for (const s of SP_STAGES.filter((x) => !x.mock)) {
    const d = DATA[s.id];
    eq(d.levels.length, 3, `${s.id}: 3 nấc`);
    for (const l of d.levels) { eq(l.rounds.length, 4, `${s.id} nấc ${l.level}`); for (const r of l.rounds) ok(r.items.length >= 3, r.id); }
    ok(d.levels[0].show.includes('model') && d.levels[2].show.length === 0, `${s.id}: nấc 1 có câu mẫu, nấc 3 không gợi ý`);
    for (const k of d.levels.flatMap((l) => l.show)) ok(SP_SHOW[k], k);
    ok(examItems(d.exam).length >= 3, `${s.id}: thi chặng`);
  }
});

test('33.8 Thời gian nói tăng dần theo nấc (chặng 3–6) và Part 2 nói trọn bài tới 75 giây', () => {
  for (const id of ['extend', 'part1', 'part2', 'part3']) {
    const mins = DATA[id].levels.map((l) => Math.max(...l.rounds.flatMap((r) => r.items.flatMap((it) => it.steps.filter((x) => x.kind === 'talk').map((x) => x.min)))));
    ok(mins[0] < mins[1] && mins[1] < mins[2], `${id}: ${mins}`);
  }
  const full = DATA.part2.levels[2].rounds.map((r) => r.items.at(-1).steps.at(-1));
  ok(full.every((st) => st.kind === 'talk' && st.min === 75 && st.max === 120), 'Part 2 nấc 3');
  ok(DATA.part2.levels.every((l) => l.rounds.every((r) => r.card?.bullets?.length >= 3)), 'mỗi màn Part 2 có thẻ đề');
});

test('33.9 Câu nói lại (say) ngắn, không có chữ số; xếp cụm ghép lại đúng câu mẫu', () => {
  for (const s of SP_STAGES.filter((x) => !x.mock)) for (const l of DATA[s.id].levels) for (const r of l.rounds) for (const it of r.items) {
    for (const st of stepsForSpeak(it)) {
      if (st.kind === 'say') ok(sayTokens(st.text).length <= 30 && !/\d/.test(st.text), `${r.id}: "${st.text}"`);
      if (st.kind === 'build') eq(st.chunks.join(' '), it.model, `${r.id}: xếp cụm`);
      if (st.kind === 'choose') ok(st.options[st.answer] && Object.keys(st.why || {}).every((k) => +k !== st.answer), `${r.id}: lời giải thích không được gắn vào đáp án đúng`);
    }
  }
});

test('33.10 Đáp án đúng của bước chọn không luôn nằm ở cùng 1 vị trí', () => {
  const pos = new Set();
  for (const s of SP_STAGES.filter((x) => !x.mock)) for (const l of DATA[s.id].levels) for (const r of l.rounds) for (const it of r.items) for (const st of it.steps) if (st.kind === 'choose') pos.add(st.answer);
  ok(pos.size >= 3, `vị trí đáp án: ${[...pos]}`);
});

test('33.11 Thi thử: 3 đề × 3 phần (Part 1 ≥ 4 câu, Part 2 thẻ đề 1 phút chuẩn bị + 1–2 phút, Part 3 ≥ 3 câu)', () => {
  const d = DATA.mock;
  eq(d.tests.length, 3, '3 đề');
  for (const t of d.tests) {
    eq(t.parts.length, 3, `${t.id}: 3 phần`);
    ok(t.parts[0].items.length >= 4 && t.parts[2].items.length >= 3, `${t.id}: số câu`);
    const p2 = t.parts[1];
    ok(p2.card && p2.prep === 60 && p2.min === 60 && p2.max === 120, `${t.id}: Part 2`);
    const its = examItems(t);
    eq(its.filter((x) => x.card).length, 1, `${t.id}: 1 thẻ đề`);
    ok(its.every((x) => x.min > 0), `${t.id}: mọi câu có thời gian tối thiểu`);
  }
});

test('33.12 Nội dung tự soạn: không nhắc thương hiệu, tên phim, đề thi có bản quyền', () => {
  const all = SP_STAGES.map((s) => read(`data/speaking/path/${s.id}.json`)).join('\n');
  for (const bad of ['Cambridge', 'IDP', 'British Council', 'Disney', 'Coco', 'Duolingo', 'Netflix', 'YouTube']) ok(!all.includes(bad), bad);
});

test('33.13 Service worker cache đủ tệp, bản đã tăng', () => {
  const sw = read('sw.js');
  for (const f of ['./js/sp-core.js', './js/speak-path.js', ...SP_STAGES.map((s) => s.file)]) ok(sw.includes(`'${f}'`), `thiếu ${f}`);
  ok(+(sw.match(/ielts-v(\d+)/) || [])[1] >= 175, 'VERSION ≥ ielts-v175');
  const [a, b] = APP_VERSION.split('.').map(Number);
  ok(a > 3 || (a === 3 && b >= 5), `APP_VERSION ${APP_VERSION}`);
});

test('33.14 Thưởng chỉ đi qua onComplete khi xong màn hoặc nộp bài (không cộng khi nghe mẫu, mở gợi ý)', () => {
  const src = read('js/speak-path.js');
  eq((src.match(/ctx\.onComplete\?\.\(/g) || []).length, 2, 'đúng 2 chỗ gọi thưởng');
  ok(/async function finishRound\(\)[\s\S]*?ctx\.onComplete/.test(src) && /async function submitExam\(\)[\s\S]*?ctx\.onComplete/.test(src), 'chỉ ở finishRound và submitExam');
  ok(!/award\(|earn\(/.test(src), 'speak-path không tự cộng EXP/vàng');
  const app = read('app.js');
  ok(/state\.spOpen[\s\S]{0,400}viewSpeakPath\(el,[\s\S]{0,500}award\('spe', exp, title\)/.test(app), 'app.js cộng EXP Nói qua onComplete');
});

console.log(results.join('\n'));
console.log(`${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
