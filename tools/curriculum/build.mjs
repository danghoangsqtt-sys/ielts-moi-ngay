// Dựng lộ trình chủ đề: tools/curriculum/src/<chủ đề>.txt → data/curriculum/<chủ đề>.json + index.json
// Chạy: node tools/curriculum/build.mjs   (chỉ khi sửa nội dung; app không cần bước build)
//
// Tệp nguồn (mỗi dòng một mục, các trường cách nhau bằng " | "):
//   # id: family            # vi: Gia đình …   # en: Family …   # emoji: 👨‍👩‍👧   # color: #e0607e
//   @ A2                    ← bắt đầu một cấp (A2, B1, B2, C1)
//   v từ | /IPA/ | loại từ | nghĩa | ví dụ | dịch ví dụ | hình (emoji)
//   c cụm từ | nghĩa | ví dụ | dịch ví dụ | hình (emoji)
//   R Tên bài đọc           ← bài đọc của cấp đang viết; các dòng T là nội dung, Q là câu hỏi
//   L Tên bài nghe          ← bài nghe (app đọc bằng giọng máy)
//   T nội dung
//   Q câu hỏi | đáp án 1 ; đáp án 2 ; đáp án 3 ; đáp án 4 | số thứ tự đáp án đúng (từ 0)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = join(ROOT, 'tools', 'curriculum', 'src');
const OUT = join(ROOT, 'data', 'curriculum');
const LEVELS = {
  A2: { band: '3.0–3.5', ranks: [1, 3], vi: 'Sơ cấp' },
  B1: { band: '4.0–5.0', ranks: [4, 6], vi: 'Trung cấp' },
  B2: { band: '5.5–6.5', ranks: [7, 8], vi: 'Trung cao cấp' },
  C1: { band: '7.0–8.5', ranks: [9, 10], vi: 'Cao cấp' },
};
mkdirSync(OUT, { recursive: true });
const index = { version: 1, built: new Date().toISOString().slice(0, 10), levels: LEVELS, topics: [] };
let errors = 0;
const fail = (f, n, msg) => { console.error(`${f}:${n}: ${msg}`); errors++; };

for (const f of readdirSync(SRC).filter((x) => x.endsWith('.txt')).sort()) {
  const meta = {}; const lessons = []; let L = null; let text = null;
  readFileSync(join(SRC, f), 'utf8').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(); const n = i + 1; if (!line) return;
    const m = line.match(/^#\s*(\w+):\s*(.*)$/); if (m) { meta[m[1]] = m[2].trim(); return; }
    const tag = line[0]; const rest = line.slice(1).trim(); const p = rest.split(' | ').map((s) => s.trim());
    if (tag === '@') {
      if (!LEVELS[rest]) return fail(f, n, `cấp lạ "${rest}"`);
      L = { lesson: `${meta.en} · ${rest}`, topic: meta.id, level: rest, vocab: [], collocations: [], reading: [], listening: [] }; lessons.push(L); return;
    }
    if (!L) return fail(f, n, 'chưa khai báo cấp (@ A2…)');
    if (tag === 'v') { if (p.length !== 7) return fail(f, n, `từ vựng cần 7 trường, có ${p.length}`); const [word, ipa, pos, meaning, example, example_vi, img] = p; L.vocab.push({ word, ipa, pos, meaning, example, example_vi, img }); }
    else if (tag === 'c') { if (p.length !== 5) return fail(f, n, `collocation cần 5 trường, có ${p.length}`); const [phrase, meaning, example, example_vi, img] = p; L.collocations.push({ phrase, meaning, example, example_vi, img }); }
    else if (tag === 'R' || tag === 'L') { text = { title: rest, text: '', questions: [] }; L[tag === 'R' ? 'reading' : 'listening'].push(text); }
    else if (tag === 'T') { if (!text) return fail(f, n, 'T trước R/L'); text.text += (text.text ? ' ' : '') + rest; }
    else if (tag === 'Q') {
      if (!text || p.length !== 3) return fail(f, n, 'câu hỏi cần: câu | đáp án ; … | số'); const options = p[1].split(' ; ').map((s) => s.trim()); const answer = +p[2];
      if (!(answer >= 0 && answer < options.length)) return fail(f, n, 'số đáp án sai'); text.questions.push({ q: p[0], options, answer });
    } else fail(f, n, `dòng lạ: ${line.slice(0, 30)}`);
  });
  for (const k of ['id', 'vi', 'en', 'emoji', 'color']) if (!meta[k]) fail(f, 0, `thiếu # ${k}`);
  const words = lessons.flatMap((x) => [...x.vocab.map((v) => v.word), ...x.collocations.map((c) => c.phrase)]);
  const dup = words.filter((w, i) => words.indexOf(w) !== i); if (dup.length) fail(f, 0, `trùng: ${dup.join(', ')}`);
  for (const x of lessons) { if (!x.reading.length) delete x.reading; if (!x.listening.length) delete x.listening; }
  writeFileSync(join(OUT, `${meta.id}.json`), JSON.stringify({ topic: meta.id, vi: meta.vi, en: meta.en, emoji: meta.emoji, lessons }) + '\n');
  index.topics.push({ id: meta.id, vi: meta.vi, en: meta.en, emoji: meta.emoji, color: meta.color, file: `./data/curriculum/${meta.id}.json`,
    levels: Object.fromEntries(lessons.map((x) => [x.level, { vocab: x.vocab.length, colloc: x.collocations.length, reading: x.reading?.length || 0, listening: x.listening?.length || 0, preview: x.vocab.slice(0, 6).map((v) => v.img) }])) });
}
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1) + '\n');
const tot = index.topics.reduce((a, t) => a + Object.values(t.levels).reduce((b, l) => b + l.vocab + l.colloc, 0), 0);
console.log(`${index.topics.length} chủ đề, ${tot} từ và collocation${errors ? `, ${errors} lỗi` : ''}`);
if (errors) process.exit(1);
