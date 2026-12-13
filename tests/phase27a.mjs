// Kiểm thử Phase 27A (v1.78.0) — Thảo Nguyên Linh Thú HD-2.5D Màn Hình Dọc + Bụi Cỏ Hoang Dã Solo.
// Chạy: node tests/phase27a.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  GRASS_ZONES, FARM_SEEDS, MAX_WILD_EGGS_PER_DAY, detectGrassZone,
  rollWildEncounter, resolveWildTurn, rollWildReward,
} from '../js/pet-world-core.js';
import { APP_VERSION } from '../js/balance.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

test('27A.1 Đủ 3 khu Bụi Cỏ Hoang Dã (Dễ / Vừa / Khó) & phát hiện tọa độ chính xác', () => {
  eq(GRASS_ZONES.length, 3, '3 khu bụi cỏ');
  eq(detectGrassZone(-9.5, -7.5)?.id, 'meadow', 'Thảo Nguyên Xanh');
  eq(detectGrassZone(9.5, -8.5)?.id, 'forest', 'Rừng Sương Mù');
  eq(detectGrassZone(0, -16.5)?.id, 'storm', 'Đỉnh Bão Tố');
  eq(detectGrassZone(0, 5.2), null, 'Quảng trường an toàn không đụng độ');
  ok(Object.keys(FARM_SEEDS).length >= 5, 'Có ít nhất 5 loại hạt giống rau củ cho 27B');
});

test('27A.1 Sinh đụng độ Linh Thú hoang dã từ 20 loài hợp lệ theo vùng', () => {
  const e1 = rollWildEncounter('meadow', 3, () => 0.15);
  ok(e1.fighter.hp > 0 && e1.info.img.startsWith('./assets/pets/'), 'Sprite Linh Thú hợp lệ');
  ok(e1.pet.lv >= 2 && e1.pet.lv <= 14, `Lv Thảo Nguyên Xanh phải hợp lý (${e1.pet.lv})`);
  const e3 = rollWildEncounter('storm', 50, () => 0.5);
  ok(e3.pet.lv >= 45 && e3.pet.lv <= 95, `Lv Đỉnh Bão Tố (${e3.pet.lv})`);
});

test('27A.3 Lượt đánh Solo: đúng ra đòn + thưởng nhanh; sai/lụi bị phản đòn nặng hơn', () => {
  const player = { name: 'Shiba', lv: 10, hp: 140, maxHp: 140, atk: 30, elem: 'light', skills: [{ name: 'Tia Nắng', power: 26, elem: 'light' }] };
  const enemy = { name: 'Hỏa Hồ', lv: 8, hp: 100, maxHp: 100, atk: 24, elem: 'fire', skills: [{ name: 'Cầu Lửa', power: 22, elem: 'fire' }] };
  const tRight = resolveWildTurn({ player, enemy, skillIdx: 0, correct: true, elapsedMs: 2500, limitMs: 12000 });
  ok(tRight.actor === 'player' && tRight.enemyHp < 100 && tRight.fast === true, 'Đúng nhanh phải gây sát thương & fast=true');
  const tWrong = resolveWildTurn({ player, enemy, skillIdx: 0, correct: false, elapsedMs: 4000, limitMs: 12000 });
  const tBlind = resolveWildTurn({ player, enemy, skillIdx: 0, correct: false, elapsedMs: 500, limitMs: 12000 });
  ok(tWrong.actor === 'enemy' && tWrong.playerHp < 140, 'Sai bị phản đòn');
  ok(tBlind.blind === true && tBlind.dmg > tWrong.dmg, 'Bấm lụi (<1.1s) phải bị phạt sát thương nặng hơn');
});

test('27A.3 Phần thưởng Solo (D2: không bắt trực tiếp — EXP + hạt giống + đồ ăn + trần 1 trứng/ngày)', () => {
  const rwWin = rollWildReward('meadow', true, { eggsToday: 0, winsToday: 0, rng: () => 0.01 });
  ok(rwWin.petExp > 0 && rwWin.seeds.length === 1 && rwWin.foodId && rwWin.luckyEgg === true, 'Thắng nhận EXP, hạt giống, đồ ăn, hên xui trứng');
  const rwEggCap = rollWildReward('storm', true, { eggsToday: MAX_WILD_EGGS_PER_DAY, winsToday: 1, rng: () => 0.001 });
  eq(rwEggCap.luckyEgg, false, 'Đã đủ trần trứng/ngày → không rớt thêm');
  const rwLose = rollWildReward('meadow', false, {});
  eq([rwLose.petExp, rwLose.seeds.length, rwLose.luckyEgg], [10, 0, false], 'Thua vẫn nhận 10 EXP an ủi');
});

test('27A.4 Tích hợp điểm vào (Thẻ Linh Thú + Tab Trò chơi), SW precache & không bare import three', () => {
  const [ma, mi] = APP_VERSION.split('.').map(Number);
  ok(ma > 1 || (ma === 1 && mi >= 78), `APP_VERSION ${APP_VERSION} phải ≥ 1.78.0`);
  ok(read('js/pet-widget.js').includes('id="petWorldBtn"'), 'Thẻ Linh Thú có nút Thảo Nguyên');
  ok(read('app.js').includes("state.sub === 'petworld'") && read('app.js').includes('id="openPetWorld"'), 'app.js có route petworld & thẻ ở Tab Trò chơi');
  const pw = read('js/pet-world.js');
  ok(pw.includes("../vendor/three/three.module.min.js") && !pw.includes("from 'three'"), 'pet-world.js import trực tiếp vendor/three');
  ok(pw.includes('emitStudy('), 'Trận Solo cộng vào Bảng Nhiệm Vụ');
  const sw = read('sw.js');
  ok(sw.includes('./js/pet-world.js') && sw.includes('./js/pet-world-core.js'), 'SW precache Phase 27A');
});

console.log(`\nPhase 27A Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
