// Phase 26A (v1.76.0) · Chuyển máy P2P mã hóa đầu-cuối (thuần frontend, không backend lưu dữ liệu).
// - Mã 6 số dùng 1 lần (hết hạn 5 phút) + QR mang thêm bí mật 128-bit
// - ECDH P-256 → HKDF-SHA256 → AES-GCM 256; mã xác minh 4 ký tự giống nhau trên 2 máy
// - Nén gzip, chia khúc 64KB, giới hạn kích thước, timeout, kiểm tra SHA-256 toàn gói
// Phần lõi mã hóa là hàm thuần (chạy được trên Node 20+ để kiểm thử).

export const SYNC_PROTO = 'imn-sync-v1';
export const PEER_SYNC_PREFIX = 'ielts-imn-sync-';
export const CODE_TTL_MS = 5 * 60 * 1000;
export const CHUNK_BYTES = 64 * 1024;
export const MAX_CIPHER_BYTES = 25 * 1024 * 1024;
export const MAX_PLAIN_BYTES = 25 * 1024 * 1024;
export const MAX_CHUNKS = 2000;
export const TRANSFER_TIMEOUT_MS = 60 * 1000;
export const MAX_CODE_TRIES = 5;

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64url = (u8) => {
  let s = '';
  for (const b of u8) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// ---------- Mã phòng & QR ----------
export function genCode() {
  const u = new Uint32Array(1);
  globalThis.crypto.getRandomValues(u);
  return String(u[0] % 1000000).padStart(6, '0');
}
export function genSecret() {
  const u = new Uint8Array(16);
  globalThis.crypto.getRandomValues(u);
  return b64url(u);
}
export const peerIdFor = (code) => `${PEER_SYNC_PREFIX}${code}`;
export const isValidCode = (code) => /^\d{6}$/.test(String(code || ''));

// QR chứa đường dẫn app + #sync=MÃ.BÍMẬT (quét bằng trình quét trong app)
export function qrPayload(code, secret, base = '') {
  return `${base}#sync=${code}.${secret}`;
}
export function parseQrPayload(text) {
  const m = String(text || '').match(/sync=(\d{6})\.([A-Za-z0-9_-]{16,64})/);
  if (m) return { code: m[1], secret: m[2] };
  const m2 = String(text || '').match(/^\s*(\d{6})\s*$/);
  return m2 ? { code: m2[1], secret: '' } : null;
}

// ---------- Mã hóa ----------
export async function sha256Hex(data) {
  const buf = typeof data === 'string' ? enc.encode(data) : data;
  return toHex(await subtle().digest('SHA-256', buf));
}

export async function makeKeyPair() {
  const kp = await subtle().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pubJwk = await subtle().exportKey('jwk', kp.publicKey);
  return { kp, pubJwk: { kty: pubJwk.kty, crv: pubJwk.crv, x: pubJwk.x, y: pubJwk.y } };
}

function validPubJwk(j) {
  return j && j.kty === 'EC' && j.crv === 'P-256' && typeof j.x === 'string' && typeof j.y === 'string' && j.x.length < 100 && j.y.length < 100;
}

const SAS_ALPHABET = 'ACDEFHJKLMNPRTUVWXY3479';

// Suy ra khóa phiên AES-GCM + mã xác minh (SAS) giống nhau trên 2 máy
export async function deriveSession(kp, myPubJwk, peerPubJwk, code, secret = '') {
  if (!validPubJwk(peerPubJwk)) throw new Error('Khóa của máy kia không hợp lệ');
  const peerPub = await subtle().importKey('jwk', { ...peerPubJwk, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = await subtle().deriveBits({ name: 'ECDH', public: peerPub }, kp.privateKey, 256);
  const pubs = [JSON.stringify(myPubJwk), JSON.stringify(peerPubJwk)].sort().join('|');
  const salt = await subtle().digest('SHA-256', enc.encode(`${SYNC_PROTO}|${code}|${secret}|${pubs}`));
  const hk = await subtle().importKey('raw', shared, 'HKDF', false, ['deriveKey', 'deriveBits']);
  const aesKey = await subtle().deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(`${SYNC_PROTO}|aes`) },
    hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
  const sasBits = new Uint8Array(await subtle().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(`${SYNC_PROTO}|sas`) }, hk, 64));
  let sas = '';
  for (let i = 0; i < 4; i++) sas += SAS_ALPHABET[sasBits[i] % SAS_ALPHABET.length];
  return { aesKey, sas };
}

async function gzip(u8) {
  if (typeof CompressionStream === 'undefined') return { data: u8, gz: false };
  const cs = new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'));
  return { data: new Uint8Array(await new Response(cs).arrayBuffer()), gz: true };
}

