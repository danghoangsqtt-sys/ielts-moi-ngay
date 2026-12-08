# BUG: Game Lật cặp và Ghép từ hạ bậc thẻ sai; điểm "yếu" không bao giờ giảm

## Meta
- **ID**: BUG-4
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Lật cặp gọi `markWeak` mỗi lần lật 2 thẻ không khớp, dù đó là nhớ vị trí chứ không phải quên nghĩa (mới vào game là lật sai vài lần). `markWeak` đẩy thẻ đang ôn về learning, hạ 1 bậc, và sau 3 lần tự gắn "từ khó". Đúng/Sai 60 giây cũng hạ bậc khi bấm vội. `weak` chỉ tăng, không giảm khi trả lời đúng, nên danh sách Từ khó và trọng số weightedPick phình mãi. Thẻ chưa học (`seen: false`) cũng bị cộng `weak` và gắn "từ khó" trước khi học.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:93-99, app.js:555, app.js:744, app.js:795, app.js:104

## Acceptance Criteria
- [ ] Bỏ markWeak trong Lật cặp (chỉ ghi nhận, không hạ bậc)
- [ ] Mỗi thẻ chỉ bị markWeak hạ bậc tối đa 1 lần/ngày
- [ ] Trả lời đúng trong game/ôn giảm `weak` 1; khi thẻ lên bậc ≥3 thì đặt `weak = 0`
- [ ] Không cộng weak/hard cho thẻ chưa học
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:93-99, app.js:555, app.js:744, app.js:795, app.js:104
- Dependencies: —
- Report: .viepilot/audit-report.md


## Re-detected (vp-audit 2026-12-09)
Vẫn còn ở v1.35.0. Lật cặp vẫn gọi markWeak (app.js:631); weak không bao giờ giảm (js/srs.js:37-43).

## Resolution (v1.36.0, 2026-12-09)
Đã sửa ở v1.36.0 (`ielts-v48`). Kiểm thử: `tests/audit-fixes.mjs`. Chi tiết: docs/PLAN.md, CHANGELOG.md.
