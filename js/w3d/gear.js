// Trang bị & cường hoá cho Thế giới 3D. Dữ liệu lưu trong meta.rpg.gear (thêm trường mới, có giá trị mặc định,
// không đổi cấu trúc cũ nên không cần migration). Hàm thuần, không đụng DOM, để dễ kiểm thử.

export const SLOTS = {
  weapon: { name: 'Vũ khí', em: '⚔️' },
  off: { name: 'Tay trái', em: '🛡️' },
  charm: { name: 'Bùa hộ mệnh', em: '🧿' },
};

// Độ hiếm: màu theo bảng màu Notion
export const RARITY = [
  { id: 0, name: 'Thường', color: '#787774', bg: '#f1f1ef', mul: 1 },
  { id: 1, name: 'Tốt', color: '#448361', bg: '#edf3ec', mul: 1.3 },
  { id: 2, name: 'Hiếm', color: '#337ea9', bg: '#e7f3f8', mul: 1.7 },
  { id: 3, name: 'Sử thi', color: '#9065b0', bg: '#f6f3f9', mul: 2.2 },
  { id: 4, name: 'Huyền thoại', color: '#d9730d', bg: '#fbecdd', mul: 3 },
];

// Món gốc. model = tên nút trong assets/w3d/weapons.glb hoặc mobarms.glb (đồ xương, KayKit Skeletons CC0);
// two = cầm hai tay (không dùng tay trái); magic = bắn cầu phép; ranged = bắn tên; color = màu viên bùa bay quanh người
export const BASES = {
  sword: { slot: 'weapon', name: 'Kiếm', em: '🗡️', model: 'sword_1handed', atk: 6, crit: 0.04 },
  greatsword: { slot: 'weapon', name: 'Đại kiếm', em: '⚔️', model: 'sword_2handed', atk: 10, crit: 0.03, two: true },
  axe: { slot: 'weapon', name: 'Rìu chiến', em: '🪓', model: 'axe_1handed', atk: 7, crit: 0.02 },
  greataxe: { slot: 'weapon', name: 'Đại rìu', em: '🪓', model: 'axe_2handed', atk: 11, crit: 0.02, two: true },
  dagger: { slot: 'weapon', name: 'Dao găm', em: '🔪', model: 'dagger', atk: 5, crit: 0.1 },
  staff: { slot: 'weapon', name: 'Gậy phép', em: '🪄', model: 'staff', atk: 9, crit: 0.05, two: true, magic: true },
  wand: { slot: 'weapon', name: 'Đũa phép', em: '🪄', model: 'wand', atk: 6, crit: 0.07, magic: true },
  crossbow: { slot: 'weapon', name: 'Nỏ', em: '🏹', model: 'crossbow_1handed', atk: 7, crit: 0.06, ranged: true },
  bone_axe: { slot: 'weapon', name: 'Rìu xương', em: '🪓', model: 'Skeleton_Axe', atk: 8, crit: 0.03 },
  bone_blade: { slot: 'weapon', name: 'Đao xương', em: '🗡️', model: 'Skeleton_Blade', atk: 7, crit: 0.07 },
  bone_xbow: { slot: 'weapon', name: 'Nỏ xương', em: '🏹', model: 'Skeleton_Crossbow', atk: 8, crit: 0.07, ranged: true },
  bone_staff: { slot: 'weapon', name: 'Trượng xương', em: '🦴', model: 'Skeleton_Staff', atk: 10, crit: 0.05, two: true, magic: true },
  shield: { slot: 'off', name: 'Khiên tròn', em: '🛡️', model: 'shield_round', def: 2, hp: 10 },
  tower: { slot: 'off', name: 'Khiên tháp', em: '🛡️', model: 'shield_square', def: 3, hp: 6 },
  spiked: { slot: 'off', name: 'Khiên gai', em: '🛡️', model: 'shield_spikes', def: 2, atk: 2 },
  crest: { slot: 'off', name: 'Khiên huy hiệu', em: '🛡️', model: 'shield_badge', def: 2, crit: 0.03 },
  tome: { slot: 'off', name: 'Sách phép', em: '📖', model: 'spellbook_open', atk: 3, crit: 0.04 },
  bone_tower: { slot: 'off', name: 'Khiên xương lớn', em: '🛡️', model: 'Skeleton_Shield_Large_B', def: 4, hp: 4 },
  bone_buckler: { slot: 'off', name: 'Khiên xương nhỏ', em: '🛡️', model: 'Skeleton_Shield_Small_A', def: 1, hp: 4, crit: 0.05 },
  jade: { slot: 'charm', name: 'Bùa ngọc bích', em: '🧿', hp: 18, color: '#4fd49a' },
  ruby: { slot: 'charm', name: 'Bùa hồng ngọc', em: '❤️', hp: 10, atk: 2, color: '#ff4f6a' },
  owl: { slot: 'charm', name: 'Bùa mắt cú', em: '🦉', crit: 0.06, color: '#ffc04a' },
  quill: { slot: 'charm', name: 'Bùa bút lông', em: '🪶', atk: 3, crit: 0.03, color: '#ffe27a' },
  star: { slot: 'charm', name: 'Bùa tinh tú', em: '⭐', hp: 8, crit: 0.04, color: '#8fb8ff' },
};

export const MAX_PLUS = 10;
export const BAG_MAX = 30;

