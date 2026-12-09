# Brainstorm Session · 2026-12-09 — Từ Vựng Màn Hình Khóa, Sửa Icon Badge & Thông Báo Thông Minh (≥ 3–6 lần/ngày)

- **Workflow version**: `vp-brainstorm v1.1.0`
- **Status**: Scope Locked — Sẵn sàng chuyển sang `/vp-evolve` để triển khai Phase 9A (`v1.53.0`) trước, sau đó Phase 9B (`v1.54.0`)

---

## 1. Vấn đề hiện tại
1. **Icon thông báo trên thanh trạng thái là "ô vuông trắng"**: `sw.js` và `js/reminders.js` đang gắn `badge: './icons/icon-192.png'` (có nền đặc hình vuông). Android chuyển toàn bộ điểm ảnh không trong suốt của `badge` thành màu trắng → thành ô vuông trắng.
2. **Thông báo quá thưa (1–2 lần/ngày)**: `js/reminders.js` đăng ký `periodicSync` với `minInterval: 12 giờ`, lại bị Android Chrome bóp tần suất và không hỗ trợ iOS.
3. **Nội dung thông báo chưa hữu ích**: chỉ ghi chung chung `"Có N thẻ đang chờ bạn ôn"`, chưa hiển thị trực tiếp **từ vựng cần ôn** hay **nhiệm vụ/phiên học còn thiếu**, và chưa có nút lật từ ngay trên màn hình khóa.

---

## 2. Quyết định đã chốt (Decisions & Rationale)
| # | Quyết định | Lý do |
|---|---|---|
| 1 | Triển khai **2 chặng**: **Phase 9A (100% Local)** trước → **Phase 9B (Web Push trên Vercel + Upstash Redis)** sau | Có ngay tính năng thẻ từ màn hình khóa + sửa icon dùng lập tức không phụ thuộc cron/VAPID; Chặng 2 giải quyết triệt để bắn đúng giờ 4–6 lần/ngày kể cả khi tắt app |
| 2 | **Xen kẽ thông minh (4–6 lần/ngày)**: 3 mốc chính (Sáng/Chiều/Tối) kèm Nhiệm vụ & Phiên học chưa xong + xen kẽ thẻ Từ vựng yếu/đến hạn | Đáp ứng kỷ luật 3 phiên/ngày đồng thời tận dụng màn hình khóa để ôn từ thụ động |
| 3 | Biểu tượng thanh trạng thái: **Cuốn sách mở + chữ `I`** (`icons/badge-96.png`, trắng trên nền trong suốt alpha) | Sắc nét ở kích thước 24dp trên status bar Android, đúng chuẩn monochrome badge |
| 4 | Tương tác ngay trên màn hình khóa: nút **`🔄 Từ khác`**, **`✅ Đã nhớ`** + chế độ **📌 Ghim thẻ từ lên màn hình khóa** | Cho phép học lướt nhiều từ ngay ngoài màn hình khóa mà không cần mở khóa vào app |
| 5 | Dữ liệu học **vẫn 100% cục bộ trong IndexedDB** (kể cả ở Chặng 2 Web Push) | Server chỉ gửi tín hiệu đánh thức `push`; `sw.js` tự đọc từ vựng & nhiệm vụ từ IndexedDB trên máy người học |

---

## 3. Thiết kế Chi tiết

### A. Biểu tượng Monochrome Badge (`icons/badge-96.png`)
- Kích thước `96×96` PNG, nền trong suốt 100% (`RGBA`), nét vẽ màu trắng `#FFFFFF` hình **cuốn sách mở có chữ `I` ở giữa**.
- Dùng chung cho `badge: './icons/badge-96.png'` ở cả `sw.js` và `js/reminders.js`, thêm vào `sw.js` `ASSETS`.

