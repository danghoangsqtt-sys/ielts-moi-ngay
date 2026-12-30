import assert from 'node:assert/strict';
import {
  activeCompanion, applyCompanionReward, createPetInstance, petExpNeed, petRewardText, trainingExp,
} from '../js/pet-engine.js';

const a = createPetInstance('quang_khuyen', 'Nắng');
const b = createPetInstance('quang_khuyen', 'Mưa');
const st = { slots: [a, b, null], activeIdx: 0 };
a.exp = 175;
const trainee = structuredClone(activeCompanion(st));
st.activeIdx = 1;
const win = applyCompanionReward(st, 38, trainee);
assert.deepEqual(win.before, { lv: 1, exp: 175 });
assert.equal(win.gain, 38);
assert.deepEqual([a.lv, a.exp, b.exp], [2, 33, 0]);
assert.match(petRewardText(win), /Nắng \+38 EXP.*Lv\.1.*Lv\.2.*33\/320/);
assert.equal(applyCompanionReward(st, 20, null), null);
assert.equal(applyCompanionReward(st, 20, { uid: 'missing' }), null);
assert.equal(b.exp, 0);
assert.equal(applyCompanionReward({ slots: [] }, 10), null);
assert.doesNotMatch(petRewardText(null), /\+\d/);
for (const key of ['hunger', 'thirst', 'clean']) {
  b[key] = 15;
  const before = b.exp;
  const paused = applyCompanionReward(st, 38);
  assert.equal(paused.paused, true);
  assert.equal(paused.gain, 0);
  assert.match(petRewardText(paused), /0 EXP · cần/);
  assert.equal(b.exp, before);
  b[key] = 16;
  assert.equal(applyCompanionReward(st, 38).gain, 38);
  b[key] = 80;
}
b.affection = 80;
assert.equal(applyCompanionReward(st, 10).gain, 12);
b.lv = 99;
b.exp = petExpNeed(99) - 1;
assert.equal(applyCompanionReward(st, 38).gain, 1);
assert.deepEqual([b.lv, b.exp], [100, 0]);
assert.equal(applyCompanionReward(st, 38).gain, 0);
assert.equal(trainingExp(0), 0);
assert.equal(trainingExp(3, 0), 0);
assert.equal(trainingExp(3), 15);
assert.equal(trainingExp(20, 0.5), 18);
assert.equal(trainingExp(200), 36);
console.log('Companion · EXP, đúng thú, chăm sóc, vượt cấp, trần thưởng đạt');
