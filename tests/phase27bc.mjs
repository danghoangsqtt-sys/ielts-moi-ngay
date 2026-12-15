// Kiểm thử Phase 27B & 27C (v1.79.0) — Vườn Rau Củ 3D, Bàn Chế Biến, Trạm Linh Thú & Hiệu Ứng 5 Hệ.
// Chạy: node tests/phase27bc.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  FARM_PLOT_COUNT, COOK_RECIPES, MEADOW_QUESTS, normalizeFarm,
  farmBonusOfPets, plotStatus, plantOnPlot, waterBoostPlot, harvestPlot, canCookRecipe, cookRecipe,
} from '../js/pet-farm-core.js';
import { PET_ITEMS } from '../js/pet-data.js';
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

test('27B.1 Khởi tạo 6 luống rau, tặng hạt tân thủ & hỗ trợ theo hệ Linh Thú (Thủy/Thảo/Quang)', () => {
  const f = normalizeFarm(null, '2026-12-13');
  eq(f.plots.length, FARM_PLOT_COUNT, 'Đủ 6 luống đất');
  ok(f.seeds.carrot >= 2 && f.seeds.tomato >= 1, 'Tặng sẵn hạt tân thủ');
  const b = farmBonusOfPets([
    { speciesId: 'thuy_long', dead: false },
    { speciesId: 'moc_mieu', dead: false },
    { speciesId: 'quang_khuyen', dead: false },
  ]);
  eq([b.timeMul, b.doubleChance, b.expMul], [0.75, 0.35, 1.15], 'Đủ 3 hệ Thủy/Thảo/Quang cộng thưởng');
});

test('27B.2 Trồng hạt → Tưới tăng tốc bằng từ vựng (2 lần chín tức thì) → Thu hoạch', () => {
  const t0 = 1_700_000_000_000;
  const f = normalizeFarm(null, '2026-12-13');
  const pRes = plantOnPlot(f, 0, 'carrot', { now: t0 });
  ok(pRes.ok && f.seeds.carrot === 1 && plotStatus(f.plots[0], t0).state === 'growing', 'Trồng thành công & trừ 1 hạt');
  const w1 = waterBoostPlot(f, 0, t0 + 1000);
  ok(w1.ok && !w1.readyNow && w1.leftMs < pRes.growMs * 0.5, 'Tưới lần 1 rút ngắn 60% thời gian');
  const w2 = waterBoostPlot(f, 0, t0 + 2000);
  ok(w2.ok && w2.readyNow, 'Tưới lần 2 chín tức thì');
  const h = harvestPlot(f, 0, { slots: [{ speciesId: 'moc_mieu', dead: false }], now: t0 + 2000, rng: () => 0.1 });
  ok(h.ok && h.doubled && h.qty === 2 && f.crops.carrot === 2 && f.plots[0]?.tilled === true && !f.plots[0].seedId && f.harvests === 1, 'Thu hoạch x2 Thảo hệ, đất vẫn tơi để gieo lại');
});

test('27B.3 Bàn Chế Biến: nấu rau củ thành đồ ăn/nước uống hợp lệ trong PET_ITEMS', () => {
  for (const r of COOK_RECIPES) ok(!!PET_ITEMS[r.outItem], `Món ${r.outItem} phải tồn tại trong PET_ITEMS`);
  const f = normalizeFarm(null, '2026-12-13');
  f.crops.carrot = 2;
  ok(canCookRecipe(f, 'rec_rice'), 'Đủ 2 cà rốt nấu Cơm nắm');
  ok(!canCookRecipe(f, 'rec_feast'), 'Chưa đủ nguyên liệu nấu Tiệc Linh Quả');
  const c = cookRecipe(f, 'rec_rice');
  ok(c.ok && c.outItem === 'food_rice' && f.crops.carrot === 0 && f.cooked === 1, 'Nấu xong trừ nông sản & tăng đếm');
});

test('27C.1 Trạm Linh Thú, 3 Nhiệm vụ Thảo Nguyên & Hiệu ứng 5 hệ cho cả Solo + PvP', () => {
  eq(MEADOW_QUESTS.length, 3, '3 nhiệm vụ Thảo Nguyên');
  ok(APP_VERSION.localeCompare('1.90.0', undefined, { numeric: true }) >= 0, 'APP_VERSION ≥ 1.90.0');
  const pw = read('js/pet-world.js');
  ok(pw.includes('openFarmSheet') && pw.includes('boostPlotQuiz') && pw.includes('openHealStation'), 'pet-world.js đủ Vườn, Bón phân từ vựng & Trạm');
  ok(pw.includes('populateKayKitWorld') && pw.includes('makeCropTextures') && pw.includes('createBladeField'), 'pet-world.js dùng kiến trúc/nhân vật/NPC KayKit 3D + rau 2.5D & cỏ lá 3D (v1.88.0)');
  ok(pw.includes('pwb-stage-fx') && pw.includes('is-lunge'), 'pet-world.js có hiệu ứng 5 hệ & lao tới');
  ok(read('js/pet-pvp-ui.js').includes('el-thunder') && read('js/pet-pvp-ui.js').includes('arenaEl.classList.add'), 'PvP Arena có hiệu ứng 5 hệ');
  const sw = read('sw.js');
  ok(+(sw.match(/const VERSION = 'ielts-v(\d+)'/) || [])[1] >= 144 && sw.includes('./js/pet-farm-core.js') && sw.includes('./js/pet-world-art.js') && sw.includes('./js/pet-world-3d-models.js'), 'SW precache pet-farm-core.js, pet-world-art.js & pet-world-3d-models.js');
});

console.log(`\nPhase 27BC Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
