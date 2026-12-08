# ENH: Hiệu năng: đọc toàn bộ thẻ nhiều lần mỗi thao tác

## Meta
- **ID**: ENH-1
- **Type**: Enhancement
- **Status**: wontfix
- **Priority**: medium
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Mỗi lượt chấm thẻ: `bump` → `checkQuests` gọi `all(cards)` + `all(texts)`. Mỗi lần mở Hôm nay: `queueInfo` 2 lần, `warmupHTML`, `nextStep`, `updateBadge` → 5–6 lần `getAll(cards)`. `highlight()` tạo 1 regex cho mỗi thẻ ở mỗi đoạn văn và chạy lại mỗi lần chọn đáp án. Kho bài dựng toàn bộ thẻ thành `<details>` và dựng lại khi gõ tìm. Với 2.000–3.000 thẻ sau 1 năm, mỗi thao tác sẽ chậm rõ trên điện thoại.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:109-119, app.js:247-258, app.js:857-867, app.js:1181-1204, app.js:1672-1706

## Acceptance Criteria
- [ ] Cache `cards`/`texts` trong bộ nhớ, ghi xuyên (write-through), làm mới khi import/restore
- [ ] checkQuests nhận ctx từ cache
- [ ] highlight dựng 1 regex gộp cho cả bài, nhớ kết quả theo text id
- [ ] Kho bài hiện 100 mục đầu + "Xem thêm"
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:109-119, app.js:247-258, app.js:857-867, app.js:1181-1204, app.js:1672-1706
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
—

## Resolution (đánh giá lại 2026-12-09)
Bỏ. Dữ liệu ở máy, chưa thấy chậm trong dùng thật và 8 bộ test (390×844). Chỉ làm lại nếu người học báo app giật.
