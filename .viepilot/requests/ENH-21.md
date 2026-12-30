# ENH-21 · Nối tiến độ luyện tập giữa các game và Hôm nay

- **Status**: done · [48.1 và giới hạn kiểm thử](../phases/phase-48-games/SUMMARY.md)
- **Priority**: high
- **Reporter**: vp-audit · 2026-12-30 · d5d2291

## Hiện trạng

Cùng một hồ sơ, Hôm nay có thú Lv.2 nhưng menu Phiêu lưu báo chưa có linh thú. Phiêu lưu dùng rpg.pets, tăng cấp khi bắt trùng hoặc sau hai trận thắng đủ điều kiện. Hôm nay và Thảo nguyên dùng spiritPets. Phiêu lưu và Thủ Thành cộng EXP học tập qua award. Thưởng nhiệm vụ qua grant có thể cộng Pet EXP riêng.

js/world3d.js:1552–1575 · js/rpg-store.js:1–12 · app.js:766–771,807–811,1570–1581,1793–1798

## Đề xuất nghiệm thu

Đề xuất giữ bộ sưu tập cũ, cho chọn thú Hôm nay đi luyện. Chốt thưởng một lần theo trận và thú tham gia, không theo từng kỹ năng trong vòng lặp rewardBattle. Hiện riêng EXP học và EXP thú. Thử thoát sớm, tải lại, nhận thưởng nhiệm vụ cùng trận và dữ liệu cũ.
