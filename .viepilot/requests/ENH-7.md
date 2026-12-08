# ENH: Luyện 4 kỹ năng: ghi kết quả từng câu, câu sai thành thẻ ôn, chọn bài theo điểm yếu

## Meta
- **ID**: ENH-7
- **Type**: Enhancement
- **Status**: wontfix
- **Priority**: medium
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged, lần 2)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
- Đọc/Nghe chỉ lưu `best`/`lastScore` mỗi bài; không biết sai dạng câu nào (T/F/NG, điền từ…), báo cáo Claude không có dữ liệu này.
- Câu sai ở Đọc/Nghe không đi vào Ôn tập (chỉ từ vựng có `markWeak`).
- Nghe: đáp án điền từ so khớp nguyên chuỗi; nên bỏ hoa/thường, dấu câu, mạo từ thừa (gộp task 2.2).
- Nói: thưởng theo giây, không theo nội dung; Viết: đề cố định 7 câu trong mã, không có Task 1 (gộp Phase 3).
- Không có "Ôn lại bài cũ": bài đọc/nghe làm xong không bao giờ được gợi lại.

## Acceptance Criteria
- [ ] Lưu `attempts[]` mỗi bài: ngày, từng câu đúng/sai, dạng câu
- [ ] Câu sai tạo thẻ ôn loại `qa` (câu hỏi + đoạn trích + đáp án)
- [ ] Bài đọc/nghe được hẹn làm lại theo thang ôn (3, 14, 45 ngày)
- [ ] Báo cáo có tỉ lệ đúng theo dạng câu
- [ ] Migration thêm khoá mới, không đổi dữ liệu cũ

## Resolution (đánh giá lại 2026-12-09)
Bỏ phần còn lại. Đã có ở các bản sau: chấm điền từ bỏ hoa/thường và dấu câu, Viết Task 1, đề Viết theo gói (v1.33), gói Đọc/Nghe có lời giải và vào đề kiểm tra (v1.36).
