// Phase 26A (v1.76.0) · Giao diện "Chuyển dữ liệu giữa các máy" cho người ít rành công nghệ.
// Chữ to, 3 bước, mã 6 số + QR quét trong app, so sánh 2 máy, mã xác minh 2 phía, Hoàn tác 7 ngày.
import { esc, toast as defaultToast } from './utils.js';
import { openReceiveRoom, connectSendRoom, qrPayload, parseQrPayload, isValidCode, isRiskyOverwrite, deviceLabel } from './device-sync.js';
import { localSummary, buildSyncPackage, applyReceivedPackage, undoInfo, undoLastSync, UNDO_DAYS } from './sync-apply.js';
import { reportText } from './sync-guard.js';
import { genPin, encryptToFile, decryptFile, parseSyncFileText, isSyncFile, createPinLimiter, syncFileName, isSyncFileName, shareText } from './sync-file.js';
import { summarizeData } from './device-sync.js';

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
    <div class="sync-alt">
      <div class="sync-alt-t">Không kết nối được? Dùng tệp qua Zalo:</div>
      <div class="sync-alt-btns">
        <button type="button" class="btn" id="syncFileSend">📤 Gửi bằng tệp</button>
        <button type="button" class="btn" id="syncFileRecv">📥 Nhận bằng tệp</button>
      </div>
    </div>
    <button type="button" class="btn block sync-guide-btn" id="syncGuide">📖 Xem hướng dẫn có hình</button>
    ${undo ? `<div class="sync-undo">↩️ Lần nhận gần nhất: ${new Date(undo.at).toLocaleString('vi-VN')}. Có thể hoàn tác trong ${UNDO_DAYS} ngày.
      <button type="button" class="btn small" id="syncUndoBtn">Hoàn tác</button></div>` : ''}
  `);
  bindClose(box, close);
  box.querySelector('#syncRecv').onclick = () => startReceive(box, close, toast);
  box.querySelector('#syncSend').onclick = () => startSend(box, close, toast, ctx.prefill || null);
  box.querySelector('#syncFileSend').onclick = () => startFileSend(box, close, toast);
  box.querySelector('#syncFileRecv').onclick = () => startFileReceive(box, close, toast);
  box.querySelector('#syncGuide').onclick = () => showGuide(box, close, toast);
  const ub = box.querySelector('#syncUndoBtn');
  if (ub) ub.onclick = async () => {
    if (!confirm('Trả máy này về dữ liệu trước lần nhận gần nhất?')) return;
    try { await undoLastSync(); toast('↩️ Đã hoàn tác. Đang tải lại…', 2500); setTimeout(() => location.reload(), 1200); }
    catch (e) { toast(e.message, 4000); }
  };
  if (ctx.prefill) startSend(box, close, toast, ctx.prefill);
  if (ctx.file) startFileReceive(box, close, toast, ctx.file);
  if (ctx.guide) showGuide(box, close, toast);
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
      onError: (msg) => showError(box, close, msg, () => startReceive(box, close, toast), 'Thử lại', { label: '📥 Nhận bằng tệp thay thế', fn: () => startFileReceive(box, close, toast) }),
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
      onError: (msg) => showError(box, close, msg, () => startSend(box, close, toast), 'Thử lại', { label: '📤 Gửi qua Zalo thay thế', fn: () => startFileSend(box, close, toast) }),
    });
  } catch (e) {
    return showError(box, close, e.message, () => startSend(box, close, toast), 'Thử lại', { label: '📤 Gửi qua Zalo thay thế', fn: () => startFileSend(box, close, toast) });
  }
  activeSend = sender;
}

function showError(box, close, msg, retry, retryLabel = 'Thử lại', alt = null) {
  cleanupSession();
  box.innerHTML = `${head('😕 Chưa chuyển được', '')}
    <div class="sync-warn">${esc(msg || 'Có lỗi xảy ra')}</div>
    <div class="sync-tips"><b>Mẹo:</b>
      <ul><li>Cho 2 máy dùng <b>chung một Wi-Fi</b> rồi thử lại.</li><li>Giữ app mở trên cả 2 máy, không khóa màn hình.</li><li>Tải lại trang trên cả 2 máy nếu vừa cập nhật app.</li><li>Vẫn không được? Dùng <b>tệp qua Zalo</b> — không cần 2 máy kết nối với nhau.</li></ul>
    </div>
    ${alt ? `<button type="button" class="btn block sync-alt-go" id="syncAltGo">${alt.label}</button>` : ''}
    <div class="row sync-btns"><button type="button" class="btn" data-sclose>Đóng</button><button type="button" class="btn primary grow" id="syncRetry">${retryLabel}</button></div>`;
  bindClose(box, close);
  box.querySelector('#syncRetry').onclick = retry;
  if (alt) box.querySelector('#syncAltGo').onclick = alt.fn;
}

// ---------- GỬI BẰNG TỆP (Zalo / Messenger / Email) ----------
async function startFileSend(box, close, toast) {
  cleanupSession();
  const pin = genPin();
  box.innerHTML = `${head('📤 Gửi bằng tệp qua Zalo', 'Dùng khi 2 máy không kết nối trực tiếp được')}
    <div class="sync-wait">⏳ Đang đóng gói & mã hóa dữ liệu…</div>`;
  bindClose(box, close);
  let fileText;
  try {
    const pkg = await buildSyncPackage();
    fileText = await encryptToFile(pkg, pin, { summary: summarizeData(pkg) });
  } catch (e) { return showError(box, close, e.message, () => startFileSend(box, close, toast)); }
  const name = syncFileName();
  const file = new File([fileText], name, { type: 'text/plain' });
  let canShare = false;
  try { canShare = !!(navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))); } catch { }
  box.innerHTML = `${head('📤 Gửi bằng tệp qua Zalo', '')}
    <div class="sync-pin-label">Mã PIN mở tệp — <b>ghi ra giấy</b> hoặc nhớ, sẽ gõ trên máy tính:</div>
    <div class="sync-code sync-pin">${pin.slice(0, 3)}<i></i>${pin.slice(3)}</div>
    <div class="sync-steps compact">
      <div><b>1</b><span>Bấm nút dưới → chọn <b>Zalo</b> → gửi vào <b>"Cloud của tôi"</b> (hoặc Messenger / Email cho chính bạn).</span></div>
      <div><b>2</b><span>Trên máy tính: mở Zalo → tải tệp về → <b>kéo tệp thả vào trang app</b>.</span></div>
      <div><b>3</b><span>Gõ <b>mã PIN</b> ở trên → xong!</span></div>
    </div>
    ${canShare ? '<button type="button" class="btn primary block sync-scan-btn" id="syncShareBtn">📤 Gửi tệp qua Zalo / ứng dụng khác</button>' : ''}
    <button type="button" class="btn block" id="syncDlBtn" style="margin-top:8px">⬇️ Tải tệp về máy</button>
    <div class="sync-safe">🔒 Tệp đã được mã hóa. <b>Không gửi mã PIN chung với tệp</b> — ai nhặt được tệp mà không có PIN cũng không mở được.</div>`;
  bindClose(box, close);
  const sb = box.querySelector('#syncShareBtn');
  const dl = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast(`⬇️ Đã tải "${name}". Gửi tệp này qua Zalo sang máy tính.`, 4000);
  };
  // Một số ứng dụng (Zalo…) từ chối khi có cả chữ lẫn tệp: thử kèm chữ, lỗi thì gửi riêng tệp, vẫn lỗi thì tải về.
  if (sb) sb.onclick = async () => {
    const tries = [{ files: [file], title: 'IELTS Mỗi Ngày · Chuyển máy', text: shareText() }, { files: [file] }];
    for (const data of tries) {
      try { await navigator.share(data); toast('✅ Đã gửi tệp. Nhớ mã PIN nhé!', 3000); return; }
      catch (e) { if (e?.name === 'AbortError') return; }
    }
    toast('Máy này không mở được bảng chia sẻ. Đã tải tệp về máy, hãy gửi tệp đó qua Zalo.', 4500);
    dl();
  };
  box.querySelector('#syncDlBtn').onclick = dl;
}

// ---------- NHẬN BẰNG TỆP (kéo-thả / chọn tệp + PIN) ----------
const pinLimiter = createPinLimiter();
async function startFileReceive(box, close, toast, file = null) {
  cleanupSession();
  box.innerHTML = `${head('📥 Nhận bằng tệp', 'Tệp IELTS-chuyen-may-… gửi từ điện thoại qua Zalo')}
    <label class="sync-drop" id="syncDrop">
      <input type="file" accept=".txt,.json,text/plain,application/json" hidden id="syncFileInp">
      <span class="sync-drop-ic">📂</span>
      <b>Kéo tệp thả vào đây</b>
      <small>hoặc bấm để chọn tệp từ thư mục Tải về</small>
    </label>
    <div class="sync-safe">🔒 Cần <b>mã PIN 6 số</b> hiện trên điện thoại lúc gửi. Dữ liệu hiện tại của máy này sẽ được tự sao lưu để Hoàn tác trong ${UNDO_DAYS} ngày.</div>`;
  bindClose(box, close);
  const drop = box.querySelector('#syncDrop');
  const inp = box.querySelector('#syncFileInp');
  const handle = (f) => f && readPickedFile(box, close, toast, f);
  inp.onchange = () => handle(inp.files?.[0]);
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('is-over'); handle(e.dataTransfer?.files?.[0]); });
  if (file) handle(file);
}

async function readPickedFile(box, close, toast, f) {
  if (f.size > 40 * 1024 * 1024) return toast('Tệp quá lớn (tối đa 40 MB).', 3500);
  let obj;
  try { obj = parseSyncFileText(await f.text()); } catch (e) { return toast(e.message, 3500); }
  if (obj?.app === 'ielts-app-backup') return confirmApply(box, close, toast, obj, f.name);
  if (!isSyncFile(obj)) return toast('Đây không phải tệp chuyển máy của IELTS Mỗi Ngày.', 3500);
  showPinEntry(box, close, toast, obj, f.name);
}

function showPinEntry(box, close, toast, obj, fname) {
  const hint = obj.hint ? ` · ${esc(obj.hint.name || '')} ${Number(obj.hint.cards) || 0} thẻ` : '';
  box.innerHTML = `${head('🔑 Nhập mã PIN', esc(fname) + hint)}
    <div class="sync-pin-label">Gõ <b>6 số</b> hiện trên điện thoại lúc gửi tệp:</div>
    <input class="sync-input" id="syncPinInp" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="••• •••" aria-label="Mã PIN 6 số">
    <button type="button" class="btn primary block" id="syncPinGo">Mở tệp</button>
    <div class="sync-wait small" id="syncPinMsg"></div>`;
  bindClose(box, close);
  const inp = box.querySelector('#syncPinInp');
  const btn = box.querySelector('#syncPinGo');
  const msg = box.querySelector('#syncPinMsg');
  inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); };
  inp.focus();
  const go = async () => {
    const lim = pinLimiter.check();
    if (!lim.ok) { msg.textContent = `⏳ Sai quá nhiều lần. Thử lại sau ${Math.ceil(lim.waitMs / 1000)} giây.`; return; }
    if (!/^\d{6}$/.test(inp.value)) { msg.textContent = 'Mã PIN gồm đúng 6 chữ số.'; return; }
    btn.disabled = true; msg.textContent = '⏳ Đang mở khóa tệp…';
    try {
      const pkg = await decryptFile(obj, inp.value);
      pinLimiter.success();
      confirmApply(box, close, toast, pkg, fname);
    } catch (e) {
      const left = /Sai mã PIN/.test(e.message) ? pinLimiter.fail() : null;
      btn.disabled = false;
      msg.textContent = `❌ ${e.message}${left != null && left > 0 ? ` (còn ${left} lần thử)` : ''}`;
      inp.select();
    }
  };
  btn.onclick = go;
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
}

async function confirmApply(box, close, toast, pkg, fname) {
  const mine = await localSummary().catch(() => null);
  let theirs = null;
  try { theirs = summarizeData(pkg); } catch { /* gói lỗi sẽ bị chặn khi áp dụng */ }
  const risky = isRiskyOverwrite(theirs, mine);
  box.innerHTML = `${head('📋 Kiểm tra trước khi nhận', esc(fname))}
    <div class="sync-compare">
      ${sumCard('📄 Trong tệp', theirs, '')}
      <div class="sync-arrow">➜</div>
      ${sumCard('💻 Máy này (sẽ được thay)', mine, deviceLabel())}
    </div>
    ${risky ? '<div class="sync-warn">⚠️ Tệp có <b>ít tiến độ hơn</b> máy này. Nếu nhận, dữ liệu trên máy này sẽ được thay (vẫn Hoàn tác được 7 ngày).</div>' : '<div class="sync-safe">✅ Dữ liệu hiện tại của máy này sẽ được tự sao lưu để Hoàn tác trong 7 ngày.</div>'}
    <div class="row sync-btns"><button type="button" class="btn" data-sclose>Hủy</button><button type="button" class="btn primary grow" id="syncApplyBtn">${risky ? 'Vẫn nhận dữ liệu' : '✅ Nhận dữ liệu'}</button></div>`;
  bindClose(box, close);
  let armed = !risky;
  box.querySelector('#syncApplyBtn').onclick = async (e) => {
    if (!armed) { armed = true; e.currentTarget.textContent = 'Bấm lần nữa để xác nhận'; return; }
    e.currentTarget.disabled = true;
    try {
      const res = await applyReceivedPackage(pkg, { from: `Tệp ${fname}` });
      showReceiveDone(box, close, res);
    } catch (err) { showError(box, close, err.message, () => startFileReceive(box, close, toast)); }
  };
}

// ---------- HƯỚNG DẪN CÓ HÌNH (SVG minh họa, chữ to) ----------
const ink = '#0f172a';
function svgLaptop(inner) {
  return `<svg viewBox="0 0 160 110" class="sg-svg" aria-hidden="true"><rect x="22" y="8" width="116" height="76" rx="7" fill="#fff" stroke="${ink}" stroke-width="3"/><rect x="6" y="86" width="148" height="12" rx="5" fill="#e2e8f0" stroke="${ink}" stroke-width="3"/>${inner}</svg>`;
}
function svgPhone(inner) {
  return `<svg viewBox="0 0 160 110" class="sg-svg" aria-hidden="true"><rect x="52" y="4" width="56" height="102" rx="11" fill="#fff" stroke="${ink}" stroke-width="3"/><rect x="72" y="9" width="16" height="3" rx="1.5" fill="${ink}"/>${inner}</svg>`;
}
const GUIDE = {
  code: [
    { t: 'Trên máy tính: bấm “Máy này NHẬN”', d: 'Cài đặt → 📲 Thiết bị & Đồng bộ. Màn hình hiện mã 6 số và mã QR.',
      svg: svgLaptop(`<text x="80" y="40" text-anchor="middle" font-size="17" font-weight="800" fill="${ink}" font-family="system-ui">260 576</text><g transform="translate(66 48)" fill="${ink}"><rect width="28" height="28" fill="#fff" stroke="${ink}" stroke-width="2"/><rect x="3" y="3" width="8" height="8"/><rect x="17" y="3" width="8" height="8"/><rect x="3" y="17" width="8" height="8"/><rect x="15" y="15" width="4" height="4"/><rect x="20" y="20" width="5" height="5"/></g>`) },
    { t: 'Trên điện thoại: bấm “Máy này GỬI”', d: 'Bấm 📷 Quét mã rồi đưa camera vào QR trên máy tính — hoặc gõ 6 số.',
      svg: svgPhone(`<rect x="60" y="22" width="40" height="40" rx="5" fill="#ecfdf5" stroke="#22c55e" stroke-width="3" stroke-dasharray="6 4"/><text x="80" y="47" text-anchor="middle" font-size="16">📷</text><text x="80" y="82" text-anchor="middle" font-size="11" font-weight="800" fill="${ink}" font-family="system-ui">260 576</text>`) },
    { t: 'Kiểm tra 4 ký tự giống nhau → Chấp nhận', d: 'Hai máy hiện cùng 4 ký tự (ví dụ MFK4). Máy tính bấm Chấp nhận, điện thoại bấm Gửi.',
      svg: `<svg viewBox="0 0 160 110" class="sg-svg" aria-hidden="true"><rect x="8" y="30" width="62" height="44" rx="8" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/><text x="39" y="58" text-anchor="middle" font-size="15" font-weight="900" fill="#1d4ed8" font-family="monospace">MFK4</text><rect x="90" y="30" width="62" height="44" rx="8" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/><text x="121" y="58" text-anchor="middle" font-size="15" font-weight="900" fill="#1d4ed8" font-family="monospace">MFK4</text><circle cx="80" cy="92" r="12" fill="#22c55e"/><path d="M74 92l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><text x="80" y="56" text-anchor="middle" font-size="16" fill="${ink}">=</text></svg>` },
  ],
  file: [
    { t: 'Trên điện thoại: “Gửi bằng tệp”', d: 'App hiện mã PIN 6 số — ghi ra giấy. Bấm Gửi → chọn Zalo → “Cloud của tôi”.',
      svg: svgPhone(`<text x="80" y="34" text-anchor="middle" font-size="9" fill="#64748b" font-family="system-ui">Mã PIN</text><text x="80" y="50" text-anchor="middle" font-size="13" font-weight="800" fill="${ink}" font-family="system-ui">482 913</text><rect x="60" y="62" width="40" height="18" rx="9" fill="#0068ff"/><text x="80" y="75" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="system-ui">Zalo</text>`) },
    { t: 'Trên máy tính: mở Zalo, tải tệp về', d: 'Vào “Cloud của tôi” trên Zalo máy tính, tải tệp IELTS-chuyen-may-… về máy.',
      svg: svgLaptop(`<rect x="34" y="18" width="92" height="18" rx="5" fill="#0068ff"/><text x="80" y="31" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="system-ui">Cloud của tôi</text><rect x="44" y="44" width="72" height="28" rx="5" fill="#f1f5f9" stroke="${ink}" stroke-width="2"/><text x="80" y="62" text-anchor="middle" font-size="9" fill="${ink}" font-family="system-ui">📄 IELTS-chuyen-may</text>`) },
    { t: 'Kéo tệp thả vào app → gõ mã PIN', d: 'Kéo tệp vào bất kỳ đâu trên trang app (hoặc “Nhận bằng tệp” → chọn tệp), gõ PIN là xong.',
      svg: svgLaptop(`<rect x="36" y="18" width="88" height="56" rx="8" fill="#eff6ff" stroke="#3b82f6" stroke-width="3" stroke-dasharray="7 5"/><text x="80" y="44" text-anchor="middle" font-size="18">📂</text><text x="80" y="64" text-anchor="middle" font-size="9" font-weight="700" fill="#1d4ed8" font-family="system-ui">Thả tệp vào đây</text>`) },
  ],
};
function showGuide(box, close, toast, tab = 'code') {
  const steps = GUIDE[tab];
  box.innerHTML = `${head('📖 Hướng dẫn chuyển dữ liệu', 'Chỉ 3 bước — không cần biết công nghệ')}
    <div class="sg-tabs" role="tablist">
      <button type="button" class="${tab === 'code' ? 'on' : ''}" data-sg="code">⚡ Cách 1: Mã 6 số (nhanh)</button>
      <button type="button" class="${tab === 'file' ? 'on' : ''}" data-sg="file">📤 Cách 2: Qua Zalo</button>
    </div>
    <div class="sg-list">
      ${steps.map((s, i) => `<div class="sg-step"><div class="sg-pic">${s.svg}</div><div class="sg-txt"><div class="sg-n">Bước ${i + 1}</div><b>${s.t}</b><p>${s.d}</p></div></div>`).join('')}
    </div>
    <div class="sync-safe">${tab === 'code' ? '💡 Cần 2 máy mở app cùng lúc và có mạng. Không được thì cho 2 máy dùng chung Wi-Fi hoặc dùng Cách 2.' : '🔒 Không gửi mã PIN chung với tệp. Ai có tệp mà không có PIN cũng không mở được.'}</div>
    <div class="row sync-btns">
      <button type="button" class="btn" id="sgBack">← Quay lại</button>
      <button type="button" class="btn primary grow" id="sgStart">${tab === 'code' ? 'Bắt đầu với mã 6 số' : 'Gửi bằng tệp ngay'}</button>
    </div>`;
  bindClose(box, close);
  box.querySelectorAll('[data-sg]').forEach((b) => { b.onclick = () => showGuide(box, close, toast, b.dataset.sg); });
  box.querySelector('#sgBack').onclick = () => { close(); openSyncHub({ toast }); };
  box.querySelector('#sgStart').onclick = () => { if (tab === 'code') { close(); openSyncHub({ toast }); } else startFileSend(box, close, toast); };
}

