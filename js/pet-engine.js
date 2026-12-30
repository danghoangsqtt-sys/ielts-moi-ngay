// Engine nuôi Linh Thú, Điểm danh 7 ngày & Túi vật phẩm chăm thú (Phase 23A · v1.70.0)
// Quy luật:
// - Tối đa 3 Linh Thú đang nuôi song song (slots[0..2])
// - Lv 1: Trứng nứt · Lv 2: Nở 1/2 · Lv 3–9: Con non lớn dần theo cấp · Lv 10: Tiến hóa 1 · Lv 30: Tiến hóa 2 · Lv 100: Tiến hóa 3
// - Chế độ chăm sóc nhẹ nhàng (D3): bỏ đói/bẩn chỉ buồn, tạm dừng EXP & giảm lực PvP, KHÔNG BAO GIỜ CHẾT.

import { getMeta, setMeta, updateMeta } from './db.js';
import {
  PET_SPECIES, STARTER_IDS, PET_HABITATS, PET_ITEMS, PET_PROPS,
  PET_MAX_SLOTS, PET_MAX_LEVEL, DAILY_CHECKIN_REWARDS,
} from './pet-data.js';

const HOUR = 3600e3;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Hệ số tiêu hao theo cấp độ: Lv càng cao càng nhanh đói, nhanh khát, nhanh bẩn!
export function petDrainMultiplier(lv = 1) {
  return Math.round((1 + Math.max(0, lv - 1) * 0.035) * 100) / 100;
}

// Hệ số khẩu phần theo cấp độ: Lv càng cao càng đòi ăn/uống/tắm nhiều hơn (1 món hồi ít % hơn)
export function petPortionDivisor(lv = 1) {
  return Math.round((1 + Math.max(0, lv - 1) * 0.025) * 100) / 100;
}

// Công thức EXP khó hơn: phải cho ăn thật nhiều & học đều mới ấp nở và tiến hóa!
// Lv 1 -> 2: 180 EXP; Lv 2 -> 3: 320 EXP (tổng 500 EXP để nở hoàn toàn!)
// Lv 3 -> 9: 560..1,400 EXP; Lv 10 -> 29: 1,600..6,160 EXP; Lv 30 -> 99: tăng sâu tới Lv 100
export function petExpNeed(lv = 1) {
  const l = Math.max(1, Math.min(PET_MAX_LEVEL, Math.floor(lv)));
  if (l === 1) return 180;
  if (l === 2) return 320;
  if (l < 10) return Math.round(420 + (l - 2) * 140);
  if (l < 30) return Math.round(1600 + (l - 10) * 240);
  return Math.round(6500 + (l - 30) * 420);
}

// Giai đoạn hình thái theo Lv
export function petStageOf(lv = 1) {
  const l = Math.max(1, Math.floor(lv));
  if (l <= 1) return { key: 'egg_crack', evo: 0, label: 'Trứng nứt', isEgg: true };
  if (l === 2) return { key: 'egg_half', evo: 0, label: 'Trứng nở 1/2', isEgg: true };
  if (l < 10) return { key: 'baby', evo: 0, label: 'Con non', isEgg: false };
  if (l < 30) return { key: 'evo1', evo: 1, label: 'Tiến hóa Bậc 1', isEgg: false };
  if (l < 100) return { key: 'evo2', evo: 2, label: 'Tiến hóa Bậc 2', isEgg: false };
  return { key: 'evo3', evo: 3, label: 'Tiến hóa Tối Thượng', isEgg: false };
}

// Kích thước hiển thị lớn dần theo Lv (trực quan hóa sự trưởng thành!)
export function petVisualScale(lv = 1) {
  const l = Math.max(1, Math.min(PET_MAX_LEVEL, Math.floor(lv)));
  if (l <= 2) return 0.78 + (l - 1) * 0.06;          // Trứng
  if (l < 10) return 0.76 + ((l - 3) / 7) * 0.20;    // Con non: 0.76 -> 0.96
  if (l < 30) return 0.92 + ((l - 10) / 20) * 0.16;  // Evo 1: 0.92 -> 1.08
  if (l < 100) return 1.02 + ((l - 30) / 70) * 0.16; // Evo 2: 1.02 -> 1.18
  return 1.22;                                       // Evo 3 (Lv 100)
}

