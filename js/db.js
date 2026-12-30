// Lớp lưu trữ IndexedDB ('ielts-app', v1: cards, texts, meta).
import { DEFAULTS } from './balance.js';

export const STORES = ['cards', 'texts', 'meta'];

let dbp;
export function db() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('ielts-app', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  });
}

export async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); let out; const r = fn(t.objectStore(store));
    if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('IndexedDB transaction bị huỷ'));
  });
}

export const all = (s) => tx(s, 'readonly', (st) => st.getAll());
export const get = (s, id) => tx(s, 'readonly', (st) => st.get(id));
export const put = (s, v) => tx(s, 'readwrite', (st) => st.put(v));
export const putMany = (s, arr) => tx(s, 'readwrite', (st) => { arr.forEach((v) => st.put(v)); });
export const delMany = (s, ids) => tx(s, 'readwrite', (st) => { ids.forEach((id) => st.delete(id)); });
export const clearStore = (s) => tx(s, 'readwrite', (st) => st.clear());
let _metaWriteHook = null;
export function onMetaWrite(fn) { _metaWriteHook = fn; }

export const getMeta = async (id, def) => { const v = await get('meta', id); return v ? v.value : def; };
export const setMeta = async (id, value) => {
  await put('meta', { id, value });
  if (_metaWriteHook && !String(id).startsWith('__')) _metaWriteHook(id, value);
};

// Đọc và ghi các khóa liên quan trong cùng giao dịch. Hàm sửa đồng bộ, trả null để bỏ qua ghi.
export async function updateMetaGroup(ids, edit) {
  if (!ids.length) throw new Error('Thiếu khóa cần ghi');
  const values = {};
  const d = await db();
  const result = await new Promise((resolve, reject) => {
    const t = d.transaction('meta', 'readwrite');
    const store = t.objectStore('meta');
    let pending = ids.length, receipt;
    t.oncomplete = () => resolve(receipt);
    t.onabort = () => reject(t.error || new Error('Không lưu được phần thưởng'));
    for (const id of ids) {
      const req = store.get(id);
      req.onsuccess = () => {
        values[id] = req.result?.value;
        if (--pending) return;
        try {
          receipt = edit(values);
          if (receipt?.then) throw new Error('Cần hàm cập nhật đồng bộ');
          if (receipt !== null) {
            for (const key of ids) store.put({ id: key, value: values[key] });
          }
        } catch (err) { t.abort(); reject(err); }
      };
    }
  });
  if (result !== null) for (const id of ids) _metaWriteHook?.(id, values[id]);
  return result;
}

// Đọc-sửa-ghi một khoá meta trong CÙNG một transaction: hai thao tác chạy song song không ghi đè nhau.
export async function updateMeta(id, fn, def) {
  const d = await db();
  const out = await new Promise((res, rej) => {
    const t = d.transaction('meta', 'readwrite'); const st = t.objectStore('meta'); let resVal;
    const r = st.get(id);
    r.onsuccess = () => {
      const cur = r.result ? r.result.value : (def && typeof def === 'object' ? structuredClone(def) : def);
      const nv = fn(cur); resVal = nv === undefined ? cur : nv; st.put({ id, value: resVal });
    };
    t.oncomplete = () => res(resVal); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('updateMeta bị huỷ'));
  });
  if (_metaWriteHook && !String(id).startsWith('__')) _metaWriteHook(id, out);
  return out;
}

export async function settings() { return { ...DEFAULTS, ...(await getMeta('settings', {})) }; }
export const remindTimesOf = (s = DEFAULTS) => Array.isArray(s.remindTimes) && s.remindTimes.length === 3 ? s.remindTimes : ['08:00', '13:00', s.remindTime || '20:00'];