// ---------- KÉO-THẢ TỆP VÀO BẤT KỲ ĐÂU TRÊN TRANG ----------
export function installSyncDropZone(onFile) {
  if (installSyncDropZone.done) return; installSyncDropZone.done = true;
  let depth = 0; let ov = null;
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  const show = () => {
    if (ov) return;
    ov = document.createElement('div');
    ov.className = 'sync-dropall';
    ov.innerHTML = '<div><span>📂</span><b>Thả tệp chuyển máy vào đây</b><small>Tệp IELTS-chuyen-may-… (.txt) hoặc tệp sao lưu .json</small></div>';
    document.body.appendChild(ov);
  };
  const hide = () => { depth = 0; ov?.remove(); ov = null; };
  window.addEventListener('dragenter', (e) => { if (!hasFiles(e) || document.querySelector('.sync-drop')) return; depth++; show(); });
  window.addEventListener('dragover', (e) => { if (hasFiles(e) && ov) e.preventDefault(); });
  window.addEventListener('dragleave', () => { if (!ov) return; depth = Math.max(0, depth - 1); if (!depth) hide(); });
  window.addEventListener('drop', (e) => {
    if (!ov) return;
    e.preventDefault();
    const f = e.dataTransfer?.files?.[0];
    hide();
    if (f && isSyncFileName(f.name)) onFile(f);
  });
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
