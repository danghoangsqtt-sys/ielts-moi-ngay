// Kiem thu logic & du lieu cho Part B (v3.23.0): Writing Task 1 DOCX x2 + Boost CAM 12.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chartSVG } from '../js/chart.js';
// speech.js probes `'speechSynthesis' in window` at module load in browser.
globalThis.window ??= {};
const { highlightBoostText, buildVocabQuiz, gradeReadingAnswer } = await import('../js/boost-cam12.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

// 1. Validate Boost CAM 12 index & 4 test files
const idx = readJson('data/boost-cam12/index.json');
assert.equal(idx.tests.length, 4, 'Expected 4 tests in Boost CAM 12');
const badOcr = /\b(modem|copipunity|knock-on t|indentify)\b/i;
let totalPassages = 0, totalVocab = 0, totalPatterns = 0, totalQs = 0;

for (const tMeta of idx.tests) {
  const t = readJson(tMeta.file.replace(/^\.\//, ''));
  assert.equal(t.passages.length, 3, `${tMeta.file} should have 3 passages`);
  for (const p of t.passages) {
    totalPassages++;
    assert.ok(p.vocab.length >= 20, `${p.id} needs >=20 vocab`);
    assert.ok(p.paragraphs.length >= 3, `${p.id} needs >=3 original paragraphs`);
    assert.ok(p.patterns.length >= 4, `${p.id} needs >=4 patterns`);
    assert.ok(p.questions.length >= 6, `${p.id} needs >=6 questions`);
    const joined = p.paragraphs.join(' ');
    assert.ok(!badOcr.test(joined), `${p.id} contains OCR typo`);
    for (const v of p.vocab) {
      assert.ok(v.word && v.vi && v.boost, `Incomplete vocab in ${p.id}: ${v.word}`);
      assert.ok(!badOcr.test(v.word) && !badOcr.test(v.boost), `OCR typo in ${p.id} vocab: ${v.word}`);
      totalVocab++;
    }
    for (const pt of p.patterns) {
      assert.ok(pt.formula && pt.example && pt.vi && pt.blank && pt.answer, `Incomplete pattern in ${p.id}`);
      totalPatterns++;
    }
    for (const q of p.questions) {
      assert.ok(q.q && q.explain, `Incomplete question in ${p.id}`);
      if (q.type === 'tfng') assert.ok(['TRUE', 'FALSE', 'NOT GIVEN'].includes(q.answer));
      else if (q.type === 'mcq') assert.ok(q.options.length >= 4 && Number.isInteger(q.answer));
      else if (q.type === 'fill') assert.ok(typeof q.answer === 'string' && q.answer.length > 0);
      else assert.fail(`Unknown question type ${q.type} in ${p.id}`);
      totalQs++;
    }
    // Check quiz builder works on every passage
    const qz = buildVocabQuiz(p, 10);
    assert.equal(qz.length, 10, `${p.id} quiz length`);
    for (const it of qz) assert.ok(it.opts.length === 4 && it.answer >= 0 && it.answer < 4);
  }
}
assert.equal(totalPassages, 12);
assert.ok(totalVocab >= 400);
assert.equal(totalPatterns, 48);
assert.equal(totalQs, 72);

// 2. Test pure Boost helpers (highlighting & XSS safety & grading)
const hl = highlightBoostText('Cork is a <b>remarkable</b> material that insulates buildings.', [
  { word: 'remarkable', vi: 'đáng chú ý', boost: 'outstanding' },
  { word: 'insulate', vi: 'cách nhiệt', boost: 'protect' },
]);
assert.ok(hl.includes('<mark class="bc-w" data-bi="0">remarkable</mark>'), 'Highlights exact Boost term');
assert.ok(hl.includes('<mark class="bc-w" data-bi="1">insulates</mark>'), 'Highlights inflected Boost term');
assert.ok(!hl.includes('<b>') && hl.includes('&lt;') && hl.includes('&gt;'), 'Escapes HTML safely');
assert.ok(hl.includes('<span class="tw" data-w="Cork">Cork</span>'), 'Wraps non-Boost words for fallback lookup');

assert.equal(gradeReadingAnswer({ type: 'tfng', answer: 'TRUE' }, 'true'), true);
assert.equal(gradeReadingAnswer({ type: 'mcq', answer: 2 }, '2'), true);
assert.equal(gradeReadingAnswer({ type: 'fill', answer: 'desertification', accept: ['desertification'] }, 'the desertification '), true);
assert.equal(gradeReadingAnswer({ type: 'fill', answer: 'boiled' }, ''), false);

// 3. Validate Part B1 Writing Task 1 additions & chartSVG table support
const wb = readJson('data/writing/build.json');
const consumer = wb.task1.find((x) => x.id === 'wb1-consumer-2010');
const health = wb.task1.find((x) => x.id === 'wb1-health-2002');
assert.ok(consumer && health, 'Missing DOCX Task 1 entries in build.json');
assert.equal(consumer.chart.kind, 'bar');
assert.equal(consumer.chart.series.find((s) => s.name === 'UK').values[3], 190, 'UK Perfume chart should be 190k');
assert.ok(consumer.model.join(' ').includes('just under £200,000'), 'UK Perfume typo should be corrected');
assert.ok(consumer.vocab.length >= 8 && consumer.patterns.length >= 4);
assert.equal(health.chart.kind, 'table');
assert.equal(health.chart.rows.length, 5);
assert.ok(health.vocab.length >= 8 && health.patterns.length >= 4);

const tblHtml = chartSVG(health.chart);
assert.ok(tblHtml.includes('<table class="t1-tbl">') && tblHtml.includes('11.4%'), 'chartSVG renders table');
const barHtml = chartSVG(consumer.chart);
assert.ok(barHtml.includes('<svg') && barHtml.includes('460'), 'chartSVG renders large bar values');

const daily = readJson('data/writing/daily.json');
assert.ok(daily.days.some((d) => d.day === 15), 'Missing Day 15');
assert.ok(daily.days.some((d) => d.day === 16), 'Missing Day 16');

console.log(`BOOST_CAM12_UNIT_PASS: ${totalPassages} units, ${totalVocab} vocab, ${totalPatterns} patterns, ${totalQs} questions, Task 1 DOCX x2 + table SVG OK`);
