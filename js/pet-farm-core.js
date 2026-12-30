// Lõi Nông Trại Thảo Nguyên — mô-đun thuần để kiểm thử (không đụng DOM/3D).
// v1.79: luống rau + Bàn Chế Biến · v1.82: 12 luống Cuốc → Gieo → Tưới → Thu, trang trại heo
// v1.85: nông trại kiểu game thật —
//   - 13 loại cây: rau · củ · quả · nấm (luống) và cây ăn trái (Vườn Cây Ăn Trái, lớn theo ngày)
//   - Tưới hằng ngày: đất ẩm tới hết ngày; sang ngày mới đất khô → cây ngừng lớn tới khi được tưới lại
//   - Sâu bọ: mỗi ngày luống đang lớn có thể bị sâu; còn sâu thì cây ngừng lớn. Bắt sâu → 🐛 làm thức ăn cho gà
//   - Chăn nuôi 3 loài (heo · gà · bò): cho ăn mỗi ngày, lớn dần, sức khỏe giảm khi bỏ đói, ốm thì chữa bằng câu hỏi
//   - Sản phẩm hằng ngày (nấm cục · trứng · sữa) và xuất chuồng lấy thịt khi con vật đã lớn & khỏe
// Quy tắc dự án: nông trại không cộng tiền; EXP Linh Thú chỉ đến từ thu hoạch hoặc trả lời đúng câu hỏi.
import { PET_SPECIES } from './pet-data.js';
import { FARM_SEEDS } from './pet-world-core.js';

// v1.82.0: Nông Trại Nắng có 12 luống (4 cột × 3 hàng). Dữ liệu cũ 6 luống được giữ nguyên ở 6 ô đầu.
export const FARM_PLOT_COUNT = 12;
export const FARM_MAX_PLOTS = 24;
export const HAY_REGROW_MS = 5 * 60 * 1000;
export const HAY_CAP = 24;
export const ORCHARD_SLOTS = 4;

// Vòng đời 1 luống: null = cỏ chưa cuốc → { tilled } → gieo hạt (khô) → tưới (bắt đầu lớn) → chín → thu
// (sau khi thu, đất vẫn tơi: chỉ cần gieo lại). Luống cũ { seedId, plantedAt } được hiểu là đã gieo + đã tưới.
export const CROP_STAGES = Object.freeze(['Mầm', 'Cây non', 'Ra hoa', 'Chín']);
export const TREE_STAGES = Object.freeze(['Cây giống', 'Cây non', 'Cây trưởng thành']);
export const PEST_CHANCE = 0.35;

// Nông sản ngoài hạt giống: quả, sản phẩm chăn nuôi, thịt và sâu bắt được
export const EXTRA_CROPS = Object.freeze({
  hay: { id: 'hay', em: '🌾', name: 'Cỏ khô' },
  truffle: { id: 'truffle', em: '🌰', name: 'Nấm cục' },
  bug: { id: 'bug', em: '🐛', name: 'Sâu' },
  egg: { id: 'egg', em: '🥚', name: 'Trứng gà' },
  milk: { id: 'milk', em: '🥛', name: 'Sữa bò tươi' },
  pork: { id: 'pork', em: '🥓', name: 'Thịt heo' },
  chicken: { id: 'chicken', em: '🍗', name: 'Thịt gà' },
  beef: { id: 'beef', em: '🥩', name: 'Thịt bò' },
  apple: { id: 'apple', em: '🍎', name: 'Táo' },
  orange: { id: 'orange', em: '🍊', name: 'Cam' },
  mango: { id: 'mango', em: '🥭', name: 'Xoài' },
});
export const cropInfo = (id) => {
  const s = FARM_SEEDS[id];
  if (s) return { ...s, name: s.crop || s.name };
  return EXTRA_CROPS[id] || { id, em: '🌱', name: id };
};
// Hạt gieo được trên luống (không gồm cây ăn trái)
export const FIELD_SEED_IDS = Object.freeze(Object.values(FARM_SEEDS).filter((s) => s.cat !== 'tree').map((s) => s.id));
export const TREE_SEED_IDS = Object.freeze(Object.values(FARM_SEEDS).filter((s) => s.cat === 'tree').map((s) => s.id));
// Thứ tự hiển thị kho nông sản
export const PRODUCE_ORDER = Object.freeze([...FIELD_SEED_IDS, 'apple', 'orange', 'mango', 'truffle', 'egg', 'milk', 'pork', 'chicken', 'beef', 'bug', 'hay']);

// ============================================================
// CHĂN NUÔI 3 LOÀI
// ============================================================
export const RANCH_CAP = 4;
export const MAX_PIG_CATCH_PER_DAY = 2;
export const PIG_FEEDS_TO_ADULT = 3;
export const PIG_KINDS = Object.freeze([
  { id: 'pink', name: 'Heo Hồng', color: 0xf3a5b6 },
  { id: 'tan', name: 'Heo Rừng Nâu', color: 0xc8925b },
  { id: 'spot', name: 'Heo Đốm', color: 0xf1d3c4 },
]);
const PIG_NAMES = ['Mũm', 'Bông', 'Ủn', 'Mít', 'Bơ', 'Na', 'Sữa', 'Đậu'];
const CHICK_NAMES = ['Vàng', 'Mơ', 'Nắng', 'Cốm', 'Bắp', 'Chíp', 'Tép', 'Hạt'];
const COW_NAMES = ['Mây', 'Sữa', 'Bông', 'Kem', 'Sao', 'Đốm'];

