# IELTS Mỗi Ngày: hướng dẫn cho Claude Code

Trưởng nhóm đầu phiên đọc HANDOFF.md, chạy `node scripts/brief.mjs` và phân vai theo hướng dẫn. Agent được giao việc chỉ xử lý phần được phân công.

- Đọc `docs/SPEC.md` (sản phẩm, ràng buộc) và `docs/PLAN.md` (việc tiếp theo) trước khi sửa.
- PWA tĩnh, JavaScript thuần (ES module), không build, không framework, không máy chủ. Chạy thử: `python -m http.server 8080` rồi mở http://localhost:8080 ở khung 390×844.
- Giao diện tiếng Việt, phong cách Notion, chỉ chế độ sáng. Không dùng hình hay đề có bản quyền.
- Mỗi thay đổi: tăng `VERSION` trong `sw.js`, thêm file mới vào `ASSETS`, cập nhật SPEC/PLAN.
- EXP, chỉ số, vàng chỉ được cộng khi người học làm xong việc. Không thêm nút tự tick hay tự cộng điểm.
- Dữ liệu người học nằm trong IndexedDB (`cards`, `texts`, `meta`). Khi đổi cấu trúc phải có migration, không xoá dữ liệu cũ.
- Thư mục này là bản clone của `github.com/danghoangsqtt-sys/Ielts-moi-ngay`. Làm trên nhánh, không chép tệp tay từ GitHub; `git pull` trước khi sửa.
- Số bản hiện trong app: `APP_VERSION` trong `js/balance.js`, tăng cùng `VERSION` trong `sw.js`.
- Đẩy lên `main` sẽ tự triển khai trên Vercel: hỏi người học trước khi đẩy.
