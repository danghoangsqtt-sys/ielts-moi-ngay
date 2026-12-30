# ENH-22 · Biển Band và độ khó ở từng bãi săn

- **Status**: done · [48.1 và giới hạn kiểm thử](../phases/phase-48-games/SUMMARY.md)
- **Priority**: high
- **Reporter**: vp-audit · 2026-12-30 · d5d2291

## Hiện trạng

Biển trên bản đồ chỉ có tên vùng. Band xuất hiện khi đã vào cỏ và trong trận. Đối thủ được chọn lúc bắt đầu trận. Cả ba vùng gọi buildPvpDeck với topic all, chưa truyền Band vùng nên không bảo đảm câu hỏi khớp biển.

js/pet-world-core.js:37–56,75–84 · js/pet-world.js:420,1030,1072,2086

## Đề xuất nghiệm thu

Gắn Band, khoảng cấp và biểu tượng nguy hiểm nhìn thấy từ ngoài bãi. Trên bản đồ nhỏ cho xem trước thưởng và quái dự kiến. Nếu hiển thị từng quái trước trận, giữ đúng đối thủ khi bước vào. Kiểm thử độ khó thực tế, chỉ rõ khi thiếu câu phù hợp.
