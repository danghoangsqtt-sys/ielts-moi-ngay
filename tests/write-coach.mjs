// Kiểm thử đơn vị & toàn vẹn dữ liệu cho Phase 43 (v3.28.0 · Trung tâm Luyện Viết Chuyên Sâu 7.0+):
// 1. Bộ Soi & Chữa lỗi từng câu (js/write-doctor.js): chính tả, từ loại, ngữ pháp, comma splice, văn nói, Task 1
// 2. Tích hợp sentenceDoctorHTML vào qualityReportHTML (js/write-check.js)
// 3. Toàn vẹn data/writing/coach.json (7 dạng T1 · 12 chủ đề T2 · 24 Dịch Việt→Anh · 16 Nâng Band 5→7.0+ · 12 đề phòng thi)
// 4. Đồng bộ phiên bản v3.28.0 / ielts-v203 & khai báo sw.js ASSETS
import fs from 'node:fs';
import assert from 'node:assert/strict';

globalThis.window = globalThis.window || {};
globalThis.document = globalThis.document || { createElement: () => ({}) };

const { diagnoseWritingText, sentenceDoctorHTML } = await import('../js/write-doctor.js');
const { qualityReportHTML } = await import('../js/write-check.js');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };

test('1. diagnoseWritingText bắt chuẩn lỗi Chính tả, Từ loại (POS), Ngữ pháp, Comma splice & Văn nói', () => {
  const sample = "Nowadays, more and more peoples live in big cities, however, this cause enviroment problems and make people stress. Although public transport is very good, but a lot of people still can to use private cars becuase it is more easier. There is many reasons why goverment don't solve this big problem.";
  const d = diagnoseWritingText(sample, { task: 'Task 2' });
  assert.ok(d.summary.byCategory.spelling >= 4, `Phải bắt ≥4 lỗi chính tả (bắt được ${d.summary.byCategory.spelling})`);
  assert.ok(d.summary.byCategory.pos >= 3, `Phải bắt ≥3 lỗi từ loại (bắt được ${d.summary.byCategory.pos})`);
  assert.ok(d.summary.byCategory.grammar >= 2, `Phải bắt ≥2 lỗi ngữ pháp (bắt được ${d.summary.byCategory.grammar})`);
  assert.ok(d.summary.byCategory.structure >= 1, 'Phải bắt lỗi comma splice');
  assert.ok(d.summary.byCategory.lexical >= 4, `Phải bắt ≥4 từ/cụm văn nói Band 5.0 (bắt được ${d.summary.byCategory.lexical})`);
  assert.equal(d.summary.flaggedSentences, 3);
});

test('2. diagnoseWritingText bắt lỗi đặc thù Task 1 (percent/percentage, go up/down, ý kiến cá nhân)', () => {
  const t1 = 'The chart shows a high percent of residents used buses. It went up sharply, and I think governments should invest more.';
  const d = diagnoseWritingText(t1, { task: 'Task 1' });
  const codes = new Set(d.summary.topCodes.map((x) => x.code));
  assert.ok(codes.has('pos_percent_usage'), 'Phải bắt lỗi "high percent" → percentage');
  assert.ok(codes.has('t1_informal_trend'), 'Phải bắt lỗi "went up" trong Task 1');
  assert.ok(codes.has('t1_personal_opinion'), 'Phải bắt chèn ý kiến cá nhân vào Task 1');

  const cleanGram = 'Overall, solar electricity generation rose steadily from May to June, while the number of students has risen. Some people, however, argue that there is a lot of pollution around the constructor site.';
  const dcg = diagnoseWritingText(cleanGram, { task: 'Task 1' });
  assert.equal(dcg.summary.byCategory.grammar + dcg.summary.byCategory.spelling + dcg.summary.byCategory.pos + dcg.summary.byCategory.structure, 0,
    `Không được báo lỗi giả Ngữ pháp/Chính tả/Từ loại/Cấu trúc (bắt: ${JSON.stringify(dcg.summary.topCodes)})`);
  const cleanB75 = 'Overall, solar electricity generation rose steadily from May to June, whereas coal consumption declined markedly. One of the main problems is that there are a wide range of competing priorities, and there is 50% more water available.';
  const dc = diagnoseWritingText(cleanB75, { task: 'Task 1' });
  assert.equal(dc.summary.totalIssues, 0, `Câu chuẩn Band 7.5 không được báo lỗi (bắt: ${JSON.stringify(dc.summary.topCodes)})`);
});

