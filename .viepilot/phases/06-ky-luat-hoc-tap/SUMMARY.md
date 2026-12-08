# Phase 6 Summary: Kỷ luật học tập & Kiểm tra trí nhớ (v1.10.0)

## Kết quả đạt được
- **3 phiên học/ngày & Nhắc học 3 khung giờ (Task 6.1)**: theo dõi Sáng (`<12h`), Chiều (`12–18h`), Tối (`≥18h`) trong `meta.discipline.slots`, tự đánh dấu khi hoàn thành hoạt động học qua `logAdd()`, hiển thị widget 0/3→3/3 trên `Hôm nay`, cài đặt 3 giờ nhắc + xuất tệp `.ics` 3 sự kiện lặp hằng ngày + 3 link Google Calendar.
- **Suy giảm & Tụt bậc (Task 6.2)**: `applyDiscipline()` chạy sau `applyFreeze()` trong `boot()`, idempotent theo `lastChecked`, không phạt hồi tố ngày trước `enabledFrom`, tôn trọng `frozen` (Bùa giữ chuỗi miễn phạt), trừ EXP/vàng/7 chỉ số không âm, tụt `rank.tier` khi chỉ số trung bình chạm 0 (cập nhật Band & ảnh nhân vật, sàn bậc 0), kèm hộp tổng kết kỷ luật/tụt bậc.
- **Bài kiểm tra trí nhớ bắt buộc (Task 6.3)**: khi bỏ ≥ 1 ngày không học & không xong quest, bật `pendingTest`, ưu tiên banner đỏ & `nextStep()`, sinh đề 10 câu ưu tiên từ thẻ đã học (`seen`), chấm ngưỡng 70% — trượt phạt nặng `-15%` chỉ số (tối thiểu -5 điểm), `-50` vàng, `-40` EXP và `markWeak` toàn bộ từ sai.
- **Tích hợp & Kiểm thử 390×844 (Task 6.4)**: bổ sung thống kê 3 phiên/phạt vào báo cáo Claude (`reportText()`), nâng `APP_VERSION = '1.10.0'` và `sw.js` `VERSION = 'ielts-v19'`, cập nhật `SPEC.md`, `RANK.md`, `PLAN.md`, và vượt qua 6/6 kịch bản kiểm thử Chromium headless ở khung 390×844 (0 lỗi console, 0 tràn ngang).

## Kiểm soát trước triển khai
- Đã commit trên nhánh `feat/vocab-bank`. Chưa đẩy/gộp vào `main` theo quy tắc hỏi người học trước khi Vercel triển khai.