export function petDisplayInfo(pet) {
  if (!pet) return null;
  const sp = PET_SPECIES[pet.speciesId] || PET_SPECIES.quang_khuyen;
  const st = petStageOf(pet.lv);
  let img = PET_PROPS.eggCrack;
  let stageName = st.label;
  let stageTitle = sp.stages.baby.name;
  if (st.key === 'egg_crack') {
    img = PET_PROPS.eggCrack;
    stageName = `Trứng ${sp.stages.baby.name}`;
    stageTitle = 'Lv.1 · Trứng nứt';
  } else if (st.key === 'egg_half') {
    img = PET_PROPS.eggHalf;
    stageName = `Trứng ${sp.stages.baby.name}`;
    stageTitle = 'Lv.2 · Sắp nở (1/2)';
  } else {
    const info = sp.stages[st.key] || sp.stages.baby;
    img = info.img || PET_PROPS.eggGold;
    stageName = info.name;
    stageTitle = info.title || st.label;
  }
  const need = petExpNeed(pet.lv);
  const expPct = pet.lv >= PET_MAX_LEVEL ? 100 : clamp(Math.round((pet.exp / need) * 100));
  const affection = typeof pet.affection === 'number' ? pet.affection : 60;
  const dead = !!pet.dead;
  const deathCause = pet.deathCause || '';
  const avgCare = (pet.hunger + pet.thirst + pet.clean + pet.mood + affection) / 5;
  const happyBoost = !dead && pet.hunger >= 70 && pet.thirst >= 70 && pet.clean >= 70 && affection >= 70;
  const neglected = !dead && (pet.hunger <= 15 || pet.thirst <= 15 || pet.clean <= 15 || affection <= 15);
  const unlockedSkills = (sp.skills || []).filter((sk) => pet.lv >= sk.unlockLv);
  const base = sp.base || { hp: 100, atk: 14, spd: 12 };
  const evoMult = 1 + st.evo * 0.35;
  const affMult = affection >= 75 ? 1.08 : affection <= 20 ? 0.9 : 1;
  const stats = {
    hp: Math.round((base.hp + pet.lv * 6) * evoMult),
    atk: Math.round((base.atk + pet.lv * 1.4) * evoMult * affMult * (neglected ? 0.85 : happyBoost ? 1.1 : 1)),
    spd: Math.round((base.spd + pet.lv * 0.8) * evoMult),
  };
  return {
    sp, st, img, stageName, stageTitle,
    name: pet.nickname || stageName,
    scale: petVisualScale(pet.lv),
    need, expPct, affection, dead, deathCause, avgCare, happyBoost, neglected,
    unlockedSkills, stats,
  };
}

export function createPetInstance(speciesId, nickname = '') {
  const id = STARTER_IDS.includes(speciesId) ? speciesId : 'quang_khuyen';
  return {
    uid: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId: id,
    nickname: nickname.trim().slice(0, 20),
    lv: 1,
    exp: 0,
    hunger: 80,
    thirst: 80,
    clean: 95,
    mood: 80,
    affection: 60,
    dead: false,
    starveHours: 0,
    poops: 0,
    createdAt: Date.now(),
    lastCareAt: Date.now(),
    lastPatAt: Date.now(),
  };
}

const DEFAULT_STATE = () => ({
  activeIdx: 0,
  slots: [null, null, null],
  collection: [],
  activeBg: 'meadow',
  unlockedBgs: ['meadow'],
  starterClaimed: false,
  lastTickAt: Date.now(),
});

const DEFAULT_PET_BAG = () => ({
  food_rice: 3,
  water_spring: 3,
  bath_water: 2,
  soap_foam: 1,
  toy_ball: 1,
});

