// Lõi Vườn Rau Củ 3D & Bàn Chế Biến Đồ Ăn Linh Thú (Phase 27B · v1.79.0) — mô-đun thuần để kiểm thử.
// - 6 luống đất: trồng hạt giống, lớn theo thời gian thực + trả lời 2 câu từ vựng để tưới tăng tốc chín
// - Linh Thú trong vườn hỗ trợ theo hệ (Thủy -25% thời gian, Thảo +35% cơ hội x2, Quang +15% EXP)
// - Bàn Chế Biến gộp rau củ thu hoạch thành đồ ăn/nước uống đưa thẳng vào petBag
// - 3 Nhiệm vụ Thảo Nguyên hàng ngày (Phase 27C)
import { PET_SPECIES } from './pet-data.js';
import { FARM_SEEDS } from './pet-world-core.js';

export const FARM_PLOT_COUNT = 6;

export const COOK_RECIPES = Object.freeze([
  { id: 'rec_rice',   outItem: 'food_rice',   qty: 1, name: 'Cơm nắm Linh Thú',   em: '🍙', need: { carrot: 2 } },
  { id: 'rec_burger', outItem: 'food_burger', qty: 1, name: 'Burger Thảo Nguyên', em: '🍔', need: { tomato: 2, carrot: 1 } },
  { id: 'rec_meat',   outItem: 'food_meat',   qty: 1, name: 'Thịt nướng thơm',    em: '🍖', need: { corn: 2, tomato: 1 } },
  { id: 'rec_milk',   outItem: 'water_milk',  qty: 1, name: 'Sữa linh quả',       em: '🥛', need: { berry: 2 } },
  { id: 'rec_feast',  outItem: 'food_feast',  qty: 1, name: 'Tiệc Linh Quả',      em: '🍱', need: { shroom: 1, berry: 1, corn: 1 } },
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
  };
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
  };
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
export function plotStatus(plot, now = Date.now()) {
  if (!plot || !plot.seedId) return { state: 'empty', pct: 0, leftMs: 0 };
  const elapsed = Math.max(0, now - (plot.plantedAt || 0));
  const total = Math.max(1000, plot.growMs || 60000);
  const leftMs = Math.max(0, total - elapsed);
  const pct = Math.min(100, Math.round((elapsed / total) * 100));
  return { state: leftMs <= 0 ? 'ready' : 'growing', pct, leftMs, seed: FARM_SEEDS[plot.seedId] };
}

// Trồng hạt vào luống `idx`
export function plantOnPlot(farm, idx, seedId, { slots = [], now = Date.now() } = {}) {
  const seed = FARM_SEEDS[seedId];
  if (!seed) return { ok: false, reason: 'Hạt giống không hợp lệ.' };
  if (idx < 0 || idx >= FARM_PLOT_COUNT) return { ok: false, reason: 'Ô đất không hợp lệ.' };
  if (farm.plots[idx]) return { ok: false, reason: 'Ô đất này đang có cây trồng.' };
  if ((farm.seeds[seedId] || 0) < 1) return { ok: false, reason: 'Bạn không còn hạt giống loại này.' };

  const bonus = farmBonusOfPets(slots);
  const growMs = Math.round(seed.growMin * 60 * 1000 * bonus.timeMul);
  farm.seeds[seedId] -= 1;
  farm.plots[idx] = { seedId, plantedAt: now, growMs, boosts: 0 };
  return { ok: true, growMs, bonus };
}

// Tưới tăng tốc sau khi trả lời đúng 2 câu từ vựng (rút ngắn 60% thời gian còn lại; lần 2 chín ngay!)
export function waterBoostPlot(farm, idx, now = Date.now()) {
  const plot = farm.plots[idx];
  if (!plot) return { ok: false, reason: 'Ô đất đang trống.' };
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
  farm.plots[idx] = null;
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
