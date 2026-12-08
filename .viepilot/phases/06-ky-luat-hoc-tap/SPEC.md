# Phase 6: Kỷ luật học tập & Kiểm tra trí nhớ - Specification

## Overview
- **Goal**: Thêm hệ thống kỷ luật học tập nghiêm vừa: 3 phiên học/ngày kèm nhắc học 3 lần, tự động trừ EXP/vàng/7 chỉ số và tụt bậc khi bỏ học lâu, kèm bài kiểm tra trí nhớ bắt buộc khi nghỉ ≥ 1 ngày không học & không làm quest.
- **Request nguồn**: `.viepilot/requests/FEAT-1.md`
- **Bản app**: v1.10.0 (service worker `ielts-v19`)
- **Dependencies**: Không chặn bởi Phase 1–5 (chạy trực tiếp trên `app.js` hiện tại; chạy sau `applyFreeze()` và trước `render()` trong `boot()`)
- **Estimated Tasks**: 4

## Objective

Xây dựng vòng kỷ luật hằng ngày hoàn chỉnh chạy hoàn toàn offline trong IndexedDB (không cần máy chủ), đảm bảo trung thực với ràng buộc SPEC: chỉ tính phiên khi thực sự học xong, dùng lịch `.ics` / Google Calendar 3 sự kiện lặp hằng ngày cho nhắc học đáng tin cậy trên iOS/Android, idempotent (mở app nhiều lần không trừ lặp), không phạt hồi tố ngày trước khi bật tính năng, và tôn trọng Bùa giữ chuỗi (`freeze`).

## Scope

### In Scope
- Theo dõi 3 phiên học cố định mỗi ngày: **Sáng** (`00:00–11:59`), **Chiều** (`12:00–17:59`), **Tối** (`18:00–23:59`).
- Cài đặt 3 khung giờ nhắc học (mặc định `08:00`, `13:00`, `20:00`), tệp `.ics` chứa 3 `VEVENT` lặp hằng ngày, 3 link Google Calendar, và nhắc nhẹ trong app khi mở đúng khung giờ chưa học.
- Bộ đối chiếu kỷ luật hằng ngày (`applyDiscipline()`) chạy sau `applyFreeze()`:
  - Thiếu phiên của ngày có học (1–2/3 phiên): `-15 EXP`, `-20 vàng` cho mỗi phiên thiếu.
  - Bỏ 1 ngày không học & không làm quest (0 phiên & 0 quest): `-30 EXP`, `-5 điểm` mỗi kỹ năng (7 chỉ số), `-60 vàng` + kích hoạt **Bài kiểm tra trí nhớ bắt buộc**.
  - Bỏ liên tiếp từ ngày thứ 2 trở đi: tiếp tục trừ `-30 EXP/ngày`, `-8 điểm/ngày` mỗi kỹ năng (từ ngày 3+: `-10 điểm/ngày`).
  - **Tụt bậc (`demote`)**: khi chỉ số trung bình tụt về `0` và `tier > 0` → hạ `tier - 1`, cập nhật Band & ảnh nhân vật, gán chỉ số bậc dưới ở mức `80` trừ phần dư (có thể tụt nhiều bậc nếu bỏ rất lâu, sàn bậc 0).
  - Ngày có Bùa giữ chuỗi (`log[day].frozen === 1`): **miễn phạt** vắng mặt, miễn suy giảm và **không** kích hoạt bài kiểm tra trí nhớ.
- **Bài kiểm tra trí nhớ bắt buộc (`retention`)**: 10 câu (ưu tiên thẻ đã học `seen` trong `cards` + câu ngữ pháp/đề cơ bản khi thiếu thẻ), ngưỡng đạt **70%**. Trượt → phạt nặng **-15% chỉ số hiện tại** (tối thiểu -5 điểm ở chỉ số > 0), **-50 vàng**, **-40 EXP**, gọi `markWeak()` cho mọi từ trả lời sai; có thể tụt bậc nếu chỉ số trung bình về 0.
- Hộp tổng kết kỷ luật rõ ràng, báo cáo Claude (`reportText`) kèm tình trạng 3 phiên/phạt, tài liệu SPEC/RANK/PLAN, kiểm thử khung 390×844.

### Out of Scope
- Web Push server (thuộc Phase 5, chưa có máy chủ).
- Tách module `app.js` (thuộc Phase 1 task 1.5).
- Chỉnh sửa hệ thống Kho từ v1.9.0.

## Requirements

