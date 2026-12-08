# BUG: Rời Thế giới 3D vẫn đọc tiếp đoạn Nghe, hẹn giờ trận còn chạy

## Meta
- **ID**: BUG-11
- **Type**: Bug
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-08
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
`destroy()` không gọi `speechSynthesis.cancel()`, nên đang nghe đoạn hội thoại dài mà bấm ← Về app thì máy vẫn đọc tiếp. Các `setTimeout(finish/lose/hit)` trong trận không bị huỷ khi rời (chỉ huỷ `battle.timer`), có thể ghi `meta.rpg` sau khi đã rời màn.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-08
- **Affected files**: js/world3d.js:1304-1316 (destroy), answer(), finish(), lose()

## Acceptance Criteria
- [ ] destroy() gọi speechSynthesis.cancel()
- [ ] Gom các hẹn giờ trận vào một danh sách và huỷ khi destroy, hoặc kiểm tra `active` trước khi ghi
- [ ] Thử: đang nghe đoạn văn, bấm Về app, máy im ngay
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: js/world3d.js:1304-1316 (destroy), answer(), finish(), lose()
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
—

## Resolution (2026-12-08)
v1.21.2: hẹn giờ trận đi qua `later()` (huỷ hết trong `destroy`), micro giữ ở `mic` để `stop()`, `speechSynthesis.cancel()` khi rời 3D.
