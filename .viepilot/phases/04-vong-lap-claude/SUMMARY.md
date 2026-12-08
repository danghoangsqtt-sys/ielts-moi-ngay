# Phase 4: Vòng lặp với Claude — Summary (`v1.14.0`)

## Đã hoàn thành
1. **Task 4.1 — Nhập kế hoạch tuần JSON (`js/weekplan.js`, `data/sample-weekplan.json`)**:
   - Hỗ trợ nhập JSON `{ week, note, focus[], quests[], lessons[] }` ngay tại **Lộ trình → Nhập kế hoạch tuần JSON** (có nút **Dùng mẫu**) và **Cài đặt → Thêm bài học & Kế hoạch tuần**.
   - Xác thực chặt chẽ trước khi lưu (`validateWeekPlan`): từ chối ngày không hợp lệ, mã kỹ năng sai, chỉ số `metric` ngoài danh sách thật (`WEEKLY_METRICS`), `need` vượt giới hạn hoặc độ khó không hợp lệ — không bao giờ ghi dở vào `meta.weekPlan`.
   - Phần thưởng nhiệm vụ tuần cố định theo `WEEKLY_REWARD` (`de`/`vua`/`kho`/`tt`), bỏ qua mọi `exp`/`gold` tuỳ ý trong JSON; nhiệm vụ chỉ tự hoàn thành từ nhật ký học thật.
   - Hết tuần (`today > weekEnd`) tự động quay về kỹ năng trọng tâm và bộ nhiệm vụ tuần mặc định.

2. **Task 4.2 — Lịch sử báo cáo & Biểu đồ Band ước tính (`js/chart.js`, `app.js`)**:
   - Mỗi lần bấm **Sao chép báo cáo cho Claude** (`shareReport()`), app tự lưu bản tóm tắt tuần (`date`, `week`, `tier`, `estBand`, 7 kỹ năng `skills`, `exp`, `streak`, `slots7`) vào `meta.reports` (tối đa 26 tuần, gộp theo tuần, tự đi kèm bản sao lưu JSON).
   - Trang **Lộ trình** vẽ biểu đồ đường SVG nét mảnh kiểu Notion (`bandChartSVG`) hiển thị **Band ước tính theo tuần**, đường mục tiêu đứt nét, so sánh 7 kỹ năng kèm chênh lệch tuần trước và danh sách lịch sử báo cáo tuần thu gọn — luôn ghi rõ **"ước tính"**.

3. **Hạ tầng & Kiểm thử (`v1.14.0`, `SCHEMA_VERSION = 4`, `sw.js` `ielts-v23`)**:
   - `js/migrate.js` nâng cấp idempotent lên `schemaVersion: 4` (tạo `meta.reports` và `meta.weekPlan` nếu thiếu).
   - `sw.js` nâng lên `ielts-v23`, thêm `./js/weekplan.js` và `./data/sample-weekplan.json` vào `ASSETS` (35/35 tệp hợp lệ).
   - `node tests/smoke.mjs` đạt **10/10 checks** ở khung 390×844 (0 lỗi console, 0 lỗi mạng, 0 tràn ngang).
