#!/usr/bin/env node
// Kiểm định chất lượng dữ liệu Deep Vocab v2 (8 chiều) cho data/curriculum/*.json
// Dùng: node tools/vocab/validate-deep.mjs [file1.json file2.json ...]
import fs from 'node:fs';
import path from 'node:path';

const VALID_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const VALID_REGISTERS = new Set(['formal', 'academic', 'neutral', 'informal']);
const CUR_DIR = path.resolve('data/curriculum');

const args = process.argv.slice(2);
const files = args.length
  ? args.map((f) => path.resolve(f))
  : fs.readdirSync(CUR_DIR)
      .filter((f) => f.endsWith('.json') && f !== 'index.json')
      .sort()
      .map((f) => path.join(CUR_DIR, f));

let totalItems = 0;
let totalErrors = 0;
let totalPitfalls = 0;

for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`❌ ${rel}: Invalid JSON — ${err.message}`);
    totalErrors++;
    continue;
  }

  const errs = [];
  if (!Array.isArray(data.lessons) || data.lessons.length !== 4) {
    errs.push(`Expected 4 lessons, found ${data.lessons?.length}`);
  }

  let fileItems = 0;
  for (const L of data.lessons || []) {
    const checkItem = (item, kind) => {
      fileItems++;
      totalItems++;
      const key = kind === 'vocab' ? item.word : item.phrase;
      const tag = `[${L.lesson} · ${kind} "${key}"]`;

      if (!key || typeof key !== 'string') errs.push(`${tag} missing word/phrase`);
      if (!item.meaning || item.meaning.trim().length < 2) errs.push(`${tag} missing meaning`);
      if (!item.posVi || item.posVi.trim().length < 3) errs.push(`${tag} missing posVi`);
      if (!VALID_LEVELS.has(item.level)) errs.push(`${tag} invalid level "${item.level}"`);
      if (!VALID_REGISTERS.has(item.register)) errs.push(`${tag} invalid register "${item.register}"`);
      if (!item.usage || item.usage.trim().length < 18) errs.push(`${tag} usage too short or missing`);
      if (!item.ieltsUse || item.ieltsUse.trim().length < 15) errs.push(`${tag} ieltsUse too short or missing`);
      if (item.pitfall && item.pitfall.trim().length >= 10) totalPitfalls++;

      if (!Array.isArray(item.examples) || item.examples.length < 2) {
        errs.push(`${tag} needs >= 2 examples`);
      } else {
        const [e1, e2] = item.examples;
        if (!e1?.en || !e1?.vi || e1.en.trim().length < 10 || e1.vi.trim().length < 8) {
          errs.push(`${tag} examples[0] incomplete`);
        }
        if (!e2?.en || !e2?.vi || e2.en.trim().length < 12 || e2.vi.trim().length < 8) {
          errs.push(`${tag} examples[1] incomplete`);
        }
        if (e1?.en && e2?.en && e1.en.trim().toLowerCase() === e2.en.trim().toLowerCase()) {
          errs.push(`${tag} examples[0] and examples[1] are identical`);
        }
      }

      if (kind === 'vocab') {
        if (!Array.isArray(item.collocs) || item.collocs.length < 1) {
          errs.push(`${tag} vocab needs >= 1 collocation in collocs[]`);
        } else {
          for (const c of item.collocs) {
            if (!c?.phrase || !c?.vi) errs.push(`${tag} malformed colloc entry`);
          }
        }
        const netCount = (item.synonyms?.length || 0) + (item.antonyms?.length || 0) + (item.family?.length || 0);
        if (netCount < 1) errs.push(`${tag} vocab needs at least 1 synonym, antonym, or family item`);
      }
    };

    for (const v of L.vocab || []) checkItem(v, 'vocab');
    for (const c of L.collocations || []) checkItem(c, 'colloc');
  }

  if (errs.length) {
    console.error(`❌ ${rel}: ${errs.length} error(s) across ${fileItems} items`);
    for (const e of errs.slice(0, 15)) console.error('   -', e);
    if (errs.length > 15) console.error(`   ... and ${errs.length - 15} more`);
    totalErrors += errs.length;
  } else {
    console.log(`✅ ${rel}: ${fileItems} items OK`);
  }
}

console.log(`\nSummary: ${files.length} files, ${totalItems} items, ${totalPitfalls} pitfalls, ${totalErrors} errors.`);
process.exit(totalErrors ? 1 : 0);
