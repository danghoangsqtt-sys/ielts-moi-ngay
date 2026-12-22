// Kiem thu logic cho helper tra tu Band 4-5 (v3.25.0): js/b45-lookup.js + markVocab + sw.js ASSETS.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.window ??= {};
const { wrapEnglish, wrapMixed, wrapSmart } = await import('../js/b45-lookup.js');
const { markVocab } = await import('../js/b45-vocab-path.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. wrapEnglish: English tokens, apostrophes/hyphens, skips numbers & XSS-safe
const e1 = wrapEnglish("The well-being of 2008 tourists don't decline in <b>Nepal</b>.");
assert.ok(e1.includes('<span class="tw" data-w="The">The</span>'), 'Wraps The');
assert.ok(e1.includes('<span class="tw" data-w="well-being">well-being</span>'), 'Keeps hyphenated word');
assert.ok(e1.includes(`<span class="tw" data-w="don&#39;t">don&#39;t</span>`) || e1.includes(`<span class="tw" data-w="don't">don't</span>`), 'Keeps apostrophe word');
assert.ok(!e1.includes('data-w="2008"'), 'Skips numbers');
assert.ok(!e1.includes('<b>') && e1.includes('&lt;b&gt;'), 'Escapes HTML/XSS safely');

// 2. wrapMixed: skips Vietnamese diacritics and unaccented Vietnamese stopwords, wraps quoted English phrases & standalone English
const m1 = wrapMixed('Trong thì Present Simple, hãy dùng "in front of" thay cho sai và chọn TRUE.');
assert.ok(!m1.includes('data-w="Trong"') && !m1.includes('data-w="trong"'), 'Skips unaccented Vietnamese stopword Trong');
assert.ok(!m1.includes('data-w="thay"') && !m1.includes('data-w="cho"') && !m1.includes('data-w="sai"'), 'Skips unaccented Vietnamese stopwords');
assert.ok(!m1.includes('data-w="dùng"') && !m1.includes('data-w="hãy"'), 'Never splits Vietnamese diacritics');
assert.ok(m1.includes('<span class="tw" data-w="Present">Present</span>'), 'Wraps English term Present');
assert.ok(m1.includes('<span class="tw" data-w="Simple">Simple</span>'), 'Wraps English term Simple');
assert.ok(m1.includes('<span class="tw" data-w="in">in</span>'), 'Wraps 2-letter preposition inside quotes');
assert.ok(m1.includes('<span class="tw" data-w="front">front</span>'), 'Wraps quoted phrase word front');
assert.ok(m1.includes('<span class="tw" data-w="of">of</span>'), 'Wraps 2-letter word of inside quotes');
assert.ok(m1.includes('<span class="tw" data-w="TRUE">TRUE</span>'), 'Wraps uppercase IELTS keyword TRUE');

// 3. wrapSmart chooses appropriately
const sEn = wrapSmart('Tourism grew dramatically in Nepal.');
assert.ok(sEn.includes('data-w="in"'), 'Pure English wraps 2-letter preposition in');
const sVi = wrapSmart('Từ "in" là giới từ trong tiếng Anh.');
assert.ok(sVi.includes('data-w="in"') && !sVi.includes('data-w="trong"'), 'Mixed string wraps quoted English and skips Vietnamese');

// 4. markVocab wraps both Unit vocab (<mark class="vp-w">) and other English words (<span class="tw">)
const used = new Set();
const mv = markVocab('Access to clean water improves health.', [{ word: 'access', pos: 'n', meaning: 'sự tiếp cận' }], used);
assert.ok(mv.includes('<mark class="vp-w" data-vw="0">Access</mark>'), 'Marks Unit vocab');
assert.ok(mv.includes('<span class="tw" data-w="clean">clean</span>'), 'Wraps non-Unit English word clean');
assert.ok(used.has(0), 'Records used vocab index');

const mvLocked = markVocab('Access to clean water.', [{ word: 'access', pos: 'n', meaning: 'sự tiếp cận' }], null, { wrapOther: false });
assert.ok(!mvLocked.includes('class="tw"'), 'Respects wrapOther: false');

const mvEmpty = markVocab('Public transport saves energy.', [], null);
assert.ok(mvEmpty.includes('<span class="tw" data-w="Public">Public</span>'), 'Works with empty cards (Practice Test)');

// 5. Check sw.js caches ./js/b45-lookup.js
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
assert.ok(sw.includes("'./js/b45-lookup.js'"), 'sw.js ASSETS must include ./js/b45-lookup.js');

console.log('B45_LOOKUP_UNIT_PASS: wrapEnglish, wrapMixed, wrapSmart, markVocab (2-layer + empty + locked), XSS & sw.js ASSETS OK');