export const blankGear = () => ({ items: [], eq: { weapon: null, off: null, charm: null }, stones: 0, seq: 0 });

// Đọc gear từ rpg; lần đầu tặng bộ tân thủ (kiếm + khiên), cộng sẵn cấp vũ khí đã rèn ở thế giới 2D
export function ensureGear(rpg) {
  if (rpg.gear && Array.isArray(rpg.gear.items)) return rpg.gear;
  const g = blankGear();
  const sw = newItem(g, 'sword', 0, Math.min(MAX_PLUS, (rpg.weaponLv || 0) * 2));
  const sh = newItem(g, 'shield', 0, 0);
  g.eq.weapon = sw.uid; g.eq.off = sh.uid;
  rpg.gear = g;
  return g;
}

export function newItem(g, base, rar = 0, plus = 0) {
  const it = { uid: `i${++g.seq}`, base, rar, plus };
  g.items.push(it);
  return it;
}

export const itemOf = (g, uid) => g.items.find((i) => i.uid === uid) || null;
export const itemName = (it) => `${BASES[it.base].name}${it.plus ? ` +${it.plus}` : ''}`;

// Chỉ số của 1 món: gốc × độ hiếm × (1 + 12% mỗi cấp cường hoá)
export function itemStats(it) {
  const b = BASES[it.base], r = RARITY[it.rar].mul, p = 1 + it.plus * 0.12;
  const k = (v) => (v ? Math.round(v * r * p) : 0);
  return { atk: k(b.atk), def: k(b.def), hp: k(b.hp), crit: b.crit ? +(b.crit * (0.8 + r * 0.2) + it.plus * 0.004).toFixed(3) : 0 };
}

// Tổng chỉ số từ đồ đang mặc
export function gearTotals(g) {
  const t = { atk: 0, def: 0, hp: 0, crit: 0 };
  for (const uid of Object.values(g.eq)) {
    const it = uid && itemOf(g, uid); if (!it) continue;
    const s = itemStats(it);
    t.atk += s.atk; t.def += s.def; t.hp += s.hp; t.crit += s.crit;
  }
  t.crit = Math.min(0.5, +t.crit.toFixed(3));
  return t;
}

export function equip(g, uid) {
  const it = itemOf(g, uid); if (!it) return;
  const b = BASES[it.base];
  g.eq[b.slot] = uid;
  if (b.two) g.eq.off = null;
  if (b.slot === 'off') { const w = itemOf(g, g.eq.weapon); if (w && BASES[w.base].two) g.eq.weapon = null; }
}
export function unequip(g, slot) { g.eq[slot] = null; }
export const isEquipped = (g, uid) => Object.values(g.eq).includes(uid);

// Cường hoá: vàng + đá + số câu phải trả lời đúng; tỉ lệ thành công giảm từ +5. Thất bại không mất đồ, không tụt cấp.
export function upgradeCost(it) {
  const p = it.plus;
  return {
    gold: Math.round(20 * (p + 1) * (1 + it.rar * 0.5)),
    stones: 1 + Math.floor(p / 2),
    qs: 1 + Math.floor(p / 3),
    rate: p < 5 ? 1 : [0.85, 0.7, 0.55, 0.45, 0.35][p - 5],
  };
}

export const salvageValue = (it) => 1 + it.rar + Math.floor(it.plus / 2);

// ---------- Quái: cấp, tinh anh, rơi đồ ----------
const BAND_LV = { A1: 1, A2: 4, B1: 7, B2: 10, C1: 13, C2: 16 };
export function rollMob(spec, rnd = Math.random) {
  const base = (BAND_LV[spec.lv] || 1) + (spec.lvAdd || 0); // quái vùng xa (map 5–10) cao cấp hơn C2
  const elite = !spec.boss && rnd() < 0.15;
  const lv = base + Math.floor(rnd() * 3) + (elite ? 2 : 0) + (spec.boss ? 2 : 0);
  const k = 1 + (lv - base) * 0.08;
  return {
    lv, elite,
    hp: Math.round(spec.hp * k * (elite ? 1.6 : 1)),
    atk: Math.round(spec.atk * k * (elite ? 1.25 : 1)),
    expMul: elite ? 1.5 : 1, goldMul: elite ? 1.5 : 1,
  };
}

// Rơi đồ khi thắng (đã nhân hệ số giảm thưởng theo ngày dim: 0 thì không rơi gì)
const RAR_W = { A: [70, 25, 5, 0, 0], B: [45, 35, 15, 5, 0], C: [25, 35, 25, 12, 3], boss: [0, 30, 45, 20, 5] };
function pickW(w, rnd) { const s = w.reduce((a, b) => a + b, 0); let x = rnd() * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return 0; }
export function rollDrops(spec, inst, dim, rnd = Math.random) {
  if (!dim) return { stones: 0, item: null };
  const stones = (1 + (inst.elite ? 1 : 0) + (spec.boss ? 3 : 0)) * (dim < 1 ? 1 : 1);
  const chance = spec.boss ? 1 : inst.elite ? 0.45 : 0.18;
  if (rnd() >= chance * dim) return { stones, item: null };
  const keys = Object.keys(BASES);
  const base = keys[Math.floor(rnd() * keys.length)];
  const rar = pickW(spec.boss ? RAR_W.boss : RAR_W[spec.lv?.[0]] || RAR_W.A, rnd);
  return { stones, item: { base, rar } };
}