async function gunzipLimited(u8, limit) {
  const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader = ds.getReader();
  const parts = []; let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { try { await reader.cancel(); } catch { /* bỏ qua */ } throw new Error('Gói dữ liệu quá lớn'); }
    parts.push(value);
  }
  const out = new Uint8Array(total); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// Đóng gói: JSON → gzip → SHA-256 → AES-GCM
export async function sealPayload(obj, aesKey) {
  const raw = enc.encode(JSON.stringify(obj));
  if (raw.length > MAX_PLAIN_BYTES) throw new Error('Dữ liệu vượt quá 25 MB, không thể chuyển');
  const { data, gz } = await gzip(raw);
  const sha = await sha256Hex(data);
  const iv = new Uint8Array(12); globalThis.crypto.getRandomValues(iv);
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, aesKey, data));
  if (ct.length > MAX_CIPHER_BYTES) throw new Error('Dữ liệu vượt quá 25 MB, không thể chuyển');
  return { iv, ct, sha, gz, rawBytes: raw.length };
}

// Mở gói: AES-GCM (phát hiện sửa đổi) → kiểm tra SHA-256 → giải nén có giới hạn → JSON
export async function openPayload({ iv, ct, sha, gz }, aesKey) {
  if (!(ct instanceof Uint8Array) || ct.length > MAX_CIPHER_BYTES) throw new Error('Gói dữ liệu không hợp lệ');
  let plain;
  try { plain = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv }, aesKey, ct)); }
  catch { throw new Error('Gói dữ liệu bị thay đổi hoặc sai khóa — đã từ chối'); }
  if ((await sha256Hex(plain)) !== sha) throw new Error('Kiểm tra toàn vẹn thất bại — đã từ chối');
  const raw = gz ? await gunzipLimited(plain, MAX_PLAIN_BYTES) : plain;
  if (raw.length > MAX_PLAIN_BYTES) throw new Error('Gói dữ liệu quá lớn');
  return JSON.parse(dec.decode(raw));
}

export function splitChunks(u8, size = CHUNK_BYTES) {
  const out = [];
  for (let i = 0; i < u8.length; i += size) out.push(u8.slice(i, i + size));
  return out;
}
export function joinChunks(chunks, total) {
  const out = new Uint8Array(total); let o = 0;
  for (const c of chunks) { if (o + c.length > total) throw new Error('Khúc dữ liệu sai'); out.set(c, o); o += c.length; }
  if (o !== total) throw new Error('Thiếu khúc dữ liệu');
  return out;
}

// ---------- Tóm tắt dữ liệu để so sánh 2 máy ----------
export function summarizeData({ cards = [], meta = [] }) {
  const m = new Map(meta.map((x) => [x.id, x.value]));
  const vocab = cards.filter((c) => c && c.type !== 'grammar');
  const learned = vocab.filter((c) => c.seen && (c.interval || 0) >= 7).length;
  const seen = vocab.filter((c) => c.seen).length;
  const log = m.get('log') || {};
  const days = Object.keys(log).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Object.entries(log[k] || {}).some(([kk, v]) => kk !== 'frozen' && v > 0)).sort();
  const hero = m.get('hero') || {};
  const settings = m.get('settings') || {};
  const rank = m.get('rank') || {};
  const wallet = m.get('wallet') || {};
  const checkin = m.get('checkin') || {};
  return {
    name: String(settings.profileName || hero.name || '').slice(0, 40),
    tier: Number(rank.tier) || 0,
    cards: vocab.length,
    seen,
    learned,
    studyDays: days.length,
    lastStudy: days[days.length - 1] || '',
    streak: Number(checkin.streak) || 0,
    gold: Number(wallet.gold) || 0,
  };
}

// "Tiến độ" để cảnh báo khi máy gửi ít tiến độ hơn hẳn máy nhận
export const progressScore = (s) => (s?.seen || 0) + (s?.learned || 0) * 3 + (s?.studyDays || 0) * 10 + (s?.tier || 0) * 50;
export function isRiskyOverwrite(senderSum, receiverSum) {
  const a = progressScore(senderSum); const b = progressScore(receiverSum);
  return b > 30 && a < b * 0.6;
}

export function deviceLabel(ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Điện thoại Android' : 'Máy tính bảng Android') : /Windows/.test(ua) ? 'Máy tính Windows' : /Mac OS X/.test(ua) ? 'Máy Mac' : /Linux/.test(ua) ? 'Máy Linux' : 'Thiết bị';
  const br = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt';
  return `${os} · ${br}`;
}

