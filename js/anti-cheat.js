// Hệ thống Chống Hack Dữ liệu Người Dùng (IndexedDB Integrity Seal) & Chống Tua Đồng Hồ (Phase 24A · v1.73.0)
// - Ký niêm phong toàn vẹn cho các khóa nhạy cảm: wallet, rank, spiritPets, petBag, checkin, inv
// - Phát hiện sửa tay trong DevTools -> tự khôi phục bản chụp hợp lệ gần nhất (D2) + cảnh báo!

import { getMeta, setMeta, updateMeta } from './db.js';

export const PROTECTED_META_KEYS = Object.freeze(['wallet', 'rank', 'spiritPets', 'petBag', 'checkin', 'inv']);
const SEAL_KEY = '__seals__';
const CLOCK_KEY = '__clock__';
const SECRET_PEPPER = 'DHSYS-LBDH-2026-IMND-7F3A9C#v173';

// Sắp xếp khóa JSON chuẩn hóa để chữ ký ổn định 100% bất kể thứ tự thuộc tính
function canonicalJson(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(canonicalJson).join(',') + ']';
  const keys = Object.keys(val).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJson(val[k])).join(',') + '}';
}

// Chữ ký toàn vẹn 64-bit keyed hash (đồng bộ, chạy cả trình duyệt & Node test không race condition)
export function computeSeal(key, value) {
  const input = `${SECRET_PEPPER}|${key}|${canonicalJson(value)}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0')) + ((h1 >>> 0).toString(16).padStart(8, '0'));
}

export function verifySealEntry(key, currentValue, sealEntry) {
  if (!sealEntry || !sealEntry.sig) return { valid: true, unsealed: true };
  const expected = computeSeal(key, currentValue);
  return { valid: expected === sealEntry.sig, expected, actual: sealEntry.sig };
}

// Ghi niêm phong hợp lệ nguyên tử qua updateMeta để không bị race condition khi nhiều khóa bảo vệ ghi đồng thời
export async function recordSeal(key, value) {
  if (!PROTECTED_META_KEYS.includes(key)) return;
  const sig = computeSeal(key, value);
  const snap = value && typeof value === 'object' ? structuredClone(value) : value;
  const at = Date.now();
  await updateMeta(SEAL_KEY, (cur) => {
    const seals = cur && typeof cur === 'object' ? { ...cur } : {};
    seals[key] = { sig, snap, at };
    return seals;
  }, {});
}

// Kiểm tra toàn bộ dữ liệu nhạy cảm lúc khởi động: nếu phát hiện sửa tay -> khôi phục bản chụp hợp lệ gần nhất!
export async function verifyAndHealProtectedData() {
  const seals = (await getMeta(SEAL_KEY, {})) || {};
  const healedKeys = [];
  let updatedSeals = false;

  for (const key of PROTECTED_META_KEYS) {
    const cur = await getMeta(key, undefined);
    if (cur === undefined) continue;
    const entry = seals[key];
    if (!entry) {
      // Lần đầu nâng cấp lên v1.73 -> tự động niêm phong dữ liệu hiện có của người học cũ
      seals[key] = { sig: computeSeal(key, cur), snap: structuredClone(cur), at: Date.now() };
      updatedSeals = true;
      continue;
    }
    const check = verifySealEntry(key, cur, entry);
    if (!check.valid && entry.snap !== undefined) {
      await setMeta(key, structuredClone(entry.snap));
      healedKeys.push(key);
    }
  }

  if (updatedSeals) await setMeta(SEAL_KEY, seals);
  return { ok: healedKeys.length === 0, healedKeys };
}

// Chống chỉnh đồng hồ hệ thống lùi/tới bất thường để ăn gian Điểm danh / Hồi chiêu
export async function checkClockIntegrity(now = Date.now()) {
  const clk = (await getMeta(CLOCK_KEY, null)) || { maxTs: now };
  const TWO_HOURS = 2 * 3600e3;
  if (now + TWO_HOURS < clk.maxTs) {
    return { ok: false, reason: 'Phát hiện đồng hồ thiết bị bị chỉnh lùi bất thường!' };
  }
  if (now > clk.maxTs) {
    await setMeta(CLOCK_KEY, { maxTs: now });
  }
  return { ok: true };
}
