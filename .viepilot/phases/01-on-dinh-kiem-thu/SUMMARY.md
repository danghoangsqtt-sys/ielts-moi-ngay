# Phase 1 Summary: Ổn định và kiểm thử (v1.11.0)

## Kết quả đạt được
- **Task 1.1 (`tests/smoke.mjs`)**: kiểm thử khói tự động trên khung 390×844 (không cần cài thêm gói npm) phủ 7 nhóm kiểm tra: khởi động + `autoFeed`, toàn bộ tab + Cài đặt, ôn thẻ ghi nhận phiên, mua vật phẩm + mở rương, chơi game, kỷ luật/tụt bậc/test trí nhớ, và nâng cấp dữ liệu cũ v1.3. Đạt 7/7, 0 lỗi console, 0 tràn ngang.
- **Task 1.2 (`js/migrate.js` + `schemaVersion`)**: hàm `migrate()` idempotent chạy đầu `boot()` và sau `restoreBackup()`; `exportBackup()` ghi kèm `schemaVersion: 1`.
- **Task 1.3 (Thông báo có bản mới)**: `sw.js` (`ielts-v20`) lắng nghe `SKIP_WAITING` và không tự ghi đè khi đã có controller; `js/reminders.js` hiện thanh Notion `"✨ Có bản mới của ứng dụng · Tải lại"` và tải lại 1 lần duy nhất.
- **Task 1.4 (`js/balance.js`)**: gom toàn bộ hằng số cân bằng (SRS, 11 bậc, `STAT_COST`, `PROMO`, `DIFF`, `ITEMS`, `COSMETICS`, `GATES`, `DISCIPLINE_MODES`) về một tệp duy nhất.
- **Task 1.5 (Tách ES modules)**: tách 8 module thuần ES (`balance`, `utils`, `db`, `migrate`, `speech`, `srs`, `reminders`, `vocab-feed`) theo đồ thị không vòng phụ thuộc và khai báo đủ 30/30 tài nguyên trong `sw.js` `ASSETS`.