// listKey: mảng trong farm.ranch · eat: món ăn được · perMeal: số món mỗi bữa · buyCost: số nông sản đổi lấy con giống
export const ANIMALS = Object.freeze({
  pig: {
    id: 'pig', listKey: 'pigs', name: 'Heo', em: '🐷', adultEm: '🐖', cap: RANCH_CAP, adultFeeds: PIG_FEEDS_TO_ADULT,
    product: 'truffle', productVerb: 'Nhặt nấm', meat: 'pork', meatQty: 3, eat: 'veg', perMeal: 1, buyCost: 0,
    names: PIG_NAMES, food: 'rau củ',
  },
  chicken: {
    id: 'chicken', listKey: 'chickens', name: 'Gà', em: '🐥', adultEm: '🐔', cap: 6, adultFeeds: 2,
    product: 'egg', productVerb: 'Nhặt trứng', meat: 'chicken', meatQty: 2, eat: 'grain', perMeal: 1, buyCost: 3,
    names: CHICK_NAMES, food: 'sâu hoặc ngô',
  },
  cow: {
    id: 'cow', listKey: 'cows', name: 'Bò', em: '🐮', adultEm: '🐄', cap: 3, adultFeeds: 4,
    product: 'milk', productVerb: 'Vắt sữa', meat: 'beef', meatQty: 4, eat: 'veg', perMeal: 2, buyCost: 6,
    names: COW_NAMES, food: 'cỏ khô hoặc rau củ (2 phần/bữa)',
  },
});
export const ANIMAL_IDS = Object.freeze(Object.keys(ANIMALS));

export const COOK_RECIPES = Object.freeze([
  { id: 'rec_rice',   outItem: 'food_rice',   qty: 1, name: 'Cơm nắm Linh Thú',   em: '🍙', need: { carrot: 2 } },
  { id: 'rec_salad',  outItem: 'food_salad',  qty: 2, name: 'Salad rau củ',       em: '🥗', need: { bokchoy: 1, tomato: 1 } },
  { id: 'rec_spinach', outItem: 'food_salad', qty: 1, name: 'Rau muống xào',      em: '🥬', need: { spinach: 2, onion: 1 } },
  { id: 'rec_burger', outItem: 'food_burger', qty: 1, name: 'Burger Thảo Nguyên', em: '🍔', need: { tomato: 2, carrot: 1 } },
  { id: 'rec_omelet', outItem: 'food_omelet', qty: 2, name: 'Trứng chiên hành',   em: '🍳', need: { egg: 2, onion: 1 } },
  { id: 'rec_meat',   outItem: 'food_meat',   qty: 1, name: 'Thịt nướng thơm',    em: '🍖', need: { corn: 2, tomato: 1 } },
  { id: 'rec_stew',   outItem: 'food_stew',   qty: 2, name: 'Thịt heo kho khoai', em: '🍲', need: { pork: 1, potato: 1 } },
  { id: 'rec_chicken', outItem: 'food_roast_chicken', qty: 2, name: 'Gà nướng mật ong', em: '🍗', need: { chicken: 1, corn: 1 } },
  { id: 'rec_steak',  outItem: 'food_dragon_steak', qty: 1, name: 'Bít tết bò khoai tây', em: '🥩', need: { beef: 1, potato: 1, onion: 1 } },
  { id: 'rec_pumpkin', outItem: 'food_pumpkin_soup', qty: 2, name: 'Súp bí ngô sữa',  em: '🥣', need: { pumpkin: 1, milk: 1 } },
  { id: 'rec_feast',  outItem: 'food_feast',  qty: 1, name: 'Tiệc Linh Quả',      em: '🍱', need: { shroom: 1, berry: 1, corn: 1 } },
  { id: 'rec_truffle', outItem: 'food_feast', qty: 2, name: 'Súp Nấm Cục',        em: '🍲', need: { truffle: 1, carrot: 1 } },
  { id: 'rec_milk',   outItem: 'water_milk',  qty: 1, name: 'Sữa linh quả',       em: '🥛', need: { berry: 2 } },
  { id: 'rec_freshmilk', outItem: 'water_milk', qty: 2, name: 'Sữa tươi tiệt trùng', em: '🍼', need: { milk: 2 } },
  { id: 'rec_juice',  outItem: 'water_juice', qty: 2, name: 'Nước ép táo',        em: '🧃', need: { apple: 2 } },
  { id: 'rec_orange', outItem: 'water_juice', qty: 2, name: 'Nước cam vắt',       em: '🍊', need: { orange: 2 } },
  { id: 'rec_smoothie', outItem: 'water_smoothie', qty: 2, name: 'Sinh tố xoài sữa', em: '🥭', need: { mango: 1, milk: 1 } },
]);

export const MEADOW_QUESTS = Object.freeze([
  { id: 'mq_wild',    em: '🌿', title: 'Thắng 2 trận Bụi Cỏ',   key: 'wildWins',   need: 2, rewardSeed: 'corn',   rewardQty: 2, petExp: 35 },
  { id: 'mq_harvest', em: '🥕', title: 'Thu hoạch 2 luống rau', key: 'harvests',   need: 2, rewardSeed: 'berry',  rewardQty: 2, petExp: 30 },
  { id: 'mq_cook',    em: '🍳', title: 'Chế biến 1 món ăn thú', key: 'cooked',     need: 1, rewardSeed: 'shroom', rewardQty: 1, petExp: 40 },
]);

