# Phase 47 · v3.33.0 · ielts-v216

ENH-20 và BUG-18 hoàn tất cục bộ ngày 30/12/2026. Bộ chọn trong js/quest-plan.js, luồng học và ghi thưởng trong app.js, điểm và hiển thị trong js/today-ui.js và styles.css. Không thêm thư viện hoặc dịch vụ.

## Kiểm chứng
- Node 26.15.1, npm run build:prod đạt 136 tệp, npm run test:all đạt 31/31 bộ logic. tests/quest-plan.mjs dùng hai kỹ năng ưu tiên, có 19 tổ hợp ngày trong 28 ngày.
- Playwright với IndexedDB riêng từ 07/12/2026 đến 03/01/2027, hồ sơ mới có 23 tổ hợp ngày, 4 bộ tuần, 0 cặp ngày liên tiếp trùng thử thách. Đếm theo tập ID, bỏ qua thứ tự. Đã chờ đủ ba khóa cập nhật theo kỳ trước khi đọc.
- Đã thử chuyển Chủ nhật sang thứ Hai lúc nửa đêm, tải lại, hết kế hoạch riêng, hai tab tranh cùng một thưởng, nút Làm mở đúng bài Đọc, Nghe và Nói. Micro và đồng hồ mô phỏng xác nhận Part 1 từ 30 giây và Part 2 từ 60 giây, 29 và 59 giây tương ứng chưa đạt.
- tests/smoke.mjs đạt 11/11 ở 390×844. Kiểm tra Chrome DevTools riêng trên máy chủ Python thấy quest-plan.js trả 200 và POST /api/pulse trả 501 vì máy chủ tĩnh không chạy API Vercel.
- Chưa thử micro thật, điện thoại thật hoặc toàn bộ 25 bộ trình duyệt. Các mẫu có thể lặp lại sau nhiều kỳ. Không tạo thêm giáo trình.
