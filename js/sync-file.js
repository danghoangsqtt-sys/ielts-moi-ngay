// Phase 26B (v1.77.0) · Tệp chuyển máy mã hóa bằng mã PIN 6 số (gửi qua Zalo / Messenger / Email).
// - PIN ngẫu nhiên hiện to lúc xuất (không đưa vào nội dung chia sẻ)
// - PBKDF2-SHA256 600.000 vòng + muối 16 byte → AES-GCM 256; nén gzip; GCM phát hiện sửa đổi
// - Khóa thử 30 giây sau 5 lần sai PIN liên tiếp
// Lõi là hàm thuần (chạy được trên Node 20+ để kiểm thử).

export const FILE_APP = 'ielts-sync-file';
export const FILE_VERSION = 1;
export const KDF_ITER = 600000;
export const MAX_FILE_BYTES = 40 * 1024 * 1024;
export const MAX_PLAIN_BYTES = 25 * 1024 * 1024;
export const PIN_MAX_TRIES = 5;
export const PIN_LOCK_MS = 30 * 1000;

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

function b64(u8) {
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(s);
}
function unb64(str) {
  const s = atob(String(str || ''));
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

export function genPin() {
  const u = new Uint32Array(1);
  globalThis.crypto.getRandomValues(u);
  return String(u[0] % 1000000).padStart(6, '0');
}
export const isValidPin = (p) => /^\d{6}$/.test(String(p || ''));

async function deriveKey(pin, salt, iter) {
  const base = await subtle().importKey('raw', enc.encode(`imn-file|${pin}`), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function gzip(u8) {
  if (typeof CompressionStream === 'undefined') return { data: u8, gz: false };
  const cs = new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'));
  return { data: new Uint8Array(await new Response(cs).arrayBuffer()), gz: true };
}
async function gunzipLimited(u8, limit) {
  const reader = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const parts = []; let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { try { await reader.cancel(); } catch { /* bỏ qua */ } throw new Error('Tệp quá lớn'); }
    parts.push(value);
  }
  const out = new Uint8Array(total); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// Mã hóa gói dữ liệu → chuỗi JSON của tệp (không chứa PIN)
export async function encryptToFile(pkg, pin, { iter = KDF_ITER, summary = null } = {}) {
  if (!isValidPin(pin)) throw new Error('PIN phải gồm 6 chữ số');
  const raw = enc.encode(JSON.stringify(pkg));
  if (raw.length > MAX_PLAIN_BYTES) throw new Error('Dữ liệu vượt quá 25 MB');
  const { data, gz } = await gzip(raw);
  const salt = new Uint8Array(16); globalThis.crypto.getRandomValues(salt);
  const iv = new Uint8Array(12); globalThis.crypto.getRandomValues(iv);
  const key = await deriveKey(pin, salt, iter);
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(`${FILE_APP}|${FILE_VERSION}`) }, key, data));
  // Phần "hint" chỉ là nhãn hiển thị không nhạy cảm (tên rút gọn, số thẻ, ngày) để người học biết tệp của ai
  const hint = summary ? { name: summary.name ? `${String(summary.name).slice(0, 1)}***` : '', cards: Number(summary.cards) || 0 } : null;
  return JSON.stringify({
    app: FILE_APP, v: FILE_VERSION, created: new Date().toISOString(),
    kdf: { alg: 'PBKDF2-SHA256', iter, salt: b64(salt) },
    enc: { alg: 'AES-GCM', iv: b64(iv), gz },
    hint, ct: b64(ct),
  });
}

export function isSyncFile(obj) {
  return !!obj && typeof obj === 'object' && obj.app === FILE_APP && obj.v === FILE_VERSION && typeof obj.ct === 'string';
}

export function parseSyncFileText(text) {
  if (typeof text !== 'string' || text.length > MAX_FILE_BYTES * 1.4) throw new Error('Tệp quá lớn hoặc không đọc được');
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('Tệp không đúng định dạng'); }
  return obj;
}

// Giải mã tệp → gói dữ liệu. Sai PIN / tệp bị sửa → lỗi.
export async function decryptFile(obj, pin) {
  if (!isSyncFile(obj)) throw new Error('Đây không phải tệp chuyển máy của IELTS Mỗi Ngày');
  if (!isValidPin(pin)) throw new Error('PIN phải gồm 6 chữ số');
  const iter = Number(obj.kdf?.iter);
  if (obj.kdf?.alg !== 'PBKDF2-SHA256' || !(iter >= 100000 && iter <= 5000000)) throw new Error('Tệp không hợp lệ');
  const salt = unb64(obj.kdf.salt); const iv = unb64(obj.enc?.iv); const ct = unb64(obj.ct);
  if (salt.length !== 16 || iv.length !== 12 || ct.length > MAX_FILE_BYTES) throw new Error('Tệp không hợp lệ');
  const key = await deriveKey(pin, salt, iter);
  let plain;
  try { plain = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(`${FILE_APP}|${FILE_VERSION}`) }, key, ct)); }
  catch { throw new Error('Sai mã PIN hoặc tệp đã bị thay đổi'); }
  const raw = obj.enc?.gz ? await gunzipLimited(plain, MAX_PLAIN_BYTES) : plain;
  if (raw.length > MAX_PLAIN_BYTES) throw new Error('Tệp quá lớn');
  return JSON.parse(dec.decode(raw));
}

// Bộ đếm thử sai PIN (theo phiên làm việc)
export function createPinLimiter(now = () => Date.now()) {
  let fails = 0; let lockedUntil = 0;
  return {
    check() {
      const t = now();
      if (t < lockedUntil) return { ok: false, waitMs: lockedUntil - t };
      return { ok: true, waitMs: 0 };
    },
    fail() {
      fails++;
      if (fails >= PIN_MAX_TRIES) { lockedUntil = now() + PIN_LOCK_MS; fails = 0; }
      return PIN_MAX_TRIES - fails;
    },
    success() { fails = 0; lockedUntil = 0; },
  };
}

export const syncFileName = (d = new Date()) => `IELTS-chuyen-may-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`;
// .txt (không phải .json): Chrome Android chỉ cho chia sẻ tệp văn bản/ảnh/pdf, .json bị chặn nên bảng chia sẻ không hiện.
export const isSyncFileName = (n = '') => /\.(json|txt)$/i.test(n);

// Nội dung đi kèm khi chia sẻ — tuyệt đối không chứa PIN
export function shareText() {
  return 'Tệp chuyển dữ liệu IELTS Mỗi Ngày. Mở app trên máy tính → Cài đặt → 📲 Thiết bị & Đồng bộ → Nhận bằng tệp. Mã PIN xem trên điện thoại (không gửi kèm).';
}
