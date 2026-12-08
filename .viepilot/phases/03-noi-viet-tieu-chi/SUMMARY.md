# Phase 3 Summary: Nói và Viết có tiêu chí (v1.13.0)

## Kết quả đạt được
- **Task 3.1 (Writing Task 1/2 + bảng tự chấm 4 tiêu chí)**: tạo `data/writing.json` (4 đề Task 1 có dữ liệu biểu đồ, 5 đề Task 2, 2 đề Nhật ký kèm dàn ý mẫu 4 bước) và `js/chart.js` vẽ biểu đồ cột/đường SVG thuần. Bắt buộc đủ 150 từ (Task 1) / 250 từ (Task 2) mới nộp được; bảng tự chấm 12 câu Có/Không tính điểm ước tính cho **TR, CC, LR, GRA**; EXP Viết chỉ cộng khi nộp; lưu và xem lại trong `meta.writings`.
- **Task 3.2 (Speaking Part 1/2/3 + giờ + ghi âm)**: tạo `data/speaking.json` (Part 1, Part 2 cue card có 4 gạch đầu dòng, Part 3 + gợi ý triển khai). Part 2 có đồng hồ đếm ngược **1 phút chuẩn bị + 2 phút nói** kèm âm báo Web Audio (`beep()`), ghi âm cục bộ bằng `MediaRecorder` nghe lại trên Android/iOS, có nút xoá bản ghi, lưu `meta.speakings`, EXP Nói chỉ cộng khi đủ thời lượng tối thiểu.
- **Task 3.3 (Báo cáo kèm bài viết gần nhất)**: mở rộng `reportText()` tự đính kèm bài viết gần nhất, đề bài, bảng tự chấm ước tính và lời nhờ Claude chấm theo 4 tiêu chí IELTS.
- **Migration & Kiểm thử 390×844**: nâng `SCHEMA_VERSION = 3`, `APP_VERSION = '1.13.0'`, `sw.js` `VERSION = 'ielts-v22'` (đủ 33 tài nguyên `ASSETS`); `node tests/smoke.mjs` đạt **9/9 checks PASS**, 0 lỗi console, 0 tràn ngang.
