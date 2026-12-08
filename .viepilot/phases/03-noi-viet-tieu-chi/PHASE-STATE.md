# Phase 3: Nói và Viết có tiêu chí - State

## Overview
- **Started**: 2026-12-08
- **Status**: done
- **Progress**: 3/3 tasks (100%)
- **Current Task**: -

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 3.1 | Writing Task 1/2 có bảng tự chấm | done | 2026-12-08 | 2026-12-08 | ielts-vp-p3-complete |
| 3.2 | Speaking Part 1/2/3 có giờ và ghi âm | done | 2026-12-08 | 2026-12-08 | ielts-vp-p3-complete |
| 3.3 | Báo cáo kèm bài viết gần nhất | done | 2026-12-08 | 2026-12-08 | ielts-vp-p3-complete |

## Blockers
_None_

## Decisions Made (This Phase)
| Decision | Rationale | Task |
|----------|-----------|------|
| Biểu đồ Writing Task 1 dựng bằng inline SVG thuần (`js/chart.js`) từ dữ liệu JSON (`data/writing.json`) | Không thư viện ngoài, 0 KB ảnh bản quyền, nét căng trên màn 390×844 | 3.1 |
| Bảng tự chấm 12 câu Có/Không cho 4 tiêu chí TR/CC/LR/GRA ghi rõ "ước tính"; khoá nút Nộp và không cộng EXP khi chưa đủ 150/250 từ | Trung thực theo SPEC mục 3 & 4.5 | 3.1 |
| Speaking Part 2 dùng đồng hồ đếm ngược 1 phút chuẩn bị + 2 phút nói có âm báo Web Audio (`beep()`) + MediaRecorder lưu cục bộ trong `meta.speakings` kèm nút xoá | Chạy được trên cả Android & iPhone, không gửi âm thanh ra ngoài | 3.2 |
| `reportText()` tự đính kèm bài viết gần nhất (giới hạn 2.200 ký tự) + đề + điểm tự chấm ước tính | Độ dài gọn vừa dán ngay vào Claude để chấm theo 4 tiêu chí | 3.3 |

## Files Changed

| File | Action | Task |
|------|--------|------|
| `data/writing.json` | created | 3.1 |
| `data/speaking.json` | created | 3.2 |
| `js/chart.js` | created | 3.1 |
| `js/balance.js` | modified | 3.1 |
| `js/migrate.js` | modified | 3.1, 3.2 |
| `js/speech.js` | modified | 3.2 |
| `app.js` | modified | 3.1, 3.2, 3.3 |
| `styles.css` | modified | 3.1 |
| `sw.js` | modified | 3.1–3.3 |
| `docs/SPEC.md` | modified | 3.1–3.3 |
| `docs/PLAN.md` | modified | 3.1–3.3 |
| `tests/smoke.mjs` | modified | 3.1–3.3 |

## Quality Metrics
- Smoke test (`node tests/smoke.mjs`): PASS (9/9 checks, `writingSaved=true`, `prepTimer=0:59`)
- Console errors: 0
- Failed network requests: 0
- Horizontal overflow (390×844): 0

## Notes
- Hoàn thành trên nhánh `feat/vocab-bank` (`v1.13.0`, `ielts-v22`). Chờ người học duyệt trước khi đẩy `main`.