// Áp dụng suy giảm tự nhiên theo thời gian thực (chế độ nhẹ nhàng D3 — KHÔNG BAO GIỜ CHẾT):
// - Cấp càng cao càng nhanh đói / khát / bẩn (petDrainMultiplier)
// - Không xoa đầu thường xuyên -> giảm Thiện cảm (affection)
// - Bỏ đói/khát/bẩn kéo dài >= 24h -> tụt tâm trạng về 0 (neglected = true, giảm nhẹ hiệu suất thưởng), KHÔNG chết.
export function applyTimeDecay(state, now = Date.now()) {
  const prev = state.lastTickAt || now;
  const hrs = Math.min(120, Math.max(0, (now - prev) / HOUR));
  if (hrs < 0.05) return false;
  let changed = false;
  for (const pet of state.slots) {
    if (!pet) continue;
    if (typeof pet.affection !== 'number') pet.affection = 60;
    if (typeof pet.starveHours !== 'number') pet.starveHours = 0;
    if (typeof pet.thirstZeroHours !== 'number') pet.thirstZeroHours = 0;
    if (typeof pet.dirtyZeroHours !== 'number') pet.dirtyZeroHours = 0;
    if (pet.dead) {
      // Hồi phục dịu nhẹ cho thú cũ nếu trước đây từng bị đánh dấu dead
      pet.dead = false;
      pet.deathCause = '';
      pet.mood = Math.max(pet.mood || 0, 20);
      changed = true;
    }

    const mul = petDrainMultiplier(pet.lv);
    const hRate = 3.8 * mul;
    const tRate = 4.2 * mul;
    const cRate = 2.6 * mul;

    const prevH = pet.hunger;
    const prevT = pet.thirst;
    const prevC = pet.clean;

    pet.hunger = clamp(Math.round((pet.hunger - hrs * hRate) * 10) / 10, 0, 100);
    pet.thirst = clamp(Math.round((pet.thirst - hrs * tRate) * 10) / 10, 0, 100);
    pet.clean = clamp(Math.round((pet.clean - hrs * cRate) * 10) / 10, 0, 100);
    pet.mood = clamp(Math.round((pet.mood - hrs * 2.2) * 10) / 10, 0, 100);

    // Không xoa đầu thường xuyên -> giảm Thiện cảm
    const sincePatHrs = Math.max(0, (now - (pet.lastPatAt || prev)) / HOUR);
    if (sincePatHrs >= 3) {
      pet.affection = clamp(Math.round((pet.affection - hrs * 3.2) * 10) / 10, 0, 100);
    }

    // Theo dõi thời gian cạn kiệt ở cả 3 chỉ số sinh tồn: Đói · Khát · Bẩn
    if (pet.hunger <= 0) {
      const toZero = prevH > 0 ? prevH / hRate : 0;
      pet.starveHours = Math.round((pet.starveHours + Math.max(0, hrs - toZero)) * 10) / 10;
    } else pet.starveHours = 0;

    if (pet.thirst <= 0) {
      const toZero = prevT > 0 ? prevT / tRate : 0;
      pet.thirstZeroHours = Math.round((pet.thirstZeroHours + Math.max(0, hrs - toZero)) * 10) / 10;
    } else pet.thirstZeroHours = 0;

    if (pet.clean <= 0) {
      const toZero = prevC > 0 ? prevC / cRate : 0;
      pet.dirtyZeroHours = Math.round((pet.dirtyZeroHours + Math.max(0, hrs - toZero)) * 10) / 10;
    } else pet.dirtyZeroHours = 0;

    if (pet.starveHours >= 24 || pet.thirstZeroHours >= 24 || pet.dirtyZeroHours >= 24) {
      pet.dead = false;
      pet.deathCause = '';
      pet.mood = 0;
    }

    // Sinh tối đa 3 đống chất thải (poop) khi sạch sẽ giảm dưới 75
    if (!pet.dead && pet.lv >= 3 && hrs >= 2 && pet.clean < 75 && (pet.poops || 0) < 3) {
      pet.poops = Math.min(3, (pet.poops || 0) + Math.floor(hrs / 3) || 1);
    }
    changed = true;
  }
  state.lastTickAt = now;
  return changed;
}

