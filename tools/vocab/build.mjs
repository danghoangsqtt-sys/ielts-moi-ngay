// Kiểm tra tools/vocab/gen/*.tsv theo từng lô trong tools/vocab/batches, rồi ghi data/vocab/*.json.
// Chạy: node tools/vocab/build.mjs   (thêm --partial để vẫn ghi khi còn lô thiếu)
// Mỗi mục trong tệp JSON: [từ, từ loại, IPA, nghĩa, ví dụ, nghĩa ví dụ, hình, collocation|null]
// collocation: [cụm, nghĩa, ví dụ]
import fs from 'node:fs';
const root = new URL('../../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const T = root + 'tools/vocab/'; const OUT = root + 'data/vocab/';
const partial = process.argv.includes('--partial');
const ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const CHUNK = 250; const errs = []; const missing = {}; const byLv = Object.fromEntries(ORDER.map((l) => [l, []]));
const genFiles = fs.readdirSync(T + 'gen').filter((f) => f.endsWith('.tsv')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
for (const bf of fs.readdirSync(T + 'batches').sort()) {
  const id = bf.replace('.txt', ''); const lv = id.split('-')[1];
  const want = fs.readFileSync(T + 'batches/' + bf, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')[0]);
  const got = new Map();
  for (const gf of genFiles.filter((f) => f.startsWith(id + '-'))) {
    fs.readFileSync(T + 'gen/' + gf, 'utf8').replace(/^﻿/, '').split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return;
      const c = line.split('\t').map((x) => x.trim());
      const where = `${gf}:${i + 1}`; if (c.length === 7) c.push(''); // cột collocation trống có thể mất tab cuối
      if (c.length !== 8) return errs.push(`${where} có ${c.length} cột`);
      const [w, pos, ipa, vi, ex, exvi, img, col] = c;
      if (!w || !vi || !ex || !exvi) return errs.push(`${where} thiếu nghĩa hoặc ví dụ`);
      if (ipa && !/^\/.+\/$/.test(ipa)) errs.push(`${where} IPA sai dạng: ${ipa}`);
      let colloc = null;
      if (col) { const p = col.split('|').map((x) => x.trim()); if (p.length !== 3 || p.some((x) => !x)) errs.push(`${where} collocation sai dạng`); else colloc = p; }
      got.set(w.toLowerCase(), [w, pos, ipa, vi, ex, exvi, img || '📝', colloc]);
    });
  }
  const miss = want.filter((w) => !got.has(w.toLowerCase()));
  if (miss.length) missing[id] = miss;
  for (const w of want) if (got.has(w.toLowerCase())) byLv[lv].push(got.get(w.toLowerCase()));
}
const nMiss = Object.values(missing).reduce((n, m) => n + m.length, 0);
console.log(`Lỗi định dạng: ${errs.length}${errs.length ? '\n  ' + errs.slice(0, 30).join('\n  ') : ''}`);
console.log(`Từ còn thiếu: ${nMiss}${nMiss ? '\n  ' + Object.entries(missing).map(([k, m]) => `${k}: ${m.length} (${m.slice(0, 5).join(', ')}…)`).join('\n  ') : ''}`);
if ((errs.length || nMiss) && !partial) process.exit(1);
fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (f.endsWith('.json')) fs.unlinkSync(OUT + f);
const chunks = []; let words = 0, cols = 0;
for (const lv of ORDER) {
  const list = byLv[lv];
  for (let i = 0; i < list.length; i += CHUNK) {
    const part = list.slice(i, i + CHUNK); const k = i / CHUNK + 1; const file = `${lv}-${String(k).padStart(2, '0')}.json`;
    fs.writeFileSync(OUT + file, JSON.stringify(part));
    const c = part.filter((x) => x[7]).length; words += part.length; cols += c;
    chunks.push({ file: './data/vocab/' + file, lv, part: k, words: part.length, colloc: c });
  }
}
fs.writeFileSync(OUT + 'index.json', JSON.stringify({
  version: 1, built: new Date().toISOString().slice(0, 10), words, colloc: cols, levels: ORDER, chunks,
  credits: 'Danh sách từ và cấp CEFR: CEFR-J Wordlist 1.5 (Tono Laboratory, TUFS, cefr-j.org) và Octanove Vocabulary Profile C1/C2 1.0 (Octanove Labs, CC BY-SA 4.0). Nghĩa, ví dụ, collocation soạn mới cho IELTS Mỗi Ngày.',
}, null, 1));
console.log(`${words} từ + ${cols} collocation = ${words + cols} mục, ${chunks.length} tệp`);
