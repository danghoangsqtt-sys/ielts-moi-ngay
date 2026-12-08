# ENH: "Bước tiếp theo" và nhiệm vụ ngày chưa dẫn thẳng vào bài trong gói

## Meta
- **ID**: ENH-11
- **Type**: Enhancement
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Bước tiếp theo gợi ý bài Đọc/Nghe kế tiếp trong gói nhưng không bao giờ gợi ý Viết từng bước hay Gói Nói. Nhiệm vụ "Nói 30 giây" mở thẻ Part đang nhớ (mặc định Part 2 câu ngẫu nhiên) thay vì chủ đề chưa nói trong Gói mẫu; "Nghe/Đọc 1 bài" chỉ mở danh sách thay vì bài kế tiếp.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-09
- **Affected files**: app.js:70-96 (nextStep), app.js:1255-1290 (dailyQuests go:), app.js viewSpeak

## Acceptance Criteria
- [ ] nextStep gợi ý chủ đề Gói Nói chưa ✓ (meta spkpack) và đề Viết từng bước đang viết dở/chưa nộp khi Đọc/Nghe đã xong
- [ ] Nhiệm vụ Nói mở thẳng chủ đề Gói mẫu kế tiếp; Nghe/Đọc mở bài kế tiếp (packNext)
- [ ] Test path/smoke vẫn đạt

## Resolution (v1.36.0, 2026-12-09)
Đã sửa ở v1.36.0 (`ielts-v48`). Kiểm thử: `tests/audit-fixes.mjs`. Chi tiết: docs/PLAN.md, CHANGELOG.md.