export function activeCompanion(st) {
  return st.slots[st.activeIdx] || st.slots.find(Boolean) || null;
}

export async function getPetState() {
  const st = await getMeta('spiritPets', null);
  if (Array.isArray(st?.slots) && st.slots.every(p => !p || p.uid)
      && st.lastTickAt && Date.now() - st.lastTickAt < 0.05 * HOUR) return st;
  // Đọc lại trong giao dịch ghi để không ghi đè EXP vừa nhận từ tab khác.
  return updateMeta('spiritPets', raw => {
    const current = Array.isArray(raw?.slots) ? raw : DEFAULT_STATE();
    current.lastTickAt ||= Date.now();
    for (const pet of current.slots) if (pet && !pet.uid) pet.uid = createPetInstance(pet.speciesId).uid;
    applyTimeDecay(current);
    return current;
  });
}

export async function getPetBag() {
  const bag = await getMeta('petBag', null);
  if (bag && typeof bag === 'object') return bag;
  return updateMeta('petBag', current => current && typeof current === 'object' ? current : DEFAULT_PET_BAG());
}

export function careCount(bag, cat) {
  return Object.values(PET_ITEMS).reduce((n, it) => n + (it.cat === cat ? Number(bag[it.id]) || 0 : 0), 0);
}

// Dùng cho cả Solo và PvP trong giao dịch chứa petBag và spiritPets.
export function applyBattleLoot(meta, pet, amount, ids) {
  const bag = meta.petBag ||= DEFAULT_PET_BAG();
  const state = meta.spiritPets ||= DEFAULT_STATE();
  const items = ids.map(id => {
    const { cat, em, name } = PET_ITEMS[id];
    const before = careCount(bag, cat);
    bag[id] = (Number(bag[id]) || 0) + 1;
    return { id, cat, em, name, qty: 1, before, after: careCount(bag, cat) };
  });
  applyTimeDecay(state);
  return { items, petReward: applyCompanionReward(state, amount, pet) };
}

export function lootText(item) {
  const label = { food: 'Ăn', water: 'Uống', toy: 'Chơi', bath: 'Tắm' }[item.cat];
  return item.em + ' +' + item.qty + ' ' + item.name + (label ? ' · ' + label + ' ' + item.before + ' → ' + item.after : '');
}

export async function addPetItem(itemId, qty = 1) {
  if (!PET_ITEMS[itemId] || qty <= 0) return;
  return updateMeta('petBag', (b) => {
    const out = { ...DEFAULT_PET_BAG(), ...(b || {}) };
    out[itemId] = (out[itemId] || 0) + qty;
    return out;
  }, DEFAULT_PET_BAG());
}

export async function consumePetItem(itemId, qty = 1) {
  let ok = false;
  await updateMeta('petBag', (b) => {
    const out = { ...DEFAULT_PET_BAG(), ...(b || {}) };
    if ((out[itemId] || 0) >= qty) {
      out[itemId] -= qty;
      ok = true;
    }
    return out;
  }, DEFAULT_PET_BAG());
  return ok;
}

// Nhận trứng tân thủ hoặc ấp thêm vào ô trống (tối đa 3 ô)
export async function adoptPet(speciesId, { isStarter = false, slotIdx = -1 } = {}) {
  let result = { ok: false, reason: 'Đội hình đã đủ 3 Linh Thú!' };
  await updateMeta('spiritPets', (raw) => {
    const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
    const idx = slotIdx >= 0 && slotIdx < PET_MAX_SLOTS && !st.slots[slotIdx]
      ? slotIdx
      : st.slots.findIndex((x) => !x);
    if (idx < 0) return st;
    const pet = createPetInstance(speciesId);
    st.slots[idx] = pet;
    st.activeIdx = idx;
    if (!st.collection.includes(pet.speciesId)) st.collection.push(pet.speciesId);
    if (isStarter) st.starterClaimed = true;
    st.lastTickAt = Date.now();
    result = { ok: true, pet, slotIdx: idx };
    return st;
  }, DEFAULT_STATE());
  // Đảm bảo túi đồ khởi đầu đã có sẵn thức ăn & nước
  if (result.ok && isStarter) await getPetBag();
  return result;
}

