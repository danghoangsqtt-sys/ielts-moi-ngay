# BUG: Khôi phục sao lưu xoá sạch dữ liệu trước khi ghi, file hỏng là mất hết

## Meta
- **ID**: BUG-3
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
`restoreBackup` gọi `clearStore` cho 3 kho rồi mới `putMany` bằng các transaction riêng, không kiểm tra cấu trúc file. Một bản ghi thiếu `id` làm `put` ném lỗi sau khi dữ liệu cũ đã bị xoá. Nút "Khôi phục" và ô "Nhập" dùng chung `doImport` nên dán nhầm file cũng đi vào nhánh này.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:187-192, app.js:1756-1763

## Acceptance Criteria
- [ ] Kiểm tra `cards/texts/meta` là mảng và mọi phần tử có `id` trước khi xoá
- [ ] Xoá và ghi trong một transaction trên `[cards, texts, meta]` để lỗi thì rollback
- [ ] Tự xuất bản sao lưu hiện tại trước khi khôi phục
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:187-192, app.js:1756-1763
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
Xong 2026-12-07 trên nhánh `fix/du-lieu-thuong` (v1.3.3, `ielts-v10`). Kiểm tra trên trình duyệt: xem TRACKER.
