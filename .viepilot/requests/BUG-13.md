# BUG: Lệch phiên bản ở README.md (1.43.0) và thiếu mục v1.49.0 (10 chủ đề mới) trong CHANGELOG.md / APP_VERSION

## Meta
- **ID**: BUG-13
- **Type**: Bug
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 2

## Summary
- `README.md` dòng 22 vẫn ghi `Bản hiện tại (1.43.0)` trong khi `js/balance.js` đang ở `APP_VERSION = '1.48.0'`.
- Working tree đã hoàn tất 10 chủ đề mới của Giai đoạn 4 (`v1.49.0`, tổng 25 chủ đề / 1.300 mục đạt `validate-deep.mjs` 0 lỗi) nhưng `APP_VERSION`, `sw.js` và `CHANGELOG.md` mới ghi đến `1.48.0`, và 55 tệp thay đổi (`v1.46.0–v1.49.0`) chưa được commit trên nhánh `feat/world3d`.

## Details
- **Tier**: 2
- **Audit date**: 2026-12-09
- **Affected files**: `README.md`, `CHANGELOG.md`, `js/balance.js`, `sw.js`

## Acceptance Criteria
- [ ] Cập nhật phiên bản và mô tả tính năng mới nhất trong `README.md` và `CHANGELOG.md`
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `README.md`, `CHANGELOG.md`, `js/balance.js`, `sw.js`
- Dependencies: —

## Resolution
`README.md`, `CHANGELOG.md`, `js/balance.js` (`1.49.0`) và `sw.js` (`ielts-v67`) đã đồng bộ đủ 25 chủ đề IELTS (1.300 mục) của Giai đoạn 4 vào ngày 2026-12-09.