export async function switchPetSlot(idx) {
  if (idx < 0 || idx >= PET_MAX_SLOTS) return;
  return updateMeta('spiritPets', (raw) => {
    const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
    st.activeIdx = idx;
    return st;
  }, DEFAULT_STATE());
}

export async function unlockHabitat(bgId) {
  if (!PET_HABITATS.some((h) => h.id === bgId)) return false;
  await updateMeta('spiritPets', (raw) => {
    const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
    if (!st.unlockedBgs.includes(bgId)) st.unlockedBgs.push(bgId);
    st.activeBg = bgId;
    return st;
  }, DEFAULT_STATE());
  return true;
}

export async function setActiveHabitat(bgId) {
  await updateMeta('spiritPets', (raw) => {
    const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
    if (st.unlockedBgs.includes(bgId)) st.activeBg = bgId;
    return st;
  }, DEFAULT_STATE());
}

// Cộng EXP cho linh thú & xử lý lên cấp / nở trứng / tiến hóa
function applyPetExp(pet, amount) {
  if (!pet || amount <= 0 || pet.dead) return { leveledUp: false, evolved: false, oldLv: pet?.lv || 1, newLv: pet?.lv || 1 };
  const oldLv = pet.lv;
  const oldStage = petStageOf(oldLv).key;
  const aff = typeof pet.affection === 'number' ? pet.affection : 60;
  const neglected = pet.hunger <= 15 || pet.thirst <= 15 || pet.clean <= 15;
  if (neglected) return { leveledUp: false, evolved: false, paused: true, oldLv, newLv: oldLv };
  const happyBoost = pet.hunger >= 70 && pet.thirst >= 70 && pet.clean >= 70 && aff >= 70;
  let gain = Math.round(amount * (happyBoost ? 1.2 : 1));
  pet.exp += gain;
  while (pet.lv < PET_MAX_LEVEL) {
    const need = petExpNeed(pet.lv);
    if (pet.exp < need) break;
    pet.exp -= need;
    pet.lv += 1;
  }
  if (pet.lv >= PET_MAX_LEVEL) { gain = Math.max(0, gain - pet.exp); pet.exp = 0; }
  const newStage = petStageOf(pet.lv).key;
  return {
    gain,
    leveledUp: pet.lv > oldLv,
    evolved: newStage !== oldStage,
    oldLv,
    newLv: pet.lv,
    newStage,
  };
}

