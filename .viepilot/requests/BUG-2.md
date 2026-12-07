# BUG: Mất cập nhật dữ liệu meta (log, hero, wallet) do đọc-sửa-ghi qua nhiều transaction

## Meta
- **ID**: BUG-2
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
`getMeta` và `setMeta` là 2 transaction riêng. `bump` → `checkQuests` → `grant` → `award` chạy song song với `award`/`logAdd`/`earn` của handler hiện tại (checkQuests chỉ chặn chạy lồng chính nó). Hai luồng cùng đọc `hero`/`log`/`wallet` rồi ghi đè nhau → mất EXP, vàng, lượt ôn. Đã thấy trên app: 2 lần chấm chỉ còn `reviews: 1`.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:28-43, app.js:49-52, app.js:929-934, app.js:1063-1069, app.js:1181-1204

## Acceptance Criteria
- [ ] Thêm `updateMeta(id, fn, def)` đọc và ghi trong cùng một transaction readwrite
- [ ] Chuyển logAdd, award, earn, spend, addItem, useItem, tally, newToday sang updateMeta
- [ ] Kiểm thử: 20 lần chấm nhanh liên tiếp cho đúng 20 lượt trong log
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:28-43, app.js:49-52, app.js:929-934, app.js:1063-1069, app.js:1181-1204
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
Xong 2026-12-07 trên nhánh `fix/du-lieu-thuong` (v1.3.3, `ielts-v10`). Kiểm tra trên trình duyệt: xem TRACKER.
