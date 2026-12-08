// Nhắc học 3 phiên/ngày (.ics, Google Calendar, Notification API) & thanh thông báo cập nhật SW (Task 1.3).
import { DAY, pad, toast } from './utils.js';
import { setMeta } from './db.js';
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

export async function enableNotifications(onDone) {
  if (!('Notification' in window)) { toast('Trình duyệt này không hỗ trợ thông báo. Hãy dùng lịch nhắc.'); return; }
  const p = await Notification.requestPermission();
  if (p !== 'granted') { toast('Chưa được cấp quyền thông báo'); return; }
  const reg = await navigator.serviceWorker?.ready;
  let periodic = false;
  try { if (reg && 'periodicSync' in reg) { await reg.periodicSync.register('daily-reminder', { minInterval: 12 * 3600e3 }); periodic = true; } } catch {}
  await setMeta('notify', { on: true, periodic });
  toast(periodic ? 'Đã bật. Máy sẽ cố nhắc khoảng 1–2 lần/ngày.' : 'Đã cấp quyền, nhưng máy này không cho web tự nhắc nền. Hãy dùng lịch nhắc.', 3500);
  onDone?.();
}

export async function testNotification() {
  const reg = await navigator.serviceWorker?.ready;
  const { due, fresh } = await queueInfo();
  try { await reg.showNotification('IELTS Mỗi Ngày', { body: `Bạn có ${due.length} thẻ cần ôn và ${fresh.length} thẻ mới hôm nay.`, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'ielts-test' }); }
  catch { toast('Máy này không hiện được thông báo từ web.'); }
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
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(nw);
      });
    });
  }).catch((e) => console.warn('SW', e));
}
