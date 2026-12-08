# ENH: Bốn gói nội dung (Đọc/Nghe/Viết/Nói) chưa nối với bài kiểm tra, thử thách lên bậc và Thế giới 3D

## Meta
- **ID**: ENH-10
- **Type**: Enhancement
- **Status**: done
- **Priority**: medium
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Kiểm tra đầu vào, thi thử, thử thách lên bậc và trận Đọc/Nghe trong Thế giới 3D chỉ lấy đề từ `data/tests.json` (15 bài đọc, 15 bài nghe, cấp 4–5 rất ít). 60 bài Đọc/Nghe, 14 đề Viết từng bước và 12 chủ đề Nói mới (v1.32–1.35) không được dùng ở đó. Hai kho đề tách rời: thi bậc cao lặp đề, còn gói thì không giúp lên bậc ngoài EXP.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-09
- **Affected files**: app.js:1455 (bankCache), app.js:1500 (buildTest), js/world3d.js:524-528, js/reading.js

## Acceptance Criteria
- [ ] buildTest lấy thêm bài đọc/nghe từ gói theo trình độ (A2 → bậc thấp, B2 → bậc cao), không dùng bài người học vừa làm trong 7 ngày
- [ ] Phần Viết của thử thách bậc cao dùng đề trong `data/writing/build.json`
- [ ] Thế giới 3D lấy đoạn đọc/nghe từ gói theo vùng
- [ ] Không đổi cách chấm, không thêm đường cộng EXP mới
- [ ] Tăng VERSION, cập nhật SPEC/PLAN, thêm test

## Resolution (v1.36.0, 2026-12-09)
Đã sửa ở v1.36.0 (`ielts-v48`). Kiểm thử: `tests/audit-fixes.mjs`. Chi tiết: docs/PLAN.md, CHANGELOG.md.
