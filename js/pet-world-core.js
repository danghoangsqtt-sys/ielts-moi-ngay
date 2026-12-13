// Lõi Thảo Nguyên Linh Thú HD-2.5D (Phase 27A · v1.78.0) — mô-đun thuần để kiểm thử.
// Gồm: 3 khu Bụi Cỏ Hoang Dã (Tall Grass), danh mục hạt giống rau củ (cho 27B),
// bộ sinh đụng độ 20 loài Linh Thú, tính sát thương & phần thưởng (không bắt trực tiếp · D2).
import { PET_SPECIES, ALL_SPECIES_LIST, PET_ELEMENTS } from './pet-data.js';
import { petDisplayInfo, createPetInstance } from './pet-engine.js';
import { elemMultiplier, makeFighter } from './pet-pvp-core.js';
import { wildSpeciesForZone, wildSkillsAt, wildImgFilter } from './pet-wild-species.js';

export const MAX_WILD_EGGS_PER_DAY = 1;
export const MAX_WILD_REWARDS_PER_DAY = 12;
// v1.83.0: tỉ lệ gặp loài hoang dã riêng của bãi cỏ (30 loài mới) thay vì 20 loài nuôi được
export const WILD_SPECIES_CHANCE = 0.7;

// v1.85.0: danh mục cây trồng kiểu game nông trại. cat: rau · cu (củ) · qua (quả) · nam (nấm) · tree (cây ăn trái).
// growMin: phút đất ẩm cần để chín (đất khô hoặc có sâu thì cây ngừng lớn) · yieldQty: [ít, nhiều]
// Cây ăn trái (tree) trồng ở Vườn Cây Ăn Trái: lớn theo SỐ NGÀY được tưới; trưởng thành thì ngày nào tưới cũng cho quả.
export const FARM_SEEDS = Object.freeze({
  bokchoy: { id: 'bokchoy', em: '🥬', name: 'Hạt Cải xanh', crop: 'Cải xanh', cat: 'rau', growMin: 8, yieldQty: [1, 2], rarity: 'common' },
  spinach: { id: 'spinach', em: '🌿', name: 'Hạt Rau muống', crop: 'Rau muống', cat: 'rau', growMin: 10, yieldQty: [1, 2], rarity: 'common' },
  carrot:  { id: 'carrot', em: '🥕', name: 'Hạt Cà rốt', crop: 'Cà rốt', cat: 'cu', growMin: 12, yieldQty: [1, 1], yield: 'food_rice', rarity: 'common' },
  onion:   { id: 'onion', em: '🧅', name: 'Hạt Hành tây', crop: 'Hành tây', cat: 'cu', growMin: 16, yieldQty: [1, 2], rarity: 'common' },
  potato:  { id: 'potato', em: '🥔', name: 'Củ giống Khoai tây', crop: 'Khoai tây', cat: 'cu', growMin: 22, yieldQty: [2, 3], rarity: 'rare' },
  tomato:  { id: 'tomato', em: '🍅', name: 'Hạt Cà chua', crop: 'Cà chua', cat: 'qua', growMin: 18, yieldQty: [1, 2], yield: 'food_burger', rarity: 'common' },
  corn:    { id: 'corn', em: '🌽', name: 'Hạt Ngô ngọt', crop: 'Ngô ngọt', cat: 'qua', growMin: 25, yieldQty: [1, 2], yield: 'food_meat', rarity: 'rare' },
  berry:   { id: 'berry', em: '🍓', name: 'Hạt Dâu Linh Quả', crop: 'Dâu tây', cat: 'qua', growMin: 35, yieldQty: [1, 2], yield: 'water_milk', rarity: 'rare' },
  pumpkin: { id: 'pumpkin', em: '🎃', name: 'Hạt Bí ngô', crop: 'Bí ngô', cat: 'qua', growMin: 40, yieldQty: [1, 1], rarity: 'epic' },
  shroom:  { id: 'shroom', em: '🍄', name: 'Bào tử Nấm Sáng', crop: 'Nấm sáng', cat: 'nam', growMin: 45, yieldQty: [1, 2], yield: 'food_feast', rarity: 'epic' },
  tree_apple:  { id: 'tree_apple', em: '🍎', name: 'Cây giống Táo', crop: 'Táo', fruit: 'apple', cat: 'tree', growDays: 2, yieldQty: [2, 3], rarity: 'rare' },
  tree_orange: { id: 'tree_orange', em: '🍊', name: 'Cây giống Cam', crop: 'Cam', fruit: 'orange', cat: 'tree', growDays: 2, yieldQty: [2, 3], rarity: 'rare' },
  tree_mango:  { id: 'tree_mango', em: '🥭', name: 'Cây giống Xoài', crop: 'Xoài', fruit: 'mango', cat: 'tree', growDays: 3, yieldQty: [2, 4], rarity: 'epic' },
});
export const SEED_CATS = Object.freeze({ rau: '🥬 Rau', cu: '🥕 Củ', qua: '🍅 Quả', nam: '🍄 Nấm', tree: '🌳 Cây ăn trái' });

