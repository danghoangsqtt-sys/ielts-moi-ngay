# Phase 5: Máy chủ tuỳ chọn - Specification

## Overview
- **Goal**: Chỉ khi người học đồng ý: thêm phần máy chủ nhỏ để có thông báo trên iPhone, đồng bộ, chấm Nói/Viết bằng Claude, và bộ hình nhân vật mới.
- **Bản app**: v2.0
- **Dependencies**: Phase 1–4; người học đồng ý chi phí và tài khoản
- **Estimated Tasks**: 4
- **Gate**: BLOCKED cho đến khi người học đồng ý rõ ràng (câu hỏi mở số 2 và 3 trong SPEC).

## Objective

Chỉ khi người học đồng ý: thêm phần máy chủ nhỏ để có thông báo trên iPhone, đồng bộ, chấm Nói/Viết bằng Claude, và bộ hình nhân vật mới.

## Scope

### In Scope
- Web Push iPhone qua Vercel Functions
- Đồng bộ nhiều máy
- Chấm Nói/Viết bằng API Claude
- Bộ hình nhân vật mới tự vẽ

### Out of Scope
- Nhiều người dùng, bảng xếp hạng

## Requirements

### Functional
- 5.1 Web Push trên iPhone: Vercel Function lưu subscription và gửi nhắc học theo giờ đặt; app xin quyền thông báo sau khi đã thêm vào màn hình chính.
- 5.2 Đồng bộ nhiều máy: Đồng bộ dữ liệu giữa các máy, giải quyết xung đột theo thời điểm sửa; vẫn giữ sao lưu JSON.
- 5.3 Chấm Nói/Viết bằng API Claude: Vercel Function gọi API Claude chấm bài viết/bản ghi theo 4 tiêu chí, trả nhận xét tiếng Việt; app hiện cạnh bảng tự chấm.
- 5.4 Bộ hình nhân vật mới: Bộ hình nhân vật tự vẽ (SVG hoặc ảnh tự làm) đổi theo cấp và chỉ số, hợp phong cách Notion sáng.

### Non-Functional
- Khoá API chỉ ở biến môi trường máy chủ
- App vẫn chạy đầy đủ khi không có mạng / không bật máy chủ

## Acceptance Criteria

- [ ] Mỗi tính năng có công tắc tắt được
- [ ] Chi phí tháng được người học duyệt trước

## Technical Notes

- Đường dẫn `js/...` giả định cấu trúc sau task 1.5; nếu task 1.5 chốt khác, cập nhật Paths trong từng task.
- Mọi đổi dữ liệu qua `migrate()`; tăng `VERSION` trong `sw.js`.

## References

- Architecture: `.viepilot/ARCHITECTURE.md`
- Context: `.viepilot/PROJECT-CONTEXT.md`
- Rules: `.viepilot/SYSTEM-RULES.md`
- Gốc: `docs/PLAN.md` mục v2.0
