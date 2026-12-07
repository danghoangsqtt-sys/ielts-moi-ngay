# BUG: Nhập lại bài nhân đôi câu hỏi `bank`; Đọc/Nghe "Làm lại" cộng thưởng vô hạn; endGame chưa chặn bấm lại

## Meta
- **ID**: BUG-8
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged, lần 2)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
1. `importLesson` nối `bank` vào `bankExtra` mà không loại trùng: nhập lại cùng một bài (việc bình thường khi Claude sửa bài) làm câu hỏi xuất hiện 2, 3 lần trong ải và thi thử.
2. Bài Đọc/Nghe: Nộp → Làm lại → Nộp lặp được vô hạn, mỗi lần +10 EXP kể cả 0 điểm (`app.js:907-914`). Trái quy tắc "chỉ cộng khi làm xong việc".
3. Commit 78b7f22 đã chặn bấm đúp ở Ôn tập, nhưng `endGame` (`app.js:536-547`) vẫn chưa có cờ chặn và dùng `game.kind` sau `await` (lỗi khi đổi tab giữa chừng).

## Acceptance Criteria
- [ ] Câu `bank` có khoá ổn định (băm `q` + `lv`); nhập lại không tạo bản trùng; migration gỡ bản trùng sẵn có
- [ ] Đọc/Nghe: EXP theo số câu đúng, chỉ lần nộp đầu mỗi bài mỗi ngày được thưởng
- [ ] `endGame` chạy một lần cho mỗi lượt, không lỗi khi `game` đã bị xoá
- [ ] Tăng `VERSION` trong sw.js

## Related
- Files: app.js:144-176, app.js:536-547, app.js:907-914
- Dependencies: BUG-5 (cùng nhóm thưởng theo kết quả)

## Resolution
Xong 2026-12-07 trên nhánh `fix/du-lieu-thuong` (v1.3.3, `ielts-v10`). Kiểm tra trên trình duyệt: xem TRACKER.
