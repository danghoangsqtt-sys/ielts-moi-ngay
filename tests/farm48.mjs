import assert from 'node:assert/strict';
import { normalizeFarm, cutHay, lureCalf, settleCalf, feedAnimal, collectProduct,
  tillPlot, sowPlot, waterRow, deliverCrops, HAY_REGROW_MS, buyAnimal } from '../js/pet-farm-core.js';

const days = [1,2,3,4].map(n => '2027-01-0' + n);
const today = days[0], now = Date.now();
let farm = normalizeFarm({ plots: [{ tilled: true }], crops: { carrot: 12 } }, today);
assert.equal(farm.plots.length, 12);
assert.equal(lureCalf(farm, today), false);
assert.ok(cutHay(farm, now).ok);
assert.ok(lureCalf(farm, today));
farm = normalizeFarm(structuredClone(farm), today);
assert.equal(buyAnimal(farm, 'cow').ok, false);
assert.equal(cutHay(farm, now + HAY_REGROW_MS - 1).ok, false);
assert.ok(settleCalf(farm, today));
assert.equal(settleCalf(farm, today), null);
assert.equal(lureCalf(farm, today), false);
assert.ok(cutHay(farm, now + HAY_REGROW_MS).ok);
farm.seeds.carrot = 5;
for (const i of [0,1,4]) {
  if (i) assert.ok(tillPlot(farm, i).ok);
  assert.ok(sowPlot(farm, i, 'carrot', { now }).ok);
}
assert.deepEqual(waterRow(farm, 1, now), [0,1]);
assert.deepEqual(waterRow(farm, 0, now), []);
assert.deepEqual(waterRow(farm, 4, now), [4]);
const planted = structuredClone(farm.plots[0]);
for (const [i, day] of days.entries()) {
  assert.deepEqual(feedAnimal(farm, 'cow', 0, day).used, ['hay','hay']);
  assert.equal(feedAnimal(farm, 'cow', 0, day).ok, false);
  assert.equal(deliverCrops(farm, day).expanded, i < 3);
  farm = normalizeFarm(structuredClone(farm), day);
  assert.equal(farm.plots.length, Math.min(24, 16 + 4*i));
  assert.deepEqual(farm.plots[0], planted);
  assert.equal(deliverCrops(farm, day).ok, false);
}
assert.equal(farm.crops.carrot, 0);
assert.equal(collectProduct(farm, 'cow', 0, days[3]).product, 'milk');
assert.equal(collectProduct(normalizeFarm(farm, days[3]), 'cow', 0, days[3]).ok, false);
console.log('OK farm48');
