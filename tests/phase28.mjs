// Kiểm thử Phase 28 (v1.86.0) — Thảo Nguyên mở rộng: Nông Trại 12 luống (Cuốc → Gieo → Tưới → Thu),
// Trang Trại Heo (bắt heo bằng câu từ vựng → nuôi 3 ngày → tìm Nấm cục), migration dữ liệu vườn cũ.
// Chạy: node tests/phase28.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  FARM_PLOT_COUNT, COOK_RECIPES, normalizeFarm, plotStatus, nextPlotStep,
  tillPlot, sowPlot, waterPlot, waterBoostPlot, harvestPlot, canCookRecipe, cookRecipe,
  RANCH_CAP, MAX_PIG_CATCH_PER_DAY, PIG_FEEDS_TO_ADULT,
  canCatchPig, catchPig, pigIsAdult, feedPig, digTruffle, ranchTodo, cropInfo,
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
const T0 = 1_700_000_000_000;

test('28.1 Migration: dữ liệu vườn 6 luống cũ giữ nguyên, thêm luống & chuồng heo trống', () => {
  const old = { starterGiven: true, seeds: { carrot: 3 }, crops: { tomato: 2 }, plots: [{ seedId: 'carrot', plantedAt: T0, growMs: 60000 }, null, null, null, null, null] };
  const f = normalizeFarm(old, '2026-12-13');
  eq(f.plots.length, FARM_PLOT_COUNT, '12 luống');
  eq(FARM_PLOT_COUNT, 12, 'FARM_PLOT_COUNT');
  eq(f.plots[0].seedId, 'carrot', 'Luống cũ còn nguyên');
  eq(plotStatus(f.plots[0], T0 + 1000).state, 'growing', 'Luống cũ hiểu là đã gieo + đã tưới');
  eq([f.seeds.carrot, f.crops.tomato], [3, 2], 'Hạt và nông sản cũ giữ nguyên');
  eq(f.ranch.pigs.length, 0, 'Chuồng heo trống');
});

test('28.2 Vòng đời luống: cỏ → cuốc → gieo → tưới → lớn 4 giai đoạn → thu, đất vẫn tơi', () => {
  const f = normalizeFarm(null, '2026-12-13');
  eq(nextPlotStep(f.plots[3]), 'till', 'Cỏ cần cuốc');
  ok(!sowPlot(f, 3, 'carrot').ok, 'Chưa cuốc thì không gieo được');
  ok(tillPlot(f, 3).ok, 'Cuốc được');
  eq(nextPlotStep(f.plots[3]), 'sow', 'Sau cuốc là gieo');
  ok(sowPlot(f, 3, 'carrot').ok && f.seeds.carrot === 1, 'Gieo trừ 1 hạt');
  eq(plotStatus(f.plots[3], T0).state, 'dry', 'Gieo xong chờ tưới');
  ok(!waterBoostPlot(f, 3, T0).ok, 'Chưa tưới thì chưa bón phân được');
  const w = waterPlot(f, 3, T0);
  ok(w.ok && w.leftMs === 12 * 60000, 'Tưới: cà rốt chín sau 12 phút');
  ok(!waterPlot(f, 3, T0 + 1).ok, 'Không tưới 2 lần');
  eq(plotStatus(f.plots[3], T0 + 1000).stage, 0, 'Giai đoạn Mầm');
  eq(plotStatus(f.plots[3], T0 + 5 * 60000).stage, 1, 'Giai đoạn Cây non');
  eq(plotStatus(f.plots[3], T0 + 9 * 60000).stage, 2, 'Giai đoạn Ra hoa');
  eq(nextPlotStep(f.plots[3], T0 + 12 * 60000), 'harvest', 'Chín thì thu');
  const h = harvestPlot(f, 3, { now: T0 + 12 * 60000, rng: () => 0.9 });
  ok(h.ok && f.crops.carrot === 1, 'Thu được cà rốt');
  eq(nextPlotStep(f.plots[3]), 'sow', 'Sau thu đất vẫn tơi, gieo lại ngay');
});

