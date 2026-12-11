# Phase 18 Summary · `v1.64.0` (`ielts-v95`, `ielts-assets-v5`)

## Hoàn tất
- **Hub Cài đặt 6 nhóm kiểu Notion (`app.js`, `styles.css`)**: Gom toàn bộ trang Cài đặt dài thành Hub gọn (Hồ sơ + 2 thẻ nổi bật Hình nền từ vựng & Pomodoro + 5 nhóm menu con `passive`, `study`, `discipline`, `import`, `backup` dùng `#backBtn`).
- **Hồ sơ & Cài đặt học tập nâng cao (`js/balance.js`, `js/srs.js`, `js/speech.js`, `js/utils.js`)**: Thêm `profileName`, `studyGoal`, giới hạn thẻ ôn tối đa mỗi ngày (`maxReviewPerDay`), công tắc bài tập kèm thẻ mới (`newCardExercise`), 4 nút chọn nhanh tốc độ đọc (`0.7× / 0.85× / 1.0× / 1.15×`), công tắc Âm thanh hiệu ứng (`sfx`) & Rung (`haptic`).
- **Studio Hình nền Từ vựng 6 bước (`js/wallpaper.js`, `assets/fonts/patrick-hand-*.woff2`)**: Wizard 6 bước kèm khung xem trước màn hình khóa `9:41`, Canvas 2D offline 100%, font viết tay tiếng Việt SIL OFL (~35.5 KB), mặc định có IPA, 4 kiểu vẽ (`Bình thường`, `Vẽ nguệch ngoạc`, `Tô sáng`, `Sổ ô ly`), lớp đệm dễ đọc, xuất PNG `1080×2337`+, Chia sẻ/Tải xuống, nút **⚡ Tạo nhanh 1 chạm** và nhắc `07:00` (`?tab=more&wallpaper=quick`).
- **Đồng hồ Pomodoro Lofi dọc `9:16` (`js/pomodoro.js`, `js/pomo-audio.js`, `img/pomodoro/study-poster.webp`)**: Overlay dọc dùng nhân vật chính hoodie xám + chú Shiba ngồi học (kèm nút `🎬` chọn video/GIF dọc từ máy), lớp Canvas 60fps (ánh đèn ấm, hơi trà, 5 chế độ thời tiết: Tắt / Mưa / Tuyết / Lá rơi / Đom đóm), đồng hồ vòng tròn `Pomodoro | Giờ`, chỉnh nhanh `-5/+1/+5/+10` & preset, nhạc nền Web Audio API 0 KB offline (`Lofi Piano`, `Mưa`, `Lửa trại`, `Tiếng ồn nâu`) + nạp MP3 cá nhân, thẻ mini Mục tiêu / Từ yếu (tự hạ nhạc khi nghe phát âm), `Wake Lock`, lưu thống kê `meta.pomodoro`.
- **Kỷ luật giữ nguyên**: Tạo hình nền & chạy Pomodoro không cộng EXP hay vàng.

## Kiểm thử
- `node --check`: PASS toàn bộ 9 tệp JS.
- `node tests/settings-hub.mjs`: **PASS 5/5** trên `390×844` (PNG `1080×2337`, 0 console errors, 0 failed net, 0 tràn ngang, 0 cộng EXP/vàng sai quy tắc).
- `node tests/smoke.mjs`: **PASS 11/11** trên `390×844`.
