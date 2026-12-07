# BUG: Phần thưởng game và luyện nói không phụ thuộc kết quả, có thể cày vô hạn

## Meta
- **ID**: BUG-5
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
endGame luôn cho +8/+15 vàng và +8/+12 EXP dù đúng 0/10. Thẻ ghi nhớ: bấm "Nhớ rồi" 20 lần trong vài giây là xong, "Chơi lại" lặp vô hạn. Luyện nói: im lặng 30 giây vẫn tính nhiệm vụ và tới 40 EXP. Viết câu nối chủ đề lưu thêm một bản vào `writings` mỗi lần bấm "Kiểm tra". Điều này làm chỉ số không còn phản ánh năng lực thật (SPEC mục 1.3, 3) và vàng mất giá (rủi ro trong PLAN).

## Details
- **Tier**: 3
- **Audit date**: 2026-12-07
- **Affected files**: app.js:532-535, app.js:580-594, app.js:1629, app.js:686

## Acceptance Criteria
- [ ] Thưởng cuối game tỉ lệ theo số câu đúng; 0 đúng thì không thưởng
- [ ] Giảm dần thưởng sau N lượt chơi/ngày (đưa N vào hằng số cân bằng, task 1.4)
- [ ] Luyện nói khi có nhận giọng nói: cần ≥ 25 từ mới tính
- [ ] Thẻ ghi nhớ không cho vàng/EXP hoặc chỉ cho khi có thẻ "Chưa nhớ" được ôn lại
- [ ] Write game chỉ lưu bài khi bấm "Xong"
- [ ] Tăng `VERSION` trong sw.js, cập nhật SPEC/PLAN nếu đổi hành vi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: app.js:532-535, app.js:580-594, app.js:1629, app.js:686
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
Xong 2026-12-07 trên nhánh `fix/du-lieu-thuong` (v1.3.3, `ielts-v10`). Kiểm tra trên trình duyệt: xem TRACKER.