test('3. sentenceDoctorHTML an toàn XSS & tích hợp trực tiếp vào qualityReportHTML', () => {
  const xss = '<img src=x onerror=alert(1)> The goverment can to improve enviroment problems, however, peoples disagree.';
  const docHtml = sentenceDoctorHTML(xss, { task: 'Task 2' });
  assert.ok(!docHtml.includes('<img src=x'), 'XSS phải bị thoát HTML');
  assert.ok(docHtml.includes('wd-mark'), 'Phải có highlight lỗi từng câu .wd-mark');

  const fullReport = qualityReportHTML(xss + ' This essay will examine the key causes and propose viable solutions for sustainable urban growth.', { task: 'Task 2', minWords: 20 });
  assert.ok(fullReport.includes('Soi &amp; Chữa lỗi từng câu'), 'qualityReportHTML phải tích hợp sẵn Bộ Soi từng câu');
});

test('4. data/writing/coach.json đủ 7 dạng T1, 12 chủ đề T2, 24 Dịch Việt→Anh, 16 Nâng 5→7.0+, 12 đề thi', () => {
  const c = readJson('./data/writing/coach.json');
  assert.equal(c.task1Playbook.length, 7);
  assert.equal(c.task2Ideas.length, 12);
  assert.equal(c.viEnDrills.length, 24);
  assert.equal(c.upgradeDrills.length, 16);
  assert.equal(c.examPrompts.length, 12);

  assert.equal(c.viEnDrills.filter((x) => x.task === 'Task 1').length, 12);
  assert.equal(c.viEnDrills.filter((x) => x.task === 'Task 2').length, 12);
  assert.equal(c.upgradeDrills.filter((x) => x.task === 'Task 1').length, 8);
  assert.equal(c.upgradeDrills.filter((x) => x.task === 'Task 2').length, 8);
  assert.equal(c.examPrompts.filter((x) => x.task === 'Task 1').length, 6);
  assert.equal(c.examPrompts.filter((x) => x.task === 'Task 2').length, 6);

  for (const t of c.task2Ideas) {
    assert.ok(t.angles.length >= 2 && t.vocab.length >= 6, `Thiếu ý/từ vựng ở chủ đề ${t.id}`);
    for (const v of t.vocab) assert.ok(['N', 'V', 'Adj', 'Adv'].includes(v.pos), `Từ loại không hợp lệ ở ${t.id}: ${v.pos}`);
  }
});

test('5. sw.js & version đồng bộ (package.json === APP_VERSION) và khai báo đủ 3 asset mới', () => {
  const pkg = readJson('./package.json');
  const sw = fs.readFileSync('./sw.js', 'utf8');
  const bal = fs.readFileSync('./js/balance.js', 'utf8');
  assert.ok(bal.includes(`APP_VERSION = '${pkg.version}'`), `APP_VERSION lệch package.json (${pkg.version})`);
  assert.ok(/const VERSION = 'ielts-v[2-9]\d{2,}'/.test(sw), 'sw.js VERSION phải >= ielts-v200');
  for (const a of ['./js/write-doctor.js', './js/write-coach.js', './data/writing/coach.json']) {
    assert.ok(sw.includes(a), `sw.js thiếu asset: ${a}`);
  }
});

console.log(`\nWRITE_COACH_PASS: ${passed}/5 kiểm thử đạt!`);
