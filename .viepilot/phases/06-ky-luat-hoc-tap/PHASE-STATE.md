# Phase 6: Kỷ luật học tập & Kiểm tra trí nhớ - State

## Overview
- **Started**: 2026-12-08
- **Status**: done
- **Progress**: 4/4 tasks (100%)
- **Current Task**: -

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 6.1 | 3 phiên học/ngày & nhắc học 3 khung giờ | done | 2026-12-08 | 2026-12-08 | ielts-vp-p6-complete |
| 6.2 | Suy giảm EXP/vàng/7 chỉ số & tụt bậc | done | 2026-12-08 | 2026-12-08 | ielts-vp-p6-complete |
| 6.3 | Bài kiểm tra trí nhớ bắt buộc khi bỏ ngày | done | 2026-12-08 | 2026-12-08 | ielts-vp-p6-complete |
| 6.4 | Báo cáo Claude, tài liệu, nâng phiên bản & kiểm thử 390×844 | done | 2026-12-08 | 2026-12-08 | ielts-vp-p6-complete |

## Blockers
- Chờ xác nhận của người học trước khi đẩy lên `main` (Vercel tự triển khai).

## Decisions Made (This Phase)
| Decision | Rationale | Task |
|----------|-----------|------|
| 3 khung giờ cố định (Sáng <12h, Chiều 12–18h, Tối ≥18h) | Người học chọn trong `/vp-evolve` | 6.1 |
| Mức phạt Nghiêm vừa (-15 EXP/-20 vàng mỗi phiên thiếu; bỏ 1 ngày -30 EXP/-5 chỉ số/-60 vàng; trượt test -15% chỉ số/-50 vàng/-40 EXP) | Người học chọn trong `/vp-evolve` | 6.2, 6.3 |
| Bỏ liên tiếp từ ngày 2 trừ mạnh 7 chỉ số (-8 ngày 2, -10 từ ngày 3+); tụt 1 bậc khi chỉ số trung bình về 0 | Người học chọn trong `/vp-evolve` | 6.2 |
| Bùa giữ chuỗi (`freeze`) miễn phạt vắng mặt và không bắt làm bài kiểm tra trí nhớ | Người học chọn trong `/vp-evolve` | 6.2, 6.3 |
| Khởi tạo `lastChecked = hôm qua` vào ngày đầu `enabledFrom = hôm nay` | Không phạt hồi tố ngày cũ nhưng vẫn đối chiếu đúng ngày đầu vào sáng hôm sau | 6.2 |

## Files Changed

| File | Action | Task |
|------|--------|------|
| `app.js` | modified | 6.1, 6.2, 6.3, 6.4 |
| `styles.css` | modified | 6.1, 6.2, 6.3 |
| `sw.js` | modified | 6.4 |
| `docs/SPEC.md` | modified | 6.4 |
| `docs/RANK.md` | modified | 6.4 |
| `docs/PLAN.md` | modified | 6.4 |

## Quality Metrics
- Mobile 390×844 QA: PASS (6/6 kịch bản)
- Console errors: 0
- Failed network requests: 0
- Horizontal overflow: 0

## Notes
- Đã commit trên nhánh `feat/vocab-bank`; chờ người học duyệt trước khi đẩy lên `main`.
