// Lõi Vườn Rau Củ 3D & Bàn Chế Biến Đồ Ăn Linh Thú (Phase 27B · v1.79.0) — mô-đun thuần để kiểm thử.
// - 6 luống đất: trồng hạt giống, lớn theo thời gian thực + trả lời 2 câu từ vựng để tưới tăng tốc chín
// - Linh Thú trong vườn hỗ trợ theo hệ (Thủy -25% thời gian, Thảo +35% cơ hội x2, Quang +15% EXP)
// - Bàn Chế Biến gộp rau củ thu hoạch thành đồ ăn/nước uống đưa thẳng vào petBag
// - 3 Nhiệm vụ Thảo Nguyên hàng ngày (Phase 27C)
import { PET_SPECIES } from './pet-data.js';
import { FARM_SEEDS } from './pet-world-core.js';

// v1.82.0: Nông Trại Nắng có 12 luống (4 cột × 3 hàng). Dữ liệu cũ 6 luống được giữ nguyên ở 6 ô đầu.
export const FARM_PLOT_COUNT = 12;

// Vòng đời 1 luống (v1.82.0): null = cỏ chưa cuốc → { tilled } → gieo hạt (khô) → tưới (bắt đầu lớn) → chín → thu
// (sau khi thu, đất vẫn tơi: chỉ cần gieo lại). Luống cũ { seedId, plantedAt } được hiểu là đã gieo + đã tưới.
export const CROP_STAGES = Object.freeze(['Mầm', 'Cây non', 'Ra hoa', 'Chín']);

// Nông sản ngoài hạt giống: nấm cục do heo trưởng thành ủi đất tìm được mỗi ngày
export const EXTRA_CROPS = Object.freeze({
  truffle: { id: 'truffle', em: '🌰', name: 'Nấm cục' },
});
export const cropInfo = (id) => FARM_SEEDS[id] || EXTRA_CROPS[id] || { id, em: '🌱', name: id };

// Trang Trại Heo: bắt heo rừng (trả lời đúng 1 câu từ vựng) → nuôi trong chuồng → cho ăn rau 3 ngày → heo lớn
// → mỗi ngày ủi đất tìm 1 Nấm cục (nguyên liệu nấu món cao cấp). Không bán heo lấy vàng (vàng chỉ đến từ việc học).
export const RANCH_CAP = 4;
export const MAX_PIG_CATCH_PER_DAY = 2;
export const PIG_FEEDS_TO_ADULT = 3;
export const PIG_KINDS = Object.freeze([
  { id: 'pink', name: 'Heo Hồng', color: 0xf3a5b6 },
  { id: 'tan', name: 'Heo Rừng Nâu', color: 0xc8925b },
  { id: 'spot', name: 'Heo Đốm', color: 0xf1d3c4 },
]);
const PIG_NAMES = ['Mũm', 'Bông', 'Ủn', 'Mít', 'Bơ', 'Na', 'Sữa', 'Đậu'];

export const COOK_RECIPES = Object.freeze([
  { id: 'rec_rice',   outItem: 'food_rice',   qty: 1, name: 'Cơm nắm Linh Thú',   em: '🍙', need: { carrot: 2 } },
  { id: 'rec_burger', outItem: 'food_burger', qty: 1, name: 'Burger Thảo Nguyên', em: '🍔', need: { tomato: 2, carrot: 1 } },
  { id: 'rec_meat',   outItem: 'food_meat',   qty: 1, name: 'Thịt nướng thơm',    em: '🍖', need: { corn: 2, tomato: 1 } },
  { id: 'rec_milk',   outItem: 'water_milk',  qty: 1, name: 'Sữa linh quả',       em: '🥛', need: { berry: 2 } },
  { id: 'rec_feast',  outItem: 'food_feast',  qty: 1, name: 'Tiệc Linh Quả',      em: '🍱', need: { shroom: 1, berry: 1, corn: 1 } },
  { id: 'rec_truffle', outItem: 'food_feast', qty: 2, name: 'Súp Nấm Cục',        em: '🍲', need: { truffle: 1, carrot: 1 } },
]);

export const MEADOW_QUESTS = Object.freeze([
  { id: 'mq_wild',    em: '🌿', title: 'Thắng 2 trận Bụi Cỏ',   key: 'wildWins',   need: 2, rewardSeed: 'corn',   rewardQty: 2, petExp: 35 },
  { id: 'mq_harvest', em: '🥕', title: 'Thu hoạch 2 luống rau', key: 'harvests',   need: 2, rewardSeed: 'berry',  rewardQty: 2, petExp: 30 },
  { id: 'mq_cook',    em: '🍳', title: 'Chế biến 1 món ăn thú', key: 'cooked',     need: 1, rewardSeed: 'shroom', rewardQty: 1, petExp: 40 },
]);

