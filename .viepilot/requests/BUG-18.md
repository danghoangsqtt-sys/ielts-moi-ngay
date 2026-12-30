# BUG-18 · Thẻ Nói ghi 30 giây nhưng Part 2 cần 60 giây

- **Status**: done · v3.33.0
- **Priority**: medium
- **Reporter**: vp-audit · 2026-12-30 · v3.32.1

Theo mã nguồn app.js:2021,2143–2146,2976–2978,3059–3066, nút Làm chọn chủ đề đầu tiên chưa ghi trong spkpack. Nếu chủ đề là Part 2 và người học nói 30–59 giây, ứng dụng chưa tăng speak và chưa đánh dấu chủ đề. Lần mở sau có thể gặp lại bài đó. Chưa xác minh trên micro thật.

- [x] Hiển thị đúng thời lượng của chủ đề sắp mở hoặc chọn bài phù hợp cam kết 30 giây. Giữ chuẩn luyện Part 2.
- [x] Kiểm tra các mốc 29, 30, 59, 60 giây và xác nhận chuyển chủ đề sau khi đạt.

[Kiểm chứng Phase 47](../phases/phase-47-quests/SUMMARY.md)
