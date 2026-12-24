# Brainstorm Session · 2026-12-24 — Trang trí Noel (tuyết, đèn, mũ Noel) không ảnh hưởng việc học

- **Date**: 2026-12-24
- **Workflow Version**: `2.19.0` (`vp-brainstorm v1.1.0`)
- **Status**: Scope Locked — sẵn sàng `/vp-crystallize` hoặc `/vp-evolve`
- **Workspace Mode**: Text-only (chưa bật UI Direction / Architect: thay đổi chỉ là lớp trang trí CSS + một module JS nhỏ)
- **Base**: `v3.29.0` · `ielts-v204` · nhánh `codex/ielts-team`

---

## 1. Yêu cầu gốc

> Thêm hiệu ứng NOEL lễ giáng sinh, trang trí noel cho giao diện web nhưng không làm ảnh hưởng đến việc học.

## 2. Hiện trạng (đã kiểm tra mã)

| Hạng mục | Phát hiện | Hệ quả thiết kế |
|---|---|---|
| Khung trang | `index.html` 51 dòng: `<header class="top">` (sticky, z-index 5), `<main id="main">`, `<nav class="tabs">` (fixed, z-index 5), `#toast` | Lớp trang trí đặt vào `body`, không sửa cấu trúc DOM chính |
| Z-index | Overlay hiện có dùng 150, 9990, 9999 (tour, splash, modal) | Lớp Noel dùng z-index thấp (dưới `.top`/`.tabs`), `pointer-events:none` |
| Reduced motion | Đã có `@media (prefers-reduced-motion)` ở vài khối | Giữ cùng quy ước, Noel phải tôn trọng |
| Cài đặt | `settings()` trong `js/db.js` = `DEFAULTS` + `meta.settings`, không cần migration khi thêm khoá mặc định | Thêm khoá `xmas` vào `meta.settings` |
| Trạng thái chế độ học | `document.body.classList` có `zen` khi đang ôn; `state.tab`/`state.sub` quyết định màn hình | Dùng class trên `body` để ẩn hiệu ứng, không đụng logic học |
| Màu chủ đạo | Notion sáng (`--bg:#fff`, `--bg-2:#f7f7f5`) | Chỉ thêm màu nhấn đỏ/xanh thông, giữ nền sáng |

## 3. Quyết định đã chốt

| # | Quyết định | Lý do |
|---|---|---|
| D1 | **Mức "Tinh tế"**: tuyết rơi thưa ở nền, dải đèn Noel mảnh dưới `.top`, mũ Noel nhỏ trên tiêu đề, banner chúc mừng nhỏ ở tab Hôm nay | Giữ phong cách Notion, ít xao nhãng nhất |
| D2 | **Tự bật theo mùa + công tắc**: tự bật `01/12 → 05/01` theo giờ máy, tự tắt ngoài khoảng đó; công tắc trong Cài đặt (`Tự động / Luôn tắt`) | Hợp ngữ cảnh lễ hội mà vẫn cho người học tắt hẳn |
| D3 | **Tự tắt khi làm bài**: ẩn tuyết + đèn nhấp nháy khi vào bài học, ôn tập, thi thử, Pomodoro, Writing, Listening, Speaking; chỉ hiện ở Hôm nay và vài màn hình nghỉ | Học không bị phân tâm |
| D4 | Mặc định tôn trọng `prefers-reduced-motion` (tuyết đứng yên hoặc tắt, đèn không nhấp nháy) | Truy cập + tiết kiệm pin |
| D5 | Không âm thanh Noel, không nút hay thưởng EXP/vàng/chỉ số (đúng ràng buộc CLAUDE.md: điểm chỉ cộng khi học xong) | Giữ nguyên cơ chế tính điểm |
| D6 | Lớp trang trí nằm dưới nội dung, `pointer-events:none`, không che chữ hay nút | Không chặn chạm |

Loại khỏi phạm vi: nhạc/chuông Noel, ông già Noel hoạt hình lớn, cây thông 3D, đổi toàn bộ bảng màu, thưởng vật phẩm Noel.