export function blankFarm(today = '') {
  return {
    starterGiven: true,
    seeds: { carrot: 2, tomato: 1 },
    crops: {},
    plots: Array.from({ length: FARM_PLOT_COUNT }, () => null),
    wildDay: today,
    wildWins: 0,
    wildEggs: 0,
    harvests: 0,
    cooked: 0,
    healDay: '',
    claimedQuests: [],
    selSeed: 'carrot',
    ranch: { pigs: [], catchDay: today, caught: 0 },
  };
}

function normalizeRanch(raw, today) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const pigs = Array.isArray(r.pigs) ? r.pigs.filter((p) => p && typeof p === 'object').slice(0, RANCH_CAP) : [];
  const out = { pigs: pigs.map((p) => ({ feeds: 0, lastFed: '', lastDig: '', ...p })), catchDay: r.catchDay || today, caught: Number(r.caught) || 0 };
  if (today && out.catchDay !== today) { out.catchDay = today; out.caught = 0; }
  return out;
}

export function normalizeFarm(raw, today = '') {
  const base = blankFarm(today);
  if (!raw || typeof raw !== 'object') return base;
  const f = {
    ...base,
    ...raw,
    seeds: { ...(raw.starterGiven ? {} : base.seeds), ...(raw.seeds || {}) },
    crops: { ...(raw.crops || {}) },
    plots: Array.from({ length: FARM_PLOT_COUNT }, (_, i) => (Array.isArray(raw.plots) ? raw.plots[i] || null : null)),
    starterGiven: true,
    ranch: normalizeRanch(raw.ranch, today),
  };
  if (!FARM_SEEDS[f.selSeed]) f.selSeed = 'carrot';
  if (today && f.wildDay !== today) {
    f.wildDay = today;
    f.wildWins = 0;
    f.wildEggs = 0;
    f.harvests = 0;
    f.cooked = 0;
    f.claimedQuests = [];
  }
  return f;
}

// Tính hệ số hỗ trợ vườn từ các Linh Thú đang nuôi (tối đa 3 ô)
export function farmBonusOfPets(slots = []) {
  const elems = new Set();
  for (const p of slots) {
    if (!p || p.dead) continue;
    const sp = PET_SPECIES[p.speciesId];
    if (sp?.elem) elems.add(sp.elem);
  }
  const hasGrass = elems.has('grass') || elems.has('wood');
  return {
    hasWater: elems.has('water'),
    hasWood: hasGrass,
    hasLight: elems.has('light'),
    timeMul: elems.has('water') ? 0.75 : 1.0,        // Hệ Thủy giảm 25% thời gian chín
    doubleChance: hasGrass ? 0.35 : 0.0,             // Hệ Thảo +35% cơ hội thu hoạch x2
    expMul: elems.has('light') ? 1.15 : 1.0,         // Hệ Quang +15% EXP thu hoạch
  };
}

// Trạng thái hiện tại của 1 luống rau tại thời điểm `now`
// state: empty (cỏ, chưa cuốc) · tilled (đất tơi) · dry (đã gieo, chờ tưới) · growing · ready
export function plotStatus(plot, now = Date.now()) {
  if (!plot) return { state: 'empty', pct: 0, leftMs: 0, stage: -1 };
  if (!plot.seedId) return { state: 'tilled', pct: 0, leftMs: 0, stage: -1 };
  if (!plot.plantedAt) return { state: 'dry', pct: 0, leftMs: plot.growMs || 0, stage: 0, seed: FARM_SEEDS[plot.seedId] };
  const elapsed = Math.max(0, now - (plot.plantedAt || 0));
  const total = Math.max(1000, plot.growMs || 60000);
  const leftMs = Math.max(0, total - elapsed);
  const pct = Math.min(100, Math.round((elapsed / total) * 100));
  const stage = leftMs <= 0 ? 3 : pct >= 66 ? 2 : pct >= 33 ? 1 : 0;
  return { state: leftMs <= 0 ? 'ready' : 'growing', pct, leftMs, stage, seed: FARM_SEEDS[plot.seedId] };
}

// Bước tiếp theo của luống (để nút hành động trong thế giới biết hiện gì)
export function nextPlotStep(plot, now = Date.now()) {
  const st = plotStatus(plot, now).state;
  return { empty: 'till', tilled: 'sow', dry: 'water', growing: 'boost', ready: 'harvest' }[st];
}

// ⛏️ Cuốc đất cỏ thành luống
export function tillPlot(farm, idx) {
  if (idx < 0 || idx >= FARM_PLOT_COUNT) return { ok: false, reason: 'Ô đất không hợp lệ.' };
  if (farm.plots[idx]) return { ok: false, reason: 'Luống này đã được cuốc.' };
  farm.plots[idx] = { tilled: true };
  return { ok: true };
}