### Functional
- **6.1**: Mở rộng `settings` với `remindTimes: ['08:00', '13:00', '20:00']`, lưu phiên trong `meta.discipline` (`slots: { 'YYYY-MM-DD': [0|1, 0|1, 0|1] }`, `enabledFrom`, `lastChecked`, `pendingTest`, `history[]`), tự ghi nhận phiên trong `logAdd()`, hiển thị widget 3 phiên (Sáng/Chiều/Tối) trên `Hôm nay`, cập nhật `icsFile()` (3 VEVENT) & Cài đặt 3 giờ nhắc.
- **6.2**: Viết `applyDiscipline()` chạy trong `boot()` ngay sau `applyFreeze()`: đối chiếu từ `max(enabledFrom, lastChecked + 1 ngày)` tới hôm qua (tối đa 30 ngày một lần để tránh treo, vẫn đủ tụt nhiều bậc), tôn trọng `frozen`, trừ EXP/vàng/7 chỉ số (không âm), tụt bậc khi `statAvg() <= 0 && tier > 0`, lưu `lastChecked = yesterday`, hiển thị hộp thông báo tổng kết 1 lần qua `celebrate()`.
- **6.3**: Khi bỏ ≥ 1 ngày không học & không xong quest (không có `frozen`), đặt `pendingTest = { day, missedDays, active: true }`. Hiển thị banner nổi bật trên `Hôm nay` & chặn nhận thưởng mới (hoặc chuyển thẳng tới bài kiểm tra trí nhớ khi bấm bắt đầu). Xây dựng chế độ `startRetentionTest()` lấy 10 câu từ từ đã học (`seen`) + fallback bộ đề; chấm ≥ 70% thì gỡ khóa, `< 70%` áp phạt nặng (`-15%` chỉ số, `-50` vàng, `-40` EXP, `markWeak` câu sai, kiểm tra tụt bậc) rồi gỡ khóa sau khi nộp.
- **6.4**: Cập nhật `reportText()`, tăng `APP_VERSION = '1.10.0'` và `sw.js` `VERSION = 'ielts-v19'`, cập nhật `docs/SPEC.md`, `docs/RANK.md`, `docs/PLAN.md`, kiểm thử đầy đủ trên khung điện thoại 390×844 (0 lỗi console, kiểm thử cả kịch bản giả lập thiếu phiên, bỏ 1 ngày + test trí nhớ trượt/đạt, bỏ nhiều ngày tụt bậc, và ngày có Bùa giữ chuỗi).

### Non-Functional
- PWA tĩnh, JS thuần (ES module), không build, không máy chủ.
- Idempotent tuyệt đối: tải lại trang nhiều lần trong cùng ngày không bị trừ đúp.
- Không phạt hồi tố dữ liệu cũ trước ngày `enabledFrom`.
- Mọi thay đổi `meta` đi qua `updateMeta`, không làm âm EXP/vàng/chỉ số/bậc.
- 0 lỗi console, không tràn ngang ở khung điện thoại 390×844.

## Acceptance Criteria
- [ ] Cài đặt chỉnh được 3 khung giờ nhắc; tải `.ics` tạo đủ 3 sự kiện lặp hằng ngày; có 3 link Google Calendar.
- [ ] Màn `Hôm nay` hiện rõ trạng thái 3 phiên Sáng / Chiều / Tối (`0/3` → `3/3`), chỉ tự đánh dấu khi làm xong hoạt động học.
- [ ] Thiếu phiên ngày hôm trước trừ đúng `15 EXP + 20 vàng` / phiên (idempotent).
- [ ] Bỏ 1 ngày (0 học, 0 quest, không `frozen`) bị trừ `-30 EXP`, `-5 chỉ số/kỹ năng`, `-60 vàng` và bật Bài kiểm tra trí nhớ bắt buộc.
- [ ] Trượt bài kiểm tra trí nhớ (< 70%) bị trừ nặng `-15%` chỉ số, `-50 vàng`, `-40 EXP` và `markWeak` từ sai; đạt ≥ 70% gỡ khóa không phạt thêm.
- [ ] Bỏ nhiều ngày trừ dần 7 chỉ số và tự động tụt bậc (`tier - 1`, cập nhật Band + ảnh nhân vật) khi chỉ số trung bình chạm 0; không âm, không tụt dưới bậc 0.
- [ ] Ngày có Bùa giữ chuỗi (`frozen`) được miễn hoàn toàn phạt & bài kiểm tra trí nhớ.
- [ ] Kiểm thử trên Chromium khung 390×844 đạt 0 lỗi console, 0 tràn ngang.

## Technical Notes
- Toàn bộ hằng số kỷ luật gom gọn vào đối tượng `DISCIPLINE` đầu phần kỷ luật trong `app.js` để dễ điều chỉnh sau 2–4 tuần dùng thực tế.
- `meta.discipline`: `{ enabledFrom: 'YYYY-MM-DD', lastChecked: 'YYYY-MM-DD', slots: { [day]: [0|1, 0|1, 0|1] }, pendingTest: null | { day, missedDays }, history: [{ day, type, exp, gold, stat, demotedTo, note }] }`.
- Thứ tự trong `boot()`: `loadRank()` → `applyFreeze()` → `applyDiscipline()` → `checkQuests()` → `autoFeed()` → `render()`.

## References
- Request: `.viepilot/requests/FEAT-1.md`
- Architecture: `.viepilot/ARCHITECTURE.md`
- Rules: `.viepilot/SYSTEM-RULES.md`
- Rank spec: `docs/RANK.md`
- Product spec: `docs/SPEC.md`
