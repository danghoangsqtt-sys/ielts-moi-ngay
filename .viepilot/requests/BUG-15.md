# BUG: PWA trên máy tính bảng bị khóa dọc (`orientation: "portrait"`), không xoay ngang được

## Meta
- **ID**: BUG-15
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-11
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Tệp `manifest.webmanifest` dòng 9 đang đặt `"orientation": "portrait"`. Khi người học cài đặt PWA lên máy tính bảng Android (ví dụ Galaxy Tab gắn bàn phím ngang), hệ điều hành ép ứng dụng khóa ở hướng dọc (xoay lệch 90° so với màn hình ngang), khiến toàn bộ CSS `@media (min-width:840px) and (orientation:landscape)` trong `styles.css` không bao giờ kích hoạt được trên bản cài đặt PWA.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-11
- **Affected files**: `manifest.webmanifest`, `sw.js`, `js/balance.js`

## Acceptance Criteria
- [ ] Đổi `"orientation": "portrait"` trong `manifest.webmanifest` thành `"orientation": "any"` (hoặc bỏ khóa hướng)
- [ ] Tăng đồng bộ `APP_VERSION` (`js/balance.js`) và `VERSION` (`sw.js`) để kích hoạt cập nhật PWA
- [ ] Kiểm thử trên viewport tablet ngang (`1180×820` / `1280×800`) và điện thoại dọc (`390×844`) đạt 0 lỗi console, 0 tràn ngang
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `manifest.webmanifest`, `styles.css`, `sw.js`, `js/balance.js`
- Dependencies: —