// Dùng vật phẩm chăm sóc từ Túi đồ cho Linh Thú đang chọn (kể cả Trường Sinh Linh Giá để hồi sinh)
export async function carePetWithItem(itemId, slotIdx = null) {
  const item = PET_ITEMS[itemId];
  if (!item || !item.effect || item.cat === 'egg') return { ok: false, reason: 'Vật phẩm không hợp lệ.' };
  const stNow = await getPetState();
  const idx = slotIdx == null ? stNow.activeIdx : slotIdx;
  const curPet = stNow.slots[idx];
  if (!curPet) return { ok: false, reason: 'Ô này chưa có Linh Thú.' };

  // Trường hợp hồi sinh bằng Trường Sinh Linh Giá
  if (item.effect.revive) {
    if (!curPet.dead) return { ok: false, reason: 'Linh Thú vẫn đang khỏe mạnh, chưa cần hồi sinh!' };
    const consumed = await consumePetItem(itemId, 1);
    if (!consumed) return { ok: false, reason: 'Bạn chưa có 🏮 Trường Sinh Linh Giá! Hãy mua trong Cửa hàng.' };
    let out = { ok: false };
    await updateMeta('spiritPets', (raw) => {
      const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
      const pet = st.slots[idx];
      if (!pet) return st;
      pet.dead = false;
      pet.deathCause = '';
      pet.starveHours = 0;
      pet.thirstZeroHours = 0;
      pet.dirtyZeroHours = 0;
      pet.hunger = 70;
      pet.thirst = 70;
      pet.clean = 75;
      pet.mood = 70;
      pet.affection = Math.max(50, pet.affection || 50);
      pet.lastCareAt = Date.now();
      pet.lastPatAt = Date.now();
      out = { ok: true, revived: true, pet, item };
      return st;
    }, DEFAULT_STATE());
    return out;
  }

  if (curPet.dead) {
    return { ok: false, reason: `💀 Linh Thú đã tử vong (${curPet.deathCause || 'bỏ bê quá lâu'})! Hãy dùng 🏮 Trường Sinh Linh Giá để hồi sinh.` };
  }

  const consumed = await consumePetItem(itemId, 1);
  if (!consumed) return { ok: false, reason: `Hết ${item.name} rồi! Hãy mua thêm ở Cửa hàng.` };

  let out = { ok: false };
  await updateMeta('spiritPets', (raw) => {
    const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
    const pet = st.slots[idx];
    if (!pet) return st;
    const ef = item.effect;
    const div = petPortionDivisor(pet.lv); // Lv càng cao khẩu phần càng lớn!
    if (ef.hunger) { pet.hunger = clamp(pet.hunger + Math.max(6, Math.round(ef.hunger / div))); pet.starveHours = 0; }
    if (ef.thirst) { pet.thirst = clamp(pet.thirst + Math.max(6, Math.round(ef.thirst / div))); pet.thirstZeroHours = 0; }
    if (ef.clean) { pet.clean = clamp(pet.clean + Math.max(8, Math.round(ef.clean / div))); pet.dirtyZeroHours = 0; }
    if (ef.mood) pet.mood = clamp(pet.mood + ef.mood);
    if (item.cat === 'toy') pet.affection = clamp((pet.affection ?? 60) + 12);
    if (ef.clearPoop) pet.poops = 0;
    pet.lastCareAt = Date.now();
    const expRes = applyPetExp(pet, ef.exp || 0);
    out = { ok: true, pet, item, ...expRes };
    return st;
  }, DEFAULT_STATE());
  return out;
}

// Vuốt ve (xoa đầu tăng Thiện cảm) / dọn chất thải trực tiếp trên thẻ Linh Thú
export async function interactPet(action = 'pet', slotIdx = null) {
  let out = { ok: false };
  await updateMeta('spiritPets', (raw) => {
    const st = raw && Array.isArray(raw.slots) ? raw : DEFAULT_STATE();
    const idx = slotIdx == null ? st.activeIdx : slotIdx;
    const pet = st.slots[idx];
    if (!pet || pet.dead) return st;
    if (action === 'clean_poop') {
      if ((pet.poops || 0) <= 0) return st;
      pet.poops = Math.max(0, pet.poops - 1);
      pet.clean = clamp(pet.clean + 22);
      pet.mood = clamp(pet.mood + 6);
      const expRes = applyPetExp(pet, 6);
      out = { ok: true, action, goldReward: 5, ...expRes };
    } else {
      // Xoa đầu tăng Thiện cảm + Mood (EXP cooldown 3 phút tránh spam)
      const cool = Date.now() - (pet.lastPatAt || 0) > 180e3;
      pet.affection = clamp((pet.affection ?? 60) + (cool ? 10 : 3));
      pet.mood = clamp(pet.mood + (cool ? 8 : 2));
      pet.lastPatAt = Date.now();
      const expRes = cool ? applyPetExp(pet, 5) : { leveledUp: false, evolved: false };
      out = { ok: true, action: 'pet', rewarded: cool, affection: pet.affection, ...expRes };
    }
    return st;
  }, DEFAULT_STATE());
  return out;
}

