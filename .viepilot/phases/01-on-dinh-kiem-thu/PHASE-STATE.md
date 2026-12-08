# Phase 1: Ổn định và kiểm thử - State

## Overview
- **Started**: 2026-12-08
- **Status**: done
- **Progress**: 5/5 tasks (100%)
- **Current Task**: -

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 1.1 | Kiểm thử khói `tests/smoke.mjs` | done | 2026-12-08 | 2026-12-08 | ielts-vp-p1-complete |
| 1.2 | Hàm `migrate()` và `schemaVersion` | done | 2026-12-08 | 2026-12-08 | ielts-vp-p1-complete |
| 1.3 | Thông báo "Có bản mới, tải lại" | done | 2026-12-08 | 2026-12-08 | ielts-vp-p1-complete |
| 1.4 | Gom hằng số cân bằng (`js/balance.js`) | done | 2026-12-08 | 2026-12-08 | ielts-vp-p1-complete |
| 1.5 | Tách `app.js` thành ES modules (`js/*.js`) | done | 2026-12-08 | 2026-12-08 | ielts-vp-p1-complete |

## Blockers
_None_

## Decisions Made (This Phase)
| Decision | Rationale | Task |
|----------|-----------|------|
| `tests/smoke.mjs` chạy trực tiếp Chrome headless qua Node 24 native WebSocket CDP | Không cần `npm install` Playwright, chạy ngay trên máy Windows có sẵn Chrome/Edge | 1.1 |
| `js/migrate.js` kiểm tra `s?.remindTimes` trước khi áp `DEFAULTS` | Bảo toàn đúng giờ nhắc cũ của bản v1.3 (`tests/smoke.mjs` bắt lỗi này ngay lần chạy đầu) | 1.2 |
| Tách 8 ES module DAG không vòng phụ thuộc (`balance`, `utils`, `db`, `migrate`, `speech`, `srs`, `reminders`, `vocab-feed`) | Giữ ES module gốc không bundler, 0 rủi ro vòng phụ thuộc, toàn bộ nằm trong `sw.js` `ASSETS` | 1.4, 1.5 |

## Files Changed

| File | Action | Task |
|------|--------|------|
| `tests/smoke.mjs` | created | 1.1 |
| `js/balance.js` | created | 1.4, 1.5 |
| `js/utils.js` | created | 1.5 |
| `js/db.js` | created | 1.5 |
| `js/migrate.js` | created | 1.2, 1.5 |
| `js/speech.js` | created | 1.5 |
| `js/srs.js` | created | 1.2, 1.5 |
| `js/reminders.js` | created | 1.3, 1.5 |
| `js/vocab-feed.js` | created | 1.5 |
| `app.js` | modified | 1.2–1.5 |
| `sw.js` | modified | 1.3, 1.5 |
| `styles.css` | modified | 1.3 |
| `docs/SPEC.md` | modified | 1.2–1.5 |
| `docs/PLAN.md` | modified | 1.1–1.5 |

## Quality Metrics
- Smoke test (`node tests/smoke.mjs`): PASS (7/7 checks)
- Console errors: 0
- Failed network requests: 0
- Horizontal overflow (390×844): 0

## Notes
- Hoàn thành cùng đợt nâng cấp tối ưu hệ thống kỷ luật (v1.11.0, `ielts-v20`).
