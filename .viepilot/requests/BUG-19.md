# BUG-19 · EXP thực nhận và cấp hiển thị trong Thảo nguyên

- **Status**: done · [48.1 và giới hạn kiểm thử](../phases/phase-48-games/SUMMARY.md)
- **Priority**: high
- **Reporter**: vp-audit · 2026-12-30 · d5d2291

## Hiện trạng

Hồ sơ thử Lv.1 có 175/180 EXP thắng Solo +38. IndexedDB và Hôm nay sau tải lại là Lv.2, 33/320. Thanh trong Thảo nguyên vẫn Lv.1. Khi đặt hunger = 15 và gọi hàm cộng 38, kết quả paused và EXP giữ ở 33. Màn thưởng dùng số dự kiến, bỏ qua kết quả thực nhận. Nếu chưa nuôi thú, trận vẫn tạo chiến binh mẫu nhưng không có thú để lưu.

js/pet-engine.js:321–347,444–455 · js/pet-world.js:437–464,1243–1256,1945–1947 · js/pet-pvp-ui.js:413–427 · js/pet-widget.js:128,223

## Đề xuất nghiệm thu

Hiện tên thú, EXP trước và sau, lý do khi tạm dừng. Dùng kết quả thực nhận cho Solo, PvP và thu hoạch. Cập nhật ngay thanh trong game, mô hình tiến hóa và Hôm nay. Thử không có thú, mức 15/16, thưởng vui vẻ, qua cấp, đổi ô và tải lại.
