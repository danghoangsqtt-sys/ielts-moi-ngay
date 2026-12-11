# Brainstorm Session: Lộ trình Viết từ gốc (`🌱 Viết từ gốc`) — Từng nấc từ Câu đến Đoạn & Dạng IELTS

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved for Immediate Implementation
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Version**: `v1.56.0` (`ielts-v77`)

## 1. Mục tiêu
Giảm rào cản cho người mới học IELTS Writing (vốn đang phải nhảy thẳng vào viết bài 150–250 từ) bằng lộ trình **4 Tầng nhiệm vụ nhỏ (2–4 phút/nhiệm vụ)** từ đơn giản đến phức tạp, mở khóa tự do có gắn nhãn gợi ý "Nên làm trước", kết thúc bằng bước chuyển mượt sang `🧱 Từng bước` và `Task 1 / Task 2`.

## 2. Cấu trúc 4 Tầng (`data/writing/ladder.json` + `js/write-ladder.js`)
1. **Tầng 1 · Viết câu chuẩn (Sentence Basics)**:
   - Xếp khối từ thành câu chuẩn S–V–O–P–T (`order`)
   - Điền khung câu mẫu với cụm học thuật (`fill`)
   - Sửa lỗi câu hay gặp: thiếu to-be, stative verbs, `equipment`, so sánh (`spot`)
2. **Tầng 2 · Nối câu & Paraphrase (Linking & Paraphrasing)**:
   - Nối 2 câu đơn đúng từ nối & dấu câu (`because / so / while / although / However,`)
   - Paraphrase mở bài Task 1 & Task 2 (`write1` có kiểm tra tự động: đủ từ, viết hoa/chấm câu, không chép nguyên đề, có từ đồng nghĩa)
3. **Tầng 3 · Paragraphing (Kỹ năng Viết đoạn PEEL)**:
   - Xếp 4 câu thành đoạn văn chuẩn **Point → Explain → Example → Link** (`order`)
   - Lọc 1 câu lạc đề (Irrelevant) làm hỏng tính thống nhất của đoạn (`spot_sent`)
   - **Tự viết 1 đoạn ngắn (40–60 từ) theo 3 ô dẫn dắt**: `[Câu chủ đề]` + `[Giải thích]` + `[Ví dụ]` (`peel`), app tự ghép thành đoạn hoàn chỉnh, kiểm tra cục bộ và mở đoạn mẫu đối chiếu.
4. **Tầng 4 · Làm quen 4 dạng IELTS (Micro-Tasks · 60–90 từ)**:
   - Task 1 Pie/Table: viết Overview + 1 câu số liệu nổi bật (Edinburgh / Nepal)
   - Task 1 Comparisons: viết 2–3 câu so sánh bảng giao thông (US City)
   - Task 2 Advantages/Disadvantages: viết 1 đoạn Ưu điểm (Large families in the past)
   - Task 2 Opinion: viết Mở bài lập trường + 1 đoạn phản biện (Electronic inventions & health)

## 3. Tích hợp hệ thống
- Thêm tab đầu tiên `['ladder', '🌱 Viết từ gốc']` vào `WR_TABS` trong `app.js` (mặc định mở `ladder` khi người học vào mục Viết, vẫn giữ nguyên 4 tab cũ).
- Lưu tiến độ tại `meta['writeLadder']` (không thay đổi schema IndexedDB).
- Hoàn thành mỗi nhiệm vụ cộng `EXP` kỹ năng `wri` + `🪙 vàng` + tăng bộ đếm `words` / `games` hợp lệ.
