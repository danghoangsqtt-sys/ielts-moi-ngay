// Kiểm thử Phase 22 (v1.69.0) — phần logic thuần (chạy bằng Node, không cần trình duyệt).
// Chạy: node tests/phase22.mjs
import { tierForBand, seedStats, seedRankFromPlacement, applyMockStats, MOCK_STAT_DAY_CAP } from '../js/rank-sync.js';
import { validateWeekPlan, aiContractText, extractJsonObject, fixRequestText, normDiff, normMetric } from '../js/weekplan.js';
import { STATS, WEEKLY_METRICS, TIERS } from '../js/balance.js';

let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

const PL = { date: '2026-12-12', overall: 5.5, bands: { voc: 5.5, gra: 6, rea: 4.5, lis: 6.5, spe: 5.5, wri: 5, pro: 5.5 }, focus: ['rea', 'wri'] };

// ---------- 22.1 Placement Seeding ----------
test('22.1 tierForBand: 5.5 → Bậc 7, 0 → 0, 8.5 → 10, 6 → 7', () => {
  eq(tierForBand(5.5), 7, 'Band 5.5');
  eq(TIERS[7].band, 5.5, 'TIERS[7].band');
  eq(tierForBand(0), 0, 'Band 0');
  eq(tierForBand(8.5), 10, 'Band 8.5');
  eq(tierForBand(6), 7, 'Band 6 (chưa tới 6.5)');
  eq(tierForBand('abc'), 0, 'giá trị lỗi');
});

test('22.1 seedStats: đồng bộ theo band từng kỹ năng (mạnh cao, yếu thấp, kẹp 10–90)', () => {
  const st = seedStats(PL);
  eq(Object.keys(st).sort(), [...STATS].sort(), 'đủ 7 chỉ số');
  eq(st.lis, 90, 'Nghe 6.5 → 90');
  eq(st.rea, 10, 'Đọc 4.5 → 10');
  eq(st.voc, 50, 'Từ vựng = trung bình → 50');
  eq(st.gra, 70, 'Ngữ pháp 6 → 70');
  eq(st.wri, 30, 'Viết 5 → 30');
  const low = Object.entries(st).sort((a, b) => a[1] - b[1])[0][0];
  ok(PL.focus.includes(low), `kỹ năng thấp nhất (${low}) phải trùng trọng tâm`);
});

test('22.1 seedRankFromPlacement: Bậc 0 → Bậc 7, ghi seededFrom, reset promo', () => {
  const r = seedRankFromPlacement({ tier: 0, st: { voc: 14 }, promo: { tries: 2 } }, PL, '2026-12-12');
  ok(r.seeded, 'phải seeded');
  eq([r.fromTier, r.toTier], [0, 7], 'from/to');
  eq(r.rank.tier, 7, 'tier');
  eq(r.rank.promo, {}, 'promo reset');
  eq(r.rank.seededFrom, { date: '2026-12-12', overall: 5.5, fromTier: 0 }, 'seededFrom');
});

test('22.1 seedRankFromPlacement: chỉ NÂNG, không bao giờ hạ bậc', () => {
  const cur = { tier: 8, st: { voc: 40 }, promo: {} };
  const r = seedRankFromPlacement(cur, PL, '2026-12-12');
  ok(!r.seeded, 'không được seed khi đã cao hơn');
  eq(r.rank.tier, 8, 'giữ Bậc 8');
  eq(r.rank.st.voc, 40, 'giữ nguyên chỉ số');
  const same = seedRankFromPlacement({ tier: 7, st: {} }, PL, '2026-12-12');
  ok(!same.seeded, 'cùng bậc thì không seed lại');
});

// ---------- 22.2 Mock stats ----------
test('22.2 applyMockStats: cộng theo % đúng từng phần (own gộp vào voc)', () => {
  const sc = { voc: [8, 10, 8, 10], gra: [5, 10, 5, 10], lis: [10, 10, 10, 10], own: [2, 2, 2, 2] };
  const r = applyMockStats({ tier: 7, st: { voc: 50, gra: 70, lis: 89 } }, sc, '2026-12-12');
  eq(r.gains.voc, 10, 'voc 10/12 đúng → round(0.833·12)=10');
  eq(r.gains.gra, 6, 'gra 50% → 6');
  eq(r.gains.lis, 11, 'lis 100% → 12 nhưng kẹp còn 11 (trần 100)');
  eq(r.rank.st.lis, 100, 'không vượt 100');
  ok(!('rea' in r.gains), 'phần không thi thì không cộng');
});

test('22.2 applyMockStats: trần mỗi ngày chống cày, sang ngày mới mở lại', () => {
  const sc = { rea: [10, 10, 10, 10] };
  let rank = { tier: 7, st: { rea: 10 } };
  rank = applyMockStats(rank, sc, '2026-12-12').rank; // +12
  const second = applyMockStats(rank, sc, '2026-12-12'); // chỉ còn 3
  eq(second.gains.rea, MOCK_STAT_DAY_CAP - 12, 'lần 2 trong ngày chỉ còn phần dư của trần');
  const third = applyMockStats(second.rank, sc, '2026-12-12');
  eq(third.gains, {}, 'lần 3 trong ngày = 0');
  const nextDay = applyMockStats(third.rank, sc, '2026-12-13');
  eq(nextDay.gains.rea, 12, 'ngày mới cộng lại bình thường');
});

test('22.2 applyMockStats: Bậc cao nhất không cộng thêm', () => {
  const r = applyMockStats({ tier: TIERS.length - 1, st: { voc: 50 } }, { voc: [10, 10, 10, 10] }, '2026-12-12');
  eq(r.gains, {}, 'Bậc TOP');
});

