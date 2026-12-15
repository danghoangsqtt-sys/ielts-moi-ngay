// Thông tin tác giả, mục đích và quyền sở hữu. Không liệt kê thư viện/nguồn tài nguyên ra giao diện.
export const AUTHOR = {
  name: 'Lê Bá Đăng Hoàng',
  org: 'DHsystem',
  phone: '0343019101',
  avatar: './img/author-dhsystem.webp',
  zalo: 'https://zalo.me/g/otcijkxtwmulni8kayul', // nhóm Zalo cộng đồng góp ý cho app
  purpose: 'Trang học tập phục vụ cộng đồng và giải trí.',
};

export const OWNERSHIP = 'Bản quyền trí tuệ và ý tưởng của ứng dụng (mã nguồn, nội dung học tập, thiết kế, cốt truyện, nhân vật, cách chơi) thuộc về Lê Bá Đăng Hoàng · DHsystem. Nghiêm cấm sao chép, phân phối lại hay dùng cho mục đích thương mại khi chưa được tác giả đồng ý bằng văn bản.';
// Chu ky tac gia an trong ma (dung lam bang chung neu ung dung bi sao chep). Dung xoa.
export const SIGNATURE = 'DHSYS-LBDH-2026-IMND-7F3A9C';

// In dong ban quyen khi mo Cong cu lap trinh cua trinh duyet
export function printBanner() {
  try {
    const big = 'font:600 15px sans-serif;color:#2383e2', sm = 'font:12px sans-serif;color:#787774';
    console.log('%cIELTS Mỗi Ngày', big);
    console.log('%c© 2026 ' + AUTHOR.name + ' · ' + AUTHOR.org + ' · ' + AUTHOR.phone, sm);
    console.log('%c' + OWNERSHIP, sm);
    console.log('%cMã tác giả: ' + SIGNATURE, sm);
  } catch { /* khong co console */ }
}

export const TRADEMARK = 'IELTS là nhãn hiệu đã đăng ký của British Council, IDP: IELTS Australia và Cambridge University Press & Assessment. Ứng dụng này không liên kết, không được các đơn vị trên tài trợ hay xác nhận.';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Thẻ tác giả + lời mời nhóm Zalo (cuối trang Cài đặt, và trong khối giới thiệu)
export function authorCardHtml() {
  return `<div class="about-card">
      <img class="about-av" src="${esc(AUTHOR.avatar)}" alt="Ảnh tác giả ${esc(AUTHOR.name)}" width="88" height="88" loading="lazy">
      <div class="about-id">
        <b>${esc(AUTHOR.name)}</b>
        <span>${esc(AUTHOR.org)} · Tác giả IELTS Mỗi Ngày</span>
        <a href="tel:${AUTHOR.phone}">📞 ${AUTHOR.phone}</a>
      </div>
    </div>
    <div class="about-zalo">
      <p><b>💬 Mời bạn vào nhóm Zalo cộng đồng IELTS Mỗi Ngày</b><br>Cùng góp ý, báo lỗi và đề xuất tính năng để app tốt hơn mỗi ngày. Mọi ý kiến của bạn đều được tác giả đọc.</p>
      <a class="about-zbtn" href="${esc(AUTHOR.zalo)}" target="_blank" rel="noopener">Tham gia nhóm Zalo →</a>
    </div>`;
}

// Khối HTML dùng chung (class trung tính, mỗi nơi tự định kiểu). card: false khi thẻ tác giả đã hiện ở chỗ khác.
export function aboutHtml({ card = true } = {}) {
  return `<div class="about">
    ${card ? authorCardHtml() : ''}
    <p>${esc(AUTHOR.purpose)}</p>
    <p><b>© ${new Date().getFullYear()} ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}.</b> ${esc(OWNERSHIP)}</p>
    <p class="tm">${esc(TRADEMARK)}</p>
  </div>`;
}
