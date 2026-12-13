// Phase 26A (v1.76.0) · Giao diện "Chuyển dữ liệu giữa các máy" cho người ít rành công nghệ.
// Chữ to, 3 bước, mã 6 số + QR quét trong app, so sánh 2 máy, mã xác minh 2 phía, Hoàn tác 7 ngày.
import { esc, toast as defaultToast } from './utils.js';
import { openReceiveRoom, connectSendRoom, qrPayload, parseQrPayload, isValidCode, isRiskyOverwrite, deviceLabel } from './device-sync.js';
import { localSummary, buildSyncPackage, applyReceivedPackage, undoInfo, undoLastSync, UNDO_DAYS } from './sync-apply.js';
import { reportText } from './sync-guard.js';

let activeRoom = null;
let activeSend = null;

function cleanupSession() {
  try { activeRoom?.close(); } catch { /* bỏ qua */ }
  try { activeSend?.close(); } catch { /* bỏ qua */ }
  activeRoom = null; activeSend = null;
}

function modal(html) {
  document.querySelector('.sync-backdrop')?.remove();
  const bd = document.createElement('div');
  bd.className = 'pet-modal-backdrop sync-backdrop';
  bd.innerHTML = `<div class="pet-modal sync-modal" role="dialog" aria-modal="true" aria-label="Chuyển dữ liệu giữa các máy">${html}</div>`;
  document.body.appendChild(bd);
  const box = bd.querySelector('.sync-modal');
  const close = () => { cleanupSession(); stopScanner(); bd.remove(); };
  bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
  return { bd, box, close };
}

const head = (title, sub = '') => `
  <div class="pet-modal-head">
    <div><div class="pet-modal-title">${title}</div>${sub ? `<div class="muted small">${sub}</div>` : ''}</div>
    <button class="icon-btn" data-sclose aria-label="Đóng">✕</button>
  </div>`;

function bindClose(box, close) { box.querySelectorAll('[data-sclose]').forEach((b) => { b.onclick = close; }); }

const fmtDate = (d) => (d ? d.split('-').reverse().join('/') : 'chưa học');
function sumCard(title, s, device) {
  if (!s) return `<div class="sync-sum"><div class="sync-sum-t">${title}</div><div class="muted small">Không có thông tin</div></div>`;
  return `<div class="sync-sum">
    <div class="sync-sum-t">${title}</div>
    ${device ? `<div class="sync-sum-dev">${esc(device)}</div>` : ''}
    ${s.name ? `<div class="sync-sum-name">👤 ${esc(s.name)}</div>` : ''}
    <ul>
      <li>🏅 Bậc <b>${Number(s.tier) || 0}</b></li>
      <li>📚 <b>${Number(s.cards) || 0}</b> thẻ · nhớ chắc <b>${Number(s.learned) || 0}</b></li>
      <li>🗓️ <b>${Number(s.studyDays) || 0}</b> ngày học · 🔥 ${Number(s.streak) || 0}</li>
      <li>⏱️ Học lần cuối: <b>${esc(fmtDate(s.lastStudy))}</b></li>
    </ul>
  </div>`;
}

// ---------- TRUNG TÂM ----------
export async function openSyncHub(ctx = {}) {
  const toast = ctx.toast || defaultToast;
  const undo = await undoInfo().catch(() => null);
  const { box, close } = modal(`
    ${head('📲 Chuyển dữ liệu giữa các máy', 'Học trên điện thoại, mở tiếp trên máy tính hoặc máy tính bảng')}
    <div class="sync-steps">
      <div><b>1</b><span>Trên máy <u>mới</u> (máy tính / máy tính bảng): bấm <b>Máy này NHẬN</b> → hiện mã 6 số.</span></div>
      <div><b>2</b><span>Trên <u>điện thoại</u> đang học: bấm <b>Máy này GỬI</b> → gõ 6 số hoặc quét QR.</span></div>
      <div><b>3</b><span>Kiểm tra <b>4 ký tự giống nhau</b> trên 2 máy → bấm <b>Chấp nhận</b> → xong!</span></div>
    </div>
    <div class="sync-big-actions">
      <button type="button" class="sync-big" id="syncRecv"><span>💻</span><b>Máy này NHẬN dữ liệu</b><small>Dùng trên máy tính / máy tính bảng mới</small></button>
      <button type="button" class="sync-big is-send" id="syncSend"><span>📱</span><b>Máy này GỬI dữ liệu</b><small>Dùng trên điện thoại đang học</small></button>
    </div>
    <div class="sync-safe">🔒 Dữ liệu đi <b>thẳng giữa 2 máy</b> và được mã hóa — không lưu trên máy chủ nào. Cả 2 máy cần mở app và có mạng.</div>
    ${undo ? `<div class="sync-undo">↩️ Lần nhận gần nhất: ${new Date(undo.at).toLocaleString('vi-VN')}. Có thể hoàn tác trong ${UNDO_DAYS} ngày.
      <button type="button" class="btn small" id="syncUndoBtn">Hoàn tác</button></div>` : ''}
  `);
  bindClose(box, close);
  box.querySelector('#syncRecv').onclick = () => startReceive(box, close, toast);
  box.querySelector('#syncSend').onclick = () => startSend(box, close, toast, ctx.prefill || null);
  const ub = box.querySelector('#syncUndoBtn');
  if (ub) ub.onclick = async () => {
    if (!confirm('Trả máy này về dữ liệu trước lần nhận gần nhất?')) return;
    try { await undoLastSync(); toast('↩️ Đã hoàn tác. Đang tải lại…', 2500); setTimeout(() => location.reload(), 1200); }
    catch (e) { toast(e.message, 4000); }
  };
  if (ctx.prefill) startSend(box, close, toast, ctx.prefill);
}

