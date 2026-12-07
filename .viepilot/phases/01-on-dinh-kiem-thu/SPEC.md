# Phase 1: Ổn định và kiểm thử - Specification

## Overview
- **Goal**: App có lưới kiểm thử, dữ liệu an toàn khi đổi cấu trúc, người học biết khi có bản mới, mã dễ sửa.
- **Bản app**: v1.4
- **Dependencies**: Không
- **Estimated Tasks**: 5

## Objective

App có lưới kiểm thử, dữ liệu an toàn khi đổi cấu trúc, người học biết khi có bản mới, mã dễ sửa.

## Scope

### In Scope
- Kiểm thử khói Playwright
- migrate() + schemaVersion
- Thông báo bản mới
- Gom hằng số cân bằng
- Tách app.js thành module ES

### Out of Scope
- Tính năng học mới
- Đổi giao diện
- Đổi con số cân bằng (chỉ gom, không chỉnh)

## Requirements

### Functional
- 1.1 Kiểm thử khói Playwright: Viết `tests/smoke.mjs`: mở mọi tab, chạy kiểm tra đầu vào, mỗi game 1 lượt, mở rương, mua đồ, ở khung 390×844, ghi lại mọi lỗi console.
- 1.2 Hàm migrate() và schemaVersion: Thêm `migrate()` chạy trong `boot()` trước khi render: đặt mặc định cho khoá thiếu, đổi tên khoá cũ nếu có, ghi `meta.schemaVersion`.
- 1.3 Thông báo "Có bản mới, tải lại": Khi service worker mới cài xong, hiện thanh thông báo kiểu Notion với nút "Tải lại"; bấm thì kích hoạt bản mới và tải lại trang.
- 1.4 Gom hằng số cân bằng: Đưa DIFF, giá vật phẩm, ngưỡng ải (70%), số câu ải, thang SRS, hệ số trọng tâm x1,5, thưởng hết nhiệm vụ ngày vào một đối tượng `BALANCE` ở một chỗ.
- 1.5 Tách app.js thành module ES: Tách `app.js` (1.802 dòng) thành `db.js`, `migrate.js`, `balance.js`, `srs.js`, `speech.js`, `games.js`, `economy.js`, `tests.js`, `views/*.js` theo bảng trong ARCHITECTURE.md, giữ `import` gốc, không bundler.

### Non-Functional
- Không thêm bước build
- Không đổi hành vi người học thấy được ngoài thông báo bản mới
- 0 lỗi console

## Acceptance Criteria

- [ ] `node tests/smoke.mjs` đạt, 0 lỗi console
- [ ] Khôi phục một file sao lưu v1.3 rồi mở app: không mất dữ liệu
- [ ] Chạy offline sau lần mở đầu

## Technical Notes

- Đường dẫn `js/...` giả định cấu trúc sau task 1.5; nếu task 1.5 chốt khác, cập nhật Paths trong từng task.
- Mọi đổi dữ liệu qua `migrate()`; tăng `VERSION` trong `sw.js`.

## References

- Architecture: `.viepilot/ARCHITECTURE.md`
- Context: `.viepilot/PROJECT-CONTEXT.md`
- Rules: `.viepilot/SYSTEM-RULES.md`
- Gốc: `docs/PLAN.md` mục v1.4