## 4. Thiết kế đề xuất

- **`js/xmas.js`** (module mới, ES module thuần): `isXmasSeason(date)`, `initXmas()`, `setXmas(mode)`. Gắn/bỏ class `xmas` trên `body`.
- **Tuyết**: một `<canvas>` cố định (`#xmasSnow`), ~24 bông trên điện thoại / ~40 trên máy tính, `requestAnimationFrame`, dừng khi `document.hidden`, tắt khi `body.xmas-quiet`.
- **Đèn**: pseudo-element CSS trên `.top::after`, dải chấm đỏ, vàng, xanh nhấp nháy rất chậm (`@keyframes`), tắt trong `xmas-quiet`.
- **Mũ Noel**: SVG inline nhỏ, đặt cạnh `#title`, `aria-hidden`.
- **Banner Hôm nay**: một dòng chúc `Giáng sinh an lành, hôm nay học 1 bài nhé`, có thể đóng; trạng thái đóng lưu `meta.xmasDismissed` theo ngày.
- **Chế độ yên tĩnh (`xmas-quiet`)**: bật trong `go()` khi `state.sub` thuộc nhóm màn hình học hoặc `body.zen` hoặc đang chạy Pomodoro; bỏ khi quay lại Hôm nay.
- **Cài đặt**: thêm mục `🎄 Trang trí Noel` trong Hub Cài đặt (`Tự động theo mùa` / `Luôn tắt`).
- **Hiệu năng**: không thêm thư viện, tổng < 6 KB; thêm `js/xmas.js` vào `ASSETS` trong `sw.js`.

## 5. Phases

### Phase 1 (làm ngay, một đợt)
- `js/xmas.js` + CSS (`styles.css` khối `/* xmas */`) + SVG mũ Noel + banner Hôm nay
- Công tắc trong Cài đặt, khoá `meta.settings.xmas` mặc định `auto`
- Quy tắc `xmas-quiet` gắn vào `go()` / `render()`
- Tôn trọng `prefers-reduced-motion`, tạm dừng khi tab ẩn
- Tăng `VERSION` trong `sw.js` và `APP_VERSION` trong `js/balance.js` (v3.30.0 / `ielts-v205`), cập nhật SPEC/PLAN/CHANGELOG/HANDOFF
- Test: `tests/xmas.mjs` (mùa 01/12–05/01, quiet khi vào bài, tắt khi reduced-motion, không đổi EXP)

### Phase 2 (tuỳ chọn, chưa làm)
- Gợi ý chủ đề từ vựng Noel (Christmas vocabulary) trong Kho bài, nội dung có bản quyền cần tự biên soạn
- Hiệu ứng mừng năm mới 01/01

### Phase 3
- Khung mùa chung (Tết, Trung thu) dùng lại `xmas.js` thành `season.js`

## 6. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Canvas làm giật máy yếu | Giới hạn số hạt, dừng khi ẩn tab, tắt khi reduced-motion hoặc `saveData` |
| Che nút / chặn chạm | `pointer-events:none`, z-index dưới `.top`/`.tabs` |
| Quên tắt sau mùa | Chỉ bật theo ngày, ngoài 05/01 tự tắt |
| Service worker giữ bản cũ | Tăng `VERSION`, thêm `js/xmas.js` vào `ASSETS` |

## 7. Câu hỏi mở

- Có muốn thêm banner mừng năm mới 01/01 ở Phase 2 không?
- Triển khai kịp 24–25/12: đẩy `main` tự động lên Vercel, cần hỏi người học trước khi đẩy.

## 8. Project meta intake (FEAT-009)

`.viepilot/META.md` chưa tồn tại. Bỏ qua (waiver): đây là dự án có sẵn nhiều phiên brainstorm, thay đổi lần này chỉ là lớp trang trí, không đổi hồ sơ dự án.

## 9. Bước tiếp theo

`/vp-crystallize` hoặc `/vp-evolve` → `/vp-auto` để triển khai Phase 1 trên nhánh làm việc.
