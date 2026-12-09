# Phase 9: Từ Vựng Màn Hình Khóa & Thông Báo Thông Minh - State

## Overview
- **Started**: 2026-12-09
- **Status**: done
- **Progress**: 3/3 tasks (100%)
- **Current Task**: -

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 9.1 | Tạo biểu tượng thanh trạng thái trong suốt (`icons/badge-96.png`) | done | 2026-12-09 | 2026-12-09 | ielts-vp-p9-complete |
| 9.2 | Nâng cấp `sw.js` hiển thị Thẻ Từ Vựng & Nhiệm vụ kèm nút màn hình khóa | done | 2026-12-09 | 2026-12-09 | ielts-vp-p9-complete |
| 9.3 | Nút Ghim màn hình khóa, nhịp `periodicSync` 3 giờ, SW & kiểm thử | done | 2026-12-09 | 2026-12-09 | ielts-vp-p9-complete |

## Blockers
- Chờ xác nhận của người học trước khi gộp & đẩy lên `main` (Vercel tự triển khai).

## Decisions Made (This Phase)
| Decision | Rationale | Task |
|----------|-----------|------|
| Biểu tượng `badge-96.png` hình Cuốn sách mở + chữ `I` (trắng trên nền trong suốt) | Đúng chuẩn monochrome status bar Android, không bị ô vuông trắng | 9.1 |
| Chặng 1 làm 100% Local trước (Chặng 2 Web Push tách sang Phase 10) | Dùng được ngay trên điện thoại không cần cấu hình VAPID/Cron | 9.2, 9.3 |
| Xen kẽ thông minh: 3 mốc Sáng/Chiều/Tối nhắc nhiệm vụ + thẻ từ vựng có nút `🔄 Từ khác` / `✅ Đã nhớ` | Phục vụ kỷ luật 3 phiên/ngày và ôn từ thụ động ngay màn hình khóa | 9.2, 9.3 |

## Files Changed

| File | Action | Task |
|------|--------|------|
| `tools/gen-badge-icon.py` | created | 9.1 |
| `icons/badge-96.png` | created | 9.1 |
| `sw.js` | modified | 9.2, 9.3 |
| `js/reminders.js` | modified | 9.3 |
| `app.js` | modified | 9.3 |
| `js/balance.js` | modified | 9.3 |
| `CHANGELOG.md` | modified | 9.3 |
| `README.md` | modified | 9.3 |

## Quality Metrics
- `icons/badge-96.png`: 96×96 RGBA (465 B, transparent=6858/9216, white=2240/9216) — PASS
- `tests/smoke.mjs` (390×844): PASS (11/11 checks)
- Console errors: 0
- Failed network requests: 0
- Horizontal overflow: 0

## Notes
- Đã commit & đẩy trên nhánh `feat/world3d` với tag `ielts-vp-p9-complete`; chờ người học xác nhận để đẩy `main`.
