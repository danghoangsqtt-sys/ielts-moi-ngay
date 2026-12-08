# Phase 4: Vòng lặp với Claude - State

## Overview
- **Started**: 2026-12-08
- **Completed**: 2026-12-08
- **Status**: done
- **Progress**: 2/2 tasks (100%)
- **Current Task**: Hoàn thành

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 4.1 | Nhập kế hoạch tuần | done | 2026-12-08 | 2026-12-08 | `ielts-vp-p4-complete` |
| 4.2 | Lịch sử báo cáo và biểu đồ Band ước tính | done | 2026-12-08 | 2026-12-08 | `ielts-vp-p4-complete` |

## Blockers
_None_

## Decisions Made (This Phase)
| Decision | Rationale | Task |
|----------|-----------|------|
| Tách logic kiểm tra/ánh xạ kế hoạch tuần vào `js/weekplan.js` | Giữ `app.js` gọn, không lặp logic xác thực JSON và tính ngày hết tuần | 4.1 |
| Giới hạn phần thưởng nhiệm vụ tuần theo bảng `WEEKLY_REWARD` (`de`/`vua`/`kho`/`tt`) | Không cho JSON đặt số EXP/vàng tuỳ ý; nhiệm vụ chỉ tự tick từ nhật ký học thật | 4.1 |
| Vẽ biểu đồ Band ước tính SVG nét mảnh kiểu Notion trong `js/chart.js` | Không thêm thư viện ngoài, tái dùng phong cách SVG gọn nhẹ từ Phase 3 | 4.2 |

## Files Changed

| File | Action | Task |
|------|--------|------|
| `js/balance.js` | Modify (`APP_VERSION = 1.14.0`, `SCHEMA_VERSION = 4`, `WEEKLY_REWARD`, `WEEKLY_METRICS`) | 4.1 |
| `js/migrate.js` | Modify (migration v4: `meta.reports`, `meta.weekPlan`) | 4.1, 4.2 |
| `js/weekplan.js` | Create | 4.1 |
| `data/sample-weekplan.json` | Create | 4.1 |
| `js/chart.js` | Modify (`bandChartSVG`) | 4.2 |
| `app.js` | Modify (`activeWeekPlan`, `focusSkills`, `activeWeekly`, `viewRoad`, `viewMore`, `shareReport`, `saveReportSnapshot`) | 4.1, 4.2 |
| `styles.css` | Modify (`.bandchart`, `.bskills`, `.bdelta`, `.wpcard`) | 4.2 |
| `sw.js` | Modify (`ielts-v23`, thêm `js/weekplan.js` và `data/sample-weekplan.json` vào `ASSETS`) | 4.1, 4.2 |
| `tests/smoke.mjs` | Modify (10/10 checks bao gồm Phase 4) | 4.1, 4.2 |
| `docs/SPEC.md`, `docs/PLAN.md`, `README.md` | Modify | 4.1, 4.2 |

## Quality Metrics
- Smoke test: **10/10 PASS** (390×844, 0 console errors, 0 failed network requests, 0 horizontal overflow)
- SW `ASSETS`: 35/35 tệp tồn tại trên đĩa
- Linting errors: 0 (`node --check` đạt trên toàn bộ JS)
