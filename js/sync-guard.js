// Phase 26A (v1.76.0) · Bộ lọc gói dữ liệu an toàn cho Nhập tệp & Chuyển máy P2P.
// - Danh sách trắng store, kiểu dữ liệu, giới hạn kích thước (chống gói độc hại / làm treo máy)
// - Loại khóa riêng của thiết bị (thông báo, mốc chống tua giờ, hình nền…) → giữ giá trị của máy nhận
// - Vá lỗ hổng S2: khóa được bảo vệ (vàng, bậc, linh thú…) thiếu/sai niêm phong → giữ dữ liệu máy nhận
import { PROTECTED_META_KEYS, verifySealEntry } from './anti-cheat.js';

export const SYNC_STORES = Object.freeze(['cards', 'texts', 'meta']);
export const SEAL_META_KEY = '__seals__';

// Khóa meta gắn với từng thiết bị: KHÔNG ghi đè từ máy khác
export const DEVICE_META_KEYS = Object.freeze([
  'notify', '__clock__', 'wallpaperBg', 'syncLog', 'syncUndoInfo', 'pomoCustomAudio',
]);
const isDeviceKey = (id) => DEVICE_META_KEYS.includes(id) || /^push/i.test(id);

export const SYNC_LIMITS = Object.freeze({
  maxBytes: 25 * 1024 * 1024, // gói sau giải nén
  maxCards: 60000,
  maxTexts: 6000,
  maxMeta: 3000,
  maxRecordBytes: 2 * 1024 * 1024, // 1 bản ghi
  maxIdLen: 300,
});

function approxBytes(v) {
  try { return JSON.stringify(v).length; } catch { return Infinity; }
}

// Kiểm tra cấu trúc & giới hạn. Trả về chuỗi lỗi tiếng Việt hoặc '' nếu hợp lệ.
export function packageProblem(pkg) {
  if (!pkg || typeof pkg !== 'object') return 'gói dữ liệu không đọc được';
  if (pkg.app !== 'ielts-app-backup') return 'không phải dữ liệu của IELTS Mỗi Ngày';
  const caps = { cards: SYNC_LIMITS.maxCards, texts: SYNC_LIMITS.maxTexts, meta: SYNC_LIMITS.maxMeta };
  for (const s of SYNC_STORES) {
    const arr = pkg[s];
    if (!Array.isArray(arr)) return `thiếu mục "${s}"`;
    if (arr.length > caps[s]) return `mục "${s}" quá lớn (${arr.length})`;
    for (let i = 0; i < arr.length; i++) {
      const x = arr[i];
      if (!x || typeof x !== 'object' || Array.isArray(x)) return `${s}[${i}] sai định dạng`;
      if (typeof x.id !== 'string' || !x.id || x.id.length > SYNC_LIMITS.maxIdLen) return `${s}[${i}] không có id hợp lệ`;
      if (/^__proto__$|^constructor$|^prototype$/.test(x.id)) return `${s}[${i}] id không an toàn`;
      if (approxBytes(x) > SYNC_LIMITS.maxRecordBytes) return `${s}[${i}] quá lớn`;
    }
  }
  if (!pkg.cards.length && !pkg.meta.length) return 'gói không có dữ liệu';
  return '';
}

// Lọc gói trước khi ghi. `localMeta` = mảng meta hiện có trên máy nhận.
// Trả về { data: {cards, texts, meta}, report: { deviceKept:[], protectedKept:[], protectedOk:[] } }
export function sanitizePackage(pkg, localMeta = []) {
  const bad = packageProblem(pkg);
  if (bad) throw new Error(`Dữ liệu không hợp lệ (${bad}). Dữ liệu trên máy này chưa bị thay đổi.`);

  const localMap = new Map((localMeta || []).filter((m) => m && typeof m.id === 'string').map((m) => [m.id, m]));
  const pkgMap = new Map(pkg.meta.map((m) => [m.id, m]));
  const report = { deviceKept: [], protectedKept: [], protectedOk: [] };

  // 1) Khóa riêng thiết bị: bỏ bản của gói, giữ bản của máy nhận
  for (const id of [...pkgMap.keys()]) {
    if (isDeviceKey(id)) { pkgMap.delete(id); report.deviceKept.push(id); }
  }
  for (const [id, m] of localMap) if (isDeviceKey(id)) pkgMap.set(id, m);

  // 2) Khóa được bảo vệ: bắt buộc niêm phong hợp lệ trong gói
  const pkgSeals = { ...((pkgMap.get(SEAL_META_KEY) || {}).value || {}) };
  const localSeals = (localMap.get(SEAL_META_KEY) || {}).value || {};
  for (const key of PROTECTED_META_KEYS) {
    const entry = pkgMap.get(key);
    if (!entry) {
      // Gói không có khóa này → giữ của máy nhận (nếu có)
      if (localMap.has(key)) { pkgMap.set(key, localMap.get(key)); if (localSeals[key]) pkgSeals[key] = localSeals[key]; else delete pkgSeals[key]; }
      else delete pkgSeals[key];
      continue;
    }
    const seal = pkgSeals[key];
    const chk = verifySealEntry(key, entry.value, seal);
    if (seal && seal.sig && chk.valid && !chk.unsealed) { report.protectedOk.push(key); continue; }
    // Thiếu hoặc sai niêm phong → không tin dữ liệu gói
    report.protectedKept.push(key);
    if (localMap.has(key)) pkgMap.set(key, localMap.get(key)); else pkgMap.delete(key);
    if (localSeals[key]) pkgSeals[key] = localSeals[key]; else delete pkgSeals[key];
  }
  pkgMap.set(SEAL_META_KEY, { id: SEAL_META_KEY, value: pkgSeals });

  return {
    data: { cards: pkg.cards, texts: pkg.texts, meta: [...pkgMap.values()] },
    report,
  };
}

// Thông báo dễ hiểu cho người học sau khi nhập
export function reportText(report) {
  if (!report?.protectedKept?.length) return '';
  const names = { wallet: 'vàng/kim cương', rank: 'bậc nhân vật', spiritPets: 'linh thú', petBag: 'túi linh thú', checkin: 'điểm danh', inv: 'túi đồ' };
  return `Một số dữ liệu không xác minh được nên giữ nguyên trên máy này: ${report.protectedKept.map((k) => names[k] || k).join(', ')}.`;
}
