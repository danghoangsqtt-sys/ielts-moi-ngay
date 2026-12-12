// Nhắc học 3 phiên/ngày (.ics, Google Calendar, Notification API) & thanh thông báo cập nhật SW (Task 1.3).
import { DAY, pad, toast } from './utils.js';
import { getMeta, setMeta } from './db.js';
import { queueInfo } from './srs.js';

export function icsFile(times) {
  const arr = Array.isArray(times) ? times : [times];
  const labels = ['Sáng', 'Chiều', 'Tối'];
  const t = new Date(Date.now() + DAY);
  const ymd = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const url = location.origin + location.pathname;
  const events = arr.flatMap((tm, i) => {
    const [h, m] = (tm || '20:00').split(':');
    const lab = labels[i] || `Phiên ${i + 1}`;
    return ['BEGIN:VEVENT',
      `UID:ielts-daily-s${i + 1}-${Date.now()}@ielts-app`, `DTSTAMP:${stamp}`, `DTSTART:${ymd}T${h}${m}00`, 'DURATION:PT25M', 'RRULE:FREQ=DAILY',
      `SUMMARY:Học IELTS · Phiên ${lab} 📚`, `DESCRIPTION:Hoàn thành phiên ${lab} (đủ 3 phiên/ngày để không bị trừ EXP và vàng). Mở app: ${url}`, `URL:${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Đến giờ học IELTS phiên ${lab}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IELTS Moi Ngay//VI', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
}

export function gcalLink(time, label = '') {
  const [h, m] = (time || '20:00').split(':'); const t = new Date(Date.now() + DAY);
  const d = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
  const end = new Date(t); end.setHours(+h, +m + 25);
  const e = `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
  const text = label ? `Học IELTS · Phiên ${label} 📚` : 'Học IELTS hôm nay 📚';
  const q = new URLSearchParams({ action: 'TEMPLATE', text, details: 'Hoàn thành đủ 3 phiên/ngày để giữ EXP, vàng và bậc. Mở app: ' + location.origin, dates: `${d}T${h}${m}00/${e}`, recur: 'RRULE:FREQ=DAILY' });
  return 'https://calendar.google.com/calendar/render?' + q;
}

async function postSW(msg) {
  const reg = await navigator.serviceWorker?.ready;
  const sw = reg?.active || navigator.serviceWorker?.controller;
  if (sw) { sw.postMessage(msg); return true; }
  return false;
}

export async function enableNotifications(onDone) {
  if (!('Notification' in window)) { toast('Trình duyệt này không hỗ trợ thông báo. Hãy dùng lịch nhắc.'); return; }
  const p = await Notification.requestPermission();
  if (p !== 'granted') { toast('Chưa được cấp quyền thông báo'); return; }
  const reg = await navigator.serviceWorker?.ready;
  let periodic = false;
  try { if (reg && 'periodicSync' in reg) { await reg.periodicSync.register('daily-reminder', { minInterval: 3 * 3600e3 }); periodic = true; } } catch {}
  const prev = (await getMeta('notify', {})) || {};
  await setMeta('notify', { ...prev, on: true, periodic });
  await postSW({ type: 'SHOW_LOCK_VOCAB', mode: 'auto', pinned: !!prev.lockPinned });
  toast(periodic ? 'Đã bật! Máy sẽ nhắc xen kẽ từ vựng & phiên học (nhịp 3 giờ).' : 'Đã bật thông báo! Bạn có thể ghim thẻ từ lên màn hình khóa.', 3500);
  onDone?.();
}

export async function pinLockVocab(pinned = true, onDone) {
  if (!('Notification' in window)) { toast('Trình duyệt không hỗ trợ thông báo màn hình khóa.'); return; }
  if (pinned && Notification.permission !== 'granted') {
    const p = await Notification.requestPermission();
    if (p !== 'granted') { toast('Cần cấp quyền thông báo để ghim từ vựng lên màn hình khóa.'); return; }
  }
  const prev = (await getMeta('notify', {})) || {};
  await setMeta('notify', { ...prev, on: pinned ? true : !!prev.on, lockPinned: !!pinned });
  if (pinned) {
    const sent = await postSW({ type: 'SHOW_LOCK_VOCAB', mode: 'vocab', pinned: true });
    toast(sent ? '📌 Đã ghim thẻ từ vựng lên màn hình khóa! Bấm “🔄 Từ khác” để lật từ.' : 'Hãy tải lại app một lần để kích hoạt ghim màn hình khóa.', 3600);
  } else {
    await postSW({ type: 'CLEAR_LOCK_VOCAB' });
    toast('Đã bỏ ghim thẻ từ màn hình khóa.');
  }
  onDone?.();
}

export async function refreshSlotNotification() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const st = (await getMeta('notify', null)) || {};
  if (!st.on && !st.lockPinned) return;
  const now = new Date();
  const hr = now.getHours();
  if (hr < 7 || hr > 22) return;
  const slot = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${hr < 12 ? 'm' : hr < 18 ? 'a' : 'e'}`;
  if (st.lastSlotNotif === slot) return;
  await setMeta('notify', { ...st, lastSlotNotif: slot });
  await postSW({ type: 'SHOW_LOCK_VOCAB', mode: 'auto', pinned: !!st.lockPinned, silent: true });
}

export async function testNotification() {
  if (!('Notification' in window)) { toast('Trình duyệt không hỗ trợ thông báo.'); return; }
  if (Notification.permission !== 'granted') {
    const p = await Notification.requestPermission();
    if (p !== 'granted') { toast('Chưa được cấp quyền thông báo.'); return; }
  }
  const sent = await postSW({ type: 'SHOW_LOCK_VOCAB', mode: 'vocab', pinned: false });
  if (sent) return;
  const reg = await navigator.serviceWorker?.ready;
  const { due, fresh } = await queueInfo();
  try { await reg.showNotification('IELTS Mỗi Ngày', { body: `Bạn có ${due.length} thẻ cần ôn và ${fresh.length} thẻ mới hôm nay.`, icon: './icons/icon-192.png', badge: './icons/badge-96.png', tag: 'ielts-lock-vocab' }); }
  catch { toast('Máy này không hiện được thông báo từ web.'); }
}

// === Phase 9B (v1.54.0): Web Push đúng giờ 4–6 lần/ngày (VAPID + Upstash Redis) ===
function b64ToUint8(b64) {
  const padStr = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + padStr).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function enableWebPush(times, onDone) {
  if (!('Notification' in window) || !('PushManager' in window)) {
    toast('Trình duyệt này chưa hỗ trợ Web Push (iPhone cần iOS ≥16.4 và Thêm vào MH chính).', 4000);
    return;
  }
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (p !== 'granted') { toast('Chưa được cấp quyền thông báo.'); return; }
  try {
    const r0 = await fetch('./api/push');
    const cfg = await r0.json();
    if (!cfg?.configured || !cfg.publicKey) {
      toast('Máy chủ chưa gắn VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY trên Vercel.', 4500);
      return;
    }
    const reg = await navigator.serviceWorker?.ready;
    if (!reg?.pushManager) { toast('Service Worker chưa sẵn sàng — hãy tải lại trang.'); return; }
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(cfg.publicKey) });
    }
    const r1 = await fetch('./api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), times, extraVocab: true, tzOffset: -new Date().getTimezoneOffset() }),
    });
    const j1 = await r1.json();
    if (!j1?.ok) { toast('Không đăng ký được Web Push lúc này.'); return; }
    const prev = (await getMeta('notify', {})) || {};
    await setMeta('notify', { ...prev, on: true, webPush: true });
    toast('🚀 Đã bật Web Push đúng giờ (6 mốc/ngày: 3 phiên + 3 thẻ từ)!', 3800);
    onDone?.();
  } catch {
    toast('Lỗi kết nối Web Push (kiểm tra mạng hoặc biến môi trường Vercel).', 3800);
  }
}

export async function disableWebPush(onDone) {
  try {
    const reg = await navigator.serviceWorker?.ready;
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      await fetch('./api/push', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
  } catch {}
  const prev = (await getMeta('notify', {})) || {};
  await setMeta('notify', { ...prev, webPush: false });
  toast('Đã tắt Web Push đúng giờ.');
  onDone?.();
}

export async function syncWebPushTimes(times) {
  const prev = (await getMeta('notify', {})) || {};
  if (!prev.webPush) return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return;
    await fetch('./api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), times, extraVocab: true, tzOffset: -new Date().getTimezoneOffset() }),
    });
  } catch {}
}

export async function testWebPush() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) { toast('Hãy bật Web Push trước rồi bấm thử.'); return; }
    const r = await fetch('./api/push?test=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), test: true }),
    });
    const j = await r.json();
    toast(j?.ok ? '⚡ Đã gửi tín hiệu Web Push thật từ máy chủ!' : `Không gửi được Push (${j?.error || r.status}).`, 3200);
  } catch {
    toast('Lỗi gửi thử Web Push.');
  }
}

// Thông báo "Có bản mới, tải lại" kiểu Notion khi service worker mới đã sẵn sàng (Task 1.3)
export function showUpdateBar(waiting) {
  if (document.getElementById('swUpdateBar')) return;
  const bar = document.createElement('div');
  bar.id = 'swUpdateBar';
  bar.className = 'sw-update';
  bar.innerHTML = '<span>✨ Có bản mới của ứng dụng</span><button class="btn primary small" id="swReloadBtn">Tải lại</button>';
  document.body.appendChild(bar);
  let reloaded = false;
  navigator.serviceWorker?.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
  bar.querySelector('#swReloadBtn').onclick = () => {
    bar.querySelector('#swReloadBtn').disabled = true;
    bar.querySelector('#swReloadBtn').textContent = 'Đang tải…';
    if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
    else location.reload();
  };
}

export function registerSWUpdate() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    try {
      if (sessionStorage.getItem('sw_auto_reloaded')) return;
      sessionStorage.setItem('sw_auto_reloaded', '1');
    } catch { }
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    reg.update().catch(() => {});
    if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(nw);
      });
    });
  }).catch((e) => console.warn('SW', e));
}