// Cộng Pet EXP thụ động khi người học hoàn thành thẻ SRS / bài học / game
// Chốt đúng thú đã tham gia. Đổi ô trong lúc đánh không chuyển thưởng sang thú mới.
export function applyCompanionReward(st, amount, target) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const pet = target === undefined ? activeCompanion(st)
    : st.slots.find(p => p && target?.uid && p.uid === target.uid);
  if (!pet) return null;
  const before = { lv: pet.lv, exp: pet.exp };
  const info = petDisplayInfo(pet);
  const care = [pet.hunger <= 15 && 'cho ăn', pet.thirst <= 15 && 'cho uống', pet.clean <= 15 && 'tắm'].filter(Boolean);
  const reason = pet.dead ? 'cần hồi phục' : pet.lv >= PET_MAX_LEVEL ? 'đã đạt cấp tối đa'
    : care.length ? 'cần ' + care.join(', ') : '';
  const result = reason ? { gain: 0, paused: true, reason, oldLv: pet.lv, newLv: pet.lv } : applyPetExp(pet, amount);
  return { ...result, name: info.name, before, pet: { ...pet }, need: petExpNeed(pet.lv) };
}

export async function awardActivePetExp(amount = 8, { pet } = {}) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  let out = null;
  await updateMeta('spiritPets', raw => {
    const st = Array.isArray(raw?.slots) ? raw : DEFAULT_STATE();
    applyTimeDecay(st);
    out = applyCompanionReward(st, amount, pet);
    return st;
  });
  return out;
}

export function petRewardText(result) {
  if (!result) return 'Chưa có thú đồng hành · chọn thú ở Hôm nay';
  const { name, gain, before, pet, need, reason } = result;
  if (reason) return name + ' · 0 EXP · ' + reason;
  const progress = pet.lv === PET_MAX_LEVEL ? 'Lv.' + pet.lv + ' tối đa' : 'Lv.' + pet.lv + ' (' + pet.exp + '/' + need + ')';
  return name + ' +' + gain + ' EXP · Lv.' + before.lv + ' (' + before.exp + ') → ' + progress;
}

export function trainingExp(correct, multiplier = 1) {
  if (!Number.isInteger(correct) || correct < 1 || !(multiplier > 0)) return 0;
  return Math.round(Math.min(36, 6 + 3 * correct) * Math.min(1, multiplier));
}

// Mở trứng bí ẩn NGẪU NHIÊN 100% (preferUnique=true cho Trứng Hoàng Kim, false cho Trứng thường)
export async function hatchMysteryEgg({ preferUnique = false, isStarter = false } = {}) {
  const st = await getPetState();
  const emptyIdx = st.slots.findIndex((x) => !x);
  if (emptyIdx < 0) return { ok: false, reason: 'Cả 3 ô Linh Thú đều đã đầy!' };
  let pool = STARTER_IDS;
  if (preferUnique) {
    const ownedInSlots = new Set(st.slots.filter(Boolean).map((p) => p.speciesId));
    const fresh = STARTER_IDS.filter((id) => !ownedInSlots.has(id));
    if (fresh.length) pool = fresh;
  }
  const spId = pool[Math.floor(Math.random() * pool.length)];
  return adoptPet(spId, { slotIdx: emptyIdx, isStarter });
}

// Tỷ lệ rớt Trứng Linh Thú ngẫu nhiên (hên xui, thấp) khi hoàn thành bài Test khó / Nhiệm vụ Tuần / Tháng
export const RARE_EGG_RATES = Object.freeze({
  hard_test: 0.15,
  weekly: 0.12,
  monthly: 0.25,
  checkin7: 0.10,
});

export async function rollRareEggDrop(source = 'weekly', rng = Math.random) {
  const rate = RARE_EGG_RATES[source] || 0.10;
  if (rng() >= rate) return { dropped: false, rate };
  await addPetItem('egg_mystery', 1);
  return { dropped: true, rate, itemId: 'egg_mystery' };
}

