// Kiem thu logic & du lieu cho Writing Task 1 DOCX x2 + Boost CAM 12 toan van (v3.24.0).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chartSVG } from '../js/chart.js';
// speech.js probes `'speechSynthesis' in window` at module load in browser.
globalThis.window ??= {};
const { highlightBoostText, buildVocabQuiz, gradeReadingAnswer, parseSection } = await import('../js/boost-cam12.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

// 1. Validate Boost CAM 12 index & 4 full-text test files
const idx = readJson('data/boost-cam12/index.json');
assert.equal(idx.tests.length, 4, 'Expected 4 tests in Boost CAM 12');
assert.ok(idx.book.guide && idx.book.guide.reasons.length === 3 && idx.book.guide.legend.length === 2, 'Expected front-matter guide');

const badOcr = /(sealed then|putting down deep root\b|topquality|corkstrippers|construction trade, Corkboard|archtophilist|\bA massing\b|surely to much|founders motto|\bend;hence\b|\bshortterm\b|community- based|copipunity|\bIndentify\b|\(i\.,|\bcan grew\b|of lack thereof|repealing the precise|\bCsharp\b|\bMe wants\b|\bmodem\b|factory- owner|Owens- Illinois|tassel led|9th- century|retain them Some|has,left|knock-on t\b|\bnonexecutive\b|short¬|\uFFFD|\b1,8 metres\b|\b4,5 kilograms\b)/i;
const badGloss = /(wash in boiling|raise or rear|nuôi nấng|payment for loss|boring, uninteresting|distinguish, give honour|unrelated, inappropriate|simplify, take a broad view)/i;

let totalPassages = 0, totalVocab = 0, totalPatterns = 0, totalQs = 0;

for (const tMeta of idx.tests) {
  const t = readJson(tMeta.file.replace(/^\.\//, ''));
  assert.equal(t.passages.length, 3, `${tMeta.file} should have 3 passages`);
  for (const p of t.passages) {
    totalPassages++;
    assert.ok(p.vocab.length >= 30, `${p.id} needs >=30 vocab`);
    assert.ok(Array.isArray(p.awl) && p.awl.length >= 10, `${p.id} needs >=10 AWL words`);
    assert.ok(p.paragraphs.length >= 6, `${p.id} needs full-text paragraphs (>=6)`);
    assert.ok(p.patterns.length === 4, `${p.id} needs 4 patterns`);
    assert.ok(p.questions.length === 10, `${p.id} needs 10 Reading questions`);

    const plain = p.paragraphs.map((s) => parseSection(s).text).join(' ');
    assert.ok(plain.length >= 3000, `${p.id} full text too short (${plain.length} chars)`);
    assert.ok(!badOcr.test(plain), `${p.id} contains PDF OCR typo: ${plain.match(badOcr)?.[0]}`);
    assert.ok(!badOcr.test(p.title), `${p.id} title contains OCR typo`);

    // 100% Boost vocab match check across title + subtitle + full passage text
    const matchTarget = `${p.title} ${p.subtitle || ''} ${plain}`;
    const fullHl = highlightBoostText(matchTarget, p.vocab, p.awl);
    const missing = [];
    for (let i = 0; i < p.vocab.length; i++) {
      const v = p.vocab[i];
      assert.ok(v.word && v.vi && v.boost, `Incomplete vocab in ${p.id}: ${v.word}`);
      assert.ok(!badOcr.test(v.word) && !badOcr.test(v.boost), `OCR typo in ${p.id} vocab: ${v.word}`);
      assert.ok(!badGloss.test(v.boost) && !badGloss.test(v.vi), `Context gloss error in ${p.id} vocab: ${v.word}`);
      if (v.word.toLowerCase() === 'profit') assert.ok(!/revenue/i.test(v.boost), `${p.id} profit must not equate to revenue`);
      if (!fullHl.includes(`data-bi="${i}"`)) missing.push(v.word);
      totalVocab++;
    }
    assert.equal(missing.length, 0, `${p.id} vocab not highlighted in passage: ${missing.join(', ')}`);

    if (p.id === 't2p3') assert.ok(p.vocab.some((v) => v.word.toLowerCase() === 'brain stem'), 't2p3 must include brain stem');
    for (const pt of p.patterns) {
      assert.ok(pt.formula && pt.example && pt.vi && pt.blank && pt.answer, `Incomplete pattern in ${p.id}`);
      totalPatterns++;
    }
    for (const q of p.questions) {
      assert.ok(q.q && q.explain, `Incomplete question in ${p.id}`);
      if (q.type === 'tfng') assert.ok(['TRUE', 'FALSE', 'NOT GIVEN'].includes(q.answer), `Bad TFNG answer in ${p.id}`);
      else if (q.type === 'mcq') assert.ok(q.options.length >= 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `Bad MCQ in ${p.id}`);
      else if (q.type === 'fill') assert.ok(typeof q.answer === 'string' && q.answer.length > 0, `Bad Fill in ${p.id}`);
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
assert.equal(totalVocab, 450);
assert.equal(totalPatterns, 48);
assert.equal(totalQs, 120);

// 2. Test two-layer highlighter (Boost + AWL red underline + phrasal/irregular verbs + XSS safety)
const hl = highlightBoostText(
  'Cork resulted in <b>remarkable</b> benefits, brought up cargo, carried out tests, picked over data, fled invaders, came across ruins, and meets requirements.',
  [
    { word: 'result in', vi: 'gây ra', boost: 'cause' },
    { word: 'remarkable', vi: 'đáng chú ý', boost: 'outstanding' },
    { word: 'bring up', vi: 'vận chuyển lên', boost: 'transport upward' },
    { word: 'carry out', vi: 'tiến hành', boost: 'conduct' },
    { word: 'pick over', vi: 'mổ xẻ', boost: 'examine closely' },
    { word: 'flee', vi: 'chạy trốn', boost: 'escape' },
    { word: 'come across', vi: 'tình cờ thấy', boost: 'find' },
  ],
  ['benefits', 'requirements']
);
assert.ok(hl.includes('<mark class="bc-w" data-bi="0">resulted in</mark>'), 'Highlights phrasal verb resulted in');
assert.ok(hl.includes('<mark class="bc-w" data-bi="1">remarkable</mark>'), 'Highlights exact Boost term');
assert.ok(hl.includes('<mark class="bc-w" data-bi="2">brought up</mark>'), 'Highlights irregular phrasal verb brought up');
assert.ok(hl.includes('<mark class="bc-w" data-bi="3">carried out</mark>'), 'Highlights phrasal verb carried out');
assert.ok(hl.includes('<mark class="bc-w" data-bi="4">picked over</mark>'), 'Highlights phrasal verb picked over');
assert.ok(hl.includes('<mark class="bc-w" data-bi="5">fled</mark>'), 'Highlights irregular verb fled');
assert.ok(hl.includes('<mark class="bc-w" data-bi="6">came across</mark>'), 'Highlights irregular phrasal verb came across');
assert.ok(hl.includes('<u class="bc-awl tw" data-w="benefits">benefits</u>'), 'Red-underlines AWL word benefits');
assert.ok(hl.includes('<u class="bc-awl tw" data-w="requirements">requirements</u>'), 'Red-underlines AWL word requirements');
assert.ok(!hl.includes('<b>') && hl.includes('&lt;') && hl.includes('&gt;'), 'Escapes HTML safely');

const hlNoAwl = highlightBoostText('Cork meets requirements.', [], ['requirements'], { showAwl: false });
assert.ok(!hlNoAwl.includes('bc-awl'), 'Respects showAwl: false');

assert.deepEqual(parseSection('[A] Hello world'), { sec: 'A', text: 'Hello world' });
assert.deepEqual(parseSection('Plain paragraph'), { sec: '', text: 'Plain paragraph' });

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

console.log(`BOOST_CAM12_UNIT_PASS: ${totalPassages} full passages, ${totalVocab}/450 vocab highlighted, ${totalPatterns} patterns, ${totalQs} questions, Task 1 DOCX x2 + table SVG OK`);
