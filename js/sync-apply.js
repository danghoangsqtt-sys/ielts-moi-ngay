// Phase 26A (v1.76.0) · Áp dụng gói dữ liệu nhận từ máy khác + Hoàn tác 7 ngày.
// Bản chụp Hoàn tác lưu ở kho IndexedDB riêng `ielts-undo` (chỉ giữ 1 bản, tự xóa sau 7 ngày).
import { all, getMeta, setMeta } from './db.js';
import { buildBackupData, writeAllStores } from './srs.js';
import { sanitizePackage, DEVICE_META_KEYS } from './sync-guard.js';
import { summarizeData } from './device-sync.js';

export const UNDO_DAYS = 7;
const UNDO_DB = 'ielts-undo';
const UNDO_STORE = 'snap';

function undoDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(UNDO_DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(UNDO_STORE)) r.result.createObjectStore(UNDO_STORE); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function undoOp(mode, fn) {
  const d = await undoDb();
  try {
    return await new Promise((res, rej) => {
      const t = d.transaction(UNDO_STORE, mode);
      const q = fn(t.objectStore(UNDO_STORE));
      t.oncomplete = () => res(q?.result);
      t.onerror = () => rej(t.error);
    });
  } finally { d.close(); }
}

export async function localSummary() {
  return summarizeData({ cards: await all('cards'), meta: await all('meta') });
}

export async function buildSyncPackage() {
  return buildBackupData();
}

export async function undoInfo() {
  const info = await getMeta('syncUndoInfo', null);
  if (!info?.at) return null;
  if (Date.now() - info.at > UNDO_DAYS * 864e5) { await clearUndo(); return null; }
  return info;
}

export async function clearUndo() {
  try { await undoOp('readwrite', (st) => st.delete('last')); } catch { /* bỏ qua */ }
  await setMeta('syncUndoInfo', null);
}

// Ghi gói đã nhận: lọc an toàn → chụp bản cũ → ghi đè → nhật ký
export async function applyReceivedPackage(pkg, { from = '' } = {}) {
  const localMeta = await all('meta');
  const { data, report } = sanitizePackage(pkg, localMeta);
  const before = await buildBackupData();
  const beforeSum = summarizeData(before);
  await undoOp('readwrite', (st) => st.put({ at: Date.now(), data: before }, 'last'));
  await writeAllStores(data);
  const afterSum = summarizeData(data);
  const at = Date.now();
  await setMeta('syncUndoInfo', { at, from, before: beforeSum });
  const log = (await getMeta('syncLog', [])) || [];
  log.push({ at, dir: 'in', from: String(from).slice(0, 60), cards: afterSum.cards, goldBefore: beforeSum.gold, goldAfter: afterSum.gold, kept: report.protectedKept });
  await setMeta('syncLog', log.slice(-20));
  return { report, summary: afterSum, before: beforeSum };
}

// Hoàn tác: khôi phục bản chụp trước lần nhận gần nhất
export async function undoLastSync() {
  const info = await undoInfo();
  if (!info) throw new Error('Không còn bản để hoàn tác (quá 7 ngày hoặc chưa nhận dữ liệu).');
  const snap = await undoOp('readonly', (st) => st.get('last'));
  if (!snap?.data) throw new Error('Không tìm thấy bản chụp để hoàn tác.');
  // Giữ khóa riêng thiết bị hiện tại (hình nền, thông báo, mốc giờ…), còn lại trả về đúng bản cũ
  const curMeta = await all('meta');
  const keep = curMeta.filter((m) => DEVICE_META_KEYS.includes(m.id) || /^push/i.test(m.id));
  const keepIds = new Set(keep.map((m) => m.id));
  const meta = [...snap.data.meta.filter((m) => !keepIds.has(m.id)), ...keep];
  await writeAllStores({ ...snap.data, meta });
  await clearUndo();
  return summarizeData(snap.data);
}