// ---------- Điều khiển kết nối PeerJS ----------
const asU8 = (d) => (d instanceof Uint8Array ? d : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : null);

async function loadPeer() {
  const { loadPeerClass } = await import('./pet-pvp-net.js');
  return loadPeerClass();
}

// MÁY NHẬN: mở phòng, chờ máy gửi. cb: onStatus(text), onHello({sas, info}), onReceived(pkg), onError(msg), onExpire()
export async function openReceiveRoom(cb = {}) {
  const Peer = await loadPeer();
  const code = genCode();
  const secret = genSecret();
  const { kp, pubJwk } = await makeKeyPair();
  let conn = null; let session = null; let locked = false; let closed = false;
  let rx = null; let rxTimer = null;
  const peer = new Peer(peerIdFor(code), { debug: 0 });
  const expireTimer = setTimeout(() => { if (!locked) { cb.onExpire?.(); close(); } }, CODE_TTL_MS);

  function close() {
    if (closed) return; closed = true;
    clearTimeout(expireTimer); clearTimeout(rxTimer);
    try { conn?.close(); } catch { /* bỏ qua */ }
    try { peer.destroy(); } catch { /* bỏ qua */ }
  }
  const fail = (msg) => { cb.onError?.(msg); try { conn?.send({ t: 'error', msg }); } catch { /* bỏ qua */ } setTimeout(close, 300); };

  peer.on('error', (e) => {
    if (closed) return;
    if (e?.type === 'unavailable-id') return fail('Mã bị trùng, hãy tạo mã mới.');
    if (e?.type === 'network' || e?.type === 'server-error' || e?.type === 'socket-error') return fail('Không kết nối được máy chủ ghép nối. Kiểm tra mạng rồi thử lại.');
  });
  peer.on('connection', (c) => {
    if (locked || closed) { try { c.on('open', () => { c.send({ t: 'busy' }); setTimeout(() => c.close(), 200); }); } catch { /* bỏ qua */ } return; }
    locked = true; conn = c;
    clearTimeout(expireTimer);
    c.on('data', async (msg) => {
      try {
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'hello' && !session) {
          if (msg.proto !== SYNC_PROTO) return fail('Phiên bản ứng dụng 2 máy khác nhau. Hãy tải lại trang trên cả 2 máy.');
          session = await deriveSession(kp, pubJwk, msg.pub, code, msg.qr ? secret : '');
          c.send({ t: 'hello', proto: SYNC_PROTO, pub: pubJwk, info: { device: deviceLabel(), summary: cb.localSummary || null } });
          cb.onHello?.({ sas: session.sas, info: msg.info || {}, viaQr: !!msg.qr });
        } else if (msg.t === 'meta' && session && !rx) {
          const n = Number(msg.n); const total = Number(msg.total);
          if (!(n > 0 && n <= MAX_CHUNKS && total > 0 && total <= MAX_CIPHER_BYTES)) return fail('Gói dữ liệu không hợp lệ');
          rx = { n, total, iv: new Uint8Array(msg.iv || []), sha: String(msg.sha || ''), gz: !!msg.gz, chunks: new Array(n), got: 0, bytes: 0 };
          if (rx.iv.length !== 12) return fail('Gói dữ liệu không hợp lệ');
          rxTimer = setTimeout(() => fail('Quá thời gian nhận dữ liệu (60 giây). Hãy thử lại.'), TRANSFER_TIMEOUT_MS);
          cb.onStatus?.('Đang nhận dữ liệu… 0%');
        } else if (msg.t === 'chunk' && rx) {
          const i = Number(msg.i); const u8 = asU8(msg.d);
          if (!(i >= 0 && i < rx.n) || !u8 || rx.chunks[i]) return;
          rx.bytes += u8.length;
          if (rx.bytes > rx.total) return fail('Gói dữ liệu không hợp lệ');
          rx.chunks[i] = u8; rx.got++;
          cb.onProgress?.(rx.got / rx.n);
          if (rx.got === rx.n) {
            clearTimeout(rxTimer);
            const ct = joinChunks(rx.chunks, rx.total);
            const pkg = await openPayload({ iv: rx.iv, ct, sha: rx.sha, gz: rx.gz }, session.aesKey);
            rx = null;
            const res = await cb.onReceived?.(pkg);
            c.send({ t: 'done', ok: true, summary: res?.summary || null });
            setTimeout(close, 800);
          }
        } else if (msg.t === 'cancel') {
          cb.onError?.('Máy gửi đã hủy.'); close();
        }
      } catch (e) {
        fail(e?.message || 'Có lỗi khi nhận dữ liệu');
      }
    });
    c.on('close', () => { if (!closed) { cb.onError?.('Mất kết nối với máy gửi.'); close(); } });
  });

  await new Promise((res, rej) => {
    peer.on('open', res);
    setTimeout(() => rej(new Error('Không kết nối được máy chủ ghép nối. Kiểm tra mạng rồi thử lại.')), 15000);
  });

  return {
    code, secret,
    expiresAt: Date.now() + CODE_TTL_MS,
    accept() { if (conn && session) conn.send({ t: 'accept' }); },
    deny() { try { conn?.send({ t: 'deny' }); } catch { /* bỏ qua */ } setTimeout(close, 300); },
    close,
  };
}

