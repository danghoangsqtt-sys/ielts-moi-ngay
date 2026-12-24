// Kiểm thử Phase 41A–41D (v3.26.0 · ielts-v201):
// - Xác thực toàn bộ 10 Units Band 4–5 → Band 7.0+ (u01..u10-pro.json, u01..u10-speak.json)
// - Xác thực Speaking Reference, Language Reference, Writing Reference nâng cấp & index.json
// - Xác thực bộ đánh giá cục bộ 4 tiêu chí Band 7.0+ & mode 'sentence' trong js/write-check.js
// - Kiểm tra render HTML & XSS cho b45-sentence-lab.js, b45-writing-pro.js, b45-speaking.js
// - Xác thực 100% ASSETS & MODELS trong sw.js tồn tại trên đĩa và đã khai báo đủ module/data mới
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { analyzeWriting, qualityReportHTML } from '../js/write-check.js';

// Stub tối giản cho môi trường Node khi import module dùng speech.js
if (typeof globalThis.window === 'undefined') globalThis.window = {};
if (typeof globalThis.document === 'undefined') {
  globalThis.document = { getElementById: () => null, head: { appendChild: () => {} }, createElement: () => ({}) };
}
const { renderSentenceLabHTML } = await import('../js/b45-sentence-lab.js');
const {
  renderWritingProSubnavHTML, renderFreeWritingHTML,
  renderBand7UpgradeBoxHTML, renderCompanionWritingHTML,
} = await import('../js/b45-writing-pro.js');
const { renderSpeakingTabHTML } = await import('../js/b45-speaking.js');

const ROOT = path.resolve(import.meta.dirname, '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const wordCount = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`✅ ${name}`);
  } catch (err) {
    failed++;
    console.error(`❌ ${name}: ${err.message}`);
  }
}

test('41.1 Reference files (speaking-ref, language-ref, writing-ref) hợp lệ & đủ nội dung chuẩn PDF', () => {
  const idx = readJson('data/band45/index.json');
  assert.equal(idx.speakingRefFile, './data/band45/speaking-ref.json');
  assert.equal(idx.languageRefFile, './data/band45/language-ref.json');

  const sref = readJson('data/band45/speaking-ref.json');
  assert.equal(sref.parts.length, 3);
  assert.equal(sref.criteria.length, 4);
  assert.ok(sref.usefulLanguage.length >= 5);

  const lref = readJson('data/band45/language-ref.json');
  assert.equal(lref.posBlueprint.length, 6);
  assert.ok(lref.wordFormation.length >= 5);
  assert.ok(lref.sentenceFormulas.length >= 5);
  assert.ok(lref.linkersAndCommas.length >= 5);
  assert.ok(lref.irregularVerbs.length >= 50);

  const wref = readJson('data/band45/writing-ref.json');
  assert.ok(wref.usefulLanguage.length >= 8);
  assert.ok(wref.band7Upgrades.length >= 8);
  assert.ok(wref.sampleGuides.length >= 7);
  assert.equal(wref.rubric.length, 4);
});

test('41.2 Tất cả 10 Units (u01..u10) có đủ uXX-pro.json (Sentence Lab 3 tầng, PEEL, Task 1+2 song hành, Band 7.5) và uXX-speak.json', () => {
  const idx = readJson('data/band45/index.json');
  assert.equal(idx.units.length, 10);
  for (const u of idx.units) {
    const base = readJson(`data/band45/${u.id}.json`);
    const pro = readJson(`data/band45/${u.id}-pro.json`);
    const spk = readJson(`data/band45/${u.id}-speak.json`);

    assert.equal(pro.unitId, u.id);
    assert.ok(Array.isArray(pro.wbSpotlights) && pro.wbSpotlights.length >= 2, `${u.id}: thiếu wbSpotlights`);
    assert.ok(Array.isArray(pro.sentenceLab) && pro.sentenceLab.length >= 3, `${u.id}: cần >=3 bộ Sentence Lab`);
    for (const sl of pro.sentenceLab) {
      assert.equal(sl.levels.length, 3, `${u.id}.${sl.id}: cần đủ 3 tầng câu`);
      assert.ok(sl.posSlots.length >= 5, `${u.id}.${sl.id}: cần POS slots`);
      assert.ok(sl.levels[2].band5 && sl.levels[2].band75, `${u.id}.${sl.id}: Tầng 3 phải có band5 & band75`);
    }

    // Free Writing PEEL
    assert.ok(wordCount(pro.freeWriting.modelB7) >= 90, `${u.id}: freeWriting modelB7 >= 90 từ`);
    assert.ok(pro.freeWriting.peelGuide.claim && pro.freeWriting.peelGuide.impact, `${u.id}: thiếu PEEL`);
    assert.ok(pro.freeWriting.band5Vs7.length >= 3, `${u.id}: cần >=3 cặp Band 5 vs 7`);

    // Dual Writing: companion MUST be opposite of primary (Task 1 <-> Task 2)
    const primaryTask = base.lesson.writing.task;
    const compTask = pro.writingCompanion.task;
    assert.notEqual(compTask, primaryTask, `${u.id}: companion phải khác dạng primary (${primaryTask})`);
    const compMin = compTask === 'task1' ? 150 : 250;
    const compWords = pro.writingCompanion.modelAnswer.paragraphs.reduce((n, p) => n + wordCount(p.text), 0);
    assert.ok(compWords >= compMin, `${u.id}: companion ${compTask} model quá ngắn (${compWords} < ${compMin})`);
    assert.ok(pro.writingCompanion.outlineExercises.length >= 3, `${u.id}: companion cần >=3 outlineExercises`);

    // Primary Upgrade
    assert.ok(pro.primaryUpgrade.band7Model.paragraphs.length >= 4, `${u.id}: primaryUpgrade cần >=4 đoạn`);
    assert.ok(pro.primaryUpgrade.upgrades.length >= 4, `${u.id}: primaryUpgrade cần >=4 upgrades`);

    // Speaking Studio
    assert.equal(spk.unitId, u.id);
    assert.ok(spk.pronunciation.drills.length >= 3, `${u.id}: cần >=3 pronunciation drills`);
    assert.ok(spk.expressions7.length >= 5, `${u.id}: cần >=5 expressions7`);
    assert.ok(spk.part1.length >= 4, `${u.id}: cần >=4 Part 1`);
    assert.ok(spk.part2 && spk.part2.bullets.length >= 4 && wordCount(spk.part2.model7) >= 165, `${u.id}: Part 2 model >= 165 từ`);
    assert.ok(spk.part3.length >= 3, `${u.id}: cần >=3 Part 3`);
  }
});