// 🌱 Gieo hạt lên luống đã cuốc (chưa lớn cho tới khi được tưới)
export function sowPlot(farm, idx, seedId, { slots = [] } = {}) {
  const seed = FARM_SEEDS[seedId];
  if (!seed) return { ok: false, reason: 'Hạt giống không hợp lệ.' };
  const plot = farm.plots[idx];
  if (!plot) return { ok: false, reason: 'Hãy cuốc đất trước khi gieo.' };
  if (plot.seedId) return { ok: false, reason: 'Luống này đã có hạt.' };
  if ((farm.seeds[seedId] || 0) < 1) return { ok: false, reason: `Hết ${seed.name}. Thắng trận Bụi Cỏ để có thêm hạt!` };
  const bonus = farmBonusOfPets(slots);
  farm.seeds[seedId] -= 1;
  farm.plots[idx] = { tilled: true, seedId, plantedAt: 0, growMs: Math.round(seed.growMin * 60 * 1000 * bonus.timeMul), boosts: 0 };
  return { ok: true };
}

// 💧 Tưới luống vừa gieo: cây bắt đầu lớn theo thời gian thực
export function waterPlot(farm, idx, now = Date.now()) {
  const plot = farm.plots[idx];
  if (!plot?.seedId) return { ok: false, reason: 'Chưa có hạt để tưới.' };
  if (plot.plantedAt) return { ok: false, reason: 'Luống đã tưới rồi.' };
  plot.plantedAt = now;
  return { ok: true, leftMs: plot.growMs };
}

// Trồng hạt vào luống `idx`
export function plantOnPlot(farm, idx, seedId, { slots = [], now = Date.now() } = {}) {
  const seed = FARM_SEEDS[seedId];
  if (!seed) return { ok: false, reason: 'Hạt giống không hợp lệ.' };
  if (idx < 0 || idx >= FARM_PLOT_COUNT) return { ok: false, reason: 'Ô đất không hợp lệ.' };
  if (farm.plots[idx]?.seedId) return { ok: false, reason: 'Ô đất này đang có cây trồng.' };
  if ((farm.seeds[seedId] || 0) < 1) return { ok: false, reason: 'Bạn không còn hạt giống loại này.' };

  const bonus = farmBonusOfPets(slots);
  const growMs = Math.round(seed.growMin * 60 * 1000 * bonus.timeMul);
  farm.seeds[seedId] -= 1;
  farm.plots[idx] = { tilled: true, seedId, plantedAt: now, growMs, boosts: 0 }; // gieo + tưới một lần
  return { ok: true, growMs, bonus };
}

// Tưới tăng tốc sau khi trả lời đúng 2 câu từ vựng (rút ngắn 60% thời gian còn lại; lần 2 chín ngay!)
export function waterBoostPlot(farm, idx, now = Date.now()) {
  const plot = farm.plots[idx];
  if (!plot?.seedId) return { ok: false, reason: 'Ô đất đang trống.' };
  if (!plot.plantedAt) return { ok: false, reason: 'Tưới nước cho luống trước đã.' };
  const st = plotStatus(plot, now);
  if (st.state === 'ready') return { ok: false, reason: 'Rau đã chín rồi, thu hoạch ngay thôi!' };
  const boosts = (plot.boosts || 0) + 1;
  if (boosts >= 2) {
    plot.plantedAt = now - plot.growMs;
  } else {
    const cut = Math.round(st.leftMs * 0.6);
    plot.plantedAt -= cut;
  }
  plot.boosts = boosts;
  const after = plotStatus(plot, now);
  return { ok: true, readyNow: after.state === 'ready', leftMs: after.leftMs };
}

// Thu hoạch luống đã chín
export function harvestPlot(farm, idx, { slots = [], now = Date.now(), rng = Math.random } = {}) {
  const plot = farm.plots[idx];
  if (!plot) return { ok: false, reason: 'Ô đất đang trống.' };
  const st = plotStatus(plot, now);
  if (st.state !== 'ready') return { ok: false, reason: 'Cây chưa chín!' };
  const bonus = farmBonusOfPets(slots);
  const doubled = bonus.doubleChance > 0 && rng() < bonus.doubleChance;
  const qty = doubled ? 2 : 1;
  const seedId = plot.seedId;
  farm.crops[seedId] = (farm.crops[seedId] || 0) + qty;
  farm.plots[idx] = { tilled: true }; // đất vẫn tơi, gieo lại ngay được
  farm.harvests = (farm.harvests || 0) + 1;
  const petExp = Math.round(18 * bonus.expMul);
  return { ok: true, seedId, qty, doubled, petExp };
}

