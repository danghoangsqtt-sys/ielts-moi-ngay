# BUG: Service worker đếm sai số thẻ và sẽ hỏng khi nâng phiên bản IndexedDB

## Meta
- **ID**: BUG-6
- **Type**: Bug
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
`countDue` trong sw.js đếm mọi thẻ chưa học, không giới hạn `newPerDay`, nên thông báo nền báo "Có 300 thẻ" trong khi app chỉ cho 15 thẻ mới. sw.js mở `ielts-app` phiên bản 1 cứng: khi task 1.2 nâng lên v2, lệnh mở bản 1 sẽ lỗi VersionError và luôn trả 0.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: sw.js:23-35, app.js:109-117

## Acceptance Criteria
- [ ] countDue dùng cùng công thức với queueInfo (đọc settings + newToday)
- [ ] sw.js mở IndexedDB không kèm số phiên bản
- [ ] Gom công thức đếm vào một hàm dùng chung khi tách module (task 1.5)
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: sw.js:23-35, app.js:109-117
- Dependencies: —
- Report: .viepilot/audit-report.md


## Re-detected (vp-audit 2026-12-09)
Vẫn còn ở v1.35.0. sw.js:53 vẫn mở ielts-app phiên bản 1 cứng.

## Resolution (v1.36.0, 2026-12-09)
Đã sửa ở v1.36.0 (`ielts-v48`). Kiểm thử: `tests/audit-fixes.mjs`. Chi tiết: docs/PLAN.md, CHANGELOG.md.