// ---------- MÁY NHẬN ----------
async function startReceive(box, close, toast) {
  cleanupSession();
  box.innerHTML = `${head('💻 Máy này NHẬN dữ liệu', 'Đang tạo mã…')}<div class="sync-wait">⏳ Đang chuẩn bị kết nối an toàn…</div>`;
  bindClose(box, close);
  const mine = await localSummary().catch(() => null);
  let room;
  try {
    room = await openReceiveRoom({
      localSummary: mine,
      onHello: ({ sas, info }) => showReceiverConfirm(box, close, room, sas, info, mine),
      onProgress: (p) => { const bar = box.querySelector('#syncBar'); if (bar) bar.style.width = `${Math.round(p * 100)}%`; const t = box.querySelector('#syncPct'); if (t) t.textContent = `${Math.round(p * 100)}%`; },
      onReceived: async (pkg) => {
        box.querySelector('#syncPct') && (box.querySelector('#syncPct').textContent = 'Đang kiểm tra & lưu…');
        const res = await applyReceivedPackage(pkg, { from: room?._from || '' });
        showReceiveDone(box, close, res);
        return { summary: res.summary };
      },
      onError: (msg) => showError(box, close, msg, () => startReceive(box, close, toast)),
      onExpire: () => showError(box, close, 'Mã đã hết hạn sau 5 phút. Bấm "Tạo mã mới" để thử lại.', () => startReceive(box, close, toast), 'Tạo mã mới'),
    });
  } catch (e) {
    return showError(box, close, e.message, () => startReceive(box, close, toast));
  }
  activeRoom = room;
  const base = `${location.origin}${location.pathname}`;
  const qrText = qrPayload(room.code, room.secret, base);
  box.innerHTML = `
    ${head('💻 Máy này NHẬN dữ liệu', 'Mở app trên điện thoại → Cài đặt → 📲 Chuyển dữ liệu → Máy này GỬI')}
    <div class="sync-code-label">Mã ghép nối (dùng 1 lần)</div>
    <div class="sync-code" aria-label="Mã ${room.code.split('').join(' ')}">${room.code.slice(0, 3)}<i></i>${room.code.slice(3)}</div>
    <div class="sync-qr" id="syncQr"><div class="muted small">Đang tạo mã QR…</div></div>
    <div class="sync-timer">⏱️ Mã còn hiệu lực <b id="syncLeft">5:00</b></div>
    <div class="sync-steps compact">
      <div><b>1</b><span>Trên điện thoại bấm <b>📷 Quét mã</b> và đưa camera vào QR, <u>hoặc</u> gõ 6 số ở trên.</span></div>
      <div><b>2</b><span>Kiểm tra 4 ký tự trên 2 máy giống nhau rồi bấm <b>Chấp nhận</b> ở máy này.</span></div>
    </div>
    <div class="sync-safe">🔒 Không đọc mã này cho bất kỳ ai. Chỉ dùng với điện thoại của chính bạn.</div>`;
  bindClose(box, close);
  const { renderQrDataUrl } = await import('./pet-pvp-net.js');
  const url = await renderQrDataUrl(qrText, 240);
  const qrBox = box.querySelector('#syncQr');
  if (qrBox) qrBox.innerHTML = url ? `<img src="${url}" alt="Mã QR ghép nối" width="200" height="200">` : '<div class="muted small">Không tạo được QR — hãy gõ 6 số.</div>';
  const tick = setInterval(() => {
    const el = box.querySelector('#syncLeft');
    if (!el) return clearInterval(tick);
    const left = Math.max(0, room.expiresAt - Date.now());
    el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
    if (!left) clearInterval(tick);
  }, 1000);
}

