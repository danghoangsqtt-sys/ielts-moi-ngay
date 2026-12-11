# Phase 18: Nâng Cấp Toàn Diện Trang Cài Đặt (Hub Menu · Hình Nền Từ Vựng · Pomodoro Lofi) - State

## Overview
- **Started**: 2026-12-11
- **Completed**: 2026-12-11
- **Status**: done
- **Progress**: 4/4 tasks (100%)
- **Current Task**: -

## Task Status

| # | Task | Status | Started | Completed | Git Tag |
|---|------|--------|---------|-----------|---------|
| 18.1 | Tái cấu trúc Hub Cài đặt 6 nhóm + Hồ sơ & Cài đặt học tập nâng cao | done | 2026-12-11 | 2026-12-11 | ielts-vp-p18-complete |
| 18.2 | Studio Hình nền Từ vựng 6 bước + Font viết tay tiếng Việt offline + Tạo nhanh 1 chạm | done | 2026-12-11 | 2026-12-11 | ielts-vp-p18-complete |
| 18.3 | Đồng hồ Pomodoro Lofi dọc `9:16` (Nhân vật chính + Shiba & Web Audio offline) | done | 2026-12-11 | 2026-12-11 | ielts-vp-p18-complete |
| 18.4 | Đồng bộ Service Worker, Nhắc `07:00`, Tài liệu & Kiểm thử toàn diện `390×844` | done | 2026-12-11 | 2026-12-11 | ielts-vp-p18-complete |

## Blockers
- Chờ người học gửi file `.mp4` gốc (hoặc thả vào `img/pomodoro/study-loop.mp4`) nếu muốn thay thế ảnh poster tĩnh bằng video lặp mặc định; hiện app đã nhúng sẵn ảnh nhân vật + Shiba (`study-poster.webp`, 37.9 KB) kèm nút `🎬` chọn trực tiếp video/GIF từ máy.
- Chờ xác nhận của người học trước khi gộp/đẩy lên `main` (Vercel tự triển khai).

## Files Changed

| File | Action | Task |
|------|--------|------|
| `js/balance.js` | modified | 18.1, 18.4 |
| `js/srs.js` | modified | 18.1 |
| `js/speech.js` | modified | 18.1 |
| `js/utils.js` | modified | 18.1 |
| `app.js` | modified | 18.1, 18.2, 18.3 |
| `styles.css` | modified | 18.1, 18.2, 18.3 |
| `assets/fonts/patrick-hand-vietnamese.woff2` | created | 18.2 |
| `assets/fonts/patrick-hand-latin.woff2` | created | 18.2 |
| `assets/LICENSES.md` | modified | 18.2 |
| `js/wallpaper.js` | created | 18.2 |
| `img/pomodoro/study-poster.webp` | created | 18.3 |
| `js/pomo-audio.js` | created | 18.3 |
| `js/pomodoro.js` | created | 18.3 |
| `sw.js` | modified | 18.4 |
| `docs/SPEC.md` | modified | 18.4 |
| `CHANGELOG.md` | modified | 18.4 |
| `tests/settings-hub.mjs` | created | 18.4 |
| `tests/smoke.mjs` | modified | 18.4 |

## Quality Metrics
- `node --check` (9 files): PASS (0 errors)
- `tests/settings-hub.mjs` (`390×844`): PASS (`5/5 checks`, PNG `1080×2337`, `posterOk=true`, 0 console errors, 0 failed net, 0 overflow, 0 illegal EXP/gold)
- `tests/smoke.mjs` (`390×844`): PASS (`11/11 checks`, 0 console errors, 0 failed requests, 0 overflow)
