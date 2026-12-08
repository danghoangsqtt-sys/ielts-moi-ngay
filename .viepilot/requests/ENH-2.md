# ENH: Thuật toán ôn tập: tính thời gian quá hạn, rải ngày ôn, chọn từ cho game

## Meta
- **ID**: ENH-2
- **Type**: Enhancement
- **Status**: wontfix
- **Priority**: medium
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Thang 1-3-7-14-30-60-120-240 cố định: nhớ được thẻ quá hạn 20 ngày vẫn chỉ lên 1 bậc; không có độ lệch ngẫu nhiên nên thẻ nhập cùng ngày dồn đến hạn cùng ngày (ngày 15 thẻ, ngày 0 thẻ). Game và khởi động lấy cả thẻ chưa học. Ôn không có giới hạn số thẻ đến hạn mỗi ngày sau khi nghỉ dài.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:64-87, app.js:103-107, app.js:501

## Acceptance Criteria
- [ ] Được/Dễ trên thẻ quá hạn ≥ 2× khoảng cách: lên thêm 1 bậc
- [ ] Khoảng ≥ 7 ngày cộng lệch ±10% (cố định theo id thẻ)
- [ ] Game dùng thẻ đã học khi có ≥ 4 thẻ
- [ ] Tuỳ chọn giới hạn số thẻ ôn/ngày, phần dư dời sang hôm sau
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:64-87, app.js:103-107, app.js:501
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
—

## Resolution (đánh giá lại 2026-12-09)
Bỏ. Thang ôn hiện tại đủ dùng; v1.36 đã sửa phần hạ bậc oan (BUG-4) và kỷ luật học tập đã có kiểm tra trí nhớ sau khi nghỉ.
