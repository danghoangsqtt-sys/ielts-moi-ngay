// Kiểm thử đơn vị & toàn vẹn dữ liệu v3.27.0:
// 1. Phân tích Tiền tố · Gốc · Hậu tố & xác định Từ loại (js/morphology.js)
// 2. Chương 7 Ngữ pháp (data/grammar/ch7.json · g39–g42) & mở khóa nhanh openEntry
// 3. Kho từ vựng Tiền tố · Hậu tố · 24 Họ từ · 36 bài tập (data/vocab/affixes.json)
// 4. Động cơ Nhiệm vụ Ngữ pháp hằng ngày xoay vòng 6 chủ đề & trộn đa dạng bài (js/grammar-daily.js)
import fs from 'node:fs';
import assert from 'node:assert/strict';

globalThis.window = globalThis.window || {};
globalThis.document = globalThis.document || { createElement: () => ({}) };

const { analyzeMorphology, formatPosBadge, morphologyCardHTML } = await import('../js/morphology.js');
const {
  DAILY_GRAMMAR_THEMES,
  dailyThemeForDate,
  normalizeAffixDrills,
  normalizeCourseQuestions,
  normalizeTestGrammar,
  selectDailySession,
} = await import('../js/grammar-daily.js');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };

test('1. analyzeMorphology tách chuẩn Tiền tố + Gốc + Hậu tố & chặn ngoại lệ bẫy', () => {
  const u = analyzeMorphology('unemployment', 'n');
  assert.equal(u.prefix?.text, 'un-');
  assert.equal(u.suffix?.text, '-ment');
  assert.equal(u.root, 'employ');
  assert.equal(u.posKey, 'n');

  const imp = analyzeMorphology('impossible', 'adj');
  assert.equal(imp.prefix?.text, 'im-');
  assert.equal(imp.suffix?.text, '-ible');

  const adv = analyzeMorphology('environmentally', 'adv');
  assert.equal(adv.suffix?.pos, 'adv');
  assert.equal(adv.posKey, 'adv');

  // Chặn cắt sai ngoại lệ & bẫy tính từ đuôi -ly
  const unit = analyzeMorphology('university', 'n');
  assert.equal(unit.prefix, null);

  const friendly = analyzeMorphology('friendly', 'adj');
  assert.equal(friendly.suffix, null);
  assert.equal(friendly.posKey, 'adj');
  assert.ok(friendly.trapNote.includes('Tính từ (Adj)'));

  const water = analyzeMorphology('water', 'n');
  assert.equal(water.hasAffix, false);
});

test('2. formatPosBadge & morphologyCardHTML hiển thị rõ Từ loại + Vị trí câu', () => {
  assert.equal(formatPosBadge('n'), 'Danh từ (N)');
  assert.equal(formatPosBadge('adj'), 'Tính từ (Adj)');
  assert.equal(formatPosBadge('adv', 'Trạng từ'), 'Trạng từ (Adv)');
  assert.equal(formatPosBadge('prep'), 'Giới từ (Prep)');
  assert.equal(formatPosBadge('conj'), 'Liên từ (Conj)');

  const html = morphologyCardHTML({ front: 'sustainable', pos: 'adj', type: 'vocab' });
  assert.ok(html.includes('Tính từ (Adj)'));
  assert.ok(html.includes('-able'));
  assert.ok(html.includes('Đứng TRƯỚC Danh từ'));
});

test('3. data/grammar/ch7.json đủ 4 bài (g39–g42), g39 openEntry, 5 dạng bài & 16 thẻ game/bài', () => {
  const ch7 = readJson('./data/grammar/ch7.json');
  assert.equal(ch7.chapter, 7);
  assert.equal(ch7.lessons.length, 4);
  assert.deepEqual(ch7.lessons.map((l) => l.id), ['g39', 'g40', 'g41', 'g42']);
  assert.equal(ch7.lessons[0].openEntry, true);

  for (const L of ch7.lessons) {
    assert.equal(L.quiz.length, 10, `${L.id} phải có đủ 10 câu`);
    const types = new Set(L.quiz.map((q) => q.type));
    for (const t of ['mcq', 'fill', 'order', 'spot', 'sort']) {
      assert.ok(types.has(t), `${L.id} thiếu dạng câu ${t}`);
    }
    for (const q of L.quiz) {
      if (q.type === 'spot') {
        const toks = q.s.split(' ');
        assert.ok(q.w >= 0 && q.w < toks.length, `${L.id} spot index out of range`);
        assert.ok(q.a >= 0 && q.a < q.fix.length, `${L.id} spot fix index out of range`);
      }
      if (q.type === 'order') {
        assert.equal(q.a.toLowerCase().trim(), q.words.slice().sort().length ? q.a.toLowerCase().trim() : '');
        const joined = [...q.words].map((w) => w.toLowerCase());
        let rest = q.a.toLowerCase().trim();
        for (let step = 0; step < joined.length; step++) {
          const hit = joined.find((w) => rest.startsWith(w));
          assert.ok(hit, `${L.id} order không khớp words: ${q.a}`);
          rest = rest.slice(hit.length).trim();
        }
        assert.equal(rest, '', `${L.id} order còn dư ký tự: ${rest}`);
      }
      if (q.type === 'sort') {
        for (const [, bin] of q.items) assert.ok(bin >= 0 && bin < q.bins.length);
      }
    }
    assert.equal(L.game.items.length, 16, `${L.id} game phải có 16 thẻ`);
    const plainCards = new Set(L.game.items.map(([t]) => t.replace(/\[(?:[SVOCPTMX]:)?([^\]]+)\]/g, '$1')));
    assert.equal(plainCards.size, 16, `${L.id} game bị trùng văn bản thẻ`);
  }
});