// 3 khu bụi cỏ trên bản đồ (tọa độ thế giới 3D: x, z, bán kính nửa w/d)
export const GRASS_ZONES = Object.freeze([
  {
    id: 'meadow', name: 'Thảo Nguyên Xanh', band: 'Band 4.0–5.0', diff: 'de',
    em: '🌿', color: '#22c55e', lvMin: 2, lvMax: 14,
    x: -9.5, z: -7.5, hw: 5.2, hd: 4.0,
    expWin: 38, eggChance: 0.03,
    seeds: ['carrot', 'tomato', 'bokchoy', 'spinach', 'onion'],
    foods: ['food_rice', 'water_spring'],
  },
  {
    id: 'forest', name: 'Rừng Sương Mù', band: 'Band 5.5–6.5', diff: 'vua',
    em: '🌲', color: '#0d9488', lvMin: 15, lvMax: 42,
    x: 9.5, z: -8.5, hw: 5.2, hd: 4.2,
    expWin: 68, eggChance: 0.06,
    seeds: ['tomato', 'corn', 'berry', 'potato', 'onion', 'tree_apple', 'tree_orange'],
    foods: ['food_burger', 'food_meat', 'water_milk'],
  },
  {
    id: 'storm', name: 'Đỉnh Bão Tố', band: 'Band 7.0+', diff: 'kho',
    em: '⚡', color: '#7c3aed', lvMin: 45, lvMax: 95,
    x: 0, z: -16.5, hw: 6.2, hd: 3.6,
    expWin: 110, eggChance: 0.10,
    seeds: ['corn', 'berry', 'shroom', 'pumpkin', 'potato', 'tree_mango'],
    foods: ['food_meat', 'food_feast', 'water_milk'],
  },
]);

export function zoneById(id) {
  return GRASS_ZONES.find((z) => z.id === id) || GRASS_ZONES[0];
}

// Kiểm tra nhân vật (x, z) có đang đứng trong khu bụi cỏ nào không
export function detectGrassZone(x, z) {
  for (const zDef of GRASS_ZONES) {
    if (Math.abs(x - zDef.x) <= zDef.hw && Math.abs(z - zDef.z) <= zDef.hd) return zDef;
  }
  return null;
}

// Sinh Linh Thú hoang dã ngẫu nhiên từ 20 loài theo khu vực
export function rollWildEncounter(zoneId, playerLv = 3, rng = Math.random) {
  const z = zoneById(zoneId);
  const baseLv = Math.round(z.lvMin + rng() * (z.lvMax - z.lvMin));
  // Khéo léo kéo gần cấp người chơi ở Thảo Nguyên Xanh để tân thủ đánh thắng được
  const lv = z.id === 'meadow'
    ? Math.max(2, Math.min(z.lvMax, Math.max(playerLv - 1, Math.min(baseLv, playerLv + 4))))
    : baseLv;
  // v1.83.0: 70% gặp loài hoang dã riêng của bãi cỏ, 30% gặp 1 trong 20 loài nuôi được
  const wilds = wildSpeciesForZone(z.id);
  const wild = wilds.length && rng() < WILD_SPECIES_CHANCE
    ? wilds[Math.floor(rng() * wilds.length) % wilds.length]
    : null;
  const sp = wild
    ? (PET_SPECIES[wild.base] || PET_SPECIES.quang_khuyen)
    : (ALL_SPECIES_LIST[Math.floor(rng() * ALL_SPECIES_LIST.length) % ALL_SPECIES_LIST.length] || PET_SPECIES.quang_khuyen);
  const inst = createPetInstance(sp.id);
  inst.lv = lv;
  const info = petDisplayInfo(inst);
  const fighter = makeFighter(inst, 'Hoang dã');
  if (wild) {
    fighter.speciesId = wild.id;
    fighter.name = wild.name;
    fighter.elem = wild.elem;
    fighter.skills = wildSkillsAt(wild.elem, lv);
    fighter.cooldowns = fighter.skills.map(() => 0);
    fighter.imgFilter = wildImgFilter(wild);
    info.name = wild.name;
  }
  // Cân chỉnh HP quái hoang dã cho trận Solo nhanh gọn (~3-4 câu hỏi)
  fighter.maxHp = Math.max(60, Math.round(fighter.maxHp * 0.72 * (wild?.hp || 1)));
  fighter.hp = fighter.maxHp;
  const elem = wild ? wild.elem : sp.elem;
  return {
    zone: z,
    species: sp,
    wild,
    elemMeta: PET_ELEMENTS[elem] || PET_ELEMENTS.light,
    pet: inst,
    info,
    fighter,
  };
}

