// Biên dịch kho Từ điển Offline hợp nhất (data/dict.json) từ data/vocab/*.json, data/curriculum/*.json & data/sprint-u14-vocab.json.
// Chạy: node tools/build-dict.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const norm = (s) => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' -]+/gu, ' ').replace(/\s+/g, ' ').trim();

// Mỗi phần tử trong dict.json: [word, pos, ipa, meaning, usage, exEn, exVi, level, kind]
// kind: 'w' (word), 'c' (collocation/phrase), 'i' (idiom)
const map = new Map();

function addEntry({ word, pos = '', ipa = '', meaning = '', usage = '', exEn = '', exVi = '', level = '', kind = 'w' }) {
  const w = String(word || '').trim();
  const m = String(meaning || '').trim();
  if (!w || !m) return;
  const key = `${norm(w)}|${kind}`;
  const prev = map.get(key);
  if (!prev) {
    map.set(key, [w, String(pos || '').trim(), String(ipa || '').trim(), m, String(usage || '').trim(), String(exEn || '').trim(), String(exVi || '').trim(), String(level || '').trim(), kind]);
    return;
  }
  // Làm giàu nếu nguồn mới có thông tin sâu hơn (Deep Vocab usage / IPA / exVi)
  if (!prev[1] && pos) prev[1] = String(pos).trim();
  if (!prev[2] && ipa) prev[2] = String(ipa).trim();
  if (usage && (!prev[4] || usage.length > prev[4].length)) prev[4] = String(usage).trim();
  if (!prev[5] && exEn) prev[5] = String(exEn).trim();
  if (!prev[6] && exVi) prev[6] = String(exVi).trim();
  if (!prev[7] && level) prev[7] = String(level).trim();
}

// 1. Đọc 37 tệp data/vocab/*.json (8.648 từ + 5.660 collocation A1-C2)
const vocabIdx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocab/index.json'), 'utf8'));
for (const ch of vocabIdx.chunks) {
  const fp = path.join(ROOT, ch.file.replace(/^\.\//, ''));
  if (!fs.existsSync(fp)) continue;
  const rows = JSON.parse(fs.readFileSync(fp, 'utf8'));
  for (const row of rows) {
    const [w, pos, ipa, meaning, exEn, exVi, , col] = row;
    const isPhrase = String(w || '').trim().includes(' ');
    const kind = /idiom/i.test(pos || '') ? 'i' : isPhrase ? 'c' : 'w';
    addEntry({ word: w, pos, ipa, meaning, exEn, exVi, level: ch.lv, kind });
    if (Array.isArray(col) && col[0] && col[1]) {
      addEntry({ word: col[0], pos: 'colloc', ipa: '', meaning: col[1], exEn: col[2] || '', exVi: '', level: ch.lv, kind: 'c' });
    }
  }
}

// 2. Làm giàu & bổ sung từ 25 chủ đề Deep Vocab (data/curriculum/*.json)
const curDir = path.join(ROOT, 'data/curriculum');
if (fs.existsSync(curDir)) {
  for (const fn of fs.readdirSync(curDir)) {
    if (!fn.endsWith('.json') || fn === 'index.json') continue;
    const doc = JSON.parse(fs.readFileSync(path.join(curDir, fn), 'utf8'));
    for (const L of doc.lessons || []) {
      const lv = L.level || '';
      for (const v of L.vocab || []) {
        const ex0 = Array.isArray(v.examples) && v.examples[0] ? v.examples[0] : null;
        const kind = /idiom/i.test(v.pos || '') ? 'i' : /colloc|phr/i.test(v.pos || '') ? 'c' : 'w';
        addEntry({
          word: v.word, pos: v.pos || '', ipa: v.ipa || '', meaning: v.meaning || '',
          usage: v.usage || v.note || '', exEn: ex0?.en || v.example || '', exVi: ex0?.vi || v.example_vi || '',
          level: v.level || lv, kind,
        });
        for (const c of v.collocs || []) {
          if (c?.phrase && c?.vi) addEntry({ word: c.phrase, pos: 'colloc', meaning: c.vi, exEn: c.ex || '', level: v.level || lv, kind: 'c' });
        }
      }
      for (const c of L.collocations || []) {
        addEntry({
          word: c.phrase, pos: 'colloc', ipa: c.ipa || '', meaning: c.meaning || '',
          usage: c.usage || '', exEn: c.example || '', exVi: c.example_vi || '', level: lv, kind: 'c',
        });
      }
    }
  }
}

// 3. Làm giàu & bổ sung từ 113 thẻ Unit 1–4 (data/sprint-u14-vocab.json)
const u14Path = path.join(ROOT, 'data/sprint-u14-vocab.json');
if (fs.existsSync(u14Path)) {
  const doc = JSON.parse(fs.readFileSync(u14Path, 'utf8'));
  for (const L of doc.lessons || []) {
    for (const v of L.vocab || []) {
      const ex0 = Array.isArray(v.examples) && v.examples[0] ? v.examples[0] : null;
      const kind = /idiom/i.test(v.pos || '') ? 'i' : String(v.word || '').trim().includes(' ') ? 'c' : 'w';
      addEntry({
        word: v.word, pos: v.pos || '', ipa: v.ipa || '', meaning: v.meaning || '',
        usage: v.usage || v.note || '', exEn: ex0?.en || v.example || '', exVi: ex0?.vi || v.example_vi || '',
        level: v.level || 'B1', kind,
      });
    }
  }
}

const entries = [...map.values()].sort((a, b) => a[0].toLowerCase().localeCompare(b[0].toLowerCase()));
const outPath = path.join(ROOT, 'data/dict.json');
fs.writeFileSync(outPath, JSON.stringify({ v: 1, n: entries.length, d: entries }));
const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
console.log(`Built data/dict.json: ${entries.length} entries (${kb} KB)`);