// ============================================================
// NGÀY & GIỜ
// ============================================================
const pad2 = (n) => String(n).padStart(2, '0');
export const dayOf = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
// Mốc nửa đêm kết thúc ngày chứa `t` (đất tưới hôm nay ẩm tới lúc này)
export const endOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); };
const dayNum = (s) => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? Date.UTC(y, m - 1, d) / 86400000 : NaN; };
export const daysBetween = (a, b) => { const x = dayNum(a); const y = dayNum(b); return Number.isFinite(x) && Number.isFinite(y) ? Math.round(y - x) : 0; };

// ============================================================
// DỮ LIỆU & MIGRATION
// ============================================================
export function blankFarm(today = '') {
  return {
    starterGiven: true,
    seeds: { carrot: 2, tomato: 1, bokchoy: 2 },
    crops: {},
    fieldRows: 0,
    deliveryDay: '',
    plots: Array.from({ length: FARM_PLOT_COUNT }, () => null),
    orchard: Array.from({ length: ORCHARD_SLOTS }, () => null),
    wildDay: today,
    wildWins: 0,
    wildEggs: 0,
    harvests: 0,
    cooked: 0,
    healDay: '',
    claimedQuests: [],
    selSeed: 'carrot',
    ranch: { pigs: [], chickens: [], cows: [], catchDay: today, caught: 0, healthDay: today, hayAt: 0, calfDay: '', leadingCalf: false },
  };
}

const normAnimal = (a, today) => ({ feeds: 0, lastFed: '', lastDig: '', lastProduce: '', health: 100, sick: false, born: a.born || today, ...a });

function normalizeRanch(raw, today) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const list = (arr, cap) => (Array.isArray(arr) ? arr.filter((p) => p && typeof p === 'object').slice(0, cap) : []);
  const out = {
    pigs: list(r.pigs, RANCH_CAP).map((p) => normAnimal(p, today)),
    chickens: list(r.chickens, ANIMALS.chicken.cap).map((p) => normAnimal(p, today)),
    cows: list(r.cows, ANIMALS.cow.cap).map((p) => normAnimal(p, today)),
    catchDay: r.catchDay || today,
    caught: Number(r.caught) || 0,
    healthDay: r.healthDay || today,
    hayAt: Number(r.hayAt) || 0,
    calfDay: r.calfDay || '',
    leadingCalf: !!r.leadingCalf && (r.cows?.length || 0) < ANIMALS.cow.cap,
  };
  if (today && out.catchDay !== today) { out.catchDay = today; out.caught = 0; }
  return out;
}

