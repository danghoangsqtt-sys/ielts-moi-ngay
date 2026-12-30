# ENH-26 · Bố cục, chất liệu và tài nguyên riêng cho ba game

- **Status**: done · [48.1 và giới hạn kiểm thử](../phases/phase-48-games/SUMMARY.md)
- **Priority**: medium
- **Reporter**: vp-audit · 2026-12-30 · d5d2291

## Hiện trạng

Phiêu lưu có 10 vùng trong cấu hình, Thủ Thành có 4 bản đồ. Quan sát cảnh đầu thấy công trình mái vòm, trụ và nhãn lặp. Bảng câu hỏi Thủ Thành ngang chiếm 380 px trong khung 1024 px ngay cả khi phần dưới trống. Có hạ chất lượng theo FPS.

js/w3d/realms.js:9–20 · js/td/map.js:8–155 · styles.css:825,2962–2999 · js/sg/quality.js:1–22

## Đề xuất nghiệm thu

Làm mẫu một khu trước khi mở rộng. Thêm mốc nhận diện, tiền cảnh, đường dẫn và bóng tiếp xúc. Dùng vật liệu riêng theo vùng, thu gọn bảng câu hỏi và giữ nút dễ bấm. So sánh ảnh ở 390 × 844 và 1024 × 720, đo tốc độ và bộ nhớ trên điện thoại thật.
