# Phase 4: Vòng lặp với Claude - Specification

## Overview
- **Goal**: Mỗi tuần Claude đọc báo cáo và trả kế hoạch tuần mà app dùng trực tiếp; người học thấy tiến bộ theo tuần.
- **Bản app**: v1.7
- **Dependencies**: Phase 1 (migrate), Phase 3 (báo cáo)
- **Estimated Tasks**: 2

## Objective

Mỗi tuần Claude đọc báo cáo và trả kế hoạch tuần mà app dùng trực tiếp; người học thấy tiến bộ theo tuần.

## Scope

### In Scope
- Nhập kế hoạch tuần JSON
- Lịch sử báo cáo + biểu đồ Band ước tính

### Out of Scope
- Gửi báo cáo tự động (cần máy chủ, Phase 5)

## Requirements

### Functional
- 4.1 Nhập kế hoạch tuần: Nhận JSON `{week, focus[], quests[], lessons[]}`, lưu `meta.weekPlan`, đặt kỹ năng trọng tâm và nhiệm vụ tuần riêng thay bộ mặc định trong tuần đó.
- 4.2 Lịch sử báo cáo và biểu đồ Band ước tính: Mỗi lần sao chép báo cáo thì lưu bản tóm tắt vào `meta.reports`; trang Lộ trình hiện biểu đồ Band ước tính theo tuần và từng kỹ năng.

### Non-Functional
- JSON lỗi thì báo rõ, không ghi dở
- Biểu đồ SVG tự vẽ, không thư viện

## Acceptance Criteria

- [ ] Dán kế hoạch mẫu: trọng tâm và nhiệm vụ tuần đổi theo
- [ ] Lịch sử hiện ≥ 2 tuần với dữ liệu mẫu

## Technical Notes

- Đường dẫn `js/...` giả định cấu trúc sau task 1.5; nếu task 1.5 chốt khác, cập nhật Paths trong từng task.
- Mọi đổi dữ liệu qua `migrate()`; tăng `VERSION` trong `sw.js`.

## References

- Architecture: `.viepilot/ARCHITECTURE.md`
- Context: `.viepilot/PROJECT-CONTEXT.md`
- Rules: `.viepilot/SYSTEM-RULES.md`
- Gốc: `docs/PLAN.md` mục v1.7
