// Thông tin tác giả, mục đích, giấy phép và ghi công: dùng chung cho trang Cài đặt và Thế giới 3D.
export const AUTHOR = {
  name: 'Lê Bá Đăng Hoàng',
  org: 'DHsystem',
  phone: '0343019101',
  purpose: 'Trang học tập phục vụ cộng đồng và giải trí.',
};

// Thư viện và tài nguyên bên ngoài (đều cho phép dùng, kể cả thương mại)
export const CREDITS = [
  { what: 'Thư viện 3D three.js', who: 'three.js authors', lic: 'MIT', url: 'https://threejs.org' },
  { what: 'Mô hình 3D: nhà, cây, đá, cầu (Medieval Hexagon Pack)', who: 'Kay Lousberg · KayKit', lic: 'CC0 1.0', url: 'https://kaylousberg.com' },
  { what: 'Nhân vật, vũ khí, hoạt ảnh (Character Pack: Adventurers, Skeletons)', who: 'Kay Lousberg · KayKit', lic: 'CC0 1.0', url: 'https://kaylousberg.com' },
  { what: 'Hình pixel hầm ngục, quái, vật phẩm (Tiny Dungeon, tệp kd-*)', who: 'Kenney', lic: 'CC0 1.0', url: 'https://kenney.nl' },
];

export const OWNERSHIP = 'Bản quyền trí tuệ và ý tưởng của ứng dụng (mã nguồn, nội dung học tập, thiết kế, cốt truyện, nhân vật, cách chơi) thuộc về Lê Bá Đăng Hoàng · DHsystem. Không sao chép, phân phối lại hay dùng cho mục đích thương mại khi chưa được tác giả đồng ý. Các tài nguyên bên ngoài nêu ở trên giữ nguyên giấy phép của chúng.';
export const TRADEMARK = 'IELTS là nhãn hiệu đã đăng ký của British Council, IDP: IELTS Australia và Cambridge University Press & Assessment. Ứng dụng này không liên kết, không được các đơn vị trên tài trợ hay xác nhận.';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Khối HTML dùng chung (class trung tính, mỗi nơi tự định kiểu)
export function aboutHtml() {
  return `<div class="about">
    <p><b>Tác giả:</b> ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}<br>
    <b>Liên hệ:</b> <a href="tel:${AUTHOR.phone}">${AUTHOR.phone}</a><br>
    ${esc(AUTHOR.purpose)}</p>
    <p><b>Nội dung do tác giả tự soạn:</b> bài đọc, bài nghe, đề viết, chủ đề nói, ngữ pháp, từ vựng, cốt truyện, câu đố, nhân vật và quái tự dựng trong game. Không dùng đề thi hay hình ảnh có bản quyền.</p>
    <p><b>Ghi công tài nguyên bên ngoài:</b></p>
    <ul>${CREDITS.map((c) => `<li>${esc(c.what)}: ${esc(c.who)} (<a href="${c.url}" target="_blank" rel="noopener">${esc(c.url.replace('https://', ''))}</a>), giấy phép ${esc(c.lic)}.</li>`).join('')}</ul>
    <p class="tm">${esc(TRADEMARK)}</p>
    <p><b>© ${new Date().getFullYear()} ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}.</b> ${esc(OWNERSHIP)}</p>
  </div>`;
}