function showReceiverConfirm(box, close, room, sas, info, mine) {
  room._from = info?.device || '';
  const theirs = info?.summary || null;
  const risky = isRiskyOverwrite(theirs, mine);
  box.innerHTML = `
    ${head('🔐 Xác minh 2 máy', 'Một thiết bị muốn gửi dữ liệu sang máy này')}
    <div class="sync-sas-label">Mã xác minh — phải <b>giống hệt</b> trên điện thoại:</div>
    <div class="sync-sas">${esc(sas)}</div>
    <div class="sync-compare">
      ${sumCard('📱 Máy gửi', theirs, info?.device)}
      <div class="sync-arrow">➜</div>
      ${sumCard('💻 Máy này (sẽ được thay)', mine, deviceLabel())}
    </div>
    ${risky ? '<div class="sync-warn">⚠️ Máy gửi có <b>ít tiến độ hơn</b> máy này. Nếu nhận, dữ liệu trên máy này sẽ được thay (vẫn có thể Hoàn tác trong 7 ngày). Có chắc chưa?</div>' : '<div class="sync-safe">✅ Dữ liệu hiện tại của máy này sẽ được tự sao lưu để Hoàn tác trong 7 ngày.</div>'}
    <div class="sync-warn soft">Không nhận ra thiết bị này hoặc 4 ký tự khác nhau? Bấm <b>Từ chối</b>.</div>
    <div class="row sync-btns">
      <button type="button" class="btn" id="syncDeny">Từ chối</button>
      <button type="button" class="btn primary grow" id="syncAccept">${risky ? 'Vẫn nhận dữ liệu' : '✅ Chấp nhận'}</button>
    </div>`;
  bindClose(box, close);
  box.querySelector('#syncDeny').onclick = () => { room.deny(); close(); };
  let armed = !risky;
  box.querySelector('#syncAccept').onclick = (e) => {
    if (!armed) { armed = true; e.currentTarget.textContent = 'Bấm lần nữa để xác nhận'; return; }
    room.accept();
    box.innerHTML = `${head('💻 Đang nhận dữ liệu', 'Giữ 2 máy mở app, không tắt màn hình')}
      <div class="sync-progress"><i id="syncBar" style="width:0%"></i></div>
      <div class="sync-wait" id="syncPct">Chờ điện thoại bấm Gửi…</div>`;
    bindClose(box, close);
  };
}

function showReceiveDone(box, close, res) {
  const warn = reportText(res.report);
  const s = res.summary || {};
  box.innerHTML = `
    ${head('✅ Đã nhận xong!', '')}
    <div class="sync-done">🎉 Chào ${esc(s.name || 'bạn')}! Máy này đã có <b>${Number(s.cards) || 0}</b> thẻ, Bậc <b>${Number(s.tier) || 0}</b>.</div>
    ${warn ? `<div class="sync-warn">⚠️ ${esc(warn)}</div>` : ''}
    <div class="sync-safe">↩️ Nếu nhận nhầm, vào lại đây để <b>Hoàn tác</b> trong 7 ngày.</div>
    <button type="button" class="btn primary block" id="syncReload">Mở tiếp việc học</button>`;
  bindClose(box, close);
  box.querySelector('#syncReload').onclick = () => location.reload();
  setTimeout(() => location.reload(), warn ? 7000 : 3500);
}

