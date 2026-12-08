# ENH: Kết nối với Claude trên máy tính: bộ công cụ dự án Claude + lệnh Claude Code + nhập phản hồi có cấu trúc

## Meta
- **ID**: ENH-6
- **Type**: Enhancement
- **Status**: wontfix
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged, lần 2)
- **Assignee**: AI
- **Source**: yêu cầu người học khi chạy vp-audit

## Summary
Vòng Claude hiện là một chiều bằng clipboard: app sao chép báo cáo/bài viết → người học dán vào Claude → nhận xét của Claude nằm lại trong chat, app không biết. Mục tiêu: học với Claude trên máy tính, kết quả lên web, điện thoại học tiếp và ôn lại. Không thêm máy chủ (giữ SPEC mục 3).

## Đề xuất
1. **Phong bì JSON chung** `{ "app": "ielts-app", "kind": "lesson" | "plan" | "feedback" | "progress", ... }`. Ô "Dán từ Claude" nhận mọi loại.
   - `feedback`: chấm Viết/Nói theo 4 tiêu chí, lỗi sai → tự thành thẻ ôn ("câu sai → câu đúng"), lưu lịch sử điểm ước tính.
   - `plan`: kế hoạch tuần (gộp task 4.1).
2. **Bộ dự án Claude** `docs/claude/`: hướng dẫn dự án (system prompt), lược đồ JSON, ví dụ mỗi loại; dán một lần vào Claude Desktop/claude.ai Project.
3. **Lệnh Claude Code** trong repo `.claude/commands/`:
   - `/bai-moi` (ảnh/ghi chú → `data/lessons/*.json` + index, kiểm tra hợp lệ, tăng VERSION, HỎI trước khi đẩy `main`)
   - `/cham-bai` (đọc bài viết/báo cáo xuất từ app → trả `feedback` JSON, lưu `data/feedback/` nếu người học muốn)
   - `/tuan-moi` (đọc báo cáo → `plan` JSON)
4. **Báo cáo chiều app → Claude**: thêm "Xuất báo cáo (.json)" kèm kết quả từng câu đọc/nghe/ải theo dạng câu, bài viết gần nhất (gộp task 3.3) để Claude phân tích sâu hơn bản chữ.

## Acceptance Criteria
- [ ] Từ Claude Code: `/bai-moi` với 1 ảnh → bài lên web sau khi người học đồng ý đẩy; điện thoại thấy bài mới (ENH-5)
- [ ] Dán `feedback` vào app: điểm ước tính lưu lại, lỗi sai thành thẻ ôn, EXP chỉ cộng khi bài đã nộp trước đó
- [ ] Phong bì sai `kind`/thiếu khoá: báo lỗi rõ, không ghi dữ liệu
- [ ] Không có khoá API, không gọi mạng ngoài từ app

## Related
- Dependencies: ENH-4 (git), ENH-5 (kho bài)
- Thay thế/gộp: Phase 4 task 4.1, Phase 3 task 3.3

## Resolution (đánh giá lại 2026-12-09)
Bỏ. Không có máy chủ/API nên lợi ích nhỏ so với công sức; báo cáo + nhập JSON hiện tại đủ dùng. Người học chọn tập trung Thế giới 3D.