### B. Định dạng Thông báo Màn hình khóa (Rich Flashcard Notification)
- **Khi có từ vựng cần ôn**:
  - **Tiêu đề**: `📘 {front} · {ipa}` (kèm nhãn trình độ nếu có, ví dụ `(B2)`)
  - **Nội dung**: `{back}` + câu ví dụ ngắn (nếu có) + dòng tóm tắt tiến độ phiên/nhiệm vụ (`Phiên Chiều 1/3 · Còn 12 thẻ đến hạn`).
  - **Nút hành động (`actions` trên Android)**:
    - `next`: **`🔄 Từ khác`** → SW chọn thẻ tiếp theo từ IndexedDB và cập nhật ngay cùng `tag: 'ielts-lock-vocab'` (`silent: true`, `renotify: false`) không cần mở app!
    - `know`: **`✅ Đã nhớ`** → SW đánh dấu đã xem thẻ trong phiên thông báo và chuyển ngay sang từ tiếp theo.
    - *(Chạm vào thông báo)* → Mở thẳng `./?tab=review`.
- **Khi nhắc phiên học / nhiệm vụ chưa xong (ở 3 mốc Sáng/Chiều/Tối)**:
  - **Tiêu đề**: `⏰ Phiên {Sáng|Chiều|Tối} ({done}/3) · Đừng để mất chuỗi!`
  - **Nội dung**: `Còn {leftQuests} nhiệm vụ chưa xong · Từ gợi nhớ: {front} ({back})`.

### C. Cơ chế nhắc học
- **Phase 9A (Local — `v1.53.0`)**:
  - Giảm `periodicSync` xuống `minInterval: 3 * 3600e3` (3 giờ) + tôn trọng giờ nghỉ (`07:00–22:00`).
  - Nút **📌 Ghim thẻ từ lên màn hình khóa** (`requireInteraction: true`) trong mục Nhắc học & Hôm nay để người học chủ động ghim 1 chạm; có công tắc tắt bất cứ lúc nào.
  - Tự cập nhật thẻ thông báo khi chuyển phiên (Sáng/Chiều/Tối) lúc mở app.
- **Phase 9B (Web Push — `v1.54.0`)**:
  - Sinh cặp khóa VAPID lưu trong biến môi trường Vercel (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`).
  - `api/push.js`: đăng ký/huỷ `PushSubscription` + khung giờ vào Upstash Redis sẵn có (dùng chung cấu hình với `api/pulse.js`).
  - `api/push-cron.js` + `vercel.json` cron (4–6 mốc/ngày trong 07:00–22:00 giờ VN): gửi payload nhẹ `{ kind: 'slot' | 'vocab' }` đánh thức `sw.js`; `sw.js` tự đọc IndexedDB dựng nội dung từ vựng & nhiệm vụ cá nhân hoá.

---

## 4. Phases
- **Phase 9A (`v1.53.0`)**: Tạo `icons/badge-96.png` (sách mở + chữ `I`), nâng cấp `sw.js` đọc IndexedDB dựng thông báo Từ vựng + Nhiệm vụ kèm nút `🔄 Từ khác` / `✅ Đã nhớ`, thêm nút **📌 Ghim thẻ từ màn hình khóa**, giảm `periodicSync` xuống 3 giờ, kiểm thử & đồng bộ `sw.js`.
- **Phase 9B (`v1.54.0`)**: Web Push chuẩn VAPID trên Vercel + Upstash Redis + Vercel Cron bắn đúng giờ 4–6 lần/ngày trên cả Android & iOS 16.4+.

## 5. Open Questions
- Ở Phase 9B, người học có sẵn tài khoản Vercel Cron (gói Hobby cho phép tối đa 1–2 cron/ngày, hoặc dùng cron-job.org miễn phí gọi `/api/push-cron` 6 lần/ngày kèm `CRON_SECRET`) — sẽ chốt chi tiết khi sang Phase 9B.

## 6. Action Items
- [ ] Chạy `/vp-evolve` để lập Phase 9A (`v1.53.0`) và triển khai qua `/vp-auto`.

## Project meta intake (FEAT-009)
- **Status**: Skipped (project already has `.viepilot/PROJECT-META.md` bound).