// MÁY GỬI: kết nối theo mã. cb: onHello({sas, info}), onAccepted(), onProgress(p), onDone(summary), onError(msg)
export async function connectSendRoom(code, secret = '', cb = {}) {
  if (!isValidCode(code)) throw new Error('Mã gồm đúng 6 chữ số');
  const Peer = await loadPeer();
  const { kp, pubJwk } = await makeKeyPair();
  const peer = new Peer(undefined, { debug: 0 });
  let conn = null; let session = null; let closed = false;
  const close = () => { if (closed) return; closed = true; try { conn?.close(); } catch { /* bỏ qua */ } try { peer.destroy(); } catch { /* bỏ qua */ } };

  await new Promise((res, rej) => {
    peer.on('open', res);
    peer.on('error', (e) => rej(new Error(e?.type === 'peer-unavailable' ? 'Không tìm thấy mã này. Kiểm tra lại 6 số trên máy kia (mã chỉ dùng trong 5 phút).' : 'Không kết nối được. Kiểm tra mạng rồi thử lại.')));
    setTimeout(() => rej(new Error('Không kết nối được máy chủ ghép nối. Kiểm tra mạng rồi thử lại.')), 15000);
  });

  conn = peer.connect(peerIdFor(code), { reliable: true, serialization: 'binary' });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('Không tìm thấy mã này. Kiểm tra lại 6 số trên máy kia (mã chỉ dùng trong 5 phút).')), 12000);
    peer.on('error', (e) => { clearTimeout(t); rej(new Error(e?.type === 'peer-unavailable' ? 'Không tìm thấy mã này. Kiểm tra lại 6 số trên máy kia (mã chỉ dùng trong 5 phút).' : 'Không kết nối được 2 máy. Thử cho 2 máy dùng chung một Wi-Fi.')); });
    conn.on('open', () => { clearTimeout(t); res(); });
  });

  conn.on('data', async (msg) => {
    try {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'busy') { cb.onError?.('Máy kia đang kết nối với thiết bị khác. Hãy tạo mã mới.'); close(); }
      else if (msg.t === 'hello' && !session) {
        session = await deriveSession(kp, pubJwk, msg.pub, code, secret);
        cb.onHello?.({ sas: session.sas, info: msg.info || {} });
      } else if (msg.t === 'accept') cb.onAccepted?.();
      else if (msg.t === 'deny') { cb.onError?.('Máy nhận đã từ chối.'); close(); }
      else if (msg.t === 'done') { cb.onDone?.(msg.summary || null); setTimeout(close, 500); }
      else if (msg.t === 'error') { cb.onError?.(String(msg.msg || 'Máy nhận báo lỗi').slice(0, 200)); close(); }
    } catch (e) { cb.onError?.(e?.message || 'Có lỗi khi kết nối'); close(); }
  });
  conn.on('close', () => { if (!closed) { cb.onError?.('Mất kết nối với máy nhận.'); close(); } });

  conn.send({ t: 'hello', proto: SYNC_PROTO, pub: pubJwk, qr: !!secret, info: { device: deviceLabel(), summary: cb.localSummary || null } });

  return {
    async send(pkg) {
      if (!session) throw new Error('Chưa xác minh với máy kia');
      const sealed = await sealPayload(pkg, session.aesKey);
      const chunks = splitChunks(sealed.ct);
      if (chunks.length > MAX_CHUNKS) throw new Error('Dữ liệu quá lớn');
      conn.send({ t: 'meta', n: chunks.length, total: sealed.ct.length, iv: [...sealed.iv], sha: sealed.sha, gz: sealed.gz });
      for (let i = 0; i < chunks.length; i++) {
        conn.send({ t: 'chunk', i, d: chunks[i].buffer });
        cb.onProgress?.((i + 1) / chunks.length);
        if (i % 8 === 7) await new Promise((r) => setTimeout(r, 15)); // nhường luồng, tránh tràn bộ đệm
      }
    },
    cancel() { try { conn?.send({ t: 'cancel' }); } catch { /* bỏ qua */ } setTimeout(close, 200); },
    close,
  };
}