// === ĐIỂM DANH 7 NGÀY ===
const DEFAULT_CHECKIN = () => ({ streak: 0, lastDate: '', cycleDay: 0, totalDays: 0 });

function parseDayMs(key) {
  if (!key || typeof key !== 'string') return NaN;
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return NaN;
  return Date.UTC(y, m - 1, d);
}

// Tính chuỗi điểm danh thực tế: bỏ lỡ mỗi ngày sẽ trừ dần 1 chuỗi (tối thiểu về 0 -> đốm lửa xám)
export function computeCheckinState(raw, today = todayKey()) {
  const st = raw && typeof raw === 'object' ? { ...DEFAULT_CHECKIN(), ...raw } : DEFAULT_CHECKIN();
  const rawStreak = Math.max(0, Number(st.streak) || 0);
  const canClaim = st.lastDate !== today;
  let missedDays = 0;
  let effectiveStreak = rawStreak;
  let decayedBy = 0;

  if (st.lastDate && canClaim) {
    const tToday = parseDayMs(today);
    const tLast = parseDayMs(st.lastDate);
    if (Number.isFinite(tToday) && Number.isFinite(tLast)) {
      const diffDays = Math.round((tToday - tLast) / 86400_000);
      if (diffDays >= 2) {
        missedDays = diffDays - 1;
        effectiveStreak = Math.max(0, rawStreak - missedDays);
        decayedBy = rawStreak - effectiveStreak;
      }
    }
  } else if (!st.lastDate) {
    effectiveStreak = 0;
  }

  return {
    ...st,
    rawStreak,
    streak: effectiveStreak,
    missedDays,
    decayedBy,
    isZero: effectiveStreak <= 0,
    canClaim,
    nextDay: canClaim ? ((st.cycleDay % 7) + 1) : (st.cycleDay || 1),
  };
}

export async function getCheckinState() {
  const c = await getMeta('checkin', null);
  return computeCheckinState(c, todayKey());
}

export async function claimDailyCheckin({ grantGold, grantGems, grantItem, quizScore = 0 }) {
  const today = todayKey();
  const cur = await getCheckinState();
  if (!cur.canClaim) return { ok: false, reason: 'Bạn đã điểm danh hôm nay rồi!' };

  const dayNum = (cur.cycleDay % 7) + 1;
  const reward = DAILY_CHECKIN_REWARDS[dayNum - 1];

  // Chuỗi mới = chuỗi hiện tại (đã trừ dần theo số ngày bỏ lỡ) + 1
  const newStreak = (cur.streak || 0) + 1;

  await setMeta('checkin', {
    streak: newStreak,
    lastDate: today,
    cycleDay: dayNum,
    totalDays: (cur.totalDays || 0) + 1,
  });

  if (reward.gold && grantGold) await grantGold(reward.gold);
  if (reward.gems && grantGems) await grantGems(reward.gems);
  if (reward.items && grantItem) {
    for (const [k, q] of Object.entries(reward.items)) await grantItem(k, q);
  }
  if (reward.petItems) {
    for (const [k, q] of Object.entries(reward.petItems)) await addPetItem(k, q);
  }
  // Thưởng thêm đồ ăn Linh Thú khi làm đúng khởi động đầu ngày (đúng 3/3 tặng Thịt nướng, >=1/3 tặng Cơm nắm)
  let bonusFood = null;
  if (quizScore >= 3) {
    await addPetItem('food_meat', 1);
    bonusFood = '🍖 +1 Thịt nướng thơm';
  } else if (quizScore >= 1) {
    await addPetItem('food_rice', 1);
    bonusFood = '🍙 +1 Cơm nắm Linh Thú';
  }
  let luckyEgg = false;
  if (reward.luckyEggChance && Math.random() < reward.luckyEggChance) {
    await addPetItem('egg_mystery', 1);
    luckyEgg = true;
  }

  return { ok: true, day: dayNum, streak: newStreak, reward, bonusFood, luckyEgg };
}