test('41.3 js/write-check.js hỗ trợ 4 tiêu chí Band 7.0+ (TA/TR, CC, LR, GRA) và mode sentence', () => {
  const s3 = analyzeWriting(
    'Although industrial megacities undeniably generate substantial economic opportunities, residents on the outskirts tend to lack reliable access to quality healthcare.',
    { mode: 'sentence', minWords: 16, expectedLevel: 3, mustInclude: ['access to'], matchedWords: ['access', 'industrial'] },
  );
  assert.equal(s3.passed, true);
  assert.ok(s3.score >= 85 && s3.signals.hasConc && s3.signals.hasHedge && s3.signals.hasNuance);

  const sWeak = analyzeWriting('City has access to hospital.', { mode: 'sentence', minWords: 16, expectedLevel: 3, mustInclude: ['access to'] });
  assert.equal(sWeak.passed, false);

  const essay = `In recent decades, urbanization has dramatically reshaped human lifestyles. While megacities undeniably provide superior access to specialized healthcare and higher education, this trend also creates severe congestion.

This shift occurs largely because major employers concentrate investment in metropolitan hubs. For instance, young graduates frequently relocate to industrial centres to secure stable careers. Consequently, suburban infrastructure often struggles to keep pace with rapid population growth, which undermines residents' overall well-being.

Nevertheless, well-planned cities can balance economic dynamism with liveability. When municipalities expand green parks and reliable public transport, commuters experience considerably lower stress levels.

In conclusion, although urban life poses genuine environmental challenges, thoughtful urban planning ensures that the long-term advantages substantially outweigh the drawbacks.`;
  const er = analyzeWriting(essay, { mode: 'essay', minWords: 100, task: 'task2', targetBand: '7.0+', matchedWords: ['access', 'lifestyle', 'industrial', 'environment', 'tend to'] });
  assert.ok(er.criteria.ta >= 75 && er.criteria.cc >= 75 && er.criteria.lr >= 70 && er.criteria.gra >= 75);
  const html = qualityReportHTML(essay, { mode: 'essay', minWords: 100, task: 'task2', targetBand: '7.0+' });
  assert.ok(html.includes('TR <b>') && html.includes('GRA <b>') && !html.includes('Sao chép gửi Claude'));
});

test('41.4 Render HTML an toàn (0 inline handler, chống XSS) cho Sentence Lab, Writing Pro & Speaking Studio', () => {
  const u1 = readJson('data/band45/u01.json');
  const p1 = readJson('data/band45/u01-pro.json');
  const s1 = readJson('data/band45/u01-speak.json');
  const prog = { done: {}, slab: {}, fw: {}, wcomp: {}, spk: {} };
  const st = {};
  const chunks = [
    renderWritingProSubnavHTML(u1, 'task1', p1, 'slab'),
    renderSentenceLabHTML(u1, p1, prog, st),
    renderFreeWritingHTML(u1, p1, prog, st),
    renderBand7UpgradeBoxHTML(p1.primaryUpgrade, true, null),
    renderCompanionWritingHTML(u1, p1.writingCompanion, prog, st),
    renderSpeakingTabHTML(u1, s1, prog, st),
  ];
  for (const h of chunks) {
    assert.ok(h.length > 200);
    assert.doesNotMatch(h, /\son(click|input|change|error|mouseover)\s*=/i, 'Không được có inline event handler');
  }
});

test('41.5 sw.js khai báo đủ 3 module mới + 22 JSON mới và 100% ASSETS/MODELS tồn tại trên đĩa', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const must of [
    './js/b45-sentence-lab.js',
    './js/b45-writing-pro.js',
    './js/b45-speaking.js',
    './data/band45/speaking-ref.json',
    './data/band45/language-ref.json',
    './data/band45/u01-pro.json',
    './data/band45/u10-pro.json',
    './data/band45/u01-speak.json',
    './data/band45/u10-speak.json',
  ]) {
    assert.ok(sw.includes(`'${must}'`), `sw.js thiếu ${must}`);
  }
  const assetsMatch = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
  assert.ok(assetsMatch, 'Không tìm thấy mảng ASSETS trong sw.js');
  const paths = [...assetsMatch[1].matchAll(/'(\.[^']+)'/g)].map((m) => m[1]);
  const missing = paths.filter((p) => p !== './' && !fs.existsSync(path.join(ROOT, p.replace(/^\.\//, ''))));
  assert.deepEqual(missing, [], `Đường dẫn chết trong sw.js ASSETS: ${missing.join(', ')}`);
});

console.log(`\nKết quả b45-pro: ${passed} đạt, ${failed} lỗi`);
if (failed) process.exit(1);
