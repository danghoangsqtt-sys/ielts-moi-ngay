# Brainstorm Session: Nâng cấp Trang Hôm Nay — Tổng quan Từ vựng, GitHub Heatmap & Bảng Nhiệm vụ Game (`v1.61.0`)

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved for Immediate Implementation & Auto-Deploy
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Version**: `v1.61.0` (`ielts-v90`)

## 1. Mục tiêu
Tái cấu trúc trang **Hôm nay** mạch lạc, trực quan và có động lực cao hơn:
1. **Trên cùng**: Hiển thị ngay **Tổng quan Bài học & Từ vựng của người dùng** (thẻ đến hạn + thẻ mới, nút Ôn ngay, tổng thẻ đã nhớ chắc, từ khó ⭐, bài đang học & nút Ôn Cấp Tốc U1–4).
2. **GitHub Green Contribution Heatmap**: Biểu đồ 20 tuần gần nhất (7 hàng T2–CN) bằng 5 cấp độ xanh lá cây chuẩn GitHub (`#ebedf0` → `#9be9a8` → `#40c463` → `#30a14e` → `#216e39`), tính từ `meta['log']`, kèm tổng số ngày học, chuỗi `🔥 streak`, nhãn tháng, chú thích `Ít → Nhiều` và tooltip chi tiết từng ngày.
3. **Bảng Nhiệm vụ Game (Ngày · Tuần · Tháng)**:
   - Phong cách **Notion sáng kết hợp thẻ RPG viền vàng ấm + Thanh mốc 5 Rương báu vật (`20 · 40 · 60 · 80 · 100 điểm`)**.
   - 3 tab chuyển tức thì ngay trên trang **Hôm nay**: **`☀️ Ngày`** · **`📅 Tuần`** · **`🏆 Tháng`** (bổ sung hệ thống **Nhiệm vụ Tháng** tính tự động từ các ngày trong tháng `YYYY-MM`).
   - Giữ nguyên nguyên tắc: chỉ tự đánh dấu khi làm xong thật sự, không có nút tự tick.

## 2. Kiến trúc
- `js/today-ui.js`: Module thuần ES tách gọn cho 3 khối UI mới:
  - `vocabOverviewHTML(...)`: Khối tổng quan từ vựng & bài học ở trên cùng.
  - `heatmapHTML(log, streakN)`: Biểu đồ cường độ học tập kiểu GitHub 20 tuần.
  - `monthlyProgress(log)` + `MONTHLY_QUESTS`: Tính tiến độ tháng hiện tại (`YYYY-MM`).
  - `questBoardHTML(...)`: Bảng Nhiệm vụ Game 3 tab (Ngày / Tuần / Tháng) kèm thanh 5 mốc Rương và thẻ nhiệm vụ có huy hiệu khiên, thanh tiến độ & nút `Đi làm →`.
- `app.js`: Tích hợp vào `viewToday(el)` (giữ nguyên toàn bộ logic thưởng, kỷ luật 3 phiên, nhắc học & bố cục 2 cột Tablet ngang).
- `styles.css`: Styling gọn đẹp cho `.td-vocab-top`, `.gh-heat`, `.gq-board`, `.gq-chests`, `.gq-item`.