// ---------- MÁY GỬI ----------
function startSend(box, close, toast, prefill) {
  cleanupSession();
  box.innerHTML = `
    ${head('📱 Máy này GỬI dữ liệu', 'Gửi toàn bộ kết quả học sang máy tính / máy tính bảng')}
    <div class="sync-steps compact">
      <div><b>1</b><span>Trên máy tính bấm <b>Máy này NHẬN</b> để hiện mã.</span></div>
      <div><b>2</b><span>Quét QR hoặc gõ <b>6 số</b> đang hiện trên máy tính:</span></div>
    </div>
    <button type="button" class="btn primary block sync-scan-btn" id="syncScan">📷 Quét mã QR trên máy tính</button>
    <div class="sync-or">hoặc gõ 6 số</div>
    <input class="sync-input" id="syncCode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="••• •••" aria-label="Mã 6 số">
    <button type="button" class="btn block" id="syncGo">Kết nối</button>
    <div class="sync-safe">🔒 Chỉ gửi sang máy <b>của chính bạn đang ở trước mặt</b>. Không ai được phép xin mã này.</div>`;
  bindClose(box, close);
  const inp = box.querySelector('#syncCode');
  let secret = '';
  if (prefill?.code) { inp.value = prefill.code; secret = prefill.secret || ''; }
  inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); secret = ''; };
  const go = () => {
    const code = inp.value.replace(/\D/g, '');
    if (!isValidCode(code)) { toast('Mã gồm đúng 6 chữ số', 2200); inp.focus(); return; }
    doConnect(box, close, toast, code, secret);
  };
  box.querySelector('#syncGo').onclick = go;
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  box.querySelector('#syncScan').onclick = async () => {
    const txt = await openQrScanner(toast);
    const p = parseQrPayload(txt);
    if (!p) { if (txt) toast('Mã QR không phải của app IELTS Mỗi Ngày', 3000); return; }
    inp.value = p.code; secret = p.secret;
    doConnect(box, close, toast, p.code, p.secret);
  };
  if (prefill?.code && prefill?.secret) doConnect(box, close, toast, prefill.code, prefill.secret);
}

async function doConnect(box, close, toast, code, secret) {
  box.innerHTML = `${head('📱 Đang kết nối…', '')}<div class="sync-wait">⏳ Đang tìm máy có mã <b>${code.slice(0, 3)} ${code.slice(3)}</b>…</div>`;
  bindClose(box, close);
  const mine = await localSummary().catch(() => null);
  let sender;
  try {
    sender = await connectSendRoom(code, secret, {
      localSummary: mine,
      onHello: ({ sas, info }) => {
        box.innerHTML = `
          ${head('🔐 Xác minh 2 máy', '')}
          <div class="sync-sas-label">Mã xác minh — phải <b>giống hệt</b> trên máy tính:</div>
          <div class="sync-sas">${esc(sas)}</div>
          <div class="sync-compare">
            ${sumCard('📱 Máy này (gửi đi)', mine, deviceLabel())}
            <div class="sync-arrow">➜</div>
            ${sumCard('💻 Máy nhận', info?.summary || null, info?.device)}
          </div>
          <div class="sync-wait" id="syncWaitAccept">⏳ Chờ máy tính bấm <b>Chấp nhận</b>…</div>
          <div class="sync-warn soft">4 ký tự khác nhau? Bấm <b>Hủy</b> ngay.</div>
          <div class="row sync-btns">
            <button type="button" class="btn" id="syncCancel">Hủy</button>
            <button type="button" class="btn primary grow" id="syncSendNow" disabled>📤 Gửi dữ liệu</button>
          </div>`;
        bindClose(box, close);
        box.querySelector('#syncCancel').onclick = () => { sender?.cancel(); close(); };
      },
      onAccepted: () => {
        const btn = box.querySelector('#syncSendNow');
        const w = box.querySelector('#syncWaitAccept');
        if (w) w.innerHTML = '✅ Máy tính đã chấp nhận. Bấm <b>Gửi dữ liệu</b>.';
        if (!btn) return;
        btn.disabled = false;
        btn.onclick = async () => {
          btn.disabled = true;
          box.innerHTML = `${head('📤 Đang gửi…', 'Giữ 2 máy mở app, không tắt màn hình')}
            <div class="sync-progress"><i id="syncBar" style="width:0%"></i></div>
            <div class="sync-wait" id="syncPct">Đang đóng gói & mã hóa…</div>`;
          bindClose(box, close);
          try { await sender.send(await buildSyncPackage()); }
          catch (e) { showError(box, close, e.message, () => startSend(box, close, toast)); }
        };
      },
      onProgress: (p) => {
        const bar = box.querySelector('#syncBar'); if (bar) bar.style.width = `${Math.round(p * 100)}%`;
        const t = box.querySelector('#syncPct'); if (t) t.textContent = p >= 1 ? 'Máy tính đang kiểm tra & lưu…' : `${Math.round(p * 100)}%`;
      },
      onDone: () => {
        box.innerHTML = `${head('✅ Gửi xong!', '')}
          <div class="sync-done">🎉 Máy tính đã nhận toàn bộ kết quả học. Bạn có thể học tiếp trên máy tính ngay.</div>
          <div class="sync-safe">Dữ liệu trên điện thoại vẫn giữ nguyên.</div>
          <button type="button" class="btn primary block" data-sclose>Xong</button>`;
        bindClose(box, close);
      },
      onError: (msg) => showError(box, close, msg, () => startSend(box, close, toast)),
    });
  } catch (e) {
    return showError(box, close, e.message, () => startSend(box, close, toast));
  }
  activeSend = sender;
}