export function normalizeFarm(raw, today = '') {
  const base = blankFarm(today);
  if (!raw || typeof raw !== 'object') return base;
  const fieldRows = Math.max(0, Math.min(3, Math.trunc(Number(raw.fieldRows) || 0)));
  const f = {
    ...base,
    ...raw,
    seeds: { ...(raw.starterGiven ? {} : base.seeds), ...(raw.seeds || {}) },
    crops: { ...(raw.crops || {}) },
    fieldRows,
    plots: Array.from({ length: FARM_PLOT_COUNT + fieldRows * 4 }, (_, i) => (Array.isArray(raw.plots) ? raw.plots[i] || null : null)),
    orchard: Array.from({ length: ORCHARD_SLOTS }, (_, i) => (Array.isArray(raw.orchard) ? raw.orchard[i] || null : null)),
    starterGiven: true,
    ranch: normalizeRanch(raw.ranch, today),
  };
  if (!FARM_SEEDS[f.selSeed] || FARM_SEEDS[f.selSeed].cat === 'tree') f.selSeed = 'carrot';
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

// ============================================================
// LUỐNG RAU: TƯỚI HẰNG NGÀY & SÂU BỌ
// ============================================================
// Thời gian đã lớn (ms): chỉ tính lúc đất còn ẩm và không có sâu.
// Luống cũ (trước v1.85) không có tickAt → lớn liên tục từ plantedAt như trước.
function grownOf(plot, now) {
  if (!plot.plantedAt) return 0;
  if (plot.tickAt == null) return Math.max(0, now - plot.plantedAt);
  if (plot.bugs > 0) return plot.grownMs || 0;
  const wetEnd = Math.min(now, plot.wetUntil ?? Infinity);
  return (plot.grownMs || 0) + Math.max(0, wetEnd - plot.tickAt);
}
// Chốt thời gian đã lớn tới `now` (trước khi đổi trạng thái luống)
function commitGrowth(plot, now) {
  if (!plot?.plantedAt) return;
  plot.grownMs = Math.min(plot.growMs || 0, grownOf(plot, now));
  plot.tickAt = now;
  if (plot.wetUntil == null) plot.wetUntil = endOfDay(now); // luống cũ: tính ẩm tới hết hôm nay
}

// Trạng thái hiện tại của 1 luống tại thời điểm `now`
// state: empty (cỏ) · tilled (đất tơi) · dry (đã gieo, chưa tưới lần nào) · growing · ready
// cờ: thirsty (đất khô, cây ngừng lớn) · bugs (số con sâu đang ăn lá)
export function plotStatus(plot, now = Date.now()) {
  if (!plot) return { state: 'empty', pct: 0, leftMs: 0, stage: -1 };
  if (!plot.seedId) return { state: 'tilled', pct: 0, leftMs: 0, stage: -1, wet: (plot.wetUntil || 0) > now };
  const seed = FARM_SEEDS[plot.seedId];
  if (!plot.plantedAt) return { state: 'dry', pct: 0, leftMs: plot.growMs || 0, stage: 0, seed, thirsty: true, bugs: 0 };
  const total = Math.max(1000, plot.growMs || 60000);
  const grown = Math.min(total, grownOf(plot, now));
  const leftMs = Math.max(0, total - grown);
  const pct = Math.min(100, Math.round((grown / total) * 100));
  const stage = leftMs <= 0 ? 3 : pct >= 66 ? 2 : pct >= 33 ? 1 : 0;
  const ready = leftMs <= 0;
  const thirsty = !ready && plot.tickAt != null && (plot.wetUntil ?? Infinity) <= now;
  return { state: ready ? 'ready' : 'growing', pct, leftMs, stage, seed, thirsty, bugs: ready ? 0 : (plot.bugs || 0) };
}

// Bước tiếp theo của luống (để nút hành động trong thế giới biết hiện gì)
export function nextPlotStep(plot, now = Date.now()) {
  const st = plotStatus(plot, now);
  if (st.state === 'growing' && st.bugs > 0) return 'pest';
  if (st.state === 'growing' && st.thirsty) return 'water';
  return { empty: 'till', tilled: 'sow', dry: 'water', growing: 'boost', ready: 'harvest' }[st.state];
}

// ⛏️ Cuốc đất cỏ thành luống
export function tillPlot(farm, idx) {
  if (idx < 0 || idx >= farm.plots.length) return { ok: false, reason: 'Ô đất không hợp lệ.' };
  if (farm.plots[idx]) return { ok: false, reason: 'Luống này đã được cuốc.' };
  farm.plots[idx] = { tilled: true };
  return { ok: true };
}

// 🌱 Gieo hạt lên luống đã cuốc. Đất đã tưới hôm nay thì hạt nảy mầm ngay.
export function sowPlot(farm, idx, seedId, { slots = [], now = Date.now() } = {}) {
  const seed = FARM_SEEDS[seedId];
  if (!seed) return { ok: false, reason: 'Hạt giống không hợp lệ.' };
  if (seed.cat === 'tree') return { ok: false, reason: 'Cây ăn trái trồng ở Vườn Cây Ăn Trái nhé.' };
  const plot = farm.plots[idx];
  if (!plot) return { ok: false, reason: 'Hãy cuốc đất trước khi gieo.' };
  if (plot.seedId) return { ok: false, reason: 'Luống này đã có hạt.' };
  if ((farm.seeds[seedId] || 0) < 1) return { ok: false, reason: `Hết ${seed.name}. Thắng trận Bụi Cỏ để có thêm hạt!` };
  const bonus = farmBonusOfPets(slots);
  farm.seeds[seedId] -= 1;
  const growMs = Math.round(seed.growMin * 60 * 1000 * bonus.timeMul);
  const wet = (plot.wetUntil || 0) > now;
  farm.plots[idx] = wet
    ? { tilled: true, seedId, plantedAt: now, tickAt: now, grownMs: 0, wetUntil: plot.wetUntil, growMs, boosts: 0 }
    : { tilled: true, seedId, plantedAt: 0, growMs, boosts: 0 };
  return { ok: true, sprouted: wet };
}

// 💧 Tưới: đất ẩm tới hết hôm nay, cây lớn theo thời gian thực. Mỗi ngày tưới 1 lần.
export function waterPlot(farm, idx, now = Date.now()) {
  const plot = farm.plots[idx];
  if (!plot?.seedId) return { ok: false, reason: 'Chưa có hạt để tưới.' };
  const st = plotStatus(plot, now);
  if (st.state === 'ready') return { ok: false, reason: 'Rau đã chín, thu hoạch thôi!' };
  if (plot.plantedAt && !st.thirsty) return { ok: false, reason: 'Luống đã tưới hôm nay rồi.' };
  if (!plot.plantedAt) {
    plot.plantedAt = now;
    plot.grownMs = 0;
  } else {
    commitGrowth(plot, now);
  }
  plot.tickAt = now;
  plot.wetUntil = endOfDay(now);
  return { ok: true, leftMs: plotStatus(plot, now).leftMs };
}

// Gieo + tưới một lần (giữ cho dữ liệu/kiểm thử cũ)
export function plantOnPlot(farm, idx, seedId, { slots = [], now = Date.now() } = {}) {
  const seed = FARM_SEEDS[seedId];
  if (!seed || seed.cat === 'tree') return { ok: false, reason: 'Hạt giống không hợp lệ.' };
  if (idx < 0 || idx >= farm.plots.length) return { ok: false, reason: 'Ô đất không hợp lệ.' };
  if (farm.plots[idx]?.seedId) return { ok: false, reason: 'Ô đất này đang có cây trồng.' };
  if ((farm.seeds[seedId] || 0) < 1) return { ok: false, reason: 'Bạn không còn hạt giống loại này.' };
  const bonus = farmBonusOfPets(slots);
  const growMs = Math.round(seed.growMin * 60 * 1000 * bonus.timeMul);
  farm.seeds[seedId] -= 1;
  farm.plots[idx] = { tilled: true, seedId, plantedAt: now, tickAt: now, grownMs: 0, wetUntil: endOfDay(now), growMs, boosts: 0 };
  return { ok: true, growMs, bonus };
}

// 📖 Bón phân sau khi trả lời đúng câu từ vựng (rút ngắn 60% thời gian còn lại; lần 2 chín ngay!)
export function waterBoostPlot(farm, idx, now = Date.now()) {
  const plot = farm.plots[idx];
  if (!plot?.seedId) return { ok: false, reason: 'Ô đất đang trống.' };
  if (!plot.plantedAt) return { ok: false, reason: 'Tưới nước cho luống trước đã.' };
  const st = plotStatus(plot, now);
  if (st.state === 'ready') return { ok: false, reason: 'Rau đã chín rồi, thu hoạch ngay thôi!' };
  commitGrowth(plot, now);
  const boosts = (plot.boosts || 0) + 1;
  plot.grownMs = boosts >= 2 ? plot.growMs : Math.min(plot.growMs, plot.grownMs + Math.round(st.leftMs * 0.6));
  plot.boosts = boosts;
  const after = plotStatus(plot, now);
  return { ok: true, readyNow: after.state === 'ready', leftMs: after.leftMs };
}

// 🐛 Mỗi ngày (lần đầu mở nông trại) luống đang lớn có thể bị sâu. Trả về các luống vừa bị sâu.
export function rollPests(farm, now = Date.now(), rng = Math.random) {
  const today = dayOf(now);
  const hit = [];
  farm.plots.forEach((plot, i) => {
    if (!plot?.seedId || !plot.plantedAt || plot.pestDay === today) return;
    const st = plotStatus(plot, now);
    if (st.state !== 'growing' || st.bugs > 0) return;
    plot.pestDay = today;
    if (st.pct < 10 || rng() >= PEST_CHANCE) return;
    commitGrowth(plot, now);
    plot.bugs = 1 + Math.floor(rng() * 3);
    hit.push(i);
  });
  return hit;
}

// Bắt sâu: cây lớn tiếp, sâu cất vào kho làm thức ăn cho gà
export function catchBugs(farm, idx, now = Date.now()) {
  const plot = farm.plots[idx];
  const n = plot?.bugs || 0;
  if (!n) return { ok: false, reason: 'Luống này không có sâu.' };
  plot.bugs = 0;
  plot.tickAt = now; // thời gian bị sâu không được tính là lớn
  farm.crops.bug = (farm.crops.bug || 0) + n;
  return { ok: true, n };
}

// Thu hoạch luống đã chín: số lượng theo loại cây (yieldQty), hệ Thảo có cơ hội x2
export function harvestPlot(farm, idx, { slots = [], now = Date.now(), rng = Math.random } = {}) {
  const plot = farm.plots[idx];
  if (!plot) return { ok: false, reason: 'Ô đất đang trống.' };
  const st = plotStatus(plot, now);
  if (st.state !== 'ready') return { ok: false, reason: 'Cây chưa chín!' };
  const bonus = farmBonusOfPets(slots);
  const doubled = bonus.doubleChance > 0 && rng() < bonus.doubleChance;
  const [lo, hi] = FARM_SEEDS[plot.seedId]?.yieldQty || [1, 1];
  const base = lo + Math.min(hi - lo, Math.floor(rng() * (hi - lo + 1)));
  const qty = base * (doubled ? 2 : 1);
  const seedId = plot.seedId;
  farm.crops[seedId] = (farm.crops[seedId] || 0) + qty;
  farm.plots[idx] = { tilled: true, ...(plot.wetUntil > now ? { wetUntil: plot.wetUntil } : {}) }; // đất vẫn tơi (và còn ẩm nếu đã tưới hôm nay)
  farm.harvests = (farm.harvests || 0) + 1;
  const petExp = Math.round(18 * bonus.expMul);
  return { ok: true, seedId, qty, doubled, petExp };
}

// ============================================================
// VƯỜN CÂY ĂN TRÁI: lớn theo số ngày được tưới, trưởng thành thì mỗi ngày tưới cho 1 lứa quả
// ============================================================
export function treeStatus(tree, today) {
  if (!tree) return { state: 'empty' };
  const seed = FARM_SEEDS[tree.seedId];
  const need = seed?.growDays || 2;
  const days = tree.waterDays || 0;
  const stage = days >= need ? 2 : days >= 1 ? 1 : 0;
  const watered = tree.lastWater === today;
  const fruiting = stage === 2 && watered && tree.lastPick !== today;
  return { state: stage === 2 ? 'adult' : 'young', stage, seed, need, days, watered, fruiting, fruit: seed?.fruit };
}

export function nextTreeStep(tree, today) {
  const st = treeStatus(tree, today);
  if (st.state === 'empty') return 'plant';
  if (st.fruiting) return 'pick';
  if (!st.watered) return 'water';
  return 'wait';
}

export function plantTree(farm, slot, seedId, today) {
  const seed = FARM_SEEDS[seedId];
  if (!seed || seed.cat !== 'tree') return { ok: false, reason: 'Đây không phải cây giống ăn trái.' };
  if (slot < 0 || slot >= ORCHARD_SLOTS) return { ok: false, reason: 'Hố trồng không hợp lệ.' };
  if (farm.orchard[slot]) return { ok: false, reason: 'Hố này đã có cây.' };
  if ((farm.seeds[seedId] || 0) < 1) return { ok: false, reason: `Hết ${seed.name}. Thắng trận ở Rừng Sương Mù hoặc Đỉnh Bão Tố để có thêm!` };
  farm.seeds[seedId] -= 1;
  farm.orchard[slot] = { seedId, plantedDay: today, waterDays: 0, lastWater: '', lastPick: '' };
  return { ok: true };
}

export function waterTree(farm, slot, today) {
  const t = farm.orchard[slot];
  if (!t) return { ok: false, reason: 'Hố này chưa có cây.' };
  if (t.lastWater === today) return { ok: false, reason: 'Cây đã được tưới hôm nay.' };
  const before = treeStatus(t, today).stage;
  t.lastWater = today;
  t.waterDays = (t.waterDays || 0) + 1;
  const after = treeStatus(t, today);
  return { ok: true, grewUp: before < 2 && after.stage === 2, fruiting: after.fruiting, left: Math.max(0, after.need - after.days) };
}

export function pickFruit(farm, slot, today, rng = Math.random) {
  const t = farm.orchard[slot];
  const st = treeStatus(t, today);
  if (!st.fruiting) return { ok: false, reason: st.stage < 2 ? 'Cây chưa đủ lớn để ra quả.' : 'Tưới cây hôm nay để cây ra quả nhé.' };
  const [lo, hi] = st.seed.yieldQty || [2, 3];
  const qty = lo + Math.min(hi - lo, Math.floor(rng() * (hi - lo + 1)));
  t.lastPick = today;
  farm.crops[st.fruit] = (farm.crops[st.fruit] || 0) + qty;
  farm.harvests = (farm.harvests || 0) + 1;
  return { ok: true, fruit: st.fruit, qty, petExp: 12 };
}

// ============================================================
// BẾP: nấu nông sản thành đồ ăn Linh Thú
// ============================================================
export function canCookRecipe(farm, recipeId) {
  const rec = COOK_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return false;
  return Object.entries(rec.need).every(([cropId, q]) => (farm.crops[cropId] || 0) >= q);
}

export function cookRecipe(farm, recipeId) {
  const rec = COOK_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return { ok: false, reason: 'Công thức không tồn tại.' };
  if (!canCookRecipe(farm, recipeId)) return { ok: false, reason: 'Chưa đủ nguyên liệu để chế biến.' };
  for (const [cropId, q] of Object.entries(rec.need)) {
    farm.crops[cropId] -= q;
  }
  farm.cooked = (farm.cooked || 0) + 1;
  return { ok: true, recipe: rec, outItem: rec.outItem, qty: rec.qty };
}

// ============================================================
// CHĂN NUÔI CHUNG CHO 3 LOÀI
// ============================================================
const listOf = (farm, type) => farm.ranch[ANIMALS[type]?.listKey] || [];
export const animalIsAdult = (type, a) => (a?.feeds || 0) >= (ANIMALS[type]?.adultFeeds || 3);
export const pigIsAdult = (pig) => animalIsAdult('pig', pig);

// Món ăn được: heo/bò ăn rau củ trên luống (ưu tiên loại nhiều nhất), gà ăn sâu trước rồi tới ngô
function pickFood(farm, type) {
  const A = ANIMALS[type];
  if (A.eat === 'grain') return ['bug', 'corn'].filter((id) => (farm.crops[id] || 0) > 0);
  const veg = FIELD_SEED_IDS.filter((id) => (farm.crops[id] || 0) > 0).sort((a, b) => (farm.crops[b] || 0) - (farm.crops[a] || 0));
  return type === 'cow' && farm.crops.hay > 0 ? ['hay', ...veg] : veg;
}
const foodCount = (farm, type) => pickFood(farm, type).reduce((s, id) => s + (farm.crops[id] || 0), 0);

export function feedAnimal(farm, type, idx, today, cropId = null) {
  const A = ANIMALS[type];
  const a = listOf(farm, type)[idx];
  if (!A || !a) return { ok: false, reason: 'Không có con vật này.' };
  if (a.lastFed === today) return { ok: false, reason: `${a.name} đã no hôm nay.` };
  const foods = cropId ? [cropId] : pickFood(farm, type);
  if (foodCount(farm, type) < A.perMeal && !cropId) return { ok: false, reason: `Chưa đủ ${A.food} cho ${a.name}.` };
  if (cropId && (farm.crops[cropId] || 0) < A.perMeal) return { ok: false, reason: `Chưa đủ ${cropInfo(cropId).name}.` };
  const used = [];
  let need = A.perMeal;
  for (const id of foods) {
    while (need > 0 && (farm.crops[id] || 0) > 0) { farm.crops[id] -= 1; used.push(id); need--; }
    if (!need) break;
  }
  const wasAdult = animalIsAdult(type, a);
  if (!a.sick) a.feeds = (a.feeds || 0) + 1; // con ốm ăn được nhưng không lớn thêm
  a.lastFed = today;
  a.health = Math.min(100, (a.health ?? 100) + 10);
  return { ok: true, cropId: used[0], used, grewUp: !wasAdult && animalIsAdult(type, a) };
}
export const feedPig = (farm, idx, today, cropId = null) => feedAnimal(farm, 'pig', idx, today, cropId);

// Sản phẩm hằng ngày: heo lớn ủi ra nấm cục · gà đẻ trứng · bò cho sữa (con ốm thì không)
export function collectProduct(farm, type, idx, today) {
  const A = ANIMALS[type];
  const a = listOf(farm, type)[idx];
  if (!A || !a) return { ok: false, reason: 'Không có con vật này.' };
  if (!animalIsAdult(type, a)) return { ok: false, reason: `${a.name} còn nhỏ, cho ăn thêm ${A.adultFeeds - (a.feeds || 0)} ngày nữa.` };
  if (a.sick) return { ok: false, reason: `${a.name} đang ốm, chữa bệnh trước đã.` };
  const last = type === 'pig' ? a.lastDig : a.lastProduce;
  if (last === today) return { ok: false, reason: `${a.name} đã cho ${cropInfo(A.product).name.toLowerCase()} hôm nay.` };
  if (type === 'pig') a.lastDig = today; else a.lastProduce = today;
  farm.crops[A.product] = (farm.crops[A.product] || 0) + 1;
  return { ok: true, product: A.product };
}
export const digTruffle = (farm, idx, today) => collectProduct(farm, 'pig', idx, today);

// Kiểm tra sức khỏe mỗi ngày: bỏ đói ngày nào thì mất 25 sức khỏe; dưới 50 là ốm.
// Con khỏe vẫn có 6% khả năng bị cảm mỗi ngày (cần khám & chữa).
export function ranchDaily(farm, today, rng = Math.random) {
  const r = farm.ranch;
  if (!today || r.healthDay === today) return { sickNew: [] };
  const prev = r.healthDay || today;
  const sickNew = [];
  for (const type of ANIMAL_IDS) {
    for (const a of listOf(farm, type)) {
      const lastMeal = a.lastFed || a.born || prev;
      const hungryDays = Math.max(0, Math.min(4, daysBetween(lastMeal, today) - 1));
      const wasSick = a.sick;
      if (hungryDays > 0) a.health = Math.max(0, (a.health ?? 100) - 25 * hungryDays);
      if ((a.health ?? 100) < 50) a.sick = true;
      else if (!a.sick && rng() < 0.06) { a.sick = true; a.health = Math.min(a.health ?? 100, 70); }
      if (a.sick && !wasSick) sickNew.push({ type, name: a.name });
    }
  }
  r.healthDay = today;
  return { sickNew };
}

// Chữa bệnh (sau khi trả lời đúng câu hỏi ở chuồng): khỏi ốm, đầy sức khỏe
export function treatAnimal(farm, type, idx) {
  const a = listOf(farm, type)[idx];
  if (!a) return { ok: false, reason: 'Không có con vật này.' };
  if (!a.sick && (a.health ?? 100) >= 100) return { ok: false, reason: `${a.name} đang khỏe mạnh.` };
  a.sick = false;
  a.health = 100;
  return { ok: true };
}

// Xuất chuồng lấy thịt: chỉ khi con vật đã lớn và khỏe mạnh
export function butcherAnimal(farm, type, idx) {
  const A = ANIMALS[type];
  const list = listOf(farm, type);
  const a = list[idx];
  if (!A || !a) return { ok: false, reason: 'Không có con vật này.' };
  if (!animalIsAdult(type, a)) return { ok: false, reason: `${a.name} còn nhỏ, chưa xuất chuồng được.` };
  if (a.sick) return { ok: false, reason: `${a.name} đang ốm, chữa khỏi trước đã.` };
  list.splice(idx, 1);
  farm.crops[A.meat] = (farm.crops[A.meat] || 0) + A.meatQty;
  return { ok: true, meat: A.meat, qty: A.meatQty, name: a.name };
}

// Đổi nông sản lấy con giống (gà con, bê) ở chuồng
export function buyAnimal(farm, type, now = Date.now()) {
  const A = ANIMALS[type];
  if (type === 'cow' && farm.ranch.leadingCalf) return { ok: false, reason: 'Hãy đưa bê về chuồng trước.' };
  if (!A || !A.buyCost) return { ok: false, reason: 'Con giống này không đổi được.' };
  const list = listOf(farm, type);
  if (list.length >= A.cap) return { ok: false, reason: `Chuồng ${A.name.toLowerCase()} đã đủ ${A.cap} con.` };
  const pool = FIELD_SEED_IDS.filter((id) => (farm.crops[id] || 0) > 0).sort((a, b) => (farm.crops[b] || 0) - (farm.crops[a] || 0));
  const have = pool.reduce((s, id) => s + (farm.crops[id] || 0), 0);
  if (have < A.buyCost) return { ok: false, reason: `Cần ${A.buyCost} nông sản rau củ quả để đổi (đang có ${have}).` };
  let need = A.buyCost;
  for (const id of pool) { while (need > 0 && (farm.crops[id] || 0) > 0) { farm.crops[id] -= 1; need--; } }
  const today = dayOf(now);
  const name = A.names[(Math.floor(now / 1000) + list.length * 3) % A.names.length];
  const a = normAnimal({ id: `${type}_${now.toString(36)}`, name, born: today }, today);
  list.push(a);
  return { ok: true, animal: a };
}

// ============================================================
// TRANG TRẠI HEO: bắt heo rừng (v1.82.0)
// ============================================================
export function canCatchPig(farm) {
  const r = farm.ranch;
  if (r.pigs.length >= RANCH_CAP) return { ok: false, reason: `Chuồng đã đủ ${RANCH_CAP} con.` };
  if (r.caught >= MAX_PIG_CATCH_PER_DAY) return { ok: false, reason: `Hôm nay đã bắt ${MAX_PIG_CATCH_PER_DAY} con, mai quay lại nhé!` };
  return { ok: true };
}

export function catchPig(farm, kindId, now = Date.now()) {
  const can = canCatchPig(farm);
  if (!can.ok) return can;
  const kind = PIG_KINDS.find((k) => k.id === kindId) || PIG_KINDS[0];
  const r = farm.ranch;
  const name = PIG_NAMES[(now / 1000 + r.pigs.length * 3) % PIG_NAMES.length | 0];
  const pig = normAnimal({ id: `pig_${now.toString(36)}`, kind: kind.id, name, caughtAt: now, born: dayOf(now) }, dayOf(now));
  r.pigs.push(pig);
  r.caught += 1;
  return { ok: true, pig };
}

// Việc cần làm ở chuồng heo hôm nay (giữ dạng cũ cho nút hành động)
export function ranchTodo(farm, today) {
  const pigs = farm.ranch.pigs;
  const hasCrop = FIELD_SEED_IDS.some((id) => (farm.crops[id] || 0) > 0);
  return {
    hungry: pigs.filter((p) => p.lastFed !== today).length,
    canFeed: hasCrop && pigs.some((p) => p.lastFed !== today),
    dig: pigs.filter((p) => pigIsAdult(p) && !p.sick && p.lastDig !== today).length,
  };
}

// Việc hôm nay của 1 loài: đói / đủ thức ăn / sản phẩm chờ nhặt / con ốm
export function animalTodo(farm, type, today) {
  const A = ANIMALS[type];
  const list = listOf(farm, type);
  const hungry = list.filter((a) => a.lastFed !== today).length;
  return {
    count: list.length,
    hungry,
    canFeed: hungry > 0 && foodCount(farm, type) >= A.perMeal,
    ready: list.filter((a) => animalIsAdult(type, a) && !a.sick && (type === 'pig' ? a.lastDig : a.lastProduce) !== today).length,
    sick: list.filter((a) => a.sick).length,
  };
}

export function cutHay(farm, now = Date.now()) {
  if (farm.ranch.hayAt > now) return { ok: false, reason: 'Cỏ đang mọc lại.' };
  const qty = Math.min(6, HAY_CAP - (farm.crops.hay || 0));
  if (qty <= 0) return { ok: false, reason: 'Kho cỏ đã đầy.' };
  farm.crops.hay = (farm.crops.hay || 0) + qty;
  farm.ranch.hayAt = now + HAY_REGROW_MS;
  return { ok: true, qty };
}

export function lureCalf(farm, today) {
  const r = farm.ranch;
  if (r.leadingCalf || r.calfDay === today || r.cows.length >= ANIMALS.cow.cap) return false;
  if (!(farm.crops.hay > 0)) return false;
  farm.crops.hay--;
  r.leadingCalf = true;
  r.calfDay = today;
  return true;
}

export function settleCalf(farm, today) {
  const r = farm.ranch;
  if (!r.leadingCalf || r.cows.length >= ANIMALS.cow.cap) return null;
  const name = COW_NAMES[(r.cows.length + dayNum(today)) % COW_NAMES.length];
  const calf = normAnimal({ id: 'calf_' + r.calfDay, name }, today);
  r.leadingCalf = false;
  r.cows.push(calf);
  return calf;
}

export function waterRow(farm, idx, now = Date.now()) {
  const start = Math.floor(idx / 4) * 4;
  const changed = [];
  for (let i = start; i < start + 4; i++) {
    if (nextPlotStep(farm.plots[i], now) === 'water' && waterPlot(farm, i, now).ok) changed.push(i);
  }
  return changed;
}

// Đơn hàng chợ làng đổi rau lấy hạt, ba chuyến đầu khai hoang thêm từng hàng.
export function deliverCrops(farm, today) {
  if (farm.deliveryDay === today) return { ok: false, reason: 'Hôm nay đã giao hàng.' };
  const pool = pickFood(farm, 'pig');
  if (foodCount(farm, 'pig') < 3) return { ok: false, reason: 'Cần 3 rau củ để giao hàng.' };
  let need = 3;
  for (const id of pool) {
    const n = Math.min(need, farm.crops[id]);
    farm.crops[id] -= n;
    need -= n;
    if (!need) break;
  }
  farm.deliveryDay = today;
  const seed = FIELD_SEED_IDS[dayNum(today) % FIELD_SEED_IDS.length];
  farm.seeds[seed] = (farm.seeds[seed] || 0) + 4;
  const expanded = farm.plots.length < FARM_MAX_PLOTS;
  if (expanded) {
    farm.fieldRows++;
    farm.plots.push(null, null, null, null);
  }
  return { ok: true, seed, expanded };
}
