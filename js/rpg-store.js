// Dữ liệu phiêu lưu của người học (meta.rpg): túi, Linh thú, trang bị, số trận mỗi ngày.
// Tách từ Thế giới 2D cũ (đã bỏ ở v1.22.0); giữ nguyên cấu trúc để không mất dữ liệu.
import { getMeta, updateMeta } from './db.js';

const BLANK_RPG = () => ({
  zone: 'village',
  heroCls: 'knight',
  weaponLv: 0,
  orbs: 3,
  pets: {},
  seen: [],
  activePet: null,
  npcQuests: {},
  chests: {},
  defeated: {},
  zoneKills: {},
  chestsOpened: 0,
  battlesToday: { date: '', count: 0 },
});

export async function getRpg() {
  const r = await getMeta('rpg', null);
  return { ...BLANK_RPG(), ...(r || {}) };
}
export async function saveRpg(fn) {
  return updateMeta('rpg', (cur) => {
    const next = { ...BLANK_RPG(), ...(cur || {}) };
    const out = fn(next);
    return out === undefined ? next : out;
  }, BLANK_RPG());
}

// Tỉ lệ thu phục Linh thú: quái càng yếu máu càng dễ bắt
export function catchProb(mob, hp) {
  const ratio = Math.max(0, Math.min(1, hp / mob.hp));
  const p = mob.catchBase * (0.45 + (1 - ratio) * 1.15) + (ratio <= 0.4 ? 0.15 : 0);
  return Math.max(0.12, Math.min(0.95, p));
}