function showError(box, close, msg, retry, retryLabel = 'Thử lại') {
  cleanupSession();
  box.innerHTML = `${head('😕 Chưa chuyển được', '')}
    <div class="sync-warn">${esc(msg || 'Có lỗi xảy ra')}</div>
    <div class="sync-tips"><b>Mẹo:</b>
      <ul><li>Cho 2 máy dùng <b>chung một Wi-Fi</b> rồi thử lại.</li><li>Giữ app mở trên cả 2 máy, không khóa màn hình.</li><li>Tải lại trang trên cả 2 máy nếu vừa cập nhật app.</li></ul>
    </div>
    <div class="row sync-btns"><button type="button" class="btn" data-sclose>Đóng</button><button type="button" class="btn primary grow" id="syncRetry">${retryLabel}</button></div>`;
  bindClose(box, close);
  box.querySelector('#syncRetry').onclick = retry;
}

// ---------- TRÌNH QUÉT QR TRONG APP (camera tắt ngay khi xong) ----------
let scanStream = null;
let scanStop = null;
function stopScanner() {
  try { scanStream?.getTracks().forEach((t) => t.stop()); } catch { /* bỏ qua */ }
  scanStream = null;
  scanStop?.(); scanStop = null;
}

export function openQrScanner(toast = defaultToast) {
  return new Promise(async (resolve) => {
    if (!navigator.mediaDevices?.getUserMedia) { toast('Máy này không mở được camera. Hãy gõ 6 số.', 3500); return resolve(''); }
    const ov = document.createElement('div');
    ov.className = 'sync-scan';
    ov.innerHTML = `<div class="sync-scan-box"><video playsinline muted></video><div class="sync-scan-frame"></div></div>
      <div class="sync-scan-hint">Đưa mã QR trên máy tính vào khung</div>
      <button type="button" class="btn" id="syncScanClose">Đóng camera</button>`;
    document.body.appendChild(ov);
    let done = false;
    const finish = (txt) => {
      if (done) return; done = true;
      stopScanner(); ov.remove(); resolve(txt || '');
    };
    scanStop = () => { if (!done) { done = true; ov.remove(); resolve(''); } };
    ov.querySelector('#syncScanClose').onclick = () => finish('');
    const video = ov.querySelector('video');
    try {
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    } catch {
      toast('Chưa được cấp quyền camera. Bạn có thể gõ 6 số thay thế.', 4000);
      return finish('');
    }
    video.srcObject = scanStream;
    await video.play().catch(() => {});
    let detector = null;
    if ('BarcodeDetector' in window) { try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch { detector = null; } }
    let jsQR = null;
    if (!detector) { try { jsQR = (await import('../vendor/jsqr/jsqr.esm.js')).default; } catch { jsQR = null; } }
    const canvas = document.createElement('canvas');
    const ctx2 = canvas.getContext('2d', { willReadFrequently: true });
    const startedAt = Date.now();
    const loop = async () => {
      if (done) return;
      if (Date.now() - startedAt > 120000) { toast('Hết thời gian quét. Hãy gõ 6 số.', 3000); return finish(''); }
      try {
        if (video.readyState >= 2) {
          if (detector) {
            const codes = await detector.detect(video);
            if (codes?.[0]?.rawValue) return finish(codes[0].rawValue);
          } else if (jsQR) {
            const w = Math.min(640, video.videoWidth || 640); const h = Math.round(w * ((video.videoHeight || 480) / (video.videoWidth || 640)));
            canvas.width = w; canvas.height = h;
            ctx2.drawImage(video, 0, 0, w, h);
            const img = ctx2.getImageData(0, 0, w, h);
            const r = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
            if (r?.data) return finish(r.data);
          }
        }
      } catch { /* khung hình lỗi → thử khung sau */ }
      setTimeout(loop, 220);
    };
    loop();
  });
}

// Mở tự động khi app được mở từ link QR (#sync=MÃ.BÍMẬT) — ví dụ quét bằng camera Android
export function readSyncFromHash() {
  const p = parseQrPayload(location.hash || '');
  return p && p.secret ? p : null;
}
