# BUG: Bấm đúp nút chấm điểm trong Ôn tập cộng EXP 2 lần và bỏ qua thẻ

## Meta
- **ID**: BUG-1
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Handler `[data-g]` trong viewReview là async và không chặn bấm lần hai. Thử trên app: bấm đúp "Dễ" ở thẻ mới → EXP Từ vựng +4 thay vì +2, hàng đợi bị `shift()` 2 lần (mất 1 thẻ chưa chấm), còn `log.reviews` và `newToday` chỉ tăng 1 (mất cập nhật). Cùng kiểu lỗi ở handler bài tập sau thẻ (`[data-x]`), IPA, phát âm. `endGame` đọc `game.kind` sau nhiều `await`: nếu người học chuyển tab giữa chừng thì `game` đã là null và ném TypeError.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:395-399, app.js:436-448, app.js:532-543, app.js:1579

## Acceptance Criteria
- [ ] Thêm cờ `busy` (hoặc vô hiệu hoá nút ngay khi bấm) cho mọi handler async có cộng điểm
- [ ] Bấm đúp nút chấm điểm chỉ ghi 1 lượt, không mất thẻ
- [ ] endGame lưu `kind/pool` trước khi `await`
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:395-399, app.js:436-448, app.js:532-543, app.js:1579
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
Xong 2026-12-07 trên nhánh `fix/du-lieu-thuong` (v1.3.3, `ielts-v10`). Kiểm tra trên trình duyệt: xem TRACKER.
