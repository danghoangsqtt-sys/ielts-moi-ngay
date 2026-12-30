import assert from 'node:assert/strict';
import { PET_ITEMS, PET_HABITATS } from '../js/pet-data.js';
import { ITEMS, COSMETICS } from '../js/balance.js';
import { GRASS_ZONES, rollWildReward, MAX_WILD_REWARDS_PER_DAY } from '../js/pet-world-core.js';
import { applyBattleLoot, careCount, createPetInstance, lootText } from '../js/pet-engine.js';

for (const zone of GRASS_ZONES) {
  for (const [i, drop] of zone.foods.entries()) {
    const rw = rollWildReward(zone.id, true, { rng: () => (i + 0.5) / zone.foods.length });
    assert.equal(PET_ITEMS[rw.foodId].cat, 'food');
    assert.equal(rw.waterId, PET_ITEMS[drop].cat === 'water' ? drop : null);
    const pet = createPetInstance('quang_khuyen');
    Object.assign(pet, { exp: 175, affection: 50 });
    const meta = { petBag: { food_rice: 8, food_burger: 3, water_spring: 4 }, spiritPets: { slots: [pet], activeIdx: 0 } };
    const receipt = applyBattleLoot(meta, pet, rw.petExp, [rw.foodId, rw.waterId].filter(Boolean));
    assert.match(lootText(receipt.items[0]), /Ăn 11 → 12/);
    assert.equal(careCount(meta.petBag, 'food'), 12);
    assert.equal(careCount(meta.petBag, 'water'), rw.waterId ? 5 : 4);
    assert.equal(receipt.petReward.gain, zone.expWin);
    assert.deepEqual([pet.lv, pet.exp], [2, zone.expWin - 5]);
    pet.thirst = 15;
    const paused = applyBattleLoot(meta, pet, 30, ['food_rice']);
    assert.equal(paused.petReward.gain, 0);
    assert.equal(careCount(meta.petBag, 'food'), 13);
  }
  for (const rw of [rollWildReward(zone.id, false), rollWildReward(zone.id, true, {winsToday: MAX_WILD_REWARDS_PER_DAY})]) {
    assert.ok(!rw.foodId && !rw.waterId);
  }
}
assert.equal(PET_ITEMS.food_rice.price, 23);
assert.equal(PET_ITEMS.food_burger.price, 42);
assert.equal(PET_ITEMS.food_salad.price, 16);
assert.equal(PET_HABITATS[0].price, 0);
assert.equal(ITEMS.chest.price, 120);
assert.equal(COSMETICS.find(c => c.id === 'pet_owl').price, 450);
console.log('Thưởng chiến đấu, tổng đồ ăn trên Hôm nay và giá cửa hàng đạt');
