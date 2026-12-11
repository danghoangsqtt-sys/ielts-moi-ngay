# Phase 18: Nâng Cấp Toàn Diện Trang Cài Đặt — Hub Menu Gọn, Studio Hình Nền Từ Vựng (6 Bước) & Đồng Hồ Pomodoro Lofi Dọc (`v1.64.0`)

## Goal
Tái cấu trúc trang **Cài đặt** (`viewMore`) thành **Hub Menu theo nhóm gọn kiểu Notion** dễ tìm và dễ mở rộng, đồng thời bổ sung trọn bộ 3 năng lực học tập cá nhân hóa chạy 100% offline:
1. **Hồ sơ & Cài đặt học tập nâng cao** (`profileName`, `studyGoal`, `maxReviewPerDay`, `newCardExercise`, 4 nút chọn nhanh tốc độ đọc, công tắc Âm thanh hiệu ứng & Rung).
2. **Studio Hình nền Từ vựng (6 bước + Tạo nhanh 1 chạm)** dùng HTML5 Canvas 2D + font viết tay tiếng Việt SIL OFL cục bộ + mặc định hiện IPA + nhắc đổi `07:00` mở deep-link `?tab=more&wallpaper=quick`.
3. **Đồng hồ Pomodoro Lofi toàn màn hình dọc (`9:16`)** với minh họa hoạt ảnh nhẹ (`< 400 KB`) của nhân vật chính hoodie xám cài bút chì + chú Shiba ngồi học, lớp hiệu ứng thời tiết 60fps bằng Canvas (`Tắt / Mưa / Tuyết / Lá rơi / Đom đóm`), nhạc nền **Web Audio API 0 KB offline** + chọn MP3 cá nhân, và thẻ mini góc xem Mục tiêu hoặc lật nhanh từ yếu lúc nghỉ.

## Nguồn
- `docs/brainstorm/session-2026-12-11-settings-hub-upgrade.md` (Scope Locked — phiên tổng hợp)
- `docs/brainstorm/session-2026-12-11-vocab-wallpaper.md` (chi tiết 6 bước Hình nền từ vựng)
- `docs/SPEC.md` & `CLAUDE.md`

## Architecture Compatibility
- **100% PWA tĩnh, ES Module thuần, không build, không framework**: thêm 3 module độc lập (`js/wallpaper.js`, `js/pomodoro.js`, `js/pomo-audio.js`), nạp lười hoặc đăng ký gọn trong `sw.js` `ASSETS`.
- **Không đổi `SCHEMA_VERSION` (giữ `v7`)**: mọi trạng thái mới lưu trong kho `meta` (`settings` bổ sung trường có mặc định; `wallpaperCfg`; `wallpaperBg`; `pomodoro`), không xoá hay ảnh hưởng dữ liệu IndexedDB hiện có.
- **Tài sản cục bộ nhẹ (`ASSET_CACHE` `ielts-assets-v5`)**:
  - `assets/fonts/patrick-hand-vi.woff2` (~25–35 KB, SIL OFL, ghi nguồn ở `js/about.js`).
  - `img/pomodoro/study-loop.mp4` + `img/pomodoro/study-poster.webp` (video nền dọc 9:16 do người học tự tạo — nhân vật hoodie xám cài bút chì + chú Shiba ngủ cạnh bàn học, nén gọn không tiếng `-an` + poster WebP).
- **Trung thực & Kỷ luật (`CLAUDE.md`)**:
  - Không hứa tự ghi đè Lockscreen Wallpaper ngầm trên PWA; dùng Tải ảnh / Chia sẻ (`Web Share`) + nút **⚡ Tạo nhanh 1 chạm** + nhắc `07:00`.
  - **Không cộng EXP, vàng hay chỉ số** khi tạo hình nền hoặc chạy Pomodoro (chỉ ghi thống kê phiên & phút tập trung).

## Scope (4 Tasks)
| Task | Tên | Độ phức tạp | Deliverables chính |
|---|---|---|---|
| **18.1** | Tái cấu trúc Hub Cài đặt 6 nhóm + Hồ sơ & Cài đặt học tập nâng cao | M | `js/balance.js`, `js/srs.js`, `js/speech.js`, `js/utils.js`, `app.js`, `styles.css` |
| **18.2** | Studio Hình nền Từ vựng 6 bước + Font viết tay tiếng Việt offline + Tạo nhanh 1 chạm | L | `assets/fonts/patrick-hand-vi.woff2`, `js/wallpaper.js`, `app.js`, `styles.css`, `js/about.js` |
| **18.3** | Đồng hồ Pomodoro Lofi dọc `9:16` (Nhân vật chính + Shiba & Web Audio offline) | L | `img/pomodoro/study-scene.webp`, `js/pomo-audio.js`, `js/pomodoro.js`, `app.js`, `styles.css` |
| **18.4** | Đồng bộ Service Worker, Nhắc `07:00`, Tài liệu & Kiểm thử toàn diện `390×844` | M | `sw.js`, `js/balance.js`, `docs/SPEC.md`, `CHANGELOG.md`, `tests/settings-hub.mjs`, `tests/smoke.mjs` |

## Verification Criteria
- [ ] Trang Cài đặt hiển thị Hub gọn kiểu Notion (Hồ sơ + 2 thẻ nổi bật Hình nền & Pomodoro + 5 nhóm menu); bấm vào từng nhóm mở đúng trang con và nút quay lại `#backBtn` trả về Hub; toàn bộ tính năng cũ (nhập bài, kỷ luật, nhắc học, giọng đọc, sao lưu, gói hình, hướng dẫn) hoạt động bình thường.
- [ ] `maxReviewPerDay`, `newCardExercise`, 4 nút tốc độ đọc, công tắc `sfx` & `haptic` lưu bền vững vào `meta.settings` và có tác dụng thực tế.
- [ ] Wizard Hình nền 6 bước chạy mượt, xem trước khung `9:41`, xuất được PNG sắc nét đủ 4 phong cách (có dấu tiếng Việt chuẩn từ font offline), mặc định có IPA, lưu cấu hình cho nút **⚡ Tạo nhanh 1 chạm** và hỗ trợ deep-link `?tab=more&wallpaper=quick`.
- [ ] Đồng hồ Pomodoro mở toàn màn hình dọc với minh họa hoạt ảnh nhân vật chính + Shiba (`< 400 KB`), chỉnh giờ `-5/+1/+5/+10` + preset, 5 hiệu ứng thời tiết 60fps, Web Audio Lofi/Mưa/Lửa/Tiếng ồn nâu hoạt động offline + nạp MP3 cá nhân, thẻ mini Mục tiêu / Từ yếu, lưu thống kê `meta.pomodoro` và giải phóng sạch AudioContext/Canvas/WakeLock khi đóng.
- [ ] `APP_VERSION = '1.64.0'`, `sw.js` `VERSION = 'ielts-v95'`, `ASSET_CACHE = 'ielts-assets-v5'`, đủ mọi file mới trong `ASSETS`.
- [ ] `node --check`, `node tests/settings-hub.mjs` và `node tests/smoke.mjs` đạt 100% trên `390×844` (0 lỗi console, 0 tràn ngang).
