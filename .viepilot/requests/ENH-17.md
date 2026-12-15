# ENH: Số người online và lượt truy cập đang cộng số giả

## Meta
- **ID**: ENH-17
- **Type**: Enhancement
- **Status**: done (v3.2.1 · chọn theo SPEC "Trung thực": chỉ hiện số thật; ghi vào SPEC mục 3)
- **Priority**: medium
- **Created**: 2026-12-13
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
api/pulse.js trả online = số ngẫu nhiên 3-7 + số thật - 1, visits = 241 + tăng đều theo thời gian + số thật. Trái với ràng buộc 'Trung thực' trong SPEC. Cần người học quyết định giữ hay bỏ.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-13
- **Affected files**: api/pulse.js, js/pulse.js

## Acceptance Criteria
- [ ] Quyết định được ghi vào SPEC; nếu bỏ thì chỉ hiện số đo thật
