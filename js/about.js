// Thông tin tác giả, mục đích và quyền sở hữu. Không liệt kê thư viện/nguồn tài nguyên ra giao diện.
export const AUTHOR = {
  name: 'Lê Bá Đăng Hoàng',
  org: 'DHsystem',
  phone: '0343019101',
  purpose: 'Trang học tập phục vụ cộng đồng và giải trí.',
};

export const OWNERSHIP = 'Bản quyền trí tuệ và ý tưởng của ứng dụng (mã nguồn, nội dung học tập, thiết kế, cốt truyện, nhân vật, cách chơi) thuộc về Lê Bá Đăng Hoàng · DHsystem. Nghiêm cấm sao chép, phân phối lại hay dùng cho mục đích thương mại khi chưa được tác giả đồng ý bằng văn bản.';
export const TRADEMARK = 'IELTS là nhãn hiệu đã đăng ký của British Council, IDP: IELTS Australia và Cambridge University Press & Assessment. Ứng dụng này không liên kết, không được các đơn vị trên tài trợ hay xác nhận.';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Khối HTML dùng chung (class trung tính, mỗi nơi tự định kiểu)
export function aboutHtml() {
  return `<div class="about">
    <p><b>Tác giả:</b> ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}<br>
    <b>Liên hệ:</b> <a href="tel:${AUTHOR.phone}">${AUTHOR.phone}</a><br>
    ${esc(AUTHOR.purpose)}</p>
    <p><b>© ${new Date().getFullYear()} ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}.</b> ${esc(OWNERSHIP)}</p>
    <p class="tm">${esc(TRADEMARK)}</p>
  </div>`;
}
