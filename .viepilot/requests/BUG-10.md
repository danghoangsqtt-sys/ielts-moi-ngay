# BUG: Trận 3D lỗi trắng khi chưa có thẻ từ mà chọn Viết hoặc Nói

## Meta
- **ID**: BUG-10
- **Type**: Bug
- **Status**: done
- **Priority**: medium
- **Created**: 2026-12-08
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
`startBattle` cho đánh quái khi chưa có thẻ nếu có ngân hàng bài đọc. Khi đó bấm chip ✍️ Viết (hoặc Nói khi không có câu nào), `writeQ` trả null, `buildQ` lùi về 'vocab' nhưng cần ≥4 thẻ nên cũng trả null. `renderBattle` đọc `q.kind` của null và văng TypeError, bảng trận đứng.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-08
- **Affected files**: js/world3d.js (buildQ, writeQ, renderBattle, chip data-m)

## Acceptance Criteria
- [ ] buildQ không bao giờ trả null khi có ngân hàng bài: lùi về passQ("read")
- [ ] Ẩn hoặc khoá chip Viết/Nói khi không có thẻ, kèm lời nhắc học thêm bài
- [ ] Thử với cơ sở dữ liệu trống: đủ 4 chip không lỗi console
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: js/world3d.js (buildQ, writeQ, renderBattle, chip data-m)
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
—

## Resolution (2026-12-08)
v1.21.2: `buildQ` thiếu thẻ thì dùng `passQ('read')`, rồi `passQ('listen')`.
