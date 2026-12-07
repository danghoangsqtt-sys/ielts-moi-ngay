# ENH: Giao diện và trợ năng trên điện thoại

## Meta
- **ID**: ENH-3
- **Type**: Enhancement
- **Status**: new
- **Priority**: low
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Ô dán JSON dùng chữ 0.82rem (13px) nên iOS Safari tự phóng to khi chạm. Nhiều hàng bấm được (`.link-row`, `.qrow`, callout `data-sub`, `[data-next]`) là div không có role/tabindex. Không có `:focus-visible` cho nút và chưa tôn trọng `prefers-reduced-motion` (rung, popin, level up). Inline style dày đặc trong template khó chỉnh giao diện. manifest gộp "any maskable" cho cùng một icon.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: styles.css:105-107, app.js (template), manifest.webmanifest

## Acceptance Criteria
- [ ] Ô nhập/textarea tối thiểu 16px trên điện thoại
- [ ] Hàng bấm được là `<button>` hoặc có role="button" + tabindex
- [ ] Thêm :focus-visible và @media (prefers-reduced-motion)
- [ ] Chuyển inline style lặp lại thành lớp CSS
- [ ] Tách icon any và maskable
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: styles.css:105-107, app.js (template), manifest.webmanifest
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
—
