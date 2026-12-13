// Kết nối PvP 2 thiết bị qua WebRTC P2P (Phòng 4 số + Mã QR · iOS & Android · Phase 23B)
// Chỉ tải PeerJS & QRCode động khi người dùng mở chế độ 2 Người (không ảnh hưởng tốc độ khởi động hay chế độ offline).
// Phase 26A (S3): thư viện đóng gói cục bộ trong vendor/ (không tải từ CDN lúc chạy).

const PEER_PREFIX = 'ielts-imn-pvp-';
let peerModPromise = null;
let qrModPromise = null;

export async function loadPeerClass() {
  if (!peerModPromise) {
    peerModPromise = import('../vendor/peerjs/peerjs.esm.js').then((m) => m.Peer || m.default);
  }
  return peerModPromise;
}

export async function renderQrDataUrl(text, width = 220) {
  try {
    if (!qrModPromise) {
      qrModPromise = import('../vendor/qrcode/qrcode.esm.js').then((m) => m.default || m);
    }
    const QR = await qrModPromise;
    return await QR.toDataURL(text, { width, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } });
  } catch {
    return null;
  }
}

export function randomRoomCode() {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function roomJoinUrl(code) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#pvp=${encodeURIComponent(code)}`;
}

export function readJoinCodeFromHash() {
  const m = String(location.hash || '').match(/pvp=(\d{4})/);
  return m ? m[1] : null;
}

// Tạo phiên P2P (host hoặc guest)
export async function createPvpSession({ role = 'host', code = null, onStatus, onMessage, onClose }) {
  const Peer = await loadPeerClass();
  const roomCode = role === 'host' ? (code || randomRoomCode()) : String(code || '').trim();
  const peerId = role === 'host' ? `${PEER_PREFIX}${roomCode}` : `${PEER_PREFIX}g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  let peer = null;
  let conn = null;
  let closed = false;

  const wireConn = (c) => {
    conn = c;
    c.on('open', () => onStatus?.('connected', roomCode));
    c.on('data', (msg) => {
      if (msg && typeof msg === 'object') onMessage?.(msg);
    });
    c.on('close', () => {
      if (!closed) { closed = true; onClose?.('Đối thủ đã rời phòng.'); }
    });
    c.on('error', (err) => onStatus?.('error', err?.message || 'Lỗi kết nối P2P'));
  };

  await new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) { settled = true; reject(new Error('Hết thời gian kết nối máy chủ ghép phòng. Hãy kiểm tra Wi-Fi/4G!')); }
    }, 10000);

    peer = new Peer(peerId, { debug: 0 });
    peer.on('open', () => {
      clearTimeout(timer);
      if (!settled) { settled = true; resolve(); }
      if (role === 'host') {
        onStatus?.('waiting', roomCode);
        peer.on('connection', (incoming) => {
          if (conn && conn.open) { incoming.close(); return; }
          wireConn(incoming);
        });
      } else {
        onStatus?.('connecting', roomCode);
        const out = peer.connect(`${PEER_PREFIX}${roomCode}`, { reliable: true });
        wireConn(out);
      }
    });
    peer.on('error', (err) => {
      clearTimeout(timer);
      const msg = err?.type === 'peer-unavailable'
        ? `Không tìm thấy phòng ${roomCode}. Hãy kiểm tra lại 4 chữ số!`
        : err?.type === 'unavailable-id'
          ? 'Mã phòng vừa bị trùng, hãy thử tạo lại!'
          : (err?.message || 'Lỗi kết nối P2P');
      if (!settled) { settled = true; reject(new Error(msg)); }
      else onStatus?.('error', msg);
    });
  });

  return {
    role,
    roomCode,
    send(payload) {
      if (conn && conn.open) conn.send(payload);
    },
    destroy() {
      closed = true;
      try { conn?.close(); } catch {}
      try { peer?.destroy(); } catch {}
    },
  };
}
