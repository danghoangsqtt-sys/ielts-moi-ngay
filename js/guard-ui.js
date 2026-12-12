// Hàng rào Bảo vệ Frontend, Bản quyền Thương mại, Chống chụp & Chống sao chép (Phase 24A · v1.73.0)
// © 2026 Lê Bá Đăng Hoàng · DHsystem (DHSYS-LBDH-2026-IMND-7F3A9C)

export const COPYRIGHT_ID = 'DHSYS-LBDH-2026-IMND-7F3A9C';
export const COPYRIGHT_OWNER = 'Lê Bá Đăng Hoàng · DHsystem';

// Lớp 1: Domain Lock — chỉ cho phép chạy trên tên miền chính chủ *.vercel.app của dự án & localhost khi dev
export function isAllowedHost(hostname = '') {
  const h = String(hostname || '').toLowerCase().trim();
  if (!h || h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true;
  if (/^ielts-moi-ngay([a-z0-9-]*)\.vercel\.app$/.test(h)) return true;
  if (h.endsWith('.ieltsmoingay.vn') || h === 'ieltsmoingay.vn') return true;
  return false;
}

function isEditableTarget(target) {
  if (!target || !(target instanceof Element)) return false;
  return !!target.closest('input, textarea, select, [contenteditable="true"], [data-allow-copy="1"]');
}

// Tạo lớp thủy vân bản quyền siêu mờ + chữ bản quyền to chéo ở chính giữa màn hình
export function mountWatermark(userLabel = '') {
  if (typeof document === 'undefined') return;
  document.getElementById('dhWatermark')?.remove();
  document.getElementById('dhWatermarkCenter')?.remove();
  const tag = userLabel ? `© DHsystem · ${userLabel}` : '© DHsystem · IELTS Mỗi Ngày';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200">
    <text x="16" y="110" transform="rotate(-24 160 100)" fill="#0f172a" fill-opacity="0.032"
      font-family="system-ui,sans-serif" font-size="13" font-weight="700">${tag.replace(/[<>&"]/g, '')}</text>
  </svg>`;
  const el = document.createElement('div');
  el.id = 'dhWatermark';
  el.className = 'dh-watermark';
  el.setAttribute('aria-hidden', 'true');
  el.style.backgroundImage = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  document.body.appendChild(el);

  // Chữ bản quyền to chéo giữa màn hình (mờ ~7% không mỏi mắt, chụp màn hình là dính rõ ngay!)
  const center = document.createElement('div');
  center.id = 'dhWatermarkCenter';
  center.className = 'dh-watermark-center';
  center.setAttribute('aria-hidden', 'true');
  center.innerHTML = `<div class="dh-wm-big">IELTS MỖI NGÀY</div><div class="dh-wm-sub">© DHsystem · Bản quyền Lê Bá Đăng Hoàng</div>`;
  document.body.appendChild(center);
}

// Màn che bảo mật tức thì khi mất focus / mở công cụ chụp màn hình (Privacy Curtain)
function ensureCurtain() {
  let c = document.getElementById('dhPrivacyCurtain');
  if (c) return c;
  c = document.createElement('div');
  c.id = 'dhPrivacyCurtain';
  c.className = 'dh-curtain';
  c.innerHTML = `<div class="dh-curtain-card">
    <div style="font-size:2.2rem;margin-bottom:6px">🛡️</div>
    <div style="font-weight:800;font-size:1.05rem;margin-bottom:4px">Nội dung được bảo vệ bản quyền</div>
    <div style="font-size:.82rem;opacity:.85;margin-bottom:10px">© 2026 ${COPYRIGHT_OWNER} · IELTS Mỗi Ngày</div>
    <div style="font-size:.76rem;opacity:.7">Chạm vào màn hình để tiếp tục học</div>
  </div>`;
  c.onclick = () => hideCurtain();
  document.body.appendChild(c);
  return c;
}

let curtainTimer = null;
export function showCurtain(autoHideMs = 0) {
  if (typeof document === 'undefined') return;
  ensureCurtain();
  document.body.classList.add('dh-curtain-on');
  clearTimeout(curtainTimer);
  if (autoHideMs > 0) curtainTimer = setTimeout(hideCurtain, autoHideMs);
}

export function hideCurtain() {
  if (typeof document === 'undefined') return;
  clearTimeout(curtainTimer);
  document.body.classList.remove('dh-curtain-on');
}

export function initFrontendGuard({ userLabel = '', toast } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return { ok: true };

  // 1) Kiểm tra Khóa Tên Miền (Domain Lock)
  if (location.protocol !== 'file:' && !isAllowedHost(location.hostname)) {
    document.body.innerHTML = `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#0f172a;color:#fff;font-family:system-ui,sans-serif;text-align:center">
      <div style="max-width:440px;background:#1e293b;padding:24px;border-radius:18px;border:1.5px solid #ef4444">
        <div style="font-size:2.5rem;margin-bottom:8px">🛡️</div>
        <h2 style="margin:0 0 8px;color:#fca5a5">Cảnh báo Vi phạm Bản quyền</h2>
        <p style="font-size:.9rem;line-height:1.5;color:#e2e8f0">Ứng dụng <b>IELTS Mỗi Ngày</b> thuộc bản quyền thương mại độc quyền của <b>${COPYRIGHT_OWNER}</b> (${COPYRIGHT_ID}). Tên miền <b>${location.hostname}</b> không được cấp phép hoạt động.</p>
      </div>
    </div>`;
    return { ok: false, blocked: 'domain' };
  }

  // 2) Thủy vân bản quyền động + Privacy Curtain
  mountWatermark(userLabel);
  ensureCurtain();

  // Tránh gắn lặp listener nếu init gọi nhiều lần
  if (window.__DH_GUARD_WIRED__) return { ok: true };
  window.__DH_GUARD_WIRED__ = true;

  // 3) Chặn chuột phải, kéo thả ảnh, copy ngoài vùng nhập liệu
  document.addEventListener('contextmenu', (e) => {
    if (!isEditableTarget(e.target)) e.preventDefault();
  });
  document.addEventListener('dragstart', (e) => {
    if (e.target instanceof Element && e.target.tagName === 'IMG') e.preventDefault();
  });
  document.addEventListener('copy', (e) => {
    if (!isEditableTarget(e.target)) {
      e.preventDefault();
      toast?.('🛡️ Nội dung được bảo vệ bản quyền (DHsystem).', 2000);
    }
  });

  // 4) Chặn phím tắt chụp màn hình, in, lưu trang, xem mã nguồn & mở DevTools
  window.addEventListener('keydown', (e) => {
    const k = String(e.key || '').toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    const isPrintScreen = k === 'printscreen' || e.keyCode === 44;
    const isDevTools = k === 'f12' || (ctrl && e.shiftKey && ['i', 'j', 'c', 's'].includes(k));
    const isSaveOrPrint = ctrl && ['p', 's', 'u'].includes(k);

    if (isPrintScreen) {
      e.preventDefault();
      showCurtain(2200);
      try { navigator.clipboard?.writeText('© IELTS Mỗi Ngày — DHsystem (Chống chụp màn hình)'); } catch {}
      toast?.('🛡️ Chức năng chụp màn hình bị hạn chế để bảo vệ bản quyền!', 2600);
      return;
    }
    if (isDevTools || isSaveOrPrint) {
      e.preventDefault();
      if (k === 'p') showCurtain(1800);
      toast?.('🛡️ Thao tác này bị khóa để bảo vệ bản quyền & dữ liệu!', 2200);
    }
  }, true);

  // 5) Privacy Curtain tự bật khi mất tiêu điểm đột ngột (mở Snipping Tool / chuyển app quay màn hình)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) showCurtain();
    else setTimeout(hideCurtain, 180);
  });
  window.addEventListener('blur', () => {
    // Không che khi đang gõ vào ô input/select hệ thống
    const act = document.activeElement;
    if (act && (act.tagName === 'SELECT' || act.tagName === 'INPUT')) return;
    showCurtain();
  });
  window.addEventListener('focus', () => hideCurtain());

  // 6) Chặn Web Screen Capture API (getDisplayMedia)
  try {
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
      navigator.mediaDevices.getDisplayMedia = () => Promise.reject(new DOMException('Screen capture blocked by DHsystem DRM', 'NotAllowedError'));
    }
  } catch {}

  return { ok: true };
}
