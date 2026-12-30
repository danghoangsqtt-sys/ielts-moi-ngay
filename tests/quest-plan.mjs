import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { claimQuest, lessonQuest, nextRoster, pickLesson, rotate, speakingMinimum } from '../js/quest-plan.js';
import { dstr } from '../js/utils.js';
import { isPlanActive, mondayOf } from '../js/weekplan.js';
import { gameQuestBoardHTML } from '../js/today-ui.js';

const pool = ids => ids.split(' ').map(id => ({ id, sk: id }));
const days = pool('rev game gram link lis rea pro ipa spk wri');
const weeks = pool('days rev all boss lr out grammar ipa pron listening reading words speak games');
const bonus = pool('rev tf boss flaw wri spk gram ipa lis rea mock');
const signature = ids => [...ids].sort().join();
let day, week, last = [];
const seen = new Set(), weekly = new Set();
for (let i = 0; i < 28; i++) {
  const date = dstr(new Date(2026, 11, 7 + i, 12));
  const focus = ['lis', 'rea'];
  const next = nextRoster(date, days, 'rev', 7, day, focus);
  assert.equal(new Set(next.ids).size, 7);
  assert.equal(next.ids[0], 'rev');
  if (!day) assert.ok(focus.every(id => next.ids.includes(id)));
  else assert.notEqual(signature(next.ids), signature(day.ids));
  assert.deepEqual(nextRoster(date, [], 'rev', 7, structuredClone(next), []), next);
  seen.add(signature(next.ids));
  day = next;
  const monday = mondayOf(date);
  const plan = nextRoster(monday, weeks, 'days', 6, week, []);
  assert.equal(plan.ids.length, 6);
  if (i % 7 === 0 && week) assert.notEqual(signature(plan.ids), signature(week.ids));
  else if (week) assert.equal(plan, week);
  week = plan;
  weekly.add(signature(week.ids));
  const picks = rotate(bonus, 3, date, [last]);
  assert.equal(picks.length, 3);
  assert.ok(picks.every(id => !last.includes(id)));
  last = picks;
}
assert.equal(weekly.size, 4);
for (const n of [6, 7, 10]) {
  const dailyItems = days.slice(0, n).map(q => ({ q: { ...q, t: q.id, need: 1 }, rw: {}, done: false }));
  const board = () => gameQuestBoardHTML({ dailyItems, weeklyItems: [], monthlyItems: [], chalItems: [], showAll: true });
  const pts = [...board().matchAll(/<small>\+(\d+)<\/small>/g)].map(m => Number(m[1]));
  assert.equal(pts.reduce((a, b) => a + b, 0), 100);
  dailyItems[1].done = true;
  assert.ok(board().includes('<b>' + pts[1] + '</b>'));
}
assert.ok(seen.size >= 7);
assert.equal(nextRoster('d', days, 'rev', 7, null, [], true).ids.length, 10);
assert.deepEqual(nextRoster('d', pool('rev gram'), 'rev', 7).ids, ['rev', 'gram']);
const imported = { week: '2027-01-04', weekEnd: '2027-01-10' };
assert.deepEqual([3, 4, 10, 11].map(d => isPlanActive(imported, dstr(new Date(2027, 0, d)))), [false, true, true, false]);

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)));
for (const kind of ['reading', 'listening']) {
  const items = load(kind + '/a2').passages;
  const progress = new Map([[items[0].id, 0]]);
  const pick = pickLesson(items, progress, [items[1].id]);
  assert.equal(pick.id, items[2].id);
  const q = lessonQuest({ id: kind === 'reading' ? 'rea' : 'lis' }, items[2], false, t => t.id);
  assert.equal(q.go(), pick.id);
  assert.ok(q.t.includes(items[2].title));
  const all = new Map(items.map((x, i) => [x.id, i]));
  assert.deepEqual(pickLesson(items, all), { id: items[0].id, review: true });
  assert.equal(pickLesson([], all), null);
}
const topics = load('speaking/pack').items;
for (const item of topics) {
  const q = lessonQuest({ id: 'spk' }, item, false, t => t.id);
  const min = speakingMinimum(item.part);
  assert.ok(q.t.includes(min + ' giây') && q.t.includes(item.topic));
  assert.equal(q.go(), item.id);
  assert.deepEqual([29, 30, 59, 60].map(s => s >= min), item.part === 'Part 2'
    ? [false, false, false, true] : [false, true, true, true]);
  assert.notEqual(pickLesson(topics, new Map([[item.id, 1]])).id, item.id);
}
const meta = {};
const update = async (key, fn) => (meta[key] = fn(meta[key]));
for (const key of ['date', 'week']) {
  const claim = (period, id) => claimQuest(update, key, key, period, id);
  assert.ok(await claim('2026-12-28', 'rev'));
  assert.equal(await claim('2026-12-28', 'rev'), null);
  assert.ok(await claim('2026-12-28', 'bonus'));
  assert.equal(await claim('2026-12-28', 'bonus'), null);
  assert.ok(await claim('2027-01-04', 'rev'));
  assert.equal(await claim('2026-12-28', 'rev'), null);
  assert.equal(meta[key].bonus, undefined);
}
console.log('28 ngày · ' + seen.size + ' bộ ngày · ' + weekly.size + ' bộ tuần · 0 thử thách trùng liền ngày');
