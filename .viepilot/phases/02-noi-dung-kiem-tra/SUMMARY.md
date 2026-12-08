# Phase 2 Summary: Nội dung kiểm tra (v1.12.0)

## Kết quả đạt được
- **Task 2.1 (Mở rộng bộ đề x3)**: bổ sung 60 câu từ vựng, 60 câu ngữ pháp, 10 bài đọc và 10 bài nghe tự soạn hoàn toàn vào `data/tests.json` — đạt đúng **18 từ vựng, 18 ngữ pháp, 3 bài đọc, 3 bài nghe cho mỗi cấp 1→5** (tổng 90 vocab, 90 grammar, 15 reading, 15 listening, 0 thiếu giải thích).
- **Task 2.2 (Dạng câu IELTS mới)**: hỗ trợ **Matching headings** (10 câu), **Sentence completion** (10 câu đọc) và **Form completion** (20 câu nghe) cả hiển thị (nhãn dạng câu, ô nhập trường form, phím Enter) lẫn chấm điểm mềm (`fillMatch()` bỏ hoa thường, khoảng trắng thừa, mạo từ đầu).
- **Task 2.3 (Không lặp câu đúng trong 14 ngày)**: nâng `SCHEMA_VERSION` lên `2` trong `js/migrate.js`, ghi câu/bài trả lời đúng vào `meta.seenCorrect` (không ghi câu sai), ưu tiên chọn câu mới trong `pickFresh()` và lấy câu cũ nhất khi thiếu đề.
- **Task 2.4 (Quy ước `bank` theo bài)**: bổ sung `bank` 6 câu đúng chủ đề Family & Daily life (kèm cả 3 dạng IELTS mới) vào `data/sample-lesson.json`, bổ sung mẫu lời nhắn gửi Claude trong `README.md`, nâng `APP_VERSION = '1.12.0'` và `sw.js` `VERSION = 'ielts-v21'`.
- **Kiểm thử khói 390×844**: `node tests/smoke.mjs` đạt **8/8 checks**, `0` console error, `0` failed requests, `0` tràn ngang.