// ---------- 22.3 AI contract ----------
test('22.3 aiContractText: đủ enum focus/metric/d, ví dụ JSON hợp lệ qua validator', () => {
  const tx = aiContractText({ focus: ['rea', 'wri', 'voc'], week: '2026-12-07' });
  for (const s of STATS) ok(tx.includes(`"${s}"`), `thiếu mã kỹ năng ${s}`);
  for (const [k, v] of Object.entries(WEEKLY_METRICS)) ok(tx.includes(`"${k}"`) && tx.includes(`1–${v.max}`), `thiếu metric ${k}`);
  for (const d of ['de', 'vua', 'kho', 'tt']) ok(tx.includes(`"${d}"`), `thiếu độ khó ${d}`);
  ok(/KHÔNG phải chuỗi chữ/.test(tx), 'thiếu cảnh báo lessons là đối tượng');
  const ex = extractJsonObject(tx);
  const v = validateWeekPlan(ex);
  ok(v.ok, 'ví dụ trong luật phải hợp lệ: ' + (v.error || ''));
  eq(v.fixes, [], 'ví dụ không cần tự sửa');
  eq(v.plan.focus, ['rea', 'wri', 'voc'], 'focus theo gợi ý người học');
});

// ---------- 22.4 Smart validator ----------
const TESTER_JSON = {
  week: '2026-12-09',
  focus: ['reading', 'Writing', 'voc'],
  quests: [
    { title: 'Nghe 4 bài', metric: 'listening', need: 4, d: 'medium' },
    { title: 'Viết 600 từ', metric: 'writing_words', need: 600, d: 'hard' },
    { title: 'Ôn 9999 thẻ', metric: 'reviews', need: 9999, d: 'Thử thách' },
  ],
  lessons: ['Complete IELTS · Unit 2: People\'s lives', 'Complete IELTS · Unit 3: Getting from A to B', 'Ghi chú tự do'],
};

test('22.4 Tự sửa đúng 3 lỗi của tester (d=medium, writing_words, lessons chuỗi) trong 1 lần', () => {
  const v = validateWeekPlan(TESTER_JSON);
  ok(v.ok, 'phải hợp lệ sau tự sửa: ' + (v.error || ''));
  eq(v.plan.week, '2026-12-07', 'week chuẩn hoá về thứ Hai');
  eq(v.plan.focus, ['rea', 'wri', 'voc'], 'focus alias');
  eq(v.plan.quests.map((q) => [q.metric, q.need, q.d]), [['listening', 4, 'vua'], ['words', 600, 'kho'], ['reviews', 500, 'tt']], 'quests đã sửa');
  eq(v.unitRefs, [2, 3], 'Unit 2, 3 → link Band 4–5');
  eq(v.plan.unitRefs, [2, 3], 'unitRefs lưu vào plan');
  ok(v.warnings.some((w) => /Ghi chú tự do/.test(w)), 'chuỗi lạ chỉ cảnh báo, không chặn');
  ok(v.fixes.length >= 6, `cần liệt kê các mục đã tự sửa (có ${v.fixes.length})`);
});

test('22.4 Báo TẤT CẢ lỗi một lần (không dừng ở lỗi đầu) + câu nhắc gửi lại AI', () => {
  const v = validateWeekPlan({
    week: '2026-12-07',
    focus: ['music'],
    quests: [{ title: 'A', metric: 'cooking', need: 3, d: 'vua' }, { title: 'B', metric: 'reviews', need: 0, d: 'impossible' }],
  });
  ok(!v.ok, 'phải lỗi');
  ok(v.errors.length >= 4, `cần ≥ 4 lỗi cùng lúc, có ${v.errors.length}: ${v.errors.join(' | ')}`);
  const tx = fixRequestText(v);
  ok(tx.includes('cooking') && tx.includes('LUẬT TRẢ VỀ JSON'), 'câu nhắc phải kèm lỗi + luật');
});

test('22.4 Alias độ khó & chỉ số tiếng Việt / tiếng Anh', () => {
  eq([normDiff('Easy'), normDiff('vừa'), normDiff('KHÓ'), normDiff('challenge'), normDiff(undefined), normDiff('xyz')], ['de', 'vua', 'kho', 'tt', 'vua', null], 'normDiff');
  eq([normMetric('Speaking'), normMetric('pronunciation'), normMetric('words'), normMetric('flashcards'), normMetric('nope')], ['speak', 'pron', 'words', 'reviews', null], 'normMetric');
});

test('22.4 extractJsonObject: lọc khối ```json, chữ thừa trước/sau, dấu phẩy thừa, ngoặc kép cong', () => {
  const o = extractJsonObject('Đây là kế hoạch:\n```json\n{ "week": "2026-12-07", "focus": [“lis”,], }\n```\nChúc học tốt!');
  eq(o, { week: '2026-12-07', focus: ['lis'] }, 'parse');
  eq(extractJsonObject('[{"a":1}]'), [{ a: 1 }], 'giữ nguyên mảng JSON hợp lệ (nhập bài học)');
});

test('22.4 Kế hoạch tương thích ngược: JSON mẫu cũ vẫn hợp lệ, không bị tự sửa', () => {
  const v = validateWeekPlan({ week: '2026-12-07', focus: ['lis', 'wri'], quests: [{ title: 'Nghe 4 bài', metric: 'listening', need: 4, d: 'kho' }] });
  ok(v.ok, v.error);
  eq(v.fixes, [], 'không tự sửa JSON chuẩn');
  eq(v.plan.quests[0].id, 'wp_2026-12-07_1_listening', 'id nhiệm vụ giữ định dạng cũ');
});

console.log(`\nPhase 22 · logic (${pass}/${results.length})`);
console.log(results.join('\n'));
if (pass !== results.length) process.exit(1);
console.log('\nPASS');