test('4. data/vocab/affixes.json đủ 14 tiền tố, 16 hậu tố (N/V/Adj/Adv), 24 họ từ & 36 bài tập', () => {
  const af = readJson('./data/vocab/affixes.json');
  assert.equal(af.prefixes.length, 14);
  assert.equal(af.suffixes.length, 16);
  assert.equal(af.families.length, 24);
  assert.equal(af.drills.length, 36);

  const sufPos = new Set(af.suffixes.map((s) => s.targetPos));
  for (const p of ['n', 'v', 'adj', 'adv']) assert.ok(sufPos.has(p), `Thiếu hậu tố từ loại ${p}`);

  for (const g of [...af.prefixes, ...af.suffixes]) {
    assert.ok(g.words.length >= 4, `${g.id} cần ≥4 từ`);
    for (const w of g.words) {
      assert.ok(w.word && w.root && w.pos && w.meaning, `Thiếu trường ở ${g.id}`);
    }
  }
  const modes = af.drills.reduce((acc, d) => { acc[d.mode] = (acc[d.mode] || 0) + 1; return acc; }, {});
  assert.equal(modes['affix-build'], 12);
  assert.equal(modes['word-form'], 12);
  assert.equal(modes['pos-id'], 12);
});

test('5. Nhiệm vụ Ngữ pháp xoay vòng 6 chủ đề theo ngày, pha đa dạng bài & không lặp câu đã làm', () => {
  assert.equal(DAILY_GRAMMAR_THEMES.length, 6);
  const seenThemes = new Set();
  for (let d = 1; d <= 6; d++) {
    seenThemes.add(dailyThemeForDate(`2026-12-0${d}`).id);
  }
  assert.equal(seenThemes.size, 6, '6 ngày liên tiếp phải xoay đủ cả 6 chủ đề ngữ pháp');

  const lessons = [1, 2, 3, 4, 5, 6, 7].flatMap((n) => {
    const ch = readJson(`./data/grammar/ch${n}.json`);
    return ch.lessons.map((l) => ({ ...l, chapter: ch.chapter }));
  });
  const pool = [
    ...normalizeAffixDrills(readJson('./data/vocab/affixes.json')),
    ...normalizeCourseQuestions({ lessons }),
    ...normalizeTestGrammar(readJson('./data/tests.json')),
  ];
  assert.ok(pool.length >= 450, `Ngân hàng ngữ pháp hằng ngày phải ≥450 câu (hiện ${pool.length})`);

  const round1 = selectDailySession(pool, { theme: 'mixed', count: 8, seenIds: [], dayStr: '2026-12-24', salt: '1' });
  assert.equal(round1.length, 8);
  const types1 = new Set(round1.map((x) => x.type));
  assert.ok(types1.size >= 4, `1 lượt hỗn hợp phải có ≥4 dạng bài khác nhau (hiện: ${[...types1].join(',')})`);

  // Lượt 2 đánh dấu đã làm lượt 1 → không được lặp lại bất kỳ câu nào của lượt 1
  const round2 = selectDailySession(pool, { theme: 'mixed', count: 8, seenIds: round1.map((x) => x.id), dayStr: '2026-12-24', salt: '2' });
  const r1Set = new Set(round1.map((x) => x.id));
  assert.equal(round2.filter((x) => r1Set.has(x.id)).length, 0, 'Lượt 2 không được lặp câu vừa làm');

  // Chủ đề Tiền tố/Hậu tố & Từ loại đều trả đủ 8 câu đa dạng
  const rAffix = selectDailySession(pool, { theme: 'affix', count: 8, seenIds: [], dayStr: '2026-12-24', salt: '1' });
  assert.equal(rAffix.length, 8);
  assert.ok(new Set(rAffix.map((x) => x.type)).size >= 3, 'Chủ đề Tiền tố/Hậu tố phải có ≥3 dạng bài');

  const rPos = selectDailySession(pool, { theme: 'pos', count: 8, seenIds: [], dayStr: '2026-12-24', salt: '1' });
  assert.equal(rPos.length, 8);
  assert.ok(new Set(rPos.map((x) => x.type)).size >= 3, 'Chủ đề Từ loại phải có ≥3 dạng bài');
});

test('6. sw.js & version đồng bộ (package.json === APP_VERSION) và khai báo đủ 5 asset mới', () => {
  const pkg = readJson('./package.json');
  const sw = fs.readFileSync('./sw.js', 'utf8');
  const bal = fs.readFileSync('./js/balance.js', 'utf8');
  assert.ok(bal.includes(`APP_VERSION = '${pkg.version}'`), `APP_VERSION lệch package.json (${pkg.version})`);
  assert.ok(/const VERSION = 'ielts-v[2-9]\d{2,}'/.test(sw), 'sw.js VERSION phải >= ielts-v200');
  for (const a of ['./js/morphology.js', './js/grammar-daily.js', './js/affix-lab.js', './data/grammar/ch7.json', './data/vocab/affixes.json']) {
    assert.ok(sw.includes(a), `sw.js thiếu asset offline: ${a}`);
  }
});

console.log(`\nGRAMMAR_MORPHOLOGY_PASS: ${passed}/6 kiểm thử đạt!`);
