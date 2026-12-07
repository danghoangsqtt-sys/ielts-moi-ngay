# BUG: Lệch phiên bản trong tài liệu và giao diện

## Meta
- **ID**: BUG-7
- **Type**: Bug
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 2

## Summary
Cài đặt hiện "IELTS Mỗi Ngày · bản 1.1" trong khi app là v1.3.1. TRACKER.md ghi `ielts-v6`, sw.js và SPEC là `ielts-v7`. README chỉ mô tả bản 1.0 và 1.2, chưa có 1.3 (vàng, nhiệm vụ, kiểm tra đầu vào, ải Band). Dự án chưa là kho git nên quy trình nhánh `feat/*` trong PLAN và bước "đẩy lên main" trong CLAUDE.md chưa áp dụng được.

## Details
- **Tier**: 2
- **Audit date**: 2026-12-07
- **Affected files**: app.js:1754, .viepilot/TRACKER.md, README.md

## Acceptance Criteria
- [ ] Một hằng `APP_VERSION` hiển thị trong Cài đặt
- [ ] TRACKER ghi ielts-v7
- [ ] README thêm mục bản 1.3
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:1754, .viepilot/TRACKER.md, README.md
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
Xong 2026-12-07 trên nhánh `chore/enh-4-git-sync`.
