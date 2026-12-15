// Kiểm tra dữ liệu Lộ trình Viết từng bậc (Task 1: 15 chặng · 7 dạng biểu đồ; Task 2: 9 chặng · 5 dạng đề).
// Chạy: node tests/write-path.mjs
import { readFileSync } from 'node:fs';

const norm = (s) => String(s ?? '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
// Bản sao logic checkWrite (js/write-t1path.js) để chạy không cần trình duyệt
function checkWrite(text, Q, { past = true } = {}) {
  const t = String(text || '').trim();
  const nt = ` ${norm(t)} `;
  const miss = (Q.need || []).filter((k) => !nt.includes(` ${norm(k)} `));
  const tips = [];
  if (Q.noNum && /\d/.test(t)) tips.push('num');
  if (!/^[A-Z]/.test(t)) tips.push('cap');
  if (!/[.!]$/.test(t)) tips.push('dot');
  if (past && !Q.present && /\b(is|are)\b/i.test(t) && !/\bwas\b|\bwere\b|accounted|rose|fell|went|ranked|came|made/i.test(t)) tips.push('tense');
  return { ok: !miss.length && !tips.length, miss, tips };
}

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('  ❌', m); } };
const load = (f) => JSON.parse(readFileSync(new URL(`../data/writing/${f}`, import.meta.url), 'utf8'));
const TYPES = { 'task1-path.json': ['bar', 'line', 'pie', 'table', 'process', 'map', 'mixed'], 'task2-path.json': ['prompt'] };

for (const [f, types] of Object.entries(TYPES)) {
  const d = load(f);
  console.log(`▶ ${f}: ${d.steps.length} chặng, ${d.steps.reduce((t, s) => t + s.qs.length, 0)} câu`);
  const kinds = new Set(Object.values(d.charts).map((c) => c.type));
  for (const t of types) ok(kinds.has(t), `${f} thiếu kiểu ${t}`);
  const inTiers = d.tiers.flatMap((t) => t.steps).sort((a, b) => a - b);
  ok(JSON.stringify(inTiers) === JSON.stringify(d.steps.map((_, i) => i)), `${f}: tiers phải phủ đủ mọi chặng đúng 1 lần`);
  const fids = new Set(d.frames.flatMap((g) => g.items.map((x) => x[0])));
  d.steps.forEach((s, i) => {
    ok(s.t && s.em && s.learn?.length && s.qs?.length >= 6, `${f} chặng ${i + 1} thiếu trường`);
    (s.frames || []).forEach((id) => ok(fids.has(id), `${f} chặng ${i + 1}: khung ${id} không có trong sổ tay`));
    ok(s.qs[s.qs.length - 1].k === 'write', `${f} chặng ${i + 1}: câu cuối phải là Tự viết`);
    s.qs.forEach((q, j) => {
      const at = `${f} c${i + 1} câu ${j + 1}`;
      if (q.c) ok(d.charts[q.c], `${at}: không có biểu đồ/đề ${q.c}`);
      if (q.k === 'build') ok(Array.isArray(q.p) && q.p.length >= 3 && new Set(q.p).size === q.p.length, `${at}: mảnh ráp câu phải ≥3 và không trùng`);
      else if (q.k === 'write') {
        const r = checkWrite(q.model, q, { past: !!d.past });
        ok(r.ok, `${at}: câu mẫu không qua chấm (${[...r.miss, ...r.tips].join(', ')})`);
        ok(!checkWrite('', q).ok, `${at}: câu trống không được qua`);
      } else {
        ok(Array.isArray(q.o) && q.o.length >= 2 && q.a >= 0 && q.a < q.o.length && new Set(q.o).size === q.o.length, `${at}: đáp án lỗi`);
        ok(!/<[a-z]/i.test(q.q), `${at}: câu hỏi bị esc() nên không được chứa thẻ HTML`);
      }
    });
  });
}
// Tiến độ cũ không đổi: 9 chặng đầu Task 1 giữ nguyên tên (meta writeT1Path lưu theo số thứ tự)
const t1 = load('task1-path.json');
ok(t1.steps[0].t === 'was, were, the' && t1.steps[8].t === 'Trùm cuối: sửa câu gượng', 'Task 1: 9 chặng cũ phải giữ đúng vị trí');
ok(t1.past === true && !load('task2-path.json').past, 'Task 1 nhắc thì quá khứ, Task 2 thì không');

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
ok(sw.includes("'./data/writing/task2-path.json'"), 'sw.js phải có task2-path.json trong ASSETS');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
ok(app.includes("tabKey === 't2path'") && app.includes("['t2path', "), 'app.js phải có tab t2path');
console.log(fail ? `\n${fail} lỗi` : '\n✅ write-path: tất cả kiểm tra đạt');
process.exit(fail ? 1 : 0);