// Tính 1 lượt đánh Solo (trả lời đúng → Linh Thú nhà ra đòn; sai/lụi → địch phản đòn)
export function resolveWildTurn({ player, enemy, skillIdx = 0, correct = false, elapsedMs = 4000, limitMs = 12000 }) {
  const skills = player.skills || [];
  const sk = skills[skillIdx] || skills[0] || { name: 'Húc Nhẹ', power: 20, elem: player.elem };
  const eSkills = enemy.skills || [];
  const eSk = eSkills[Math.floor(Math.random() * eSkills.length)] || { name: 'Tập Kích', power: 20, elem: enemy.elem };

  if (correct) {
    const mult = elemMultiplier(sk.elem || player.elem, enemy.elem);
    const fast = elapsedMs > 900 && elapsedMs <= limitMs * 0.48;
    const skMul = (sk.power || 1) > 4 ? (sk.power / 20) : (sk.power || 1.05);
    const raw = (player.atk * 1.25 * skMul + 14) * mult * (fast ? 1.18 : 1);
    const dmg = Math.max(18, Math.round(raw));
    const enemyHp = Math.max(0, enemy.hp - dmg);
    return {
      winner: enemyHp <= 0 ? 'player' : null,
      actor: 'player',
      skill: sk,
      dmg,
      mult,
      fast,
      blind: false,
      playerHp: player.hp,
      enemyHp,
      log: `${player.name} tung ${sk.name}! -${dmg} HP${mult > 1 ? ' (Khắc hệ!)' : ''}${fast ? ' ⚡Nhanh!' : ''}`,
    };
  }

  const blind = elapsedMs > 0 && elapsedMs < 1100;
  const mult = elemMultiplier(eSk.elem || enemy.elem, player.elem);
  const raw = (enemy.atk * 0.65 + (eSk.power || 18) * 0.55) * mult * (blind ? 1.35 : 1);
  const dmg = Math.max(12, Math.round(raw));
  const playerHp = Math.max(0, player.hp - dmg);
  return {
    winner: playerHp <= 0 ? 'enemy' : null,
    actor: 'enemy',
    skill: eSk,
    dmg,
    mult,
    fast: false,
    blind,
    playerHp,
    enemyHp: enemy.hp,
    log: blind
      ? `⚠️ Bấm lụi quá nhanh! ${enemy.name} phản đòn ${eSk.name}: -${dmg} HP!`
      : `${enemy.name} tung ${eSk.name}! -${dmg} HP`,
  };
}

// Phần thưởng Solo hoang dã (D2: không bắt trực tiếp — thưởng EXP + hạt giống + đồ ăn + tỷ lệ nhỏ rớt Trứng)
export function rollWildReward(zoneId, won, { eggsToday = 0, winsToday = 0, rng = Math.random } = {}) {
  const z = zoneById(zoneId);
  if (!won) {
    return { petExp: 10, seeds: [], foodId: null, luckyEgg: false, capped: false };
  }
  const capped = winsToday >= MAX_WILD_REWARDS_PER_DAY;
  const petExp = capped ? Math.round(z.expWin * 0.35) : z.expWin;
  const seedId = z.seeds[Math.floor(rng() * z.seeds.length) % z.seeds.length];
  const seedQty = capped ? 1 : (z.id === 'storm' ? 2 : 1);
  const foodId = capped ? null : z.foods[Math.floor(rng() * z.foods.length) % z.foods.length];
  const luckyEgg = !capped && eggsToday < MAX_WILD_EGGS_PER_DAY && rng() < z.eggChance;
  return {
    petExp,
    seeds: [{ id: seedId, qty: seedQty }],
    foodId,
    luckyEgg,
    capped,
  };
}
