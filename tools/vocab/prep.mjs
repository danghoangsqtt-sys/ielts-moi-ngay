// Gộp danh sách từ CEFR-J 1.5 (A1–B2) + Octanove C1/C2 1.0 thành các lô ~400 từ để soạn nội dung.
// Chạy: node tools/vocab/prep.mjs  → tools/vocab/batches/NN-LV.txt (mỗi dòng: từ<TAB>từ loại)
import fs from 'node:fs';
const dir = new URL('.', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const rd = (f) => fs.readFileSync(dir + 'raw/' + f, 'utf8').trim().split(/\r?\n/).slice(1).map((l) => {
  const m = [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((x) => x[2] ?? x[1]);
  return { w: m[0].split('/')[0].trim(), pos: m[1].trim(), lv: m[2].trim() };
});
const SHORT = { noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv', preposition: 'prep', conjunction: 'conj', determiner: 'det', pronoun: 'pron', interjection: 'int', number: 'num', 'modal verb': 'modal' };
const ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const by = new Map();
for (const x of [...rd('cefrj-1.5.csv'), ...rd('octanove-c1c2-1.0.csv')]) {
  if (!x.w || !ORDER.includes(x.lv)) continue;
  const k = x.w.toLowerCase(); const e = by.get(k) || { w: x.w, pos: new Set(), lv: x.lv };
  e.pos.add(SHORT[x.pos] || x.pos); if (ORDER.indexOf(x.lv) < ORDER.indexOf(e.lv)) e.lv = x.lv; by.set(k, e);
}
const list = [...by.values()].sort((a, b) => ORDER.indexOf(a.lv) - ORDER.indexOf(b.lv) || a.w.localeCompare(b.w));
for (const f of fs.readdirSync(dir + 'batches')) fs.unlinkSync(dir + 'batches/' + f);
let n = 0;
for (const lv of ORDER) {
  const ws = list.filter((x) => x.lv === lv); const k = Math.ceil(ws.length / 400); const size = Math.ceil(ws.length / k);
  for (let i = 0; i < k; i++) {
    n++; fs.writeFileSync(`${dir}batches/${String(n).padStart(2, '0')}-${lv}.txt`, ws.slice(i * size, (i + 1) * size).map((x) => `${x.w}\t${[...x.pos].join(', ')}`).join('\n') + '\n');
  }
}
console.log(`${list.length} từ → ${n} lô`);
