# BUG: Điện thoại giữ mãi mô hình 3D cũ vì kho `ielts-assets-v1` không bao giờ đổi

## Meta
- **ID**: BUG-9
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-08
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Service worker trả mọi tệp dưới `/assets/` từ kho `ASSET_CACHE = 'ielts-assets-v1'` nếu đã có, không tải lại. `assets/w3d/world.glb` đã đổi ở v1.21.0 (màu đậm hơn) nhưng tên kho vẫn là v1, nên máy đã mở Thế giới 3D từ v1.18–v1.20 sẽ giữ bản cũ mãi. Nếu sau này đổi tên nút trong tệp .glb, game sẽ hỏng trên các máy đó. Ngoài ra 14 tệp .glb (~7,7 MB) vừa nằm trong `ASSETS` của kho theo `VERSION`, vừa ở kho hình: mỗi lần tăng `VERSION`, bước cài đặt lại tải cả 7,7 MB (có thể chỉ là 304 nếu máy chủ trả ETag, nhưng vẫn là 14 lượt hỏi mạng).

## Details
- **Tier**: 3
- **Audit date**: 2026-12-08
- **Affected files**: sw.js:4-12,33-37; js/balance.js:42

## Acceptance Criteria
- [ ] Đổi tên kho hình khi tệp trong `assets/` đổi (ví dụ `ielts-assets-v2`), cập nhật cả sw.js và js/balance.js
- [ ] Ghi quy tắc vào CLAUDE.md: sửa tệp trong assets/ thì tăng ASSET_CACHE
- [ ] Bỏ các tệp `assets/w3d/*.glb` khỏi `ASSETS` theo VERSION (tải lần đầu khi mở 3D rồi giữ ở kho hình), hoặc tách kho riêng `ielts-w3d-vN`
- [ ] Thử: cài bản cũ, nâng cấp, kiểm tra world.glb mới được dùng
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: sw.js:4-12,33-37; js/balance.js:42
- Dependencies: —
- Report: .viepilot/audit-report.md

## Resolution
—

## Resolution (2026-12-08)
v1.21.2: `ASSET_CACHE` → `ielts-assets-v2` (sw.js, js/balance.js); mô hình chuyển sang danh sách `MODELS`, lưu vào kho hình lúc cài nếu chưa có.
