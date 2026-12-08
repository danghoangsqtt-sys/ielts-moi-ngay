# ENH: README chưa nói về Thế giới 2D/3D; đoạn Phase 9 trong SPEC quá dài

## Meta
- **ID**: ENH-9
- **Type**: Enhancement
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-08
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 2

## Summary
README dừng ở tính năng v1.14 (nhập kế hoạch tuần), không có mục Thế giới Phiêu lưu 2D/3D, cách điều khiển, chất lượng đồ hoạ, nguồn mô hình CC0. SPEC dòng 160 là một đoạn hơn 600 chữ gộp mọi bản v1.17–v1.21; khó đọc và trùng `docs/design/world3d.md`. Không có CHANGELOG.md (lịch sử nằm trong PLAN).

## Details
- **Tier**: 2
- **Audit date**: 2026-12-08
- **Affected files**: README.md, docs/SPEC.md:160, docs/design/world3d.md

## Acceptance Criteria
- [ ] README có mục Thế giới 2D và 3D (vào từ thẻ Trò chơi, 4 kỹ năng, thưởng/phạt, tắt bóng)
- [ ] SPEC giữ 5–8 gạch đầu dòng ràng buộc, phần chi tiết chuyển sang docs/design/world3d.md
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: README.md, docs/SPEC.md:160, docs/design/world3d.md
- Dependencies: —
- Report: .viepilot/audit-report.md


## Re-detected (vp-audit 2026-12-09)
Vẫn còn ở v1.35.0. README chưa nhắc 4 gói Đọc/Nghe/Viết/Nói (v1.32–1.35); không có CHANGELOG.md.

## Resolution (v1.36.0, 2026-12-09)
Đã sửa ở v1.36.0 (`ielts-v48`). Kiểm thử: `tests/audit-fixes.mjs`. Chi tiết: docs/PLAN.md, CHANGELOG.md.