test('28.3 Bắt heo: tối đa 2 con/ngày, chuồng 4 con, sang ngày mới được bắt tiếp', () => {
  let f = normalizeFarm(null, '2026-12-13');
  for (let i = 0; i < MAX_PIG_CATCH_PER_DAY; i++) ok(catchPig(f, 'pink', T0 + i).ok, `Bắt con ${i + 1}`);
  ok(!canCatchPig(f).ok, 'Hết lượt trong ngày');
  f = normalizeFarm(f, '2026-12-14');
  ok(canCatchPig(f).ok && f.ranch.pigs.length === 2, 'Ngày mới reset lượt, heo vẫn còn');
  catchPig(f, 'tan', T0 + 10); catchPig(f, 'spot', T0 + 11);
  eq(f.ranch.pigs.length, RANCH_CAP, 'Chuồng đủ 4');
  f = normalizeFarm(f, '2026-12-15');
  ok(!canCatchPig(f).ok, 'Chuồng đầy thì không bắt thêm');
});

test('28.4 Nuôi heo: 1 rau/ngày, đủ 3 ngày thì lớn, heo lớn tìm 1 Nấm cục/ngày', () => {
  let f = normalizeFarm(null, '2026-12-13');
  catchPig(f, 'pink', T0);
  ok(!feedPig(f, 0, '2026-12-13').ok, 'Không có rau thì không cho ăn được');
  f.crops.carrot = 5;
  eq(ranchTodo(f, '2026-12-13'), { hungry: 1, canFeed: true, dig: 0 }, 'Việc hôm nay');
  ok(feedPig(f, 0, '2026-12-13').ok, 'Cho ăn ngày 1');
  ok(!feedPig(f, 0, '2026-12-13').ok, 'Một ngày chỉ ăn 1 lần');
  ok(!digTruffle(f, 0, '2026-12-13').ok, 'Heo con chưa tìm nấm');
  feedPig(f, 0, '2026-12-14');
  const r = feedPig(f, 0, '2026-12-15');
  ok(r.grewUp && pigIsAdult(f.ranch.pigs[0]) && f.ranch.pigs[0].feeds === PIG_FEEDS_TO_ADULT, 'Ngày 3 heo lớn');
  eq(f.crops.carrot, 2, 'Trừ 3 cà rốt');
  ok(digTruffle(f, 0, '2026-12-15').ok && f.crops.truffle === 1, 'Tìm được 1 Nấm cục');
  ok(!digTruffle(f, 0, '2026-12-15').ok, 'Mỗi ngày 1 lần');
});

test('28.5 Súp Nấm Cục nấu được và ra món có thật trong PET_ITEMS; không có đường đổi heo lấy vàng', () => {
  const rec = COOK_RECIPES.find((r) => r.id === 'rec_truffle');
  ok(rec && PET_ITEMS[rec.outItem], 'Công thức Súp Nấm Cục hợp lệ');
  const f = normalizeFarm(null, '2026-12-13');
  f.crops.truffle = 1; f.crops.carrot = 1;
  ok(canCookRecipe(f, 'rec_truffle') && cookRecipe(f, 'rec_truffle').ok, 'Nấu được');
  eq(cropInfo('truffle').em, '🌰', 'Biểu tượng Nấm cục');
  const core = read('js/pet-farm-core.js');
  ok(!/gold|vang\b|addGold/i.test(core.replace(/vàng chỉ đến từ việc học/g, '')), 'Lõi nông trại không cộng vàng');
});

test('28.6 Bản đồ & HUD: 3 vùng, thanh 5 nút giữ id cũ, nút ngữ cảnh, SW & phiên bản', () => {
  const art = read('js/pet-world-art.js');
  ok(art.includes('export const FARM_FIELD') && art.includes('export const RANCH_PEN') && art.includes('export const PIG_FIELD'), 'Có 3 vùng mới');
  const w = read('js/pet-world.js');
  for (const id of ['pwFarmBtn', 'pwRanchBtn', 'pwHealBtn', 'pwHuntBtn', 'pwPvpBtn', 'pwCtxBtn', 'pwReadyBadge']) ok(w.includes(`id="${id}"`), `Có #${id}`);
  ok(read('js/pet-world-3d-models.js').includes('export function createPig3D'), 'Có mô hình heo');
  ok(APP_VERSION.localeCompare('1.90.0', undefined, { numeric: true }) >= 0, 'APP_VERSION ≥ 1.90.0');
  ok(+(read('sw.js').match(/const VERSION = 'ielts-v(\d+)'/) || [])[1] >= 144, 'SW ≥ ielts-v144');
});

console.log(`\nPhase 28 Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
