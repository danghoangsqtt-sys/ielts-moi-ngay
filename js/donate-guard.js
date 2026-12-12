// Bảo vệ toàn vẹn thông tin Liên hệ & Donate tác giả (Multi-layer Frontend Integrity Guard · v1.70.1)
// Lớp 1: Object.freeze đóng băng thông tin tĩnh (chống ghi đè thuộc tính runtime)
// Lớp 2: Xác thực SHA-256 (Web Crypto API) đối với cả chuỗi thông tin lẫn file ảnh QR ./img/donate-qr.jpg
// Lớp 3: MutationObserver giám sát DOM vùng hiển thị QR/STK chống script lạ đánh tráo trên trình duyệt

export const DONATE_INFO = Object.freeze({
  adviser: 'Lê Bá Đăng Hoàng',
  accountName: 'LE BA DANG HOANG',
  phone: '0344.851.713',
  bank: 'MB Bank',
  accountNo: '052275580101',
  qrPath: './img/donate-qr.jpg',
});

// Mã băm SHA-256 chuẩn của file ./img/donate-qr.jpg & chuỗi định danh tác giả
const QR_SHA256 = '11b3e1110213fc077c1f4dc245fd808b23ec10fba8599351a43dc513b9fbd6ff';
const CANONICAL_TEXT = `${DONATE_INFO.adviser}|${DONATE_INFO.phone}|${DONATE_INFO.bank}|${DONATE_INFO.accountNo}`;

async function sha256Hex(buf) {
  if (!globalThis.crypto?.subtle) return null; // fallback môi trường không có HTTPS/WebCrypto
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyDonateIntegrity() {
  // 1) Kiểm tra bất biến thông tin liên hệ
  const checkStr = `${DONATE_INFO.adviser}|${DONATE_INFO.phone}|${DONATE_INFO.bank}|${DONATE_INFO.accountNo}`;
  if (checkStr !== CANONICAL_TEXT || DONATE_INFO.accountNo !== '052275580101') {
    return { ok: false, reason: 'Phát hiện thay đổi bất thường trong dữ liệu tài khoản.' };
  }
  // 2) Kiểm tra SHA-256 của file ảnh QR thực tế
  try {
    const res = await fetch(DONATE_INFO.qrPath, { cache: 'no-store' });
    if (!res.ok) return { ok: false, reason: 'Không tải được ảnh QR chính chủ.' };
    const buf = await res.arrayBuffer();
    const hex = await sha256Hex(buf);
    if (hex && hex !== QR_SHA256) {
      return { ok: false, reason: 'Cảnh báo bảo mật: Ảnh QR không khớp chữ ký SHA-256 chính chủ!' };
    }
    return { ok: true, verifiedCrypto: !!hex };
  } catch {
    return { ok: true, verifiedCrypto: false };
  }
}

// Lớp 3: Giám sát DOM chống tiện ích trình duyệt / script tiêm vào sửa đổi số tài khoản hoặc ảnh QR
export function guardDonateDom(rootEl) {
  if (!rootEl || typeof MutationObserver === 'undefined') return () => {};
  const check = () => {
    const accEl = rootEl.querySelector('[data-donate-acc]');
    const phoneEl = rootEl.querySelector('[data-donate-phone]');
    const imgEl = rootEl.querySelector('[data-donate-qr]');
    const badAcc = accEl && accEl.textContent.replace(/\s+/g, '') !== DONATE_INFO.accountNo;
    const badPhone = phoneEl && phoneEl.textContent.replace(/\s+/g, '') !== DONATE_INFO.phone;
    const badImg = imgEl && !String(imgEl.getAttribute('src') || '').endsWith('img/donate-qr.jpg');
    if (badAcc || badPhone || badImg) {
      rootEl.innerHTML = `<div class="callout red"><div class="ci">🛡️</div><div class="grow small"><b>Cảnh báo bảo mật!</b> Phát hiện can thiệp trái phép vào thông tin tài khoản trên trình duyệt. Đã tự động khóa hiển thị QR để bảo vệ bạn.</div></div>`;
      obs.disconnect();
    }
  };
  const obs = new MutationObserver(check);
  obs.observe(rootEl, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['src'] });
  return () => obs.disconnect();
}

export const EXPECTED_QR_SHA256 = QR_SHA256;
