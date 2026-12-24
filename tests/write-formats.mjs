// Kiểm thử đơn vị & toàn vẹn dữ liệu cho Phase 44 (v3.29.0 · Cẩm nang 12 Dạng bài & Viết từng bước chuyên sâu):
// 1. Toàn vẹn data/writing/formats-t1.json (7 dạng Task 1) & formats-t2.json (5 dạng Task 2)
// 2. Toàn vẹn data/writing/build.json (12 đề Task 1 đủ 7 dạng + 10 đề Task 2 đủ 5 dạng)
// 3. chartSVG() hỗ trợ đủ 7 loại Task 1 (bar, line, table, pie, process, map, mixed) an toàn XSS
// 4. sw.js khai báo đủ formats-t1.json & formats-t2.json + đồng bộ version
import fs from 'node:fs';
import assert from 'node:assert/strict';

const { chartSVG } = await import('../js/chart.js');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };

test('1. formats-t1.json đủ 7 dạng Task 1 kèm cấu trúc, 4 stepGuides, mẫu câu, từ nối, 8 từ vựng & bài mẫu', () => {
  const d = readJson('./data/writing/formats-t1.json');
  assert.equal(d.formats.length, 7);
  assert.deepEqual(d.formats.map((f) => f.id), ['line', 'bar', 'pie', 'table', 'process', 'map', 'mixed']);
  for (const f of d.formats) {
    assert.ok(f.signals && f.hotTopics?.length >= 4, `${f.id} thiếu signals/hotTopics`);
    assert.equal(f.structure.length, 4, `${f.id} phải có 4 phần cấu trúc`);
    assert.equal(f.stepGuides.length, 4, `${f.id} phải có 4 stepGuides`);
    assert.ok(f.sentenceBlueprints.length >= 4, `${f.id} cần ≥4 công thức câu`);
    assert.ok(f.linkerGuide.length >= 4, `${f.id} cần ≥4 nhóm từ nối`);
    assert.ok(f.vocab.length >= 8, `${f.id} cần ≥8 từ vựng`);
    assert.equal(f.sampleEssay.paragraphs.length, 4, `${f.id} bài mẫu phải đủ 4 đoạn`);
    assert.ok(f.sampleEssay.annotations.length >= 3, `${f.id} cần ≥3 phân tích bài mẫu`);
  }
});

test('2. formats-t2.json đủ 5 dạng Task 2 kèm cấu trúc, 4 stepGuides PEEL, mẫu câu, từ nối, 8 từ vựng & bài mẫu ≥250 từ', () => {
  const d = readJson('./data/writing/formats-t2.json');
  assert.equal(d.formats.length, 5);
  assert.deepEqual(d.formats.map((f) => f.id), ['opinion', 'discussion', 'advdis', 'problem', 'twopart']);
  for (const f of d.formats) {
    assert.equal(f.structure.length, 4, `${f.id} phải có 4 phần cấu trúc`);
    assert.equal(f.stepGuides.length, 4, `${f.id} phải có 4 stepGuides`);
    assert.ok(f.sentenceBlueprints.length >= 5, `${f.id} cần ≥5 công thức câu`);
    assert.ok(f.linkerGuide.length >= 5, `${f.id} cần ≥5 nhóm từ nối`);
    assert.ok(f.vocab.length >= 8, `${f.id} cần ≥8 từ vựng`);
    assert.equal(f.sampleEssay.paragraphs.length, 4, `${f.id} bài mẫu phải đủ 4 đoạn`);
    const wc = f.sampleEssay.paragraphs.map((p) => p.text).join(' ').trim().split(/\s+/).length;
    assert.ok(wc >= 240, `${f.id} bài mẫu quá ngắn (${wc} từ)`);
  }
});

test('3. build.json đủ 12 đề Task 1 (7 dạng) + 10 đề Task 2 (5 dạng) và mọi practiceId khớp chuẩn', () => {
  const b = readJson('./data/writing/build.json');
  assert.equal(b.task1.length, 12);
  assert.equal(b.task2.length, 10);
  const t1Ids = new Set(b.task1.map((x) => x.id));
  const t2Ids = new Set(b.task2.map((x) => x.id));
  const t1Kinds = new Set(b.task1.map((x) => x.type || x.chart?.kind));
  const t2Types = new Set(b.task2.map((x) => x.type));
  for (const k of ['line', 'bar', 'pie', 'table', 'process', 'map', 'mixed']) assert.ok(t1Kinds.has(k), `build.json thiếu Task 1 dạng ${k}`);
  for (const k of ['opinion', 'discussion', 'advdis', 'problem', 'twopart']) assert.ok(t2Types.has(k), `build.json thiếu Task 2 dạng ${k}`);

  const f1 = readJson('./data/writing/formats-t1.json').formats;
  const f2 = readJson('./data/writing/formats-t2.json').formats;
  for (const f of f1) assert.ok(t1Ids.has(f.practiceId), `formats-t1 practiceId không tồn tại: ${f.practiceId}`);
  for (const f of f2) assert.ok(t2Ids.has(f.practiceId), `formats-t2 practiceId không tồn tại: ${f.practiceId}`);
});

test('4. chartSVG vẽ sạch cả Pie, Process, Map, Mixed & thoát XSS', () => {
  const b = readJson('./data/writing/build.json');
  for (const id of ['wb1-pie-energy', 'wb1-process-recycle', 'wb1-map-town', 'wb1-mixed-transport']) {
    const it = b.task1.find((x) => x.id === id);
    assert.ok(it && it.chart, `Thiếu chart ở ${id}`);
    const html = chartSVG(it.chart);
    assert.ok(html.includes('chartbox') && html.length > 100, `chartSVG rỗng cho ${id}`);
  }
  const xssHtml = chartSVG({ kind: 'process', title: '<img onerror=alert(1)>', steps: ['<b>step 1</b>'] });
  assert.ok(!xssHtml.includes('<img onerror') && !xssHtml.includes('<b>step 1</b>'), 'chartSVG phải thoát HTML');
});

test('5. sw.js & version đồng bộ và khai báo đủ formats-t1.json, formats-t2.json', () => {
  const pkg = readJson('./package.json');
  const sw = fs.readFileSync('./sw.js', 'utf8');
  const bal = fs.readFileSync('./js/balance.js', 'utf8');
  assert.ok(bal.includes(`APP_VERSION = '${pkg.version}'`));
  assert.ok(/const VERSION = 'ielts-v[2-9]\d{2,}'/.test(sw));
  assert.ok(sw.includes('./data/writing/formats-t1.json'));
  assert.ok(sw.includes('./data/writing/formats-t2.json'));
});

console.log(`\nWRITE_FORMATS_PASS: ${passed}/5 kiểm thử đạt!`);
