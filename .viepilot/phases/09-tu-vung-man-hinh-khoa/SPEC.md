# Phase 9: Từ Vựng Màn Hình Khóa & Thông Báo Thông Minh (`v1.53.0` · Chặng 1 Local)

## Goal
Khắc phục triệt để lỗi icon thông báo "ô vuông trắng" trên thanh trạng thái Android, nâng cấp thông báo thành **Thẻ Từ Vựng tương tác ngay trên màn hình khóa** (*Từ + IPA + Nghĩa + Ví dụ ngắn* xen kẽ *Phiên Sáng/Chiều/Tối & Nhiệm vụ chưa xong*), hỗ trợ bấm **`🔄 Từ khác`** / **`✅ Đã nhớ`** ngay ngoài màn hình khóa, thêm nút **📌 Ghim thẻ từ lên màn hình khóa** và tăng nhịp nhắc `periodicSync` lên mỗi 3 giờ.

## Nguồn
- `docs/brainstorm/session-2026-12-09-lockscreen-vocab.md` (Scope Locked)
- `.viepilot/ARCHITECTURE.md`

## Architecture Compatibility
- **100% Local ở Chặng 1 (`v1.53.0`)**: không cần cấu hình biến môi trường hay server Push; `sw.js` đọc trực tiếp IndexedDB (`cards`, `meta`) của người học.
- **Không đổi `SCHEMA_VERSION`**: chỉ dùng khoá cấu hình mới nhẹ trong `meta.notify` (`lockPinned`, `lastNotifId`, `lastSlotNotif`).
- **Tài sản mới**: `icons/badge-96.png` (PNG 96×96 trắng trên nền alpha trong suốt — hình cuốn sách mở + chữ `I`), đăng ký trong `sw.js` `ASSETS`.
- *(Chặng 2 — Web Push đúng giờ 4–6 lần/ngày trên Vercel + Upstash Redis sẽ tách thành Phase 10 / `v1.54.0` sau khi người học trải nghiệm Chặng 1.)*

## Scope (3 Tasks)
| Task | Tên | Độ phức tạp | Deliverables chính |
|---|---|---|---|
| **9.1** | Tạo biểu tượng thanh trạng thái trong suốt (`icons/badge-96.png`) | S | `tools/gen-badge-icon.py`, `icons/badge-96.png` (cuốn sách mở + chữ `I`, trắng trên nền trong suốt alpha) |
| **9.2** | Nâng cấp `sw.js` hiển thị Thẻ Từ Vựng & Nhiệm vụ kèm nút màn hình khóa | M | `sw.js` (đọc IndexedDB chọn từ yếu/đến hạn + phiên/nhiệm vụ chưa xong, `badge-96.png`, actions `🔄 Từ khác` & `✅ Đã nhớ`, khung giờ `07:00–22:00`) |
| **9.3** | Nút Ghim màn hình khóa, nhịp `periodicSync` 3 giờ, SW & kiểm thử | M | `js/reminders.js`, `app.js`, `js/balance.js`, `sw.js`, `CHANGELOG.md`, `README.md`, `tests/smoke.mjs` |

## Verification Criteria
- [ ] `icons/badge-96.png` tồn tại, kích thước `96×96`, có kênh alpha trong suốt (không còn nền vuông đặc).
- [ ] Mọi lệnh `showNotification` trong `sw.js` và `js/reminders.js` dùng `badge: './icons/badge-96.png'`.
- [ ] Thông báo hiển thị đúng **Từ + IPA + Nghĩa + Ví dụ ngắn** hoặc **Nhắc Phiên (Sáng/Chiều/Tối) & Nhiệm vụ còn thiếu**, kèm 2 nút `🔄 Từ khác` và `✅ Đã nhớ`.
- [ ] Bấm **📌 Ghim thẻ từ lên màn hình khóa** trong app hiện ngay thẻ từ `requireInteraction: true`; bấm `🔄 Từ khác` đổi sang từ kế tiếp ngay qua `sw.js`.
- [ ] `node --check`, kiểm tra `sw.js` `ASSETS`, và `node tests/smoke.mjs` đạt 100% (0 lỗi console).
