# Phase 2: Nội dung kiểm tra - Specification

## Overview
- **Goal**: Bộ đề đủ lớn và đa dạng để ải Band đo năng lực thật, không đo trí nhớ đáp án.
- **Bản app**: v1.5
- **Dependencies**: Phase 1
- **Estimated Tasks**: 4

## Objective

Bộ đề đủ lớn và đa dạng để ải Band đo năng lực thật, không đo trí nhớ đáp án.

## Scope

### In Scope
- Mở rộng data/tests.json x3
- Dạng câu IELTS mới
- Không lặp câu đúng trong 14 ngày
- Quy ước bank theo bài

### Out of Scope
- Đề IELTS thật hay có bản quyền
- Chấm Nói/Viết

## Requirements

### Functional
- 2.1 Mở rộng bộ đề x3: Claude soạn thêm câu để mỗi cấp có 18 câu từ vựng, 18 câu ngữ pháp, 3 bài đọc, 3 bài nghe trong `data/tests.json`.
- 2.2 Dạng câu IELTS mới: Thêm Matching headings, Sentence completion (đọc) và Form completion (nghe): kiểu câu trong tests.json, cách hiển thị, cách chấm.
- 2.3 Không lặp câu đúng trong 14 ngày: Ghi `meta.seenCorrect` (id câu → ngày đúng); khi dựng ải, loại câu đúng trong 14 ngày nếu còn đủ câu, nếu thiếu thì lấy câu cũ nhất.
- 2.4 Quy ước bank theo bài: Cập nhật mẫu yêu cầu cho Claude và `data/sample-lesson.json`: mỗi bài học mới kèm `bank` 4–6 câu đúng chủ đề, dùng được các dạng câu mới.

### Non-Functional
- Mọi đề tự soạn
- tests.json vẫn nằm trong ASSETS và tải nhanh

## Acceptance Criteria

- [ ] Mỗi cấp có ≥ 18 từ vựng, 18 ngữ pháp, 3 đọc, 3 nghe
- [ ] Thi lại ải không gặp câu đã đúng trong 14 ngày (khi còn đủ câu)
- [ ] Kiểm thử khói đạt

## Technical Notes

- Đường dẫn `js/...` giả định cấu trúc sau task 1.5; nếu task 1.5 chốt khác, cập nhật Paths trong từng task.
- Mọi đổi dữ liệu qua `migrate()`; tăng `VERSION` trong `sw.js`.

## References

- Architecture: `.viepilot/ARCHITECTURE.md`
- Context: `.viepilot/PROJECT-CONTEXT.md`
- Rules: `.viepilot/SYSTEM-RULES.md`
- Gốc: `docs/PLAN.md` mục v1.5
