# Phase 2: Nội dung kiểm tra - State

## Overview
- **Started**: 2026-12-08
- **Status**: done
- **Progress**: 4/4 tasks (100%)
- **Current Task**: -

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 2.1 | Mở rộng bộ đề x3 | done | 2026-12-08 | 2026-12-08 | ielts-vp-p2-complete |
| 2.2 | Dạng câu IELTS mới | done | 2026-12-08 | 2026-12-08 | ielts-vp-p2-complete |
| 2.3 | Không lặp câu đúng trong 14 ngày | done | 2026-12-08 | 2026-12-08 | ielts-vp-p2-complete |
| 2.4 | Quy ước bank theo bài | done | 2026-12-08 | 2026-12-08 | ielts-vp-p2-complete |

## Blockers
_None_

## Decisions Made (This Phase)
| Decision | Rationale | Task |
|----------|-----------|------|
| Mở rộng `data/tests.json` bằng đề tự soạn hoàn toàn (18 vocab, 18 grammar, 3 reading, 3 listening mỗi cấp 1–5) | Đảm bảo không bản quyền và đủ bộ đề cho ải/thử thách thăng bậc | 2.1 |
| Chấm điền từ `fillMatch()` bỏ hoa thường, dấu câu, khoảng trắng thừa và mạo từ đầu (`a/an/the`) | Khớp chuẩn chấm IELTS thực tế và giảm báo sai oan | 2.2 |
| Nâng `SCHEMA_VERSION` lên `2` với migration thêm `meta.seenCorrect`; ghi câu đúng (và bài đọc/nghe đúng trọn vẹn), không ghi câu sai | Đảm bảo câu sai vẫn quay lại ôn còn câu đúng nghỉ 14 ngày | 2.3 |

## Files Changed

| File | Action | Task |
|------|--------|------|
| `data/tests.json` | modified | 2.1, 2.2 |
| `js/balance.js` | modified | 2.2, 2.3 |
| `js/migrate.js` | modified | 2.3 |
| `app.js` | modified | 2.2, 2.3 |
| `data/sample-lesson.json` | modified | 2.4 |
| `README.md` | modified | 2.4 |
| `docs/SPEC.md` | modified | 2.1–2.4 |
| `docs/PLAN.md` | modified | 2.1–2.4 |
| `sw.js` | modified | 2.1–2.4 |
| `tests/smoke.mjs` | modified | 2.1–2.4 |

## Quality Metrics
- Smoke test (`node tests/smoke.mjs`): PASS (8/8 checks, `seenCorrect=7`, `sawFill=true`)
- Console errors: 0
- Failed network requests: 0
- Horizontal overflow (390×844): 0

## Notes
- Hoàn thành trên nhánh `feat/vocab-bank` (`v1.12.0`, `ielts-v21`). Chờ người học duyệt trước khi đẩy `main`.
