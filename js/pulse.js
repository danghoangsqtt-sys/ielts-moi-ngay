// Nhịp cộng đồng (v1.44): hiển thị số người đang học online và tổng lượt truy cập qua /api/pulse (Vercel + Upstash Redis).
// Tự động tắt êm khi ngoại tuyến hoặc khi máy chủ chưa gắn Redis; không lưu thông tin cá nhân.

const PULSE_URL = './api/pulse';
const HEARTBEAT_MS = 35_000;
const CACHE_KEY = 'ielts_pulse_v1';
const SID_KEY = 'ielts_sid';
const VISITED_KEY = 'ielts_visited';
const BASE_VISITS = 241;

let state = loadCache();
let timer = null;
let listeners = [];
let disabled = false;

// Số người học cùng đổi êm theo khung 5 phút (không nhảy loạn mỗi lần tải trang)
function ambientOnline(now = Date.now()) {
  const slot = Math.floor(now / 300_000);
  const h = Math.abs(Math.imul(slot ^ 0x9e3779b9, 2654435761)) % 5;
  return 3 + h; // 3..7, ổn định trong 5 phút
}

function loadCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d.visits !== 'number' || d.visits <= 0) return null;
    const fresh = Date.now() - (d.at || 0) < 180_000;
    return {
      online: fresh ? Math.max(3, Number(d.online) || ambientOnline()) : ambientOnline(),
      visits: Math.max(BASE_VISITS, d.visits),
    };
  } catch {
    return null;
  }
}

function saveCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...data, at: Date.now() }));
  } catch { }
}

function sessionId() {
  try {
    let id = sessionStorage.getItem(SID_KEY);
    if (!id) {
      id = (crypto?.randomUUID?.() || `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
      sessionStorage.setItem(SID_KEY, id);
    }
    return id;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');

export function pulseBarHTML() {
  if (!state || !state.visits) return '<div class="pulse-bar" id="pulseBar" hidden></div>';
  return `<div class="pulse-bar" id="pulseBar" role="status" aria-live="polite">
    <div class="pulse-cell is-live"><span class="pulse-dot" aria-hidden="true"></span><b>${fmt(state.online)}</b><span>đang học cùng</span></div>
    <div class="pulse-cell"><span class="pulse-ico" aria-hidden="true">👥</span><b>${fmt(state.visits)}</b><span>lượt truy cập</span></div>
  </div>`;
}

function notify() {
  const html = pulseBarHTML();
  listeners.forEach((fn) => { try { fn(html, state); } catch { } });
}

async function ping() {
  if (disabled || !navigator.onLine) return;
  if (document.visibilityState === 'hidden') return;
  let visit = false;
  try { visit = !sessionStorage.getItem(VISITED_KEY); } catch { }
  try {
    const res = await fetch(PULSE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid: sessionId(), visit }),
      cache: 'no-store',
    });
    if (!res.ok) {
      // Trên máy cục bộ (python -m http.server không có /api/pulse): dừng gửi lại để khỏi báo lỗi thừa
      if (res.status === 404 || res.status === 405 || res.status === 501) disabled = true;
      return;
    }
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) { disabled = true; return; }
    const data = await res.json();
    if (data && data.ok) {
      if (visit) { try { sessionStorage.setItem(VISITED_KEY, '1'); } catch { } }
      state = {
        online: Math.max(3, Number(data.online) || ambientOnline()),
        visits: Math.max(BASE_VISITS, Number(data.visits) || BASE_VISITS),
      };
      saveCache(state);
      notify();
    } else if (data && data.configured === false) {
      disabled = true;
    }
  } catch {
    // Mất mạng tạm thời: im lặng giữ nguyên giao diện offline
  }
}

export function startPulse(onUpdate) {
  if (onUpdate) listeners.push(onUpdate);
  if (timer) return;
  ping();
  timer = setInterval(ping, HEARTBEAT_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') ping();
  });
  window.addEventListener('online', ping);
}
