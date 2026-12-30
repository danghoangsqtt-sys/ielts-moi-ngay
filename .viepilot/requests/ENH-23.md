# ENH-23 · Tạo khác biệt giữa kỹ năng Solo và phản hồi đòn đánh

- **Status**: done · [48.1 và giới hạn kiểm thử](../phases/phase-48-games/SUMMARY.md)
- **Priority**: high
- **Reporter**: vp-audit · 2026-12-30 · d5d2291

## Hiện trạng

Solo dùng sức mạnh, hệ và tốc độ trả lời. Chiêu cùng hệ dùng chung đường đạn. Các trạng thái như thiêu đốt, khiên, hồi máu và hồi chiêu đã có ở PvP nhưng chưa được xử lý tương đương trong Solo.

js/pet-world-core.js:119–158 · js/pet-world-arena.js:231–251 · js/pet-pvp-core.js:133–160 · js/pet-data.js:47–49

## Đề xuất nghiệm thu

Dùng chung quy tắc hiệu ứng ở hai chế độ khi phù hợp. Tách động tác chuẩn bị, đường đánh và trúng đòn. Hiện số lượt trạng thái. Kiểm tra ở mức đồ họa thấp, không che câu hỏi hoặc buộc đợi hoạt ảnh dài.
