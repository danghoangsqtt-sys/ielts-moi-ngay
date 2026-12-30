# ENH-24 · Bố cục bản đồ, camera và mở rộng nông trại

- **Status**: done · [48.1 và giới hạn kiểm thử](../phases/phase-48-games/SUMMARY.md)
- **Priority**: high
- **Reporter**: vp-audit · 2026-12-30 · d5d2291

## Hiện trạng

Ruộng 4 × 3 tại x=31. Đi nhanh đặt nhân vật bên trái ruộng, camera bám nhân vật. Khung 390 × 844 chỉ nhìn trọn hai cột. Trồng lặp thao tác từng ô. Cao nguyên phía bắc có sẵn nhưng thanh đi nhanh không có điểm này.

js/pet-world-art.js:21–36 · js/pet-world.js:1757–1768,1858–1866,1912–1949,2282–2294 · js/pet-farm-core.js:14

## Đề xuất nghiệm thu

Khi đến ruộng, tự căn cả khu và cho chạm luống. Mở đất theo cụm, cho tưới theo hàng, đặt đơn hàng và tuyến vận chuyển. Thêm bản đồ nhỏ, đường lên cao nguyên, lựa chọn đi bộ hoặc đi nhanh. Giữ 12 ô cũ và thời gian cây đang lớn.