// Kiểm tra & chế biến món ăn Linh Thú tại Bàn Chế Biến
export function canCookRecipe(farm, recipeId) {
  const rec = COOK_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return false;
  return Object.entries(rec.need).every(([cropId, q]) => (farm.crops[cropId] || 0) >= q);
}

export function cookRecipe(farm, recipeId) {
  const rec = COOK_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return { ok: false, reason: 'Công thức không tồn tại.' };
  if (!canCookRecipe(farm, recipeId)) return { ok: false, reason: 'Chưa đủ rau củ để chế biến.' };
  for (const [cropId, q] of Object.entries(rec.need)) {
    farm.crops[cropId] -= q;
  }
  farm.cooked = (farm.cooked || 0) + 1;
  return { ok: true, recipe: rec, outItem: rec.outItem, qty: rec.qty };
}

// ============================================================
// TRANG TRẠI HEO (v1.82.0)
// ============================================================
export function canCatchPig(farm) {
  const r = farm.ranch;
  if (r.pigs.length >= RANCH_CAP) return { ok: false, reason: `Chuồng đã đủ ${RANCH_CAP} con.` };
  if (r.caught >= MAX_PIG_CATCH_PER_DAY) return { ok: false, reason: `Hôm nay đã bắt ${MAX_PIG_CATCH_PER_DAY} con, mai quay lại nhé!` };
  return { ok: true };
}

// Bắt heo rừng sau khi trả lời đúng câu hỏi từ vựng
export function catchPig(farm, kindId, now = Date.now()) {
  const can = canCatchPig(farm);
  if (!can.ok) return can;
  const kind = PIG_KINDS.find((k) => k.id === kindId) || PIG_KINDS[0];
  const r = farm.ranch;
  const name = PIG_NAMES[(now / 1000 + r.pigs.length * 3) % PIG_NAMES.length | 0];
  const pig = { id: `pig_${now.toString(36)}`, kind: kind.id, name, caughtAt: now, feeds: 0, lastFed: '', lastDig: '' };
  r.pigs.push(pig);
  r.caught += 1;
  return { ok: true, pig };
}

export const pigIsAdult = (pig) => (pig?.feeds || 0) >= PIG_FEEDS_TO_ADULT;

// Cho heo ăn 1 rau củ mỗi ngày (ưu tiên loại đang có nhiều nhất); đủ 3 ngày → heo lớn
export function feedPig(farm, idx, today, cropId = null) {
  const pig = farm.ranch.pigs[idx];
  if (!pig) return { ok: false, reason: 'Không có heo này.' };
  if (pig.lastFed === today) return { ok: false, reason: `${pig.name} đã no hôm nay.` };
  const pick = cropId || Object.keys(FARM_SEEDS).filter((id) => (farm.crops[id] || 0) > 0)
    .sort((a, b) => (farm.crops[b] || 0) - (farm.crops[a] || 0))[0];
  if (!pick || (farm.crops[pick] || 0) < 1) return { ok: false, reason: 'Chưa có rau củ. Thu hoạch ở Nông Trại trước nhé!' };
  const wasAdult = pigIsAdult(pig);
  farm.crops[pick] -= 1;
  pig.feeds = (pig.feeds || 0) + 1;
  pig.lastFed = today;
  return { ok: true, cropId: pick, grewUp: !wasAdult && pigIsAdult(pig) };
}

// Heo lớn ủi đất tìm 1 Nấm cục mỗi ngày
export function digTruffle(farm, idx, today) {
  const pig = farm.ranch.pigs[idx];
  if (!pig) return { ok: false, reason: 'Không có heo này.' };
  if (!pigIsAdult(pig)) return { ok: false, reason: `${pig.name} còn nhỏ, cho ăn thêm ${PIG_FEEDS_TO_ADULT - pig.feeds} ngày nữa.` };
  if (pig.lastDig === today) return { ok: false, reason: `${pig.name} đã tìm nấm hôm nay.` };
  pig.lastDig = today;
  farm.crops.truffle = (farm.crops.truffle || 0) + 1;
  return { ok: true };
}

// Việc cần làm ở chuồng hôm nay (để hiện nút hành động)
export function ranchTodo(farm, today) {
  const pigs = farm.ranch.pigs;
  const hasCrop = Object.keys(FARM_SEEDS).some((id) => (farm.crops[id] || 0) > 0);
  return {
    hungry: pigs.filter((p) => p.lastFed !== today).length,
    canFeed: hasCrop && pigs.some((p) => p.lastFed !== today),
    dig: pigs.filter((p) => pigIsAdult(p) && p.lastDig !== today).length,
  };
}
