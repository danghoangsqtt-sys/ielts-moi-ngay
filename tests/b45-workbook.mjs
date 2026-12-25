import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exercises, gradeAnswer } from '../js/wb45-practice.js';

assert.deepEqual(Object.keys(exercises).map(Number), Array.from({length:60},(_,i)=>i+6));
let auto = 0, manual = 0;
for (const [page, groups] of Object.entries(exercises)) {
  assert.ok(groups.length);
  for (const [title, answers,, labels] of groups) {
    const keys = answers.split('|');
    if (labels) assert.equal(labels.split('|').length, keys.length, page + ' ' + title);
    for (const key of keys) {
      if (key === '?') {
        manual++;
        assert.equal(gradeAnswer(key, 'any'), 'manual');
        continue;
      }
      auto++;
      assert.equal(gradeAnswer(key, '  '), 'blank');
      assert.equal(gradeAnswer(key, 'incorrect#'), 'wrong');
      for (const option of key.split('/')) {
        assert.ok(option.trim().length);
        const parts = option.split('~');
        assert.equal(gradeAnswer(key, parts.reverse().join(', ')), 'correct', page + ' ' + title);
        if (parts.length > 1) assert.equal(gradeAnswer(key, parts.slice(1).join(',')), 'wrong');
      }
    }
  }
}
assert.deepEqual([auto, manual], [1204, 101]);
assert.equal(gradeAnswer('A~D~E','a, d, d'), 'wrong');
assert.equal(gradeAnswer('A~D~E','a, d, e, b'), 'wrong');
assert.equal(gradeAnswer("can't/mustn't",' MUSTN’T '), 'correct');
assert.equal(gradeAnswer('Not Given',' not   GIVEN '), 'correct');
assert.equal(gradeAnswer('Not Given','No'), 'wrong');
assert.equal(gradeAnswer('structures','structure'), 'wrong');
assert.equal(gradeAnswer('1,400 kilometres','1,400 kilometres'), 'correct');
assert.equal(gradeAnswer('forest/magical forest','a magical forest'), 'wrong');
assert.equal(gradeAnswer(exercises[60][0][1].split('|')[0],'i'), 'correct');
import { workbookPages, starts, tracks } from '../js/b45-workbook.js';
assert.deepEqual(tracks.map(group => group.length), [3,3,2,2,2,2,2,2,2,2]);
const recordings = ['01', ...tracks.flat()];
assert.deepEqual(recordings, Array.from({length:23}, (_,i) => String(i+1).padStart(2,'0')));
for (const id of recordings) {
  const mp3 = new URL('../assets/audio/band45/workbook/' + id + '.mp3', import.meta.url);
  assert.ok(readFileSync(mp3).length > 200000, 'Track ' + id);
}

const units = starts.map((_, i) => workbookPages(i + 1));
assert.equal(units.length, 10);
for (const [i, [tasks, scripts, keys]] of units.entries()) {
  assert.equal(tasks.length, 6);
  assert.equal(tasks[0], 6 + i * 6);
  assert.ok(starts[i].every(p => tasks.includes(p)));
  assert.ok(scripts.length && scripts.every(p => p >= 66 && p <= 74));
  assert.ok(keys.length && keys.every(p => p >= 75 && p <= 83));
}
assert.deepEqual(units.at(-1), [[60,61,62,63,64,65],[74],[82,83]]);
assert.deepEqual(units.flatMap(u => u[0]), Array.from({length:60}, (_,i) => i+6));
const pages = new Set(units.flat(2));
assert.equal(pages.size, 78);
for (let p=6; p<=83; p++) {
  assert.ok(pages.has(p));
  const bytes = readFileSync(new URL('../assets/workbook45/' + p + '.webp', import.meta.url));
  assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8L');
  assert.equal((bytes.readUInt16LE(21) & 0x3fff) + 1, 1650);
}
console.log('Workbook · 10 Units · 78 pages');
