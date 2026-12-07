# Phase 3: Nói và Viết có tiêu chí - Specification

## Overview
- **Goal**: Người học luyện Nói/Viết theo đúng định dạng thi và tự chấm theo tiêu chí, có bài để Claude chấm.
- **Bản app**: v1.6
- **Dependencies**: Phase 1
- **Estimated Tasks**: 3

## Objective

Người học luyện Nói/Viết theo đúng định dạng thi và tự chấm theo tiêu chí, có bài để Claude chấm.

## Scope

### In Scope
- Writing Task 1/2 + tự chấm 4 tiêu chí
- Speaking Part 1/2/3 + giờ + ghi âm
- Báo cáo kèm bài viết

### Out of Scope
- Chấm AI trong app (Phase 5)
- Đề thật có bản quyền

## Requirements

### Functional
- 3.1 Writing Task 1/2 có bảng tự chấm: Đề Task 1 (mô tả biểu đồ tự vẽ SVG) và Task 2, dàn ý mẫu, bảng tự chấm TR, CC, LR, GRA bằng câu hỏi có/không, lưu `meta.writings`.
- 3.2 Speaking Part 1/2/3 có giờ và ghi âm: Thẻ đề theo Part, đồng hồ 1 phút chuẩn bị + 2 phút nói cho Part 2, ghi âm bằng MediaRecorder, nghe lại, lưu `meta.speakings`.
- 3.3 Báo cáo kèm bài viết gần nhất: Mở rộng `reportText()`: thêm bài viết gần nhất, đề và bảng tự chấm, kèm lời nhờ Claude chấm theo 4 tiêu chí.

### Non-Functional
- Ghi âm lưu cục bộ, có nút xoá
- Tự chấm chỉ cho EXP khi đã nộp bài đủ số từ tối thiểu

## Acceptance Criteria

- [ ] Viết bài, tự chấm, thấy trong báo cáo
- [ ] Ghi âm Part 2 và nghe lại
- [ ] Kiểm thử khói đạt

## Technical Notes

- Đường dẫn `js/...` giả định cấu trúc sau task 1.5; nếu task 1.5 chốt khác, cập nhật Paths trong từng task.
- Mọi đổi dữ liệu qua `migrate()`; tăng `VERSION` trong `sw.js`.

## References

- Architecture: `.viepilot/ARCHITECTURE.md`
- Context: `.viepilot/PROJECT-CONTEXT.md`
- Rules: `.viepilot/SYSTEM-RULES.md`
- Gốc: `docs/PLAN.md` mục v1.6
